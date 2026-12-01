import { PIZARRA_BOSSES } from './pizarra.js';

/**
 * Reto de clase de la semana (#128). Un jefe de toda la clase por semana (de
 * lunes a domingo, hora de Madrid): cada acierto de un alumno, en clase o en
 * casa con su tarjeta, es un golpe. Solo hay un total; nunca quién ni cuánto.
 */
export const WEEKLY = {
  /** Golpes por alumno y semana: se consigue jugando un par de ratos (unos 15 minutos a un acierto por minuto, dos veces). */
  hitsPerStudent: 30,
  minGoal: 30,
  maxStudents: 30,
} as const;

/** Vida del jefe de la semana según los alumnos de la clase. */
export function weeklyGoal(students: number): number {
  const s = Math.min(WEEKLY.maxStudents, Math.max(1, Math.round(Number.isFinite(students) ? students : 1)));
  return Math.max(WEEKLY.minGoal, s * WEEKLY.hitsPerStudent);
}

/** Lo que le queda al jefe de la semana: los fallos no cuentan y nunca baja de 0. */
export function weeklyLeft(students: number, hits: number): number {
  return Math.max(0, weeklyGoal(students) - (Number.isFinite(hits) ? Math.max(0, Math.floor(hits)) : 0));
}

/** El jefe de cada semana, por turnos (cada lunes, otro). */
export function weeklyBoss(weekStart: string): string {
  const days = Math.floor(Date.parse(`${weekStart}T12:00:00Z`) / 86_400_000);
  const week = Number.isFinite(days) ? Math.floor(days / 7) : 0;
  return PIZARRA_BOSSES[((week % PIZARRA_BOSSES.length) + PIZARRA_BOSSES.length) % PIZARRA_BOSSES.length] ?? PIZARRA_BOSSES[0] ?? '';
}

/** Lo que dice el servidor: si está encendido y, entonces, los totales de la clase. */
export interface WeeklyStatus {
  on: boolean;
  students: number;
  hits: number;
  /** Lunes de esta semana (AAAA-MM-DD), o null si está apagado. */
  weekStart: string | null;
}

export function parseWeeklyStatus(raw: unknown): WeeklyStatus | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.on !== 'boolean') return null;
  const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const week = r.weekStart ?? r.week_start;
  return {
    on: r.on,
    students: num(r.students),
    hits: num(r.hits),
    weekStart: typeof week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week) ? week : null,
  };
}
