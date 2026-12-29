import { createRng, type Rng } from '@kalku/exercises';
import type { PathTwist } from './attic.js';

/**
 * El Camino Justo / El Camí Just: unir casillas vecinas (arriba, abajo o a los
 * lados) que sumen justo el número. Hay varios caminos buenos: cuanto más
 * largo, más huellas. Tres tableros por intento; la marca son las huellas.
 * Los valores son enteros; con decimales van en décimas (`unit` 10).
 */
export const PATH = {
  boards: 3,
  /** Pistas de cada tablero: por dónde empieza, la mitad y el camino entero. */
  hints: 3,
  /** Casillas del camino más largo en un tablero de 3 × 3 y en uno de 4 × 4: siempre las mismas, para que la marca no dependa del día. */
  longest: { 3: 5, 4: 6 } as Readonly<Record<number, number>>,
} as const;

interface PathLevel {
  readonly size: number;
  readonly values: readonly number[];
  /** 1, o 10 si los valores son décimas. */
  readonly unit: 1 | 10;
  readonly max: number;
  /** Totales permitidos (sin lista, cualquiera hasta `max`). */
  readonly totals?: readonly number[];
}

const range = (from: number, to: number, by = 1): number[] => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);

/** Un escalón por curso: hasta 8, hasta 14, hasta 30, hasta 70, justo 100 o 150, medios y décimas. */
const LEVELS: readonly PathLevel[] = [
  { size: 3, values: range(1, 3), unit: 1, max: 8 },
  { size: 4, values: range(1, 4), unit: 1, max: 14 },
  { size: 4, values: range(1, 9), unit: 1, max: 30 },
  { size: 4, values: range(3, 15), unit: 1, max: 70 },
  { size: 4, values: range(5, 40, 5), unit: 1, max: 150, totals: [100, 150] },
  { size: 4, values: range(5, 30, 5), unit: 10, max: 120 },
  { size: 4, values: range(1, 9), unit: 10, max: 40 },
];

export interface PathBoard {
  readonly twist: PathTwist;
  readonly size: number;
  readonly cells: readonly number[];
  readonly unit: 1 | 10;
  readonly target: number;
  /** Casilla de la trufa por la que hay que pasar. */
  readonly truffle: number | undefined;
  /** Un camino corto (el que enseña Uni). */
  readonly short: readonly number[];
  /** Casillas del camino más largo. */
  readonly longest: number;
}

/** ¿Se tocan dos casillas por un lado? */
export function pathNeighbors(size: number, a: number, b: number): boolean {
  const dx = Math.abs((a % size) - (b % size));
  const dy = Math.abs(Math.floor(a / size) - Math.floor(b / size));
  return dx + dy === 1;
}

function around(size: number, at: number): number[] {
  const x = at % size;
  const y = Math.floor(at / size);
  const out: number[] = [];
  if (y > 0) out.push(at - size);
  if (x < size - 1) out.push(at + 1);
  if (y < size - 1) out.push(at + size);
  if (x > 0) out.push(at - 1);
  return out;
}

export function pathSum(board: Pick<PathBoard, 'cells'>, path: readonly number[]): number {
  return path.reduce((sum, i) => sum + (board.cells[i] ?? 0), 0);
}

/** ¿Cumple la regla de la versión (orillas o trufa)? El total se mira aparte. */
export function pathRuleOk(board: Pick<PathBoard, 'twist' | 'size' | 'truffle'>, path: readonly number[]): boolean {
  if (path.length === 0) return false;
  if (board.twist === 'truffle') return board.truffle !== undefined && path.includes(board.truffle);
  if (board.twist === 'shore') {
    const columns = [path[0] as number, path[path.length - 1] as number].map((i) => i % board.size).sort((a, b) => a - b);
    return columns[0] === 0 && columns[1] === board.size - 1;
  }
  return true;
}

/** Todos los caminos buenos: el más corto (el primero que sale) y lo que mide el más largo. */
function solve(board: Pick<PathBoard, 'cells' | 'size' | 'twist' | 'truffle' | 'target'>): { count: number; short: number[]; longest: number } {
  let count = 0;
  let short: number[] = [];
  let longest = 0;
  const path: number[] = [];
  const walk = (at: number, sum: number): void => {
    path.push(at);
    const total = sum + (board.cells[at] ?? 0);
    if (total === board.target && path.length > 1 && pathRuleOk(board, path)) {
      count++;
      if (short.length === 0 || path.length < short.length) short = [...path];
      longest = Math.max(longest, path.length);
    }
    // Todos los valores son positivos: al llegar al total ya no se puede seguir.
    if (total < board.target) for (const next of around(board.size, at)) if (!path.includes(next)) walk(next, total);
    path.pop();
  };
  for (let i = 0; i < board.cells.length; i++) walk(i, 0);
  return { count, short, longest };
}

/** Un camino al azar que cumple la regla de la versión. */
function randomPath(rng: Rng, size: number, twist: PathTwist, length: number): number[] | undefined {
  const start = twist === 'shore' ? rng.int(0, size - 1) * size : rng.int(0, size * size - 1);
  const path = [start];
  while (path.length < length) {
    const options = around(size, path[path.length - 1] as number).filter((i) => !path.includes(i));
    if (options.length === 0) return undefined;
    path.push(rng.pick(options));
    if (twist === 'shore' && (path[path.length - 1] as number) % size === size - 1) return path;
  }
  return twist === 'shore' ? undefined : path;
}

/**
 * Un tablero con semilla. Siempre tiene solución (el total sale de un camino de
 * verdad), más de un camino bueno y uno de 6 casillas (5 en 3 × 3) que buscar.
 */
export function makePathBoard(twist: PathTwist, step: number, seed: number): PathBoard {
  const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, step))] as PathLevel;
  const rng = createRng(seed);
  const { size, unit, max, totals } = level;
  let best: { board: PathBoard; score: number } | undefined;
  for (let attempt = 0; attempt < 6000; attempt++) {
    const cells = Array.from({ length: size * size }, () => rng.pick(level.values));
    const path = randomPath(rng, size, twist, twist === 'shore' ? size + 2 : size === 3 ? rng.int(3, 4) : rng.int(4, 6));
    if (!path) continue;
    const target = path.reduce((sum, i) => sum + (cells[i] ?? 0), 0);
    if (target > max || (totals && !totals.includes(target))) continue;
    if (unit === 10 && target % 5 !== 0) continue;
    // La trufa, en medio del camino: así hay que pasar, no solo empezar por ella.
    const truffle = twist === 'truffle' ? path[Math.floor(path.length / 2)] : undefined;
    const found = solve({ cells, size, twist, truffle, target });
    const board: PathBoard = { twist, size, cells, unit, target, truffle, short: found.short, longest: found.longest };
    const shortOk = found.short.length >= 3 && found.short.length < found.longest;
    const longOk = found.longest === PATH.longest[size];
    if (shortOk && longOk && found.count >= 4) return board;
    const score = (longOk ? 4 : 0) + (shortOk ? 2 : 0) + Math.min(found.count, 3) / 3;
    if (!best || score > best.score) best = { board, score };
  }
  if (!best) throw new Error(`Sin tablero: ${twist}, escalón ${step}, semilla ${seed}`);
  return best.board;
}

/** Los tres tableros de un intento. */
export function pathBoards(twist: PathTwist, step: number, seed: number): PathBoard[] {
  return Array.from({ length: PATH.boards }, (_, i) => makePathBoard(twist, step, (seed + Math.imul(i, 0x9e3779b1)) >>> 0));
}

export type PathResult = { readonly kind: 'exact' } | { readonly kind: 'under' | 'over'; readonly by: number } | { readonly kind: 'rule' };

/** Lo que dice Uni al comprobar: justo, cuánto falta o sobra, o que falta la regla. */
export function checkPath(board: PathBoard, path: readonly number[]): PathResult {
  const sum = pathSum(board, path);
  if (sum < board.target) return { kind: 'under', by: board.target - sum };
  if (sum > board.target) return { kind: 'over', by: sum - board.target };
  return pathRuleOk(board, path) ? { kind: 'exact' } : { kind: 'rule' };
}

/**
 * Tocar una casilla: la añade si es vecina de la última, vuelve atrás si ya
 * estaba en el camino (la última, tocada otra vez, se quita). Si no toca con la
 * última, no cambia nada (el camino hecho no se pierde por un toque), salvo que
 * solo haya una casilla: entonces se empieza ahí.
 */
export function tapPath(size: number, path: readonly number[], cell: number): number[] {
  const at = path.indexOf(cell);
  if (at >= 0) return at === path.length - 1 ? path.slice(0, -1) : path.slice(0, at + 1);
  const last = path[path.length - 1];
  if (last !== undefined && pathNeighbors(size, last, cell)) return [...path, cell];
  return path.length < 2 ? [cell] : [...path];
}

/** Lo que enseña cada pista: la primera casilla, la mitad y el camino entero. */
export function pathHint(board: PathBoard, level: 1 | 2 | 3): readonly number[] {
  if (level === 1) return board.short.slice(0, 1);
  if (level === 2) return board.short.slice(0, Math.max(2, Math.ceil(board.short.length / 2)));
  return board.short;
}

/** Lo más que se puede sacar en un intento: los tres caminos más largos. */
export function pathTop(step: number): number {
  const size = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, step))]?.size ?? 4;
  return PATH.boards * (PATH.longest[size] ?? 0);
}

/** Cómo ha ido cada tablero de un intento. */
export interface PathPlay {
  readonly tiles: number;
  readonly longest: number;
  readonly hints: number;
}

/** Al terminar: con los tres casi lo más largos posible y sin pistas, sube; si Uni ha tenido que enseñar dos, baja. */
export function pathDrift(plays: readonly PathPlay[]): -1 | 0 | 1 {
  if (plays.length < PATH.boards) return 0;
  if (plays.filter((p) => p.hints >= PATH.hints).length >= 2) return -1;
  return plays.every((p) => p.hints === 0 && p.tiles >= p.longest - 1) ? 1 : 0;
}
