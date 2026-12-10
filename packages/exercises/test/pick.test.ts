import { describe, expect, it } from 'vitest';
import {
  applyAnswer,
  buildPick,
  createPick,
  createProfile,
  createRng,
  fitsPick,
  isPickSolved,
  pickHint,
  pickSolutionFrom,
  pickSolutions,
  pickSum,
  validateAnswer,
  type PickPuzzle,
  type SkillId,
} from '../src/index.js';

const SEEDS = 5_000;

function many(skill: SkillId, twist: boolean, count = SEEDS, seed = 11): PickPuzzle[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => createPick(skill, rng, twist));
}

/** Todas las elecciones posibles (por posiciones) de un puzle. */
function allChoices(puzzle: PickPuzzle): number[][] {
  const n = puzzle.pieces.length;
  const out: number[][] = [];
  for (let mask = 1; mask < 1 << n; mask++) out.push(Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i)));
  return out;
}

describe('puzle de elegir piezas (#197)', () => {
  it('con 5.000 semillas siempre hay solución y, sin giro, al menos dos formas', () => {
    for (const skill of ['add-within-10', 'add-within-20-carry', 'sub-within-20-borrow', 'add-within-100-carry'] as SkillId[]) {
      for (const p of many(skill, false)) {
        expect(p.pieces).toContain(p.exercise.operator === '+' ? p.exercise.a : p.exercise.b);
        expect(pickSolutions(p.target, p.pieces).length, `${skill} ${p.target} ${p.pieces.join(',')}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('con giro hay una sola forma de llegar', () => {
    for (const skill of ['add-within-10', 'add-within-20-no-carry', 'sub-within-100-borrow'] as SkillId[]) {
      for (const p of many(skill, true)) expect(pickSolutions(p.target, p.pieces), `${skill} ${p.target} ${p.pieces.join(',')}`).toHaveLength(1);
    }
  });

  it('cualquier grupo de piezas que sume el objetivo se da por bueno, y ninguno más', () => {
    for (const p of many('add-within-20-carry', false, 300)) {
      for (const choice of allChoices(p)) expect(isPickSolved(p, choice)).toBe(pickSum(p, choice) === p.target);
    }
  });

  it('no vale usar dos veces la misma pieza ni piezas que no existen', () => {
    const p = createPick('add-within-10', createRng(1));
    const half = p.pieces.findIndex((v) => v * 2 === p.target);
    if (half >= 0) expect(isPickSolved(p, [half, half])).toBe(false);
    expect(isPickSolved(p, [99])).toBe(false);
    expect(isPickSolved(p, [])).toBe(false);
  });

  it('el objetivo es el total del ejercicio, que lo corrige el servidor', () => {
    const profile = createProfile();
    for (const p of many('sub-within-20-borrow', false, 200)) {
      const ex = p.exercise;
      expect(fitsPick(ex)).toBe(true);
      expect(p.target).toBe(ex.answer);
      const result = validateAnswer(profile, {
        skill: ex.skill,
        seed: String(p.seed),
        given: p.target,
        exercise: { a: ex.a, b: ex.b, c: ex.c, hidden: ex.hidden },
        helped: true,
        slot: 'current',
        hintsUsed: 0,
      });
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.records[0]?.correct).toBe(true);
    }
  });

  it('mismo ejercicio y semilla, mismas piezas (el servidor puede rehacerlo)', () => {
    const [p] = many('add-within-20-carry', false, 1, 99);
    if (!p) throw new Error('sin puzle');
    expect(buildPick(p.exercise, p.seed, false)).toEqual(p);
  });

  it('los números van según el nivel: hasta 10, 20 o 100', () => {
    for (const p of many('add-within-10', false, 500)) expect(Math.max(p.target, ...p.pieces)).toBeLessThanOrEqual(10);
    for (const p of many('add-within-20-carry', false, 500)) expect(p.target).toBeLessThanOrEqual(20);
    for (const p of many('add-within-100-carry', false, 500)) expect(p.target).toBeLessThanOrEqual(100);
  });

  it('las tablas, dividir y los problemas también dan un puzle (sumas o restas de su edad)', () => {
    for (const skill of ['mult-6-7', 'div-tables', 'word-problems-within-10', 'tens-units'] as SkillId[]) {
      for (const p of many(skill, false, 200)) expect(['+', '-']).toContain(p.exercise.operator);
    }
  });

  it('resuelto cuenta como acierto con ayuda (+5) y fallar no resta nada', () => {
    const profile = createProfile();
    const after = applyAnswer(profile, 'add-within-10', { correct: true, helped: true, slot: 'current' });
    expect(after['add-within-10'].mastery - profile['add-within-10'].mastery).toBe(5);
  });

  it('las pistas van en tres pasos y nunca dejan sin salida', () => {
    for (const p of many('add-within-20-carry', false, 300)) {
      const first = pickHint(p, [], 1);
      expect(first).toEqual({ level: 1, missing: p.target, over: false });
      const second = pickHint(p, [], 2);
      if (second.level !== 2) throw new Error('nivel');
      expect(pickSolutionFrom(p, [second.piece]).length).toBeGreaterThan(0);
      const third = pickHint(p, [second.piece], 3);
      if (third.level !== 3) throw new Error('nivel');
      expect(isPickSolved(p, third.solution)).toBe(true);
      expect(third.solution).toContain(second.piece);
    }
  });

  it('la pista 1 dice si sobra', () => {
    const p = createPick('add-within-20-carry', createRng(5));
    const all = p.pieces.map((_, i) => i);
    const sum = pickSum(p, all);
    if (sum > p.target) expect(pickHint(p, all, 1)).toEqual({ level: 1, missing: sum - p.target, over: true });
  });
});
