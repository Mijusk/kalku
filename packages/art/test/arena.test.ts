import { describe, expect, it } from 'vitest';
import { CORRO_RING, CORRO_ROWS, drawChainLink, drawCorroRing, drawSlab, EMPTY, SLAB, type SlabKind } from '../src/index.js';

const lum = (c: number): number => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);

describe('El suelo del Corro', () => {
  it('cada losa mide 16 × 10 y las tres se distinguen por su dibujo, sin ver el color', () => {
    const kinds: SlabKind[] = ['stone', 'amber', 'blue'];
    // Dónde lleva dibujo cada una: lo que se aparta de la luz media de la losa.
    const shapes = kinds.map((k) => {
      const g = drawSlab(k);
      expect([g.width, g.height]).toEqual([SLAB.width, SLAB.height]);
      const inner = [...g.px].filter((c) => c !== EMPTY).map(lum);
      const mean = inner.reduce((a, b) => a + b, 0) / inner.length;
      return [...g.px].map((c) => (c === EMPTY ? '.' : Math.abs(lum(c) - mean) > 50 ? '#' : '-')).join('');
    });
    expect(new Set(shapes).size).toBe(3);
  });

  it('en el suelo caben las 30 losas que se pueden pintar', () => {
    expect(CORRO_ROWS.reduce((a, b) => a + b, 0)).toBe(36);
  });

  it('el redondel del mapa mide 3 × 2 casillas y deja ver la hierba en las esquinas', () => {
    const g = drawCorroRing();
    expect([g.width, g.height]).toEqual([CORRO_RING.width, CORRO_RING.height]);
    expect(g.px[0]).toBe(EMPTY);
    expect(g.px[g.px.length - 1]).toBe(EMPTY);
  });

  it('los eslabones encajan: el de frente tiene agujero y el de canto cabe dentro', () => {
    const front = drawChainLink(false);
    const edge = drawChainLink(true);
    expect(front.width).toBe(edge.width);
    expect(edge.height).toBeLessThan(front.height);
    expect(front.px[Math.floor(front.height / 2) * front.width + front.width / 2]).toBe(EMPTY);
  });
});
