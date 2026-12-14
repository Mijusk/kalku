import type { SkillId } from '@kalku/exercises';
import { firstRescue, type FirstRescue } from './firstRescue.js';
import { sparkTier } from './sparks.js';
import type { Band, DialogLine, SceneId } from './story/scenes.js';

/**
 * El primer minuto (debate de la entrada, 13 dic 2026; acta en
 * `debate-entrada/debate.md`): se empieza perdiendo, pero pierde el mundo,
 * no el niño. Tras tres viñetas, dos cuentas: el niño acierta (solo o con
 * Uni), se le dice, y aun así el Gran Borrón se lleva las campanas porque
 * todavía no hay escudo ni método. Nunca hay corazones, ni «has perdido», ni
 * derrota justo después de un fallo. Las dos cuentas no cuentan para el
 * nivel ni para el dominio. Va dentro del paso `prologue` de la historia.
 *
 * - Aventura (8–12): duelo con la pantalla del combate, solo Cartas. Cada
 *   chispa pega de verdad; el Borrón se come el número y crece, pero la
 *   muesca en su vida se queda. Anuncia «Que se borre TODO», el hueco del
 *   Escudo está vacío y la tapa de la abuela Tecla para el borrado antes de
 *   tocar al niño. El Borrón se va con las campanas.
 * - Brote (5–8): sin duelo ni barra de vida, en la pradera al atardecer. Dos
 *   veces contar estrellas: la primera enciende a Uni, la segunda le hace
 *   cosquillas al Borrón. Se lleva las campanas y se va flotando.
 */

/** Una chispa del duelo de Aventura: la habilidad de la cuenta y el daño que se ve. */
export interface ColdOpenStrike {
  readonly skill: SkillId;
  /** Lo que se ve saltar («−12»), pequeño al lado de su vida: se nota que pega, y que no basta. */
  readonly damage: number;
  /** La segunda es un Rayo: más grande, y aun así se la come. */
  readonly strong: boolean;
}

/** La vida del Borrón en el primer duelo: enorme, para que se vea que hace trampa. */
export const COLD_OPEN_BOSS_HP = 999;

/** Cuánto crece el Borrón cada vez que se come una chispa (escala del dibujo). */
export const COLD_OPEN_GROWTH = 1.25;

/**
 * Las dos cuentas por tramo de curso (`sparkTier`), un paso por debajo de
 * su curso: aquí lo importante es acertar. Brote no las usa (cuenta
 * estrellas), pero quedan por si un niño de 1.º–2.º acaba en Aventura.
 */
const STRIKES_BY_TIER: Readonly<Record<0 | 1 | 2 | 3 | 4, readonly [SkillId, SkillId]>> = {
  0: ['add-within-10', 'add-within-10'],
  1: ['add-within-10', 'add-within-10'],
  2: ['add-within-10', 'add-within-20-no-carry'],
  3: ['add-within-20-no-carry', 'add-within-100-no-carry'],
  4: ['add-within-100-no-carry', 'mult-2-5-10'],
};

/** Las dos chispas del primer duelo para un niño de este curso (sin curso, según su tramo). */
export function coldOpenStrikes(grade: number | null, band: Band): readonly [ColdOpenStrike, ColdOpenStrike] {
  const [first, second] = STRIKES_BY_TIER[sparkTier(grade, band)];
  return [
    { skill: first, damage: 12, strong: false },
    { skill: second, damage: 40, strong: true },
  ];
}

/** Vida que le queda al Borrón tras las chispas que le han dado: la muesca no se cura (Carme). */
export function coldOpenBossHp(hits: readonly ColdOpenStrike[]): number {
  return Math.max(1, COLD_OPEN_BOSS_HP - hits.reduce((sum, s) => sum + s.damage, 0));
}

/**
 * Las dos rondas de contar estrellas de Brote, con semilla. La segunda
 * nunca tiene el mismo número de estrellas que la primera.
 */
export function coldOpenCounts(seed: number): readonly [FirstRescue, FirstRescue] {
  const first = firstRescue(seed);
  let second = firstRescue(seed + 1);
  for (let k = 2; second.stars === first.stars; k++) second = firstRescue(seed + k);
  return [first, second];
}

/**
 * Tecla dice la verdad (Elena): si acertó a la primera las dos, elogia lo
 * que hizo; si hizo falta una pista o Uni, elogia que siguió. Nunca «tienes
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
