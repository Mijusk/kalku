import { blit, hex, newGrid, setPx, type Grid } from './grid.js';
import { CHARACTER_PX } from './character.js';
import { GOLD, OUTLINE, WHITE } from './palette.js';

/** Ancho y alto de la bici, en píxeles: más ancha que el personaje, para que las ruedas se vean a los lados. */
export const BIKE_W = 24;
export const BIKE_H = 11;
/** Fotogramas de la bici: los radios giran. */
export const BIKE_FRAMES = 2;
/** Alto y ancho del personaje montado en bici (el personaje en medio; las ruedas asoman a los lados y debajo). */
export const RIDER_H = CHARACTER_PX + 5;
export const RIDER_W = BIKE_W;

/**
 * Cómo es una bici, como datos: colores del cuadro y de las ruedas y los
 * detalles que se le van poniendo al mejorarla. Una bici nueva es una
 * entrada de datos, no un dibujo suelto.
 */
export interface BikeLook {
  /** Color del cuadro. */
  readonly frame: string;
  /** Llanta y buje (el centro de la rueda). */
  readonly rim: string;
  /** Manchas de óxido en el cuadro (la bici «justita» del principio). */
  readonly rust?: string;
  /** Plato de los pedales dorado (la bici con marchas). */
  readonly gears?: boolean;
  /** Rayo dorado en el cuadro (la bici más rápida). */
  readonly bolt?: boolean;
  /** Cesta delante del manillar. */
  readonly basket?: string;
}

/** Una línea de un píxel de grosor entre dos puntos (Bresenham). */
function line(g: Grid, x0: number, y0: number, x1: number, y1: number, color: number): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPx(g, x, y, color);
    if (x === x1 && y === y1) return;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** Rueda de radio 4 con cubierta oscura, llanta de color y radios que giran según el fotograma. */
function wheel(g: Grid, cx: number, cy: number, rim: number, frame: number): void {
  for (let y = -5; y <= 5; y++) {
    for (let x = -5; x <= 5; x++) {
      const d = Math.hypot(x, y);
      if (d > 3.2 && d <= 4.3) setPx(g, cx + x, cy + y, OUTLINE);
      else if (d > 2.4 && d <= 3.2) setPx(g, cx + x, cy + y, rim);
    }
  }
  // Radios: en cruz o en aspa, para que parezca que la rueda gira.
  const spokes = frame % 2 === 0 ? [[1, 0], [2, 0], [-1, 0], [-2, 0], [0, 1], [0, 2], [0, -1], [0, -2]] : [[1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (const [x, y] of spokes as [number, number][]) setPx(g, cx + x, cy + y, WHITE);
  setPx(g, cx, cy, rim);
}

/**
 * La bici vista de lado, de 24×11: dos ruedas, el cuadro en triángulo, el
 * sillín y el manillar. Contorno oscuro en las ruedas; las mejoras se ven
 * como detalles (óxido, plato dorado, rayo, cesta).
 */
export function drawBike(look: BikeLook, frame = 0): Grid {
  const g = newGrid(BIKE_W, BIKE_H);
  const frameColor = hex(look.frame);
  const rim = hex(look.rim);
  wheel(g, 4, 6, rim, frame);
  wheel(g, 19, 6, rim, frame);
  // Cuadro: rueda de atrás → sillín → pedales → rueda de atrás; tubo de arriba y horquilla.
  line(g, 4, 6, 9, 2, frameColor);
  line(g, 9, 2, 12, 6, frameColor);
  line(g, 4, 6, 12, 6, frameColor);
  line(g, 9, 2, 17, 2, frameColor);
  line(g, 12, 6, 17, 2, frameColor);
  line(g, 17, 2, 19, 6, frameColor);
  // Sillín y manillar, oscuros.
  for (let x = 7; x <= 10; x++) setPx(g, x, 1, OUTLINE);
  line(g, 17, 2, 17, 0, OUTLINE);
  setPx(g, 16, 0, OUTLINE);
  setPx(g, 18, 0, OUTLINE);
  if (look.rust !== undefined) {
    const rust = hex(look.rust);
    setPx(g, 6, 4, rust);
    setPx(g, 14, 2, rust);
    setPx(g, 8, 6, rust);
  }
  if (look.gears) {
    for (const [x, y] of [[12, 6], [11, 7], [12, 7], [13, 7], [12, 8]] as const) setPx(g, x, y, GOLD);
  }
  if (look.bolt) {
    // Un zigzag dorado en el tubo de arriba.
    for (const [x, y] of [[11, 2], [12, 3], [13, 2], [14, 3], [15, 2]] as const) setPx(g, x, y, GOLD);
  }
  if (look.basket !== undefined) {
    const basket = hex(look.basket);
    for (let x = 19; x <= 22; x++) setPx(g, x, 1, basket);
    for (let x = 19; x <= 22; x++) setPx(g, x, 2, OUTLINE);
  }
  return g;
}

/**
 * El personaje montado en la bici, de 24×21: la bici detrás y el personaje
 * en medio, encima, con las piernas sobre el cuadro y las ruedas a los lados.
 */
export function drawRider(character: Grid, bike: Grid): Grid {
  const g = newGrid(RIDER_W, RIDER_H);
  blit(g, bike, 0, RIDER_H - BIKE_H);
  blit(g, character, Math.floor((RIDER_W - CHARACTER_PX) / 2), 0);
  return g;
}
