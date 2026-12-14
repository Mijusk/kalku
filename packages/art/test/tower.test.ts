import { describe, expect, it } from 'vitest';
import { drawTower, TOWER_ART } from '../src/index.js';

describe('Torre del día (#181)', () => {
  it('mide 2 × 5 casillas y enciende una ventana por piso subido', () => {
    const dark = drawTower(0);
    expect(dark.width).toBe(TOWER_ART.width);
    expect(dark.height).toBe(TOWER_ART.height);
    const changed = (a: ReturnType<typeof drawTower>, b: ReturnType<typeof drawTower>): number => a.px.reduce((n, px, i) => n + (px === b.px[i] ? 0 : 1), 0);
    // El piso 1 es la puerta: no tiene ventana.
    expect(changed(dark, drawTower(1))).toBe(0);
    expect(changed(dark, drawTower(2))).toBe(12);
    expect(changed(dark, drawTower(10))).toBe(12 * 9);
    expect(changed(drawTower(10), drawTower(40))).toBe(0);
  });
});
