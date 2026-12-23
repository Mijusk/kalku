import { createRng, randomSeed } from '@kalku/exercises';
import { celebrate, type CelebrationWeight } from './celebrations';
import { glyph, richNodes, type Glyph } from './icons';

/**
 * Efectos en HTML encima del canvas: números que saltan, carteles de racha
 * y confeti. Van en HTML (no en el canvas) para que los números se lean en
 * letra clara y nítida, nunca en fuente pixel.
 */

/** Con «reducir movimiento» (del sistema o del ajuste del juego), sin animaciones rápidas. */
import { reducedMotion } from './motion';
export { reducedMotion };

/** Posición en píxeles de #game de un punto del juego (coordenadas de Phaser). */
function toScreen(gameX: number, gameY: number, gameWidth: number): { x: number; y: number } | undefined {
  const host = document.getElementById('game');
  const canvas = host?.querySelector('canvas');
  if (!host || !canvas) return undefined;
  const hostRect = host.getBoundingClientRect();
  const rect = canvas.getBoundingClientRect();
  const scale = rect.width / gameWidth;
  return { x: rect.left - hostRect.left + gameX * scale, y: rect.top - hostRect.top + gameY * scale };
}

/** `gold`: el golpe a la primera (#213), dorado y grande. `weak`: el golpe a su debilidad (#178). */
export type FloatKind = 'damage' | 'big' | 'heal' | 'info' | 'coins' | 'gold' | 'weak' | 'say' | 'say-borron';

/** Texto que salta y sube desde un punto del juego y se quita solo. */
export function floatText(gameX: number, gameY: number, text: string, kind: FloatKind, gameWidth: number): void {
  floatGlyph(gameX, gameY, [], kind, gameWidth, text);
}

/** Iconos en pixel art (y un texto, si se pasa) que saltan y suben desde un punto del juego. */
export function floatGlyph(gameX: number, gameY: number, glyphs: readonly Glyph[], kind: FloatKind, gameWidth: number, text = ''): void {
  const pos = toScreen(gameX, gameY, gameWidth);
  const host = document.getElementById('game');
  if (!pos || !host) return;
  const el = document.createElement('div');
  el.className = `fx-float fx-${kind}${glyphs.length > 0 || text.includes('{icon:') ? ' has-icon' : ''}`;
  el.replaceChildren(...richNodes(text, 36));
  for (const g of glyphs) el.append(glyph(g, 36));
  el.setAttribute('aria-hidden', 'true');
  el.dataset.at = String(performance.now());
  el.style.left = `${pos.x}px`;
  el.style.top = `${pos.y}px`;
  // Una frase («Mía: ¡Lo tengo!») se queda más que un número: a los 6 años se lee despacio.
  const words = text.replace(/\{icon:[^}]*\}/g, '').trim().split(/\s+/).filter(Boolean).length;
  const ms = Math.min(2600, 1200 + Math.max(0, words - 1) * 350);
  el.style.animationDuration = `${ms}ms`;
  host.append(el);
  keepInside(el, host);
  setTimeout(() => el.remove(), ms + 100);
}

/** Quita los textos que saltan que ya llevan `ms` a la vista: con la escena acelerada, el nuevo no se monta encima del viejo. */
export function clearFloats(ms: number): void {
  const now = performance.now();
  document.querySelectorAll<HTMLElement>('#game .fx-float').forEach((el) => {
    if (now - Number(el.dataset.at) >= ms) el.remove();
  });
}

/** Lo que crece el texto al saltar (`fx-float` y `fx-weak-pop` en styles.css). */
const FLOAT_POP = 1.25;

/** Lo que sube el texto, en veces su alto, mientras aún se lee (luego se borra). */
const FLOAT_RISE = 1.8;

/**
 * Que el texto no se salga por los lados ni por arriba del dibujo: en el móvil en vertical
 * «¡Uh-uh! ¿Qué pasa?» o «¡Ahora tú!» se cortaban en el borde (revisión de
 * los 3 primeros minutos, 17 dic 2026).
 */
function keepInside(el: HTMLElement, host: HTMLElement): void {
  const canvas = host.querySelector('canvas');
  if (!canvas) return;
  const hostRect = host.getBoundingClientRect();
  const rect = canvas.getBoundingClientRect();
  const left = Math.max(rect.left, hostRect.left) - hostRect.left;
  const right = Math.min(rect.right, hostRect.right) - hostRect.left;
  // Al saltar se agranda un momento: se cuenta con ese ancho, o el «¡» del principio se corta.
  const half = (el.offsetWidth / 2) * FLOAT_POP;
  const pad = 8;
  // Por arriba también: sube mientras se borra, y en el móvil girado «¡Mis ojos!» salía ya medio fuera.
  const top = Math.max(rect.top, hostRect.top) - hostRect.top;
  el.style.top = `${Math.max(parseFloat(el.style.top), top + el.offsetHeight * FLOAT_RISE + pad)}px`;
  if (right - left < half * 2 + pad * 2) {
    el.style.left = `${(left + right) / 2}px`;
    return;
  }
  const x = parseFloat(el.style.left);
  el.style.left = `${Math.min(Math.max(x, left + half + pad), right - half - pad)}px`;
}

/** Cartel grande en el centro del combate (racha, «¡vuelve a brillar!»). */
/**
 * Aviso grande en medio de la pantalla. `tip` es un aviso de paso, más
 * pequeño y pegado arriba: en el combate no tapa a la criatura ni lo que
 * anuncia que va a hacer.
 */
export function banner(text: string, kind: 'streak' | 'win' | 'info' | 'tip' = 'info', ms = 1400, weight: CelebrationWeight = 'normal', icon?: Glyph): void {
  // En fila con las demás celebraciones: nunca dos a la vez ni encima de un fallo.
  celebrate(
    () => {
      const host = document.getElementById('game');
      if (!host) return 0;
      host.querySelector('.fx-banner')?.remove();
      const el = document.createElement('div');
      el.className = `fx-banner fx-banner-${kind}`;
      el.setAttribute('role', 'status');
      el.replaceChildren(...richNodes(text, 36));
      if (text.includes('{icon:')) el.classList.add('has-icon');
      // Un aviso largo (la fiesta del mes, por ejemplo) con letra algo menor: en el móvil tapaba medio mapa.
      if (text.replace(/\{icon:[^}]*\}/g, '').length > 44) el.classList.add('fx-banner-long');
      if (icon) {
        el.prepend(glyph(icon, 36));
        el.classList.add('has-icon');
      }
      host.append(el);
      setTimeout(() => el.remove(), ms);
      return ms;
    },
    weight,
    text,
  );
}

const CONFETTI_COLORS = ['#f4c542', '#5fd35f', '#8fd3ff', '#ff8fa3', '#ffffff', '#c39bff'];

/** Lluvia de confeti en #game. Con «reducir movimiento», no sale. */
export function confetti(pieces = 60): void {
  if (reducedMotion()) return;
  const host = document.getElementById('game');
  if (!host) return;
  const layer = document.createElement('div');
  layer.className = 'fx-confetti';
  layer.setAttribute('aria-hidden', 'true');
  // Solo decorativo, pero con semilla como todo lo aleatorio del juego.
  const rng = createRng(randomSeed());
  for (let i = 0; i < pieces; i++) {
    const p = document.createElement('span');
    p.style.left = `${rng.next() * 100}%`;
    p.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? '#fff';
    p.style.animationDelay = `${rng.next() * 0.5}s`;
    p.style.animationDuration = `${1.4 + rng.next() * 1.2}s`;
    p.style.setProperty('--drift', `${(rng.next() - 0.5) * 120}px`);
    p.style.setProperty('--spin', `${rng.next() * 720 - 360}deg`);
    layer.append(p);
  }
  host.append(layer);
  setTimeout(() => layer.remove(), 3200);
}

/** Quita todos los efectos que queden (al cambiar de escena). */
export function clearFx(): void {
  document.querySelectorAll('#game .fx-float, #game .fx-banner, #game .fx-confetti').forEach((e) => e.remove());
}
