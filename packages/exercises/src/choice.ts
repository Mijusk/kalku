import { CHANCE_WORDS, isChanceExercise } from './data.js';
import { isTimeChoice, timeChoices } from './time.js';
import type { Exercise, Locale, Localized } from './types.js';

/**
 * Ejercicios que se contestan tocando una de tres palabras o frases (el azar del Observatorio y los
 * cuartos de la Torre del Reloj). La respuesta es la posición de la buena, contando desde 1: así el
 * servidor corrige igual que con los números y el papel dice «Rodea…».
 */
export function isChoiceExercise(ex: Pick<Exercise, 'skill'>): boolean {
  return isChanceExercise(ex) || isTimeChoice(ex);
}

/** Las palabras o frases de los tres botones, en orden. `undefined` si se contesta con el teclado. */
export function choiceWords(ex: Pick<Exercise, 'skill' | 'figure'>): readonly Localized[] | undefined {
  if (isChanceExercise(ex)) return CHANCE_WORDS;
  if (isTimeChoice(ex)) return timeChoices(ex);
  return undefined;
}

/** La respuesta tal como se enseña: la palabra o frase al tocar y el número en todo lo demás. */
export function answerText(ex: Pick<Exercise, 'skill' | 'answer' | 'figure'>, locale: Locale): string {
  const words = choiceWords(ex);
  return words ? (words[ex.answer - 1]?.[locale] ?? String(ex.answer)) : String(ex.answer);
}
