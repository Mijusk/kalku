import { describe, expect, it } from 'vitest';
import { createProfile, createRng, SKILLS, type MasteryProfile, type SkillId } from '@kalku/exercises';
import { generateRegion, isReachable, REGIONS } from '@kalku/world';
import {
  brincoTrail,
  CREATURES,
  climbFloor,
  GENTLE_RULES,
  HARD_RULES,
  loseFloor,
  merchantSpot,
  parseTower,
  ruleNow,
  summitPrize,
  surpriseSpot,
  TOWER,
  TOWER_RULES,
  towerCards,
  towerHp,
  towerIntent,
  towerOpen,
  towerOrderOk,
  towerPieces,
  towerPlan,
  towerSpot,
  towerToday,
  towerWildcards,
  treasureToday,
  cardExercise,
} from '../src/index.js';

const DAY_MS = 86_400_000;
const days = (from: string, n: number): string[] => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * DAY_MS).toISOString().slice(0, 10));

function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

describe('Torre del día (#181)', () => {
  it('la torre del mismo día es igual en dos aparatos (misma semilla, sin estado)', () => {
    expect(towerPlan('2026-12-13')).toEqual(towerPlan('2026-12-13'));
    expect(towerPlan('2026-12-13')).not.toEqual(towerPlan('2026-12-14'));
  });

  it('todo un año cumple el orden: respiro en el 1, golpe fuerte desde el 4, nunca dos duras seguidas y el Vigía arriba', () => {
    const creatures = new Set(CREATURES.map((c) => c.id));
    for (const day of days('2026-09-01', 366)) {
      const plan = towerPlan(day);
      expect(plan.floors.map((f) => f.floor)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      const rules = plan.floors.slice(0, 9).map((f) => f.rule);
      expect(towerOrderOk(rules as never)).toBe(true);
      expect(GENTLE_RULES).toContain(rules[0]);
      expect(plan.floors[9]?.rule).toBe('top');
      for (const f of plan.floors) {
        expect(creatures.has(f.creature)).toBe(true);
        const c = CREATURES.find((x) => x.id === f.creature);
        expect(c?.boss).not.toBe(true);
        expect(c?.visitor).not.toBe(true);
      }
      for (let i = 1; i < plan.floors.length; i++) expect(plan.floors[i]?.creature).not.toBe(plan.floors[i - 1]?.creature);
    }
  });

  it('el comprobador de orden rechaza lo que el debate descartó', () => {
    const ok = ['sleepy', 'review', 'shielded', 'maniaNow', 'smash', 'echo', 'oneCard', 'chainReady', 'challenge'] as const;
    expect(towerOrderOk(ok)).toBe(true);
    expect(towerOrderOk(['review', ...ok.slice(1, 8), 'sleepy'] as never)).toBe(false);
    expect(towerOrderOk(['sleepy', 'smash', 'review', 'shielded', 'maniaNow', 'echo', 'oneCard', 'chainReady', 'challenge'])).toBe(false);
    expect(towerOrderOk(['sleepy', 'review', 'shielded', 'oneCard', 'maniaNow', 'smash', 'echo', 'chainReady', 'challenge'])).toBe(false);
    expect(HARD_RULES.every((r) => TOWER_RULES.includes(r))).toBe(true);
  });

  it('vida, corazones y comodines por edad; tras dos intentos perdidos, sin regla y un comodín más', () => {
    expect(towerHp('young', 'sleepy')).toBe(20);
    expect(towerHp('older', 'sleepy')).toBe(28);
    expect(towerHp('young', 'review')).toBe(16);
    expect(towerHp('older', 'top')).toBe(40);
    const floor = { floor: 3, rule: 'smash' as const, creature: 'sumus-brote' as const };
    expect(ruleNow(floor, 0)).toBe('smash');
    expect(ruleNow(floor, 1)).toBe('smash');
    expect(ruleNow(floor, 2)).toBeUndefined();
    expect(ruleNow({ ...floor, rule: 'top' }, 5)).toBe('top');
    expect(towerWildcards('young', 0)).toBe(2);
    expect(towerWildcards('older', 2)).toBe(2);
    expect(TOWER.hearts).toEqual({ young: 4, older: 3 });
  });

  it('las reglas cambian lo que anuncia la criatura, no la cuenta', () => {
    expect([0, 1, 2, 3].map((t) => towerIntent('sleepy', t))).toEqual(['rest', undefined, 'rest', undefined]);
    expect([0, 1, 2].map((t) => towerIntent('smash', t))).toEqual(['charge', 'smash', undefined]);
    expect([0, 1, 2, 3].map((t) => towerIntent('shielded', t))).toEqual([undefined, 'guard', undefined, 'guard']);
    expect([0, 1, 2, 3].map((t) => towerIntent('maniaNow', t))).toEqual(['mania', undefined, undefined, 'mania']);
    expect([0, 1, 2, 3, 4].map((t) => towerIntent('top', t))).toEqual(['attack', 'charge', 'smash', 'mania', undefined]);
    expect(towerIntent(undefined, 0)).toBeUndefined();
  });

  it('ninguna regla de cartas pide algo que el niño no tiene', () => {
    const beginner = createProfile();
    const rng = createRng(7);
    // Sin nada dominado no hay repaso; sin reto, lo de siempre.
    expect(towerCards('review', beginner, rng)).toBeUndefined();
    expect(towerCards('oneCard', beginner, rng)?.length).toBe(1);
    const mid = profileAt('add-within-20-carry');
    const review = towerCards('review', mid, rng) ?? [];
    expect(review.map((c) => c.slot)).toEqual(['review', 'review']);
    const challenge = towerCards('challenge', mid, rng) ?? [];
    expect(challenge.map((c) => c.slot)).toEqual(['current', 'challenge']);
    // Eco: la segunda cuenta empieza por el resultado de la anterior.
    const echo = towerCards('echo', mid, createRng(3), 12) ?? [];
    expect(echo.length).toBe(2);
    expect(cardExercise(echo[1]!).a).toBe(12);
    expect(towerCards('echo', mid, rng)).toBeUndefined();
  });

  it('se guarda solo el piso de hoy: otro día empieza abajo, nunca se baja', () => {
    const fresh = towerToday(null, '2026-12-13');
    expect(fresh).toEqual({ day: '2026-12-13', floor: 0, losses: 0 });
    const lost = loseFloor(loseFloor(climbFloor(fresh)));
    expect(lost).toEqual({ day: '2026-12-13', floor: 1, losses: 2 });
    expect(climbFloor(lost)).toEqual({ day: '2026-12-13', floor: 2, losses: 0 });
    expect(towerToday(lost, '2026-12-14')).toEqual({ day: '2026-12-14', floor: 0, losses: 0 });
    let top = fresh;
    for (let i = 0; i < 15; i++) top = climbFloor(top);
    expect(top.floor).toBe(10);
    expect(parseTower({ day: '2026-12-13', floor: 40, losses: -3 })).toEqual({ day: '2026-12-13', floor: 10, losses: 0 });
    expect(parseTower({ day: 'ayer', floor: 2 })).toBeNull();
    expect(parseTower('x')).toBeNull();
  });

  it('la cumbre da los 6 regalos en orden y luego 30 Cifras; nunca quita nada', () => {
    const pieces = towerPieces();
    expect(pieces.length).toBe(6);
    let owned: string[] = ['gorra-azul'];
    for (const p of pieces) {
      const prize = summitPrize(owned);
      expect(prize.piece?.id).toBe(p.id);
      expect(prize.owned).toEqual([...owned, p.id]);
      owned = prize.owned;
    }
    const done = summitPrize(owned);
    expect(done).toEqual({ piece: undefined, owned, coins: 30 });
    expect(done.owned).toContain('gorra-azul');
  });

  it('se abre al ganar el Castillo de las Sumas', () => {
    expect(towerOpen({})).toBe(false);
    expect(towerOpen({ 'castillo-sumas': { keys: [], won: true } })).toBe(true);
  });

  for (const spec of REGIONS) {
    it(`en ${spec.id} la torre tiene sitio fijo, con puerta a la que se llega andando, y nada cae debajo`, () => {
      const map = generateRegion(spec, spec.seed);
      const spot = towerSpot(map, spec.id);
      expect(spot).toBeDefined();
      if (!spot) return;
      expect(spot.tiles.length).toBe(12);
      for (const door of spot.doors) expect(isReachable(map, map.entrance, door)).toBe(true);
      const under = new Set(spot.tiles.map((t) => `${t.x},${t.y}`));
      const key = (p: { x: number; y: number } | undefined): string => (p ? `${p.x},${p.y}` : '');
      for (const day of ['2026-12-16', '2026-12-19', '2027-03-03']) {
        expect(under.has(key(surpriseSpot(map, spec.id, day)))).toBe(false);
        const m = merchantSpot(map, spec.id, day);
        if (m) {
          expect(under.has(key(m.stand))).toBe(false);
          expect(under.has(key(m.talk))).toBe(false);
        }
        for (const p of brincoTrail(map, spec.id, day) ?? []) expect(under.has(key(p))).toBe(false);
        const t = treasureToday(map, spec.id, day, 'young', 1);
        for (const mound of t?.mounds ?? []) expect(under.has(key(mound.tile))).toBe(false);
      }
    });
  }
});
