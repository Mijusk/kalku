import { describe, expect, it } from 'vitest';
import { breakStreak, HEARTS, refillHearts, isPerfect, outOfHearts, perfectBonus, raiseShield, scoreHit, startHearts, takeHit, useShield } from '../src/index.js';

describe('corazones del combate', () => {
  it('empiezan según la edad, con uno más contra el jefe y otro tras dos derrotas seguidas', () => {
    expect(startHearts('older', false, 0).hearts).toBe(HEARTS.base.older);
    expect(startHearts('young', false, 0).hearts).toBe(HEARTS.base.young);
    expect(startHearts('older', true, 0).hearts).toBe(HEARTS.base.older + 1);
    expect(startHearts('older', false, 1).hearts).toBe(HEARTS.base.older);
    expect(startHearts('older', false, 2).hearts).toBe(HEARTS.base.older + 1);
  });

  it('cada golpe quita un corazón y nunca baja de 0', () => {
    let s = startHearts('older', false, 0);
    for (let i = 0; i < s.max; i++) s = takeHit(s).state;
    expect(s.hearts).toBe(0);
    expect(outOfHearts(s)).toBe(true);
  });

  it('tres aciertos seguidos dan un escudo que para el siguiente golpe', () => {
    let s = startHearts('older', false, 0);
    let got = false;
    for (let i = 0; i < HEARTS.shieldStreak; i++) {
      const r = scoreHit(s);
      s = r.state;
      got = r.gotShield;
    }
    expect(got).toBe(true);
    expect(s.shield).toBe(true);
    const hit = takeHit(s);
    expect(hit.blocked).toBe(true);
    expect(hit.state.hearts).toBe(s.hearts);
    expect(hit.state.shield).toBe(false);
  });

  it('solo se lleva un escudo a la vez y un fallo corta la racha', () => {
    let s = startHearts('young', false, 0);
    for (let i = 0; i < HEARTS.shieldStreak * 2; i++) s = scoreHit(s).state;
    expect(s.shield).toBe(true);
    expect(scoreHit(s).gotShield).toBe(false);
    // El golpe de la criatura no corta la racha (llega aunque aciertes); un fallo sí.
    expect(takeHit(s).state.streak).toBe(s.streak);
    s = breakStreak(s);
    expect(s.streak).toBe(0);
  });

  it('combate perfecto: sin perder corazones (el escudo no cuenta) y con premio positivo', () => {
    let s = startHearts('young', false, 0);
    expect(isPerfect(s)).toBe(true);
    for (let i = 0; i < HEARTS.shieldStreak; i++) s = scoreHit(s).state;
    s = takeHit(s).state;
    expect(isPerfect(s)).toBe(true);
    s = takeHit(s).state;
    expect(isPerfect(s)).toBe(false);
    expect(perfectBonus(false)).toBeGreaterThan(0);
    expect(perfectBonus(true)).toBeGreaterThan(perfectBonus(false));
  });

  it('el golpe fuerte del duelo quita 2 corazones, nunca por debajo de 0, y el escudo lo para entero', () => {
    const s = startHearts('older', false, 0);
    expect(takeHit(s, 2).state.hearts).toBe(s.hearts - 2);
    expect(takeHit({ ...s, hearts: 1 }, 2).state.hearts).toBe(0);
    const shielded = raiseShield(s);
    expect(shielded.shield).toBe(true);
    expect(takeHit(shielded, 2)).toMatchObject({ blocked: true, state: { hearts: s.hearts, shield: false } });
    expect(useShield(shielded)).toEqual({ ...s, shield: false });
  });

  it('contra el jefe, los corazones se rellenan al cambiar de fase', () => {
    const s = takeHit(takeHit(startHearts('older', true, 0)).state).state;
    expect(refillHearts(s).hearts).toBe(s.max);
  });
});
