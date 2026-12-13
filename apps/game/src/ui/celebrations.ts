/**
 * Una cosa a la vez (revisión con niños simulados del 13 dic 2026, cambio 2
 * del comité): las celebraciones (avisos grandes, gema, subir de nivel) salen
 * en fila, nunca dos a la vez, y nunca encima de un fallo.
 *
 * - Cada celebración dice cuánto dura; la siguiente espera a que acabe.
 * - Si el panel enseña un fallo («Así se hace… Esta vez no sale»), la fila
 *   espera a que el niño pase a otra cosa. Lo que espera demasiado se pierde
 *   (era del momento), salvo lo importante (la gema, subir de nivel).
 * - Lo que no importa tanto (la racha) no hace cola: si hay algo, se salta.
 */

export type CelebrationWeight = 'big' | 'normal' | 'small';

interface Job {
  run: () => number;
  weight: CelebrationWeight;
  key: string | undefined;
  queuedAt: number;
}

/** Hueco entre una celebración y la siguiente, para que se note que son dos. */
const GAP_MS = 150;
/** Lo normal que lleve esperando más de esto ya no tiene sentido. */
const STALE_MS = 6000;
/** Lo importante espera hasta esto (luego sale igualmente). */
const BIG_STALE_MS = 20000;
/** Cada cuánto se mira si el fallo ya se ha ido. */
const RETRY_MS = 250;
/** Como mucho, esto en cola. */
const MAX_PENDING = 4;

let busyUntil = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const pending: Job[] = [];

/** ¿Hay un fallo en pantalla? Entonces no se celebra nada encima. */
function failureShowing(): boolean {
  if (typeof document === 'undefined') return false;
  return document.querySelector('.panel[data-state="how"], .panel[data-state="stuck"]') !== null;
}

function schedule(ms: number): void {
  if (timer !== undefined) clearTimeout(timer);
  timer = setTimeout(pump, Math.max(0, ms));
}

function pump(): void {
  timer = undefined;
  const now = Date.now();
  // Fuera lo que ya no toca.
  for (let i = pending.length - 1; i >= 0; i--) {
    const job = pending[i];
    if (job && now - job.queuedAt > (job.weight === 'big' ? BIG_STALE_MS : STALE_MS)) pending.splice(i, 1);
  }
  if (pending.length === 0) return;
  if (now < busyUntil) return schedule(busyUntil - now);
  if (failureShowing()) return schedule(RETRY_MS);
  const job = pending.shift();
  if (!job) return;
  const ms = job.run();
  busyUntil = Date.now() + Math.max(0, ms) + GAP_MS;
  if (pending.length > 0) schedule(busyUntil - Date.now());
}

/**
 * Pide sacar una celebración. `run` la pinta y devuelve cuánto dura (ms).
 * `key`: si ya hay una igual en cola, no se repite.
 */
export function celebrate(run: () => number, weight: CelebrationWeight = 'normal', key?: string): void {
  const now = Date.now();
  const free = pending.length === 0 && now >= busyUntil && !failureShowing();
  if (free) {
    const ms = run();
    busyUntil = Date.now() + Math.max(0, ms) + GAP_MS;
    return;
  }
  if (weight === 'small') return;
  if (key !== undefined && pending.some((j) => j.key === key)) return;
  if (pending.length >= MAX_PENDING) {
    // Se hace sitio quitando lo menos importante.
    const drop = pending.findIndex((j) => j.weight !== 'big');
    if (drop < 0 || weight !== 'big') return;
    pending.splice(drop, 1);
  }
  pending.push({ run, weight, key, queuedAt: now });
  schedule(Math.max(RETRY_MS, busyUntil - now));
}

/** Al cambiar de escena: lo que esperaba era de la escena anterior (la gema y subir de nivel, no: se ven igual). */
export function clearCelebrations(): void {
  for (let i = pending.length - 1; i >= 0; i--) if (pending[i]?.weight !== 'big') pending.splice(i, 1);
}

/** Solo para los tests. */
export function pendingCelebrations(): number {
  return pending.length;
}

/** Solo para los tests: vacía la fila y deja la pantalla libre. */
export function resetCelebrations(): void {
  pending.length = 0;
  busyUntil = 0;
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
}
