import type { SkillId } from '@kalku/exercises';
import { RESCUE_HP_RATIO } from './collection.js';
import type { CreatureFamily } from './creatures.js';

/**
 * Sentir el golpe (#213; debate del duelo del 9 dic, tema 8). Lo que se ve y
 * se oye sale de aquí, con números fijos, para que la escena solo lo pinte:
 *
 * - **Tres estados de la criatura** (`creatureMood`): entera, tocada y casi sin
 *   chispa (cuando ya se puede rescatar).
 * - **Una nota más aguda** por cada acierto a la primera seguido
 *   (`streakNote`); la escala nunca baja al fallar: el siguiente acierto
 *   vuelve a empezar desde abajo sin sonar a castigo.
 * - **El brillo del golpe a la primera** (`HIT_FEEL`): una pausa corta al
 *   impactar, un destello y el número en dorado. Con «reducir movimiento»
 *   no hay pausa, temblor ni destello.
 * - **El remate**: medio segundo a cámara lenta y el color le vuelve de golpe.
 * - **El resumen** de una línea que Uni dice en voz alta al acabar
 *   (`battleTally`): cuentas resueltas, cuántas a la primera y de qué.
 */
export const HIT_FEEL = {
  /** Pausa al impactar un golpe a la primera (ms). */
  hitStop: 60,
  /** Cámara lenta del remate: cuánto dura (ms) y a qué velocidad va. */
  finisher: { ms: 500, speed: 0.3 },
  /** Hasta aquí está «entera» (fracción de vida); por debajo, «tocada». */
  wholeAbove: 0.6,
  /** Notas de la escala que sube (semitonos sobre Do 5): Do, Re, Mi, Sol, La, Do. */
  scale: [0, 2, 4, 7, 9, 12] as readonly number[],
  /** Lo que tarda en volar el número del panel al golpe (ms). */
  fly: 380,
} as const;

export type CreatureMood = 'whole' | 'hurt' | 'faint';

/** Entera, tocada o casi sin chispa (a punto de rescatar). Sin vida, también «casi sin chispa». */
export function creatureMood(hp: number, maxHp: number): CreatureMood {
  if (!(maxHp > 0)) return 'whole';
  const ratio = Math.max(0, hp) / maxHp;
  if (ratio <= RESCUE_HP_RATIO) return 'faint';
  return ratio > HIT_FEEL.wholeAbove ? 'whole' : 'hurt';
}

/** La reacción propia de cada familia al recibir un golpe (la escena la anima). */
export const FAMILY_REACTION: Readonly<Record<CreatureFamily, 'bounce' | 'duck' | 'puff' | 'wobble' | 'spin'>> = {
  sumus: 'bounce',
  restus: 'duck',
  multiplus: 'puff',
  repartus: 'wobble',
  problemus: 'spin',
};

/**
 * La nota del acierto a la primera número `streak` (1, 2, 3…): sube un paso
 * de la escala cada vez y se queda arriba. En semitonos sobre Do 5.
 */
export function streakNote(streak: number): number {
  const steps = HIT_FEEL.scale;
  const i = Math.max(0, Math.min(steps.length - 1, Math.floor(streak) - 1));
  return steps[i] ?? 0;
}

/** Una cuenta del combate para el resumen: de qué habilidad, si salió y si fue a la primera. */
export interface TallyEntry {
  skill: SkillId;
  solved: boolean;
  firstTry: boolean;
}

/** El resumen: cuántas resueltas, cuántas a la primera y la habilidad que más ha salido. */
export interface BattleTally {
  solved: number;
  firstTry: number;
  top: SkillId | undefined;
  topCount: number;
}

/** Cuenta las cuentas resueltas del combate (sin resolver no se nombran: el resumen solo celebra). */
export function battleTally(entries: readonly TallyEntry[]): BattleTally {
  const counts = new Map<SkillId, number>();
  let solved = 0;
  let firstTry = 0;
  for (const e of entries) {
    if (!e.solved) continue;
    solved += 1;
    if (e.firstTry) firstTry += 1;
    counts.set(e.skill, (counts.get(e.skill) ?? 0) + 1);
  }
  let top: SkillId | undefined;
  let topCount = 0;
  for (const [skill, n] of counts) {
    if (n > topCount) {
      top = skill;
      topCount = n;
    }
  }
  return { solved, firstTry, top, topCount };
}
