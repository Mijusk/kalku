import { isWalkable } from './pieces.js';
import { walkOpen } from './posts.js';
import type { PlacedShortcut, Point, ShortcutBarrier, ShortcutSpec, TileKind, WorldMap } from './types.js';

/**
 * Atajos con sello (#237, acta del debate del mapa, apartados 3 y 5): un paso
 * corto por donde ahora no se pasa (el río, un barranco, una fila de árboles o
 * de rocas) entre dos sitios que andando quedan lejos. Se abre con el poder
 * del sello de un castillo y, abierto, el viaje entre sus dos sitios baja al
 * menos un 30 % (`SHORTCUT_SAVING`). Ninguno hace falta para acabar: los dos
 * lados ya se alcanzan andando por el camino largo.
 */

/** Lo que tiene que bajar, como poco, el viaje entre los dos sitios de un atajo abierto (0–1). */
export const SHORTCUT_SAVING = 0.3;

/** Casillas que cruza un atajo como mucho (un puente corto, la cara del barranco, una fila de árboles). */
const MAX_ACROSS = 4;

/**
 * Árboles o rocas que se quitan como mucho a cada lado para llegar a la orilla
 * o al pie del barranco (el rellano): se quitan al generar el mapa, no al abrir.
 */
const LANDING = 2;

/** true si la casilla se puede quitar para hacer el rellano de un atajo. */
function isLanding(kind: TileKind | undefined, barrier: ShortcutBarrier): boolean {
  return (kind === 'tree' && barrier !== 'trees') || (kind === 'rock' && barrier !== 'rocks');
}

/** Casillas que tiene que ahorrar un atajo, como poco (si no, no se nota). */
export const SHORTCUT_MIN_SAVED = 10;

/** Casillas libres entre un atajo y otro atajo o un secreto escondido. */
export const SHORTCUT_GAP = 6;

/** Lo que pasa a ser cada casilla de un atajo al abrirlo: un puente, las piedras del vado o una escalera. */
export function shortcutOpensTo(barrier: ShortcutBarrier, spec: Pick<ShortcutSpec, 'ford'>): PlacedShortcut['opensTo'] {
  if (barrier === 'cliff') return 'stairs';
  if (barrier === 'water' && spec.ford === true) return 'ford';
  return 'path';
}

/** true si la casilla es de la clase de cosa que cruza el atajo. */
function isBarrier(kind: TileKind | undefined, barrier: ShortcutBarrier): boolean {
  switch (barrier) {
    case 'water':
      return kind === 'water';
    case 'cliff':
      return kind === 'cliff';
    case 'trees':
      return kind === 'tree';
    case 'rocks':
      return kind === 'rock';
  }
}

/** Lo que necesita `placeShortcut` del mapa. */
export interface ShortcutGuard {
  readonly width: number;
  readonly height: number;
  /** Casillas que no se tocan (piezas, borde, caminos de salida, otros atajos y secretos). */
  readonly fixed: Uint8Array;
  /** Altura de cada casilla (para cruzar un barranco hace falta un lado alto y otro bajo). */
  readonly levels?: ArrayLike<number>;
}

/** Un sitio que puede unir un atajo (un lugar, una posta, la entrada): su id y su casilla. */
export interface ShortcutTarget {
  readonly id: string;
  readonly at: Point;
}

/**
 * Busca el mejor atajo cruzando `barrier`: una fila recta de 1 a `MAX_ACROSS`
 * casillas de esa cosa entre dos casillas que se pisan. De todas las parejas
 * de sitios de `sites` (o las que fijen `spec.from` y `spec.to`) y de todas
 * las filas, se queda con la que más casillas ahorra entre los dos sitios
 * siempre que ahorre al menos `SHORTCUT_SAVING`. Las puertas de las zonas
 * cuentan como abiertas. Con la misma semilla (el mismo mapa) sale siempre el
 * mismo. undefined si no hay ninguno que acorte bastante.
 */
export function placeShortcut(tiles: readonly TileKind[], spec: ShortcutSpec, sites: readonly ShortcutTarget[], guard: ShortcutGuard): PlacedShortcut | undefined {
  const { width, height, fixed, levels } = guard;
  const open = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) open[i] = isWalkable(tiles[i]) || tiles[i] === 'gate' ? 1 : 0;
  const index = (p: Point): number => p.y * width + p.x;
  const reachable = sites.filter((t) => open[index(t.at)]);
  const dists = new Map(reachable.map((t) => [t.id, walkOpen(open, width, height, [index(t.at)])]));
  const pairs: { from: ShortcutTarget; to: ShortcutTarget; df: Int32Array; dt: Int32Array; base: number }[] = [];
  for (const from of reachable) {
    if (spec.from !== undefined && from.id !== spec.from) continue;
    for (const to of reachable) {
      if (to.id === from.id || (spec.to !== undefined ? to.id !== spec.to : spec.from === undefined && to.id < from.id)) continue;
      const df = dists.get(from.id);
      const dt = dists.get(to.id);
      const base = df?.[index(to.at)] ?? -1;
      if (df && dt && base > 0) pairs.push({ from, to, df, dt, base });
    }
  }
  const anyDist = pairs[0]?.df;
  if (!anyDist) return undefined;
  const level = (i: number): number => levels?.[i] ?? 0;
  const steps: readonly (readonly [number, number])[] = [
    [1, 0],
    [0, 1],
  ];
  let best: { cells: number[]; landing: number[]; step: number; a: number; b: number; walk: number; pair: (typeof pairs)[number] } | undefined;
  for (let a = 0; a < tiles.length; a++) {
    if (!open[a] || tiles[a] === 'gate' || (anyDist[a] ?? -1) < 0 || fixed[a]) continue;
    const ax = a % width;
    const ay = (a - ax) / width;
    for (const [dx, dy] of steps) {
      // Fila: árboles o rocas del rellano (como mucho LANDING), lo que se cruza y otro rellano.
      const cells: number[] = [];
      const landing: number[] = [];
      let before = 0;
      let after = 0;
      for (let k = 1; k <= MAX_ACROSS + 2 * LANDING + 1; k++) {
        const x = ax + dx * k;
        const y = ay + dy * k;
        if (x >= width || y >= height) break;
        const i = y * width + x;
        if (open[i]) {
          if (cells.length === 0 || fixed[i] || tiles[i] === 'gate' || (anyDist[i] ?? -1) < 0) break;
          // Un barranco se cruza de lo bajo a lo alto; lo demás, al mismo nivel.
          if (spec.barrier === 'cliff' ? level(a) === level(i) : level(a) !== level(i)) break;
          for (const pair of pairs) {
            const { df, dt, base } = pair;
            const walk = Math.min((df[a] ?? 0) + (dt[i] ?? 0), (df[i] ?? 0) + (dt[a] ?? 0)) + k;
            if (walk > base * (1 - SHORTCUT_SAVING) || base - walk < SHORTCUT_MIN_SAVED) continue;
            if (!best || base - walk > best.pair.base - best.walk) best = { cells: [...cells], landing: [...landing], step: dy * width + dx, a, b: i, walk, pair };
          }
          break;
        }
        if (fixed[i]) break;
        if (isBarrier(tiles[i], spec.barrier)) {
          // La cara de un barranco tiene una casilla de lado y dos (el borde y el pie) de frente.
          if (after > 0 || cells.length === (spec.barrier === 'cliff' ? (dy === 0 ? 1 : 2) : MAX_ACROSS)) break;
          cells.push(i);
        } else if (isLanding(tiles[i], spec.barrier)) {
          if (cells.length === 0 ? ++before > LANDING : ++after > LANDING) break;
          landing.push(i);
        } else break;
      }
    }
  }
  if (!best) return undefined;
  const toPoint = (i: number): Point => ({ x: i % width, y: Math.floor(i / width) });
  // Las puntas: las casillas de justo antes y justo después de lo que se cruza (en el rellano, si lo hay).
  const first = best.cells[0] ?? best.a;
  const last = best.cells[best.cells.length - 1] ?? best.b;
  const step = best.step;
  return {
    id: spec.id,
    barrier: spec.barrier,
    opensTo: shortcutOpensTo(spec.barrier, spec),
    cells: best.cells.map(toPoint),
    ends: [toPoint(first - step), toPoint(last + step)],
    landing: best.landing.map(toPoint),
    fromPlace: best.pair.from.id,
    toPlace: best.pair.to.id,
    from: best.pair.from.at,
    to: best.pair.to.at,
    walk: best.pair.base,
    walkOpen: best.walk,
  };
}

/**
 * Casillas andando entre los dos sitios de un atajo, cerrado y abierto, en el
 * mapa tal como queda (las puertas de las zonas, abiertas).
 */
export function measureShortcut(tiles: readonly TileKind[], width: number, height: number, shortcut: Pick<PlacedShortcut, 'cells' | 'from' | 'to'>): { walk: number; walkOpen: number } {
  const open = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) open[i] = isWalkable(tiles[i]) || tiles[i] === 'gate' ? 1 : 0;
  const from = shortcut.from.y * width + shortcut.from.x;
  const to = shortcut.to.y * width + shortcut.to.x;
  const walk = walkOpen(open, width, height, [from])[to] ?? -1;
  for (const c of shortcut.cells) open[c.y * width + c.x] = 1;
  return { walk, walkOpen: walkOpen(open, width, height, [from])[to] ?? -1 };
}

/**
 * Mapa nuevo con el atajo abierto: sus casillas pasan a puente, vado o
 * escalera y ya se pisan. No muta el mapa que recibe.
 */
export function openShortcut<T extends WorldMap>(map: T, shortcut: Pick<PlacedShortcut, 'cells' | 'opensTo'>): T {
  const tiles = map.tiles.slice();
  for (const c of shortcut.cells) tiles[c.y * map.width + c.x] = shortcut.opensTo;
  return { ...map, tiles };
}

/** De qué está hecha cada cosa que cruza un atajo cerrado. */
const BARRIER_TILE: Readonly<Record<ShortcutBarrier, TileKind>> = { water: 'water', cliff: 'cliff', trees: 'tree', rocks: 'rock' };

/**
 * El mapa con todos sus atajos cerrados, como sale del generador: lo que se
 * reparte por el mapa (las chispitas, por ejemplo) se calcula siempre así, para
 * que no cambie de sitio al abrir un atajo. No muta el mapa que recibe.
 */
export function closeShortcuts<T extends WorldMap & { readonly shortcuts?: readonly PlacedShortcut[] }>(map: T): T {
  const list = map.shortcuts ?? [];
  if (list.every((s) => s.cells.every((c) => map.tiles[c.y * map.width + c.x] === BARRIER_TILE[s.barrier]))) return map;
  const tiles = map.tiles.slice();
  for (const s of list) for (const c of s.cells) tiles[c.y * map.width + c.x] = BARRIER_TILE[s.barrier];
  return { ...map, tiles };
}
