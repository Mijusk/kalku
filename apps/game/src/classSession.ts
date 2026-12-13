import type { SupabaseClient } from '@supabase/supabase-js';
import { parseClassWeek, parseLiveStatus, parseMySession, weekFocus, type ClassWeek, type LiveStatus, type MySession } from '@kalku/content';
import type { MasteryProfile, SkillId } from '@kalku/exercises';
import { getAdultSupabase, getSupabase } from './supabase';
import { TeacherError, toTeacherError } from './teacher';

/**
 * Sesión corta del docente y clase en directo (#127). El docente (con su cuenta, en
 * la pizarra o en «Mis clases») empieza un rato de clase; el servidor solo da el
 * total de aciertos de la clase. Los aparatos de los niños preguntan si hay un
 * rato en marcha y, mientras dura, juegan esa habilidad a su nivel.
 */

export interface LiveClass {
  id: string;
  name: string;
}

/** Lo que la pizarra necesita del servidor (se sustituye por uno falso en los tests). */
export interface ClassSessionBackend {
  /** ¿Hay un docente con sesión en este navegador? */
  signedIn(): Promise<boolean>;
  listClasses(): Promise<LiveClass[]>;
  start(classId: string, skill: SkillId, minutes: number): Promise<{ endsAt: number }>;
  stop(classId: string): Promise<void>;
  status(classId: string): Promise<LiveStatus>;
}

export function supabaseClassSessionBackend(adult: SupabaseClient): ClassSessionBackend {
  return {
    async signedIn() {
      const { data } = await adult.auth.getSession();
      const user = data.session?.user;
      return Boolean(user && !user.is_anonymous);
    },
    async listClasses() {
      const { data, error } = await adult.from('classes').select('id, name').order('created_at');
      if (error) throw toTeacherError(error);
      return ((data ?? []) as { id: unknown; name: unknown }[]).map((c) => ({ id: String(c.id), name: String(c.name) }));
    },
    async start(classId, skill, minutes) {
      const { data, error } = await adult.rpc('start_class_session', { p_class: classId, p_skill: skill, p_minutes: minutes });
      if (error) throw toTeacherError(error);
      const endsAt = Date.parse(String((data as { ends_at?: unknown } | null)?.ends_at ?? ''));
      if (!Number.isFinite(endsAt)) throw new TeacherError('network');
      return { endsAt };
    },
    async stop(classId) {
      const { error } = await adult.rpc('stop_class_session', { p_class: classId });
      if (error) throw toTeacherError(error);
    },
    async status(classId) {
      const { data, error } = await adult.rpc('class_session_status', { p_class: classId });
      if (error) throw toTeacherError(error);
      const status = parseLiveStatus(data);
      if (!status) throw new TeacherError('network');
      return status;
    },
  };
}

let cached: ClassSessionBackend | null | undefined;

/** Backend de la clase en directo (null sin variables de entorno). */
export function appClassSessionBackend(): ClassSessionBackend | null {
  if (cached === undefined) {
    const adult = getAdultSupabase();
    cached = adult ? supabaseClassSessionBackend(adult) : null;
  }
  return cached;
}

// ---------- En el aparato del niño ----------

/** En `sessionStorage`: el rato de clase en marcha (se va al cerrar la pestaña, como la sesión del alumno). */
export const SESSION_KEY = 'kalku:class-session';

interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function sessionStore(): Store | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

export function readMySession(store: Store | undefined = sessionStore()): MySession | null {
  try {
    return parseMySession(JSON.parse(store?.getItem(SESSION_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

export function writeMySession(session: MySession | null, store: Store | undefined = sessionStore()): void {
  try {
    if (session) store?.setItem(SESSION_KEY, JSON.stringify(session));
    else store?.removeItem?.(SESSION_KEY);
  } catch {
    // Sin almacenamiento: el niño juega lo suyo.
  }
}

/** La habilidad del rato de clase si sigue en marcha ahora; si no, null. */
export function activeSessionSkill(now = Date.now(), store: Store | undefined = sessionStore()): SkillId | null {
  const session = readMySession(store);
  return session && session.endsAt > now ? session.skill : null;
}

/** Los últimos minutos del rato, en los que se abren la tienda, el armario y la casa (modo aula). */
export const ITEMS_OPEN_LAST_MS = 5 * 60_000;

/**
 * Modo aula (revisión del 13 dic, cambio 4): durante un rato de clase, la
 * tienda, el armario y la casa esperan a los últimos 5 minutos («se abren al
 * final de la clase»). Sin rato en marcha, siempre abiertos.
 */
export function itemsWaitForClassEnd(now = Date.now(), store: Store | undefined = sessionStore()): boolean {
  const session = readMySession(store);
  return session !== null && session.endsAt - now > ITEMS_OPEN_LAST_MS;
}

/** Prueba de clase ya hecha en este aparato: `región@inicio`, para no repetirla en el mismo rato. */
export const CLASS_EXAM_DONE_KEY = 'kalku:class-exam-done';

const examKey = (session: MySession): string => `${session.exam ?? ''}@${session.startedAt ?? session.endsAt}`;

/** La región de la prueba de clase en marcha si este niño aún no la ha hecho; si no, null. */
export function activeClassExam(now = Date.now(), store: Store | undefined = sessionStore()): string | null {
  const session = readMySession(store);
  if (!session?.exam || session.endsAt <= now) return null;
  try {
    if (store?.getItem(CLASS_EXAM_DONE_KEY) === examKey(session)) return null;
  } catch {
    // Sin almacenamiento se puede hacer: el informe se queda con la última.
  }
  return session.exam;
}

/** Apunta que este niño ya ha hecho la prueba del rato en marcha. */
export function markClassExamDone(store: Store | undefined = sessionStore()): void {
  const session = readMySession(store);
  if (!session?.exam) return;
  try {
    store?.setItem(CLASS_EXAM_DONE_KEY, examKey(session));
  } catch {
    // Nada.
  }
}

/** Pregunta al servidor (con la cuenta del alumno) si su clase tiene un rato en marcha. Sin red, deja lo que hubiera. */
export async function fetchMySession(client: SupabaseClient | null = getSupabase()): Promise<MySession | null | undefined> {
  if (!client) return undefined;
  try {
    const { data, error } = await client.rpc('my_class_session');
    if (error) return undefined;
    return parseMySession(data);
  } catch {
    return undefined;
  }
}

// ---------- «Lo de esta semana» (revisión del 13 dic, cambio 4) ----------

/** En `sessionStorage`, como el rato de clase: se va al cerrar la pestaña. */
export const WEEK_KEY = 'kalku:class-week';

export function readMyWeek(store: Store | undefined = sessionStore()): ClassWeek | null {
  try {
    return parseClassWeek(JSON.parse(store?.getItem(WEEK_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

export function writeMyWeek(week: ClassWeek | null, store: Store | undefined = sessionStore()): void {
  try {
    if (week) store?.setItem(WEEK_KEY, JSON.stringify(week));
    else store?.removeItem?.(WEEK_KEY);
  } catch {
    // Sin almacenamiento: el niño juega lo suyo.
  }
}

/** Pregunta al servidor lo de esta semana de su clase. Sin red, `undefined` (se deja lo que hubiera). */
export async function fetchMyWeek(client: SupabaseClient | null = getSupabase()): Promise<ClassWeek | null | undefined> {
  if (!client) return undefined;
  try {
    const { data, error } = await client.rpc('my_class_week');
    if (error) return undefined;
    return parseClassWeek(data);
  } catch {
    return undefined;
  }
}

/** La habilidad que lleva su mezcla esta semana (a su nivel), o nada. */
export function activeWeekFocus(profile: MasteryProfile, now = Date.now(), store: Store | undefined = sessionStore()): SkillId | undefined {
  return weekFocus(profile, readMyWeek(store), now);
}

export type SessionChange = { kind: 'start'; session: MySession } | { kind: 'end' };

/**
 * Qué ha cambiado entre lo que había y lo que dice el servidor: un rato que
 * empieza (o cambia de habilidad o de prueba) o uno que se acaba. `undefined` del servidor
 * es «sin red»: no cambia nada.
 */
export function sessionChange(before: MySession | null, after: MySession | null | undefined, now: number): SessionChange | null {
  if (after === undefined) return before && before.endsAt <= now ? { kind: 'end' } : null;
  const wasOn = before !== null && before.endsAt > now;
  const isOn = after !== null && after.endsAt > now;
  if (isOn && (!wasOn || before?.skill !== after.skill || before?.exam !== after.exam)) return { kind: 'start', session: after };
  if (wasOn && !isOn) return { kind: 'end' };
  if (!wasOn && before !== null && !isOn) return { kind: 'end' };
  return null;
}
