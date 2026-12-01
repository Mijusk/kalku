import type { SupabaseClient } from '@supabase/supabase-js';
import { SKILLS, type Locale } from '@kalku/exercises';
import { tr, trf, type StringKey } from './i18n';
import { getAdultSupabase } from './supabase';
import { toTeacherError } from './teacher';

/**
 * Fin de curso (#156) y registro de accesos (#157): exportar y borrar los datos de una clase o de todo
 * el centro, y ver quién ha entrado y qué ha hecho. Lo comprueba todo el servidor; aquí solo se
 * llama y se da forma al resultado (CSV, justificante y etiquetas del registro).
 */

export interface ExportedStudent {
  nickname: string;
  /** `false` si el alumno nunca entró con su tarjeta (no tiene progreso). */
  joined: boolean;
  progress: { skill: string; mastery: number; attempts: number; correct: number }[];
}

export interface ClassExport {
  class: string;
  exported_at: string;
  students: ExportedStudent[];
}

/** Números del borrado, para el justificante. */
export interface DeletionReceipt {
  /** Solo al borrar el centro. */
  classes?: number;
  students: number;
  deleted_accounts: number;
  kept_family_accounts: number;
  at: string;
}

export type AccessAction = 'panel_open' | 'report_view' | 'class_export' | 'class_end' | 'school_delete';

export interface AccessEntry {
  at: string;
  action: AccessAction;
  classId: string | null;
  detail: Record<string, number>;
  isMe: boolean;
  role: 'director' | 'docente';
  /** Etiqueta corta y fija por adulto (4 letras), o `null` si ya borró su cuenta. */
  who: string | null;
}

export interface SchoolDataBackend {
  /** Lo apunta el panel; si falla no se enseña nada (no debe impedir trabajar). */
  logAccess(action: 'panel_open' | 'report_view', classId?: string): Promise<void>;
  accessLog(): Promise<AccessEntry[]>;
  exportClass(classId: string): Promise<ClassExport>;
  endClass(classId: string): Promise<DeletionReceipt>;
  deleteSchool(): Promise<DeletionReceipt>;
}

/** Palabra que hay que escribir para confirmar un borrado (como en GitHub): evita borrar sin querer. */
export const CONFIRM_WORD: Record<Locale, string> = { es: 'BORRAR', ca: 'ESBORRAR' };

/** ¿Lo escrito confirma el borrado? Sin distinguir mayúsculas ni espacios alrededor. */
export function confirmsDeletion(typed: string, locale: Locale): boolean {
  return typed.trim().toUpperCase() === CONFIRM_WORD[locale];
}

function skillLabel(id: string, locale: Locale): string {
  return SKILLS.find((s) => s.id === id)?.name[locale] ?? id;
}

/** Celda de CSV: entre comillas si hace falta, y sin fórmulas (Excel ejecuta lo que empieza por = + - @). */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** La clase exportada como CSV (una fila por alumno y habilidad), con cabecera en el idioma pedido. */
export function classExportCsv(data: ClassExport, locale: Locale): string {
  const head = (['dataCsvStudent', 'dataCsvSkill', 'dataCsvMastery', 'dataCsvAttempts', 'dataCsvCorrect'] as const).map((k) => tr(k, locale));
  const rows: (string | number)[][] = [head];
  for (const s of data.students) {
    if (s.progress.length === 0) rows.push([s.nickname, '', 0, 0, 0]);
    for (const p of s.progress) rows.push([s.nickname, skillLabel(p.skill, locale), Math.round(p.mastery), p.attempts, p.correct]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** Nombre de fichero seguro para la descarga: «kalku-3a-2027-06-20.csv». */
export function exportFileName(className: string, isoDate: string, ext: 'csv' | 'json'): string {
  const slug = className
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `kalku-${slug || 'clase'}-${isoDate.slice(0, 10)}.${ext}`;
}

/** Fecha y hora para el justificante, en hora de Madrid. */
export function receiptDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' }).format(new Date(iso));
}

/** Las líneas del justificante de borrado, listo para imprimir y archivar. */
export function receiptLines(r: DeletionReceipt, what: { kind: 'class' | 'school'; name: string }, locale: Locale): string[] {
  const lines = [
    tr('receiptTitle', locale),
    trf(what.kind === 'class' ? 'receiptClass' : 'receiptSchool', locale, { name: what.name }),
    trf('receiptDate', locale, { date: receiptDate(r.at, locale) }),
  ];
  if (r.classes !== undefined) lines.push(trf('receiptClasses', locale, { n: r.classes }));
  lines.push(
    trf('receiptStudents', locale, { n: r.students }),
    trf('receiptDeleted', locale, { n: r.deleted_accounts }),
    trf('receiptKept', locale, { n: r.kept_family_accounts }),
    tr('receiptBackups', locale),
  );
  return lines;
}

const ACTION_TEXT: Record<AccessAction, StringKey> = {
  panel_open: 'logPanelOpen',
  report_view: 'logReportView',
  class_export: 'logClassExport',
  class_end: 'logClassEnd',
  school_delete: 'logSchoolDelete',
};

/** Una línea del registro: «20 de junio de 2027, 10:15 · Tú · Descargó una clase (24 alumnos)». */
export function accessLine(e: AccessEntry, locale: Locale): string {
  const who = e.isMe ? tr('logYou', locale) : `${tr(e.role === 'director' ? 'logDirector' : 'logTeacher', locale)}${e.who ? ` ${e.who}` : ''}`;
  const n = e.detail.students;
  const extra = typeof n === 'number' && e.action !== 'panel_open' && e.action !== 'report_view' ? ` (${trf('logStudents', locale, { n })})` : '';
  return `${receiptDate(e.at, locale)} · ${who} · ${tr(ACTION_TEXT[e.action], locale)}${extra}`;
}

function numbers(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (typeof value === 'object' && value !== null) for (const [k, v] of Object.entries(value)) if (typeof v === 'number') out[k] = v;
  return out;
}

function receipt(value: unknown): DeletionReceipt {
  const n = numbers(value);
  const at = typeof value === 'object' && value !== null && 'at' in value ? String((value as { at: unknown }).at) : new Date().toISOString();
  return { ...(n.classes !== undefined ? { classes: n.classes } : {}), students: n.students ?? 0, deleted_accounts: n.deleted_accounts ?? 0, kept_family_accounts: n.kept_family_accounts ?? 0, at };
}

const ACTIONS: readonly AccessAction[] = ['panel_open', 'report_view', 'class_export', 'class_end', 'school_delete'];

export function supabaseSchoolDataBackend(adult: SupabaseClient): SchoolDataBackend {
  return {
    async logAccess(action, classId) {
      await adult.rpc('log_adult_access', { p_action: action, p_class: classId ?? null });
    },
    async accessLog() {
      const { data, error } = await adult.rpc('my_access_log', { p_limit: 200 });
      if (error) throw toTeacherError(error);
      return ((data ?? []) as Record<string, unknown>[])
        .filter((r) => ACTIONS.includes(r.action as AccessAction))
        .map((r) => ({
          at: String(r.at),
          action: r.action as AccessAction,
          classId: r.class_id ? String(r.class_id) : null,
          detail: numbers(r.detail),
          isMe: r.is_me === true,
          role: r.role === 'director' ? 'director' : 'docente',
          who: r.who ? String(r.who) : null,
        }));
    },
    async exportClass(classId) {
      const { data, error } = await adult.rpc('export_class', { p_class: classId });
      if (error || !data) throw toTeacherError(error);
      return data as ClassExport;
    },
    async endClass(classId) {
      const { data, error } = await adult.rpc('end_class', { p_class: classId });
      if (error) throw toTeacherError(error);
      return receipt(data);
    },
    async deleteSchool() {
      const { data, error } = await adult.rpc('delete_school_data');
      if (error) throw toTeacherError(error);
      return receipt(data);
    },
  };
}

let cached: SchoolDataBackend | null | undefined;

export function appSchoolDataBackend(): SchoolDataBackend | null {
  if (cached === undefined) {
    const adult = getAdultSupabase();
    cached = adult ? supabaseSchoolDataBackend(adult) : null;
  }
  return cached;
}
