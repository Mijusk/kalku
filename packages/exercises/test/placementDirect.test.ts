import { describe, expect, it } from 'vitest';
import {
  createProfile,
  createRng,
  directExercise,
  formatExercise,
  generateExercise,
  isDirectSkill,
  nextPlacementSkill,
  parsePlacementDirect,
  PLACEMENT_SKILLS,
  placementLengthFor,
  placementResult,
  placementStartFor,
  recordPlacement,
  startPlacement,
  validatePlacement,
  type PlacementAnswer,
  type PlacementState,
} from '../src/index.js';

const GRADES = [0, 1, 2, 3, 4, 5, 6] as const;
const DIRECT = 3;
const start = (grade: number | null): PlacementState => startPlacement(placementStartFor(grade), placementLengthFor(grade), DIRECT);
/** Las ocho maneras de acertar o fallar tres cuentas. */
const PATTERNS = Array.from({ length: 8 }, (_, n) => [0, 1, 2].map((i) => ((n >> i) & 1) === 1));

describe('las tres primeras cuentas de Tecla, directas (Luis, 23 dic 2026)', () => {
  it('en todos los cursos y acierte lo que acierte: sin hueco en medio y sin enunciado', () => {
    for (const grade of [...GRADES, null]) {
      for (const pattern of PATTERNS) {
        for (let seed = 1; seed <= 60; seed++) {
          const rng = createRng(seed);
          let state = start(grade);
          for (const ok of pattern) {
            const skill = nextPlacementSkill(state);
            if (!skill) break;
            const { exercise } = directExercise(skill, () => rng.int(0, 0xffffffff));
            expect(exercise.story).toBeUndefined();
            expect(exercise.hidden).toBe('c');
            expect(formatExercise(exercise, '▢')).toMatch(/^\d+ [+−×÷] \d+ = ▢$/);
            state = recordPlacement(state, ok);
          }
        }
      }
    }
  });

  it('la semilla basta para repetir la misma cuenta (así la comprueba el servidor)', () => {
    const rng = createRng(5);
    for (const skill of PLACEMENT_SKILLS.filter((s) => isDirectSkill(s.id))) {
      const { exercise, seed } = directExercise(skill.id, () => rng.int(0, 0xffffffff));
      const again = generateExercise(skill.id, createRng(seed));
      expect([again.a, again.b, again.c, again.hidden]).toEqual([exercise.a, exercise.b, exercise.c, exercise.hidden]);
    }
  });

  it('adecuadas al curso: 1.º suma hasta 10 y desde 5.º son tablas', () => {
    const first = GRADES.map((g) => nextPlacementSkill(start(g)));
    expect(first).toEqual(['add-within-10', 'add-within-10', 'add-within-20-no-carry', 'sub-within-20-borrow', 'add-within-100-carry', 'mult-3-4', 'mult-8-9']);
  });

  it('después, los problemas escritos vuelven a salir en la escalera', () => {
    let state = start(6);
    const later: string[] = [];
    for (let i = 0; nextPlacementSkill(state); i++) {
      if (i >= DIRECT) later.push(nextPlacementSkill(state) ?? '');
      state = recordPlacement(state, true);
    }
    expect(later).toContain('word-problems-div');
  });

  it('una prueba de antes (sin `direct`) sigue igual: no se salta nada', () => {
    let state = startPlacement(6, 8);
    expect(state.direct).toBeUndefined();
    expect(nextPlacementSkill(state)).toBe('word-problems-within-10');
    state = recordPlacement(startPlacement(5, 8), true);
    expect(nextPlacementSkill(state)).toBe('word-problems-within-10');
  });
});

describe('el servidor repite la prueba con las primeras directas', () => {
  const answers = (grade: number, ok: (i: number) => boolean): PlacementAnswer[] => {
    let state = start(grade);
    const rng = createRng(100 + grade);
    const out: PlacementAnswer[] = [];
    for (;;) {
      const skill = nextPlacementSkill(state);
      if (!skill) return out;
      const { exercise: ex, seed } = directExercise(skill, () => rng.int(0, 0xffffffff));
      const good = ok(out.length);
      out.push({ skill, seed: String(seed), given: good ? ex.answer : ex.answer + 1, exercise: { a: ex.a, b: ex.b, c: ex.c, hidden: ex.hidden }, helped: false, hintsUsed: 0 });
      state = recordPlacement(state, good);
    }
  };

  it('acepta todas, en todos los cursos', () => {
    for (const grade of GRADES) {
      for (const pattern of PATTERNS) {
        const list = answers(grade, (i) => pattern[i % 3] ?? false);
        expect(validatePlacement(createProfile(), list, placementStartFor(grade), placementLengthFor(grade), DIRECT).ok).toBe(true);
      }
    }
  });

  it('sin decir cuántas eran directas, el orden no cuadra si se saltó algo', () => {
    const list = answers(3, () => true);
    expect(validatePlacement(createProfile(), list, placementStartFor(3), placementLengthFor(3)).ok).toBe(false);
  });

  it('`direct`: sin él, 0; un número raro se rechaza', () => {
    expect(parsePlacementDirect({})).toEqual({ ok: true, value: 0 });
    expect(parsePlacementDirect({ direct: 3 })).toEqual({ ok: true, value: 3 });
    for (const direct of [-1, 1.5, 99, '3', null]) expect(parsePlacementDirect({ direct }).ok).toBe(false);
  });
});

/**
 * Niños simulados (no son niños de verdad): cada uno sabe hasta un nivel y
 * acierta casi todo por debajo y casi nada por encima. Los huecos y los
 * problemas le cuestan un poco más.
 */
describe('el nivel que sale, con niños simulados', () => {
  /** El error medio (en habilidades, de 25) con las cuentas de siempre o con las primeras directas. */
  function meanError(grade: number, direct: number, from: number, length: number): number {
    const rng = createRng(41);
    const own = placementStartFor(grade) + 3;
    const kids = 4000;
    let error = 0;
    for (let k = 0; k < kids; k++) {
      const knows = Math.min(24, Math.max(-1, own - 6 + rng.next() * 10));
      let state = startPlacement(from, length, direct);
      for (let skill = nextPlacementSkill(state); skill; skill = nextPlacementSkill(state)) {
        const plain = isDirectSkill(skill) && (state.asked < direct || rng.chance(0.7));
        state = recordPlacement(state, rng.chance(0.04 + 0.92 / (1 + Math.exp(-(knows - state.level + (plain ? 0.5 : -0.2))))));
      }
      const result = placementResult(state);
      const level = PLACEMENT_SKILLS.findIndex((s) => result[s.id].mastery < 80);
      error += Math.abs((level < 0 ? 24 : level) - Math.max(0, knows + 1));
    }
    return error / kids;
  }

  it('no sale peor que con las cuentas de antes, en ningún curso', () => {
    const before = { 1: [0, 6], 2: [2, 6], 3: [6, 8], 4: [14, 8], 5: [17, 8], 6: [19, 8] } as const;
    for (const grade of [1, 2, 3, 4, 5, 6] as const) {
      const [from, length] = before[grade];
      const old = meanError(grade, 0, from, length);
      const now = meanError(grade, DIRECT, placementStartFor(grade), placementLengthFor(grade));
      expect(now, `${grade}.º: antes ${old.toFixed(2)}, ahora ${now.toFixed(2)}`).toBeLessThanOrEqual(old + 0.1);
    }
  });
});
