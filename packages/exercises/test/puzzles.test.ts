import { describe, expect, it } from 'vitest';
import {
  builtValue,
  buildPuzzle,
  canPlace,
  createProfile,
  createPuzzle,
  createRng,
  fitsFamily,
  formatExercise,
  generateExercise,
  hidesWhole,
  isNextStone,
  minPieces,
  nextPiece,
  pickSkill,
  PUZZLE_FAMILIES,
  riverTarget,
  scaleTilt,
  solution,
  SKILLS,
  stoneValue,
  validateAnswer,
  type PiecePuzzle,
  type Puzzle,
  type PuzzleFamily,
  type SkillId,
  type StonesPuzzle,
} from '../src/index.js';

const SAMPLES = 1_500;

function puzzles(skill: SkillId, options: { family?: PuzzleFamily; twist?: boolean } = {}, seed = 7): Puzzle[] {
  const rng = createRng(seed);
  return Array.from({ length: SAMPLES }, () => createPuzzle(skill, rng, options));
}

/** Resuelve un puzle de piezas poniendo una pieza tras otra como lo haría Uni. */
function solveWithHints(p: PiecePuzzle): number[] {
  const placed: number[] = [];
  for (let i = 0; i < 40; i++) {
    const next = nextPiece(p, placed);
    if (next === undefined) break;
    expect(canPlace(p, placed, next)).toBe(true);
    placed.push(next);
  }
  return placed;
}

describe('puzles de números', () => {
  it('la respuesta del puzle es siempre la del ejercicio y el ejercicio sale de su semilla', () => {
    for (const skill of SKILLS) {
      for (const p of puzzles(skill.id)) {
        expect(p.answer).toBe(p.exercise.answer);
        const again = generateExercise(p.exercise.skill, createRng(p.seed));
        expect({ a: again.a, b: again.b, c: again.c, hidden: again.hidden }).toEqual({ a: p.exercise.a, b: p.exercise.b, c: p.exercise.c, hidden: p.exercise.hidden });
        expect(p.exercise.story).toBeUndefined();
      }
    }
  });

  it('las tablas van con piedras; con otra familia sale una suma o resta hasta 100', () => {
    for (const skill of ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9', 'word-problems-mult'] as const) {
      for (const p of puzzles(skill).slice(0, 300)) {
        expect(p.family).toBe('stones');
        expect(p.exercise.operator).toBe('*');
      }
      for (const family of ['bridge', 'scale', 'cart'] as const) {
        for (const p of puzzles(skill, { family }).slice(0, 300)) {
          expect(p.exercise.operator).not.toBe('*');
          expect(p.exercise.skill).toMatch(/within-100/);
        }
      }
    }
    const times = generateExercise('mult-3-4', createRng(3));
    for (const family of PUZZLE_FAMILIES) expect(fitsFamily(times, family)).toBe(family === 'stones');
    expect(fitsFamily(generateExercise('add-within-10', createRng(3)), 'stones')).toBe(false);
  });

  it('el servidor acepta la respuesta de un puzle resuelto como cualquier respuesta', () => {
    const profile = createProfile();
    for (const p of puzzles('sub-within-20-borrow').slice(0, 200)) {
      const ex = p.exercise;
      const result = validateAnswer(profile, {
        skill: ex.skill,
        seed: String(p.seed),
        given: p.answer,
        exercise: { a: ex.a, b: ex.b, c: ex.c, hidden: ex.hidden },
        helped: true,
        slot: 'current',
        hintsUsed: 0,
      });
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.records[0]?.correct).toBe(true);
    }
  });

  it('los problemas con enunciado salen como su cuenta sin texto, de la misma edad', () => {
    for (const p of puzzles('word-problems-within-10')) expect(['add-within-10', 'sub-within-10']).toContain(p.exercise.skill);
    for (const p of puzzles('word-problems-within-100')) expect(p.exercise.skill).not.toMatch(/word/);
  });

  it('cada puzle de piezas tiene solución con sus piezas (y con el límite de clavos)', () => {
    for (const skill of SKILLS) {
      for (const twist of [false, true]) {
        for (const p of puzzles(skill.id, { twist })) {
          if (p.family === 'river' || p.family === 'stones') continue;
          const need = minPieces(p.answer, p.pieces);
          expect(Number.isFinite(need)).toBe(true);
          if (p.limit !== undefined) expect(need).toBeLessThanOrEqual(p.limit);
          const placed = solveWithHints(p);
          expect(builtValue(placed)).toBe(p.answer);
          expect(builtValue(solution(p.answer, p.pieces))).toBe(p.answer);
        }
      }
    }
  });

  it('el giro quita la pieza que ya es la respuesta y deja los clavos justos', () => {
    for (const p of puzzles('add-within-10', { family: 'bridge', twist: true })) {
      if (p.family !== 'bridge') continue;
      if (p.answer > 1) expect(p.pieces).not.toContain(p.answer);
      expect(p.limit).toBe(minPieces(p.answer, p.pieces));
    }
  });

  it('se pide una familia y sale esa siempre que la habilidad encaja', () => {
    for (const family of PUZZLE_FAMILIES) {
      const skill: SkillId = family === 'cart' ? 'tens-units' : family === 'river' ? 'add-within-20-carry' : 'sub-within-10';
      for (const p of puzzles(skill, { family })) expect(p.family).toBe(family);
    }
    // Las restas hasta 100 casi nunca caben en el río (hasta 20): sale otra familia que sí encaja.
    for (const p of puzzles('sub-within-100-borrow', { family: 'river' })) {
      expect(fitsFamily(p.exercise, p.family)).toBe(true);
      if (p.family === 'river') expect(Math.max(p.exercise.a, p.exercise.b, p.exercise.c)).toBeLessThanOrEqual(20);
    }
  });

  it('puente: falta una parte; el hueco es el total y ya hay un tablón con la otra', () => {
    for (const p of puzzles('add-within-20-carry', { family: 'bridge' })) {
      if (p.family !== 'bridge') throw new Error('debería ser un puente');
      expect(p.mode).toBe('complete');
      expect(hidesWhole(p.exercise)).toBe(false);
      expect(p.known + p.answer).toBe(p.whole);
      expect(p.known).toBeGreaterThan(0);
      // El tablón que no cabe no se puede poner.
      expect(canPlace(p, [], p.answer + 1)).toBe(false);
    }
  });

  it('balanza: se ven las dos partes y se construye el total; solo dice hacia dónde se inclina', () => {
    for (const p of puzzles('add-within-10', { family: 'scale' })) {
      if (p.family !== 'scale') throw new Error('debería ser una balanza');
      expect(p.mode).toBe('build');
      expect(p.parts[0] + p.parts[1]).toBe(p.answer);
      expect(scaleTilt(p, [])).toBe(-1);
      expect(scaleTilt(p, solution(p.answer, p.pieces))).toBe(0);
      expect(scaleTilt(p, [...solution(p.answer, p.pieces), 1])).toBe(1);
    }
  });

  it('balanza grande (Bosque de las Decenas): totales hasta 100 con pesas de 10 y de 1', () => {
    for (const p of puzzles('add-within-100-carry', { family: 'scale' })) {
      if (p.family !== 'scale') throw new Error('debería ser una balanza');
      expect(p.pieces).toEqual(p.answer > 20 ? [10, 1] : [10, 5, 2, 1]);
      expect(p.parts[0] + p.parts[1]).toBe(p.answer);
      expect(scaleTilt(p, solution(p.answer, p.pieces))).toBe(0);
    }
  });

  it('río: la rana salta hacia delante en las sumas y hacia atrás en las restas, sin salirse del río', () => {
    for (const skill of ['add-within-10', 'sub-within-10', 'add-within-20-carry', 'sub-within-20-borrow'] as const) {
      for (const p of puzzles(skill, { family: 'river' })) {
        if (p.family !== 'river') throw new Error('debería ser un río');
        expect(riverTarget(p)).toBe(p.answer);
        expect(Math.sign(p.jump)).toBe(p.exercise.operator === '+' ? 1 : -1);
        for (const stone of [p.start, riverTarget(p)]) {
          expect(stone).toBeGreaterThanOrEqual(0);
          expect(stone).toBeLessThanOrEqual(p.length);
        }
      }
    }
  });

  it('río con giro: en el río del 0 al 20 solo se ven los números de 5 en 5', () => {
    for (const p of puzzles('add-within-20-carry', { family: 'river', twist: true })) {
      if (p.family !== 'river') continue;
      expect(p.labels).toBe('fives');
    }
  });

  it('carretilla: decenas y unidades con barras de diez y cubos', () => {
    for (const p of puzzles('tens-units')) {
      if (p.family !== 'cart') throw new Error('debería ser una carretilla');
      expect(p.pieces).toEqual([10, 1]);
      if (p.mode === 'build') expect(p.parts[0] + p.parts[1]).toBe(p.answer);
      else expect(p.known + p.answer).toBe(p.whole);
    }
  });

  it('misma semilla, mismo puzle', () => {
    // El id del ejercicio lleva un contador; todo lo demás es igual.
    const strip = (p: Puzzle) => ({ ...p, exercise: { ...p.exercise, id: '' } });
    const one = createPuzzle('add-within-20-carry', createRng(99), { family: 'bridge', twist: true });
    const two = createPuzzle('add-within-20-carry', createRng(99), { family: 'bridge', twist: true });
    expect(strip(two)).toEqual(strip(one));
  });

  it('con la mezcla de siempre (pickSkill) todos los puzles se pueden dibujar', () => {
    const rng = createRng(3);
    const profile = createProfile();
    for (let i = 0; i < 500; i++) {
      const pick = pickSkill(profile, rng);
      const p = createPuzzle(pick.skill, rng);
      expect(fitsFamily(p.exercise, p.family)).toBe(true);
      expect(formatExercise(p.exercise)).toContain('_');
    }
  });

  it('minPieces y solution', () => {
    expect(minPieces(7, [5, 2])).toBe(2);
    expect(minPieces(3, [5, 2])).toBe(Number.POSITIVE_INFINITY);
    expect(solution(47, [10, 1])).toEqual([10, 10, 10, 10, 1, 1, 1, 1, 1, 1, 1]);
    expect(buildPuzzle(generateExercise('add-within-10', createRng(1), { format: 'result' }), 1, 'scale').family).toBe('scale');
  });
});

describe('piedras de saltos (#140)', () => {
  const TABLES = ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9'] as const;

  function stones(skill: SkillId, twist = false, seed = 11): StonesPuzzle[] {
    return puzzles(skill, { family: 'stones', twist }, seed).map((p) => {
      if (p.family !== 'stones') throw new Error('deberían ser piedras');
      return p;
    });
  }

  it('misma semilla, mismas piedras; y el ejercicio sale de su semilla', () => {
    // El id del ejercicio lleva un contador: se compara todo lo demás.
    const strip = (ps: StonesPuzzle[]) => ps.map(({ exercise, ...rest }) => ({ ...rest, exercise: { ...exercise, id: '' } }));
    expect(strip(stones('mult-6-7', false, 5))).toEqual(strip(stones('mult-6-7', false, 5)));
    for (const p of stones('mult-3-4').slice(0, 300)) {
      const again = generateExercise(p.exercise.skill, createRng(p.seed));
      expect(again.a * again.b).toBe(again.c);
      expect({ a: again.a, b: again.b, hidden: again.hidden }).toEqual({ a: p.exercise.a, b: p.exercise.b, hidden: p.exercise.hidden });
    }
  });

  it('subir: de n en n hasta arriba, y la piedra de arriba es la respuesta (3 × 4 → 4, 8, 12)', () => {
    for (const skill of TABLES) {
      for (const p of stones(skill)) {
        expect(p.step * p.jumps).toBe(p.top);
        expect(p.top).toBe(p.exercise.c);
        expect(p.jumps).toBeGreaterThanOrEqual(1);
        expect(p.jumps).toBeLessThanOrEqual(10);
        if (p.mode === 'climb') {
          expect(p.exercise.hidden).toBe('c');
          expect(p.answer).toBe(p.top);
          // Se sube por la tabla que se practica.
          expect([p.exercise.a, p.exercise.b]).toContain(p.step);
          const table = { 'mult-2-5-10': [2, 5, 10], 'mult-3-4': [3, 4], 'mult-6-7': [6, 7], 'mult-8-9': [8, 9] }[skill];
          expect(table).toContain(p.step);
        } else {
          // Con hueco: se ve arriba y se cuentan los saltos del número que se ve.
          expect(p.exercise.hidden).not.toBe('c');
          expect(p.answer).toBe(p.jumps);
          expect(p.step).toBe(p.exercise.hidden === 'a' ? p.exercise.b : p.exercise.a);
        }
      }
    }
    const climb = buildPuzzle({ ...generateExercise('mult-3-4', createRng(1)), a: 3, b: 4, c: 12, hidden: 'c', answer: 12 }, 1, 'stones');
    if (climb.family !== 'stones') throw new Error('piedras');
    expect(climb.step).toBe(4);
    expect([1, 2, 3].map((n) => stoneValue(climb, n))).toEqual([4, 8, 12]);
  });

  it('solo se pasa a la piedra siguiente con su número, y no más allá de arriba', () => {
    for (const p of stones('mult-8-9').slice(0, 200)) {
      let at = 0;
      while (at < p.jumps) {
        expect(isNextStone(p, at, stoneValue(p, at + 1) + 1)).toBe(false);
        expect(isNextStone(p, at, stoneValue(p, at))).toBe(false);
        expect(isNextStone(p, at, stoneValue(p, at + 1))).toBe(true);
        at += 1;
      }
      expect(isNextStone(p, at, stoneValue(p, at + 1))).toBe(false);
      expect(stoneValue(p, at)).toBe(p.top);
    }
  });

  it('si todavía no toca multiplicar, se sube de 2, de 5 o de 10, siempre hacia arriba', () => {
    for (const skill of ['add-within-10', 'sub-within-20-borrow', 'tens-units'] as const) {
      for (const p of stones(skill)) {
        expect(p.exercise.skill).toBe('mult-2-5-10');
        expect(p.mode).toBe('climb');
        expect([2, 5, 10]).toContain(p.step);
      }
    }
  });

  it('el giro esconde los números de las piedras ya pisadas', () => {
    for (const p of stones('mult-3-4', true).slice(0, 50)) expect(p.hideLabels).toBe(true);
    for (const p of stones('mult-3-4', false).slice(0, 50)) expect(p.hideLabels).toBe(false);
  });

  it('el servidor corrige las piedras como cualquier respuesta (habilidad + semilla)', () => {
    const profile = createProfile();
    for (const p of [...stones('mult-2-5-10').slice(0, 100), ...stones('mult-8-9').slice(0, 100)]) {
      const ex = p.exercise;
      const answer = (given: number) =>
        validateAnswer(profile, {
          skill: ex.skill,
          seed: String(p.seed),
          given,
          exercise: { a: ex.a, b: ex.b, c: ex.c, hidden: ex.hidden },
          helped: true,
          slot: 'current',
          hintsUsed: 0,
        });
      const right = answer(p.mode === 'climb' ? p.top : p.jumps);
      expect(right.ok).toBe(true);
      if (right.ok) expect(right.records[0]?.correct).toBe(true);
    }
  });
});
