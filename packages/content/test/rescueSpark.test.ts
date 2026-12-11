import { describe, expect, it } from 'vitest';
import { createProfile, SKILLS, type MasteryProfile, type SkillId } from '@kalku/exercises';
import { createRescueSpark, isSparkExact, RESCUE_SPARK, sparkHint, sparkSolutions, sparkValue } from '../src/index.js';

function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

const LEVELS = [
  { profile: createProfile(), max: 10 },
  { profile: profileAt('add-within-20-carry'), max: 20 },
  { profile: profileAt('add-within-100-carry'), max: 100 },
  { profile: profileAt('mult-6-7'), max: 100 },
];

describe('rescate exacto (#215)', () => {
  it('siempre hay al menos una forma de hacer la chispa justa, con 2 o 3 piedras', () => {
    let two = 0;
    let total = 0;
    for (const { profile, max } of LEVELS) {
      for (const band of ['young', 'older'] as const) {
        for (let seed = 1; seed <= 1000; seed += 1) {
          const spark = createRescueSpark(profile, seed * 104729, band);
          const solutions = sparkSolutions(spark);
          total += 1;
          if (solutions.length >= 2) two += 1;
          expect(solutions.length, `${band} ${seed}`).toBeGreaterThanOrEqual(1);
          expect(spark.stones.length).toBeGreaterThanOrEqual(RESCUE_SPARK.stones[band]);
          for (const s of solutions) {
            expect(s.length).toBeGreaterThanOrEqual(2);
            expect(s.length).toBeLessThanOrEqual(spark.max);
          }
          // La chispa justa es de su nivel.
          expect(spark.target).toBeLessThanOrEqual(max);
          expect(spark.stones.every((n) => n >= 1)).toBe(true);
          if (band === 'young') {
            expect(spark.op).toBe('+');
            expect(spark.max).toBe(2);
          }
        }
      }
    }
    // Valen varias soluciones: casi siempre hay dos o más.
    expect(two / total).toBeGreaterThan(0.75);
  });

  it('solo multiplica de 8 a 12 años y si ya sabe las tablas', () => {
    const ops = new Set<string>();
    for (let seed = 1; seed <= 200; seed += 1) {
      ops.add(createRescueSpark(profileAt('mult-6-7'), seed, 'older').op);
      expect(createRescueSpark(profileAt('add-within-100-carry'), seed, 'older').op).toBe('+');
      expect(createRescueSpark(profileAt('mult-6-7'), seed, 'young').op).toBe('+');
    }
    expect([...ops].sort()).toEqual(['*', '+']);
  });

  it('cualquier grupo bueno vale; ni una piedra sola, ni de más, ni repetida', () => {
    const spark = { target: 10, stones: [4, 6, 3, 7], op: '+' as const, max: 2 as const };
    expect(isSparkExact(spark, [0, 1])).toBe(true);
    expect(isSparkExact(spark, [2, 3])).toBe(true);
    expect(isSparkExact(spark, [1, 0])).toBe(true);
    expect(isSparkExact(spark, [0])).toBe(false);
    expect(isSparkExact(spark, [0, 0])).toBe(false);
    expect(isSparkExact(spark, [0, 2])).toBe(false);
    expect(sparkSolutions(spark)).toEqual([
      [0, 1],
      [2, 3],
    ]);
    const triple = { target: 12, stones: [3, 4, 5, 9, 2], op: '+' as const, max: 3 as const };
    expect(isSparkExact(triple, [0, 1, 2])).toBe(true);
    expect(isSparkExact(triple, [0, 3])).toBe(true);
    expect(isSparkExact({ ...triple, max: 2 }, [0, 1, 2])).toBe(false);
    const mult = { target: 24, stones: [3, 8, 4, 6, 5], op: '*' as const, max: 2 as const };
    expect(sparkValue(mult, [0, 1])).toBe(24);
    expect(sparkSolutions(mult)).toEqual([
      [0, 1],
      [2, 3],
    ]);
  });

  it('la pista dice cuánto falta o cuánto sobra, o que toque más piedras', () => {
    const spark = { target: 10, stones: [4, 6, 3, 9], op: '+' as const, max: 2 as const };
    expect(sparkHint(spark, [])).toEqual({ kind: 'pick', n: 2 });
    expect(sparkHint(spark, [0])).toEqual({ kind: 'pick', n: 1 });
    expect(sparkHint(spark, [0, 2])).toEqual({ kind: 'more', n: 3 });
    expect(sparkHint(spark, [1, 3])).toEqual({ kind: 'less', n: 5 });
    expect(sparkHint(spark, [0, 1])).toEqual({ kind: 'exact', n: 0 });
  });

  it('con la misma semilla, las mismas piedras; una piedra de más con el artilugio', () => {
    const p = profileAt('add-within-20-carry');
    expect(createRescueSpark(p, 9, 'young')).toEqual(createRescueSpark(p, 9, 'young'));
    expect(createRescueSpark(p, 9, 'young', 1).stones.length).toBe(RESCUE_SPARK.stones.young + 1);
  });
});
