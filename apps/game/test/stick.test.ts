import { describe, expect, it } from 'vitest';
import { drawHand, drawStickKnob, drawStickRing, getPx, EMPTY, STICK_GOLD, STICK_KNOB_PX, STICK_RING_PX } from '@kalku/art';
import { atEdge, autoRun, clampBase, cornerDirection, dragThreshold, followBase, knobOffset, runRamp, sideOf, STICK, stickDirection, tapStreak } from '../src/input/stick';

describe('joystick del móvil (debate del 20 dic 2026)', () => {
  it('umbral para que un toque pase a arrastre: 24 px en Brote, 20 en Aventura y 32 encima de alguien', () => {
    expect(dragThreshold('young', false)).toBe(24);
    expect(dragThreshold('older', false)).toBe(20);
    expect(dragThreshold('young', true)).toBe(32);
    expect(dragThreshold('older', true)).toBe(32);
  });

  it('dentro de la zona muerta no se anda', () => {
    expect(stickDirection(5, 5)).toBeUndefined();
    expect(stickDirection(STICK.deadZone - 1, 0)).toBeUndefined();
    expect(stickDirection(STICK.deadZone + 1, 0)).toBe('right');
  });

  it('cuatro direcciones según el lado que más empuja', () => {
    expect(stickDirection(40, 10)).toBe('right');
    expect(stickDirection(-40, 10)).toBe('left');
    expect(stickDirection(10, -40)).toBe('up');
    expect(stickDirection(10, 40)).toBe('down');
  });

  it('cerca de la diagonal se queda en el eje que ya llevaba (histéresis de 15 grados)', () => {
    // 50 grados sobre la horizontal: sin dirección previa, arriba; yendo a la derecha, sigue a la derecha.
    const dx = 30 * Math.cos((50 * Math.PI) / 180);
    const dy = -30 * Math.sin((50 * Math.PI) / 180);
    expect(stickDirection(dx, dy)).toBe('up');
    expect(stickDirection(dx, dy, 'right')).toBe('right');
    // A 65 grados ya cambia.
    const dx2 = 30 * Math.cos((65 * Math.PI) / 180);
    const dy2 = -30 * Math.sin((65 * Math.PI) / 180);
    expect(stickDirection(dx2, dy2, 'right')).toBe('up');
    // Y lo mismo al revés: yendo hacia arriba, a 40 grados de la horizontal sigue arriba.
    const dx3 = 30 * Math.cos((40 * Math.PI) / 180);
    const dy3 = -30 * Math.sin((40 * Math.PI) / 180);
    expect(stickDirection(dx3, dy3, 'up')).toBe('up');
    expect(stickDirection(dx3, dy3, 'left')).toBe('right');
  });

  it('ayuda en las esquinas: la otra dirección cuenta desde el 30 % del recorrido', () => {
    expect(cornerDirection(40, -20, 'right')).toBe('up');
    expect(cornerDirection(40, -10, 'right')).toBeUndefined();
    expect(cornerDirection(-20, 40, 'down')).toBe('left');
  });

  it('la base sigue al dedo cuando se aleja demasiado, y el pomo no pasa del recorrido', () => {
    const base = { x: 100, y: 100 };
    expect(followBase(base, { x: 150, y: 100 })).toEqual(base);
    const moved = followBase(base, { x: 100 + STICK.follow + 30, y: 100 });
    expect(moved.x).toBeCloseTo(130);
    const knob = knobOffset(base, { x: 300, y: 100 });
    expect(knob.x).toBeCloseTo(STICK.travel);
    expect(knob.y).toBeCloseTo(0);
  });

  it('la base no se pega al borde y el pulgar que sujeta no cuenta', () => {
    expect(clampBase({ x: 10, y: 10 }, 390, 844)).toEqual({ x: 64, y: 64 });
    expect(atEdge({ x: 3, y: 400 }, 390, 844)).toBe(true);
    expect(atEdge({ x: 200, y: 400 }, 390, 844)).toBe(false);
  });

  it('corre solo tras 1 s hacia el mismo lado o en caminos largos; en Brote, poco a poco', () => {
    expect(autoRun(900, 0, true)).toBe(false);
    expect(autoRun(1000, 0, true)).toBe(true);
    expect(autoRun(0, 6, false)).toBe(false);
    expect(autoRun(0, 7, false)).toBe(true);
    expect(runRamp('young', 0)).toBe(0);
    expect(runRamp('young', 1)).toBeCloseTo(1 / 3);
    expect(runRamp('young', 5)).toBe(1);
    expect(runRamp('older', 1)).toBe(1);
  });

  it('tres toques hacia el mismo lado en menos de 5 s: toca enseñar a arrastrar', () => {
    expect(sideOf(30, 5)).toBe('right');
    expect(sideOf(-3, -30)).toBe('up');
    const t = (at: number, dir: 'up' | 'down' | 'left' | 'right') => ({ at, dir });
    expect(tapStreak([t(0, 'right'), t(1000, 'right'), t(2000, 'right')], 2500)).toBe(true);
    expect(tapStreak([t(0, 'right'), t(1000, 'up'), t(2000, 'right')], 2500)).toBe(false);
    expect(tapStreak([t(0, 'right'), t(1000, 'right'), t(6000, 'right')], 6000)).toBe(false);
    expect(tapStreak([t(0, 'right'), t(1000, 'right')], 1500)).toBe(false);
  });

  it('dibujos: anillo de 40 px hueco con la muesca activa en dorado, pomo de 18 y mano', () => {
    const ring = drawStickRing('up');
    expect(ring.width).toBe(STICK_RING_PX);
    expect(getPx(ring, 20, 20)).toBe(EMPTY);
    // La muesca de arriba (punta a radio 12) es dorada; la de abajo no.
    expect(getPx(ring, 20, 8)).toBe(STICK_GOLD);
    expect(getPx(ring, 20, 32)).not.toBe(STICK_GOLD);
    expect(drawStickKnob().width).toBe(STICK_KNOB_PX);
    expect(drawHand().height).toBe(16);
  });
});

describe('la mano que enseña a moverse', () => {
  it('lee lo guardado sin romperse y solo enseña en las 3 primeras llegadas sin joystick', async () => {
    const { parseHandLessons, handStillTeaching } = await import('../src/input/handHint');
    expect(parseHandLessons(null)).toEqual({ visits: 0, dragShown: false, stickUsed: false });
    expect(parseHandLessons('roto{')).toEqual({ visits: 0, dragShown: false, stickUsed: false });
    expect(parseHandLessons('{"visits":2.7,"dragShown":true}')).toEqual({ visits: 2, dragShown: true, stickUsed: false });
    expect(handStillTeaching({ visits: 1, dragShown: false, stickUsed: false })).toBe(true);
    expect(handStillTeaching({ visits: 3, dragShown: false, stickUsed: false })).toBe(true);
    expect(handStillTeaching({ visits: 4, dragShown: false, stickUsed: false })).toBe(false);
    expect(handStillTeaching({ visits: 1, dragShown: false, stickUsed: true })).toBe(false);
  });
});
