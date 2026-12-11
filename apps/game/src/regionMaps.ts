import { tilemapData } from '@kalku/art';
import { generateRegion, openShortcut, type RegionMap, type RegionSpec } from '@kalku/world';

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
const cache = new Map<string, RegionMap>();
/** Cada mapa con sus atajos abiertos (#237) y el dibujo de su suelo. */
const entries = new Map<string, CachedRegionMap>();

/**
 * Lo que se dibuja (no lo que se pisa): el paso de un secreto escondido (#238)
 * se ve como lo que lo disfraza (un árbol, una roca o un barranco) aunque se
 * pueda pisar.
 */
export function disguised(map: RegionMap): RegionMap {
  if (!map.hidden || map.hidden.length === 0) return map;
  const tiles = map.tiles.slice();
  for (const h of map.hidden) for (const p of h.passage) tiles[p.y * map.width + p.x] = h.disguise;
  return { ...map, tiles };
}

/**
 * El mapa de una región: la primera vez se genera y las siguientes sale de la
 * memoria. Con los atajos de `opened` ya abiertos (se pisan y se dibujan
 * abiertos); los que no son de esta región no cuentan.
 */
export function regionMap(spec: RegionSpec, opened: readonly string[] = []): CachedRegionMap {
  const key = `${spec.id}:${spec.seed}`;
  let base = cache.get(key);
  if (!base) {
    base = generateRegion(spec, spec.seed);
    cache.set(key, base);
  }
  const open = (base.shortcuts ?? []).filter((s) => opened.includes(s.id));
  const entryKey = `${key}:${open.map((s) => s.id).join(',')}`;
  const found = entries.get(entryKey);
  if (found) return found;
  const map = open.reduce((m, s) => openShortcut(m, s), base);
  const entry: CachedRegionMap = { map, ground: tilemapData(disguised(map), spec.seed) };
  entries.set(entryKey, entry);
  return entry;
}

/** Cuántos mapas hay guardados (para las pruebas). */
export function cachedRegionMaps(): number {
  return cache.size;
}
