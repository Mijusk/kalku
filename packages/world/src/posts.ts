import { isWalkable } from './pieces.js';
import type { MapPost, PlacedDistrict, Point, TileKind } from './types.js';

/**
 * Postas de Uni (#235): una por barrio, en el camino. Acta del debate del
 * Guardián (tema 4 d): ninguna posta a menos de `POST_MIN` casillas andando
 * de un lugar de la historia, una sala o un castillo, ni a más de `POST_MAX`
 * (el último trozo se anda y se ve el barrio). Acta del mapa: desde cualquier
 * hierba alta hay una posta o la casa del corazón a `HEAL_REACH` casillas o
 * menos andando (unos 9 s).
 */
export const POST_MIN = 15;
export const POST_MAX = 30;
export const HEAL_REACH = 60;

/** Cuántos sitios del camino se prueban por barrio para elegir la posta. */
const TRIES = 6;

/** Pasos andando (en cruz) desde varias casillas a la vez; -1 si no se llega. Las de salida pueden no pisarse (una puerta). */
export function walkFrom(tiles: readonly TileKind[], width: number, height: number, sources: readonly number[]): Int32Array {
  const open = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) open[i] = isWalkable(tiles[i]) ? 1 : 0;
  return walkOpen(open, width, height, sources);
}

/** Como `walkFrom`, con lo que se pisa ya calculado (1 = se pisa): para repetirlo muchas veces sin rehacerlo. */
export function walkOpen(open: Uint8Array, width: number, height: number, sources: readonly number[]): Int32Array {
  const dist = new Int32Array(open.length).fill(-1);
  const queue = new Int32Array(open.length);
  let tail = 0;
  for (const s of sources) {
    if (s < 0 || s >= open.length || dist[s] === 0) continue;
    dist[s] = 0;
    queue[tail++] = s;
  }
  const visit = (n: number, d: number): void => {
    if (dist[n] !== -1 || open[n] !== 1) return;
    dist[n] = d;
    queue[tail++] = n;
  };
  for (let head = 0; head < tail; head++) {
    const i = queue[head] ?? 0;
    const x = i % width;
    const d = (dist[i] ?? 0) + 1;
    if (i >= width) visit(i - width, d);
    if (i < (height - 1) * width) visit(i + width, d);
    if (x > 0) visit(i - 1, d);
    if (x < width - 1) visit(i + 1, d);
  }
  return dist;
}

/** Lo que necesita `placePosts` del mapa. */
export interface PostGuard {
  readonly width: number;
  readonly height: number;
  readonly districts: readonly PlacedDistrict[];
  readonly districtOf: readonly number[];
  /** Lugares de la historia, salas y castillos: su enlace y su puerta. */
  readonly important: readonly Point[];
  /** Donde uno se cura: la casa del corazón (el enlace del pueblo). */
  readonly heal: readonly Point[];
  /** Casillas de camino que no valen para una posta (puentes, el camino de las salidas…). */
  readonly skip?: Uint8Array;
}

/**
 * Elige la posta de cada barrio: en un trozo recto del camino, a `POST_MIN`–
 * `POST_MAX` casillas andando del lugar más cercano (si no hay ninguno así, el
 * que más se acerca) y, de esos, el que deja más cerca de una posta o de la
 * casa del corazón la hierba alta del barrio que queda más lejos.
 */
export function placePosts(tiles: readonly TileKind[], guard: PostGuard): MapPost[] {
  const { width, height, districts, districtOf } = guard;
  const idx = (p: Point): number => p.y * width + p.x;
  const open = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) open[i] = isWalkable(tiles[i]) || tiles[i] === 'gate' ? 1 : 0;
  const toPlace = walkOpen(open, width, height, guard.important.map(idx));
  const posts: MapPost[] = [];
  let reach = walkOpen(open, width, height, guard.heal.map(idx));
  const isRoad = (i: number): boolean => tiles[i] === 'path';
  districts.forEach((district, k) => {
    const grass: number[] = [];
    const road: number[] = [];
    const bends: number[] = [];
    for (let i = 0; i < tiles.length; i++) {
      if (districtOf[i] !== k) continue;
      if (tiles[i] === 'tallGrass') grass.push(i);
      if (!isRoad(i) || guard.skip?.[i] || (toPlace[i] ?? -1) < 0) continue;
      const x = i % width;
      const y = (i - x) / width;
      const ns = (y > 0 && isRoad(i - width) ? 1 : 0) + (y < height - 1 && isRoad(i + width) ? 1 : 0);
      const ew = (x > 0 && isRoad(i - 1) ? 1 : 0) + (x < width - 1 && isRoad(i + 1) ? 1 : 0);
      // Un trozo recto: camino delante y detrás, nada a los lados. Si no, en una curva o un cruce.
      if ((ns === 2 && ew === 0) || (ew === 2 && ns === 0)) road.push(i);
      else bends.push(i);
    }
    if (road.length === 0) return;
    const fits = (i: number): boolean => (toPlace[i] ?? 0) >= POST_MIN && (toPlace[i] ?? 0) <= POST_MAX;
    // Mejor en un trozo recto; si en el barrio ninguno queda a la distancia buena, en una curva que sí.
    const inRange = road.some(fits) ? road.filter(fits) : bends.filter(fits);
    const near = road.filter((i) => (toPlace[i] ?? 0) <= POST_MAX);
    const pool = inRange.length > 0 ? inRange : near.length > 0 ? [Math.max(...near.map((i) => toPlace[i] ?? 0))].flatMap((d) => near.filter((i) => toPlace[i] === d)) : road;
    // Se prueban los más cercanos al centro de la hierba alta del barrio (o a su centro).
    const cx = grass.length > 0 ? grass.reduce((s, i) => s + (i % width), 0) / grass.length : district.center.x;
    const cy = grass.length > 0 ? grass.reduce((s, i) => s + Math.floor(i / width), 0) / grass.length : district.center.y;
    const ranked = [...pool].sort((a, b) => Math.hypot((a % width) - cx, Math.floor(a / width) - cy) - Math.hypot((b % width) - cx, Math.floor(b / width) - cy) || a - b).slice(0, TRIES);
    let best = ranked[0] ?? (road[0] as number);
    let bestWorst = Number.POSITIVE_INFINITY;
    for (const c of ranked) {
      const from = walkOpen(open, width, height, [c]);
      let worst = 0;
      for (const g of grass) {
        const a = reach[g] ?? -1;
        const b = from[g] ?? -1;
        const d = a < 0 ? b : b < 0 ? a : Math.min(a, b);
        worst = Math.max(worst, d < 0 ? 999 : d);
      }
      if (worst < bestWorst) {
        bestWorst = worst;
        best = c;
      }
    }
    posts.push({ district: district.id, at: { x: best % width, y: Math.floor(best / width) } });
    reach = walkOpen(open, width, height, [...guard.heal.map(idx), ...posts.map((p) => idx(p.at))]);
  });
  return posts;
}

/**
 * Curarse cerca (acta del mapa, #242): la hierba alta (donde salen las
 * criaturas) que queda a más de `HEAL_REACH` casillas andando de una posta y
 * de la casa del corazón se siega y pasa a hierba. Así la regla se cumple con
 * cualquier semilla, también en las regiones grandes. Las puertas cuentan como
 * abiertas (lo de dentro de una zona también tiene que quedar cerca). Cambia
 * `tiles`; devuelve cuántas casillas se han segado.
 */
export function mowFarGrass(tiles: TileKind[], width: number, height: number, sources: readonly number[]): number {
  const open = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) open[i] = isWalkable(tiles[i]) || tiles[i] === 'gate' ? 1 : 0;
  const dist = walkOpen(open, width, height, sources);
  let mowed = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === 'tallGrass' && (dist[i] ?? -1) > HEAL_REACH) {
      tiles[i] = 'grass';
      mowed++;
    }
  }
  return mowed;
}
