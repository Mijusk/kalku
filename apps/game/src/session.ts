import { newStopBell, snoozeStopBell, type Band, type StopBellState } from '@kalku/content';

/**
 * El rato de juego de hoy, solo en memoria (#263): cuánto se ha jugado con la
 * pestaña a la vista, lo que se ha hecho (para que Uni lo diga al proponer
 * parar), la campana de parar y cuándo preguntó Uni «¿Cómo vas?». Nada de esto
 * se guarda ni se envía: al cerrar el juego, se olvida.
 */

let played = 0;
let since: number | undefined;

function now(): number {
  return typeof performance === 'undefined' ? Date.now() : performance.now();
}

function visible(): boolean {
  return typeof document === 'undefined' || document.visibilityState !== 'hidden';
}

/** Empieza a contar (al arrancar el juego). Con la pestaña escondida no cuenta. */
export function startPlayClock(): void {
  if (typeof document === 'undefined') return;
  since = visible() ? now() : undefined;
  document.addEventListener('visibilitychange', () => {
    if (visible()) since = now();
    else if (since !== undefined) {
      played += now() - since;
      since = undefined;
    }
  });
}

/** Milisegundos jugados con la pestaña a la vista desde que se abrió el juego. */
export function playedMs(): number {
  return played + (since !== undefined ? now() - since : 0);
}

/** Lo hecho hoy (en esta sesión): para «Hoy has resuelto…». */
export const today = { answers: 0, rescued: 0 };

export function noteSessionAnswer(correct: boolean): void {
  if (correct) today.answers += 1;
}

export function noteSessionRescue(): void {
  today.rescued += 1;
}

let bell: StopBellState | undefined;
let bellBand: Band | undefined;

/** La campana de parar de esta sesión (cambia con el tono si se cambia en los ajustes). */
export function stopBell(band: Band): StopBellState {
  if (!bell || bellBand !== band) {
    bell = newStopBell(band);
    bellBand = band;
  }
  return bell;
}

/** «Un poco más»: la campana vuelve más tarde. */
export function snoozeBell(band: Band): void {
  bell = snoozeStopBell(stopBell(band), band, playedMs());
}

let moodAsked: number | undefined;

export function moodAskedAt(): number | undefined {
  return moodAsked;
}

export function markMoodAsked(): void {
  moodAsked = playedMs();
}

/** Para los tests y las pruebas con Playwright: adelanta el reloj de juego. */
export function addPlayedMs(ms: number): void {
  played += ms;
}
