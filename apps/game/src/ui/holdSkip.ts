import type { Locale } from '@kalku/exercises';
import { tr } from '../i18n';
import { reducedMotion } from './fx';

/** Cuánto hay que mantener pulsado «Saltar» (debate de la entrada: un niño de 6 años toca todo lo que brilla). */
export const HOLD_SKIP_MS = 1000;

/**
 * «Saltar» que se mantiene pulsado un segundo, con un anillo que se llena para
 * que se entienda sin leer. Siempre en la misma esquina. Con el teclado (Enter
 * o espacio sobre el botón) salta al momento: quien llega ahí es un adulto.
 * Devuelve una función que lo quita.
 */
export function holdSkipButton(locale: Locale, onSkip: () => void, instant = false): () => void {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = 'btn btn-small hold-skip';
  node.setAttribute('aria-label', tr('holdSkipAria', locale));
  const ring = document.createElement('span');
  ring.className = 'hold-skip-ring';
  ring.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.textContent = tr('skip', locale);
  node.append(ring, label);
  let started = 0;
  let frame = 0;
  let done = false;
  const set = (p: number): void => node.style.setProperty('--hold', String(Math.max(0, Math.min(1, p))));
  const stop = (): void => {
    cancelAnimationFrame(frame);
    started = 0;
    set(0);
  };
  const fire = (): void => {
    if (done) return;
    done = true;
    stop();
    onSkip();
  };
  const tick = (): void => {
    if (!started) return;
    const p = (performance.now() - started) / HOLD_SKIP_MS;
    set(p);
    if (p >= 1) fire();
    else frame = requestAnimationFrame(tick);
  };
  node.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (done) return;
    started = performance.now();
    if (reducedMotion()) set(0.5);
    frame = requestAnimationFrame(tick);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel'] as const) node.addEventListener(ev, stop);
  node.addEventListener('click', (e) => {
    e.stopPropagation();
    // Un clic de teclado (sin puntero) salta al momento; y un toque, si la entrada ya se vio en este aparato (clase).
    if (e.detail === 0 || instant) fire();
  });
  document.getElementById('app')?.append(node);
  return () => {
    stop();
    node.remove();
  };
}
