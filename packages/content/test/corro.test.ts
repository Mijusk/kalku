import { describe, expect, it } from 'vitest';
import { createRng, generateExercise } from '@kalku/exercises';
import {
  CORRO,
  CORRO_GESTURES,
  CORRO_MAX_TILES,
  corroBeats,
  corroCounter,
  corroDone,
  corroForGrade,
  corroKeyRound,
  corroOptions,
  corroSum,
  corroView,
  corroWinner,
  duelsLeft,
  enterCorro,
  gradeStartProfile,
  lensTargets,
  NEW_CORRO,
  NORA_HABITS,
  noraHabit,
  noraPick,
  parseCorro,
  pickCorro,
  readyCorro,
  revealCorro,
  spendCorroLens,
  startCorro,
  trainCorro,
  useCorroLens,
  type CorroGesture,
  type CorroState,
} from '../src/index.js';
import { corroRates, playCorro, type CorroPlayer } from './corroSim.js';

/** Juega una ronda con estos gestos. */
function round(state: CorroState, a: CorroGesture, b: CorroGesture): CorroState {
  let s = pickCorro(pickCorro(state, 0, a), 1, b);
  s = readyCorro(readyCorro(s, 1), 0);
  return revealCorro(s);
}

const player = (accuracy: number, reads: number, extra: Partial<CorroPlayer> = {}): CorroPlayer => ({ accuracy, reads, profile: gradeStartProfile(3), ...extra });

describe('El Corro: reglas', () => {
  it('Escudo para Cartas, Cartas corta Cadena y Cadena rompe Escudo', () => {
    expect(corroBeats('shield', 'card')).toBe(true);
    expect(corroBeats('card', 'chain')).toBe(true);
    expect(corroBeats('chain', 'shield')).toBe(true);
    for (const g of CORRO_GESTURES) {
      expect(corroBeats(g, g)).toBe(false);
      expect(corroBeats(corroCounter(g), g)).toBe(true);
      expect(corroBeats(g, corroCounter(g))).toBe(false);
    }
  });

  it('se pintan siempre 2 losas, 2 más si ganas el gesto, y la última ronda vale doble', () => {
    let s = round(startCorro(), 'shield', 'card');
    expect(s.tiles).toEqual([4, 2]);
    s = round(s, 'card', 'card');
    expect(s.tiles).toEqual([6, 4]);
    s = round(s, 'chain', 'shield');
    expect(s.tiles).toEqual([10, 6]);
    s = round(s, 'shield', 'chain');
    expect(s.tiles).toEqual([14, 14]);
    expect(corroDone(s)).toBe(true);
    expect(corroWinner(s)).toBe('tie');
    expect(corroKeyRound(s)?.picks).toEqual(['shield', 'chain']);
    expect(corroKeyRound(s, 0)?.picks).toEqual(['chain', 'shield']);
  });

  it('son 6 gestos y 4 rondas: en la última nunca se sabe seguro lo que sacará el otro solo por contar', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const rng = createRng(seed);
      let s = startCorro();
      while (s.round < CORRO.rounds - 1) s = round(s, rng.pick(corroOptions(s.hands[0])), rng.pick(corroOptions(s.hands[1])));
      expect(corroOptions(s.hands[0]).length).toBeGreaterThanOrEqual(2);
      expect(corroOptions(s.hands[1]).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('no deja elegir lo que no queda, ni cambiar con la cuenta hecha, ni enseñar si falta alguien', () => {
    let s = round(round(startCorro(), 'shield', 'card'), 'shield', 'card');
    expect(pickCorro(s, 0, 'shield')).toBe(s);
    s = pickCorro(s, 0, 'chain');
    expect(revealCorro(s)).toBe(s);
    expect(readyCorro(s, 1)).toBe(s);
    s = readyCorro(s, 0);
    expect(pickCorro(s, 0, 'card')).toBe(s);
    expect(revealCorro(s)).toBe(s);
  });

  it('quien elige primero se alterna, y si solo uno tiene Lupa empieza el otro', () => {
    const s = startCorro({ first: 0 });
    expect(round(s, 'card', 'card').first).toBe(1);
    expect(startCorro({ lens: [true, false], first: 0 }).first).toBe(1);
    expect(startCorro({ lens: [false, true], first: 1 }).first).toBe(0);
    expect(startCorro({ lens: [true, true], first: 1 }).first).toBe(1);
  });

  it('el rival solo ve los gestos que te quedan y tus losas: ni si has elegido, ni si has acabado', () => {
    const s = startCorro();
    const thinking = corroView(s, 1);
    const chosen = corroView(pickCorro(s, 0, 'chain'), 1);
    const done = corroView(readyCorro(pickCorro(s, 0, 'chain'), 0), 1);
    expect(chosen).toEqual(thinking);
    expect(done).toEqual(thinking);
    expect(Object.keys(thinking).sort()).toEqual(['crossed', 'hand', 'tiles']);
  });

  it('el suelo tiene sitio para todas las losas', () => {
    expect(CORRO_MAX_TILES).toBe(30);
    for (let seed = 0; seed < 200; seed += 1) {
      const { tiles } = playCorro([player(0.7, 0.5), player(0.7, 0.5)], seed);
      expect(tiles[0] + tiles[1]).toBeLessThanOrEqual(CORRO_MAX_TILES);
      expect(Math.min(...tiles)).toBeGreaterThanOrEqual((CORRO.rounds - 1 + CORRO.last) * CORRO.tiles.always);
    }
  });
});

describe('El Corro: la Lupa', () => {
  it('tacha un gesto que el rival tiene y no ha elegido, una vez por duelo y nunca en la última ronda', () => {
    for (let seed = 0; seed < 400; seed += 1) {
      const rng = createRng(seed);
      let s = startCorro({ lens: [true, false] });
      const when = rng.int(0, CORRO.rounds - 1);
      while (!corroDone(s)) {
        // Sin que el rival haya elegido, no hay nada que mirar.
        expect(lensTargets(s, 0)).toEqual([]);
        const pick = rng.pick(corroOptions(s.hands[1]));
        s = pickCorro(s, 1, pick);
        if (s.round === when) {
          const used = useCorroLens(s, 0, rng);
          if (when === CORRO.rounds - 1) expect(used).toBe(s);
          else {
            const crossed = used.crossed[0] as CorroGesture;
            expect(crossed).not.toBe(pick);
            expect(s.hands[1][crossed]).toBeGreaterThan(0);
            expect(used.lens).toEqual([false, false]);
            expect(useCorroLens(used, 0, rng)).toBe(used);
          }
          s = used;
        }
        s = pickCorro(s, 0, rng.pick(corroOptions(s.hands[0])));
        s = revealCorro(readyCorro(readyCorro(s, 0), 1));
        expect(s.crossed).toEqual([undefined, undefined]);
      }
    }
  });

  it('5 cuentas dan una; no se acumula, no caduca y solo se gasta al usarla', () => {
    let saved = NEW_CORRO;
    for (let i = 1; i < CORRO.lensAt; i += 1) {
      const out = trainCorro(saved);
      expect(out.earned).toBe(false);
      saved = out.saved;
    }
    const got = trainCorro(saved);
    expect(got.earned).toBe(true);
    expect(got.saved).toMatchObject({ lens: true, training: 0 });
    expect(trainCorro(got.saved)).toEqual({ saved: got.saved, earned: false });
    const later = enterCorro(got.saved, '2027-01-08', 'nora');
    expect(later.lens).toBe(true);
    expect(spendCorroLens(later).lens).toBe(false);
  });
});

describe('El Corro: Nora', () => {
  it('no mira lo que ha elegido el niño', () => {
    for (const habit of NORA_HABITS) {
      for (let seed = 0; seed < 60; seed += 1) {
        const rng = createRng(seed);
        let s = startCorro();
        for (let i = 0; i < seed % CORRO.rounds; i += 1) s = round(s, rng.pick(corroOptions(s.hands[0])), rng.pick(corroOptions(s.hands[1])));
        const picks = corroOptions(s.hands[0]).map((g) => noraPick(pickCorro(s, 0, g), 1, habit, createRng(seed)));
        expect(new Set(picks).size).toBe(1);
        expect(s.hands[1][picks[0] as CorroGesture]).toBeGreaterThan(0);
      }
    }
  });

  it('tiene la misma costumbre todo el día y cambia con los días', () => {
    expect(noraHabit(77)).toBe(noraHabit(77));
    expect(new Set(Array.from({ length: 60 }, (_, i) => noraHabit(i))).size).toBe(NORA_HABITS.length);
  });

  it('se le gana la mitad jugando al azar, y fijarse en su costumbre se nota mucho', () => {
    for (const habit of NORA_HABITS) {
      const random = corroRates([player(0.7, 0), player(0.8, 0, { habit })], 2500, { seed: 3 });
      expect(Math.abs(random.win - random.lose)).toBeLessThan(6);
      // Mirar lo que le queda nunca sale peor que ir al azar.
      const reader = corroRates([player(0.7, 1), player(0.8, 0, { habit })], 2500, { seed: 4 });
      expect(reader.win - reader.lose).toBeGreaterThan(random.win - random.lose - 5);
      const knows = corroRates([player(0.7, 0, { knows: habit }), player(0.8, 0, { habit })], 400, { seed: 5 });
      expect(knows.win).toBeGreaterThan(65);
    }
  });
});

/**
 * Las cifras del debate del 28 dic, comprobadas con las reglas del juego y
 * jugadores simulados (no son niños).
 */
describe('El Corro: el equilibrio', () => {
  const n = 5000;

  it('acertar más cuentas no da ventaja: 70 % contra 85 %, la mitad cada uno', () => {
    const r = corroRates([player(0.7, 0), player(0.85, 0)], n);
    expect(Math.abs(r.win - r.lose)).toBeLessThan(4);
    expect(r.tie).toBeGreaterThan(12);
    expect(r.tie).toBeLessThan(20);
    // Y en el extremo, 40 % contra 100 %, igual.
    const far = corroRates([player(0.4, 0), player(1, 0)], n);
    expect(Math.abs(far.win - far.lose)).toBeLessThan(4);
  });

  it('mirar los gestos del otro, sí', () => {
    const r = corroRates([player(0.7, 1), player(0.85, 0)], n);
    expect(r.win).toBeGreaterThan(48);
    expect(r.win - r.lose).toBeGreaterThan(12);
  });

  it('la Lupa se nota sin decidir el duelo', () => {
    for (const reads of [0, 0.5]) {
      const without = corroRates([player(0.7, reads), player(0.85, reads)], n);
      const withLens = corroRates([player(0.7, reads), player(0.85, reads)], n, { lens: [true, false] });
      expect(withLens.win - withLens.lose).toBeGreaterThan(without.win - without.lose + 8);
      expect(withLens.lose).toBeGreaterThan(25);
    }
  });

  it('ningún orden fijo de gestos gana siempre a quien juega al azar', () => {
    for (const a of CORRO_GESTURES) for (const b of CORRO_GESTURES) for (const c of CORRO_GESTURES) for (const d of CORRO_GESTURES) {
      const order = [a, b, c, d];
      if (CORRO_GESTURES.some((g) => order.filter((x) => x === g).length > CORRO.each)) continue;
      const r = corroRates([player(0.7, 0, { order }), player(0.7, 0)], 400);
      expect(r.win + r.tie / 2).toBeLessThan(72);
    }
  });
});

describe('El Corro: cuentas, límites y guardado', () => {
  it('las cuentas son del nivel de cada uno', () => {
    const rng = createRng(9);
    for (const grade of [3, 4, 5, 6]) {
      for (let i = 0; i < 200; i += 1) {
        const sum = corroSum(gradeStartProfile(grade), rng);
        const again = (): number => generateExercise(sum.skill, createRng(sum.seed)).answer;
        expect(again()).toBe(again());
      }
    }
  });

  it('desde 3.º; antes se juega juntos contra una criatura', () => {
    expect([0, 1, 2].some((g) => corroForGrade(g))).toBe(false);
    expect([3, 4, 5, 6].every((g) => corroForGrade(g))).toBe(true);
    expect(corroForGrade(null, 'older')).toBe(true);
    expect(corroForGrade(null, 'young')).toBe(false);
  });

  it('3 duelos al día con el mismo y 5 en total; mañana, otra vez', () => {
    const day = '2027-01-08';
    let saved = NEW_CORRO;
    for (let i = 0; i < CORRO.perRival; i += 1) saved = enterCorro(saved, day, 'nora');
    expect(duelsLeft(saved, day, 'nora')).toBe(0);
    expect(duelsLeft(saved, day, 'otro')).toBe(2);
    saved = enterCorro(enterCorro(saved, day, 'otro'), day, 'otro');
    expect(duelsLeft(saved, day, 'uno más')).toBe(0);
    expect(duelsLeft(saved, '2027-01-09', 'nora')).toBe(CORRO.perRival);
    expect(enterCorro(saved, '2027-01-09', 'nora').duels).toEqual({ nora: 1 });
  });

  it('lee lo guardado sin fiarse y no guarda derrotas', () => {
    expect(parseCorro(null)).toEqual(NEW_CORRO);
    expect(parseCorro({ training: 99, lens: 'sí', day: 'ayer', duels: { nora: 2 } })).toEqual({ training: 4, lens: false, day: '', duels: {} });
    const good = { training: 0, lens: true, day: '2027-01-08', duels: { nora: 2 } };
    expect(parseCorro(JSON.parse(JSON.stringify(good)))).toEqual(good);
    expect(Object.keys(parseCorro({ ...good, losses: 3 })).sort()).toEqual(['day', 'duels', 'lens', 'training']);
  });
});
