import { describe, expect, it } from 'vitest';
import { createRng } from '@kalku/exercises';
import { generateRegion, isReachable, REGIONS } from '@kalku/world';
import { evalTreasureCount, gridCellOf, surpriseSpot, TREASURE, treasureCount, treasureToday, type SparkTier } from '../src/index.js';

const DAYS = ['2026-12-13', '2026-12-14', '2027-01-20', '2027-03-03', '2027-05-17'];

describe('el cofre del día viene con mapa (#180)', () => {
  it('la cuenta de la fila da justo la fila, con números de su tramo', () => {
    const rng = createRng(180);
    for (const tier of [0, 1, 2, 3, 4] as SparkTier[]) {
      for (let i = 0; i < 3000; i++) {
        const answer = rng.int(1, 12);
        const text = treasureCount(tier, answer, rng);
        expect(evalTreasureCount(text), text).toBe(answer);
        const numbers = text.split(' ').filter((t) => /^\d+$/.test(t)).map(Number);
        for (const n of numbers) expect(n).toBeGreaterThanOrEqual(0);
        if (tier <= 1) expect(text).toMatch(/^\d+ \+ \d+$/);
        if (tier <= 2) expect(Math.max(...numbers)).toBeLessThanOrEqual(21);
        if (tier >= 3) expect(Math.max(...numbers)).toBeLessThanOrEqual(108);
      }
    }
  });

  for (const spec of REGIONS) {
    it(`en ${spec.id}: el montón bueno es el cofre de siempre; la pista lleva a él`, () => {
      const map = generateRegion(spec, spec.seed);
      for (const day of DAYS) {
        const chest = surpriseSpot(map, spec.id, day);
        const older = treasureToday(map, spec.id, day, 'older', 3);
        expect(older?.mounds).toEqual([{ tile: chest, number: 0, right: true }]);
        if (older?.clue.kind !== 'cell' || !chest) throw new Error('pista de casilla');
        const cell = gridCellOf(map, chest);
        expect(older.clue.column).toBe(cell?.column);
        expect(evalTreasureCount(older.clue.rowText)).toBe(cell?.row);
        expect(treasureToday(map, spec.id, day, 'older', 3)).toEqual(older);

        const young = treasureToday(map, spec.id, day, 'young', 1);
        if (young?.clue.kind !== 'mounds') throw new Error('pista de montones');
        expect(young.mounds).toHaveLength(TREASURE.mounds);
        const right = young.mounds.filter((m) => m.right);
        expect(right).toHaveLength(1);
        expect(right[0]?.tile).toEqual(chest);
        expect(right[0]?.number).toBe(young.clue.a + young.clue.b);
        expect(young.clue.a + young.clue.b).toBeLessThanOrEqual(10);
        expect(new Set(young.mounds.map((m) => m.number)).size).toBe(TREASURE.mounds);
        for (const m of young.mounds) {
          expect(isReachable(map, map.entrance, m.tile)).toBe(true);
          for (const o of young.mounds) if (o !== m) expect(Math.abs(o.tile.x - m.tile.x) + Math.abs(o.tile.y - m.tile.y)).toBeGreaterThanOrEqual(TREASURE.minApart);
        }
      }
    });
  }
});
