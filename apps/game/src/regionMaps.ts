import { tilemapData } from '@kalku/art';
import { generateRegion, type RegionMap, type RegionSpec } from '@kalku/world';

/** El mapa de una región ya generado y sus fotogramas del suelo, listos para el tilemap. */
export interface CachedRegionMap {
  readonly map: RegionMap;
  readonly ground: readonly (readonly number[])[];
}

/**
 * Mapas ya generados en esta sesión (#227): al volver de un combate, de una
 * sala o de la casa no se rehace el mapa, se reutiliza. Con la misma región y
 * semilla el mapa sale siempre igual, así que guardarlo no cambia nada de lo
 * que se ve. Solo vive en memoria (no se guarda en el navegador).
 */
const cache = new Map<string, CachedRegionMap>();

/** El mapa de una región: la primera vez se genera y las siguientes sale de la memoria. */
export function regionMap(spec: RegionSpec): CachedRegionMap {
  const key = `${spec.id}:${spec.seed}`;
  const found = cache.get(key);
  if (found) return found;
  const map = generateRegion(spec, spec.seed);
  const entry: CachedRegionMap = { map, ground: tilemapData(map, spec.seed) };
  cache.set(key, entry);
  return entry;
}

/** Cuántos mapas hay guardados (para las pruebas). */
export function cachedRegionMaps(): number {
  return cache.size;
}
