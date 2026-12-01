import { SKILL_IDS } from '@kalku/exercises';
import { describe, expect, it } from 'vitest';
import {
  BOSS_EXAM_SKILLS,
  CRITERIA,
  CURRICULUM_BLOCKS,
  REGION_STORIES,
  SABERS,
  bestExam,
  blockCriteriaCodes,
  blockOfSkill,
  examHighlights,
  examQueue,
  gradeExam,
  levelFor,
  parseExamBests,
  starsFor,
  uncoveredSabers,
  validateCurriculum,
  type ExamAnswer,
} from '../src/index.js';

describe('currículo oficial (Decret 175/2022)', () => {
  it('los datos son coherentes', () => {
    expect(validateCurriculum()).toEqual([]);
  });

  it('toda habilidad del juego tiene su bloque, con saberes y criterios que existen', () => {
    for (const skill of SKILL_IDS) {
      const block = blockOfSkill(skill);
      expect(block.sabers.length).toBeGreaterThan(0);
    }
  });

  it('todo texto está en castellano y catalán', () => {
    for (const item of [...CRITERIA, ...SABERS]) {
      expect(item.text.es.length).toBeGreaterThan(5);
      expect(item.text.ca.length).toBeGreaterThan(5);
    }
    for (const b of CURRICULUM_BLOCKS) {
      expect(b.name.es && b.name.ca).toBeTruthy();
    }
  });

  it('el ciclo inicial tiene los 20 criterios oficiales, numerados por competencia', () => {
    const inicial = CRITERIA.filter((c) => c.cycle === 'inicial' && c.curriculum === 'cat');
    expect(inicial).toHaveLength(20);
    for (const c of inicial) expect(c.code.startsWith(`${c.competence}.`)).toBe(true);
  });

  it('dice con honestidad lo que aún no se trabaja (comparar, contar hasta 199, euros)', () => {
    const missing = uncoveredSabers().map((s) => s.id);
    expect(missing).toContain('cat.ci.num.comparacio');
    expect(missing).toContain('cat.ci.num.monetari');
    expect(missing).toContain('cat.ci.num.comptatge');
  });
});

describe('currículo estatal (RD 157/2022)', () => {
  it('el primer ciclo tiene los 17 criterios oficiales, numerados por competencia', () => {
    const c1 = CRITERIA.filter((c) => c.curriculum === 'es' && c.cycle === 'inicial');
    expect(c1.map((c) => c.code)).toEqual(['1.1', '1.2', '2.1', '2.2', '2.3', '3.1', '3.2', '4.1', '4.2', '5.1', '5.2', '6.1', '6.2', '7.1', '7.2', '8.1', '8.2']);
    for (const c of c1) expect(c.code.startsWith(`${c.competence}.`)).toBe(true);
  });

  it('cada bloque del ciclo inicial cita los dos currículos', () => {
    for (const b of CURRICULUM_BLOCKS.filter((x) => x.id !== 'mult')) {
      expect(b.criteria.some((id) => id.startsWith('cat.'))).toBe(true);
      expect(b.criteria.some((id) => id.startsWith('es.'))).toBe(true);
    }
  });

  it('dice lo que aún no se trabaja según el estatal (contar hasta 999, comparar, euros)', () => {
    expect(uncoveredSabers('inicial', 'es').map((s) => s.id)).toEqual(['es.c1.num.conteo', 'es.c1.num.comparacion', 'es.c1.num.monetario']);
    expect(uncoveredSabers().every((s) => s.curriculum === 'cat')).toBe(true);
  });
});

describe('ciclos medio y superior', () => {
  it('tienen sus criterios oficiales: Cataluña 20 y 21, estatal 17 y 17', () => {
    const count = (curriculum: string, cycle: string) => CRITERIA.filter((c) => c.curriculum === curriculum && c.cycle === cycle).length;
    expect([count('cat', 'mitja'), count('cat', 'superior'), count('es', 'mitja'), count('es', 'superior')]).toEqual([20, 21, 17, 17]);
    for (const c of CRITERIA) expect(c.code.startsWith(`${c.competence}.`)).toBe(true);
  });

  it('las tablas citan criterios y saberes del ciclo medio de los dos currículos', () => {
    const mult = CURRICULUM_BLOCKS.find((b) => b.id === 'mult');
    expect(mult && blockCriteriaCodes(mult)).toBe('CM 4.3, CM 5.1');
    expect(mult && blockCriteriaCodes(mult, 'es')).toBe('C2 3.1, C2 5.1');
    expect(mult?.sabers).toContain('cat.cm.num.taules');
    expect(mult?.sabers).toContain('es.c2.num.tablas');
  });
});

describe('el jefe como prueba de bloque', () => {
  it('cada región de la historia tiene su prueba', () => {
    for (const r of REGION_STORIES) expect(BOSS_EXAM_SKILLS[r.id]?.length ?? 0).toBeGreaterThan(0);
  });

  it('la prueba tiene 12 preguntas con todas las habilidades de la región, igual con la misma semilla', () => {
    const q = examQueue('pradera-uno', 42);
    expect(q).toHaveLength(12);
    expect(new Set(q)).toEqual(new Set(BOSS_EXAM_SKILLS['pradera-uno']));
    expect(examQueue('pradera-uno', 42)).toEqual(q);
    expect(examQueue('no-existe', 1)).toEqual([]);
  });

  it('cortes de nota y estrellas', () => {
    expect([levelFor(100), levelFor(90), levelFor(89), levelFor(75), levelFor(74), levelFor(50), levelFor(49)]).toEqual([
      'excellent',
      'excellent',
      'notable',
      'notable',
      'satisfactory',
      'satisfactory',
      'notYet',
    ]);
    expect([starsFor(75), starsFor(74), starsFor(50), starsFor(0)]).toEqual([3, 2, 2, 1]);
  });

  it('ejemplo de Aina: 9 de 12 a la primera es un notable con 3 estrellas, y dice qué reforzar', () => {
    const a = (skill: ExamAnswer['skill'], firstTry: boolean): ExamAnswer => ({ skill, firstTry });
    const answers = [
      a('add-within-100-carry', true),
      a('sub-within-100-borrow', true),
      a('add-within-100-no-carry', true),
      a('sub-within-100-no-borrow', true),
      a('add-within-100-carry', true),
      a('word-problems-within-100', true),
      a('word-problems-within-100', true),
      a('word-problems-within-100', true),
      a('word-problems-within-100', false),
      a('tens-units', true),
      a('tens-units', false),
      a('tens-units', false),
    ];
    const r = gradeExam(answers);
    expect(r?.percent).toBe(75);
    expect(r?.level).toBe('notable');
    expect(r?.stars).toBe(3);
    const by = Object.fromEntries((r?.byBlock ?? []).map((p) => [p.block, p.level]));
    expect(by).toEqual({ 'base-ten': 'notYet', 'add-sub-100': 'excellent', problems: 'notable' });
    expect(r && examHighlights(r)).toEqual({ best: 'add-sub-100', toPractise: 'base-ten' });
  });

  it('el Gran Alud examina las tablas y su nota sale por bloques (tablas y problemas)', () => {
    expect(new Set(examQueue('montes-tablas', 7))).toEqual(new Set(BOSS_EXAM_SKILLS['montes-tablas']));
    expect(blockOfSkill('mult-6-7').id).toBe('mult');
    expect(blockOfSkill('word-problems-mult').id).toBe('problems');
    const answers: ExamAnswer[] = examQueue('montes-tablas', 7).map((skill, i) => ({ skill, firstTry: i % 2 === 0 }));
    const blocks = (gradeExam(answers)?.byBlock ?? []).map((p) => p.block);
    expect(blocks).toEqual(['problems', 'mult']);
  });

  it('con muy pocas respuestas no hay nota (el jefe se escapó pronto)', () => {
    expect(gradeExam([{ skill: 'add-within-10', firstTry: false }])).toBeUndefined();
  });

  it('nunca da 0 estrellas', () => {
    const none = Array.from({ length: 12 }, () => ({ skill: 'add-within-10' as const, firstTry: false }));
    expect(gradeExam(none)?.stars).toBe(1);
  });

  it('repetir nunca baja la marca', () => {
    const good = { stars: 3 as const, percent: 80, date: '2026-12-01' };
    const worse = { stars: 1 as const, percent: 20, date: '2026-12-02' };
    expect(bestExam(good, worse)).toEqual(good);
    expect(bestExam(worse, good)).toEqual(good);
    expect(bestExam(undefined, worse)).toEqual(worse);
  });

  it('lee lo guardado sin fiarse', () => {
    expect(parseExamBests({ 'pradera-uno': { stars: 2, percent: 60, date: '2026-12-01' }, x: { stars: 9 }, y: 3 })).toEqual({
      'pradera-uno': { stars: 2, percent: 60, date: '2026-12-01' },
    });
    expect(parseExamBests(null)).toEqual({});
  });
});
