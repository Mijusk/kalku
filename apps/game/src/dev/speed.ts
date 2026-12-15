/**
 * Velocidad de prueba (x2, x4…): todo el juego va más rápido para pasarse la
 * historia entera con el jugador simulado (docs/PRUEBA-JUGADORES.md) o para
 * que Luis la repase sin esperar a cada animación.
 *
 * Solo existe donde existe el panel de desarrollo (local y vistas previas) o con
 * `?prueba`; la web publicada nunca lo activa. Se pide con `?velocidad=4` o
 * desde el panel DEV (se recuerda en la pestaña con sessionStorage).
 *
 * Cómo: el reloj que ven Phaser y los temporizadores corre `factor` veces más
 * deprisa (performance.now, requestAnimationFrame, setTimeout, setInterval) y
 * las animaciones CSS se reproducen a `factor`. El día (Date) no se toca: las
 * cosas del día, como la Torre o el cofre, siguen el calendario de verdad.
 */
export const SPEED_KEY = 'kalku.velocidad';

/** Velocidades que ofrece el panel DEV. */
export const SPEEDS = [1, 2, 4, 8] as const;

/** La velocidad pedida por la dirección o guardada en la pestaña (1 si ninguna). */
export function requestedSpeed(): number {
  const fromUrl = Number(new URLSearchParams(window.location.search).get('velocidad'));
  if (Number.isFinite(fromUrl) && fromUrl > 0) {
    sessionStorage.setItem(SPEED_KEY, String(fromUrl));
    return Math.min(fromUrl, 16);
  }
  const kept = Number(sessionStorage.getItem(SPEED_KEY));
  return Number.isFinite(kept) && kept > 0 ? Math.min(kept, 16) : 1;
}

let current = 1;

export function currentSpeed(): number {
  return current;
}

/** Acelera el reloj de la página. Hay que llamarlo antes de crear el juego de Phaser. */
export function installSpeed(factor: number): void {
  if (!(factor > 1) || current !== 1) return;
  current = factor;
  const realNow = performance.now.bind(performance);
  const origin = realNow();
  const warp = (t: number): number => origin + (t - origin) * factor;
  performance.now = () => warp(realNow());

  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb: FrameRequestCallback) => raf((t) => cb(warp(t)));

  const timeout = window.setTimeout.bind(window);
  const interval = window.setInterval.bind(window);
  window.setTimeout = ((handler: TimerHandler, ms?: number, ...rest: unknown[]) =>
    timeout(handler, Math.max(0, (ms ?? 0) / factor), ...rest)) as typeof window.setTimeout;
  window.setInterval = ((handler: TimerHandler, ms?: number, ...rest: unknown[]) =>
    interval(handler, Math.max(1, (ms ?? 0) / factor), ...rest)) as typeof window.setInterval;

  // Las animaciones y transiciones CSS (cortinas, ventanas que entran) también van deprisa.
  interval(() => {
    for (const a of document.getAnimations()) if (a.playbackRate !== factor) a.playbackRate = factor;
  }, 50);
}
