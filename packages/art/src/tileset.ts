import { autotile, WATER_TILES_8, PATH_TILES_8, validMasks, type Landscape, type TileKind, type RegionMap, type WorldMap } from '@kalku/world';
import { createRng } from '@kalku/exercises';
import { getPx, type Grid, type Sheet } from './grid.js';
import { BOULDER_TOPS, DECOR_KINDS, DEFAULT_LANDSCAPE, drawDecor, drawTreeShape, GROUND_IDS, GROUNDS, LANDSCAPE_ART, TREE_SHAPES, type GroundId } from './landscapes.js';
import { drawBossMark, drawBoulder, drawFlowers, drawGrass, drawPath, drawTallGrass, drawWater, WATER_FRAMES } from './tiles.js';

/** Cuántas hierbas lisas distintas hay por suelo; el mapa elige una según la casilla. */
export const GRASS_VARIANTS = 4;
export const FLOWER_VARIANTS = 2;
export const TALL_GRASS_VARIANTS = 2;

/** Máscaras de vecinas posibles (modo 8) y su posición dentro del grupo de agua o camino. */
const MASKS = validMasks(8);

/**
 * Casillas de un suelo, en el orden en que van en el tileset. Cada suelo
 * (`GROUNDS`) tiene las suyas: hierba, flores, hierba alta, jefe, adornos,
 * árboles, rocas grandes y camino (con la hierba de su orilla del mismo color).
 */
const OFFSET = {
  grass: 0,
  flowers: GRASS_VARIANTS,
  tallGrass: GRASS_VARIANTS + FLOWER_VARIANTS,
  boss: GRASS_VARIANTS + FLOWER_VARIANTS + TALL_GRASS_VARIANTS,
  decor: GRASS_VARIANTS + FLOWER_VARIANTS + TALL_GRASS_VARIANTS + 1,
  tree: GRASS_VARIANTS + FLOWER_VARIANTS + TALL_GRASS_VARIANTS + 1 + DECOR_KINDS.length,
  boulder: GRASS_VARIANTS + FLOWER_VARIANTS + TALL_GRASS_VARIANTS + 1 + DECOR_KINDS.length + TREE_SHAPES.length,
  path: GRASS_VARIANTS + FLOWER_VARIANTS + TALL_GRASS_VARIANTS + 1 + DECOR_KINDS.length + TREE_SHAPES.length + BOULDER_TOPS.length,
} as const;

/** Casillas de cada suelo. */
const PER_GROUND = OFFSET.path + MASKS.length;

/** Casillas del suelo (todo menos el agua): no cambian con la animación. */
export const GROUND_TILESET_SIZE = PER_GROUND * GROUND_IDS.length;

/** Casillas del agua: una por máscara de vecinas. Van después de las del suelo y son las que se animan. */
export const WATER_TILESET_SIZE = MASKS.length;

/** Cuántos fotogramas tiene el tileset entero (suelo y agua). */
export const TILESET_SIZE = GROUND_TILESET_SIZE + WATER_TILESET_SIZE;

/** Columnas del tileset al hacer su textura: así no pasa del ancho máximo de textura de un móvil. */
export const TILESET_COLUMNS = 32;

/** Las casillas de un suelo, en orden (ver `OFFSET`). */
function groundGrids(id: GroundId): Grid[] {
  const ground = GROUNDS[id];
  const grids: Grid[] = [];
  for (let i = 0; i < GRASS_VARIANTS; i++) grids.push(drawGrass(100 + i, ground));
  for (let i = 0; i < FLOWER_VARIANTS; i++) grids.push(drawFlowers(120 + i, ground));
  for (let i = 0; i < TALL_GRASS_VARIANTS; i++) grids.push(drawTallGrass(130 + i, ground));
  grids.push(drawBossMark(150, ground));
  // La piedrecita usa la semilla de siempre (110); los demás adornos, la suya.
  DECOR_KINDS.forEach((kind, k) => grids.push(drawDecor(kind, kind === 'pebble' ? 110 : 170 + k, ground)));
  for (const shape of TREE_SHAPES) grids.push(drawTreeShape(shape, 140, ground));
  for (const top of BOULDER_TOPS) grids.push(drawBoulder(160, ground, top));
  for (const mask of MASKS) grids.push(drawPath(mask, ground));
  return grids;
}

/** Las casillas del suelo de todos los paisajes (sin el agua). */
export function groundTilesetGrids(): Grid[] {
  return GROUND_IDS.flatMap(groundGrids);
}

/** Las casillas del agua en el fotograma `waterFrame` (0–2) de su animación. */
export function waterTilesetGrids(waterFrame: number): Grid[] {
  return MASKS.map((mask) => drawWater(mask, waterFrame % WATER_FRAMES));
}

/**
 * Dibuja el tileset entero: primero el suelo de cada paisaje y luego una de
 * agua por cada máscara de vecinas. `waterFrame` (0–2) es el fotograma de la
 * animación del agua. Las casas y la tienda no están aquí: se dibujan enteras
 * con `drawBuilding` sobre una hierba.
 */
export function tilesetGrids(waterFrame: number): Grid[] {
  return [...groundTilesetGrids(), ...waterTilesetGrids(waterFrame)];
}

/** Fotograma de una hierba lisa (0 … GRASS_VARIANTS − 1) del suelo de siempre. */
export function grassFrame(variant: number): number {
  return OFFSET.grass + (variant % GRASS_VARIANTS);
}

/** Fotograma de unas flores (0 … FLOWER_VARIANTS − 1) del suelo de siempre. */
export function flowerFrame(variant: number): number {
  return OFFSET.flowers + (variant % FLOWER_VARIANTS);
}

/** Paisaje de cada casilla del mapa (el de su barrio; sin barrios, la pradera). */
export function landscapeAt(map: WorldMap & Partial<Pick<RegionMap, 'districts' | 'districtOf'>>, i: number): Landscape {
  const d = map.districtOf?.[i];
  return (d === undefined ? undefined : map.districts?.[d]?.landscape) ?? DEFAULT_LANDSCAPE;
}

/**
 * Fotograma del tileset para cada casilla del mapa, por filas. El agua y el
 * camino eligen su dibujo según sus vecinas (`autotile`); el suelo, los
 * árboles, las rocas y los adornos salen del paisaje del barrio de la casilla
 * (`LANDSCAPE_ART`), y las variantes, de la casilla y la semilla. Con la misma
 * semilla sale siempre lo mismo.
 */
export function tilemapData(map: WorldMap & Partial<Pick<RegionMap, 'districts' | 'districtOf'>>, seed: number): number[][] {
  const water = autotile(map, WATER_TILES_8);
  const path = autotile(map, PATH_TILES_8);

  const frameAt = (x: number, y: number): number => {
    const i = y * map.width + x;
    const kind: TileKind = map.tiles[i] ?? 'grass';
    if (kind === 'water') return GROUND_TILESET_SIZE + Math.max(0, water[i] ?? 0);
    const art = LANDSCAPE_ART[landscapeAt(map, i)];
    const base = GROUND_IDS.indexOf(art.ground) * PER_GROUND;
    if (kind === 'path') return base + OFFSET.path + Math.max(0, path[i] ?? 0);
    const rng = createRng(Math.imul(seed ^ 0x9e3779b9, 31) + y * 7919 + x * 104729);
    switch (kind) {
      case 'tree':
        return base + OFFSET.tree + TREE_SHAPES.indexOf(rng.pick(art.trees));
      case 'boss':
        return base + OFFSET.boss;
      case 'rock':
        return base + OFFSET.boulder + BOULDER_TOPS.indexOf(art.boulder);
      case 'flowers':
        return base + OFFSET.flowers + rng.int(0, FLOWER_VARIANTS - 1);
      case 'tallGrass':
        return base + OFFSET.tallGrass + rng.int(0, TALL_GRASS_VARIANTS - 1);
      default:
        // Hierba, y debajo de casas y tienda. Algún adorno del paisaje, solo donde se anda.
        if (kind === 'grass' && rng.chance(art.decorChance)) return base + OFFSET.decor + DECOR_KINDS.indexOf(rng.pick(art.decor));
        return base + OFFSET.grass + rng.int(0, GRASS_VARIANTS - 1);
    }
  };
  return Array.from({ length: map.height }, (_, y) => Array.from({ length: map.width }, (_, x) => frameAt(x, y)));
}

/**
 * Varias casillas del mismo tamaño en una rejilla de `columns` columnas (por
 * filas), lista para la textura de un tileset. La última fila puede quedar a medias.
 */
export function toTileSheet(grids: readonly Grid[], columns: number = TILESET_COLUMNS): Sheet {
  const first = grids[0];
  if (first === undefined) throw new RangeError('Un tileset necesita al menos una casilla');
  const cell = first.width;
  const cols = Math.min(columns, grids.length);
  const rows = Math.ceil(grids.length / cols);
  const width = cols * cell;
  const height = rows * first.height;
  const rgba = new Uint8ClampedArray(width * height * 4);
  grids.forEach((g, k) => {
    if (g.width !== cell || g.height !== first.height) throw new RangeError(`La casilla ${k} no mide ${cell}×${first.height}`);
    const ox = (k % cols) * cell;
    const oy = Math.floor(k / cols) * first.height;
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        const color = getPx(g, x, y);
        if (color < 0) continue;
        const i = ((oy + y) * width + ox + x) * 4;
        rgba[i] = (color >> 16) & 255;
        rgba[i + 1] = (color >> 8) & 255;
        rgba[i + 2] = color & 255;
        rgba[i + 3] = 255;
      }
    }
  });
  return { width, height, cell, rgba };
}
