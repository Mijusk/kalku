import type { SkillId } from '@kalku/exercises';
import { ClassLoginError, setPartnerCloser, type ClassCredentials, type ClassEntry, type ClassLoginBackend } from './classLogin';
import { memoryQueue, type QueueStore } from './offlineQueue';
import { fromServerRows, type PlayerProgress } from './progress';
import { AnswerRejected, type AnswerBody, type Backend, type ServerSkills } from './sync';

/**
 * Pareja de clase (#274; acta `/mnt/project-files/debate-pareja-clase/debate.md`).
 * En un aparato de clase, el segundo entra con su tarjeta y juega con su propia
 * sesión, que vive solo en memoria: nada suyo se escribe en `localStorage`,
 * `sessionStorage` ni IndexedDB. Sus respuestas salen siempre por su cliente
 * (nunca por la cola de la app) y, al acabar, lo que no se pudo enviar se borra,
 * igual que al «Salir» de un aparato compartido (#53).
 */

export const PAIR_CLASS = {
  /** Respuestas sin enviar que se guardan en memoria como mucho. */
  maxQueue: 200,
  /** Lo que se espera a enviar lo pendiente al cerrar. */
  closeMs: 3000,
  /** Sin ningún toque en este tiempo, la partida se para y se cierra al segundo. */
  idleMs: 15 * 60 * 1000,
} as const;

/** Lo que hace falta del servidor con la sesión del segundo. Nunca `signInAnonymously` ni subir el progreso del primero. */
export type PartnerBackend = Pick<Backend, 'userId' | 'fetchChild' | 'fetchProgress' | 'save' | 'answer'>;

/** El nivel del segundo, bajado a memoria. `null` si nunca ha jugado o no se pudo leer: entonces elige curso. */
export interface PartnerLevel {
  profile: PlayerProgress['profile'];
  grade: number | null;
  band: PlayerProgress['band'];
}

export interface PartnerEntry extends ClassEntry {
  level: PartnerLevel | null;
}

/** ¿Ha jugado algo? */
function played(profile: PlayerProgress['profile']): boolean {
  return Object.values(profile).some((s) => (s?.attempts ?? 0) > 0);
}

/** Lee el nivel del segundo con su sesión. Nunca lanza: sin red o sin datos, `null`. */
export async function partnerLevel(backend: PartnerBackend, childId: string): Promise<PartnerLevel | null> {
  try {
    const [child, rows] = await Promise.all([backend.fetchChild(childId), backend.fetchProgress(childId)]);
    const progress = fromServerRows(child?.extra, rows);
    if (!played(progress.profile)) return null;
    return { profile: progress.profile, grade: progress.grade, band: progress.band };
  } catch {
    return null;
  }
}

/**
 * Entra el segundo: pide su sesión (a 3 horas) en su cliente en memoria y baja su nivel.
 * Si la tarjeta es del que ya está dentro, cierra esa sesión y lanza `ClassLoginError('self')`.
 * No toca la copia local ni la sesión del primero.
 */
export async function enterPairPartner(
  login: ClassLoginBackend,
  backend: PartnerBackend,
  classId: string,
  credentials: ClassCredentials,
  first: { childId: string | null; studentId: string | null },
): Promise<PartnerEntry> {
  const entry =
    credentials.kind === 'animal'
      ? await login.enterWithAnimal(classId, credentials.studentId, credentials.animal)
      : await login.enterWithCode(classId, credentials.code);
  const studentId = entry.studentId ?? (credentials.kind === 'animal' ? credentials.studentId : null);
  const same = (first.childId !== null && entry.childId === first.childId) || (first.studentId !== null && studentId === first.studentId);
  if (same) {
    await login.signOut().catch(() => undefined);
    throw new ClassLoginError('self');
  }
  return { ...entry, studentId, level: await partnerLevel(backend, entry.childId) };
}

export interface CloseResult {
  /** Respuestas que no llegaron al servidor y se han borrado. */
  lost: number;
}

/** El envío del segundo: su cola en memoria, su XP y cómo cerrar su sesión. */
export interface PartnerSender {
  /** Pone la respuesta en su cola y envía lo pendiente. Devuelve el dominio del servidor o `null`. */
  send(body: AnswerBody): Promise<ServerSkills | null>;
  /** Vuelve a intentar lo pendiente (al cambiar de turno o al volver la red). */
  retry(): Promise<ServerSkills | null>;
  /** XP ganada en esta partida (se escribe una vez, al cerrar). */
  addXp(n: number): void;
  /** Respuestas esperando a enviarse. */
  pending(): number;
  /** Respuestas que ya se sabe que no llegarán (sin sesión o cola llena). */
  lost(): number;
  /** Envía lo pendiente y la XP (como mucho `closeMs`), borra la cola y cierra su sesión. Se puede llamar varias veces. */
  close(waitMs?: number): Promise<CloseResult>;
  readonly closed: boolean;
}

/** Espera como mucho `ms` a `task`; después sigue pase lo que pase. */
async function upTo(ms: number, task: () => Promise<unknown>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([task().catch(() => undefined), new Promise<void>((resolve) => (timer = setTimeout(resolve, ms)))]);
  clearTimeout(timer);
}

export function createPartnerSender(backend: PartnerBackend, childId: string, signOut: () => Promise<void>, queue: QueueStore = memoryQueue()): PartnerSender {
  let count = 0;
  let lost = 0;
  let xp = 0;
  let closed = false;
  let closing: Promise<CloseResult> | undefined;
  let chain: Promise<unknown> = Promise.resolve();

  /** Envía en orden. Aceptada, repetida o no válida: sale. Sin sesión o sin ficha: sale y no llega. Sin red: se queda. */
  const drain = async (): Promise<ServerSkills | null> => {
    let skills: ServerSkills | null = null;
    for (const item of await queue.all()) {
      try {
        const got = await backend.answer(item.body);
        skills = { ...(skills ?? {}), ...got };
      } catch (e) {
        if (e instanceof AnswerRejected && ((e.status === 409 && e.code === 'repeated') || e.status === 400 || e.status === 422)) {
          // Ya estaba o no vale: no se reintenta.
        } else if (e instanceof AnswerRejected && (e.status === 401 || e.status === 403 || e.code === 'no-child')) {
          lost++;
        } else {
          break;
        }
      }
      await queue.remove(item.id);
      count = Math.max(0, count - 1);
    }
    return skills;
  };
  const queued = <T>(task: () => Promise<T>): Promise<T> => {
    const result = chain.then(task);
    chain = result.catch(() => undefined);
    return result;
  };

  const sender: PartnerSender = {
    get closed() {
      return closed;
    },
    send(body) {
      if (closed) return Promise.resolve(null);
      return queued(async () => {
        if (count >= PAIR_CLASS.maxQueue) lost++;
        else {
          await queue.add(body);
          count++;
        }
        return drain();
      });
    },
    retry() {
      if (closed || count === 0) return Promise.resolve(null);
      return queued(drain);
    },
    addXp(n) {
      if (!closed && n > 0) xp += n;
    },
    pending: () => count,
    lost: () => lost,
    close(waitMs = PAIR_CLASS.closeMs) {
      closing ??= (async () => {
        closed = true;
        await upTo(waitMs, async () => {
          await queued(drain);
          if (xp > 0) {
            // La XP se suma a la que tenga ahora en el servidor, con su sesión.
            const child = await backend.fetchChild(childId);
            if (child) {
              const extra = typeof child.extra === 'object' && child.extra !== null && !Array.isArray(child.extra) ? { ...(child.extra as Record<string, unknown>) } : {};
              extra.xp = (typeof extra.xp === 'number' ? extra.xp : 0) + xp;
              await backend.save(childId, child.nickname, extra);
              xp = 0;
            }
          }
        });
        lost += count;
        count = 0;
        await queue.clear().catch(() => undefined);
        await upTo(1000, signOut);
        return { lost };
      })();
      return closing;
    },
  };
  return sender;
}

/** Pone el dominio que devolvió el servidor en el perfil en memoria del segundo. */
export function withServerSkills(profile: PlayerProgress['profile'], skills: ServerSkills | null): PlayerProgress['profile'] {
  if (!skills) return profile;
  const next = { ...profile };
  for (const [skill, value] of Object.entries(skills)) if (value) next[skill as SkillId] = value;
  return next;
}

/** Registra el envío abierto para que «Salir» del aparato lo cierre antes que lo suyo. */
export function registerPartner(sender: PartnerSender): void {
  setPartnerCloser(async () => {
    await sender.close();
  });
}

/** Ya cerrado: «Salir» no tiene que hacer nada más con él. */
export function unregisterPartner(): void {
  setPartnerCloser(undefined);
}
