import { generateRegion, isWalkable, openGate, REGIONS, type Point, type RegionMap } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import {
  anchorPoint,
  getCastle,
  GUARDIAN,
  npcAnchor,
  REGION_STORIES,
  ROOM_STEPS,
  zonesOpenedByStory,
  type RegionStory,
  type StoryState,
  type StoryStep,
} from '../src/index.js';

/**
 * #205: que la dificultad esté en pensar, no en andar ni en perderse. El
 * jugador simulado sigue la flecha de cada paso (como `worldStory.target`) por
 * el camino más corto, con las zonas que la historia ya ha abierto, y cuenta
 * cuántas casillas anda y cuántas cuentas resuelve en cada capítulo.
 */

/** Cuentas que pide cada paso, por lo bajo (un combate normal se gana con unas 3 cuentas buenas). */
function calculations(step: StoryStep): number {
  const count = step.count ?? 1;
  switch (step.kind) {
    case 'training':
    case 'firstRescue':
      return 3;
    case 'collect':
    case 'crystals':
      return 3 * count;
    case 'pick':
    case 'riddles':
      return count;
    case 'stones':
      return ROOM_STEPS * count;
    case 'castle': {
      const castle = getCastle(step.castle);
      // Cada llave, unas 3 cuentas; el Guardián, dos fases de unas 4 cuentas buenas.
      return (castle?.keysForThrone ?? 0) * 3 + GUARDIAN.phases * Math.ceil(GUARDIAN.phaseHp / 10);
    }
    case 'boss':
      return 12;
    default:
      return 0;
  }
}

/** Camino más corto (en casillas) de `from` a `to`; `to` puede ser una casilla que no se pisa (una puerta, un personaje). */
function walk(map: RegionMap, from: Point, to: Point): number | undefined {
  if (from.x === to.x && from.y === to.y) return 0;
  const { width, height, tiles } = map;
  const seen = new Int32Array(tiles.length).fill(-1);
  const start = from.y * width + from.x;
  const goal = to.y * width + to.x;
  seen[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (seen[n] !== -1) continue;
      if (n === goal) return (seen[i] as number) + 1;
      if (!isWalkable(tiles[n])) continue;
      seen[n] = (seen[i] as number) + 1;
      queue.push(n);
    }
  }
  return undefined;
}

/** Adónde apunta la flecha en este paso (las luces y los saltos, uno detrás de otro). */
function targets(region: RegionStory, map: RegionMap, step: StoryStep, state: StoryState): Point[] {
  const at = (a: Parameters<typeof anchorPoint>[1] | undefined): Point[] => {
    const p = a ? anchorPoint(map, a) : undefined;
    return p ? [p] : [];
  };
  switch (step.kind) {
    case 'training':
    case 'talk':
    case 'pick':
      return step.npc ? at(npcAnchor(region, step.npc, state)) : [];
    case 'riddles':
      return region.riddler ? at(npcAnchor(region, region.riddler.npc, state)) : [];
    case 'castle': {
      const door = map.places.find((p) => p.castle === step.castle)?.door;
      return door ? [door] : [];
    }
    case 'crystals':
      return region.lights.slice(0, step.count ?? 0).flatMap((l) => at(l));
    case 'stones':
      return (region.stoneSpots ?? []).slice(0, step.count ?? 0).flatMap((s) => at(s));
    case 'boss': {
      const i = map.tiles.indexOf('boss');
      return i >= 0 ? [{ x: i % map.width, y: Math.floor(i / map.width) }] : [];
    }
    default:
      return [];
  }
}

/**
 * Una misión: lo que se anda siguiendo la flecha (pasando por los diálogos)
 * hasta un paso con cuentas, y las cuentas de ese paso.
 */
interface Mission {
  step: string;
  tiles: number;
  calculations: number;
}

/** Lo que tarda un paso en el mapa, a pie (`STEP_MS` de `WorldScene`). */
const SECONDS_PER_TILE = 0.15;
/** Lo que tarda una cuenta, por lo bajo (leer, pensar y contestar un niño rápido). */
const SECONDS_PER_CALCULATION = 5;

/** Juega la región entera siguiendo la flecha y la parte en misiones. */
function playRegion(region: RegionStory): Mission[] {
  const spec = REGIONS.find((r) => r.id === region.id);
  if (!spec) throw new Error(`falta el mapa de ${region.id}`);
  const base = generateRegion(spec, spec.seed);
  let here = base.entrance;
  const missions: Mission[] = [];
  let walked = 0;
  region.steps.forEach((step, index) => {
    const state: StoryState = { region: region.id, step: index, count: 0, crystals: [] };
    // Las zonas que ya están abiertas al empezar el paso.
    let map = base;
    for (const zone of zonesOpenedByStory(state)) {
      const gate = base.places.find((p) => p.zone === zone)?.gate;
      if (gate) map = openGate(map, gate);
    }
    for (const target of targets(region, map, step, state)) {
      const steps = walk(map, here, target);
      expect(steps, `${region.id} ${step.id}: no se llega a (${target.x}, ${target.y})`).toBeDefined();
      walked += steps ?? 0;
      here = target;
    }
    const calcs = calculations(step);
    if (calcs > 0) {
      missions.push({ step: step.id, tiles: walked, calculations: calcs });
      walked = 0;
    }
  });
  return missions;
}

describe('andar frente a calcular (#205)', () => {
  for (const region of REGION_STORIES) {
    it(`${region.id}: la flecha siempre lleva a un sitio al que se llega y la historia acaba con cuentas`, () => {
      const missions = playRegion(region);
      expect(missions.length).toBeGreaterThan(0);
      expect(missions.at(-1)?.step).toBe(region.steps.at(-1)?.id);
    });

    it(`${region.id}: en ninguna misión se tarda más andando que calculando`, () => {
      for (const m of playRegion(region)) {
        const walking = m.tiles * SECONDS_PER_TILE;
        const thinking = m.calculations * SECONDS_PER_CALCULATION;
        expect.soft(walking, `${region.id} ${m.step}: ${m.tiles} casillas (${walking.toFixed(0)} s) para ${m.calculations} cuentas (${thinking} s)`).toBeLessThanOrEqual(thinking);
      }
    });
  }

  it('Brote: ningún tramo hasta las cuentas pasa de 15 segundos andando (con la flecha delante)', () => {
    for (const region of REGION_STORIES) {
      for (const m of playRegion(region)) expect.soft(m.tiles * SECONDS_PER_TILE, `${region.id} ${m.step}`).toBeLessThanOrEqual(15);
    }
  });
});
