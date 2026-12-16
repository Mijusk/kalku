import { SKILL_IDS, createRng, liftSkills, type MasteryProfile, type SkillId } from '@kalku/exercises';
import { CURRICULUM_BLOCKS, blockOfSkill } from './curriculum.js';

/**
 * El jefe como prueba de bloque (#136, docs/CURRICULO.md).
 *
 * Las primeras preguntas del jefe son una prueba fija con las habilidades de la
 * región. El niño ve de 1 a 3 estrellas; el adulto, el resultado por bloque del
 * currículo. Reglas (decididas por Luis el 1 dic 2026):
 * - Solo cuenta acertar al primer intento, sin pista. Lo demás sirve para aprender.
 * - El tiempo no entra nunca (aquí ni siquiera llega).
 * - Cortes: 90 % excelente, 75 % notable, 50 % satisfactorio, menos «todavía no».
 * - Estrellas: 3 desde el 75 %, 2 desde el 50 %, 1 por debajo. Nunca 0.
 * - Repetir nunca baja nada: se guarda la mejor marca.
 */

export const EXAM_QUESTIONS = 12;
/** Con menos respuestas (el jefe se escapó muy pronto) no se guarda resultado. */
export const EXAM_MIN_ANSWERS = 6;

/** Habilidades de la prueba de cada región (mismo id que la región de la historia). */
export const BOSS_EXAM_SKILLS: Readonly<Record<string, readonly SkillId[]>> = {
  'pradera-uno': [
    'add-within-10',
    'sub-within-10',
    'add-within-20-no-carry',
    'sub-within-20-no-borrow',
    'add-within-20-carry',
    'sub-within-20-borrow',
    'word-problems-within-10',
  ],
  'bosque-decenas': [
    'tens-units',
    'add-within-100-no-carry',
    'sub-within-100-no-borrow',
    'add-within-100-carry',
    'sub-within-100-borrow',
    'word-problems-within-100',
    'count-within-199',
    'compare-within-199',
    'money-within-50',
  ],
  'montes-tablas': ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9', 'word-problems-mult'],
  'lago-reparto': ['div-share', 'div-tables', 'div-remainder', 'word-problems-div'],
  'valle-mercado': ['money-change-100', 'measure-length', 'measure-mass', 'measure-capacity'],
  'costa-espejos': ['geo-sides', 'geo-perimeter', 'geo-symmetry', 'geo-path'],
  'cumbres-viento': ['data-tally', 'data-read', 'data-compare', 'data-mode'],
};

export type ExamLevel = 'excellent' | 'notable' | 'satisfactory' | 'notYet';

export interface ExamAnswer {
  skill: SkillId;
  /** Acertó al primer intento y sin pedir pista. */
  firstTry: boolean;
}

export interface ExamPart {
  total: number;
  firstTry: number;
  /** 0–100, redondeado. */
  percent: number;
  level: ExamLevel;
}

export interface ExamResult extends ExamPart {
  stars: 1 | 2 | 3;
  /** Por bloque del currículo, en el orden de `CURRICULUM_BLOCKS`. */
  byBlock: (ExamPart & { block: string })[];
}

/** Las preguntas de la prueba: todas las habilidades por turnos, mezcladas con la semilla. */
export function examQueue(region: string, seed: number): SkillId[] {
  return queueOf(BOSS_EXAM_SKILLS[region] ?? [], seed);
}

/** La prueba del jefe con los números de su nivel (`liftSkills`): misma región, misma historia. */
export function examQueueForChild(region: string, profile: MasteryProfile, seed: number): SkillId[] {
  return queueOf(liftSkills(BOSS_EXAM_SKILLS[region] ?? [], profile), seed);
}

/** Mezcla 12 preguntas (o `length`) de estas habilidades por turnos, con la semilla. */
export function queueOf(skills: readonly SkillId[], seed: number, length: number = EXAM_QUESTIONS): SkillId[] {
  if (skills.length === 0) return [];
  const queue = Array.from({ length }, (_, i) => skills[i % skills.length] as SkillId);
  const rng = createRng(seed);
  for (let i = queue.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [queue[i], queue[j]] = [queue[j] as SkillId, queue[i] as SkillId];
  }
  return queue;
}

/**
 * «A mi ritmo» (#262): la prueba a su nivel. De las habilidades de la prueba,
 * las que ya ha practicado; si no ha practicado ninguna, la primera. Así la
 * prueba mide lo que trabaja, y el informe del adulto dice «a su nivel».
 */
export function skillsAtLevel(skills: readonly SkillId[], profile: MasteryProfile): SkillId[] {
  const practised = skills.filter((s) => profile[s].attempts > 0);
  if (practised.length > 0) return practised;
  const first = [...skills].sort((a, b) => SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b))[0];
  return first ? [first] : [];
}

/** La prueba del jefe de una región, a su nivel («a mi ritmo»). */
export function examQueueAtLevel(region: string, profile: MasteryProfile, seed: number): SkillId[] {
  return queueOf(skillsAtLevel(BOSS_EXAM_SKILLS[region] ?? [], profile), seed);
}

/**
 * La prueba en dos mitades («a mi ritmo», #262): a la sexta pregunta se puede
 * descansar. Lo hecho se guarda en el aparato (solo las respuestas de la
 * prueba, sin tiempo) y la próxima vez se sigue por la segunda mitad.
 */
export const EXAM_HALF = EXAM_QUESTIONS / 2;

export interface ExamHalf {
  /** El id de la prueba: las dos mitades cuentan como una sola en el informe. */
  id: string;
  /** El castillo de la prueba. */
  castle: string;
  queue: SkillId[];
  answers: ExamAnswer[];
}

/** Lee la mitad guardada sin fiarse: si algo no cuadra, no hay mitad. */
export function parseExamHalf(raw: unknown): ExamHalf | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const isSkill = (v: unknown): v is SkillId => typeof v === 'string' && (SKILL_IDS as readonly string[]).includes(v);
  if (typeof r.id !== 'string' || r.id.length === 0 || typeof r.castle !== 'string' || !Array.isArray(r.queue) || !Array.isArray(r.answers)) return null;
  // 12 preguntas, o 15 en la revancha del final (Torre del Reloj).
  if ((r.queue.length !== EXAM_QUESTIONS && r.queue.length !== 15) || !r.queue.every(isSkill)) return null;
  const answers: ExamAnswer[] = [];
  for (const a of r.answers) {
    if (typeof a !== 'object' || a === null) return null;
    const x = a as Record<string, unknown>;
    if (!isSkill(x.skill) || typeof x.firstTry !== 'boolean') return null;
    answers.push({ skill: x.skill, firstTry: x.firstTry });
  }
  if (answers.length !== EXAM_HALF) return null;
  return { id: r.id, castle: r.castle, queue: [...r.queue], answers };
}

export function levelFor(percent: number): ExamLevel {
  if (percent >= 90) return 'excellent';
  if (percent >= 75) return 'notable';
  if (percent >= 50) return 'satisfactory';
  return 'notYet';
}

export function starsFor(percent: number): 1 | 2 | 3 {
  if (percent >= 75) return 3;
  if (percent >= 50) return 2;
  return 1;
}

function part(answers: readonly ExamAnswer[]): ExamPart {
  const total = answers.length;
  const firstTry = answers.filter((a) => a.firstTry).length;
  const percent = total === 0 ? 0 : Math.round((firstTry / total) * 100);
  return { total, firstTry, percent, level: levelFor(percent) };
}

/** Nota de la prueba. `undefined` si hay demasiado pocas respuestas para decir nada. */
export function gradeExam(answers: readonly ExamAnswer[]): ExamResult | undefined {
  if (answers.length < EXAM_MIN_ANSWERS) return undefined;
  const all = part(answers);
  const byBlock = CURRICULUM_BLOCKS.map((b) => ({ block: b.id, ...part(answers.filter((a) => blockOfSkill(a.skill).id === b.id)) })).filter(
    (p) => p.total > 0,
  );
  return { ...all, stars: starsFor(all.percent), byBlock };
}

/** Lo que se guarda en el aparato: la mejor marca de cada región. */
export interface ExamBest {
  stars: 1 | 2 | 3;
  percent: number;
  /** AAAA-MM-DD del intento que dio la marca. */
  date: string;
}

/** La mejor marca entre la guardada y la nueva. Repetir nunca baja nada. */
export function bestExam(previous: ExamBest | undefined, next: ExamBest): ExamBest {
  if (!previous) return next;
  if (next.stars > previous.stars || (next.stars === previous.stars && next.percent > previous.percent)) return next;
  return previous;
}

/** Lee lo guardado sin fiarse: lo que no tenga forma de marca se descarta. */
export function parseExamBests(raw: unknown): Record<string, ExamBest> {
  const out: Record<string, ExamBest> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  for (const [region, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v !== 'object' || v === null) continue;
    const { stars, percent, date } = v as Record<string, unknown>;
    if ((stars === 1 || stars === 2 || stars === 3) && typeof percent === 'number' && percent >= 0 && percent <= 100 && typeof date === 'string') {
      out[region] = { stars, percent, date };
    }
  }
  return out;
}

/** El bloque mejor resuelto (para felicitar) y el que más cuesta (para animar), si los hay. */
export function examHighlights(result: ExamResult): { best?: string; toPractise?: string } {
  const sorted = [...result.byBlock].sort((a, b) => b.percent - a.percent);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  return {
    best: best && best.level !== 'notYet' ? best.block : undefined,
    toPractise: worst && worst.level === 'notYet' && worst.block !== best?.block ? worst.block : undefined,
  };
}
