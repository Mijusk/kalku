import { describe, expect, it } from 'vitest';
import { cropGrid, drawShoe, drawTool, EMPTY, getPx, gridFromRows, newGrid, OUTLINE, setPx } from '../src/index.js';

describe('dibujos de «¡Has conseguido…!»', () => {
  it('gridFromRows pinta cada letra con su color y deja «.» transparente', () => {
    const g = gridFromRows(['a.', '.b'], { a: 1, b: 2 });
    expect([g.width, g.height]).toEqual([2, 2]);
    expect([getPx(g, 0, 0), getPx(g, 1, 0), getPx(g, 1, 1)]).toEqual([1, EMPTY, 2]);
  });

  it('cropGrid quita solo los bordes transparentes', () => {
    const g = newGrid(16, 16);
    setPx(g, 3, 5, 7);
    setPx(g, 6, 9, 8);
    const c = cropGrid(g);
    expect([c.width, c.height]).toEqual([4, 5]);
    expect(getPx(c, 0, 0)).toBe(7);
    expect(getPx(c, 3, 4)).toBe(8);
    expect([cropGrid(newGrid(4, 4)).width, cropGrid(newGrid(4, 4)).height]).toEqual([1, 1]);
  });

  it('la bamba usa los colores que se le dan, y la pluma solo si la hay', () => {
    const plain = drawShoe(0x111111, 0x222222);
    const winged = drawShoe(0x111111, 0x222222, 0x333333);
    expect(plain.px.includes(0x111111)).toBe(true);
    expect(plain.px.includes(0x222222)).toBe(true);
    expect(plain.px.includes(0x333333)).toBe(false);
    expect(winged.px.includes(0x333333)).toBe(true);
    expect(winged.width).toBe(plain.width);
  });

  it('las herramientas caben en una casilla y llevan contorno', () => {
    for (const tool of ['boots', 'basket', 'plank', 'trufa', 'block', 'rope'] as const) {
      const g = drawTool(tool);
      expect(g.width).toBeLessThanOrEqual(16);
      expect(g.height).toBeLessThanOrEqual(16);
      expect(g.px.includes(OUTLINE)).toBe(true);
    }
  });
});
