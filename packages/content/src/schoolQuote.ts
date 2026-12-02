/**
 * Presupuesto para centros (#158). Los centros públicos compran con un contrato
 * menor: presupuesto firmado, factura y transferencia, por curso escolar. Aquí
 * solo hay cuentas puras; los textos están en el juego y nada se guarda.
 */

/** Licencia de centro: 2 € por alumno y curso, mínimo 99 € (sin IVA). En céntimos para no redondear mal. */
export const SCHOOL_PRICE = {
  perStudentCents: 200,
  minimumCents: 9900,
  /** IVA general. [PENDIENTE: el gestor de Luis lo confirma según su alta.] */
  vatPercent: 21,
  /** Días que vale el presupuesto. */
  validDays: 60,
} as const;

/** Alumnos que admite el formulario: un centro grande de Primaria no pasa de 1.500. */
export const QUOTE_STUDENTS_MAX = 3000;

/**
 * Quién vende. Lo rellena Luis cuando se dé de alta (autónomo o sociedad).
 * Mientras falte algo, el presupuesto no se ofrece a los centros.
 */
export interface Supplier {
  name: string | null;
  nif: string | null;
  address: string | null;
  email: string | null;
}

export const SUPPLIER: Supplier = {
  name: null,
  nif: null,
  address: null,
  email: null,
};

export function supplierReady(s: Supplier = SUPPLIER): boolean {
  return [s.name, s.nif, s.address, s.email].every((v) => typeof v === 'string' && v.trim().length > 0);
}

/** Curso escolar que empieza en septiembre de `startYear` y acaba en agosto del siguiente. */
export interface SchoolYear {
  startYear: number;
}

export function schoolYearLabel(y: SchoolYear): string {
  return `${y.startYear}-${String((y.startYear + 1) % 100).padStart(2, '0')}`;
}

/**
 * Cursos que se pueden presupuestar en una fecha: el que está en marcha (hasta mayo)
 * y el siguiente. Desde junio, solo el siguiente: el curso ya se acaba.
 */
export function quotableYears(now: Date): SchoolYear[] {
  const month = now.getUTCMonth(); // 0 = enero
  const year = now.getUTCFullYear();
  const current = month >= 8 ? year : year - 1;
  return month >= 5 && month < 8 ? [{ startYear: year }] : [{ startYear: current }, { startYear: current + 1 }];
}

export interface Quote {
  students: number;
  year: SchoolYear;
  /** Céntimos sin IVA. */
  base: number;
  vat: number;
  total: number;
  /** `true` si se aplica el mínimo de 99 €. */
  minimumApplied: boolean;
  /** Número del presupuesto: fecha y 4 letras que salen del nombre del centro y los alumnos. */
  number: string;
  issuedAt: string;
  validUntil: string;
}

export function validStudents(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= QUOTE_STUDENTS_MAX;
}

export function quoteFor(school: string, students: number, year: SchoolYear, now: Date): Quote {
  if (!validStudents(students)) throw new RangeError('students');
  const raw = students * SCHOOL_PRICE.perStudentCents;
  const base = Math.max(raw, SCHOOL_PRICE.minimumCents);
  const vat = Math.round((base * SCHOOL_PRICE.vatPercent) / 100);
  const day = now.toISOString().slice(0, 10);
  const valid = new Date(now.getTime() + SCHOOL_PRICE.validDays * 86_400_000).toISOString().slice(0, 10);
  return {
    students,
    year,
    base,
    vat,
    total: base + vat,
    minimumApplied: raw < SCHOOL_PRICE.minimumCents,
    number: `K-${day.replaceAll('-', '')}-${tag(`${school.trim().toLowerCase()}|${students}|${year.startYear}`)}`,
    issuedAt: day,
    validUntil: valid,
  };
}

/** 4 letras estables (FNV-1a) sin I, O ni 0/1 para que se lean bien al teléfono. */
function tag(s: string): string {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += abc[h % abc.length];
    h = Math.floor(h / abc.length);
  }
  return out;
}

/** «1.234,50 €» en castellano y catalán (los dos usan punto de miles y coma decimal). */
export function euros(cents: number): string {
  const whole = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${whole},${String(cents % 100).padStart(2, '0')} €`;
}
