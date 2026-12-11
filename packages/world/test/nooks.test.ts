import { describe, expect, it } from 'vitest';
import { BORDER_SOLID, borderRing, generateRegion, HIDDEN_GAP, isWalkable, NOOK_TRAIL_MAX, openGate, REGIONS, walkFrom, type Point, type RegionMap, type RegionSpec, type TileKind } from '../src/index.js';

/**
 * Rincones (#254; debate del pulido del mapa): donde el mapa grande se veía
 * vacío (bosque macizo o hierba sin caminos), un claro al final de un sendero
 * corto. No acorta ni alarga nada de lo demás y no delata ningún secreto.
 */

const SEEDS = Array.from({ length: 12 }, (_, i) => i * 7_919 + 11);
const at = (map: { width: number }, p: Point): number => p.y * map.width + p.x;

/** El mapa con todas las zonas abiertas. */
function opened(map: RegionMap): RegionMap {
  let m = map;
  for (const p of map.places) if (p.gate) m = openGate(m, p.gate);
  return m;
}

/** Los sitios a los que se va andando: la entrada, los lugares, sus puertas, las postas y las salidas. */
function sites(map: RegionMap): Point[] {
  return [
    map.entrance,
    ...map.places.flatMap((p) => [p.link, ...(p.door ? [p.door] : [])]),
    ...(map.posts ?? []).map((p) => p.at),
    ...(map.exits ?? []).filter((e) => !e.entrance).map((e) => e.start),
  ];
}

describe('rincones (#254)', () => {
  const real = REGIONS.filter((r) => (r.nooks ?? []).length > 0).map((spec) => ({ spec, map: generateRegion(spec, spec.seed) }));

  it('las regiones con rincones vacíos los tienen: Pradera, Bosque y Lago', () => {
    expect(real.map((r) => r.spec.id).sort()).toEqual(['bosque-decenas', 'lago-reparto', 'pradera-uno']);
    for (const { spec, map } of real) expect((map.nooks ?? []).map((n) => n.id), spec.id).toEqual((spec.nooks ?? []).map((n) => n.id));
  });

  /** Las reglas de cada rincón colocado: claro que se pisa y al que se llega, sendero corto de camino, nada en el borde. */
  function checkNooks(seedsOf: (spec: RegionSpec) => readonly number[]): void {
    for (const spec of REGIONS.filter((r) => (r.nooks ?? []).length > 0)) {
      for (const seed of seedsOf(spec)) {
        const map = generateRegion(spec, seed);
        const reach = walkFrom(map.tiles, map.width, map.height, [at(map, map.entrance)]);
        for (const nook of map.nooks ?? []) {
          const where = `${spec.id} ${seed} ${nook.id}`;
          expect(nook.cells.length, where).toBeGreaterThanOrEqual(15);
          for (const c of nook.cells) {
            expect(isWalkable(map.tiles[at(map, c)]), where).toBe(true);
            expect(reach[at(map, c)], where).toBeGreaterThanOrEqual(0);
            expect(borderRing(c.x, c.y, map.width, map.height), where).toBeGreaterThanOrEqual(BORDER_SOLID);
          }
          expect(nook.trail.length, where).toBeLessThanOrEqual(NOOK_TRAIL_MAX);
          for (const t of nook.trail) {
            expect(map.tiles[at(map, t)], where).toBe('path');
            expect(borderRing(t.x, t.y, map.width, map.height), where).toBeGreaterThanOrEqual(BORDER_SOLID);
          }
          if (nook.kind === 'pond') {
            const pond = map.tiles.filter((k, i) => k === 'water' && Math.abs((i % map.width) - nook.center.x) <= 1 && Math.abs(Math.floor(i / map.width) - nook.center.y) <= 1);
            expect(pond.length, where).toBe(4);
          }
        }
      }
    }
  }

  it('en el mapa de verdad, el claro se pisa, se llega andando y el sendero es corto y une con el camino', () => {
    checkNooks((spec) => [spec.seed]);
  });

  it('con otras semillas, los rincones que salen cumplen igual', () => {
    checkNooks(() => SEEDS);
  });

  it('el sendero no lleva a ningún otro sitio: sin el rincón, todo queda igual de lejos', () => {
    for (const { spec, map } of real) {
      const open = opened(map);
      const carved = new Set((map.nooks ?? []).flatMap((n) => [...n.cells, ...n.trail].map((p) => at(map, p))));
      const without = open.tiles.map((k, i): TileKind => (carved.has(i) ? 'tree' : k));
      const from = [at(map, map.entrance)];
      const withNook = walkFrom(open.tiles, map.width, map.height, from);
      const withoutNook = walkFrom(without, map.width, map.height, from);
      for (const p of sites(map)) expect(withNook[at(map, p)], `${spec.id} (${p.x}, ${p.y})`).toBe(withoutNook[at(map, p)]);
      // Y entre cada dos sitios, lo mismo (un sendero que uniera dos caminos sería un atajo sin sello).
      for (const a of sites(map)) {
        const d1 = walkFrom(open.tiles, map.width, map.height, [at(map, a)]);
        const d2 = walkFrom(without, map.width, map.height, [at(map, a)]);
        for (const b of sites(map)) expect(d1[at(map, b)], `${spec.id} (${a.x}, ${a.y}) → (${b.x}, ${b.y})`).toBe(d2[at(map, b)]);
      }
    }
  });

  it('no delata ningún secreto escondido: ni el claro ni el sendero pasan a su lado', () => {
    for (const { spec, map } of real) {
      for (const nook of map.nooks ?? []) {
        for (const h of map.hidden ?? []) {
          for (const p of [...h.passage, ...h.pocket, ...h.exits]) {
            for (const c of [...nook.cells, ...nook.trail]) {
              expect(Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y)), `${spec.id} ${nook.id} / ${h.id}`).toBeGreaterThan(HIDDEN_GAP);
            }
          }
        }
      }
    }
  });
});
