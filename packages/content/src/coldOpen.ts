import type { SkillId } from '@kalku/exercises';
import { firstRescue, type FirstRescue } from './firstRescue.js';
import type { Band, DialogLine, SceneId } from './story/scenes.js';

/**
 * El primer minuto (debate de la entrada, 13 dic 2026, y el de las casas, 14
 * dic; actas en `debate-entrada/debate.md` y `debate-entrada/casas/debate.md`):
 * se empieza perdiendo, pero pierde el mundo, no el niño. El Gran Borrón va a
 * por el color de tres casas del pueblo: la panadería de Mía, la casa de
 * Bruno y la torre del reloj, donde duerme el campanero (un búho viejo y
 * sordo). Cada cuenta es una chispa que le da en los ojos: el vecino sale
 * con un cubo de su color, contento, y solo entonces el Borrón borra la casa
 * vacía. Nunca se borra nada tras un fallo ni por tardar: mientras el niño
 * piensa, el Borrón amenaza pero no avanza. Sin reloj, sin bonus de rapidez,
 * sin barra de vida, sin corazones; las cuentas no cuentan para el nivel ni
 * para el dominio. Va dentro del paso `prologue` de la historia.
 *
 * - Aventura (8–12): de noche, cuatro cuentas (Mía, dos para Bruno, la torre,
 *   que es la más fácil). Tras la torre, «¡Que se borre TODO!»: tu chispa
 *   frena la ola y la tapa de la abuela Tecla la para en tu puerta. Las
 *   campanas se van con el Borrón, que lleva tus muescas.
 * - Brote (5–8): al atardecer, tres veces contar estrellas quietas (una por
 *   casa). El color se derrite despacio, el Borrón es redondo y torpe, y se
 *   lleva las campanas rodando. Sin ola ni temblores.
 */

/** Las tres casas, en orden: la última es la torre del reloj con las campanas. */
export const COLD_OPEN_HOUSES = ['mia', 'bruno', 'tower'] as const;
export type ColdOpenHouse = (typeof COLD_OPEN_HOUSES)[number];

/** Una chispa de Aventura: la habilidad de la cuenta y a qué casa defiende. */
export interface ColdOpenStrike {
  readonly skill: SkillId;
  readonly house: ColdOpenHouse;
}

/**
 * Las cuatro cuentas por curso, siempre un curso por debajo (Carme): aquí lo
 * importante es acertar. La de la torre, la de más carga, es la más fácil
 * (Álex, Carme). Sin curso, como 4.º.
 */
const STRIKES_BY_GRADE: Readonly<Record<number, readonly [SkillId, SkillId, SkillId, SkillId]>> = {
  1: ['add-within-10', 'add-within-10', 'sub-within-10', 'add-within-10'],
  2: ['add-within-10', 'add-within-10', 'sub-within-10', 'add-within-10'],
  3: ['add-within-20-no-carry', 'sub-within-20-no-borrow', 'add-within-20-no-carry', 'add-within-10'],
  4: ['add-within-100-no-carry', 'mult-2-5-10', 'sub-within-100-no-borrow', 'add-within-20-no-carry'],
  5: ['mult-2-5-10', 'mult-3-4', 'mult-2-5-10', 'mult-2-5-10'],
  6: ['mult-3-4', 'div-tables', 'mult-3-4', 'mult-2-5-10'],
};

const STRIKE_HOUSES: readonly [ColdOpenHouse, ColdOpenHouse, ColdOpenHouse, ColdOpenHouse] = ['mia', 'bruno', 'bruno', 'tower'];

/** Las cuatro chispas de Aventura para un niño de este curso. */
export function coldOpenStrikes(grade: number | null): readonly ColdOpenStrike[] {
  const g = grade === null ? 4 : Math.min(6, Math.max(1, grade));
  const skills = STRIKES_BY_GRADE[g] ?? STRIKES_BY_GRADE[4]!;
  return skills.map((skill, i) => ({ skill, house: STRIKE_HOUSES[i]! }));
}

/**
 * Las tres rondas de contar estrellas de Brote (una por casa), con semilla.
 * Nunca el mismo número dos veces seguidas.
 */
export function coldOpenCounts(seed: number): readonly [FirstRescue, FirstRescue, FirstRescue] {
  const rounds: FirstRescue[] = [firstRescue(seed)];
  let k = 1;
  while (rounds.length < 3) {
    const next = firstRescue(seed + k);
    k += 1;
    if (next.stars !== rounds[rounds.length - 1]!.stars) rounds.push(next);
  }
  return [rounds[0]!, rounds[1]!, rounds[2]!];
}

/**
 * Tecla dice la verdad (Elena): si acertó todo a la primera, elogia lo que
 * hizo; si hizo falta una pista o Uni, elogia que siguió. Nunca «tienes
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

const GLYPH: Readonly<Record<'+' | '-' | '*' | '/', string>> = { '+': '+', '-': '−', '*': '×', '/': '÷' };

/** Una cuenta como se vio («7 + 5»), sin el resultado: el recuerdo es lo que hizo, no un examen. */
export function coldOpenSaid(a: number, operator: '+' | '-' | '*' | '/', b: number): string {
  return `${a} ${GLYPH[operator]} ${b}`;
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
    if (!memory) return [memoryLine('uni', '¿Te acuerdas de las estrellas de aquella tarde? ¡Hoy brillan por ti!', 'Te’n recordes, de les estrelles d’aquella tarda? Avui brillen per tu!')];
    if (memory.helped) return [memoryLine('uni', 'Aquella tarde contamos juntos las estrellas. ¡Hoy brillan por ti!', 'Aquella tarda vam comptar junts les estrelles. Avui brillen per tu!')];
    return [memoryLine('uni', `¿Te acuerdas? Aquella tarde contaste ${both(memory.said, 'y')} estrellas. ¡Hoy brillan por ti!`, `Te’n recordes? Aquella tarda vas comptar ${both(memory.said, 'i')} estrelles. Avui brillen per tu!`)];
  }
  if (!memory) return [memoryLine('tecla', 'Aquella noche no teníamos escudo. Hoy sí, y mira todo lo que sabes ahora.', 'Aquella nit no teníem escut. Avui sí, i mira tot el que saps ara.')];
  const sums = both(memory.said, 'y');
  const sumsCa = both(memory.said, 'i');
  if (memory.helped) return [memoryLine('tecla', `Aquella noche hiciste ${sums} con ayuda, sin rendirte. Hoy has parado al Borrón.`, `Aquella nit vas fer ${sumsCa} amb ajuda, sense rendir-te. Avui has aturat el Borrón.`)];
  return [memoryLine('tecla', `Aquella noche ya hiciste ${sums}. ¡Mira todo lo que sabes ahora!`, `Aquella nit ja vas fer ${sumsCa}. Mira tot el que saps ara!`)];
}
