import { createRng } from '@kalku/exercises';
import { valueNoise } from './noise.js';
import type { BorderKind, BorderSpec, Point, Rect, Side, TileKind } from './types.js';

/** Ancho del borde natural (#229), en casillas: el mapa crece esto por cada lado. */
export const BORDER_TILES = 4;

/** Anillos de fuera del borde que nunca se pisan (salvo los caminos de salida). El de dentro va a trozos. */
export const BORDER_SOLID = 3;

/** Casilla de cada tipo de borde. */
const BORDER_TILE: Readonly<Record<BorderKind, TileKind>> = {
  forest: 'tree',
  sea: 'water',
  mountain: 'rock',
};

/** Hacia dónde se sale por cada lado. */
const OUTWARD: Readonly<Record<Side, Point>> = {
  north: { x: 0, y: -1 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
  east: { x: 1, y: 0 },
};

/** Anillo del borde de una casilla: 0 es el de fuera del todo; `BORDER_TILES` o más, la parte de dentro. */
export function borderRing(x: number, y: number, width: number, height: number): number {
  return Math.min(x, y, width - 1 - x, height - 1 - y);
}

/** El lado del mapa más cercano a la casilla (en empate, norte y sur antes que este y oeste). */
export function nearestSide(x: number, y: number, width: number, height: number): Side {
  const d: [Side, number][] = [
    ['north', y],
    ['south', height - 1 - y],
    ['west', x],
    ['east', width - 1 - x],
  ];
  let best = d[0] as [Side, number];
  for (const entry of d) if (entry[1] < best[1]) best = entry;
  return best[0];
}

/** El lado de la parte de dentro en el que está una casilla de su borde. */
export function sideOf(p: Point, width: number, height: number): Side {
  if (p.y === 0) return 'north';
  if (p.y === height - 1) return 'south';
  if (p.x === 0) return 'west';
  return 'east';
}

/**
 * Pone el borde natural alrededor de la parte de dentro: los anillos de fuera
 * enteros y el de dentro a trozos (con ruido), para que la orilla o el linde
 * del bosque no salgan rectos. Donde el anillo de dentro no lleva borde sigue
 * lo que hay al lado dentro del mapa. Marca como fijas (`locked`) las casillas
 * de los anillos que nunca se pisan.
 */
export function paintBorder(
  tiles: TileKind[],
  locked: Uint8Array,
  width: number,
  height: number,
  interior: Rect,
  spec: BorderSpec,
  seed: number,
): void {
  const noise = valueNoise(width, height, 3, 2, createRng(seed ^ 0x2f6b3a));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ring = borderRing(x, y, width, height);
      if (ring >= BORDER_TILES) continue;
      const i = y * width + x;
      const solid = ring < BORDER_SOLID || (noise[i] ?? 0) > 0.45;
      if (solid) {
        tiles[i] = BORDER_TILE[spec[nearestSide(x, y, width, height)]];
        if (ring < BORDER_SOLID) locked[i] = 1;
        continue;
      }
      // Sigue lo que hay justo dentro (sin camino: el camino solo cruza el borde por las salidas).
      const inside = clampInto(interior, { x, y });
      const kind = tiles[inside.y * width + inside.x] ?? 'grass';
      tiles[i] = kind === 'tree' || kind === 'water' || kind === 'rock' || kind === 'tallGrass' || kind === 'flowers' ? kind : 'grass';
    }
  }
}

/**
 * Camino de salida por el borde: de la casilla de dentro `from` (en el borde
 * de la parte de dentro) hacia fuera hasta tocar el borde del mapa. Devuelve
 * sus casillas, de dentro hacia fuera, sin contar `from`.
 */
export function corridorFrom(from: Point, side: Side, border: number): Point[] {
  const d = OUTWARD[side];
  return Array.from({ length: border }, (_, k) => ({ x: from.x + d.x * (k + 1), y: from.y + d.y * (k + 1) }));
}

/** La casilla de la parte de dentro más cercana a `p`. */
export function clampInto(r: Rect, p: Point): Point {
  return {
    x: Math.min(r.x + r.width - 1, Math.max(r.x, p.x)),
    y: Math.min(r.y + r.height - 1, Math.max(r.y, p.y)),
  };
}
