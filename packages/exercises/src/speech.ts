import { remainderWords } from './generators.js';
import type { Exercise, Locale } from './types.js';

/**
 * Texto para leer un ejercicio en voz alta. Función pura: el navegador
 * (speechSynthesis) solo se encarga de pronunciarlo. Los signos y los números
 * salen en palabras para que el motor de voz no los lea mal.
 */

const NUMBER_WORDS: Record<Locale, readonly string[]> = {
  es: [
    'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
    'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
  ],
  ca: [
    'zero', 'un', 'dos', 'tres', 'quatre', 'cinc', 'sis', 'set', 'vuit', 'nou', 'deu',
    'onze', 'dotze', 'tretze', 'catorze', 'quinze', 'setze', 'disset', 'divuit', 'dinou', 'vint',
  ],
};

const WORDS = {
  es: { plus: 'más', minus: 'menos', times: 'por', divided: 'entre', equals: 'son', howMuch: '¿cuánto?', howMany: '¿cuántos?', missingFor: '¿cuánto falta para' },
  ca: { plus: 'més', minus: 'menys', times: 'per', divided: 'entre', equals: 'són', howMuch: 'quant?', howMany: 'quants?', missingFor: 'quant falta per a' },
} as const;

const TENS: Record<Locale, readonly string[]> = {
  es: ['', '', 'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'],
  ca: ['', '', 'vint', 'trenta', 'quaranta', 'cinquanta', 'seixanta', 'setanta', 'vuitanta', 'noranta'],
};

/** 21–29 en castellano van en una palabra: «veintitrés». */
const VEINTI: readonly string[] = ['', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];

const HUNDREDS: Record<Locale, readonly string[]> = {
  es: ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'],
  ca: ['', 'cent', 'dos-cents', 'tres-cents', 'quatre-cents', 'cinc-cents', 'sis-cents', 'set-cents', 'vuit-cents', 'nou-cents'],
};

/**
 * Un número como palabra (0–999); fuera de ese rango, en cifras. Con
 * `feminine`, concuerda con un nombre femenino: «veintiuna», «vint-i-dues».
 */
export function numberToWords(n: number, locale: Locale, feminine = false): string {
  if (!Number.isInteger(n) || n < 0 || n > 999) return String(n);
  if (n > 100) {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    let head = HUNDREDS[locale][h] ?? String(n);
    if (feminine) head = locale === 'es' ? head.replace(/ientos$/, 'ientas') : head.replace(/cents$/, 'centes').replace(/^dos-/, 'dues-');
    return rest === 0 ? head : `${head} ${numberToWords(rest, locale, feminine)}`;
  }
  const words = (() => {
    if (n === 100) return locale === 'es' ? 'cien' : 'cent';
    const small = NUMBER_WORDS[locale][n];
    if (small !== undefined) return small;
    const tens = Math.floor(n / 10);
    const units = n % 10;
    const unitWord = NUMBER_WORDS[locale][units] ?? '';
    if (units === 0) return TENS[locale][tens] ?? String(n);
    if (locale === 'es') return tens === 2 ? (VEINTI[units] ?? String(n)) : `${TENS.es[tens]} y ${unitWord}`;
    return tens === 2 ? `vint-i-${unitWord}` : `${TENS.ca[tens]}-${unitWord}`;
  })();
  if (!feminine) return words;
  if (locale === 'es') return words.replace(/uno$/, 'una');
  return words.replace(/(^|-)un$/, '$1una').replace(/(^|-)dos$/, '$1dues');
}

/**
 * Cómo se leen los números de cada enunciado: los problemas cuentan cosas femeninas («veintiuna
 * manzanas»); los euros, masculinas y delante del nombre («veintiún euros»); contar y comparar, el
 * número solo («ciento uno»).
 */
const STORY_GENDER: Partial<Record<Exercise['skill'], 'feminine' | 'beforeNoun' | 'plain'>> = {
  'count-within-199': 'plain',
  'compare-within-199': 'plain',
  'money-within-50': 'beforeNoun',
  'frac-read': 'plain',
  'frac-of': 'plain',
  'frac-compare': 'plain',
  'money-change-100': 'beforeNoun',
  'measure-length': 'beforeNoun',
  'measure-mass': 'beforeNoun',
  'measure-capacity': 'beforeNoun',
  'geo-sides': 'beforeNoun',
  'geo-perimeter': 'beforeNoun',
  'geo-symmetry': 'beforeNoun',
  'geo-path': 'feminine',
  'data-tally': 'feminine',
  'data-read': 'plain',
  'data-compare': 'plain',
  'data-mode': 'plain',
  'data-chance': 'plain',
  'time-hour': 'plain',
  'time-quarter': 'plain',
  'time-minutes': 'plain',
  'time-duration': 'plain',
  'time-calendar': 'plain',
};

function sayInStory(n: number, locale: Locale, gender: 'feminine' | 'beforeNoun' | 'plain'): string {
  if (gender === 'feminine') return numberToWords(n, locale, true);
  const words = numberToWords(n, locale);
  // «un euro», «veintiún euros» (en catalán ya es «un», «vint-i-un»).
  if (gender === 'beforeNoun' && locale === 'es') return words.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');
  return words;
}

export function speakExercise(exercise: Exercise, locale: Locale): string {
  // Un problema se lee tal cual: decir la operación le quitaría al niño la decisión.
  // Los objetos de los enunciados son femeninos: en catalán, «dues pomes», no «dos pomes».
  if (exercise.story) {
    // Con dibujo, el juego enseña la pregunta corta, y es la que se lee.
    const said = exercise.ask ?? exercise.story;
    const gender = STORY_GENDER[exercise.skill] ?? 'feminine';
    return said[locale].replace(/\d+/g, (n) => sayInStory(Number(n), locale, gender));
  }
  const w = WORDS[locale];
  const op = exercise.operator === '-' ? w.minus : exercise.operator === '*' ? w.times : exercise.operator === '/' ? w.divided : w.plus;
  const say = (n: number): string => numberToWords(n, locale);
  const { a, b, c, r } = exercise;
  // Dividir con resto: «veintitrés entre cinco son… ¿cuánto? y sobran tres» o «… son cuatro y sobran… ¿cuántos?».
  if (r !== undefined) {
    const rest = remainderWords(exercise, locale);
    return exercise.hidden === 'r'
      ? `${say(a)} ${op} ${say(b)} ${w.equals} ${say(c)} ${rest}… ${w.howMany}`
      : `${say(a)} ${op} ${say(b)} ${w.equals}… ${w.howMuch} ${rest} ${say(r)}`;
  }
  switch (exercise.hidden) {
    case 'c':
      return `${say(a)} ${op} ${say(b)} ${w.equals}… ${w.howMuch}`;
    case 'b':
      // Solo en la suma tiene sentido «cuánto falta para»; en la resta y en las tablas se dice el resultado.
      return exercise.operator === '+'
        ? `${say(a)} ${op} ${w.missingFor} ${say(c)}?`
        : `${say(a)} ${op} ${w.howMuch} ${w.equals} ${say(c)}`;
    case 'a':
      return `${w.howMuch} ${op} ${say(b)} ${w.equals} ${say(c)}`;
    case 'r':
      return `${say(a)} ${op} ${say(b)} ${w.equals} ${say(c)}`;
  }
}
