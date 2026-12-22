import type { Rng } from '../rng.js';

/**
 * Tres en raya contra el Gran Borrón: la segunda prueba del juego (22 dic
 * 2026, la pidió Luis). Empieza siempre el niño, que es quien tiene ventaja.
 *
 * El Borrón no juega a ganar: juega a que haya que pensar. Cuanto mayor es el
 * curso, más veces tapa el hueco del niño; en 5.º y 6.º tapa siempre, y hay
 * que hacerle dos amenazas a la vez. Tras cada partida sin ganar se despista
 * más, así que perder o empatar es solo otra partida.
 */

export type Mark = 'child' | 'rival';
/** Las nueve casillas, de izquierda a derecha y de arriba abajo. */
export type Board = readonly (Mark | undefined)[];

export const EMPTY_BOARD: Board = Array.from({ length: 9 }, () => undefined);

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const CORNERS = [0, 2, 6, 8] as const;

/** Cómo juega el Borrón: con qué probabilidad tapa el tres en raya del niño y con cuál hace el suyo. */
interface RivalSkill {
  readonly block: number;
  readonly win: number;
}

/** De más despistado a más atento. */
const RIVAL_SKILLS: readonly RivalSkill[] = [
  { block: 0, win: 0 },
  { block: 0.35, win: 0.25 },
  { block: 0.7, win: 0.6 },
  { block: 1, win: 1 },
];

/** El nivel del Borrón según el curso (0 = Infantil) y las partidas ya jugadas sin ganar. */
export function rivalLevel(grade: number | null, lostRounds: number): number {
  const g = grade === null ? 4 : Math.min(6, Math.max(0, grade));
  const level = g <= 1 ? 1 : g <= 4 ? 2 : 3;
  return Math.max(0, level - lostRounds);
}

export function place(board: Board, cell: number, mark: Mark): Board {
  if (board[cell] !== undefined) return board;
  return board.map((m, i) => (i === cell ? mark : m));
}

export function freeCells(board: Board): readonly number[] {
  return board.flatMap((m, i) => (m === undefined ? [i] : []));
}

/** Las tres casillas en raya de `mark`, si las hay. */
export function lineOf(board: Board, mark: Mark): readonly [number, number, number] | undefined {
  return LINES.find((line) => line.every((i) => board[i] === mark));
}

export type Result = 'playing' | 'child' | 'rival' | 'draw';

export function resultOf(board: Board): Result {
  if (lineOf(board, 'child')) return 'child';
  if (lineOf(board, 'rival')) return 'rival';
  return freeCells(board).length === 0 ? 'draw' : 'playing';
}

/** Las casillas con las que `mark` haría tres en raya ahora mismo. */
export function winningCells(board: Board, mark: Mark): readonly number[] {
  return freeCells(board).filter((i) => lineOf(place(board, i, mark), mark) !== undefined);
}

/** Dónde pone el Borrón. */
export function rivalMove(board: Board, level: number, rng: Rng): number | undefined {
  const free = freeCells(board);
  if (free.length === 0) return undefined;
  const skill = RIVAL_SKILLS[Math.min(RIVAL_SKILLS.length - 1, Math.max(0, level))] ?? RIVAL_SKILLS[0]!;
  const wins = winningCells(board, 'rival');
  const blocks = winningCells(board, 'child');
  if (wins.length > 0 && rng.chance(skill.win)) return rng.pick(wins);
  if (blocks.length > 0 && rng.chance(skill.block)) return rng.pick(blocks);
  // Si se despista, se despista del todo: ni gana ni tapa sin querer (si le queda otra casilla).
  const calm = free.filter((i) => !wins.includes(i) && !blocks.includes(i));
  // Y nunca coge el centro si puede evitarlo: es la mejor casilla y se la deja al niño.
  const sides = calm.filter((i) => i !== 4);
  return rng.pick(sides.length > 0 ? sides : calm.length > 0 ? calm : free);
}

/** Pista: la mejor casilla para el niño (hacer tres, tapar, preparar dos a la vez, centro, esquina). */
export function childHint(board: Board): number | undefined {
  const free = freeCells(board);
  return (
    winningCells(board, 'child')[0] ??
    winningCells(board, 'rival')[0] ??
    free.find((i) => winningCells(place(board, i, 'child'), 'child').length >= 2) ??
    free.find((i) => i === 4) ??
    free.find((i) => (CORNERS as readonly number[]).includes(i)) ??
    free[0]
  );
}
