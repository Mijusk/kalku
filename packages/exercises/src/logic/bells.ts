import type { Rng } from '../rng.js';

/**
 * Las campanas de la torre: la tercera prueba del juego (22 dic 2026). Una
 * fila de campanas sigue un orden y faltan tres: hay que ver cuál toca.
 * Cada una tiene su color, su dibujo y su nota, así que el orden se ve y se
 * oye (y no hace falta distinguir los colores).
 */

/** Una campana: 0, 1 o 2. */
export type Bell = number;

export interface BellPuzzle {
  /** La fila entera, con las que faltan ya puestas en su sitio. */
  readonly row: readonly Bell[];
  /** Los sitios vacíos, en el orden en que se rellenan. */
  readonly gaps: readonly number[];
  /** Cuántas campanas tiene el trozo que se repite (para la pista). */
  readonly unit: number;
}

/** Cuántas faltan siempre: con tres seguidas no se acierta por suerte. */
export const BELLS_MISSING = 3;

/** El trozo que se repite: `0` es una campana, `1` otra… Por curso (0 = Infantil), de más fácil a más difícil. */
const UNITS: readonly (readonly string[])[] = [
  ['01'],
  ['01', '001', '011'],
  ['001', '011', '012'],
  ['012', '0011', '0112'],
  ['0012', '0102', '0122'],
  ['0102', '0121', '0122'],
  ['0102', '0121', '0122'],
];

/** Desde este curso hay también un hueco en medio: ya no vale seguir la fila, hay que ver el trozo entero. */
const MIDDLE_GAP_FROM = 5;

/** Una fila de campanas para este curso. Los colores se sortean: el orden es lo que cuenta. */
export function createBells(grade: number | null, rng: Rng): BellPuzzle {
  const g = grade === null ? 4 : Math.min(6, Math.max(0, Math.round(grade)));
  const unit = rng.pick(UNITS[g] ?? UNITS[4]!);
  // El trozo se ve entero dos veces (tres si es de dos) antes de los huecos del final.
  const seen = unit.length === 2 ? 3 : 2;
  const pattern = unit.repeat(seen) + unit.repeat(2).slice(0, BELLS_MISSING);
  const last = pattern.length - 1;
  const middle = unit.length + rng.int(1, unit.length - 1);
  const gaps = g >= MIDDLE_GAP_FROM ? [middle, last - 1, last] : [last - 2, last - 1, last];
  const bells = shuffle([0, 1, 2], rng);
  return { row: [...pattern].map((c) => bells[Number(c)] as Bell), gaps, unit: unit.length };
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const left = [...items];
  const out: T[] = [];
  while (left.length > 0) out.push(...left.splice(rng.int(0, left.length - 1), 1));
  return out;
}

/** Las campanas para elegir: las que salen en la fila, siempre en el mismo orden. */
export function bellChoices(puzzle: BellPuzzle): readonly Bell[] {
  return [...new Set(puzzle.row)].sort((a, b) => a - b);
}

/** La que toca cuando ya se han puesto `filled`, o nada si están todas. */
export function nextBell(puzzle: BellPuzzle, filled: number): Bell | undefined {
  const at = puzzle.gaps[filled];
  return at === undefined ? undefined : puzzle.row[at];
}
