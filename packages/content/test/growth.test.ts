import { describe, expect, it } from 'vitest';
import {
  addGrowth,
  addToCollection,
  clampGrowth,
  companionStrike,
  companionStrikeDue,
  companionStrikes,
  GROWTH,
  growthChange,
  growthLeaves,
  growthLevel,
  growthOf,
  growthStage,
  nextLevelAt,
  parseCollection,
  type Collection,
} from '../src/index.js';

describe('tu equipo crece (#177)', () => {
  it('niveles y formas por cuentas resueltas: forma 2 a las 150 y forma 3 a las 700', () => {
    expect(growthLevel(0)).toBe(1);
    expect(growthLevel(29)).toBe(1);
    expect(growthLevel(30)).toBe(2);
    expect(growthLevel(149)).toBe(4);
    expect(growthLevel(150)).toBe(5);
    expect(growthLevel(700)).toBe(10);
    expect(growthStage(149)).toBe(1);
    expect(growthStage(150)).toBe(2);
    expect(growthStage(699)).toBe(2);
    expect(growthStage(700)).toBe(3);
    expect(GROWTH.levels).toHaveLength(10);
    for (let i = 1; i < GROWTH.levels.length; i += 1) expect(GROWTH.levels[i]).toBeGreaterThan(GROWTH.levels[i - 1] ?? 0);
  });

  it('hojitas hasta la forma siguiente (4 y luego 5) y barra hasta el nivel siguiente', () => {
    expect(growthLeaves(0)).toEqual({ filled: 0, total: 4 });
    expect(growthLeaves(100)).toEqual({ filled: 3, total: 4 });
    expect(growthLeaves(150)).toEqual({ filled: 0, total: 5 });
    expect(growthLeaves(580)).toEqual({ filled: 4, total: 5 });
    expect(growthLeaves(700)).toBeUndefined();
    expect(nextLevelAt(40)).toEqual({ from: 30, to: 60 });
    expect(nextLevelAt(700)).toBeUndefined();
  });

  it('solo sube: sumar nunca baja, tiene tope, no acepta negativos y la brillante comparte contador', () => {
    let c: Collection = addToCollection([], 'sumus-brote', '2026-12-01');
    c = addToCollection(c, 'sumus-brote', '2026-12-02', true);
    c = addGrowth(c, 'sumus-brote', 10);
    expect(growthOf(c, 'sumus-brote')).toBe(10);
    expect(growthOf(addGrowth(c, 'sumus-brote', -50), 'sumus-brote')).toBe(10);
    expect(growthOf(addGrowth(c, 'sumus-brote', Number.NaN), 'sumus-brote')).toBe(10);
    expect(growthOf(addGrowth(c, 'sumus-brote', 5000), 'sumus-brote')).toBe(GROWTH.max);
    // No rescatada: no cambia nada.
    expect(addGrowth(c, 'restus-gota', 5)).toBe(c);
    expect(c.filter((e) => e.id === 'sumus-brote')).toHaveLength(1);
  });

  it('el guardado se lee sin fiarse', () => {
    expect(clampGrowth('100')).toBe(0);
    expect(clampGrowth(-4)).toBe(0);
    expect(clampGrowth(12.7)).toBe(12);
    expect(clampGrowth(1e9)).toBe(GROWTH.max);
    const parsed = parseCollection([
      { id: 'sumus-brote', date: '2026-12-01', grown: 160 },
      { id: 'sumus-brote', date: '2026-12-01', grown: 90 },
      { id: 'restus-gota', date: '2026-12-01', grown: 'mucho' },
    ]);
    expect(growthOf(parsed, 'sumus-brote')).toBe(160);
    expect(growthOf(parsed, 'restus-gota')).toBe(0);
    // Las partidas de antes empiezan en 0 (forma 1, como se veían).
    expect(growthOf(parseCollection([{ id: 'sumus-brote', date: '2026-12-01' }]), 'sumus-brote')).toBe(0);
  });

  it('el cambio de forma se nota solo al cruzar el umbral', () => {
    expect(growthChange(140, 152)).toMatchObject({ levelUp: true, grew: true, full: false });
    expect(growthChange(152, 160)).toMatchObject({ levelUp: false, grew: false });
    expect(growthChange(690, 703)).toMatchObject({ grew: true, full: true });
  });

  it('el compañero pega 3, 4 o 5, nunca remata y solo en combates del mapa', () => {
    expect(companionStrike(1, 40)).toBe(3);
    expect(companionStrike(2, 40)).toBe(4);
    expect(companionStrike(3, 40)).toBe(5);
    expect(companionStrike(3, 4)).toBe(3);
    expect(companionStrike(3, 1)).toBe(0);
    expect(companionStrike(3, 0)).toBe(0);
    expect(companionStrikes('wild')).toBe(true);
    for (const b of ['boss', 'guardian', 'exam', 'class', 'pair', 'tower'] as const) expect(companionStrikes(b)).toBe(false);
  });

  it('pega tras la 3.ª y la 6.ª cuenta resuelta, como mucho 2 veces', () => {
    expect(companionStrikeDue(2, 0)).toBe(false);
    expect(companionStrikeDue(3, 0)).toBe(true);
    expect(companionStrikeDue(5, 1)).toBe(false);
    expect(companionStrikeDue(6, 1)).toBe(true);
    expect(companionStrikeDue(9, 2)).toBe(false);
    expect(companionStrikeDue(30, 2)).toBe(false);
  });
});
