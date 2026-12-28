import type { Point, RegionMap } from '@kalku/world';
import { distanceToPlace, reachableFromEntrance } from './mapSpots.js';
import { sparkSpots } from './sparks.js';
import { TOWER_PLACE, towerSpot } from './tower.js';

/** Dónde está el Corro (`corro.ts`) en el mapa: un redondel de losas donde espera Nora. */
const FLOOR: ReadonlySet<string> = new Set(['grass', 'flowers']);
/** Medidas del corro en el mapa, en casillas. */
export const CORRO_SIZE = { width: 3, height: 2 } as const;

export interface CorroSpot {
  /** Esquina de arriba a la izquierda del redondel. */
  at: Point;
  /** Donde espera Nora (casilla de arriba, en medio). */
  nora: Point;
  /** La casilla que se pisa para jugar (abajo, en medio). */
  door: Point;
  /** Todas las que ocupa: ahí no cae nada más. */
  tiles: Point[];
}

/** Lo que siempre está en el mismo sitio y no puede quedar debajo de nada: la Torre del día y el Corro. */
export function fixedTiles(map: RegionMap, regionId: string): Point[] {
  return [...(towerSpot(map, regionId)?.tiles ?? []), ...(corroSpot(map, regionId)?.tiles ?? [])];
}

const spotCache = new WeakMap<RegionMap, Map<string, CorroSpot | undefined>>();

/**
 * Dónde está el Corro en esta región: siempre el mismo sitio, en un claro a
 * entre 2 y 14 casillas del sitio principal, donde se llega andando y sin
 * pisar chispitas ni la Torre del día. Es suelo: se puede cruzar.
 */
export function corroSpot(map: RegionMap, regionId: string): CorroSpot | undefined {
  const cached = spotCache.get(map);
  if (cached?.has(regionId)) return cached.get(regionId);
  const spot = findCorroSpot(map, regionId);
  spotCache.set(map, (cached ?? new Map<string, CorroSpot | undefined>()).set(regionId, spot));
  return spot;
}

function findCorroSpot(map: RegionMap, regionId: string): CorroSpot | undefined {
  const { width, height, tiles } = map;
  const place = map.places.find((p) => p.id === TOWER_PLACE[regionId]) ?? map.places.find((p) => p.zone === undefined && p.room === undefined);
  if (!place) return undefined;
  const reach = reachableFromEntrance(map);
  const busy = new Set(sparkSpots(map, regionId).map((s) => s.tile.y * width + s.tile.x));
  for (const t of towerSpot(map, regionId)?.tiles ?? []) busy.add(t.y * width + t.x);
  const free = (x: number, y: number): boolean => {
    const i = y * width + x;
    return x >= 0 && y >= 0 && x < width && y < height && FLOOR.has(tiles[i] ?? '') && reach[i] === 1 && !busy.has(i) && distanceToPlace(map, { x, y }) > 1;
  };
  let best: { x: number; y: number; d: number } | undefined;
  for (let y = 1; y < height - CORRO_SIZE.height; y++) {
    for (let x = 0; x <= width - CORRO_SIZE.width; x++) {
      const dx = Math.max(place.x - (x + 2), 0, x - (place.x + place.width - 1));
      const dy = Math.max(place.y - (y + 1), 0, y - (place.y + place.height - 1));
      const d = dx + dy;
      if (d < 2 || d > 14 || (best && d >= best.d)) continue;
      let ok = true;
      // Y una fila libre debajo, para llegar sin rodeos.
      for (let ty = y; ty <= y + CORRO_SIZE.height && ok; ty++) for (let tx = x; tx < x + CORRO_SIZE.width && ok; tx++) ok = free(tx, ty);
      if (ok) best = { x, y, d };
    }
  }
  if (!best) return undefined;
  const { x, y } = best;
  const out: Point[] = [];
  for (let ty = y; ty < y + CORRO_SIZE.height; ty++) for (let tx = x; tx < x + CORRO_SIZE.width; tx++) out.push({ x: tx, y: ty });
  return { at: { x, y }, nora: { x: x + 1, y }, door: { x: x + 1, y: y + 1 }, tiles: out };
}
