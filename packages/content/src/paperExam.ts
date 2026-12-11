import { createRng, generateExercise, SKILL_IDS, type Exercise, type Localized, type SkillId } from '@kalku/exercises';
import { EXAM_QUESTIONS, levelFor, queueOf, type ExamLevel } from './bossExam.js';
import { castleExamQueue, getCastle, type CastleDefinition } from './castles.js';
import { characterName } from './story/scenes.js';

/**
 * El Guardián en papel (#266, debate de la escuela del 11 dic, duda 1).
 *
 * Las doce preguntas de la prueba de un castillo, para imprimir. Salen igual
 * que en el juego: la misma cola de habilidades (`castleExamQueue`, o la de
 * «a su nivel» con las habilidades que marque el docente) y cada pregunta
 * desde la semilla de la prueba (`examExercise`), que también usa el combate.
 * Así una hoja y una prueba del juego con el mismo código son las mismas cuentas.
 *
 * - El código de hoja es la semilla (cuatro cifras). La hoja B usa el código + 1.
 * - La nota es la del juego: solo cuenta lo que está bien a la primera y sin
 *   ayuda; cortes 90/75/50 % (`levelFor`).
 * - El resultado del papel no entra en Kalku: sería un dato nuevo del niño.
 */

/** Código de hoja: de 1000 a 9999, para escribirlo y leerlo sin errores. */
export const PAPER_CODE = { min: 1000, max: 9999 } as const;

export type PaperModel = 'A' | 'B';
export const PAPER_MODELS: readonly PaperModel[] = ['A', 'B'];

/** Un código de hoja válido o `null` si no lo es. */
export function parsePaperCode(raw: string | null | undefined): number | null {
  if (!raw || !/^\d{4}$/.test(raw.trim())) return null;
  const n = Number(raw.trim());
  return n >= PAPER_CODE.min && n <= PAPER_CODE.max ? n : null;
}

/** La semilla de cada modelo: A es el código; B, el siguiente. */
export function paperSeed(code: number, model: PaperModel): number {
  return model === 'A' ? code : code + 1;
}

/** La semilla de la pregunta `index` (desde 0) de una prueba: la misma en el juego y en el papel. */
export function examQuestionSeed(seed: number, index: number): number {
  return (Math.imul((seed >>> 0) ^ 0x5bd1e995, 0x01000193) + Math.imul(index + 1, 0x9e3779b1)) >>> 0;
}

/** La pregunta `index` de una prueba con esta semilla. El combate y la hoja la sacan igual. */
export function examExercise(skill: SkillId, seed: number, index: number): Exercise {
  return generateExercise(skill, createRng(examQuestionSeed(seed, index)));
}

export interface PaperExam {
  castle: CastleDefinition;
  model: PaperModel;
  code: number;
  seed: number;
  /** Las habilidades de la cola, en orden de currículo («a su nivel»: las marcadas). */
  skills: SkillId[];
  /** `true` si el docente ha marcado habilidades: la plantilla dice «a su nivel». */
  atLevel: boolean;
  queue: SkillId[];
  exercises: Exercise[];
}

/**
 * La hoja de un castillo. `atLevel`: las habilidades del castillo que trabaja el
 * niño (la regla de «a mi ritmo»); se quedan solo las del castillo y, si no
 * queda ninguna, entran todas.
 */
export function paperExam(castleId: string, code: number, model: PaperModel = 'A', atLevel: readonly SkillId[] = []): PaperExam | undefined {
  const castle = getCastle(castleId);
  if (!castle) return undefined;
  const seed = paperSeed(code, model);
  const picked = castle.skills.filter((s) => atLevel.includes(s));
  const level = picked.length > 0 && picked.length < castle.skills.length;
  const skills = level ? picked : [...castle.skills];
  const queue = level ? queueOf(skills, seed) : castleExamQueue(castle.id, seed);
  const exercises = queue.map((skill, i) => examExercise(skill, seed, i));
  return { castle, model, code, seed, skills, atLevel: level, queue, exercises };
}

/** Lee las habilidades de «a su nivel» de una lista separada por comas (lo que no exista se descarta). */
export function parseSkillList(raw: string | null | undefined): SkillId[] {
  if (!raw) return [];
  const known = SKILL_IDS as readonly string[];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is SkillId => known.includes(s));
}

/** Una fila de la tabla de conversión: de cuántas a cuántas bien, qué nivel. */
export interface PaperGradeBand {
  level: ExamLevel;
  from: number;
  to: number;
}

/**
 * La tabla de conversión de la plantilla, en el orden de Esfer@ (AE, AN, AS, NA).
 * Sale de `levelFor`, así que es la misma nota que da el juego: con 12, 11–12 AE,
 * 9–10 AN, 6–8 AS y 0–5 NA.
 */
export function paperGradeBands(total: number = EXAM_QUESTIONS): PaperGradeBand[] {
  const bands: PaperGradeBand[] = [];
  for (let n = total; n >= 0; n--) {
    const level = levelFor(total === 0 ? 0 : Math.round((n / total) * 100));
    const last = bands[bands.length - 1];
    if (last && last.level === level) last.from = n;
    else bands.push({ level, from: n, to: n });
  }
  return bands;
}

/** Título de la hoja del niño: «La prueba de la Guardiana Aina». Nunca «examen». */
export function paperTitle(castle: CastleDefinition): Localized {
  const name = characterName(castle.guardian);
  return { es: `La prueba de ${articleEs(castle.guardian)}${name.es}`, ca: `La prova ${articleCa(castle.guardian, name.ca)}` };
}

/** Los Guardianes con artículo («la Guardiana Aina», «Quito»). */
function articleEs(id: string): string {
  return id === 'aina' ? 'la ' : '';
}

function articleCa(id: string, name: string): string {
  if (id === 'aina') return `de la ${name}`;
  if (id === 'multina' || id === 'mitad') return `de la ${name}`;
  return `d’en ${name}`;
}
