import type { Point, RegionMap } from '@kalku/world';

/** Casillas por las que se anda (sin abrir zonas: las puertas cerradas no lo son). */
const WALK: ReadonlySet<string> = new Set(['grass', 'tallGrass', 'flowers', 'path', 'chest', 'boss', 'stairs', 'ford']);

/** ¿Se anda por esta casilla? (sin abrir zonas). */
export function isWalkTile(kind: string | undefined): boolean {
  return WALK.has(kind ?? '');
}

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

/** Media pantalla del juego, en casillas (la pantalla es de 30 × 17). */
export const HALF_SCREEN = { width: 15, height: 8 } as const;

/** Una media pantalla es transitable si se puede pisar al menos una de cada 10 casillas. */
export const MIN_WALKABLE_SHARE = 0.1;

/** Un trozo rectangular del mapa, en casillas. */
export interface MapCell {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * El mapa partido en medias pantallas, por filas (las del borde pueden ser más
 * pequeñas). Con borde natural (#229), solo la parte de dentro: el borde no se pisa.
 */
export function halfScreenCells(map: Pick<RegionMap, 'width' | 'height' | 'interior'>): MapCell[] {
  const area = map.interior ?? { x: 0, y: 0, width: map.width, height: map.height };
  const cells: MapCell[] = [];
  for (let y = area.y; y < area.y + area.height; y += HALF_SCREEN.height) {
    for (let x = area.x; x < area.x + area.width; x += HALF_SCREEN.width) {
      cells.push({ x, y, width: Math.min(HALF_SCREEN.width, area.x + area.width - x), height: Math.min(HALF_SCREEN.height, area.y + area.height - y) });
    }
  }
  return cells;
}

export function inCell(cell: MapCell, p: Point): boolean {
  return p.x >= cell.x && p.x < cell.x + cell.width && p.y >= cell.y && p.y < cell.y + cell.height;
}

/** ¿Se anda por esta media pantalla? (`reach`, de `reachableFromEntrance`). */
export function isTransitable(map: RegionMap, reach: Uint8Array, cell: MapCell): boolean {
  let walk = 0;
  for (let y = cell.y; y < cell.y + cell.height; y++) for (let x = cell.x; x < cell.x + cell.width; x++) walk += reach[y * map.width + x] ?? 0;
  return walk >= cell.width * cell.height * MIN_WALKABLE_SHARE;
}

/**
 * ¿Algún lugar hecho a mano (pueblo, zona, sala, gran hito…) asoma en esta
 * media pantalla? Una posta de Uni (#235) también cuenta: se descubre y se enciende.
 */
export function placeInCell(map: RegionMap, cell: MapCell): boolean {
  if ((map.posts ?? []).some((post) => inCell(cell, post.at))) return true;
  return map.places.some((p) => p.x < cell.x + cell.width && p.x + p.width > cell.x && p.y < cell.y + cell.height && p.y + p.height > cell.y);
}

/**
 * Medias pantallas transitables sin nada que hacer ni descubrir: ni un lugar
 * hecho a mano ni ninguno de los `spots` (chispitas…). Debería salir vacío.
 */
export function emptyHalfScreens(map: RegionMap, spots: readonly Point[]): MapCell[] {
  const reach = reachableFromEntrance(map);
  return halfScreenCells(map).filter((cell) => isTransitable(map, reach, cell) && !placeInCell(map, cell) && !spots.some((p) => inCell(cell, p)));
}
