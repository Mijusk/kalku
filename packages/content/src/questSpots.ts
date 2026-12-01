import { createRng, type Rng } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import { medalsIn } from './medals.js';
import { isWalkTile, reachableFromEntrance } from './mapSpots.js';
import { secretsIn } from './secrets.js';
import { sparkSpots } from './sparks.js';
import { anchorPoint, regionStory } from './story/regions.js';
import type { Band } from './story/scenes.js';

/**
 * Dónde van las cosas de los encargos de contar y de buscar (#147), por
 * semilla: con la misma semilla salen igual en el mismo mapa.
 */
const key = (p: Point): string => `${p.x},${p.y}`;
const manhattan = (a: Point, b: Point): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Casillas con algo ya puesto (personajes, carteles, luces, piedras, secretos, chispitas, medallas, cofres): ahí no va nada de un encargo. */
export function takenTiles(map: RegionMap, regionId: string): Set<string> {
  const story = regionStory(regionId);
  const taken = new Set<string>([key(map.entrance)]);
  const add = (p: Point | undefined): void => {
    if (p) taken.add(key(p));
  };
  for (const a of Object.values(story.npcs)) if (a) add(anchorPoint(map, a));
  for (const a of story.lights) add(anchorPoint(map, a));
  for (const a of story.paths) add(anchorPoint(map, a));
  for (const a of story.stoneSpots ?? []) add(anchorPoint(map, a));
  for (const s of secretsIn(regionId)) add(anchorPoint(map, s.anchor));
  for (const s of sparkSpots(map, regionId)) add(s.tile);
  for (const m of medalsIn(regionId)) {
    add(anchorPoint(map, m.half));
    add(anchorPoint(map, m.reward.at));
  }
  for (const p of map.places) {
    add(p.gate);
    add(p.chest);
  }
  return taken;
}

/** Dónde se ponen las cosas que contar: hierba, alta o baja (no en las flores, para no confundirlas). */
const COUNT_TILES: ReadonlySet<string> = new Set(['grass', 'tallGrass']);

/** Cuántas cosas hay que contar a partir de las que salen en filas de 5. */
export const COUNT_GROUP = 5;
export const COUNT_GROUPS_FROM = 10;

/**
 * Contar: `need` cosas en la hierba alrededor de `center` (quien lo pide),
 * nunca pegadas a él. Con 10 o más, en filas de 5 (tumbadas o de pie) y unas sueltas, para contar
 * de 5 en 5. Las cosas no se tocan entre sí (una casilla de hueco), así se
 * ven bien. Vacío si no caben (un test comprueba que siempre caben).
 */
export function countSpots(map: RegionMap, center: Point, need: number, seed: number, taken: ReadonlySet<string>): Point[] {
  const reach = reachableFromEntrance(map);
  for (let grow = 0; grow < 2; grow++) {
    const rx = 7 + 2 * grow;
    const ry = 5 + grow;
    const free = (p: Point): boolean => {
      if (p.x < 0 || p.y < 0 || p.x >= map.width || p.y >= map.height) return false;
      if (Math.abs(p.x - center.x) > rx || Math.abs(p.y - center.y) > ry || manhattan(p, center) < 2) return false;
      const i = p.y * map.width + p.x;
      return COUNT_TILES.has(map.tiles[i] ?? '') && reach[i] === 1 && !taken.has(key(p));
    };
    const spots = layCount(free, center, rx, ry, need, createRng(seed));
    if (spots.length === need) return spots;
  }
  return [];
}

function layCount(free: (p: Point) => boolean, center: Point, rx: number, ry: number, need: number, rng: Rng): Point[] {
  const groups = need >= COUNT_GROUPS_FROM ? Math.floor(need / COUNT_GROUP) : 0;
  const loose = need - groups * COUNT_GROUP;
  const cells: Point[] = [];
  for (let y = center.y - ry; y <= center.y + ry; y++) for (let x = center.x - rx; x <= center.x + rx; x++) if (free({ x, y })) cells.push({ x, y });
  const picked: Point[] = [];
  const near = new Set<string>();
  const blocked = (p: Point): boolean => near.has(key(p));
  const put = (p: Point): void => {
    picked.push(p);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near.add(key({ x: p.x + dx, y: p.y + dy }));
  };
  // Filas de 5 seguidas, tumbadas o de pie.
  const lines: Point[][] = [];
  for (const p of cells) {
    for (const [sx, sy] of [[1, 0], [0, 1]] as const) {
      const line = Array.from({ length: COUNT_GROUP }, (_, i) => ({ x: p.x + sx * i, y: p.y + sy * i }));
      if (line.every(free)) lines.push(line);
    }
  }
  let placed = 0;
  for (const row of shuffle(lines, rng)) {
    if (placed === groups) break;
    if (row.some(blocked)) continue;
    // Dentro de la fila sí van seguidas: se marca el hueco al final.
    for (const p of row) picked.push(p);
    for (const p of row) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near.add(key({ x: p.x + dx, y: p.y + dy }));
    placed += 1;
  }
  if (placed < groups) return [];
  let left = loose;
  for (const p of shuffle(cells, rng)) {
    if (left === 0) break;
    if (blocked(p)) continue;
    put(p);
    left -= 1;
  }
  return left === 0 ? picked : [];
}

function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

/** Buscar con pistas: lo perdido está a `dx` pasos en horizontal y `dy` en vertical (arriba es negativo). */
export interface FindClue {
  dx: number;
  dy: number;
  tile: Point;
}

/** Pasos de una pista según la edad: en total y como mucho en cada dirección. */
export const FIND_STEPS: Readonly<Record<Band, { min: number; max: number; axis: number }>> = {
  young: { min: 3, max: 6, axis: 4 },
  older: { min: 5, max: 10, axis: 7 },
};

const FIND_TILES: ReadonlySet<string> = new Set(['grass', 'tallGrass', 'flowers', 'path']);

/**
 * La casilla de lo perdido, desde `from` (un personaje que se ve). Se llega
 * siguiendo la pista al pie de la letra: primero los pasos en horizontal y
 * luego en vertical, siempre por casillas que se pisan.
 */
export function findClue(map: RegionMap, from: Point, seed: number, band: Band, taken: ReadonlySet<string>): FindClue | undefined {
  const reach = reachableFromEntrance(map);
  const steps = FIND_STEPS[band];
  const kind = (p: Point): string | undefined => (p.x < 0 || p.y < 0 || p.x >= map.width || p.y >= map.height ? undefined : map.tiles[p.y * map.width + p.x]);
  const options: FindClue[] = [];
  for (let dy = -steps.axis; dy <= steps.axis; dy++) {
    for (let dx = -steps.axis; dx <= steps.axis; dx++) {
      const total = Math.abs(dx) + Math.abs(dy);
      if (total < steps.min || total > steps.max) continue;
      const tile = { x: from.x + dx, y: from.y + dy };
      if (!FIND_TILES.has(kind(tile) ?? '') || reach[tile.y * map.width + tile.x] !== 1 || taken.has(key(tile))) continue;
      if (!followClue(from, dx, dy).every((p) => isWalkTile(kind(p)))) continue;
      options.push({ dx, dy, tile });
    }
  }
  if (options.length === 0) return undefined;
  const rng = createRng(seed);
  return options[rng.int(0, options.length - 1)];
}

/** Las casillas por las que se pasa siguiendo la pista (sin la de salida). */
export function followClue(from: Point, dx: number, dy: number): Point[] {
  const path: Point[] = [];
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  for (let i = 1; i <= Math.abs(dx); i++) path.push({ x: from.x + sx * i, y: from.y });
  for (let i = 1; i <= Math.abs(dy); i++) path.push({ x: from.x + dx, y: from.y + sy * i });
  return path;
}

/** «3 pasos a la derecha y 2 hacia arriba». */
export function clueText(clue: Pick<FindClue, 'dx' | 'dy'>, locale: 'es' | 'ca'): string {
  const parts: string[] = [];
  const n = (v: number): number => Math.abs(v);
  if (clue.dx !== 0) {
    parts.push(
      locale === 'es'
        ? `${n(clue.dx)} ${n(clue.dx) === 1 ? 'paso' : 'pasos'} a la ${clue.dx > 0 ? 'derecha' : 'izquierda'}`
        : `${n(clue.dx)} ${n(clue.dx) === 1 ? 'pas' : 'passos'} ${clue.dx > 0 ? 'a la dreta' : "a l'esquerra"}`,
    );
  }
  if (clue.dy !== 0) {
    parts.push(
      locale === 'es'
        ? `${n(clue.dy)} ${n(clue.dy) === 1 ? 'paso' : 'pasos'} hacia ${clue.dy < 0 ? 'arriba' : 'abajo'}`
        : `${n(clue.dy)} ${n(clue.dy) === 1 ? 'pas' : 'passos'} cap ${clue.dy < 0 ? 'amunt' : 'avall'}`,
    );
  }
  return parts.join(locale === 'es' ? ' y ' : ' i ');
}
