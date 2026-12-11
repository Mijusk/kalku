import { describe, expect, it } from 'vitest';
import { coldOpenDuel, FIRST_RESCUE, firstRescue, prologueRescue } from '../src/index.js';

describe('el primer minuto (#259)', () => {
  it('Brote empieza con un rescate; Aventura, con su duelo', () => {
    expect(prologueRescue('young')).toBe(true);
    expect(coldOpenDuel('young')).toBe(false);
    expect(prologueRescue('older')).toBe(false);
    expect(coldOpenDuel('older')).toBe(true);
  });

  it('siempre de 3 a 5 estrellas y tres botones distintos con la respuesta', () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 3000; seed++) {
      const r = firstRescue(seed);
      seen.add(r.stars);
      expect(r.stars).toBeGreaterThanOrEqual(FIRST_RESCUE.min);
      expect(r.stars).toBeLessThanOrEqual(FIRST_RESCUE.max);
      expect(r.choices).toHaveLength(FIRST_RESCUE.choices);
      expect(new Set(r.choices).size).toBe(FIRST_RESCUE.choices);
      expect(r.choices).toContain(r.stars);
      expect([...r.choices].sort((a, b) => a - b)).toEqual(r.choices);
      for (const c of r.choices) {
        expect(c).toBeGreaterThanOrEqual(1);
        expect(Math.abs(c - r.stars)).toBeLessThanOrEqual(2);
      }
    }
    expect([...seen].sort()).toEqual([3, 4, 5]);
  });

  it('con la misma semilla sale lo mismo', () => {
    expect(firstRescue(42)).toEqual(firstRescue(42));
  });
});
