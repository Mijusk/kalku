import type { Locale } from './types.js';

/**
 * La hora dicha como en la escuela (acta del debate de cuatro, corrección 10).
 *
 * En catalán se dice con *quarts*: «un quart de deu» (9:15), «dos quarts de
 * deu» (9:30), «tres quarts de deu» (9:45), siempre mirando a la hora que
 * viene. Nunca «les nou i mitja»: lo corregiría cualquier familia. Para los
 * minutos de cinco en cinco, lo que enseña la escuela: «les nou i cinc», «un
 * quart i cinc de deu», «dos quarts menys cinc de deu», «les deu menys cinc».
 * La una y les onze se apostrofan: «un quart d’una», «dos quarts d’onze».
 *
 * En castellano: «las nueve y cuarto», «las nueve y media», «las diez menos
 * cuarto», «las diez menos cinco».
 *
 * Solo minutos múltiplos de 5 (lo que se lee en un reloj de agujas en
 * primaria); con otros, error claro.
 */

const HOURS_ES = ['doce', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once'] as const;
const HOURS_CA = ['dotze', 'una', 'dues', 'tres', 'quatre', 'cinc', 'sis', 'set', 'vuit', 'nou', 'deu', 'onze'] as const;
const MINUTES_ES: Readonly<Record<number, string>> = { 5: 'cinco', 10: 'diez', 20: 'veinte', 25: 'veinticinco' };

/** Hora de 1 a 12 (el reloj de agujas), a partir de 0–23. */
function dial(hour: number): number {
  const h = ((hour % 12) + 12) % 12;
  return h === 0 ? 12 : h;
}

/** «la una» / «las nueve». */
function hourEs(hour: number): string {
  const h = dial(hour);
  return `${h === 1 ? 'la' : 'las'} ${HOURS_ES[h % 12]}`;
}

/** «la una» / «les nou». */
function hourCa(hour: number): string {
  const h = dial(hour);
  return `${h === 1 ? 'la' : 'les'} ${HOURS_CA[h % 12]}`;
}

/** «de deu» / «d’una» / «d’onze»: la hora que viene, con apóstrofo delante de vocal. */
function ofNextCa(hour: number): string {
  const name = HOURS_CA[dial(hour + 1) % 12] as string;
  return /^[aeiou]/.test(name) ? `d’${name}` : `de ${name}`;
}

function check(hour: number, minute: number): void {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new RangeError(`Hora no válida: ${hour}`);
  if (!Number.isInteger(minute) || minute < 0 || minute > 55 || minute % 5 !== 0) throw new RangeError(`Minutos no válidos (de 5 en 5): ${minute}`);
}

/** La hora en palabras, como la dice la maestra. `hour` de 0 a 23 y `minute` de 5 en 5. */
export function clockPhrase(hour: number, minute: number, locale: Locale): string {
  check(hour, minute);
  return locale === 'ca' ? clockCa(hour, minute) : clockEs(hour, minute);
}

function clockEs(hour: number, minute: number): string {
  if (minute === 0) return `${hourEs(hour)} en punto`;
  if (minute === 15) return `${hourEs(hour)} y cuarto`;
  if (minute === 30) return `${hourEs(hour)} y media`;
  if (minute === 45) return `${hourEs(hour + 1)} menos cuarto`;
  if (minute < 30) return `${hourEs(hour)} y ${MINUTES_ES[minute]}`;
  return `${hourEs(hour + 1)} menos ${MINUTES_ES[60 - minute]}`;
}

function clockCa(hour: number, minute: number): string {
  const next = ofNextCa(hour);
  switch (minute) {
    case 0:
      return `${hourCa(hour)} en punt`;
    case 5:
      return `${hourCa(hour)} i cinc`;
    case 10:
      return `${hourCa(hour)} i deu`;
    case 15:
      return `un quart ${next}`;
    case 20:
      return `un quart i cinc ${next}`;
    case 25:
      return `dos quarts menys cinc ${next}`;
    case 30:
      return `dos quarts ${next}`;
    case 35:
      return `dos quarts i cinc ${next}`;
    case 40:
      return `tres quarts menys cinc ${next}`;
    case 45:
      return `tres quarts ${next}`;
    case 50:
      return `tres quarts i cinc ${next}`;
    default:
      return `${hourCa(hour + 1)} menys cinc`;
  }
}
