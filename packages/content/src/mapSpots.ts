import type { Point, RegionMap } from '@kalku/world';

/** Casillas por las que se anda (sin abrir zonas: las puertas cerradas no lo son). */
const WALK: ReadonlySet<string> = new Set(['grass', 'tallGrass', 'flowers', 'path', 'chest', 'boss']);

/**
 * Casillas a las que se llega andando desde la entrada del mapa, sin abrir
 * zonas. `reach[y * width + x]` vale 1 si se llega.
 */
export function reachableFromEntrance(map: RegionMap): Uint8Array {
  const { width, height, tiles } = map;
  const seen = new Uint8Array(tiles.length);
  const start = map.entrance.y * width + map.entrance.x;
  const queue = [start];
  seen[start] = 1;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (seen[n] || !WALK.has(tiles[n] ?? '')) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  return seen;
}

/** Distancia (en cruz) de una casilla al lugar hecho a mano más cercano (0 si está dentro). */
export function distanceToPlace(map: RegionMap, p: Point): number {
  let best = Infinity;
  for (const place of map.places) {
    const dx = Math.max(place.x - p.x, 0, p.x - (place.x + place.width - 1));
    const dy = Math.max(place.y - p.y, 0, p.y - (place.y + place.height - 1));
    best = Math.min(best, dx + dy);
  }
  return best;
}
