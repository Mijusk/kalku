import { describe, expect, it } from 'vitest';
import { LEVELS } from '@kalku/exercises';
import { validatePiece } from '@kalku/art';
import { bestGear, buyGear, GEAR, gearLock, gearTrack, getGear, isRiding, MAX_SPEED, moveSpeed, parseGear, previousGear, RUN_BOOST, RUN_MAX, speedBars, stepDuration, withGiftedGear, type GearState } from '../src/index.js';

const xpForLevel = (level: number): number => LEVELS[level - 1] ?? 0;
const item = (id: string) => {
  const g = getGear(id);
  if (!g) throw new Error(`falta ${id}`);
  return g;
};
const rich: GearState = { owned: [], xp: xpForLevel(30) };

describe('equipo como datos', () => {
  it('ids únicos, nombres y frase en es y ca, precio y nivel enteros', () => {
    expect(new Set(GEAR.map((g) => g.id)).size).toBe(GEAR.length);
    for (const g of GEAR) {
      for (const text of [g.name, g.blurb]) {
        expect(text.es.length).toBeGreaterThan(0);
        expect(text.ca.length).toBeGreaterThan(0);
      }
      expect(Number.isInteger(g.price) && g.price > 0).toBe(true);
      expect(Number.isInteger(g.minLevel) && g.minLevel >= 1 && g.minLevel <= LEVELS.length).toBe(true);
    }
  });

  it('en cada camino, cada pieza es más rápida, más cara y pide el mismo nivel o más que la anterior', () => {
    for (const track of ['shoes', 'bike'] as const) {
      const items = gearTrack(track);
      expect(items.length).toBeGreaterThanOrEqual(3);
      items.slice(1).forEach((g, i) => {
        const before = items[i];
        if (!before) throw new Error('sin anterior');
        expect(g.speed).toBeGreaterThan(before.speed);
        expect(g.price).toBeGreaterThan(before.price);
        expect(g.minLevel).toBeGreaterThanOrEqual(before.minLevel);
      });
    }
  });

  it('la bici más básica es más rápida que las mejores bambas, y nada pasa del tope', () => {
    const bestShoes = gearTrack('shoes').at(-1);
    const firstBike = gearTrack('bike')[0];
    expect(firstBike && bestShoes && firstBike.speed > bestShoes.speed).toBe(true);
    for (const g of GEAR) expect(g.speed).toBeLessThanOrEqual(MAX_SPEED);
  });

  it('las bambas tienen dibujo de pies válido y las bicis su dibujo', () => {
    for (const g of gearTrack('shoes')) {
      expect(g.feet, g.id).toBeDefined();
      if (g.feet) expect(validatePiece(g.feet), g.id).toEqual([]);
    }
    for (const g of gearTrack('bike')) expect(g.bike, g.id).toBeDefined();
  });
});

describe('comprar equipo', () => {
  it('pide primero la pieza anterior de su camino', () => {
    const second = item('bambas-carrera');
    expect(previousGear(second)?.id).toBe('bambas-ligeras');
    expect(gearLock(second, rich)).toEqual({ kind: 'previous', item: item('bambas-ligeras') });
    expect(buyGear(rich, 99999, 'bambas-carrera')).toEqual({ ok: false, reason: 'locked' });
  });

  it('pide el nivel del personaje (se gana resolviendo)', () => {
    const first = item('bambas-ligeras');
    expect(gearLock(first, { owned: [], xp: 0 })).toEqual({ kind: 'level', level: first.minLevel });
    expect(gearLock(first, { owned: [], xp: xpForLevel(first.minLevel) })).toEqual({ kind: 'price', price: first.price });
  });

  it('sin Cifras suficientes no compra; con ellas descuenta y no muta', () => {
    const owned: string[] = [];
    const state = { owned, xp: xpForLevel(30) };
    const price = item('bambas-ligeras').price;
    expect(buyGear(state, price - 1, 'bambas-ligeras')).toEqual({ ok: false, reason: 'coins' });
    expect(buyGear(state, price + 5, 'bambas-ligeras')).toEqual({ ok: true, coins: 5, owned: ['bambas-ligeras'] });
    expect(owned).toEqual([]);
  });

  it('no se compra dos veces ni algo que no existe', () => {
    expect(buyGear({ owned: ['bambas-ligeras'], xp: xpForLevel(30) }, 9999, 'bambas-ligeras')).toEqual({ ok: false, reason: 'owned' });
    expect(buyGear(rich, 9999, 'cohete')).toEqual({ ok: false, reason: 'unknown' });
  });

  it('la Bici de Bruno no se compra: es el regalo de la Torre de las Restas (guion de 3.º)', () => {
    const bike = item('bici-justita');
    expect(bike.giftFrom).toBe('torre-restas');
    expect(gearLock(bike, rich)).toEqual({ kind: 'gift', castle: 'torre-restas' });
    expect(buyGear(rich, 1_000_000, 'bici-justita')).toEqual({ ok: false, reason: 'locked' });
    expect(withGiftedGear([], () => false)).toEqual([]);
    expect(withGiftedGear(['bambas-ligeras'], (c) => c === 'torre-restas')).toEqual(['bambas-ligeras', 'bici-justita']);
    // La que ya tenía (de antes, comprada) no se duplica.
    expect(withGiftedGear(['bici-justita'], () => true)).toEqual(['bici-justita']);
  });

  it('se pueden comprar todas en orden, camino a camino (los regalos llegan solos)', () => {
    let state: GearState = rich;
    let coins = 1_000_000;
    for (const g of GEAR) {
      if (g.giftFrom) {
        state = { ...state, owned: withGiftedGear(state.owned, (c) => c === g.giftFrom) };
        continue;
      }
      const result = buyGear(state, coins, g.id);
      expect(result.ok, g.id).toBe(true);
      if (!result.ok) return;
      coins = result.coins;
      state = { ...state, owned: result.owned };
    }
    expect(bestGear(state.owned, 'shoes')?.id).toBe('botas-alas');
    expect(bestGear(state.owned, 'bike')?.id).toBe('bici-relampago');
  });
});

describe('velocidad', () => {
  it('al principio, a pie y sin correr, 1; corriendo, un poco más', () => {
    expect(moveSpeed({ owned: [], riding: false, running: false })).toBe(1);
    expect(moveSpeed({ owned: [], riding: false, running: true })).toBeCloseTo(RUN_BOOST);
  });

  it('las bambas suman a pie y también al correr', () => {
    const owned = ['bambas-ligeras', 'bambas-carrera'];
    expect(moveSpeed({ owned, riding: false, running: false })).toBe(1.3);
    expect(moveSpeed({ owned, riding: false, running: true })).toBeCloseTo(RUN_MAX);
  });

  it('corriendo nunca se pasa de RUN_MAX ni se va más lento que andando, y la bici más lenta corre más', () => {
    const slowestBike = Math.min(...GEAR.filter((g) => g.track === 'bike').map((g) => g.speed));
    expect(RUN_MAX).toBeLessThan(slowestBike);
    for (const shoes of [[], ...GEAR.filter((g) => g.track === 'shoes').map((g) => [g.id])]) {
      const walk = moveSpeed({ owned: shoes, riding: false, running: false });
      const run = moveSpeed({ owned: shoes, riding: false, running: true });
      expect(run).toBeLessThanOrEqual(Math.max(walk, RUN_MAX));
      expect(run).toBeGreaterThanOrEqual(walk);
    }
  });

  it('en bici va a la velocidad de su mejor bici, corra o no; sin bici, «ir en bici» no cuenta', () => {
    const owned = ['bici-justita', 'bici-ruedas'];
    expect(moveSpeed({ owned, riding: true, running: false })).toBe(1.95);
    expect(moveSpeed({ owned, riding: true, running: true })).toBe(1.95);
    expect(isRiding({ owned: [], riding: true })).toBe(false);
    expect(moveSpeed({ owned: [], riding: true, running: false })).toBe(1);
  });

  it('nunca pasa del tope', () => {
    const owned = GEAR.map((g) => g.id);
    for (const riding of [false, true]) for (const running of [false, true]) expect(moveSpeed({ owned, riding, running })).toBeLessThanOrEqual(MAX_SPEED);
  });

  it('el paso dura menos cuanto más rápido, y nunca más que andar normal', () => {
    expect(stepDuration(150, 1)).toBe(150);
    expect(stepDuration(150, 1.5)).toBe(100);
    expect(stepDuration(150, 0.5)).toBe(150);
  });

  it('cada mejora tiene una rayita más que la anterior de su camino', () => {
    expect(speedBars(1)).toBe(1);
    expect(speedBars(MAX_SPEED)).toBe(GEAR.length);
    for (const track of ['shoes', 'bike'] as const) {
      const bars = gearTrack(track).map((g) => speedBars(g.speed));
      bars.slice(1).forEach((b, i) => expect(b).toBeGreaterThan(bars[i] ?? 0));
    }
  });
});

describe('leer lo guardado', () => {
  it('ignora lo que no es una lista, ids desconocidos y repetidos', () => {
    expect(parseGear(null)).toEqual([]);
    expect(parseGear(['bambas-ligeras', 'bambas-ligeras', 'cohete', 7])).toEqual(['bambas-ligeras']);
  });
  it('una mejora sin la pieza anterior (tocado a mano) no cuenta', () => {
    expect(parseGear(['bambas-carrera', 'bici-ruedas'])).toEqual([]);
    expect(parseGear(['bici-ruedas', 'bici-justita', 'bambas-ligeras'])).toEqual(['bambas-ligeras', 'bici-justita', 'bici-ruedas']);
  });
});
