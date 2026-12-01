import { currentSkill, isMastered, getSkill, SKILL_IDS, skillDifficulty, type MasteryProfile, type SkillId } from '@kalku/exercises';

/**
 * Sesión corta del docente y clase en directo (#127). El docente marca un rato
 * (habilidad y minutos); cada niño juega en su aparato, a su nivel, y la
 * pizarra enseña al jefe perdiendo vida con los aciertos de toda la clase.
 */
export const LIVE = {
  /** Aciertos por niño y minuto con los que se calcula la vida del jefe (por lo bajo: hay que leer, pensar y jugar). */
  hitsPerChildMinute: 1,
  minHp: 10,
  /** Cada cuántos segundos pregunta la pizarra el total (no hace falta tiempo real). */
  pollSeconds: 5,
  minPlayers: 1,
  maxPlayers: 30,
  /** Chispas que se ven como mucho por cada pregunta (con muchos aciertos de golpe, cada una vale varios). */
  maxSparks: 12,
} as const;

/** Vida del jefe en directo: los niños que juegan por los minutos del rato. */
export function liveBossHp(players: number, minutes: number): number {
  const p = Math.min(LIVE.maxPlayers, Math.max(LIVE.minPlayers, Math.round(Number.isFinite(players) ? players : 1)));
  return Math.max(LIVE.minHp, Math.round(p * minutes * LIVE.hitsPerChildMinute));
}

/** Vida que le queda al jefe en directo con los aciertos de la clase: nunca sube ni baja de 0. */
export function liveBossLeft(maxHp: number, hits: number): number {
  const h = Number.isFinite(hits) ? Math.max(0, Math.floor(hits)) : 0;
  return Math.max(0, maxHp - h);
}

/**
 * Qué habilidad juega un niño durante la sesión: la del docente si ya la tiene
 * abierta (sabe lo que pide antes) o es de su nivel o más fácil; si no, la suya.
 * Así cada niño sigue en su 70–85 % (regla 4) aunque el docente elija algo difícil.
 */
export function classSessionSkill(profile: MasteryProfile, skill: SkillId): SkillId {
  const own = currentSkill(profile);
  if (skillDifficulty(skill) <= skillDifficulty(own)) return skill;
  return getSkill(skill).prerequisites.every((p) => isMastered(profile[p])) ? skill : own;
}

/** Lo que la pizarra lee del servidor: solo totales de la clase. */
export interface LiveStatus {
  active: boolean;
  students: number;
  hits: number;
  skill: SkillId | null;
  minutes: number | null;
  startedAt: string | null;
  endsAt: string | null;
}

export function parseLiveStatus(raw: unknown): LiveStatus | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null);
  const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
  if (typeof r.active !== 'boolean') return null;
  const skill = typeof r.skill === 'string' && (SKILL_IDS as readonly string[]).includes(r.skill) ? (r.skill as SkillId) : null;
  return {
    active: r.active,
    students: num(r.students) ?? 0,
    hits: num(r.hits) ?? 0,
    skill,
    minutes: num(r.minutes),
    startedAt: str(r.startedAt ?? r.started_at),
    endsAt: str(r.endsAt ?? r.ends_at),
  };
}

/** La sesión que ve el niño en su aparato: qué habilidad y hasta cuándo (ms). */
export interface MySession {
  skill: SkillId;
  endsAt: number;
  /** Si el rato es una prueba de clase: la región de la prueba (mismo id que `BOSS_EXAM_SKILLS`). */
  exam?: string;
  /** Cuándo empezó (ms): con la región, identifica la prueba para hacerla una sola vez. */
  startedAt?: number;
}

const REGION_ID = /^[a-z0-9-]{1,40}$/;

const toMs = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : Number.NaN);

export function parseMySession(raw: unknown): MySession | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const skill = typeof r.skill === 'string' && (SKILL_IDS as readonly string[]).includes(r.skill) ? (r.skill as SkillId) : null;
  const endsAt = toMs(r.endsAt ?? r.ends_at);
  if (!skill || !Number.isFinite(endsAt)) return null;
  const session: MySession = { skill, endsAt };
  if (typeof r.exam === 'string' && REGION_ID.test(r.exam)) session.exam = r.exam;
  const startedAt = toMs(r.startedAt ?? r.started_at);
  if (Number.isFinite(startedAt)) session.startedAt = startedAt;
  return session;
}
