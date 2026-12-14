import { describe, expect, it } from 'vitest';
import { getSkill } from '@kalku/exercises';
import {
  COLD_OPEN_BOSS_HP,
  COLD_OPEN_SCENES,
  coldOpenBossHp,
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

  it('Brote cuenta dos veces, nunca el mismo número seguido', () => {
    for (let seed = 0; seed < 2000; seed++) {
      const [a, b] = coldOpenCounts(seed);
      expect(a.stars).not.toBe(b.stars);
      expect(coldOpenCounts(seed)).toEqual([a, b]);
    }
  });

  it('las dos chispas de Aventura son sumas o tablas fáciles, y la segunda es un Rayo', () => {
    for (const grade of [3, 4, 5, 6, null]) {
      const [first, second] = coldOpenStrikes(grade, 'older');
      for (const s of [first, second]) {
        const skill = getSkill(s.skill);
        expect(['+', '*']).toContain(skill.operator);
      }
      expect(first.strong).toBe(false);
      expect(second.strong).toBe(true);
      expect(second.damage).toBeGreaterThan(first.damage);
    }
  });

  it('la muesca se queda: la vida no vuelve a 999 tras las chispas', () => {
    const strikes = coldOpenStrikes(4, 'older');
    expect(coldOpenBossHp([])).toBe(COLD_OPEN_BOSS_HP);
    expect(coldOpenBossHp(strikes)).toBe(COLD_OPEN_BOSS_HP - strikes[0].damage - strikes[1].damage);
    expect(coldOpenBossHp(strikes)).toBeGreaterThan(COLD_OPEN_BOSS_HP / 2);
  });

  it('Tecla dice la verdad: elogio distinto si hizo falta ayuda', () => {
    expect(coldOpenPraise(false)).toBe('cold-open-praise');
    expect(coldOpenPraise(true)).toBe('cold-open-praise-helped');
  });

  it('nadie dice «has perdido» ni «buena cabeza», y Uni deja la frase de las campanas', () => {
    for (const scenes of [SCENES, SCENES_OLDER]) {
      for (const id of [...COLD_OPEN_SCENES, 'prologue'] as const) {
        for (const line of scenes[id]) {
          for (const text of [line.text.es, line.text.ca]) {
            expect(text.toLowerCase()).not.toMatch(/has perdido|has perdut|buena cabeza|bon cap|perder|perdre/);
          }
        }
      }
      expect(scenes['cold-open-lid'].some((l) => l.who === 'uni' && /campanas/.test(l.text.es) && /campanes/.test(l.text.ca))).toBe(true);
    }
  });
});
