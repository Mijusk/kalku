import type { Collection } from './collection.js';
import type { CreatureId } from './creatures.js';

/**
 * Tu equipo crece (#177, debate en /mnt/project-files/debate-evolucion/debate.md).
 *
 * Cada criatura de la colección crece con las cuentas que el niño resuelve
 * con ella de compañera: 1 punto por cuenta resuelta (a la primera, con pista
 * o con Uni), nunca baja y tiene tope. Fallar o ir lento no resta nada.
 * Tres formas, solo con piezas (pañuelo, medalla, cabeza crecida): Cría,
 * Valiente y Gigante.
 *
 * En los combates normales del mapa el compañero echa una mano pequeña: a la
 * 3.ª y la 6.ª cuenta resuelta pega 3, 4 o 5 según su forma, sin multiplicar
 * nada y sin rematar nunca (el último golpe siempre es una cuenta del niño).
 * Nunca en el jefe, el Guardián, las pruebas, la clase ni la pareja.
 */

export type GrowthStage = 1 | 2 | 3;

/** Dónde se juega el combate: el compañero solo pega en los del mapa. */
export type GrowthBattle = 'wild' | 'boss' | 'guardian' | 'exam' | 'class' | 'pair' | 'tower';

export const GROWTH = {
  /** Cuentas resueltas para llegar a cada nivel (del 1 al 10). */
  levels: [0, 30, 60, 100, 150, 240, 350, 460, 580, 700] as readonly number[],
  /** Nivel en el que empieza cada forma. */
  stageLevel: { 1: 1, 2: 5, 3: 10 } as Readonly<Record<GrowthStage, number>>,
  /** Tope: con esto ha crecido del todo. */
  max: 700,
  /** Lo que pega el compañero según su forma. Nunca se multiplica. */
  damage: { 1: 3, 2: 4, 3: 5 } as Readonly<Record<GrowthStage, number>>,
  /** Pega cada tantas cuentas resueltas del combate… */
  every: 3,
  /** …como mucho tantas veces por combate. */
  maxStrikes: 2,
  /** Combates en los que pega. */
  strikesIn: ['wild'] as readonly GrowthBattle[],
} as const;

/** Lee un número guardado sin fiarse: entero de 0 al tope. */
export function clampGrowth(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(GROWTH.max, Math.floor(raw)));
}

/** Nivel (1 a 10) con estas cuentas resueltas. */
export function growthLevel(count: number): number {
  const n = clampGrowth(count);
  let level = 0;
  for (const need of GROWTH.levels) if (n >= need) level += 1;
  return Math.max(1, level);
}

/** Forma (1 Cría, 2 Valiente, 3 Gigante). */
export function growthStage(count: number): GrowthStage {
  const level = growthLevel(count);
  if (level >= GROWTH.stageLevel[3]) return 3;
  if (level >= GROWTH.stageLevel[2]) return 2;
  return 1;
}

/** Cuentas resueltas con esta criatura (0 si no está en la colección). */
export function growthOf(collection: Collection, id: CreatureId): number {
  return clampGrowth(collection.find((e) => e.id === id)?.grown ?? 0);
}

/**
 * Lo que le falta para el nivel siguiente (para la barra de 8 a 12): desde
 * dónde y hasta dónde. `undefined` si ha crecido del todo.
 */
export function nextLevelAt(count: number): { from: number; to: number } | undefined {
  const level = growthLevel(count);
  const to = GROWTH.levels[level];
  const from = GROWTH.levels[level - 1] ?? 0;
  return to === undefined ? undefined : { from, to };
}

/**
 * Hojitas hasta la forma siguiente (de 5 a 8, sin números): cuántas lleva y
 * cuántas tiene la forma (4 de Cría a Valiente, 5 de Valiente a Gigante).
 * `undefined` en la última forma.
 */
export function growthLeaves(count: number): { filled: number; total: number } | undefined {
  const level = growthLevel(count);
  const stage = growthStage(count);
  if (stage === 3) return undefined;
  const start = GROWTH.stageLevel[stage];
  const end = GROWTH.stageLevel[(stage + 1) as GrowthStage];
  return { filled: level - start, total: end - start };
}

/**
 * Colección nueva con `n` cuentas más para esta criatura (con tope, nunca
 * baja). Si no está en la colección, no cambia nada. La normal y la brillante
 * comparten contador (es la misma entrada).
 */
export function addGrowth(collection: Collection, id: CreatureId, n: number): Collection {
  const add = Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
  if (add === 0 || !collection.some((e) => e.id === id)) return collection;
  return collection.map((e) => (e.id === id ? { ...e, grown: Math.min(GROWTH.max, clampGrowth(e.grown ?? 0) + add) } : e));
}

/** Lo que ha pasado al crecer, para el resumen y «¡Ha crecido!». */
export interface GrowthChange {
  before: number;
  after: number;
  levelUp: boolean;
  /** Ha cambiado de forma (sale «¡Ha crecido!»). */
  grew: boolean;
  /** Acaba de llegar al tope. */
  full: boolean;
}

export function growthChange(before: number, after: number): GrowthChange {
  const b = clampGrowth(before);
  const a = clampGrowth(after);
  return { before: b, after: a, levelUp: growthLevel(a) > growthLevel(b), grew: growthStage(a) > growthStage(b), full: a >= GROWTH.max && b < GROWTH.max };
}

/** ¿Pega el compañero en este combate? */
export function companionStrikes(battle: GrowthBattle): boolean {
  return GROWTH.strikesIn.includes(battle);
}

/** ¿Le toca pegar ya? Tras la 3.ª y la 6.ª cuenta resuelta del combate, seguidas o no. */
export function companionStrikeDue(resolved: number, strikesDone: number): boolean {
  return strikesDone < GROWTH.maxStrikes && resolved >= (strikesDone + 1) * GROWTH.every;
}

/** Lo que quita: fijo por forma, y siempre deja al menos 1 de vida (nunca remata). */
export function companionStrike(stage: GrowthStage, enemyHp: number): number {
  if (!(enemyHp > 1)) return 0;
  return Math.max(0, Math.min(GROWTH.damage[stage], Math.floor(enemyHp) - 1));
}
