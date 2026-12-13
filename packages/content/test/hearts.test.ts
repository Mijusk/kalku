import { describe, expect, it } from 'vitest';
import { canFight, HEARTS, isPerfect, maxHearts, outOfHearts, parseSavedHearts, perfectBonus, raiseShield, startHearts, takeHit, useShield } from '../src/index.js';

describe('corazones del niño', () => {
  it('el máximo depende de la edad y de los trocitos de corazón', () => {
    expect(maxHearts('older')).toBe(HEARTS.base.older);
    expect(maxHearts('young', 2)).toBe(HEARTS.base.young + 2);
  });

  it('se guardan entre combates: se empieza con los que quedaban, sin pasar del máximo', () => {
    expect(startHearts('older', undefined).hearts).toBe(HEARTS.base.older);
    expect(startHearts('older', 2)).toEqual({ hearts: 2, max: HEARTS.base.older, shield: false });
    expect(startHearts('older', 99).hearts).toBe(HEARTS.base.older);
    expect(startHearts('young', 0).hearts).toBe(0);
    expect(startHearts('young', 3, 1).max).toBe(HEARTS.base.young + 1);
  });

  it('sin corazones no se puede luchar; lo guardado raro cuenta como lleno', () => {
    expect(canFight(undefined)).toBe(true);
    expect(canFight(1)).toBe(true);
    expect(canFight(0)).toBe(false);
    expect(parseSavedHearts(3)).toBe(3);
    expect(parseSavedHearts(0)).toBe(0);
    for (const raw of [-1, 2.5, '3', null, undefined, Number.NaN]) expect(parseSavedHearts(raw)).toBeUndefined();
  });

  it('cada golpe quita corazones y nunca baja de 0', () => {
    let s = startHearts('older', undefined);
    for (let i = 0; i < s.max; i++) s = takeHit(s).state;
    expect(s.hearts).toBe(0);
    expect(outOfHearts(s)).toBe(true);
    expect(takeHit({ ...s, hearts: 1 }, 2).state.hearts).toBe(0);
    // Red de corazones (13 dic): con 3 o más, un golpe nunca deja a 0.
    expect(takeHit({ ...s, hearts: 3 }, 5).state.hearts).toBe(1);
    expect(takeHit({ ...s, hearts: HEARTS.safetyFrom }, 99).state.hearts).toBe(1);
    expect(takeHit({ ...s, hearts: 2 }, 2).state.hearts).toBe(0);
    expect(takeHit({ ...s, hearts: 6 }, 2).state.hearts).toBe(4);
  });

  it('el escudo para el golpe entero (también el fuerte) y se gasta', () => {
    const s = startHearts('older', undefined);
    const shielded = raiseShield(s);
    expect(takeHit(shielded, 2)).toMatchObject({ blocked: true, state: { hearts: s.hearts, shield: false } });
    expect(useShield(shielded)).toEqual(s);
  });

  it('combate perfecto: con todos los corazones, y con premio positivo', () => {
    const s = startHearts('young', undefined);
    expect(isPerfect(s)).toBe(true);
    expect(isPerfect(takeHit(s).state)).toBe(false);
    expect(perfectBonus(false)).toBeGreaterThan(0);
    expect(perfectBonus(true)).toBeGreaterThan(perfectBonus(false));
  });
});
