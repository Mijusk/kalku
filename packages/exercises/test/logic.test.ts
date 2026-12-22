import { describe, expect, it } from 'vitest';
import {
  BELLS_MISSING,
  bellChoices,
  childHint,
  createBells,
  createMaze,
  createRng,
  EMPTY_BOARD,
  freeCells,
  mazeDir,
  mazeHint,
  mazePath,
  mazeReach,
  mazeSizeFor,
  mazeStep,
  mazeTrail,
  nextBell,
  place,
  resultOf,
  rivalLevel,
  rivalMove,
  winningCells,
  type Board,
  type Maze,
  type Rng,
} from '../src/index.js';

const GRADES = [0, 1, 2, 3, 4, 5, 6, null] as const;

/** Un laberinto a mano de 3 × 3: abajo a la izquierda → arriba a la derecha dando un rodeo. */
const HAND: Maze = {
  size: 3,
  //  0-1 2
  //  | |  |
  //  3 4-5
  //  |
  //  6-7-8
  open: [[1, 3], [0, 4], [5], [0, 6], [1, 5], [4, 2], [3, 7], [6, 8], [7]],
  start: 6,
  goal: 2,
};

describe('laberinto', () => {
  it('siempre se puede llegar, por un solo camino, y ninguna casilla queda cerrada', () => {
    for (const grade of GRADES) {
      const rng = createRng(7 + (grade ?? 9));
      for (let i = 0; i < 40; i++) {
        const maze = createMaze(grade, rng);
        const cells = maze.size ** 2;
        expect(maze.size).toBe(mazeSizeFor(grade));
        // Un árbol: cada casilla se alcanza y hay una conexión menos que casillas.
        for (let c = 0; c < cells; c++) expect(mazePath(maze, maze.start, c).length).toBeGreaterThan(0);
        expect(maze.open.reduce((sum, o) => sum + o.length, 0) / 2).toBe(cells - 1);
        for (const [c, open] of maze.open.entries()) for (const to of open) expect(maze.open[to]).toContain(c);
      }
    }
  });

  it('el camino da rodeos pero cabe en menos de un minuto, y crece con el curso', () => {
    const mean = (grade: number): number => {
      const rng = createRng(grade);
      const lengths = Array.from({ length: 200 }, () => {
        const maze = createMaze(grade, rng);
        const steps = mazePath(maze, maze.start, maze.goal).length - 1;
        // Más que ir en línea recta (en 4 × 4 no siempre cabe un rodeo) y nunca más de 30 casillas.
        expect(steps).toBeGreaterThanOrEqual(2 * (maze.size - 1));
        expect(steps).toBeLessThanOrEqual(30);
        return steps;
      });
      return lengths.reduce((a, b) => a + b, 0) / lengths.length;
    };
    expect(mean(0)).toBeLessThan(mean(1));
    expect(mean(1)).toBeLessThan(mean(3));
    expect(mean(3)).toBeLessThan(mean(6));
  });

  it('con la misma semilla sale el mismo', () => {
    expect(createMaze(3, createRng(42))).toEqual(createMaze(3, createRng(42)));
  });

  it('el dedo avanza en línea recta o doblando una esquina, nunca a través de una pared', () => {
    expect(mazeReach(HAND, 6, 0)).toEqual([3, 0]);
    expect(mazeReach(HAND, 6, 8)).toEqual([7, 8]);
    expect(mazeReach(HAND, 3, 1)).toEqual([0, 1]);
    // Al lado, pero con pared: ir de la 3 a la 4 son tres pasos dando la vuelta.
    expect(mazeReach(HAND, 3, 4)).toEqual([]);
    // Tocar la meta desde el principio no resuelve nada.
    expect(mazeReach(HAND, 6, 2)).toEqual([]);
    expect(mazeReach(HAND, 6, 6)).toEqual([]);
  });

  it('volver atrás borra el rastro', () => {
    expect(mazeTrail([6], 3)).toEqual([6, 3]);
    expect(mazeTrail([6, 3, 0, 1], 3)).toEqual([6, 3]);
  });

  it('con el teclado se anda casilla a casilla', () => {
    expect(mazeStep(HAND, 6, 'up')).toBe(3);
    expect(mazeStep(HAND, 6, 'down')).toBeUndefined();
    expect(mazeStep(HAND, 3, 'right')).toBeUndefined();
    expect(mazeStep(HAND, 2, 'right')).toBeUndefined();
    expect(mazeDir(HAND, 6, 3)).toBe('up');
    expect(mazeDir(HAND, 6, 7)).toBe('right');
  });

  it('la pista enseña las casillas que siguen, también desde un callejón', () => {
    expect(mazeHint(HAND, 6)).toEqual([3, 0, 1]);
    expect(mazeHint(HAND, 8)).toEqual([7, 6, 3]);
    expect(mazeHint(HAND, 5)).toEqual([2]);
  });
});

/** Juega partidas hasta ganar una. Devuelve cuántas han hecho falta (o 9 si no gana). */
function roundsToWin(grade: number | null, rng: Rng, child: (board: Board, rng: Rng) => number): number {
  for (let round = 0; round < 8; round++) {
    let board = EMPTY_BOARD;
    while (resultOf(board) === 'playing') {
      board = place(board, child(board, rng), 'child');
      if (resultOf(board) !== 'playing') break;
      board = place(board, rivalMove(board, rivalLevel(grade, round), rng) ?? -1, 'rival');
    }
    if (resultOf(board) === 'child') return round + 1;
  }
  return 9;
}

/** Quien ve sus dos en raya y los del Borrón, y si no pone donde sea. */
const careful = (board: Board, rng: Rng): number => winningCells(board, 'child')[0] ?? winningCells(board, 'rival')[0] ?? rng.pick(freeCells(board));
/** Quien no mira nada. */
const anywhere = (board: Board, rng: Rng): number => rng.pick(freeCells(board));

describe('tres en raya con el Borrón', () => {
  const play = (grade: number | null, child: typeof careful): number[] => {
    const rng = createRng(100 + (grade ?? 9));
    return Array.from({ length: 1500 }, () => roundsToWin(grade, rng, child));
  };
  const within = (rounds: number[], max: number): number => rounds.filter((r) => r <= max).length / rounds.length;

  it('quien se fija gana casi siempre en una o dos partidas, en todos los cursos', () => {
    for (const grade of GRADES) {
      const rounds = play(grade, careful);
      expect(within(rounds, 1), `curso ${grade} a la primera`).toBeGreaterThan(grade !== null && grade <= 1 ? 0.75 : 0.3);
      expect(within(rounds, 2), `curso ${grade} en dos`).toBeGreaterThan(0.7);
      expect(within(rounds, 4), `curso ${grade} en cuatro`).toBeGreaterThan(0.98);
    }
  });

  it('y quien pone sin mirar también acaba ganando', () => {
    for (const grade of GRADES) expect(within(play(grade, anywhere), 5), `curso ${grade}`).toBeGreaterThan(0.93);
  });

  it('no regala la partida: en los mayores tapa siempre y poner sin mirar no suele bastar a la primera', () => {
    const rng = createRng(3);
    let board = place(EMPTY_BOARD, 0, 'child');
    board = place(board, 5, 'rival');
    board = place(board, 1, 'child');
    for (let i = 0; i < 50; i++) expect(rivalMove(board, rivalLevel(6, 0), rng)).toBe(2);
    expect(within(play(6, anywhere), 1)).toBeLessThan(0.45);
  });

  it('cada partida sin ganar lo despista más, sin pasar de cero', () => {
    expect([0, 1, 2, 3, 4].map((lost) => rivalLevel(6, lost))).toEqual([3, 2, 1, 0, 0]);
    expect(rivalLevel(1, 0)).toBeLessThan(rivalLevel(3, 0));
    expect(rivalLevel(null, 0)).toBe(rivalLevel(4, 0));
  });

  it('siempre pone en una casilla libre y se acaba cuando no quedan', () => {
    const rng = createRng(5);
    for (let i = 0; i < 300; i++) {
      let board = EMPTY_BOARD;
      while (freeCells(board).length > 0) {
        const cell = rivalMove(board, i % 4, rng);
        expect(freeCells(board)).toContain(cell);
        board = place(board, cell ?? -1, 'rival');
      }
      expect(rivalMove(board, 0, rng)).toBeUndefined();
    }
    // Una casilla ocupada no cambia.
    expect(place(place(EMPTY_BOARD, 4, 'child'), 4, 'rival')[4]).toBe('child');
  });

  it('la pista: hacer tres antes que tapar, tapar antes que nada más', () => {
    const board: Board = ['child', 'child', undefined, 'rival', 'rival', undefined, undefined, undefined, undefined];
    expect(childHint(board)).toBe(2);
    expect(childHint([undefined, 'child', undefined, 'rival', 'rival', undefined, undefined, undefined, undefined])).toBe(5);
    expect(childHint(EMPTY_BOARD)).toBe(4);
    // Siguiendo la pista nunca se pierde, ni contra el más atento.
    const rng = createRng(11);
    for (let i = 0; i < 400; i++) {
      let b = EMPTY_BOARD;
      while (resultOf(b) === 'playing') {
        b = place(b, childHint(b) ?? -1, 'child');
        if (resultOf(b) === 'playing') b = place(b, rivalMove(b, 3, rng) ?? -1, 'rival');
      }
      expect(resultOf(b)).not.toBe('rival');
    }
  });
});

describe('campanas en orden', () => {
  it('la fila repite un trozo, faltan tres y el trozo entero se ve antes', () => {
    for (const grade of GRADES) {
      const rng = createRng(20 + (grade ?? 9));
      for (let i = 0; i < 300; i++) {
        const p = createBells(grade, rng);
        for (const [k, bell] of p.row.entries()) expect(bell).toBe(p.row[k % p.unit]);
        expect(p.gaps).toHaveLength(BELLS_MISSING);
        expect(new Set(p.gaps).size).toBe(BELLS_MISSING);
        expect(Math.min(...p.gaps)).toBeGreaterThanOrEqual(p.unit);
        expect([...p.gaps].sort((a, b) => a - b)).toEqual(p.gaps);
        // Cabe en un móvil estrecho.
        expect(p.row.length).toBeLessThanOrEqual(11);
        // Para elegir: dos o tres, y todas salen en la parte que se ve.
        const shown = p.row.filter((_, k) => !p.gaps.includes(k));
        expect(bellChoices(p).length).toBeGreaterThanOrEqual(2);
        for (const bell of bellChoices(p)) expect(shown).toContain(bell);
      }
    }
  });

  it('lo que se ve solo encaja con un trozo así de corto: no hay dos respuestas buenas', () => {
    for (const grade of GRADES) {
      const rng = createRng(50 + (grade ?? 9));
      for (let i = 0; i < 300; i++) {
        const p = createBells(grade, rng);
        for (let unit = 1; unit < p.unit; unit++) {
          const fits = p.row.every((bell, k) => p.gaps.includes(k) || k < unit || p.gaps.includes(k - unit) || bell === p.row[k - unit]);
          expect(fits, `curso ${grade}: ${p.row.join('')} también se lee de ${unit} en ${unit}`).toBe(false);
        }
      }
    }
  });

  it('se rellenan en orden y al final ya no falta ninguna', () => {
    const p = createBells(1, createRng(1));
    expect([0, 1, 2].map((k) => nextBell(p, k))).toEqual(p.gaps.map((at) => p.row[at]));
    expect(nextBell(p, 3)).toBeUndefined();
  });

  it('desde 5.º hay un hueco en medio', () => {
    const middle = (grade: number): boolean => {
      const p = createBells(grade, createRng(9));
      return (p.gaps[0] ?? 0) < p.row.length - BELLS_MISSING;
    };
    expect(middle(4)).toBe(false);
    expect(middle(5)).toBe(true);
    expect(middle(6)).toBe(true);
  });
});
