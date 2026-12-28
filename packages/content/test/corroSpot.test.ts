import { describe, expect, it } from 'vitest';
import { generateRegion, isReachable, REGIONS } from '@kalku/world';
import { brincoTrail, corroSpot, fixedTiles, merchantSpot, sparkSpots, surpriseSpot, towerSpot, treasureToday } from '../src/index.js';

describe('El Corro en el mapa', () => {
  for (const spec of REGIONS) {
    it(`en ${spec.id} tiene sitio fijo al que se llega andando y nada cae encima`, () => {
      const map = generateRegion(spec, spec.seed);
      const spot = corroSpot(map, spec.id);
      expect(spot).toBeDefined();
      if (!spot) return;
      expect(corroSpot(generateRegion(spec, spec.seed), spec.id)).toEqual(spot);
      expect(isReachable(map, map.entrance, spot.door)).toBe(true);
      const key = (p: { x: number; y: number } | undefined): string => (p ? `${p.x},${p.y}` : '');
      const under = new Set(spot.tiles.map(key));
      expect(under.size).toBe(6);
      for (const p of [...sparkSpots(map, spec.id).map((s) => s.tile), ...(towerSpot(map, spec.id)?.tiles ?? [])]) expect(under.has(key(p))).toBe(false);
      expect(fixedTiles(map, spec.id).length).toBe(18);
      for (const day of ['2026-12-30', '2027-01-02', '2027-03-03']) {
        expect(under.has(key(surpriseSpot(map, spec.id, day)))).toBe(false);
        const m = merchantSpot(map, spec.id, day);
        for (const p of m ? [m.stand, m.talk, { x: m.stand.x + 1, y: m.stand.y }] : []) expect(under.has(key(p))).toBe(false);
        for (const p of brincoTrail(map, spec.id, day) ?? []) expect(under.has(key(p))).toBe(false);
        for (const mound of treasureToday(map, spec.id, day, 'young', 1)?.mounds ?? []) expect(under.has(key(mound.tile))).toBe(false);
      }
    });
  }
});
