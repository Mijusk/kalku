import { generateRegion, REGIONS, type Landscape } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import {
  BOULDER_TOPS,
  DECOR_KINDS,
  drawDecor,
  drawTreeShape,
  EMPTY,
  getPx,
  GROUND_IDS,
  GROUND_TILESET_SIZE,
  GROUNDS,
  groundTilesetGrids,
  LANDSCAPE_ART,
  landscapeAt,
  TILE_PX,
  tilemapData,
  TILESET_COLUMNS,
  TILESET_SIZE,
  toTileSheet,
  TREE_SHAPES,
  WATER_TILESET_SIZE,
  waterTilesetGrids,
  type Grid,
} from '../src/index.js';

/**
 * Paisajes de los barrios (#230, #232): cada paisaje con su suelo, dos o tres
 * formas de árbol y sus adornos, todo dibujado por código.
 */
const same = (a: Grid, b: Grid): boolean => a.px.length === b.px.length && a.px.every((v, i) => v === b.px[i]);

describe('paisajes (#230)', () => {
  it('cada paisaje de las regiones tiene dibujo, con dos o tres formas de árbol y al menos dos adornos', () => {
    const used = new Set<Landscape>(REGIONS.flatMap((r) => (r.districts ?? []).map((d) => d.landscape)));
    for (const landscape of used) {
      const art = LANDSCAPE_ART[landscape];
      expect(art, landscape).toBeDefined();
      const shapes = new Set(art.trees);
      expect(shapes.size, landscape).toBeGreaterThanOrEqual(2);
      expect(shapes.size, landscape).toBeLessThanOrEqual(3);
      expect(new Set(art.decor).size, landscape).toBeGreaterThanOrEqual(2);
      expect(art.decorChance).toBeGreaterThan(0);
      expect(art.decorChance).toBeLessThan(0.2);
    }
  });

  it('cada región mezcla al menos dos suelos y cuatro formas de árbol entre sus barrios', () => {
    for (const region of REGIONS) {
      const arts = (region.districts ?? []).map((d) => LANDSCAPE_ART[d.landscape]);
      expect(new Set(arts.map((a) => a.ground)).size, region.id).toBeGreaterThanOrEqual(2);
      expect(new Set(arts.flatMap((a) => a.trees)).size, region.id).toBeGreaterThanOrEqual(4);
    }
  });

  it('las formas de árbol y los adornos son distintos entre sí, deterministas y llenan la casilla', () => {
    const trees = TREE_SHAPES.map((k) => drawTreeShape(k, 3));
    for (const [k, g] of trees.entries()) {
      expect(same(g, drawTreeShape(TREE_SHAPES[k] ?? 'round', 3))).toBe(true);
      expect([g.width, g.height]).toEqual([TILE_PX, TILE_PX]);
      expect(g.px.every((c) => c !== EMPTY)).toBe(true);
      for (const other of trees.slice(k + 1)) expect(same(g, other)).toBe(false);
    }
    const decor = DECOR_KINDS.map((k) => drawDecor(k, 3));
    for (const [k, g] of decor.entries()) {
      expect(g.px.every((c) => c !== EMPTY)).toBe(true);
      for (const other of decor.slice(k + 1)) expect(same(g, other)).toBe(false);
    }
  });

  it('el mismo árbol cambia de suelo según el paisaje', () => {
    expect(same(drawTreeShape('round', 1, GROUNDS.verde), drawTreeShape('round', 1, GROUNDS.nieve))).toBe(false);
  });
});

describe('tileset de una sola capa (#228)', () => {
  it('el suelo va primero y el agua al final, con sus tamaños', () => {
    expect(groundTilesetGrids()).toHaveLength(GROUND_TILESET_SIZE);
    expect(waterTilesetGrids(0)).toHaveLength(WATER_TILESET_SIZE);
    expect(GROUND_TILESET_SIZE + WATER_TILESET_SIZE).toBe(TILESET_SIZE);
    expect(GROUND_TILESET_SIZE % GROUND_IDS.length).toBe(0);
    expect(BOULDER_TOPS.length).toBeGreaterThanOrEqual(3);
  });

  it('el agua cambia entre fotogramas y el suelo no se anima', () => {
    const a = waterTilesetGrids(0);
    const b = waterTilesetGrids(1);
    expect(a.some((g, i) => !same(g, b[i] as Grid))).toBe(true);
  });

  it('toTileSheet coloca cada casilla en su sitio de la rejilla', () => {
    const grids = groundTilesetGrids();
    const sheet = toTileSheet(grids);
    expect(sheet.width).toBe(TILESET_COLUMNS * TILE_PX);
    expect(sheet.height).toBe(Math.ceil(grids.length / TILESET_COLUMNS) * TILE_PX);
    for (const k of [0, 1, TILESET_COLUMNS, grids.length - 1]) {
      const g = grids[k] as Grid;
      const ox = (k % TILESET_COLUMNS) * TILE_PX;
      const oy = Math.floor(k / TILESET_COLUMNS) * TILE_PX;
      for (const [x, y] of [[0, 0], [7, 9], [15, 15]] as const) {
        const color = getPx(g, x, y);
        const i = ((oy + y) * sheet.width + ox + x) * 4;
        expect([sheet.rgba[i], sheet.rgba[i + 1], sheet.rgba[i + 2]]).toEqual([(color >> 16) & 255, (color >> 8) & 255, color & 255]);
      }
    }
  });

  it('cada barrio usa el suelo de su paisaje y el agua, sus fotogramas del final', () => {
    for (const region of REGIONS) {
      const map = generateRegion(region, region.seed);
      const data = tilemapData(map, region.seed).flat();
      data.forEach((frame, i) => {
        const kind = map.tiles[i];
        // El vado (#233) es agua con piedras encima: usa los fotogramas del agua.
        if (kind === 'water' || kind === 'ford') {
          expect(frame).toBeGreaterThanOrEqual(GROUND_TILESET_SIZE);
          return;
        }
        expect(frame).toBeLessThan(GROUND_TILESET_SIZE);
        const ground = GROUND_IDS[Math.floor(frame / (GROUND_TILESET_SIZE / GROUND_IDS.length))];
        // Lo alto de una colina (#234) puede llevar otro suelo (`topGround`), para que se distinga de lo bajo.
        const art = LANDSCAPE_ART[landscapeAt(map, i)];
        const high = (map.levels?.[i] ?? 0) > 0;
        expect(ground).toBe(high ? (art.topGround ?? art.ground) : art.ground);
      });
    }
  });
});
