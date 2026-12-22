import { describe, expect, it } from 'vitest';
import { SKILLS } from '@kalku/exercises';
import {
  COLD_OPEN_HOUSES,
  COLD_OPEN_SCENES,
  coldOpenCounts,
  coldOpenDuel,
  coldOpenPraise,
  coldOpenStrikes,
  FIRST_RESCUE,
  firstRescue,
  SCENES,
  SCENES_OLDER,
} from '../src/index.js';

describe('contar estrellas (#259)', () => {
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

describe('el primer minuto (entrada del 13 dic 2026)', () => {
  it('Aventura empieza con un duelo; Brote, con una escena de contar sin barra de vida', () => {
    expect(coldOpenDuel('older')).toBe(true);
    expect(coldOpenDuel('young')).toBe(false);
  });

  it('Brote cuenta tres veces (una por casa), nunca el mismo número seguido', () => {
    for (let seed = 0; seed < 2000; seed++) {
      const [a, b, c] = coldOpenCounts(seed);
      expect(a.stars).not.toBe(b.stars);
      expect(b.stars).not.toBe(c.stars);
      expect(coldOpenCounts(seed)).toEqual([a, b, c]);
    }
  });

  it('Aventura: cuatro chispas por casa, un curso por debajo, y la de la torre es la más fácil', () => {
    expect(COLD_OPEN_HOUSES).toEqual(['mia', 'bruno', 'tower']);
    for (const grade of [1, 2, 3, 4, 5, 6, null]) {
      const strikes = coldOpenStrikes(grade);
      expect(strikes.map((s) => s.house)).toEqual(['mia', 'bruno', 'bruno', 'tower']);
      const order = (id: string): number => SKILLS.findIndex((k) => k.id === id);
      const tower = strikes[3]!;
      for (const s of strikes) {
        expect(order(s.skill)).toBeGreaterThanOrEqual(0);
        expect(order(tower.skill)).toBeLessThanOrEqual(order(s.skill));
      }
      // Nunca llevando ni con resto: cuentas que salen solas.
      for (const s of strikes) expect(['add-within-20-carry', 'sub-within-20-borrow', 'add-within-100-carry', 'sub-within-100-borrow', 'div-remainder']).not.toContain(s.skill);
    }
  });

  it('Tecla dice la verdad: elogio distinto si hizo falta ayuda', () => {
    expect(coldOpenPraise(false)).toBe('cold-open-praise');
    expect(coldOpenPraise(true)).toBe('cold-open-praise-helped');
  });

  it('nadie dice «has perdido» ni «buena cabeza», y Uni dice la frase de las campanas tras el primer rescate', () => {
    for (const scenes of [SCENES, SCENES_OLDER]) {
      for (const id of [...COLD_OPEN_SCENES, 'prologue'] as const) {
        for (const line of scenes[id]) {
          for (const text of [line.text.es, line.text.ca]) {
            expect(text.toLowerCase()).not.toMatch(/has perdido|has perdut|buena cabeza|bon cap|perder|perdre/);
          }
        }
      }
      // Desde el 22 dic, tras el primer rescate (paquete 2): en la entrada no hacía falta todavía.
      expect(scenes['first-rescue-done'].some((l) => l.who === 'uni' && /campanas/.test(l.text.es) && /campanes/.test(l.text.ca))).toBe(true);
    }
  });
});
