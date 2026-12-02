import type { SkillId } from '@kalku/exercises';
import { sparkTier } from './sparks.js';
import type { Band } from './story/scenes.js';

/**
 * El primer minuto (docs/HISTORIA.md, «La noche del Borrón»): nada más
 * elegir curso, el niño se planta delante del Gran Borrón y le lanza dos
 * chispas. Las dos cuentas son fáciles para su curso, para que las acierte y
 * se sienta capaz. Aun así no basta: el Borrón se come las chispas, crece y lo
 * borra todo. La abuela Tecla le rescata y le dice que ha acertado, pero que
 * contra el Borrón hace falta entrenar. Es una derrota guionizada: no cuenta
 * para el dominio, no quita nada y no se puede perder de verdad.
 */

/** Una chispa del primer duelo: la habilidad de la cuenta y el daño que se ve. */
export interface ColdOpenStrike {
  readonly skill: SkillId;
  /** Lo que se ve saltar («−12»), tan pequeño al lado de su vida que se nota que no basta. */
  readonly damage: number;
  /** La segunda es un Rayo: más grande, y aun así se la come. */
  readonly strong: boolean;
}

/** La vida del Borrón en el primer duelo: enorme, para que la chispa apenas la mueva. */
export const COLD_OPEN_BOSS_HP = 999;

/** Cuánto crece el Borrón cada vez que se come una chispa (escala del dibujo). */
export const COLD_OPEN_GROWTH = 1.25;

/**
 * Las dos cuentas por tramo de curso (`sparkTier`): la primera es de lo más
 * fácil de su curso y la segunda, un poco más. Siempre de sumar o de las
 * tablas fáciles: lo importante aquí es acertar.
 */
const STRIKES_BY_TIER: Readonly<Record<0 | 1 | 2 | 3 | 4, readonly [SkillId, SkillId]>> = {
  0: ['add-within-10', 'add-within-10'],
  1: ['add-within-10', 'add-within-20-no-carry'],
  2: ['add-within-20-no-carry', 'add-within-100-no-carry'],
  3: ['add-within-100-no-carry', 'mult-2-5-10'],
  4: ['mult-2-5-10', 'mult-3-4'],
};

/** Las dos chispas del primer duelo para un niño de este curso (sin curso, según su tramo). */
export function coldOpenStrikes(grade: number | null, band: Band): readonly [ColdOpenStrike, ColdOpenStrike] {
  const [first, second] = STRIKES_BY_TIER[sparkTier(grade, band)];
  return [
    { skill: first, damage: 12, strong: false },
    { skill: second, damage: 40, strong: true },
  ];
}
