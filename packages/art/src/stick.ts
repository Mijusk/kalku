import { hex, newGrid, setPx, type Grid } from './grid.js';
import { OUTLINE } from './palette.js';

/**
 * El joystick del móvil y la mano que enseña a moverse (debate del 20 dic 2026,
 * acta en /pulir-prodigy/debate/acta.md). Pixel art a escala 3: el anillo mide
 * 40 px de dibujo (120 px en pantalla) y el pomo 18 (54 px). Es un «corro de
 * tiza» hueco con doble contorno, para que se vea sobre el mapa gris y sobre
 * la nieve, con cuatro muescas porque el héroe solo anda en 4 direcciones.
 */

export type StickDirection = 'up' | 'down' | 'left' | 'right';

/** Tiza (el trazo del anillo, el pomo y la mano). */
export const CHALK = hex('#fbf0d6');
const CHALK_LIGHT = hex('#fffaf0');
const CHALK_SHADE = hex('#e0cfa6');
/** Dorado: lo bueno para ti (la muesca de la dirección que se empuja). */
export const STICK_GOLD = hex('#ffd84d');

export const STICK_RING_PX = 40;
export const STICK_KNOB_PX = 18;

const ANGLE: Record<StickDirection, number> = { right: 0, down: 90, left: 180, up: 270 };

/** Diferencia entre dos ángulos en grados (0–180). */
function angleGap(a: number, b: number): number {
  const d = Math.abs(((a - b) % 360) + 360) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * El anillo. `active` enciende en dorado la muesca y el trozo de anillo de esa
 * dirección; con `running` (corre solo) el trozo dorado es doble: también el
 * contorno de dentro.
 */
export function drawStickRing(active?: StickDirection, running = false): Grid {
  const size = STICK_RING_PX;
  const g = newGrid(size, size);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      const deg = (Math.atan2(y - c, x - c) * 180) / Math.PI;
      const lit = active !== undefined && angleGap(deg, ANGLE[active]) <= 36;
      if (d >= 14.5 && d < 17.5) setPx(g, x, y, lit ? STICK_GOLD : CHALK);
      else if (d >= 17.5 && d < 18.7) setPx(g, x, y, OUTLINE);
      else if (d >= 13.3 && d < 14.5) setPx(g, x, y, lit && running ? STICK_GOLD : OUTLINE);
    }
  }
  // Cuatro muescas: un triángulo que apunta hacia fuera, dentro del anillo.
  for (const dir of Object.keys(ANGLE) as StickDirection[]) {
    const fill = dir === active ? STICK_GOLD : CHALK;
    const rad = (ANGLE[dir] * Math.PI) / 180;
    const ux = Math.round(Math.cos(rad));
    const uy = Math.round(Math.sin(rad));
    // Punta a radio 12 y base a radio 9, 5 px de ancho en la base.
    for (let step = 0; step <= 3; step++) {
      const r = 12 - step;
      const half = step === 0 ? 0 : step;
      for (let k = -half - 1; k <= half + 1; k++) {
        const outline = k === -half - 1 || k === half + 1 || step === 3;
        const px = c + ux * r - uy * k;
        const py = c + uy * r + ux * k;
        setPx(g, Math.round(px), Math.round(py), outline ? OUTLINE : fill);
      }
    }
  }
  return g;
}

/** El pomo: un botón redondo de tiza, con la luz arriba a la izquierda. */
export function drawStickKnob(): Grid {
  const size = STICK_KNOB_PX;
  const g = newGrid(size, size);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d >= 8.6) continue;
      if (d >= 7.5) setPx(g, x, y, OUTLINE);
      else if (x - c + (y - c) < -5) setPx(g, x, y, CHALK_LIGHT);
      else if (x - c + (y - c) > 5) setPx(g, x, y, CHALK_SHADE);
      else setPx(g, x, y, CHALK);
    }
  }
  return g;
}

/** La mano que enseña a tocar y a arrastrar: el índice hacia arriba (la punta es donde toca). */
const HAND = [
  '.....kk.........',
  '....kwwk........',
  '....kwwk........',
  '....kwwk........',
  '....kwwkkk......',
  '....kwwkwwkk....',
  '.kk.kwwkwwkwkk..',
  'kwwkkwwkwwkwwwk.',
  'kwwwkwwwwwwwwwk.',
  '.kwwwwwwwwwwwwk.',
  '.kwwwwwwwwwwwsk.',
  '..kwwwwwwwwwssk.',
  '..kwwwwwwwwwsk..',
  '...kwwwwwwwssk..',
  '...kwwwwwwwsk...',
  '....kkkkkkkk....',
];

export const HAND_PX = 16;

export function drawHand(): Grid {
  const g = newGrid(HAND_PX, HAND.length);
  const colors: Record<string, number> = { k: OUTLINE, w: CHALK, s: CHALK_SHADE };
  HAND.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = colors[row[x] ?? '.'];
      if (color !== undefined) setPx(g, x, y, color);
    }
  });
  return g;
}
