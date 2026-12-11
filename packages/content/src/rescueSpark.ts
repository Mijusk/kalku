import { createRng, generateExercise, MULT_TABLES, type MasteryProfile, type Rng } from '@kalku/exercises';
import { levelSkill } from './manias.js';

/**
 * Rescate exacto (#215; debate del duelo del 9 dic): con el 25 % de vida o
 * menos, rescatar es construir su **chispa justa**, un número del nivel del
 * niño, tocando 2 o 3 piedras. Valen varias soluciones: cualquier grupo de
 * piedras que dé el número.
 *
 * - **Brote (5 a 8):** 4 piedras y se juntan 2 sumando.
 * - **Aventura (8 a 12):** 5 piedras; se juntan 2 o 3 sumando o, si ya sabe
 *   las tablas, 2 multiplicando (la operación se ve siempre).
 *
 * Siempre hay al menos una forma y casi siempre dos. Con la misma semilla y el
 * mismo perfil, las mismas piedras. No toca dominio, XP ni Cifras (como las
 * manías: el servidor aún no lo corrige).
 */
export interface RescueSpark {
  /** La chispa justa: el número que hay que construir. */
  target: number;
  /** Los números de las piedras, en el orden en que se pintan. */
  stones: number[];
  /** Cómo se juntan: sumando o multiplicando. */
  op: '+' | '*';
  /** Piedras que se pueden juntar como mucho (como poco, 2). */
  max: 2 | 3;
}

export const RESCUE_SPARK = {
  /** Piedras de cada edad. La Piedra de río (artilugio) añadirá una. */
  stones: { young: 4, older: 5 },
  /** Piedras que hay que juntar como poco. */
  min: 2,
} as const;

function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** Un número del nivel del niño con esa operación (la respuesta de una cuenta suya), entre `lo` y `hi`. */
function levelNumber(profile: MasteryProfile, op: '+' | '*', rng: Rng, lo: number, hi: number): number {
  const skill = levelSkill(profile, op) ?? 'add-within-10';
  for (let i = 0; i < 40; i += 1) {
    const ex = generateExercise(skill, createRng(rng.int(0, 0xffffffff)));
    if (ex.format === 'result' && ex.r === undefined && ex.answer >= lo && ex.answer <= hi) return ex.answer;
  }
  return Math.max(lo, Math.min(hi, 10));
}

/** Las piedras de una chispa: una o dos formas buenas y el resto de relleno, mezcladas. */
export function createRescueSpark(profile: MasteryProfile, seed: number, band: 'young' | 'older', extraStones = 0): RescueSpark {
  const rng = createRng(seed);
  const count = RESCUE_SPARK.stones[band] + Math.max(0, Math.floor(extraStones));
  const mult = band === 'older' && levelSkill(profile, '*') !== undefined && rng.chance(0.5);
  if (mult) {
    const skill = levelSkill(profile, '*');
    const tables = (skill ? MULT_TABLES[skill] : undefined) ?? [2, 5, 10];
    const a = rng.pick(tables);
    const b = rng.int(2, 10);
    const target = a * b;
    const good = [a, b];
    // Otra forma de hacer el mismo número, si la hay (24 = 3 × 8 = 4 × 6).
    const other = [2, 3, 4, 5, 6, 7, 8, 9, 10].find((f) => f !== a && f !== b && target % f === 0 && target / f <= 10 && target / f >= 2 && target / f !== a && target / f !== b);
    if (other !== undefined) good.push(other, target / other);
    const stones = [...good];
    while (stones.length < count) stones.push(rng.int(2, 9));
    return { target, stones: shuffled(stones.slice(0, Math.max(count, good.length)), rng), op: '*', max: 2 };
  }
  const young = band === 'young';
  const target = levelNumber(profile, '+', rng, young ? 4 : 6, young ? 20 : 99);
  const pair = (avoid: number[]): [number, number] | undefined => {
    for (let i = 0; i < 20; i += 1) {
      const a = rng.int(1, target - 1);
      if (!avoid.includes(a) && !avoid.includes(target - a)) return [a, target - a];
    }
    return undefined;
  };
  const first = pair([]) ?? [1, target - 1];
  const good: number[] = [...first];
  if (young) {
    const second = pair(good);
    if (second) good.push(...second);
  } else {
    // Una forma de tres piedras, si cabe, además de la de dos.
    const x = rng.int(1, Math.max(1, Math.floor(target / 3)));
    const y = rng.int(1, Math.max(1, Math.floor(target / 3)));
    const z = target - x - y;
    if (z > 0 && ![x, y, z].some((n) => good.includes(n))) good.push(x, y, z);
  }
  const stones = [...good];
  while (stones.length < count) stones.push(rng.int(1, Math.max(2, target - 1)));
  return { target, stones: shuffled(stones.slice(0, Math.max(count, good.length)), rng), op: '+', max: young ? 2 : 3 };
}

/** Lo que dan las piedras tocadas (posiciones), o undefined si no hay ninguna. */
export function sparkValue(spark: RescueSpark, picked: readonly number[]): number | undefined {
  const values = picked.map((i) => spark.stones[i]).filter((n): n is number => n !== undefined);
  if (values.length === 0) return undefined;
  return spark.op === '+' ? values.reduce((a, b) => a + b, 0) : values.reduce((a, b) => a * b, 1);
}

/** ¿Las piedras tocadas hacen la chispa justa? De 2 a `max` piedras, sin repetir ninguna. */
export function isSparkExact(spark: RescueSpark, picked: readonly number[]): boolean {
  if (picked.length < RESCUE_SPARK.min || picked.length > spark.max) return false;
  if (new Set(picked).size !== picked.length || picked.some((i) => spark.stones[i] === undefined)) return false;
  return sparkValue(spark, picked) === spark.target;
}

/** Todas las formas buenas (posiciones de las piedras), de menos a más piedras. */
export function sparkSolutions(spark: RescueSpark): number[][] {
  const out: number[][] = [];
  const n = spark.stones.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      if (isSparkExact(spark, [i, j])) out.push([i, j]);
      if (spark.max === 3) for (let k = j + 1; k < n; k += 1) if (isSparkExact(spark, [i, j, k])) out.push([i, j, k]);
    }
  }
  return out.sort((a, b) => a.length - b.length);
}

/**
 * La pista de lo tocado: cuánto falta o cuánto sobra (al sumar), o si hay
 * que tocar más piedras. `exact` si ya está.
 */
export function sparkHint(spark: RescueSpark, picked: readonly number[]): { kind: 'exact' | 'more' | 'less' | 'pick'; n: number } {
  const value = sparkValue(spark, picked) ?? 0;
  if (isSparkExact(spark, picked)) return { kind: 'exact', n: 0 };
  if (picked.length < RESCUE_SPARK.min) return { kind: 'pick', n: RESCUE_SPARK.min - picked.length };
  if (value < spark.target) return { kind: 'more', n: spark.target - value };
  return { kind: 'less', n: value - spark.target };
}
