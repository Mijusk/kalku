import { generateExercise } from './generators.js';
import { hidesWhole, puzzleSkill } from './puzzles.js';
import { createRng, type Rng } from './rng.js';
import type { Exercise, SkillId } from './types.js';

/**
 * Puzle de varias soluciones (#197): un objetivo y piezas con número; vale
 * cualquier grupo de piezas que sume justo el objetivo. Es el hueco del puente
 * de Bruno (tablones), el hambre de Trufa (zarzas) o lo que pide alguien del
 * mapa (sacos). Las tareas con varias respuestas buenas sirven además para la
 * puesta en común en clase.
 *
 * Como los demás puzles, sale de un ejercicio de siempre con semilla en el que
 * falta el total (a + b = _ o _ − b = c): el objetivo es ese total y sus dos
 * partes están siempre entre las piezas, así que siempre hay solución. El
 * servidor regenera el ejercicio con la semilla y corrige el total que se
 * manda, igual que en un combate. Cada pieza se usa una vez como mucho.
 *
 * - Sin giro, hay al menos dos formas distintas de llegar.
 * - Con giro, solo están las piezas justas: una sola forma.
 * - Resuelto cuenta como acierto con ayuda (+5); fallar no resta nada.
 */
export type PickLook = 'planks' | 'brambles' | 'sacks' | 'blocks' | 'rope' | 'tiles' | 'gusts';

export interface PickPuzzle {
  readonly exercise: Exercise;
  /** Semilla del ejercicio: con la habilidad, es lo que se manda al servidor. */
  readonly seed: number;
  /** Lo que hay que juntar (= `exercise.answer`). */
  readonly target: number;
  /** Las piezas que hay, en el orden en que se enseñan. Puede haber números repetidos. */
  readonly pieces: readonly number[];
  readonly twist: boolean;
}

/** Intentos de semilla para encontrar un ejercicio que valga (falta el total y las dos partes son al menos 1). */
const MAX_TRIES = 120;
/** Intentos de piezas de despiste para que el giro tenga una sola forma. */
const TWIST_TRIES = 60;

/** Las dos partes del total: a + b = c → [a, b]; a − b = c → [b, c]. */
function partsOf(ex: Exercise): [number, number] {
  return ex.operator === '+' ? [ex.a, ex.b] : [ex.b, ex.c];
}

/** ¿Vale este ejercicio para el puzle? Suma o resta sin texto, falta el total y las dos partes son al menos 1. */
export function fitsPick(ex: Exercise): boolean {
  if (ex.story || (ex.operator !== '+' && ex.operator !== '-')) return false;
  if (!hidesWhole(ex)) return false;
  const [p, q] = partsOf(ex);
  return p >= 1 && q >= 1;
}

/** Las formas distintas (por números, sin orden) de sumar `target` con estas piezas, cada una una vez. */
export function pickSolutions(target: number, pieces: readonly number[]): number[][] {
  const found = new Map<string, number[]>();
  const n = pieces.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    let sum = 0;
    const chosen: number[] = [];
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        sum += pieces[i] ?? 0;
        chosen.push(pieces[i] ?? 0);
      }
    }
    if (sum !== target) continue;
    chosen.sort((x, y) => y - x);
    found.set(chosen.join('+'), chosen);
  }
  return [...found.values()];
}

function shuffle<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [list[i], list[j]] = [list[j] as T, list[i] as T];
  }
  return list;
}

/** Piezas de despiste: números entre 1 y el objetivo − 1 (o mayores, si el objetivo es muy pequeño). */
function decoy(target: number, rng: Rng): number {
  return target > 2 ? rng.int(1, target - 1) : rng.int(target + 1, target + 4);
}

/**
 * Las piezas de un objetivo con sus dos partes. Sin giro: las dos partes, otra
 * forma de partir el total y una de despiste. Con giro: las dos partes y tres
 * de despiste que no dan otra forma (si no se encuentra, despistes mayores
 * que el objetivo, que no caben nunca).
 */
export function pickPieces(target: number, parts: readonly [number, number], rng: Rng, twist: boolean): number[] {
  const [p, q] = parts;
  if (twist) {
    for (let i = 0; i < TWIST_TRIES; i++) {
      const pieces = shuffle([p, q, decoy(target, rng), decoy(target, rng), decoy(target, rng)], rng);
      if (pickSolutions(target, pieces).length === 1) return pieces;
    }
    return shuffle([p, q, target + 1, target + 2, target + 3], rng);
  }
  // Otra forma de partir el total, distinta de la del ejercicio (si el total lo permite).
  const others = Array.from({ length: Math.max(0, target - 1) }, (_, i) => i + 1).filter((r) => r !== p && r !== q);
  const r = others.length > 0 ? rng.pick(others) : 1;
  const pieces = shuffle([p, q, r, target - r, decoy(target, rng)].filter((v) => v >= 1), rng);
  // Con totales muy pequeños (2 = 1 + 1) puede no haber otra forma con piezas distintas: se añade el total entero.
  if (pickSolutions(target, pieces).length < 2) pieces.push(target);
  return pieces;
}

/** Crea el puzle desde un ejercicio ya generado (el servidor y las pruebas lo rehacen igual). */
export function buildPick(exercise: Exercise, seed: number, twist = false): PickPuzzle {
  if (!fitsPick(exercise)) throw new RangeError(`El ejercicio ${exercise.id} no vale para el puzle de elegir piezas`);
  // Las piezas salen de su propia semilla, derivada de la del ejercicio: mismo ejercicio → mismas piezas.
  const rng = createRng((seed ^ 0x5eed_b1ce) >>> 0);
  return { exercise, seed, target: exercise.answer, pieces: pickPieces(exercise.answer, partsOf(exercise), rng, twist), twist };
}

/**
 * Crea un puzle de elegir piezas con la habilidad que toca (`pickSkill`). Los
 * problemas con texto, las tablas y dividir salen como sumas o restas de su edad
 * (`puzzleSkill`); los números van según el nivel del niño (hasta 10, 20 o 100).
 */
export function createPick(skill: SkillId, rng: Rng, twist = false): PickPuzzle {
  let real = puzzleSkill(skill, rng);
  // Si sigue sin ser suma o resta (las tablas fuera de las piedras salen como tablas), sumas hasta 100.
  for (let attempt = 0; attempt < 2; attempt++) {
    for (let i = 0; i < MAX_TRIES; i++) {
      const seed = rng.int(0, 0x7fffffff);
      const exercise = generateExercise(real, createRng(seed));
      if (fitsPick(exercise)) return buildPick(exercise, seed, twist);
    }
    real = 'add-within-100-no-carry';
  }
  throw new RangeError('No se pudo crear el puzle de elegir piezas');
}

/** Lo que suman las piezas elegidas (por su posición). Posiciones repetidas o que no existen no cuentan. */
export function pickSum(puzzle: PickPuzzle, chosen: readonly number[]): number {
  return [...new Set(chosen)].reduce((sum, i) => sum + (Number.isInteger(i) && i >= 0 && i < puzzle.pieces.length ? (puzzle.pieces[i] ?? 0) : 0), 0);
}

/** ¿Es buena esta elección? Cualquier grupo de piezas distintas que sume justo el objetivo, y ninguno más. */
export function isPickSolved(puzzle: PickPuzzle, chosen: readonly number[]): boolean {
  if (chosen.length === 0 || new Set(chosen).size !== chosen.length) return false;
  if (chosen.some((i) => !Number.isInteger(i) || i < 0 || i >= puzzle.pieces.length)) return false;
  return pickSum(puzzle, chosen) === puzzle.target;
}

/**
 * Pistas en tres pasos, como los demás puzles (#117), sin decir nunca la solución de golpe:
 * 1. Cuánto falta con lo que ya hay puesto (o, si se ha pasado, que sobra).
 * 2. Una pieza que sí está en una solución con lo ya puesto (Uni la señala).
 * 3. Una solución entera (Uni la pone; ya no cuenta como pensada, pero se gana igual).
 */
export type PickHint =
  | { level: 1; missing: number; over: boolean }
  | { level: 2; piece: number }
  | { level: 3; solution: number[] };

/** Una solución que respeta lo ya elegido (si se puede); si no, una cualquiera. Por posiciones. */
export function pickSolutionFrom(puzzle: PickPuzzle, chosen: readonly number[]): number[] {
  const n = puzzle.pieces.length;
  const keep = new Set(chosen.filter((i) => Number.isInteger(i) && i >= 0 && i < n));
  let fallback: number[] | undefined;
  for (let mask = 1; mask < 1 << n; mask++) {
    const picked: number[] = [];
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        picked.push(i);
        sum += puzzle.pieces[i] ?? 0;
      }
    }
    if (sum !== puzzle.target) continue;
    if ([...keep].every((i) => picked.includes(i))) return picked;
    fallback ??= picked;
  }
  return fallback ?? [];
}

export function pickHint(puzzle: PickPuzzle, chosen: readonly number[], level: 1 | 2 | 3): PickHint {
  if (level === 1) {
    const sum = pickSum(puzzle, chosen);
    return { level, missing: Math.abs(puzzle.target - sum), over: sum > puzzle.target };
  }
  const solution = pickSolutionFrom(puzzle, chosen);
  if (level === 3) return { level, solution };
  const next = solution.find((i) => !chosen.includes(i)) ?? solution[0] ?? 0;
  return { level, piece: next };
}
