import { describe, expect, it } from 'vitest';
import { BIKE_FRAMES, BIKE_H, BIKE_W, CHARACTER_PX, RIDER_W, drawBike, drawRider, EMPTY, getPx, newGrid, OUTLINE, RIDER_H, setPx, type BikeLook } from '../src/index.js';

const plain: BikeLook = { frame: '#3b6fb6', rim: '#e6edf3' };
const count = (g: { px: Int32Array }, color?: number): number => [...g.px].filter((c) => (color === undefined ? c !== EMPTY : c === color)).length;

describe('drawBike', () => {
  it('mide 24×11 y tiene dos ruedas con contorno oscuro', () => {
    const g = drawBike(plain);
    expect([g.width, g.height]).toEqual([BIKE_W, BIKE_H]);
    // Cubierta oscura abajo de cada rueda.
    expect(getPx(g, 4, 10)).toBe(OUTLINE);
    expect(getPx(g, 19, 10)).toBe(OUTLINE);
  });

  it('los radios cambian entre fotogramas (la rueda gira)', () => {
    expect(BIKE_FRAMES).toBe(2);
    expect([...drawBike(plain, 0).px]).not.toEqual([...drawBike(plain, 1).px]);
  });

  it('cada mejora se nota en el dibujo', () => {
    const base = drawBike(plain);
    for (const extra of [{ rust: '#b5651d' }, { gears: true }, { bolt: true }, { basket: '#c9a46a' }]) {
      expect([...drawBike({ ...plain, ...extra }).px], JSON.stringify(extra)).not.toEqual([...base.px]);
    }
  });

  it('es igual cada vez (sin azar)', () => {
    expect([...drawBike(plain, 1).px]).toEqual([...drawBike(plain, 1).px]);
  });
});

describe('drawRider', () => {
  it('pone al personaje arriba y la bici asomando por debajo', () => {
    const hero = newGrid(CHARACTER_PX, CHARACTER_PX);
    setPx(hero, 0, 0, 0x123456);
    setPx(hero, 8, 15, 0x654321);
    const g = drawRider(hero, drawBike(plain));
    expect([g.width, g.height]).toEqual([RIDER_W, RIDER_H]);
    const left = (RIDER_W - CHARACTER_PX) / 2;
    expect(getPx(g, left, 0)).toBe(0x123456);
    // El personaje queda en medio y por encima de la bici.
    expect(getPx(g, left + 8, 15)).toBe(0x654321);
    expect(getPx(g, 4, RIDER_H - 1)).toBe(OUTLINE);
    expect(count(g)).toBeGreaterThan(count(hero));
  });
});
