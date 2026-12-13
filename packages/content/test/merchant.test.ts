import { describe, expect, it } from 'vitest';
import { generateRegion, isReachable, REGIONS } from '@kalku/world';
import { buyFromMerchant, merchantSpot, surpriseSpot, MERCHANT, merchantNextStock, merchantPieces, merchantStock, merchantVisits, nextMerchantDay, weekdayOf } from '../src/index.js';

const DAY_MS = 86_400_000;
const days = (from: string, n: number): string[] => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * DAY_MS).toISOString().slice(0, 10));
const EMPTY = { owned: [] as string[], treasures: [] as string[], gems: [] as string[], xp: 0 };

describe('Bartola, la viajera (#180)', () => {
  it('viene solo miércoles y sábados (la misma fecha para todos)', () => {
    expect(weekdayOf('2026-12-13')).toBe(0); // domingo
    expect(weekdayOf('2026-12-16')).toBe(3); // miércoles
    expect(weekdayOf('2026-12-19')).toBe(6); // sábado
    for (const d of days('2026-09-01', 400)) {
      const w = weekdayOf(d);
      expect(merchantVisits(d)).toBe(w === 3 || w === 6);
      expect(merchantStock(d).length).toBe(merchantVisits(d) ? MERCHANT.perVisit : 0);
    }
    expect(merchantVisits('no es fecha')).toBe(false);
  });

  it('tiene 6 piezas, solo por Cifras, sin nivel mínimo y sin datos de combate', () => {
    const pieces = merchantPieces();
    expect(pieces.map((p) => (p.get?.kind === 'merchant' ? p.get.price : 0))).toEqual([200, 250, 300, 350, 450, 550]);
    for (const p of pieces) expect(Object.keys(p).sort()).toEqual(['art', 'get', 'id', 'layer', 'name']);
  });

  it('ninguna pieza tarda más de 7 días en volver (14 mirando solo miércoles o solo sábados)', () => {
    const year = days('2026-09-01', 366);
    for (const piece of merchantPieces()) {
      for (const only of [undefined, 3, 6]) {
        const seen = year.filter((d) => (only === undefined || weekdayOf(d) === only) && merchantStock(d).some((p) => p.id === piece.id));
        expect(seen.length).toBeGreaterThan(20);
        for (let i = 1; i < seen.length; i++) {
          const gap = (Date.parse(seen[i] as string) - Date.parse(seen[i - 1] as string)) / DAY_MS;
          expect(gap).toBeLessThanOrEqual(only === undefined ? 7 : 14);
        }
      }
    }
  });

  it('dice qué traerá la próxima vez', () => {
    expect(nextMerchantDay('2026-12-13')).toBe('2026-12-16');
    expect(nextMerchantDay('2026-12-16')).toBe('2026-12-19');
    expect(merchantNextStock('2026-12-16')).toEqual(merchantStock('2026-12-19'));
    expect(merchantNextStock('2026-12-16')).not.toEqual(merchantStock('2026-12-16'));
  });

  it('solo vende lo que trae ese día, una vez y si llegan las Cifras', () => {
    const day = '2026-12-16';
    const here = merchantStock(day)[0];
    const away = merchantPieces().find((p) => !merchantStock(day).includes(p));
    if (!here || !away || here.get?.kind !== 'merchant') throw new Error('faltan piezas');
    expect(buyFromMerchant(EMPTY, 9999, away.id, day)).toEqual({ ok: false, reason: 'not-today' });
    expect(buyFromMerchant(EMPTY, 9999, here.id, '2026-12-13')).toEqual({ ok: false, reason: 'not-today' });
    expect(buyFromMerchant(EMPTY, here.get.price - 1, here.id, day)).toEqual({ ok: false, reason: 'coins' });
    expect(buyFromMerchant(EMPTY, 9999, 'gorra-azul', day)).toEqual({ ok: false, reason: 'not-for-sale' });
    const ok = buyFromMerchant(EMPTY, 1000, here.id, day);
    expect(ok).toEqual({ ok: true, coins: 1000 - here.get.price, owned: [here.id] });
    expect(buyFromMerchant({ ...EMPTY, owned: [here.id] }, 9999, here.id, day)).toEqual({ ok: false, reason: 'owned' });
  });

  for (const spec of REGIONS) {
    it(`en ${spec.id} tiene sitio junto al pueblo, al que se llega andando`, () => {
      const map = generateRegion(spec, spec.seed);
      for (const day of ['2026-12-16', '2026-12-19', '2027-03-03']) {
        const spot = merchantSpot(map, spec.id, day);
        expect(spot).toBeDefined();
        if (!spot) continue;
        expect(isReachable(map, map.entrance, spot.talk)).toBe(true);
        expect(spot.talk).toEqual({ x: spot.stand.x, y: spot.stand.y + 1 });
        expect(spot.talk).not.toEqual(surpriseSpot(map, spec.id, day));
      }
    });
  }
});
