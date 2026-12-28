import { describe, expect, it } from 'vitest';
import { BANNER_PX, drawBanner, drawLantern, LANTERN_COUNT, LANTERN_PX } from '../src/index';

const COLORS = ['amarillo', 'rosa', 'celeste', 'verde', 'morado', 'granate', 'marino'];
const MOTIFS = ['luna', 'monte', 'flor', 'olas', 'hoja', 'ancla'];

describe('banderines de la clase', () => {
  it('los 42 miden 16 × 16 y no hay dos iguales', () => {
    const all = COLORS.flatMap((c) => MOTIFS.map((m) => drawBanner(c, m)));
    for (const g of all) expect([g.width, g.height]).toEqual([BANNER_PX, BANNER_PX]);
    expect(new Set(all.map((g) => g.px.join(','))).size).toBe(42);
  });

  it('un color o un dibujo que no existe avisa', () => {
    expect(() => drawBanner('fucsia', 'luna')).toThrow(RangeError);
    expect(() => drawBanner('rosa', 'gato')).toThrow(RangeError);
  });
});

describe('faroles de aventurero', () => {
  it('seis distintos, de 16 × 16, y fuera de rango se quedan en el borde', () => {
    const all = Array.from({ length: LANTERN_COUNT }, (_, i) => drawLantern(i));
    for (const g of all) expect([g.width, g.height]).toEqual([LANTERN_PX, LANTERN_PX]);
    expect(new Set(all.map((g) => g.px.join(','))).size).toBe(LANTERN_COUNT);
    expect(drawLantern(-3).px).toEqual(drawLantern(0).px);
    expect(drawLantern(99).px).toEqual(drawLantern(5).px);
  });
});
