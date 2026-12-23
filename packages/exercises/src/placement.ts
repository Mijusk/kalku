import { createProfile, MASTERY_MIN_ATTEMPTS, MASTERY_THRESHOLD, type MasteryProfile } from './mastery.js';
import { generateExercise } from './generators.js';
import { createRng } from './rng.js';
import { getSkill, SKILLS } from './skills.js';
import type { Exercise, SkillId } from './types.js';

/**
 * Prueba de nivel (#36): propone ejercicios que suben por el currículo al
 * acertar y bajan al fallar, y al terminar da un dominio inicial a cada
 * habilidad. Es lógica pura: no sabe nada del tiempo de respuesta (ser
 * lento nunca cambia el resultado) y nunca quita dominio a nadie.
 */

/** Ejercicios normales de la prueba (lo que hace un cliente antiguo, que no dice cuántos). */
export const PLACEMENT_LENGTH = 10;
/**
 * La entrada al juego (debate del 13 dic 2026): tras el primer minuto, diez
 * cuentas quietas pesan. Brote (P5–2.º) hace 6 y Aventura (3.º–6.º), 8. Nunca
 * menos de 6, para que el nivel salga bien. 4.º hace una más: con las primeras
 * cuentas directas empieza más abajo y con 8 el nivel salía algo peor (23 dic).
 */
export const PLACEMENT_MIN_LENGTH = 6;
const LENGTH_YOUNG = 6;
const LENGTH_OLDER = 8;
const LENGTH_FOURTH = 9;
/** Tope duro: nunca se pasa de aquí. */
export const PLACEMENT_MAX = 12;
/** Dominio de la habilidad del nivel detectado. */
export const PLACEMENT_LEVEL_MASTERY = 40;
/** Intentos «de prueba» de las habilidades por debajo del nivel (los mismos que pide el dominio). */
export const PLACEMENT_BELOW_ATTEMPTS = MASTERY_MIN_ATTEMPTS;

export interface PlacementStep {
  /** Posición de la habilidad en `PLACEMENT_SKILLS`. */
  level: number;
  correct: boolean;
}

export interface PlacementState {
  asked: number;
  /** Cuántas cuentas tiene esta prueba (`placementLengthFor`); sin él, `PLACEMENT_LENGTH`. */
  length?: number;
  /** Cuántas de las primeras son cuentas directas («2 + 5 = ▢»); sin él, ninguna obligada. */
  direct?: number;
  /** Posición (en `PLACEMENT_SKILLS`) de la habilidad del próximo ejercicio. */
  level: number;
  history: readonly PlacementStep[];
}

/**
 * La prueba recorre todo el currículo. Antes paraba en «Problemas hasta 10» y
 * un niño de 5.º acababa sumando hasta 20 (revisión con niños simulados del
 * 13 dic 2026): ahora empieza cerca de su curso y sube hasta donde llegue.
 */
export const PLACEMENT_SKILLS = SKILLS.filter((s) => !s.id.startsWith('frac-') && !s.id.startsWith('measure-') && s.id !== 'money-change-100' && !s.id.startsWith('geo-') && !s.id.startsWith('data-') && !s.id.startsWith('time-'));
// Las fracciones (Molino de los Trozos), la medida (Castillo del Mercado), la geometría (Castillo de los Espejos), los datos (Observatorio de las Nubes) y la hora (Torre del Reloj) no van en la escalera: se aprenden en su castillo, con dibujo.

const LAST_LEVEL = PLACEMENT_SKILLS.length - 1;

/** Sin curso (o con un cliente antiguo): «Sumas hasta 20 sin llevar», como siempre. */
export const PLACEMENT_DEFAULT_START = 2;

/** ¿Se puede pedir como cuenta directa? Ni problemas escritos (operación mezclada) ni divisiones con resto. */
export function isDirectSkill(skill: SkillId): boolean {
  return getSkill(skill).operator !== 'mixed' && skill !== 'div-remainder';
}

/** La habilidad directa más cercana desde `level` hacia `step` (y si por ahí no hay, hacia el otro lado). */
function directLevel(level: number, step: 1 | -1): number {
  for (const dir of [step, -step]) {
    for (let at = level; at >= 0 && at <= LAST_LEVEL; at += dir) {
      const skill = PLACEMENT_SKILLS[at];
      if (skill && isDirectSkill(skill.id)) return at;
    }
  }
  return level;
}

/** Semillas que se prueban para que salga una cuenta directa (7 de cada 10 lo son). */
const DIRECT_TRIES = 60;

/**
 * Una cuenta directa de esa habilidad y su semilla: se pide el resultado, sin
 * hueco en medio. Se busca la semilla en vez de forzar el formato: el servidor
 * regenera la cuenta solo con la semilla. `nextSeed` da semillas nuevas.
 */
export function directExercise(skill: SkillId, nextSeed: () => number): { exercise: Exercise; seed: number } {
  let seed = nextSeed();
  let exercise = generateExercise(skill, createRng(seed));
  for (let i = 1; i < DIRECT_TRIES && exercise.hidden !== 'c'; i++) {
    seed = nextSeed();
    exercise = generateExercise(skill, createRng(seed));
  }
  return { exercise, seed };
}

/**
 * Con qué empieza cada curso: algo que ya sabe, un poco por debajo de lo suyo
 * (LOMLOE, orientativo), para entrar acertando. Siempre una habilidad directa
 * (23 dic 2026): 3.º y 4.º empezaban con problemas escritos y comparar números.
 */
const GRADE_START: Readonly<Record<number, SkillId>> = {
  0: 'add-within-10',
  1: 'add-within-10',
  2: 'add-within-20-no-carry',
  3: 'sub-within-20-borrow',
  4: 'add-within-100-carry',
  5: 'mult-3-4',
  6: 'mult-8-9',
};

/** Posición válida en `PLACEMENT_SKILLS` (lo de fuera, al inicio por defecto). */
function clampLevel(level: number): number {
  return Number.isInteger(level) && level >= 0 && level <= LAST_LEVEL ? level : PLACEMENT_DEFAULT_START;
}

/** Dónde empieza la prueba para un curso (`GRADE_START`). `null` o un curso raro: el inicio de siempre. */
export function placementStartFor(grade: number | null | undefined): number {
  const skill = grade === null || grade === undefined ? undefined : GRADE_START[grade];
  if (!skill) return PLACEMENT_DEFAULT_START;
  return PLACEMENT_SKILLS.findIndex((s) => s.id === skill);
}

/** Cuántas cuentas tiene la prueba según el curso: 6 hasta 2.º, 8 desde 3.º (9 en 4.º); sin curso, las 10 de siempre. */
export function placementLengthFor(grade: number | null | undefined): number {
  if (grade === null || grade === undefined || !Number.isInteger(grade)) return PLACEMENT_LENGTH;
  if (grade === 4) return LENGTH_FOURTH;
  return grade <= 2 ? LENGTH_YOUNG : LENGTH_OLDER;
}

/** Una longitud válida: entera, entre `PLACEMENT_MIN_LENGTH` y `PLACEMENT_LENGTH`. */
export function isPlacementLength(length: unknown): length is number {
  return typeof length === 'number' && Number.isInteger(length) && length >= PLACEMENT_MIN_LENGTH && length <= PLACEMENT_LENGTH;
}

/** Un número válido de primeras cuentas directas. */
export function isPlacementDirect(direct: unknown): direct is number {
  return typeof direct === 'number' && Number.isInteger(direct) && direct >= 0 && direct <= PLACEMENT_LENGTH;
}

/**
 * Empieza en `start` (de `placementStartFor`); sin él, a mitad de las sumas y restas. `length` de
 * `placementLengthFor`. `direct`: cuántas de las primeras se saltan las habilidades sin cuenta directa.
 */
export function startPlacement(start: number = PLACEMENT_DEFAULT_START, length: number = PLACEMENT_LENGTH, direct = 0): PlacementState {
  const level = clampLevel(start);
  return {
    asked: 0,
    length: isPlacementLength(length) ? length : PLACEMENT_LENGTH,
    ...(isPlacementDirect(direct) && direct > 0 ? { direct } : {}),
    level: isPlacementDirect(direct) && direct > 0 ? directLevel(level, 1) : level,
    history: [],
  };
}

/** Cuántas cuentas tiene esta prueba. */
export function placementLength(state: PlacementState): number {
  return state.length ?? PLACEMENT_LENGTH;
}

/** Ya está claro el nivel: rebota entre dos vecinas, o toca techo o suelo dos veces seguidas. */
function isClear(history: readonly PlacementStep[]): boolean {
  const [a, b] = history.slice(-2);
  if (a && b && a.level === b.level) {
    if (a.level === LAST_LEVEL && a.correct && b.correct) return true;
    if (a.level === 0 && !a.correct && !b.correct) return true;
  }
  // Acierta en `n`, falla en `n + 1`, y otra vez lo mismo.
  const last4 = history.slice(-4);
  if (last4.length < 4) return false;
  const [p, q, r, s] = last4 as [PlacementStep, PlacementStep, PlacementStep, PlacementStep];
  return (
    p.level === r.level &&
    q.level === s.level &&
    q.level === p.level + 1 &&
    p.correct &&
    r.correct &&
    !q.correct &&
    !s.correct
  );
}

export function isPlacementDone(state: PlacementState): boolean {
  return state.asked >= placementLength(state) || state.asked >= PLACEMENT_MAX || isClear(state.history);
}

/** Habilidad del siguiente ejercicio, o `undefined` si la prueba ha terminado. */
export function nextPlacementSkill(state: PlacementState): SkillId | undefined {
  if (isPlacementDone(state)) return undefined;
  return PLACEMENT_SKILLS[state.level]?.id;
}

/** Estado nuevo tras responder; no muta el anterior. */
export function recordPlacement(state: PlacementState, correct: boolean): PlacementState {
  const step: PlacementStep = { level: state.level, correct };
  // Dos fallos seguidos bajan dos: quien empieza alto (5.º, 6.º) encuentra su sitio antes de acabar.
  const missedBefore = state.history.at(-1)?.correct === false;
  const move = correct ? 1 : missedBefore ? -2 : -1;
  const asked = state.asked + 1;
  const moved = Math.min(LAST_LEVEL, Math.max(0, state.level + move));
  // En las primeras, lo que no tiene cuenta directa (los problemas) se pasa de largo: sale después, en los combates.
  const level = asked < (state.direct ?? 0) ? directLevel(moved, correct ? 1 : -1) : moved;
  return { ...state, asked, level, history: [...state.history, step] };
}

/**
 * Nivel detectado: la habilidad más alta en la que se acertó más de lo
 * que se falló. -1 si no hay ninguna.
 */
function knownLevel(state: PlacementState): number {
  let known = -1;
  for (let level = 0; level <= LAST_LEVEL; level++) {
    const steps = state.history.filter((s) => s.level === level);
    const right = steps.filter((s) => s.correct).length;
    if (right > steps.length - right) known = level;
  }
  return known;
}

/**
 * Dominio inicial por habilidad: por debajo del nivel detectado, 80 con
 * 10 intentos «de prueba»; el nivel, 40; por encima, 0. Si no se acertó
 * nada, todo queda en 0.
 */
export function placementResult(state: PlacementState): MasteryProfile {
  const result = createProfile();
  const known = knownLevel(state);
  if (known < 0) return result;
  const detected = Math.min(LAST_LEVEL, known + 1);
  PLACEMENT_SKILLS.forEach((skill, index) => {
    if (index < detected) {
      result[skill.id] = {
        mastery: MASTERY_THRESHOLD,
        attempts: PLACEMENT_BELOW_ATTEMPTS,
        correct: PLACEMENT_BELOW_ATTEMPTS,
      };
    } else if (index === detected) {
      result[skill.id] = { mastery: PLACEMENT_LEVEL_MASTERY, attempts: 0, correct: 0 };
    }
  });
  return result;
}

/**
 * Aplica el resultado al perfil y devuelve uno nuevo. Nunca baja nada:
 * se queda con lo más alto de cada campo, siempre entre 0 y 100.
 */
export function applyPlacement(profile: MasteryProfile, result: MasteryProfile): MasteryProfile {
  const next = { ...profile };
  for (const skill of SKILLS) {
    const prev = profile[skill.id];
    const add = result[skill.id];
    next[skill.id] = {
      mastery: Math.min(100, Math.max(0, Math.max(prev.mastery, add.mastery))),
      attempts: Math.max(prev.attempts, add.attempts),
      correct: Math.max(prev.correct, add.correct),
    };
  }
  return next;
}
