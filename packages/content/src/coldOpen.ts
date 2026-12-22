import type { Band, DialogLine, SceneId } from './story/scenes.js';

/**
 * El primer minuto (debate de la entrada, 13 dic 2026, y el de las casas, 14
 * dic; actas en `debate-entrada/debate.md` y `debate-entrada/casas/debate.md`):
 * se empieza perdiendo, pero pierde el mundo, no el niño. El Gran Borrón va a
 * por el color de tres casas del pueblo: la panadería de Mía, la casa de
 * Bruno y la torre del reloj, donde duerme el campanero (un búho viejo y
 * sordo). Cada casa se salva con una prueba de lógica, no de cuentas (22 dic
 * 2026, lo pidió Luis): un laberinto, un tres en raya con el Borrón y unas
 * campanas en orden (`@kalku/exercises`, logic/). El vecino sale con un cubo
 * de su color, contento, y solo entonces el Borrón borra la casa vacía. Nunca
 * se borra nada tras un fallo ni por tardar: mientras el niño piensa, el
 * Borrón amenaza pero no avanza. Sin reloj, sin barra de vida, sin corazones;
 * nada cuenta para el nivel ni para el dominio: las primeras cuentas son las
 * de la abuela Tecla. Va dentro del paso `prologue` de la historia.
 *
 * - Aventura (8–12): de noche. Tras la torre, «¡Que se borre TODO!»: tu chispa
 *   frena la ola y la tapa de la abuela Tecla la para en tu puerta. Las
 *   campanas se van con el Borrón, que lleva tus muescas.
 * - Brote (5–8): al atardecer. El color se derrite despacio, el Borrón es
 *   redondo y torpe, y se lleva las campanas rodando. Sin ola ni temblores.
 */

/** Las tres casas, en orden: la última es la torre del reloj con las campanas. */
export const COLD_OPEN_HOUSES = ['mia', 'bruno', 'tower'] as const;
export type ColdOpenHouse = (typeof COLD_OPEN_HOUSES)[number];

/** ¿El primer minuto es de noche y con la gran ola? Solo en Aventura (8–12); en Brote (5–8) es una escena de cuento. */
export function coldOpenDuel(band: Band): boolean {
  return band === 'older';
}

/**
 * Tecla dice la verdad (Elena): si le salió todo a la primera, elogia lo
 * que hizo; si hizo falta una pista u otra partida, elogia que siguió. Nunca «tienes
 * buena cabeza».
 */
export function coldOpenPraise(helped: boolean): SceneId {
  return helped ? 'cold-open-praise-helped' : 'cold-open-praise';
}

/** Las escenas del primer minuto, en orden (las dos bandas tienen las mismas). */
export const COLD_OPEN_SCENES = [
  'cold-open-wake',
  'cold-open-hit',
  'cold-open-eaten',
  'cold-open-erase',
  'cold-open-flee',
  'cold-open-praise',
  'cold-open-praise-helped',
  'cold-open-lid',
] as const satisfies readonly SceneId[];

/**
 * Lo que se recuerda de aquella noche (remates de la entrada, 14 dic 2026;
 * acta en `debate-entrada/remates/acta.md`). Solo en el aparato y solo esto:
 * las dos cuentas tal como se vieron («7 + 5», o las estrellas contadas en
 * Brote) y si hubo ayuda. No sale del aparato ni cuenta para el nivel.
 *
 * Desde el 22 dic 2026 la entrada es de lógica y ya no se guarda: solo lo
 * tienen las partidas empezadas antes, y se les sigue recordando.
 */
export interface ColdOpenMemory {
  /** Lo que hizo el niño, tal como se vio: «7 + 5» o «6» (estrellas). Dos como mucho. */
  readonly said: readonly string[];
  readonly helped: boolean;
}

const SAID = /^[0-9]{1,4}( [+−×÷] [0-9]{1,4})?$/;

/** Lee lo guardado; lo que no cuadra no se recuerda (y sale la frase sin números). */
export function parseColdOpenMemory(raw: unknown): ColdOpenMemory | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { said, helped } = raw as { said?: unknown; helped?: unknown };
  if (!Array.isArray(said)) return null;
  const clean = said.filter((s): s is string => typeof s === 'string' && SAID.test(s)).slice(0, 2);
  if (clean.length === 0) return null;
  return { said: clean, helped: helped === true };
}

const memoryLine = (who: DialogLine['who'], es: string, ca: string): DialogLine => ({ who, text: { es, ca } });

/**
 * Al ganar al Gran Borrón, antes de Borroncito: se recuerda el esfuerzo de
 * aquella noche, nunca la derrota ni un fallo (Elena). Si hubo ayuda se dice
 * con verdad, sin «hoy, tú solo» (hoy también puede haberla). Sin recuerdo,
 * una frase sin números.
 */
export function coldOpenMemoryLines(memory: ColdOpenMemory | null, band: Band): readonly DialogLine[] {
  const both = (list: readonly string[], and: string): string => list.join(` ${and} `);
  if (band === 'young') {
    if (!memory) return [memoryLine('uni', '¿Te acuerdas de aquella tarde? ¡Mira todo lo que sabes ahora!', 'Te’n recordes, d’aquella tarda? Mira tot el que saps ara!')];
    if (memory.helped) return [memoryLine('uni', 'Aquella tarde contamos juntos las estrellas. ¡Hoy brillan por ti!', 'Aquella tarda vam comptar junts les estrelles. Avui brillen per tu!')];
    return [memoryLine('uni', `¿Te acuerdas? Aquella tarde contaste ${both(memory.said, 'y')} estrellas. ¡Hoy brillan por ti!`, `Te’n recordes? Aquella tarda vas comptar ${both(memory.said, 'i')} estrelles. Avui brillen per tu!`)];
  }
  if (!memory) return [memoryLine('tecla', 'Aquella noche no teníamos escudo. Hoy sí, y mira todo lo que sabes ahora.', 'Aquella nit no teníem escut. Avui sí, i mira tot el que saps ara.')];
  const sums = both(memory.said, 'y');
  const sumsCa = both(memory.said, 'i');
  if (memory.helped) return [memoryLine('tecla', `Aquella noche hiciste ${sums} con ayuda, sin rendirte. Hoy has parado al Borrón.`, `Aquella nit vas fer ${sumsCa} amb ajuda, sense rendir-te. Avui has aturat el Borrón.`)];
  return [memoryLine('tecla', `Aquella noche ya hiciste ${sums}. ¡Mira todo lo que sabes ahora!`, `Aquella nit ja vas fer ${sumsCa}. Mira tot el que saps ara!`)];
}
