import { generateRegion, isWalkable, openGate, REGIONS, type Point, type RegionMap } from '@kalku/world';
import { expect } from 'vitest';
import {
  anchorPoint,
  getCastle,
  GUARDIAN,
  npcAnchor,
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
 * cuántas casillas anda y cuántas cuentas resuelve en cada capítulo. Lo usan
 * `walking.test.ts` y el informe del mapa (`mapReport.test.ts`).
 */

/** Cuentas que pide cada paso, por lo bajo (un combate normal se gana con unas 3 cuentas buenas). */
export function calculations(step: StoryStep): number {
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
export function walk(map: RegionMap, from: Point, to: Point, trail?: Set<number>): number | undefined {
  if (from.x === to.x && from.y === to.y) return 0;
  const { width, height, tiles } = map;
  const seen = new Int32Array(tiles.length).fill(-1);
  const parent = new Int32Array(tiles.length).fill(-1);
  const start = from.y * width + from.x;
  const goal = to.y * width + to.x;
  seen[start] = 0;
  // Con `trail`, se apuntan las casillas del camino (para ver por dónde pasa la historia).
  const mark = (last: number): void => {
    for (let i = last; i !== -1 && trail; i = parent[i] as number) trail.add(i);
  };
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (seen[n] !== -1) continue;
      if (n === goal) {
        mark(i);
        return (seen[i] as number) + 1;
      }
      if (!isWalkable(tiles[n])) continue;
      seen[n] = (seen[i] as number) + 1;
      parent[n] = i;
      queue.push(n);
    }
  }
  return undefined;
}

/** Adónde apunta la flecha en este paso (las luces y los saltos, uno detrás de otro). */
export function targets(region: RegionStory, map: RegionMap, step: StoryStep, state: StoryState): Point[] {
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
export interface Mission {
  step: string;
  tiles: number;
  calculations: number;
}

/** Lo que tarda un paso en el mapa, a pie (`STEP_MS` de `WorldScene`). */
export const SECONDS_PER_TILE = 0.15;
/** Lo que tarda una cuenta, por lo bajo (leer, pensar y contestar un niño rápido). */
export const SECONDS_PER_CALCULATION = 5;

/** Juega la región entera siguiendo la flecha y la parte en misiones. Con `trail`, apunta las casillas por las que pasa. */
export function playRegion(region: RegionStory, trail?: Set<number>): Mission[] {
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
      const steps = walk(map, here, target, trail);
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
