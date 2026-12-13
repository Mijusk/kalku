import type { SkillId } from '@kalku/exercises';
import { firstRescue, type FirstRescue } from './firstRescue.js';
import { sparkTier } from './sparks.js';
import type { Band, SceneId } from './story/scenes.js';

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
