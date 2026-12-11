import { SKILL_IDS, type Localized, type SkillId } from '@kalku/exercises';
import { levelFor, type ExamLevel } from './bossExam.js';
import { CASTLES } from './castles.js';
import { CURRICULUM_BLOCKS, blockOfSkill, criterion, type CurriculumBlock, type CurriculumId, type Cycle } from './curriculum.js';

/**
 * Informe por criterio para el docente (#137). Lógica pura: el servidor da, por alumno y prueba
 * de jefe, cuántas preguntas hubo de cada habilidad y cuántas acertó a la primera; aquí se junta
 * por bloque del currículo. Reglas:
 * - De cada región cuenta la última prueba (lo que sabe ahora), no la media de todas.
 * - Un bloque sin pruebas es «aún no practicado», nunca «todavía no»: no suspende lo que no ha visto.
 * - Orden alfabético por apodo, sin rankings. Sin tiempos.
 * - Es evidencia orientativa: la nota la pone el docente.
 */

/** Una fila de `class_exams`. Sin prueba: `examId`, `region` y `skill` nulos. */
export interface ExamRow {
  studentId: string;
  nickname: string;
  examId: string | null;
  region: string | null;
  /** ISO de la primera respuesta de la prueba. */
  takenAt: string | null;
  skill: SkillId | null;
  questions: number;
  firstTry: number;
}

export type BlockResult =
  | { kind: 'done'; questions: number; firstTry: number; percent: number; level: ExamLevel; /** AAAA-MM-DD */ date: string }
  | { kind: 'notPractised' };

/** La última prueba del castillo de un alumno: su sello con nota (#201). */
export interface SealResult {
  questions: number;
  firstTry: number;
  percent: number;
  level: ExamLevel;
  /** AAAA-MM-DD */
  date: string;
}

export interface StudentExamReport {
  studentId: string;
  nickname: string;
  blocks: Map<string, BlockResult>;
  /** Sellos de los castillos con prueba hecha (id del castillo → nota). */
  seals: Map<string, SealResult>;
}

/** Nombres de la escala para el adulto: la de los informes de Cataluña. */
export const EXAM_LEVEL_NAMES: Readonly<Record<ExamLevel | 'notPractised', Localized>> = {
  excellent: { es: 'Excelente', ca: 'Assoliment excel·lent' },
  notable: { es: 'Notable', ca: 'Assoliment notable' },
  satisfactory: { es: 'Satisfactorio', ca: 'Assoliment satisfactori' },
  notYet: { es: 'Todavía no', ca: 'Encara no' },
  notPractised: { es: 'Aún no practicado', ca: 'Encara no practicat' },
};

/**
 * Las palabras oficiales de la evaluación en Cataluña (#267), para el informe del
 * docente: el código que se teclea en Esfer@ y su nombre. El código es el mismo en
 * los dos idiomas, porque Esfer@ solo tiene esos cuatro. La familia no las ve
 * (debate de la escuela, duda 2): en casa sigue `EXAM_LEVEL_NAMES`.
 */
export type OfficialCode = 'AE' | 'AN' | 'AS' | 'NA';

export const OFFICIAL_GRADES: Readonly<Record<ExamLevel, { code: OfficialCode; name: Localized }>> = {
  excellent: { code: 'AE', name: { es: 'Logro excelente', ca: 'Assoliment excel·lent' } },
  notable: { code: 'AN', name: { es: 'Logro notable', ca: 'Assoliment notable' } },
  satisfactory: { code: 'AS', name: { es: 'Logro satisfactorio', ca: 'Assoliment satisfactori' } },
  notYet: { code: 'NA', name: { es: 'No logro', ca: 'No assoliment' } },
};

/** El orden de Esfer@: AE, AN, AS, NA. */
export const ESFERA_ORDER: readonly ExamLevel[] = ['excellent', 'notable', 'satisfactory', 'notYet'];

/** Lo que sale en vez de un código cuando no hay prueba: nunca NA, que sería un suspenso por no jugar. */
export const NO_CODE = '—';

/** «AN · Assoliment notable». */
export function officialGrade(level: ExamLevel, locale: 'es' | 'ca'): string {
  const g = OFFICIAL_GRADES[level];
  return `${g.code} · ${g.name[locale]}`;
}

/** Casilla del docente: «AN · Assoliment notable · 75 % (9/12)», o «— · Encara no practicat». */
export function officialResultLabel(result: BlockResult | undefined, locale: 'es' | 'ca'): string {
  if (!result || result.kind === 'notPractised') return `${NO_CODE} · ${EXAM_LEVEL_NAMES.notPractised[locale]}`;
  return `${officialGrade(result.level, locale)} · ${result.percent} % (${result.firstTry}/${result.questions})`;
}

/** Solo el código, para la tabla de Esfer@. */
export function officialCode(result: BlockResult | undefined): OfficialCode | typeof NO_CODE {
  return !result || result.kind === 'notPractised' ? NO_CODE : OFFICIAL_GRADES[result.level].code;
}

/** Los sellos de un bloque con la palabra oficial, para el docente: «Sello de la Suma: AN». */
export function officialSealLabels(student: StudentExamReport, blockId: string, locale: 'es' | 'ca'): string[] {
  return CASTLES.filter((c) => c.seal.block === blockId).flatMap((c) => {
    const seal = student.seals.get(c.id);
    return seal ? [`${c.seal.name[locale]}: ${officialGrade(seal.level, locale)}`] : [];
  });
}

/**
 * La tabla «Para Esfer@», en texto con tabuladores (se pega en una hoja de
 * cálculo): apodo y el código de cada bloque, en el orden de los criterios.
 * `ownPace`: alumnos con pruebas a su nivel, marcados con un asterisco.
 */
export function esferaTable(report: readonly StudentExamReport[], locale: 'es' | 'ca', ownPace: ReadonlySet<string> = new Set()): string[][] {
  const head = [locale === 'ca' ? 'Àlies' : 'Apodo', ...CURRICULUM_BLOCKS.map((b) => b.name[locale])];
  const rows = report.map((s) => [ownPace.has(s.studentId) ? `${s.nickname} *` : s.nickname, ...CURRICULUM_BLOCKS.map((b) => officialCode(s.blocks.get(b.id)))]);
  return [head, ...rows];
}

/** La tabla como texto con tabuladores y saltos de línea. */
export function tableToTsv(rows: readonly (readonly string[])[]): string {
  return rows.map((r) => r.map((c) => c.replace(/[\t\n]/g, ' ')).join('\t')).join('\n');
}

export function asSkillId(v: unknown): SkillId | null {
  return typeof v === 'string' && (SKILL_IDS as readonly string[]).includes(v) ? (v as SkillId) : null;
}

/** Los bloques que salen en el informe, con sus criterios en el título («Problemas · 1.1, 2.1, 2.3»). */
export function reportBlocks(): readonly CurriculumBlock[] {
  return CURRICULUM_BLOCKS;
}

/** Marca del ciclo delante del código cuando no es el inicial («CM 4.3» en Cataluña, «C2 3.1» en el estatal). */
const CYCLE_TAG: Record<CurriculumId, Record<Cycle, string>> = {
  cat: { inicial: '', mitja: 'CM ', superior: 'CS ' },
  es: { inicial: '', mitja: 'C2 ', superior: 'C3 ' },
};

/** Los códigos oficiales de los criterios de un bloque en un currículo («1.1, 2.1, 2.3»). */
export function blockCriteriaCodes(block: CurriculumBlock, curriculum: CurriculumId = 'cat'): string {
  return block.criteria
    .map((id) => criterion(id))
    .filter((c) => c?.curriculum === curriculum)
    .map((c) => (c ? `${CYCLE_TAG[c.curriculum][c.cycle]}${c.code}` : ''))
    .join(', ');
}

export function buildExamReport(rows: readonly ExamRow[]): StudentExamReport[] {
  const students = new Map<string, { nickname: string; rows: ExamRow[] }>();
  for (const r of rows) {
    const s = students.get(r.studentId) ?? { nickname: r.nickname, rows: [] };
    if (r.examId && r.region && r.skill && r.takenAt) s.rows.push(r);
    students.set(r.studentId, s);
  }
  const out: StudentExamReport[] = [];
  for (const [studentId, s] of students) {
    // La última prueba de cada región.
    const latest = new Map<string, { examId: string; takenAt: string }>();
    for (const r of s.rows) {
      const prev = latest.get(r.region as string);
      if (!prev || (r.takenAt as string) > prev.takenAt) latest.set(r.region as string, { examId: r.examId as string, takenAt: r.takenAt as string });
    }
    const kept = s.rows.filter((r) => latest.get(r.region as string)?.examId === r.examId);
    const blocks = new Map<string, BlockResult>();
    for (const block of CURRICULUM_BLOCKS) {
      const mine = kept.filter((r) => blockOfSkill(r.skill as SkillId).id === block.id);
      const questions = mine.reduce((n, r) => n + r.questions, 0);
      if (questions === 0) {
        blocks.set(block.id, { kind: 'notPractised' });
        continue;
      }
      const firstTry = mine.reduce((n, r) => n + r.firstTry, 0);
      const percent = Math.round((firstTry / questions) * 100);
      const date = mine.map((r) => r.takenAt as string).sort().at(-1)?.slice(0, 10) ?? '';
      blocks.set(block.id, { kind: 'done', questions, firstTry, percent, level: levelFor(percent), date });
    }
    // La prueba de cada castillo es la nota de su sello (su «región» es el id del castillo).
    const seals = new Map<string, SealResult>();
    for (const castle of CASTLES) {
      const mine = kept.filter((r) => r.region === castle.id);
      const questions = mine.reduce((n, r) => n + r.questions, 0);
      if (questions === 0) continue;
      const firstTry = mine.reduce((n, r) => n + r.firstTry, 0);
      const percent = Math.round((firstTry / questions) * 100);
      const date = mine.map((r) => r.takenAt as string).sort().at(-1)?.slice(0, 10) ?? '';
      seals.set(castle.id, { questions, firstTry, percent, level: levelFor(percent), date });
    }
    out.push({ studentId, nickname: s.nickname, blocks, seals });
  }
  return out.sort((a, b) => a.nickname.localeCompare(b.nickname, 'es'));
}

/** Texto de una casilla: nivel y, si hay prueba, el porcentaje y cuántas a la primera. */
export function blockResultLabel(result: BlockResult | undefined, locale: 'es' | 'ca'): string {
  if (!result || result.kind === 'notPractised') return EXAM_LEVEL_NAMES.notPractised[locale];
  return `${EXAM_LEVEL_NAMES[result.level][locale]} · ${result.percent} % (${result.firstTry}/${result.questions})`;
}

/**
 * Los sellos de un bloque del currículo para la casilla del docente:
 * «Sello de la Suma: Notable». Solo los castillos con prueba hecha.
 */
export function blockSealLabels(student: StudentExamReport, blockId: string, locale: 'es' | 'ca'): string[] {
  return CASTLES.filter((c) => c.seal.block === blockId).flatMap((c) => {
    const seal = student.seals.get(c.id);
    return seal ? [`${c.seal.name[locale]}: ${EXAM_LEVEL_NAMES[seal.level][locale]}`] : [];
  });
}
