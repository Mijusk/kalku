import { generateExercise } from './generators.js';
import { createRng, type Rng } from './rng.js';
import { MULT_TABLES, skillDifficulty } from './skills.js';
import type { Exercise, SkillId } from './types.js';

/**
 * Puzles de números en el mapa (hito 5, #117).
 *
 * Un puzle es un ejercicio de siempre (habilidad + semilla) dibujado como algo
 * que se hace con las manos: la cuenta es la propia acción. Como el ejercicio
 * sale de `generateExercise` con su semilla, el servidor lo vuelve a generar y
 * lo corrige igual que una respuesta del combate.
 *
 * - **Puente de tablones** (`bridge`): falta una parte. El hueco mide el total,
 *   ya hay un tablón con la parte que se sabe y se completa con tablones.
 * - **Balanza** (`scale`): falta el total. En un platillo están las dos
 *   partes; se ponen pesas en el otro hasta que se equilibra (hasta 20, con
 *   pesas de 10, 5, 2 y 1; más allá, con pesas de 10 y de 1).
 * - **Río numerado** (`river`): cuentas hasta 20 que piden el resultado. La rana
 *   está en una piedra y salta hacia delante (suma) o hacia atrás (resta).
 * - **Carretilla** (`cart`): decenas y unidades, y totales hasta 100. Se carga
 *   con barras de diez y cubos de uno.
 * - **Piedras de saltos** (`stones`, #140): las tablas. Con las botas de saltos
 *   se sube de n en n escribiendo el número de cada piedra; la última es la
 *   respuesta (3 × 4 → 4, 8, 12). Con hueco (4 × _ = 20) se ve la piedra de
 *   arriba y se cuentan los saltos.
 * - **Cesta del reparto** (`share`, #167): dividir. Hay peces en el muelle y
 *   cestas en la barca; se reparten de uno en uno a cada cesta. Se pregunta
 *   cuántos van en cada cesta (24 ÷ 4), cuántas cestas hacen falta si en cada
 *   una van 6 (24 ÷ _ = 6) o cuántos se quedan en el muelle (23 ÷ 5, resto).
 *
 * Reglas (docs/DECISIONS.md, 1 dic 2026): sin reloj, reiniciar es gratis y
 * nunca se queda bloqueado. Un puzle resuelto suma dominio como un acierto con
 * ayuda; fallar no resta nada (solo se envían los aciertos).
 */
export type PuzzleFamily = 'bridge' | 'scale' | 'river' | 'cart' | 'stones' | 'share';

export const PUZZLE_FAMILIES: readonly PuzzleFamily[] = ['bridge', 'scale', 'river', 'cart', 'stones', 'share'];

interface PuzzleBase {
  /** El ejercicio del que sale el puzle. Su respuesta es lo que hay que construir. */
  readonly exercise: Exercise;
  /** Semilla del ejercicio: con la habilidad, es lo que se manda al servidor. */
  readonly seed: number;
  /** = `exercise.answer`. */
  readonly answer: number;
  /** El giro de la tercera sala: menos ayuda o una condición más. */
  readonly twist: boolean;
}

/** Puzles que se resuelven poniendo piezas (tablones, pesas, barras y cubos). */
export interface PiecePuzzle extends PuzzleBase {
  readonly family: 'bridge' | 'scale' | 'cart';
  /**
   * `complete`: se ve el total (`whole`) y una parte ya puesta (`known`); se
   * completa lo que falta. `build`: se ven las dos partes (`parts`) y se
   * construye el total.
   */
  readonly mode: 'complete' | 'build';
  /** Total que se ve (solo en `complete`). */
  readonly whole: number;
  /** Parte que ya está puesta (solo en `complete`). */
  readonly known: number;
  /** Las dos partes que se ven (solo en `build`). */
  readonly parts: readonly [number, number];
  /** Valores de las piezas que se pueden poner, de mayor a menor. */
  readonly pieces: readonly number[];
  /** Máximo de piezas a la vez («solo quedan 3 clavos»). Sin límite si no está. */
  readonly limit?: number;
}

/** Río numerado: la rana salta por piedras del 0 al `length`. */
export interface RiverPuzzle extends PuzzleBase {
  readonly family: 'river';
  readonly length: 10 | 20;
  /** Piedra en la que empieza la rana. */
  readonly start: number;
  /** Saltos: positivos hacia delante (suma), negativos hacia atrás (resta). */
  readonly jump: number;
  /** `all`: todas las piedras con su número. `fives`: solo 0, 5, 10, 15 y 20 (el giro). */
  readonly labels: 'all' | 'fives';
}

/** Piedras de saltos: del suelo (piedra 0) se sube de `step` en `step` hasta la piedra `jumps`, que vale `top`. */
export interface StonesPuzzle extends PuzzleBase {
  readonly family: 'stones';
  /**
   * `climb`: se ven los saltos y se escribe el número de cada piedra; la de
   * arriba es la respuesta. `count`: se ve el número de arriba (`top`) y la
   * respuesta es cuántos saltos hacen falta.
   */
  readonly mode: 'climb' | 'count';
  /** Lo que sube cada salto. */
  readonly step: number;
  /** Saltos del suelo a la piedra de arriba (en `count`, la respuesta). */
  readonly jumps: number;
  /** El número de la piedra de arriba: `step × jumps` (en `climb`, la respuesta). */
  readonly top: number;
  /** El giro: las piedras ya pisadas no guardan su número; hay que llevarlo de cabeza. */
  readonly hideLabels: boolean;
}

/** Cesta del reparto: `total` peces en `baskets` cestas, `each` en cada una y `left` en el muelle. */
export interface SharePuzzle extends PuzzleBase {
  readonly family: 'share';
  /**
   * `each`: se ven los peces y las cestas; la respuesta es cuántos van en cada
   * cesta. `baskets`: se sabe cuántos van en cada cesta; la respuesta es cuántas
   * cestas hacen falta. `left`: con resto; la respuesta es cuántos se quedan en el muelle.
   */
  readonly mode: 'each' | 'baskets' | 'left';
  readonly total: number;
  readonly baskets: number;
  readonly each: number;
  readonly left: number;
  /** El giro: no hay botón de repartir de uno en uno; hay que pensarlo con la tabla. */
  readonly noDeal: boolean;
}

export type Puzzle = PiecePuzzle | RiverPuzzle | StonesPuzzle | SharePuzzle;

export interface PuzzleOptions {
  /** Familia pedida (la de una sala). Si la habilidad no encaja, sale la que le va. */
  readonly family?: PuzzleFamily;
  /** El giro de la tercera parte de una sala. */
  readonly twist?: boolean;
}

/** Intentos de semilla para encontrar un ejercicio que encaje con la familia pedida. */
const MAX_TRIES = 80;

/**
 * Los problemas con enunciado (y contar, comparar y euros) no se dibujan como puzle: sale una cuenta sin texto, de la misma edad.
 * Las tablas van con las piedras y dividir con la cesta del reparto (ver `stonesSkill` y `shareSkill`).
 */
const PUZZLE_SKILL: Partial<Record<SkillId, readonly SkillId[]>> = {
  'word-problems-within-10': ['add-within-10', 'sub-within-10'],
  'word-problems-within-100': ['add-within-100-no-carry', 'sub-within-100-no-borrow'],
  // Contar, comparar y los euros son preguntas con texto: sale una cuenta de su misma edad.
  'count-within-199': ['tens-units', 'add-within-100-no-carry'],
  'compare-within-199': ['tens-units', 'sub-within-100-no-borrow'],
  'money-within-50': ['add-within-100-no-carry', 'sub-within-100-no-borrow'],
  // Fuera de las piedras (en una sala de otra familia), las tablas salen como sumas hasta 100.
  'mult-2-5-10': ['add-within-100-no-carry', 'add-within-100-carry'],
  'mult-3-4': ['add-within-100-no-carry', 'add-within-100-carry'],
  'mult-6-7': ['add-within-100-carry', 'sub-within-100-borrow'],
  'mult-8-9': ['add-within-100-carry', 'sub-within-100-borrow'],
  'word-problems-mult': ['add-within-100-carry', 'sub-within-100-borrow'],
  // Fuera de la cesta, dividir sale como la tabla que se usa para dividir (y se dibuja con piedras).
  'div-share': ['mult-2-5-10', 'mult-3-4'],
  'div-tables': ['mult-6-7', 'mult-8-9'],
  'div-remainder': ['mult-6-7', 'mult-8-9'],
  'word-problems-div': ['mult-3-4', 'mult-6-7'],
  // El cambio y la medida son preguntas con texto (y dibujo): en una sala de puzles sale una cuenta de su edad.
  'money-change-100': ['sub-within-100-borrow', 'add-within-100-carry'],
  'measure-length': ['mult-2-5-10', 'add-within-100-carry'],
  'measure-mass': ['add-within-100-carry', 'sub-within-100-borrow'],
  'measure-capacity': ['add-within-100-carry', 'sub-within-100-borrow'],
  // La geometría se cuenta en su dibujo: en una sala de puzles sale una cuenta corta.
  'geo-sides': ['add-within-20-carry', 'sub-within-20-borrow'],
  'geo-perimeter': ['add-within-20-carry', 'mult-2-5-10'],
  'geo-symmetry': ['sub-within-20-borrow', 'add-within-20-carry'],
  'geo-path': ['add-within-20-carry', 'sub-within-20-borrow'],
  // Los datos se leen en su dibujo: en una sala de puzles, una cuenta corta.
  'data-tally': ['mult-2-5-10', 'add-within-20-carry'],
  'data-read': ['add-within-20-carry', 'sub-within-20-borrow'],
  'data-compare': ['sub-within-20-borrow', 'add-within-20-carry'],
  'data-mode': ['add-within-20-carry', 'sub-within-20-borrow'],
  'data-chance': ['add-within-20-carry', 'sub-within-20-borrow'],
  'time-hour': ['add-within-20-carry', 'sub-within-20-borrow'],
  'time-quarter': ['add-within-20-carry', 'sub-within-20-borrow'],
  'time-minutes': ['mult-2-5-10', 'add-within-100-carry'],
  'time-duration': ['add-within-100-carry', 'sub-within-100-borrow'],
  'time-calendar': ['add-within-20-carry', 'sub-within-20-borrow'],
};

/** La habilidad con la que se hace el puzle (igual, salvo los problemas con enunciado). */
export function puzzleSkill(skill: SkillId, rng: Rng): SkillId {
  const options = PUZZLE_SKILL[skill];
  return options ? rng.pick(options) : skill;
}

/** Habilidades de tablas, en orden de currículo. */
const TABLE_SKILLS = Object.keys(MULT_TABLES) as SkillId[];

/** ¿Es una habilidad de multiplicar (una tabla o sus problemas)? Su puzle es el de las piedras. */
export function isTimesSkill(skill: SkillId): boolean {
  return MULT_TABLES[skill] !== undefined || skill === 'word-problems-mult';
}

/**
 * Con qué tablas se hacen las piedras: las que le tocan al niño; con los
 * problemas o algo más difícil, una tabla cualquiera. Si todavía no le toca
 * multiplicar, de 2, de 5 o de 10 y siempre de subir (`onlyResult`): es contar
 * de 2 en 2, de 5 en 5 o de 10 en 10, que ya se hace en primero.
 */
export function stonesSkill(skill: SkillId, rng: Rng): { skill: SkillId; onlyResult: boolean } {
  if (MULT_TABLES[skill]) return { skill, onlyResult: false };
  if (skillDifficulty(skill) >= skillDifficulty('mult-2-5-10')) return { skill: rng.pick(TABLE_SKILLS), onlyResult: false };
  return { skill: 'mult-2-5-10', onlyResult: true };
}

/** Habilidades de dividir (sin enunciado), en orden de currículo. */
const DIV_SKILLS: readonly SkillId[] = ['div-share', 'div-tables', 'div-remainder'];

/** ¿Es una habilidad de dividir (o sus problemas)? Su puzle es la cesta del reparto. */
export function isShareSkill(skill: SkillId): boolean {
  // Las fracciones necesitan su dibujo: en una sala de puzles salen como repartir (la mitad de 12 es 12 ÷ 2).
  return DIV_SKILLS.includes(skill) || skill === 'word-problems-div' || skill.startsWith('frac-');
}

/**
 * Con qué se hace la cesta del reparto: dividir si le toca; con los problemas
 * de dividir, las tablas al revés; con algo más difícil, una división
 * cualquiera. Si todavía no le toca dividir (#167), repartir entre 2 o entre 5
 * con pocos peces (`small`): es lo que se hace con las manos desde primero.
 */
export function shareSkill(skill: SkillId, rng: Rng): { skill: SkillId; small: boolean } {
  if (DIV_SKILLS.includes(skill)) return { skill, small: false };
  if (skill === 'word-problems-div') return { skill: 'div-tables', small: false };
  if (skillDifficulty(skill) >= skillDifficulty('div-share')) return { skill: rng.pick(DIV_SKILLS), small: false };
  return { skill: 'div-share', small: true };
}

/** ¿Vale para la cesta pequeña? Entre 2 o entre 5, se pregunta cuántos en cada cesta y como mucho 20 peces. */
function smallShare(ex: Exercise): boolean {
  return (ex.b === 2 || ex.b === 5) && ex.hidden === 'c' && ex.a <= 20;
}

/** El número más grande del ejercicio. */
function biggest(ex: Exercise): number {
  return Math.max(ex.a, ex.b, ex.c);
}

/** ¿Lo que falta es el total? (a + b = _ o _ − b = c). Si no, falta una parte. */
export function hidesWhole(ex: Exercise): boolean {
  return ex.operator === '+' ? ex.hidden === 'c' : ex.hidden === 'a';
}

/** El total y las dos partes del ejercicio: a + b = c → c = a + b; a − b = c → a = b + c. */
function wholeAndParts(ex: Exercise): { whole: number; parts: readonly [number, number] } {
  return ex.operator === '+' ? { whole: ex.c, parts: [ex.a, ex.b] } : { whole: ex.a, parts: [ex.b, ex.c] };
}

/** ¿Este ejercicio se puede dibujar con esta familia? */
export function fitsFamily(ex: Exercise, family: PuzzleFamily): boolean {
  if (ex.story) return false;
  // Dividir solo va con la cesta, y la cesta solo con dividir (si falta el total, no: se pregunta por cestas o peces).
  if (family === 'share' || ex.operator === '/') return family === 'share' && ex.operator === '/' && ex.hidden !== 'a';
  // Multiplicar solo va con piedras, y las piedras solo con multiplicar.
  if (family === 'stones' || ex.operator === '*') return family === 'stones' && ex.operator === '*';
  const tens = ex.skill === 'tens-units';
  const small = biggest(ex) <= 20;
  switch (family) {
    case 'river':
      return !tens && small && ex.hidden === 'c';
    case 'scale':
      return !tens && hidesWhole(ex);
    case 'cart':
      return tens || (!small && hidesWhole(ex));
    case 'bridge':
      return !tens && !hidesWhole(ex);
  }
}

/** La familia que mejor le va a un ejercicio (en las cuentas pequeñas de resultado, río o puente/balanza a medias). */
export function naturalFamily(ex: Exercise, rng: Rng): PuzzleFamily {
  if (ex.operator === '/') return 'share';
  if (ex.operator === '*') return 'stones';
  if (ex.skill === 'tens-units') return 'cart';
  if (fitsFamily(ex, 'river') && rng.chance(0.5)) return 'river';
  if (hidesWhole(ex)) return biggest(ex) <= 20 ? 'scale' : 'cart';
  return 'bridge';
}

/** Piezas según el tamaño de los números: tablones o pesas de 1 a 5, de 1, 2, 5 y 10, o de 10 y 1. */
export function piecesFor(family: PuzzleFamily, size: number): number[] {
  if (family === 'cart') return [10, 1];
  if (size <= 10) return [5, 4, 3, 2, 1];
  if (size <= 20) return [10, 5, 2, 1];
  return [10, 1];
}

/**
 * Mínimo de piezas para sumar `value` con esas piezas (se pueden repetir).
 * `Infinity` si no se puede.
 */
export function minPieces(value: number, pieces: readonly number[]): number {
  if (!Number.isInteger(value) || value < 0) return Number.POSITIVE_INFINITY;
  const best = new Array<number>(value + 1).fill(Number.POSITIVE_INFINITY);
  best[0] = 0;
  for (let v = 1; v <= value; v++) {
    for (const p of pieces) {
      if (p <= v) best[v] = Math.min(best[v] ?? Number.POSITIVE_INFINITY, (best[v - p] ?? Number.POSITIVE_INFINITY) + 1);
    }
  }
  return best[value] ?? Number.POSITIVE_INFINITY;
}

/** Una forma de llegar a `value` con el mínimo de piezas, de mayor a menor. */
export function solution(value: number, pieces: readonly number[]): number[] {
  const out: number[] = [];
  let left = value;
  while (left > 0) {
    const need = minPieces(left, pieces);
    const next = [...pieces].sort((x, y) => y - x).find((p) => p <= left && minPieces(left - p, pieces) === need - 1);
    if (next === undefined) return [];
    out.push(next);
    left -= next;
  }
  return out;
}

/**
 * Crea un puzle con semilla. `skill` es la habilidad que toca (de `pickSkill`);
 * con `family` se busca un ejercicio de esa habilidad que encaje (si no lo hay,
 * sale la familia que le va). Misma `rng` → mismo puzle.
 */
export function createPuzzle(skill: SkillId, rng: Rng, options: PuzzleOptions = {}): Puzzle {
  // Sin familia pedida, las tablas van con piedras y dividir con la cesta.
  const wanted = options.family ?? (isTimesSkill(skill) ? 'stones' : isShareSkill(skill) ? 'share' : undefined);
  const stones = wanted === 'stones' ? stonesSkill(skill, rng) : undefined;
  const share = wanted === 'share' ? shareSkill(skill, rng) : undefined;
  const real = stones ? stones.skill : share ? share.skill : puzzleSkill(skill, rng);
  const fits = (ex: Exercise): boolean =>
    wanted === undefined || (fitsFamily(ex, wanted) && (!stones?.onlyResult || ex.hidden === 'c') && (!share?.small || smallShare(ex)));
  let seed = 0;
  let exercise: Exercise | undefined;
  for (let i = 0; i < MAX_TRIES; i++) {
    seed = rng.int(0, 0x7fffffff);
    exercise = generateExercise(real, createRng(seed));
    if (fits(exercise)) break;
  }
  if (!exercise) throw new RangeError('No se pudo crear el puzle');
  const family = wanted && fitsFamily(exercise, wanted) ? wanted : naturalFamily(exercise, rng);
  return buildPuzzle(exercise, seed, family, options.twist ?? false);
}

/**
 * Cuánto sube cada salto. Con hueco, el número que se ve (4 × _ = 20 → de 4
 * en 4). Al subir, la tabla que se practica (en 6 × 3, de 6 en 6); si los dos
 * son de la tabla, el mayor, para que haya menos piedras.
 */
export function stonesStep(ex: Exercise): number {
  if (ex.hidden === 'a') return ex.b;
  if (ex.hidden === 'b') return ex.a;
  const tables = MULT_TABLES[ex.skill] ?? [];
  const inA = tables.includes(ex.a);
  const inB = tables.includes(ex.b);
  if (inA && !inB) return ex.a;
  if (inB && !inA) return ex.b;
  return Math.max(ex.a, ex.b);
}

/** Dibuja un ejercicio ya generado como puzle de una familia (que tiene que encajar). */
export function buildPuzzle(exercise: Exercise, seed: number, family: PuzzleFamily, twist = false): Puzzle {
  if (!fitsFamily(exercise, family)) throw new RangeError(`El ejercicio ${exercise.id} no encaja con ${family}`);
  const base = { exercise, seed, answer: exercise.answer, twist };
  if (family === 'share') {
    const mode = exercise.hidden === 'b' ? 'baskets' : exercise.hidden === 'r' ? 'left' : 'each';
    return { ...base, family, mode, total: exercise.a, baskets: exercise.b, each: exercise.c, left: exercise.r ?? 0, noDeal: twist };
  }
  if (family === 'stones') {
    const step = stonesStep(exercise);
    return { ...base, family, mode: exercise.hidden === 'c' ? 'climb' : 'count', step, jumps: exercise.c / step, top: exercise.c, hideLabels: twist };
  }
  if (family === 'river') {
    const length = biggest(exercise) <= 10 ? 10 : 20;
    const jump = exercise.operator === '+' ? exercise.b : -exercise.b;
    return { ...base, family, length, start: exercise.a, jump, labels: twist && length === 20 ? 'fives' : 'all' };
  }
  const { whole, parts } = wholeAndParts(exercise);
  const mode = hidesWhole(exercise) ? 'build' : 'complete';
  // En `complete`, la parte que se ve es la otra parte del total.
  const known = mode === 'complete' ? whole - exercise.answer : 0;
  let pieces = piecesFor(family, whole);
  let limit: number | undefined;
  if (twist) {
    // El giro: si la respuesta es una pieza, esa pieza no está (hay que componerla);
    // y solo hay los clavos justos (el mínimo de piezas).
    const without = pieces.filter((p) => p !== exercise.answer);
    if (exercise.answer > 1 && Number.isFinite(minPieces(exercise.answer, without))) pieces = without;
    limit = minPieces(exercise.answer, pieces);
  }
  return {
    ...base,
    family,
    mode,
    whole: mode === 'complete' ? whole : 0,
    known,
    parts: mode === 'build' ? parts : [0, 0],
    pieces,
    ...(limit !== undefined ? { limit } : {}),
  };
}

/** Lo que lleva construido el niño con estas piezas (lo que se manda como respuesta). */
export function builtValue(placed: readonly number[]): number {
  return placed.reduce((sum, p) => sum + p, 0);
}

/**
 * ¿Cabe otra pieza? En el puente y en una carretilla con el total a la vista
 * no se puede pasar del hueco (el tablón no entra). En la balanza y al construir
 * un total sí se puede pasar: la balanza se inclina y se quita.
 */
export function canPlace(puzzle: PiecePuzzle, placed: readonly number[], piece: number): boolean {
  if (!puzzle.pieces.includes(piece)) return false;
  if (puzzle.limit !== undefined && placed.length >= puzzle.limit) return false;
  if (puzzle.mode === 'complete') return builtValue(placed) + piece <= puzzle.answer;
  return true;
}

/** ¿Está resuelto? */
export function isSolved(puzzle: Puzzle, built: number): boolean {
  return built === puzzle.answer;
}

/**
 * Inclinación de la balanza: −1 baja el platillo izquierdo (pesa más), 0
 * equilibrada, 1 baja el derecho. Solo dice hacia dónde, no cuánto falta.
 */
export function scaleTilt(puzzle: PiecePuzzle, placed: readonly number[]): -1 | 0 | 1 {
  const diff = builtValue(placed) - (puzzle.parts[0] + puzzle.parts[1]);
  return diff === 0 ? 0 : diff < 0 ? -1 : 1;
}

/**
 * La pieza que pondría Uni como pista: la más grande que acerca a la solución
 * sin pasarse y sin dejar el puzle sin salida (con el límite de clavos).
 * `undefined` si ya está o si hay que quitar algo antes.
 */
export function nextPiece(puzzle: PiecePuzzle, placed: readonly number[]): number | undefined {
  const left = puzzle.answer - builtValue(placed);
  if (left <= 0) return undefined;
  const room = puzzle.limit === undefined ? Number.POSITIVE_INFINITY : puzzle.limit - placed.length;
  return [...puzzle.pieces]
    .sort((x, y) => y - x)
    .find((p) => p <= left && minPieces(left - p, puzzle.pieces) <= room - 1);
}

/** La piedra a la que llega la rana. */
export function riverTarget(puzzle: RiverPuzzle): number {
  return puzzle.start + puzzle.jump;
}

/** El número de la piedra `n` (0 es el suelo): `n × step`. */
export function stoneValue(puzzle: StonesPuzzle, n: number): number {
  return puzzle.step * n;
}

/** Estando en la piedra `at`, ¿es `typed` el número de la siguiente? (y no se puede pasar de arriba). */
export function isNextStone(puzzle: StonesPuzzle, at: number, typed: number): boolean {
  return at < puzzle.jumps && typed === stoneValue(puzzle, at + 1);
}

/**
 * Cesta del reparto: cómo quedan las cestas tras `rounds` vueltas de repartir
 * de uno en uno (en `baskets`, llenando cestas de `each` en `each`). Nunca se
 * reparte más de lo que hay: lo que no llega para todas se queda en el muelle.
 */
export function shareState(puzzle: SharePuzzle, rounds: number): { inBasket: number[]; onDock: number; done: boolean } {
  const r = Math.max(0, Math.floor(rounds));
  if (puzzle.mode === 'baskets') {
    // Se llena una cesta entera por vuelta.
    const full = Math.min(r, puzzle.baskets);
    const inBasket = Array.from({ length: full }, () => puzzle.each);
    return { inBasket, onDock: puzzle.total - full * puzzle.each, done: full === puzzle.baskets };
  }
  const per = Math.min(r, puzzle.each);
  return { inBasket: Array.from({ length: puzzle.baskets }, () => per), onDock: puzzle.total - per * puzzle.baskets, done: per === puzzle.each };
}
