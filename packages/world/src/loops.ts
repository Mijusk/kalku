import { enclosedAreas, MIN_LOOP_AREA } from './report.js';
import { cheapestRoute } from './route.js';
import type { TileKind } from './types.js';

/** Lo que necesita `addLoops` del mapa. */
export interface LoopGuard {
  readonly width: number;
  readonly height: number;
  /** Casillas fijas (piezas, borde, salidas): el camino nuevo no pasa por ellas. */
  readonly locked: Uint8Array;
  readonly districtOf: readonly number[];
  readonly districtCount: number;
  /** Barrios en los que el tramo nuevo puede cruzar el agua con una pasarela (el Lago). */
  readonly bridges?: readonly boolean[];
}

/** Cuántos tramos nuevos se prueban como mucho por barrio antes de rendirse. */
const MAX_TRIES = 12;
/** Puntos de salida que se miran por barrio (repartidos por su camino). */
const MAX_STARTS = 30;
/** Distancia en línea recta (en cruz) entre los dos puntos que se unen. */
const MIN_GAP = 4;
const MAX_GAP = 20;

/**
 * Vueltas en los caminos (#231): en cada barrio sin vuelta se buscan dos
 * trozos de camino que pasan cerca en el mapa pero están lejos andando por el
 * camino, y se unen con un tramo nuevo. Se queda el primero que deja una
 * vuelta en el barrio. El tramo nuevo no cruza piezas ni el borde, ni el agua
 * salvo en los barrios con pasarelas (`bridges`).
 * Cambia `tiles`; devuelve cuántos barrios se han quedado sin vuelta.
 */
export function addLoops(tiles: TileKind[], guard: LoopGuard): number {
  let missing = 0;
  for (let d = 0; d < guard.districtCount; d++) {
    if (loopDistricts(tiles, guard).has(d)) continue;
    if (!tryLoop(tiles, guard, d)) missing++;
  }
  return missing;
}

/**
 * Barrios que ya tienen al menos una vuelta: los que tienen
 * `LOOP_DISTRICT_SHARE` o más de lo que rodea una vuelta.
 */
export function loopDistricts(tiles: readonly TileKind[], guard: Pick<LoopGuard, 'width' | 'height' | 'districtOf'>): Set<number> {
  const found = new Set<number>();
  for (const area of enclosedAreas({ width: guard.width, height: guard.height, tiles })) {
    for (const d of areaDistricts(area, guard.districtOf)) found.add(d);
  }
  return found;
}

/** Parte de lo que rodea una vuelta que tiene que caer en un barrio para que sea «su» vuelta. */
export const LOOP_DISTRICT_SHARE = 1 / 3;

/** Barrios con `LOOP_DISTRICT_SHARE` o más de las casillas de `area`. */
export function areaDistricts(area: readonly number[], districtOf: readonly number[]): number[] {
  const votes = new Map<number, number>();
  for (const i of area) {
    const d = districtOf[i] ?? -1;
    if (d >= 0) votes.set(d, (votes.get(d) ?? 0) + 1);
  }
  return [...votes].filter(([, n]) => n >= area.length * LOOP_DISTRICT_SHARE).map(([d]) => d).sort((a, b) => a - b);
}

interface Candidate {
  readonly a: number;
  readonly b: number;
  /** Lo más largo que puede ser el tramo nuevo, en casillas. */
  readonly maxLength: number;
  /** true si el tramo tiene que ir apartado del camino de siempre (una vuelta junto a un camino recto). */
  readonly apart: boolean;
  readonly score: number;
}

function tryLoop(tiles: TileKind[], guard: LoopGuard, district: number): boolean {
  const { width, height, locked, districtOf } = guard;
  const free: number[] = [];
  for (let i = 0; i < tiles.length; i++) if (tiles[i] === 'path' && !locked[i]) free.push(i);
  const own = free.filter((i) => districtOf[i] === district);
  if (own.length === 0) return false;
  const step = Math.max(1, Math.floor(own.length / MAX_STARTS));
  // Un tramo nuevo solo puede unir dos casillas que dan al mismo trozo de tierra libre (sin cruzar otro camino).
  // Cada casilla de camino da como mucho a dos trozos que importen: se guardan en dos arrays.
  const bridges = guard.bridges?.[district] === true;
  const faces = freeFaces(tiles, width, height, locked, bridges);
  const faceA = new Int32Array(tiles.length).fill(-1);
  const faceB = new Int32Array(tiles.length).fill(-1);
  for (const i of free) {
    for (const n of around(i, width, height)) {
      const f = n < 0 ? -1 : (faces[n] ?? -1);
      if (f < 0 || f === faceA[i] || f === faceB[i]) continue;
      if (faceA[i] === -1) faceA[i] = f;
      else if (faceB[i] === -1) faceB[i] = f;
    }
  }
  const shareFace = (a: number, b: number): boolean => {
    const a1 = faceA[a] ?? -1;
    const a2 = faceB[a] ?? -1;
    const b1 = faceA[b] ?? -1;
    const b2 = faceB[b] ?? -1;
    return (a1 >= 0 && (a1 === b1 || a1 === b2)) || (a2 >= 0 && (a2 === b1 || a2 === b2));
  };

  // Dos clases de vuelta: un atajo entre dos caminos que pasan cerca pero están lejos andando, y,
  // si no hay, un rodeo que sale de un camino y vuelve a él más allá, apartado (rodea un bosquecillo).
  const shortcuts: Candidate[] = [];
  const detours: Candidate[] = [];
  const along = new Int32Array(tiles.length);
  const queue = new Int32Array(tiles.length);
  for (let k = 0; k < own.length; k += step) {
    const a = own[k] as number;
    pathDistances(tiles, width, height, a, along, queue);
    const ax = a % width;
    const ay = (a - ax) / width;
    for (const b of free) {
      const bx = b % width;
      const by = (b - bx) / width;
      const gap = Math.abs(ax - bx) + Math.abs(ay - by);
      if (gap < MIN_GAP || gap > MAX_GAP || !shareFace(a, b)) continue;
      const walk = along[b] ?? -1;
      const detour = walk < 0 ? 200 : walk;
      const mine = districtOf[b] === district;
      if (detour >= gap * 2 + 10) {
        shortcuts.push({ a, b, maxLength: gap * 2 + 6, apart: false, score: detour - 1.5 * gap + (mine ? 12 : 0) });
      } else if (mine && a < b && gap >= 6 && detour <= 18) {
        detours.push({ a, b, maxLength: gap * 3 + 8, apart: true, score: gap });
      }
    }
  }
  const order = (p: Candidate, q: Candidate): number => q.score - p.score || p.a - q.a || p.b - q.b;
  shortcuts.sort(order);
  detours.sort(order);

  const nearPath = pathCloseness(tiles, width, height);
  for (const list of [shortcuts, detours]) {
    const tried = new Set<string>();
    let tries = 0;
    for (const c of list) {
      if (tries >= MAX_TRIES) break;
      const key = c.a < c.b ? `${c.a}:${c.b}` : `${c.b}:${c.a}`;
      if (tried.has(key)) continue;
      tried.add(key);
      tries++;
      const route = connector(tiles, guard, c, bridges, nearPath);
      if (route === null || route.length + 1 > c.maxLength) continue;
      const before = route.map((i) => tiles[i] ?? 'grass');
      for (const i of route) tiles[i] = 'path';
      if (enclosesFor(tiles, guard, route, district)) return true;
      route.forEach((i, k) => (tiles[i] = before[k] ?? 'grass'));
    }
  }
  return false;
}

/** Vecinas en cruz de una casilla (-1 fuera del mapa). */
function around(i: number, width: number, height: number): number[] {
  const x = i % width;
  const y = (i - x) / width;
  return [y > 0 ? i - width : -1, y < height - 1 ? i + width : -1, x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1];
}

/**
 * true si el tramo nuevo `route` deja encerrado (sin tocar el borde del mapa)
 * un trozo de `MIN_LOOP_AREA` casillas o más del que el barrio tiene su parte.
 * Solo mira los trozos que tocan el tramo nuevo: así no hay que medir todo el mapa.
 */
function enclosesFor(tiles: readonly TileKind[], guard: LoopGuard, route: readonly number[], district: number): boolean {
  const { width, height, districtOf } = guard;
  const seen = new Uint8Array(tiles.length);
  for (const r of route) {
    const rx = r % width;
    const ry = (r - rx) / width;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const sx = rx + dx;
        const sy = ry + dy;
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const start = sy * width + sx;
        if (seen[start] || tiles[start] === 'path') continue;
        seen[start] = 1;
        const group = [start];
        let edge = false;
        for (let head = 0; head < group.length && !edge; head++) {
          const i = group[head] as number;
          const x = i % width;
          const y = (i - x) / width;
          if (x === 0 || y === 0 || x === width - 1 || y === height - 1) edge = true;
          for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
            for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
              const n = ny * width + nx;
              if (seen[n] || tiles[n] === 'path') continue;
              seen[n] = 1;
              group.push(n);
            }
          }
        }
        if (!edge && group.length >= MIN_LOOP_AREA && areaDistricts(group, districtOf).includes(district)) return true;
      }
    }
  }
  return false;
}

/** Lo cerca que está cada casilla de un camino: 1 al lado (también en diagonal), 2 a dos casillas, 0 más lejos. */
function pathCloseness(tiles: readonly TileKind[], width: number, height: number): Uint8Array {
  const near = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] !== 'path') continue;
    const x = i % width;
    const y = (i - x) / width;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const n = ny * width + nx;
        if (d > 0 && (near[n] === 0 || d < (near[n] ?? 0))) near[n] = d;
      }
    }
  }
  return near;
}

/** Trozos de tierra libre (sin camino, piezas, borde ni agua), unidos en cruz: el número de trozo de cada casilla, o -1. */
function freeFaces(tiles: readonly TileKind[], width: number, height: number, locked: Uint8Array, bridges: boolean): Int32Array {
  const face = new Int32Array(tiles.length).fill(-1);
  const open = (i: number): boolean => {
    const kind = tiles[i];
    return !locked[i] && (kind === 'grass' || kind === 'tallGrass' || kind === 'flowers' || kind === 'tree' || kind === 'rock' || (bridges && kind === 'water'));
  };
  let next = 0;
  for (let start = 0; start < tiles.length; start++) {
    if (face[start] !== -1 || !open(start)) continue;
    face[start] = next;
    const queue = [start];
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head] as number;
      const x = i % width;
      const y = (i - x) / width;
      for (const n of [y > 0 ? i - width : -1, y < height - 1 ? i + width : -1, x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1]) {
        if (n < 0 || face[n] !== -1 || !open(n)) continue;
        face[n] = next;
        queue.push(n);
      }
    }
    next++;
  }
  return face;
}

/**
 * Pasos andando por el camino desde `from` a cada casilla de camino (-1 si no
 * se llega), en `dist`. `queue` es un array de trabajo del tamaño del mapa.
 */
function pathDistances(tiles: readonly TileKind[], width: number, height: number, from: number, dist: Int32Array, queue: Int32Array): void {
  dist.fill(-1);
  dist[from] = 0;
  queue[0] = from;
  let tail = 1;
  for (let head = 0; head < tail; head++) {
    const i = queue[head] ?? 0;
    const x = i % width;
    const y = (i - x) / width;
    const d = (dist[i] ?? 0) + 1;
    if (y > 0 && dist[i - width] === -1 && tiles[i - width] === 'path') {
      dist[i - width] = d;
      queue[tail++] = i - width;
    }
    if (y < height - 1 && dist[i + width] === -1 && tiles[i + width] === 'path') {
      dist[i + width] = d;
      queue[tail++] = i + width;
    }
    if (x > 0 && dist[i - 1] === -1 && tiles[i - 1] === 'path') {
      dist[i - 1] = d;
      queue[tail++] = i - 1;
    }
    if (x < width - 1 && dist[i + 1] === -1 && tiles[i + 1] === 'path') {
      dist[i + 1] = d;
      queue[tail++] = i + 1;
    }
  }
}

/**
 * Tramo nuevo de `a` a `b`: no pisa otro camino (salvo al llegar), ni piezas,
 * ni el borde, ni el agua (salvo con pasarelas), y evita ir pegado a un camino
 * que ya existe (con `apart`, se aparta dos casillas). Devuelve las casillas
 * nuevas (sin `a` ni `b`) o null.
 */
function connector(tiles: readonly TileKind[], guard: LoopGuard, c: Candidate, bridges: boolean, nearPath: Uint8Array): number[] | null {
  const { width, height, locked } = guard;
  const { a, b } = c;
  const ax = a % width;
  const ay = (a - ax) / width;
  const bx = b % width;
  const by = (b - bx) / width;
  const route = cheapestRoute(
    width,
    height,
    a,
    (i) => i === b,
    (i) => {
      if (i === b) return 1;
      const kind = tiles[i];
      if (locked[i] || kind === 'path' || kind === undefined) return Number.POSITIVE_INFINITY;
      if (kind === 'water' && !bridges) return Number.POSITIVE_INFINITY;
      const x = i % width;
      const y = (i - x) / width;
      if (kind !== 'grass' && kind !== 'tallGrass' && kind !== 'flowers' && kind !== 'tree' && kind !== 'rock' && kind !== 'water') return Number.POSITIVE_INFINITY;
      const fromEnds = Math.min(Math.abs(x - ax) + Math.abs(y - ay), Math.abs(x - bx) + Math.abs(y - by));
      const base = kind === 'water' ? 7 : kind === 'tree' || kind === 'rock' ? 5 : 2;
      const close = nearPath[i] ?? 0;
      if (fromEnds <= 1 || close === 0) return base;
      if (c.apart && fromEnds > 2) return base + (close === 1 ? 30 : 12);
      return base + (close === 1 ? 8 : 0);
    },
  );
  return route === null ? null : route.slice(1, -1);
}
