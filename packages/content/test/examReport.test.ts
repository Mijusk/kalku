import { describe, expect, it } from 'vitest';
import { blockCriteriaCodes, blockResultLabel, blockSealLabels, buildExamReport, CURRICULUM_BLOCKS, type ExamRow } from '../src/index.js';

const row = (p: Partial<ExamRow>): ExamRow => ({
  studentId: 's1',
  nickname: 'Aina',
  examId: 'e1',
  region: 'bosque-decenas',
  takenAt: '2026-12-01T10:00:00Z',
  skill: 'tens-units',
  questions: 0,
  firstTry: 0,
  ...p,
});

describe('informe por criterio del docente', () => {
  it('ejemplo de Aina: decenas todavía no, sumas hasta 100 excelente, problemas notable; lo demás sin practicar', () => {
    const report = buildExamReport([
      row({ skill: 'tens-units', questions: 3, firstTry: 1 }),
      row({ skill: 'add-within-100-carry', questions: 3, firstTry: 3 }),
      row({ skill: 'sub-within-100-borrow', questions: 2, firstTry: 2 }),
      row({ skill: 'word-problems-within-100', questions: 4, firstTry: 3 }),
    ]);
    const aina = report[0];
    expect(aina?.blocks.get('base-ten')).toMatchObject({ kind: 'done', level: 'notYet', percent: 33 });
    expect(aina?.blocks.get('add-sub-100')).toMatchObject({ kind: 'done', level: 'excellent', percent: 100, date: '2026-12-01' });
    expect(aina?.blocks.get('problems')).toMatchObject({ kind: 'done', level: 'notable', percent: 75 });
    expect(aina?.blocks.get('calc-20')).toEqual({ kind: 'notPractised' });
    expect(blockResultLabel(aina?.blocks.get('problems'), 'ca')).toBe('Assoliment notable · 75 % (3/4)');
    expect(blockResultLabel(aina?.blocks.get('calc-20'), 'es')).toBe('Aún no practicado');
  });

  it('de cada región cuenta la última prueba', () => {
    const report = buildExamReport([
      row({ examId: 'old', takenAt: '2026-11-01T10:00:00Z', questions: 4, firstTry: 0 }),
      row({ examId: 'new', takenAt: '2026-12-01T10:00:00Z', questions: 4, firstTry: 4 }),
    ]);
    expect(report[0]?.blocks.get('base-ten')).toMatchObject({ level: 'excellent', questions: 4 });
  });

  it('salen todos los alumnos, también sin pruebas, en orden alfabético', () => {
    const report = buildExamReport([
      row({ studentId: 's2', nickname: 'Zoe', examId: null, region: null, takenAt: null, skill: null }),
      row({ questions: 2, firstTry: 2 }),
    ]);
    expect(report.map((s) => s.nickname)).toEqual(['Aina', 'Zoe']);
    expect([...(report[1]?.blocks.values() ?? [])].every((b) => b.kind === 'notPractised')).toBe(true);
  });

  it('la prueba de un castillo es la nota de su sello, junto a su bloque (#201)', () => {
    const report = buildExamReport([
      row({ examId: 'c1', region: 'castillo-sumas', skill: 'add-within-10', questions: 4, firstTry: 3 }),
      row({ examId: 'c1', region: 'castillo-sumas', skill: 'add-within-20-carry', questions: 4, firstTry: 3 }),
      row({ examId: 'b1', region: 'bosque-decenas', skill: 'tens-units', questions: 4, firstTry: 4 }),
    ]);
    const aina = report[0];
    expect(aina?.seals.get('castillo-sumas')).toMatchObject({ level: 'notable', percent: 75, questions: 8 });
    expect(aina?.seals.has('torre-restas')).toBe(false);
    // La prueba del jefe de una región no es un sello.
    expect(aina?.seals.has('bosque-decenas')).toBe(false);
    expect(aina && blockSealLabels(aina, 'calc-20', 'es')).toEqual(['Sello de la Suma: Notable']);
    expect(aina && blockSealLabels(aina, 'calc-20', 'ca')).toEqual(['Segell de la Suma: Assoliment notable']);
    expect(aina && blockSealLabels(aina, 'add-sub-100', 'es')).toEqual([]);
    // Y cuenta en su bloque como cualquier prueba.
    expect(aina?.blocks.get('calc-20')).toMatchObject({ kind: 'done', level: 'notable' });
  });

  it('cada bloque dice sus criterios oficiales', () => {
    const problems = CURRICULUM_BLOCKS.find((b) => b.id === 'problems');
    expect(problems && blockCriteriaCodes(problems)).toBe('1.1, 2.1, 2.3');
    expect(problems && blockCriteriaCodes(problems, 'es')).toBe('1.1, 2.1, 2.2');
  });
});
