import type { SupabaseClient } from '@supabase/supabase-js';
import { SKILL_IDS, type SkillId } from '@kalku/exercises';
import { asSkillId, parseClassWeek, type ClassWeek, type DayRow, type ExamRow, type MasteryRow } from '@kalku/content';
import { getAdultSupabase } from './supabase';
import { TeacherError, toTeacherError } from './teacher';

/** Dominio de la clase (#55): el docente lee totales del servidor, nunca respuestas sueltas. */
export interface ClassProgressBackend {
  mastery(classId: string): Promise<MasteryRow[]>;
  days(classId: string): Promise<DayRow[]>;
  /** Pruebas de jefe de la clase, por alumno y habilidad (#137). */
  exams(classId: string): Promise<ExamRow[]>;
  /** Lanza la prueba de una región para toda la clase (20 minutos). `skill` es la que se juega al acabarla. */
  startExam(classId: string, region: string, skill: SkillId): Promise<{ endsAt: number }>;
  /** Para el rato o la prueba de clase en marcha. */
  stopExam(classId: string): Promise<void>;
  /** «Lo de esta semana» (revisión del 13 dic): la habilidad y hasta cuándo, o null. */
  week(classId: string): Promise<ClassWeek | null>;
  /** Elige (o quita, con null) lo de esta semana; `lastDay` en AAAA-MM-DD. */
  setWeek(classId: string, skill: SkillId | null, lastDay: string | null): Promise<void>;
}

function asSkill(v: unknown): SkillId | null {
  return typeof v === 'string' && (SKILL_IDS as readonly string[]).includes(v) ? (v as SkillId) : null;
}

export function supabaseClassProgressBackend(adult: SupabaseClient): ClassProgressBackend {
  return {
    async mastery(classId) {
      const { data, error } = await adult.rpc('class_mastery', { p_class: classId });
      if (error) throw toTeacherError(error);
      return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
        studentId: String(r.student_id),
        nickname: String(r.nickname),
        skill: asSkill(r.skill),
        mastery: r.mastery === null || r.mastery === undefined ? null : Number(r.mastery),
        attempts: r.attempts === null || r.attempts === undefined ? null : Number(r.attempts),
        correct: r.correct === null || r.correct === undefined ? null : Number(r.correct),
      }));
    },
    async days(classId) {
      const { data, error } = await adult.rpc('class_student_days', { p_class: classId });
      if (error) throw toTeacherError(error);
      return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
        studentId: String(r.student_id),
        day: String(r.day),
        attempts: Number(r.attempts),
        correct: Number(r.correct),
      }));
    },
    async exams(classId) {
      const { data, error } = await adult.rpc('class_exams', { p_class: classId });
      if (error) throw toTeacherError(error);
      return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
        studentId: String(r.student_id),
        nickname: String(r.nickname),
        examId: typeof r.exam_id === 'string' ? r.exam_id : null,
        region: typeof r.region === 'string' ? r.region : null,
        takenAt: typeof r.taken_at === 'string' ? r.taken_at : null,
        skill: asSkillId(r.skill),
        questions: Number(r.questions ?? 0),
        firstTry: Number(r.first_try ?? 0),
      }));
    },
    async startExam(classId, region, skill) {
      const { data, error } = await adult.rpc('start_class_exam', { p_class: classId, p_region: region, p_skill: skill });
      if (error) throw toTeacherError(error);
      const endsAt = Date.parse(String((data as { ends_at?: unknown } | null)?.ends_at ?? ''));
      if (!Number.isFinite(endsAt)) throw new TeacherError('network');
      return { endsAt };
    },
    async stopExam(classId) {
      const { error } = await adult.rpc('stop_class_session', { p_class: classId });
      if (error) throw toTeacherError(error);
    },
    async week(classId) {
      const { data, error } = await adult.rpc('class_week', { p_class: classId });
      if (error) throw toTeacherError(error);
      return parseClassWeek(data);
    },
    async setWeek(classId, skill, lastDay) {
      const { error } = await adult.rpc('set_class_week', { p_class: classId, p_skill: skill, p_ends: lastDay });
      if (error) throw toTeacherError(error);
    },
  };
}

let cached: ClassProgressBackend | null | undefined;

export function appClassProgressBackend(): ClassProgressBackend | null {
  if (cached === undefined) {
    const adult = getAdultSupabase();
    cached = adult ? supabaseClassProgressBackend(adult) : null;
  }
  return cached;
}
