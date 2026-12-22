import { describe, expect, it } from 'vitest';
import { sceneLines, type DialogLine, type SceneId } from '../src/index.js';

/**
 * Los primeros minutos, cortos (pulir mirando a Prodigy, acta del 20 dic 2026, punto 9; paquete 2, 22 dic).
 * Antes de poder andar: como mucho 6 globos con «Seguir» en Brote y 8 en Aventura, 12 y 20 palabras por
 * globo, ninguno de más de 3 líneas en un móvil de 375 px y nunca más de 2 seguidos sin que el niño haga
 * algo. Los gritos (`shout`) pasan solos y no cuentan. En castellano y en catalán.
 */

/** Lo que sale antes de andar, en tramos: entre tramo y tramo, el niño hace algo (una carta, crear el personaje). */
const STRETCHES: readonly (readonly SceneId[])[] = [
  ['prologue', 'cold-open-wake'],
  ['cold-open-hit'],
  ['cold-open-eaten'],
  ['cold-open-erase', 'cold-open-flee', 'cold-open-praise', 'uni-hello'],
];
const LIMITS = { young: { balloons: 6, words: 12 }, older: { balloons: 8, words: 20 } } as const;
/** Unas 30 letras por línea en el globo de un móvil de 375 px: 3 líneas. */
const MAX_CHARS = 90;

const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;
const waits = (lines: readonly DialogLine[]): DialogLine[] => lines.filter((l) => !l.shout);

describe('la entrada antes de andar', () => {
  for (const band of ['young', 'older'] as const) {
    describe(band === 'young' ? 'Brote' : 'Aventura', () => {
      it(`como mucho ${LIMITS[band].balloons} globos con «Seguir»`, () => {
        const all = STRETCHES.flat().flatMap((id) => waits(sceneLines(id, band)));
        expect(all.length).toBeLessThanOrEqual(LIMITS[band].balloons);
        // El elogio de quien necesitó ayuda no puede ser más largo que el otro.
        expect(waits(sceneLines('cold-open-praise-helped', band)).length).toBe(waits(sceneLines('cold-open-praise', band)).length);
      });

      it('nunca más de 2 globos con «Seguir» seguidos sin hacer nada', () => {
        for (const stretch of STRETCHES) expect(stretch.flatMap((id) => waits(sceneLines(id, band))).length, stretch.join(' + ')).toBeLessThanOrEqual(2);
      });

      it(`globos cortos: ${LIMITS[band].words} palabras y 3 líneas como mucho, en los dos idiomas`, () => {
        for (const id of [...STRETCHES.flat(), 'cold-open-praise-helped', 'tecla-training', 'tecla-training-done'] as const) {
          for (const line of sceneLines(id, band)) {
            for (const text of [line.text.es, line.text.ca]) {
              expect(words(text), `${id}: ${text}`).toBeLessThanOrEqual(LIMITS[band].words);
              expect(text.length, `${id}: ${text}`).toBeLessThanOrEqual(MAX_CHARS);
            }
          }
        }
      });

      it('en la entrada solo hablan Uni, el Borrón y Tecla, sin la Liga ni nombres de más', () => {
        for (const id of [...STRETCHES.flat(), 'cold-open-praise-helped'] as const) {
          for (const line of sceneLines(id, band)) {
            expect(['narrator', 'uni', 'borron', 'tecla'], id).toContain(line.who);
            for (const text of [line.text.es, line.text.ca]) expect(text, id).not.toMatch(/Liga|Lliga|agente|agent |Mía|Mia\b|Bruno|campaner|panader|fleca/);
          }
        }
      });
    });
  }
});
