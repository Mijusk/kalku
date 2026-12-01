import { pizarraNames } from '@kalku/content';
import { getSkill, type Locale, type SkillId } from '@kalku/exercises';
import { tr, trf } from './i18n';

/**
 * Diplomas de la clase (#126): cuando la clase salva al jefe en el modo pizarra,
 * el docente imprime uno por niño. El nombre del niño va en una línea en blanco
 * para escribirlo a mano: no se pide ni se guarda ninguno.
 */
export const DIPLOMAS = { perSheet: 2, min: 1, max: 30, default: 25, classNameMax: 30 } as const;

export interface DiplomaInfo {
  /** Región del jefe salvado. */
  boss: string;
  skill: SkillId;
  /** Nombre de la clase («2.º B») o vacío. */
  className: string;
  locale: Locale;
  date: Date;
}

export interface DiplomaText {
  title: string;
  nameLabel: string;
  body: string;
  result: string;
  skill: string;
  footer: string;
}

/** Nombre de la clase limpio: sin espacios de más y como mucho 30 caracteres. */
export function cleanClassName(raw: string): string {
  return [...raw.replace(/\s+/g, ' ').trim()].slice(0, DIPLOMAS.classNameMax).join('');
}

export function clampDiplomas(n: number): number {
  if (!Number.isFinite(n)) return DIPLOMAS.default;
  return Math.min(DIPLOMAS.max, Math.max(DIPLOMAS.min, Math.round(n)));
}

/** Fecha larga en el idioma del diploma: «1 de diciembre de 2026». */
export function diplomaDate(date: Date, locale: Locale): string {
  return date.toLocaleDateString(locale === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Los textos de un diploma (todos iguales: solo cambia el nombre, que se escribe a mano). */
export function diplomaText(info: DiplomaInfo): DiplomaText {
  const { locale } = info;
  const names = pizarraNames(info.boss);
  const className = cleanClassName(info.className);
  const date = diplomaDate(info.date, locale);
  return {
    title: tr('diplomaTitle', locale),
    nameLabel: tr('diplomaName', locale),
    body: trf('diplomaBody', locale, { name: names.boss[locale] }),
    result: trf('pizarraWonText', locale, { rescued: names.rescued[locale] }),
    skill: trf('diplomaSkill', locale, { skill: getSkill(info.skill).name[locale] }),
    footer: className ? `${trf('diplomaClassLine', locale, { name: className })} · ${date}` : date,
  };
}

/** Cuántas hojas A4 salen. */
export function diplomaSheets(count: number): number {
  return Math.ceil(clampDiplomas(count) / DIPLOMAS.perSheet);
}
