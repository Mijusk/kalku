import { CORRO_ROWS, SLAB } from '@kalku/art';
import type { CorroRound, CorroSeat } from '@kalku/content';

/**
 * Dónde va cada cosa en la pantalla del Corro. Funciones puras: la escena solo
 * las pinta. El suelo se ve entero siempre, también en un móvil en vertical
 * con el teclado abierto.
 */

export interface CorroLayout {
  /** Cuántas veces se agrandan las losas y los personajes (enteros: los píxeles no se emborronan). */
  scale: number;
  horizon: number;
  /** Centro de cada losa, por filas de arriba abajo. */
  slabs: { x: number; y: number }[];
  /** Los pies de cada jugador: el 0 a la izquierda y el 1 a la derecha. */
  heroes: readonly [{ x: number; y: number }, { x: number; y: number }];
  heroScale: number;
  /** Los pies de los vecinos que miran, detrás del suelo. */
  crowd: { x: number; y: number }[];
}

const COLUMNS = Math.max(...CORRO_ROWS);
/** Alto del personaje en píxeles de dibujo. */
const HERO = 16;
/** Franja de arriba para el marcador (HTML). */
const TOP = 44;
const CROWD = 5;

export function corroLayout(size: { width: number; height: number }): CorroLayout {
  const { width, height } = size;
  const ring = { w: COLUMNS * SLAB.width, h: CORRO_ROWS.length * SLAB.height };
  // Al lado del suelo caben los jugadores solo si sobra ancho; si no, van delante, a los dos lados.
  const side = width >= ring.w * 2 + HERO * 3 * 2 + 24;
  const heroScale = side ? 3 : 2;
  const below = side ? 0 : HERO * heroScale + 6;
  const fits = (s: number): boolean => ring.w * s <= width - 8 && ring.h * s + below <= height - TOP - HERO * 2;
  const scale = fits(3) && side && width >= ring.w * 3 + HERO * heroScale * 2 + 24 ? 3 : fits(2) ? 2 : 1;
  const w = ring.w * scale;
  const h = ring.h * scale;
  const free = Math.max(0, height - TOP - HERO * 2 - h - below);
  const top = Math.round(TOP + HERO * 2 + free * 0.5);
  const cx = Math.round(width / 2);
  const slabs = CORRO_ROWS.flatMap((n, row) =>
    Array.from({ length: n }, (_, i) => ({
      x: Math.round(cx + (i - (n - 1) / 2) * SLAB.width * scale),
      y: Math.round(top + (row + 0.5) * SLAB.height * scale),
    })),
  );
  const gap = Math.round(w / 2 + (HERO * heroScale) / 2 + 8);
  const feet = side ? Math.round(top + h * 0.5 + (HERO * heroScale) / 2) : top + h + below;
  const at = side ? gap : Math.round(w * 0.36);
  const horizon = Math.max(TOP, top - 6);
  return {
    scale,
    horizon,
    slabs,
    heroes: [
      { x: cx - at, y: feet },
      { x: cx + at, y: feet },
    ],
    heroScale,
    crowd: Array.from({ length: CROWD }, (_, i) => ({ x: Math.round(cx + (i - (CROWD - 1) / 2) * Math.min(48, w / CROWD)), y: top - 2 - (i % 2) * 3 })),
  };
}

/** Los dos gestos se quedan a la vista este rato antes de lanzarse (ms). */
export const HOLD_MS = 500;
/** Lo que tardan en chocar (ms). */
export const FLIGHT_MS = 450;
/** Cuándo se sabe quién gana la ronda, desde que se enseñan los gestos (ms; también en `corro.css`). */
export const HIT_MS = HOLD_MS + FLIGHT_MS;

/** Las losas en el orden en que las pinta cada uno: el 0 desde la izquierda y el 1 desde la derecha, hasta encontrarse. */
export function paintOrder(slabs: readonly { x: number; y: number }[], seat: CorroSeat): number[] {
  const middle = slabs.reduce((sum, s) => sum + s.y, 0) / Math.max(1, slabs.length);
  return slabs
    .map((_, i) => i)
    .sort((a, b) => {
      const [p, q] = [slabs[a] as { x: number; y: number }, slabs[b] as { x: number; y: number }];
      const dx = seat === 0 ? p.x - q.x : q.x - p.x;
      return dx !== 0 ? dx : Math.abs(p.y - middle) - Math.abs(q.y - middle) || p.y - q.y;
    });
}

/** De quién es cada losa después de estas rondas (`undefined`: sin pintar). Nunca pinta dos veces la misma. */
export function paintedSlabs(slabs: readonly { x: number; y: number }[], history: readonly CorroRound[]): (CorroSeat | undefined)[] {
  const owner: (CorroSeat | undefined)[] = slabs.map(() => undefined);
  for (const seat of [0, 1] as const) {
    let left = history.reduce((sum, r) => sum + r.tiles[seat], 0);
    for (const i of paintOrder(slabs, seat)) {
      if (left <= 0) break;
      if (owner[i] !== undefined) continue;
      owner[i] = seat;
      left -= 1;
    }
  }
  return owner;
}
