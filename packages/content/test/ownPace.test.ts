import { createProfile } from '@kalku/exercises';
import { describe, expect, it } from 'vitest';
import {
  BOSS_EXAM_SKILLS,
  EXAM_HALF,
  EXAM_QUESTIONS,
  castleExamQueue,
  castleExamQueueAtLevel,
  examQueue,
  examQueueAtLevel,
  getCastle,
  gradeExam,
  parseExamHalf,
  skillsAtLevel,
} from '../src/index.js';

describe('«a mi ritmo»: la prueba a su nivel (#262)', () => {
  it('sin nada practicado, la prueba es de la primera habilidad', () => {
    const p = createProfile();
    expect(new Set(examQueueAtLevel('pradera-uno', p, 7))).toEqual(new Set(['add-within-10']));
    expect(examQueueAtLevel('pradera-uno', p, 7)).toHaveLength(EXAM_QUESTIONS);
  });

  it('con algo practicado, solo lo que ya practica (nunca lo que no ha visto)', () => {
    const p = createProfile();
    p['add-within-10'] = { mastery: 60, attempts: 12, correct: 8 };
    p['sub-within-10'] = { mastery: 30, attempts: 5, correct: 2 };
    const q = examQueueAtLevel('pradera-uno', p, 3);
    expect(new Set(q)).toEqual(new Set(['add-within-10', 'sub-within-10']));
    const castle = castleExamQueueAtLevel('castillo-sumas', p, 3);
    expect(new Set(castle)).toEqual(new Set(['add-within-10']));
  });

  it('con todo practicado es la prueba de siempre (mismas habilidades)', () => {
    const p = createProfile();
    for (const s of BOSS_EXAM_SKILLS['pradera-uno'] ?? []) p[s] = { mastery: 50, attempts: 10, correct: 5 };
    expect(new Set(examQueueAtLevel('pradera-uno', p, 9))).toEqual(new Set(examQueue('pradera-uno', 9)));
    const all = createProfile();
    for (const s of getCastle('castillo-sumas')?.skills ?? []) all[s] = { mastery: 50, attempts: 10, correct: 5 };
    expect(castleExamQueueAtLevel('castillo-sumas', all, 9)).toEqual(castleExamQueue('castillo-sumas', 9));
  });

  it('skillsAtLevel nunca da una lista vacía si hay habilidades', () => {
    expect(skillsAtLevel(['sub-within-10', 'add-within-10'], createProfile())).toEqual(['add-within-10']);
    expect(skillsAtLevel([], createProfile())).toEqual([]);
  });
});

describe('«a mi ritmo»: la prueba en dos mitades (#262)', () => {
  const queue = castleExamQueue('castillo-sumas', 1);
  const half = { id: 'prueba-1', castle: 'castillo-sumas', queue, answers: queue.slice(0, EXAM_HALF).map((skill, i) => ({ skill, firstTry: i % 2 === 0 })) };

  it('la mitad son 6 de 12', () => {
    expect(EXAM_HALF * 2).toBe(EXAM_QUESTIONS);
  });

  it('se lee lo guardado y se descarta lo raro', () => {
    expect(parseExamHalf(JSON.parse(JSON.stringify(half)))).toEqual(half);
    expect(parseExamHalf(null)).toBeNull();
    expect(parseExamHalf({ ...half, id: '' })).toBeNull();
    expect(parseExamHalf({ ...half, answers: half.answers.slice(0, 3) })).toBeNull();
    expect(parseExamHalf({ ...half, queue: ['no-existe', ...queue.slice(1)] })).toBeNull();
    expect(parseExamHalf({ ...half, answers: [{ skill: 'add-within-10', firstTry: 'sí' }, ...half.answers.slice(1)] })).toBeNull();
  });

  it('la nota sale de las doce respuestas juntas, como siempre', () => {
    const second = queue.slice(EXAM_HALF).map((skill) => ({ skill, firstTry: true }));
    const result = gradeExam([...half.answers, ...second]);
    expect(result?.total).toBe(EXAM_QUESTIONS);
    expect(result?.firstTry).toBe(3 + EXAM_HALF);
  });
});
