import type { Rng } from '../rng.js';

/**
 * El laberinto de la entrada: la primera prueba del juego (22 dic 2026, la
 * pidió Luis). Se entiende mirando y se juega con el dedo: hay que llevar a
 * alguien de una punta a la otra.
 *
 * Siempre hay un camino y solo uno (es un árbol: sin vueltas ni zonas
 * cerradas), así que equivocarse es meterse en un callejón y volver. No hay
 * tiempo, ni pasos que contar, ni forma de perder.
 */

/** Una casilla, contada de izquierda a derecha y de arriba abajo. */
export type MazeCell = number;

export type MazeDir = 'up' | 'down' | 'left' | 'right';

export interface Maze {
  /** Casillas por lado (es cuadrado). */
  readonly size: number;
  /** Pasos abiertos desde cada casilla. */
  readonly open: readonly (readonly MazeCell[])[];
  readonly start: MazeCell;
  readonly goal: MazeCell;
}

/** Casillas por lado en cada curso (0 = Infantil 5 años): de 1.º a 6.º crece poco, para no pasar de un minuto. */
const SIZE_BY_GRADE = [4, 5, 5, 6, 7, 7, 8] as const;

export function mazeSizeFor(grade: number | null): number {
  const g = grade === null ? 4 : Math.min(6, Math.max(0, Math.round(grade)));
  return SIZE_BY_GRADE[g] ?? 7;
}

/** Cuántos laberintos se sortean para quedarse con el que tiene el camino más parecido al que se busca. */
const CANDIDATES = 24;

/** Un laberinto para este curso, de la esquina de abajo a la izquierda a la de arriba a la derecha. */
export function createMaze(grade: number | null, rng: Rng): Maze {
  const size = mazeSizeFor(grade);
  // Ni en línea recta (no hay nada que pensar) ni recorriéndolo entero (se hace largo).
  const wanted = Math.round(size * 2.6);
  let best: Maze | undefined;
  let bestGap = Infinity;
  for (let i = 0; i < CANDIDATES; i++) {
    const maze = carve(size, rng);
    const gap = Math.abs(mazePath(maze, maze.start, maze.goal).length - 1 - wanted);
    if (gap < bestGap) {
      best = maze;
      bestGap = gap;
    }
  }
  return best ?? carve(size, rng);
}

/** Abre pasos desde una casilla al azar, sin volver a pisar ninguna (recorrido en profundidad). */
function carve(size: number, rng: Rng): Maze {
  const open: MazeCell[][] = Array.from({ length: size * size }, () => []);
  const first = rng.int(0, size * size - 1);
  const seen = new Set<MazeCell>([first]);
  const trail = [first];
  while (trail.length > 0) {
    const cell = trail[trail.length - 1] as MazeCell;
    const next = around(size, cell).filter((c) => !seen.has(c));
    if (next.length === 0) {
      trail.pop();
      continue;
    }
    const to = rng.pick(next);
    open[cell]?.push(to);
    open[to]?.push(cell);
    seen.add(to);
    trail.push(to);
  }
  return { size, open, start: size * (size - 1), goal: size - 1 };
}

/** Las casillas pegadas a esta (haya pared o no). */
function around(size: number, cell: MazeCell): MazeCell[] {
  const x = cell % size;
  const y = Math.floor(cell / size);
  return [...(y > 0 ? [cell - size] : []), ...(x < size - 1 ? [cell + 1] : []), ...(y < size - 1 ? [cell + size] : []), ...(x > 0 ? [cell - 1] : [])];
}

/** El camino entre dos casillas, con las dos puntas. */
export function mazePath(maze: Maze, from: MazeCell, to: MazeCell): readonly MazeCell[] {
  const back = new Map<MazeCell, MazeCell>([[from, from]]);
  const queue = [from];
  for (const cell of queue) {
    if (cell === to) break;
    for (const next of maze.open[cell] ?? []) {
      if (back.has(next)) continue;
      back.set(next, cell);
      queue.push(next);
    }
  }
  if (!back.has(to)) return [];
  const path = [to];
  for (let cell = to; cell !== from; ) {
    cell = back.get(cell) as MazeCell;
    path.unshift(cell);
  }
  return path;
}

/**
 * Las casillas por las que se pasa si el dedo está en `to`: en línea recta y
 * sin paredes por medio, todas las que haga falta; al doblar una esquina, dos
 * como mucho. Así un dedo rápido no se queda atrás, pero tocar la meta desde
 * lejos no resuelve nada. Vacío: por ahí no se puede.
 */
export function mazeReach(maze: Maze, from: MazeCell, to: MazeCell): readonly MazeCell[] {
  if (from === to) return [];
  const path = mazePath(maze, from, to);
  const straight = path.every((c) => c % maze.size === from % maze.size) || path.every((c) => Math.floor(c / maze.size) === Math.floor(from / maze.size));
  return path.length > 1 && (straight || path.length <= 3) ? path.slice(1) : [];
}

/** La casilla de al lado en esa dirección, si hay paso (para el teclado). */
export function mazeStep(maze: Maze, from: MazeCell, dir: MazeDir): MazeCell | undefined {
  const to = from + { up: -maze.size, down: maze.size, left: -1, right: 1 }[dir];
  return maze.open[from]?.includes(to) ? to : undefined;
}

/** Hacia dónde está `to`, que es la casilla de al lado. */
export function mazeDir(maze: Maze, from: MazeCell, to: MazeCell): MazeDir {
  return to === from - maze.size ? 'up' : to === from + maze.size ? 'down' : to < from ? 'left' : 'right';
}

/** Lo andado si se pasa a `to`: volver por donde se vino borra el rastro, no lo alarga. */
export function mazeTrail(trail: readonly MazeCell[], to: MazeCell): readonly MazeCell[] {
  const at = trail.indexOf(to);
  return at >= 0 ? trail.slice(0, at + 1) : [...trail, to];
}

/** Pista: las casillas que siguen por el buen camino (tres, o las que queden). */
export function mazeHint(maze: Maze, from: MazeCell): readonly MazeCell[] {
  return mazePath(maze, from, maze.goal).slice(1, 4);
}
