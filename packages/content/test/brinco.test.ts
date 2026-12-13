import { describe, expect, it } from 'vitest';
import { generateRegion, isReachable, REGIONS } from '@kalku/world';
import { BRINCO, BRINCO_ID, brincoAvailable, brincoPieces, brincoTrail, brincoVisits, catchBrinco, CREATURES, creaturesForSkill, sparkSpots, surpriseSpot } from '../src/index.js';

const DAYS = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));

describe('Brinco, el visitante del mapa (#180)', () => {
  it('está en una región más o menos la mitad de los días, igual para todos', () => {
    for (const spec of REGIONS) {
      const days = DAYS.filter((d) => brincoVisits(spec.id, d)).length;
      expect(days).toBeGreaterThan(DAYS.length * 0.25);
      expect(days).toBeLessThan(DAYS.length * 0.75);
      expect(DAYS.map((d) => brincoVisits(spec.id, d))).toEqual(DAYS.map((d) => brincoVisits(spec.id, d)));
    }
  });

  it('una vez al día', () => {
    expect(brincoAvailable(null, '2026-12-13')).toBe(true);
    expect(brincoAvailable('2026-12-13', '2026-12-13')).toBe(false);
    expect(brincoAvailable('2026-12-12', '2026-12-13')).toBe(true);
  });

  for (const spec of REGIONS) {
    it(`en ${spec.id}: rastro de 3 saltos de 5 a 8 casillas, alcanzable y nunca en hierba alta`, () => {
      const map = generateRegion(spec, spec.seed);
      const sparks = sparkSpots(map, spec.id).map((s) => `${s.tile.x},${s.tile.y}`);
      for (const day of DAYS.slice(0, 12)) {
        const trail = brincoTrail(map, spec.id, day);
        expect(trail, day).toBeDefined();
        if (!trail) continue;
        expect(trail).toHaveLength(BRINCO.hops + 1);
        expect(brincoTrail(map, spec.id, day)).toEqual(trail);
        const chest = surpriseSpot(map, spec.id, day);
        for (const [i, p] of trail.entries()) {
          expect(isReachable(map, map.entrance, p)).toBe(true);
          expect(['grass', 'flowers', 'path']).toContain(map.tiles[p.y * map.width + p.x]);
          expect(sparks).not.toContain(`${p.x},${p.y}`);
          if (chest) expect(p).not.toEqual(chest);
          if (i > 0) {
            const from = trail[i - 1]!;
            const d = Math.abs(p.x - from.x) + Math.abs(p.y - from.y);
            expect(d).toBeGreaterThanOrEqual(BRINCO.hopMin);
            expect(d).toBeLessThanOrEqual(BRINCO.hopMax);
          }
        }
      }
    });
  }

  it('da lo mismo a todos y en orden: colección, sus 4 piezas y luego Cifras', () => {
    let state = { collection: [] as ReturnType<typeof Array<never>>, owned: [] as string[] } as { collection: Parameters<typeof catchBrinco>[0]['collection']; owned: string[] };
    const first = catchBrinco(state, null, '2026-12-01');
    expect(first?.kind).toBe('join');
    if (first?.kind !== 'join') throw new Error('');
    state = { ...state, collection: first.collection };
    expect(state.collection.map((e) => e.id)).toEqual([BRINCO_ID]);
    const got: string[] = [];
    for (let i = 0; i < brincoPieces().length; i++) {
      const prize = catchBrinco(state, '2026-12-01', `2026-12-0${2 + i}`);
      if (prize?.kind !== 'piece') throw new Error('esperaba una pieza');
      got.push(prize.piece.id);
      state = { ...state, owned: prize.owned };
    }
    expect(got).toEqual(brincoPieces().map((p) => p.id));
    expect(got).toHaveLength(4);
    expect(catchBrinco(state, '2026-12-08', '2026-12-09')).toEqual({ kind: 'coins', coins: BRINCO.coinsWhenComplete });
    expect(catchBrinco(state, '2026-12-09', '2026-12-09')).toBeUndefined();
  });

  it('nunca sale en la hierba, ni en combate, ni brilla; sus piezas no tienen nada de combate', () => {
    const brinco = CREATURES.find((c) => c.id === BRINCO_ID);
    expect(brinco?.visitor).toBe(true);
    expect(creaturesForSkill(brinco!.skill).some((c) => c.id === BRINCO_ID)).toBe(false);
    for (const p of brincoPieces()) expect(Object.keys(p).sort()).toEqual(['art', 'get', 'id', 'layer', 'name']);
  });
});
