import {
  createRng,
  currentSkill,
  generateExercise,
  getSkill,
  masteredSkills,
  MULT_TABLES,
  operatorSign,
  SKILLS,
  type Exercise,
  type Localized,
  type MasteryProfile,
  type Operator,
  type Rng,
  type SkillId,
} from '@kalku/exercises';
import type { CreatureDefinition, CreatureFamily } from './creatures.js';
import type { IconId } from '@kalku/art';

/**
 * Manías de cada familia (#216; debate del duelo del 9 dic, tema 4). Cada
 * familia tiene una manía que se reconoce y se aprende a contestar, con su
 * propio formato y una idea de mates:
 *
 * - **Sumus · salta por la recta** (`jump`): «está en 12 y salta 5»; se toca
 *   dónde caerá en una recta. Sumar es avanzar.
 * - **Restus · se esconde** (`hide`): cuatro nubes con cuentas; tres dan lo
 *   mismo y una no. Comparar, operaciones equivalentes.
 * - **Multiplus · crece** (`grow`): su número crece según su tabla (6, 12,
 *   18…); acertar el siguiente le corta el crecimiento. Múltiplos y series.
 * - **Repartus · se parte** (`split`): se parte en trozos iguales; «¿cuánto
 *   vale cada trozo?». Mitad, repartir.
 * - **Problemus · ataca con una historia** (`story`): una historia corta y se
 *   elige la operación sin calcular. Elegir la operación.
 * - **Tachones · en grupo** (`order`): números en la barriga que se ordenan de
 *   menor a mayor. Los Tachones aún no luchan en el duelo (los grupos llegan
 *   con el Observatorio): el formato ya existe, con su generador y sus tests.
 *
 * Los números salen **del nivel del niño** (lo que aprende y lo que ya
 * domina), nunca de la habilidad de la criatura. Todo sale con semilla:
 * con la misma semilla y el mismo perfil, la misma manía.
 *
 * Reglas del duelo (ver `duel.ts`, `DUEL.mania`): la criatura anuncia su
 * manía y esa es su golpe del turno. El botón de la manía ocupa el sitio del
 * Escudo: pillarla para el golpe, le hace daño y, a la primera, carga el
 * Chispómetro. Si se elige una carta, o no se pilla, el golpe llega como un
 * ataque sin parar (−1 corazón, la regla de siempre: solo se pierde por no parar).
 * Las manías no tocan dominio, XP ni Cifras: el servidor aún no sabe
 * corregirlas (debate del remate, 11 dic).
 */
export type ManiaId = 'jump' | 'hide' | 'grow' | 'split' | 'story' | 'order';

export const MANIA_IDS: readonly ManiaId[] = ['jump', 'hide', 'grow', 'split', 'story', 'order'];

/** La manía de cada familia de criaturas (los Tachones, `order`, aún no son una familia del duelo). */
export const FAMILY_MANIA: Readonly<Record<CreatureFamily, ManiaId>> = {
  sumus: 'jump',
  restus: 'hide',
  multiplus: 'grow',
  repartus: 'split',
  problemus: 'story',
};

/** Icono de cada manía (bocadillo y botón): el remolino de las manías, en pixel art (sin emojis). */
export const MANIA_ICON: Readonly<Record<ManiaId, IconId>> = { jump: 'trick', hide: 'trick', grow: 'trick', split: 'trick', story: 'trick', order: 'trick' };

/** La manía de una criatura: la suya si la tiene en los datos y si no, la de su familia. */
export function creatureMania(creature: Pick<CreatureDefinition, 'family' | 'mania'>): ManiaId {
  return creature.mania ?? FAMILY_MANIA[creature.family];
}

/** Sumus: está en `from`, salta `jump` y cae en `answer`; se toca entre `marks` (de menor a mayor). */
export interface JumpMania {
  kind: 'jump';
  from: number;
  jump: number;
  answer: number;
  marks: number[];
}

/** Una nube del Restus: la cuenta que se lee y lo que da. */
export interface Cloud {
  text: string;
  value: number;
}

/** Restus: cuatro nubes; todas dan `value` menos la de `answer` (posición). */
export interface HideMania {
  kind: 'hide';
  value: number;
  clouds: Cloud[];
  answer: number;
}

/** Multiplus: crece de `step` en `step`; tras `series` viene `answer`. */
export interface GrowMania {
  kind: 'grow';
  step: number;
  series: number[];
  answer: number;
  options: number[];
}

/** Repartus: `whole` se parte en `parts` trozos iguales de `answer`. */
export interface SplitMania {
  kind: 'split';
  whole: number;
  parts: number;
  answer: number;
  options: number[];
}

/** Problemus: una historia y la operación que la resuelve, entre `options`. */
export interface StoryMania {
  kind: 'story';
  story: Localized;
  answer: Operator;
  options: Operator[];
}

/** Tachones: números que se tocan de menor a mayor. */
export interface OrderMania {
  kind: 'order';
  numbers: number[];
  answer: number[];
}

export type ManiaChallenge = JumpMania | HideMania | GrowMania | SplitMania | StoryMania | OrderMania;

/** Lo que responde el niño: un número (recta, crecer, partir), una nube (posición), una operación o un orden. */
export type ManiaAnswer = number | Operator | readonly number[];

/** Las operaciones que conoce: las de lo que aprende y lo que domina (siempre la suma). */
export function knownOperators(profile: MasteryProfile): Operator[] {
  const ops = new Set<Operator>(['+']);
  for (const skill of [currentSkill(profile), ...masteredSkills(profile)]) {
    const op = getSkill(skill).operator;
    if (op !== 'mixed') ops.add(op);
  }
  return (['+', '-', '*', '/'] as const).filter((op) => ops.has(op));
}

/**
 * La habilidad más alta del nivel del niño con esa operación: lo que aprende
 * si es de ella, si no la última que domina; sin ninguna, `undefined`.
 */
export function levelSkill(profile: MasteryProfile, operator: Operator): SkillId | undefined {
  const current = currentSkill(profile);
  const known = new Set<SkillId>([current, ...masteredSkills(profile)]);
  const story = (id: SkillId): boolean => id.startsWith('word-problems');
  if (getSkill(current).operator === operator && !story(current)) return current;
  const order = SKILLS.map((s) => s.id).filter((id) => known.has(id) && !story(id) && getSkill(id).operator === operator);
  return order[order.length - 1];
}

/** Un ejercicio de esa habilidad que pide el resultado y sin historia (se prueban unas pocas semillas). */
function resultExercise(skill: SkillId, rng: Rng): Exercise {
  let last = generateExercise(skill, createRng(rng.int(0, 0xffffffff)));
  for (let i = 0; i < 40 && (last.format !== 'result' || last.story !== undefined || last.r !== undefined); i += 1) {
    last = generateExercise(skill, createRng(rng.int(0, 0xffffffff)));
  }
  return last;
}

/** Mezcla con semilla (Fisher–Yates), sin mutar. */
function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** `count` números cercanos a `answer` y distintos, que cumplan `ok`, sin la respuesta. */
function nearby(answer: number, count: number, rng: Rng, ok: (n: number) => boolean, step = 1): number[] {
  const pool = [answer + step, answer - step, answer + 2 * step, answer - 2 * step, answer + 10, answer - 10, answer + 3 * step, answer + 1, answer - 1, answer + 2, answer + 4 * step];
  const unique = pool.filter((n, i) => n !== answer && ok(n) && pool.indexOf(n) === i);
  const out: number[] = [];
  while (out.length < count && unique.length > 0) {
    const [next] = unique.splice(rng.int(0, Math.min(2, unique.length - 1)), 1);
    if (next !== undefined) out.push(next);
  }
  return out;
}

function jumpMania(profile: MasteryProfile, rng: Rng): JumpMania {
  const ex = resultExercise(levelSkill(profile, '+') ?? 'add-within-10', rng);
  const from = ex.a;
  const answer = ex.c;
  const marks = [answer, ...nearby(answer, 4, rng, (n) => n > from)].sort((x, y) => x - y);
  return { kind: 'jump', from, jump: ex.b, answer, marks };
}

/** Una cuenta que da `n` con esa operación, con números del tamaño de `n`. */
function expressionFor(n: number, op: Operator, rng: Rng): Cloud | undefined {
  const sign = operatorSign(op);
  if (op === '+') {
    if (n < 2) return undefined;
    const a = rng.int(1, n - 1);
    return { text: `${a} ${sign} ${n - a}`, value: n };
  }
  if (op === '-') {
    const b = rng.int(1, Math.max(2, Math.min(10, Math.floor(n / 2) + 2)));
    return { text: `${n + b} ${sign} ${b}`, value: n };
  }
  if (op === '*') {
    const factors = [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((f) => n % f === 0 && n / f >= 2 && n / f <= 10);
    if (factors.length === 0) return undefined;
    const f = rng.pick(factors);
    return { text: `${f} ${sign} ${n / f}`, value: n };
  }
  const d = rng.int(2, 5);
  if (n * d > 100) return undefined;
  return { text: `${n * d} ${sign} ${d}`, value: n };
}

function hideMania(profile: MasteryProfile, rng: Rng): HideMania {
  const ops = knownOperators(profile);
  const skill = currentSkill(profile);
  const own = getSkill(skill).operator;
  const base = own !== 'mixed' && !skill.startsWith('word-problems') ? resultExercise(skill, rng).answer : resultExercise(levelSkill(profile, '+') ?? 'add-within-10', rng).answer;
  const value = Math.max(4, Math.min(100, base));
  const equal: Cloud[] = [];
  for (let i = 0; equal.length < 3 && i < 60; i += 1) {
    const cloud = expressionFor(value, ops[i % ops.length] ?? '+', rng);
    if (cloud && !equal.some((c) => c.text === cloud.text)) equal.push(cloud);
  }
  // Siempre caben tres sumas distintas (el valor es 4 o más).
  for (let a = 1; equal.length < 3 && a < value; a += 1) {
    const text = `${a} + ${value - a}`;
    if (!equal.some((c) => c.text === text)) equal.push({ text, value });
  }
  const deltas = value >= 30 ? [1, -1, 2, -2, 10, -10] : [1, -1, 2, -2];
  let odd: Cloud | undefined;
  for (let i = 0; !odd && i < 60; i += 1) {
    const other = value + rng.pick(deltas);
    const cloud = other >= 2 ? expressionFor(other, rng.pick(ops), rng) : undefined;
    if (cloud && !equal.some((c) => c.text === cloud.text)) odd = cloud;
  }
  const fallback: Cloud = { text: `${value} + 1`, value: value + 1 };
  const clouds = shuffled([...equal, odd ?? fallback], rng);
  return { kind: 'hide', value, clouds, answer: clouds.findIndex((c) => c.value !== value) };
}

function growMania(profile: MasteryProfile, rng: Rng): GrowMania {
  const mult = levelSkill(profile, '*');
  const tables = mult ? MULT_TABLES[mult] : undefined;
  // Sin tablas todavía, cuenta de 2 en 2 (o de 10 en 10 si ya llega a 100).
  const step = tables && tables.length > 0 ? rng.pick(tables) : levelSkill(profile, '+')?.includes('100') ? 10 : 2;
  const start = rng.int(1, step >= 10 ? 4 : 5);
  const series = [start * step, (start + 1) * step, (start + 2) * step];
  const answer = (start + 3) * step;
  const options = shuffled([answer, ...nearby(answer, 2, rng, (n) => n > (series[2] ?? 0), Math.max(1, Math.round(step / 2)))], rng);
  return { kind: 'grow', step, series, answer, options };
}

function splitMania(profile: MasteryProfile, rng: Rng): SplitMania {
  const div = levelSkill(profile, '/');
  const parts = div ? rng.int(2, 5) : 2;
  const top = div ? 10 : Math.min(10, Math.max(3, Math.floor((levelSkill(profile, '+')?.includes('100') ? 40 : 20) / 2)));
  const answer = rng.int(2, top);
  const options = shuffled([answer, ...nearby(answer, 2, rng, (n) => n >= 1)], rng);
  return { kind: 'split', whole: parts * answer, parts, answer, options };
}

/** Las historias del nivel del niño: la más alta de las que sabe o, sin ninguna, la primera. */
function storySkill(profile: MasteryProfile): SkillId {
  const known = new Set<SkillId>([currentSkill(profile), ...masteredSkills(profile)]);
  const stories = SKILLS.map((s) => s.id).filter((id) => id.startsWith('word-problems'));
  const own = stories.filter((id) => known.has(id));
  if (own.length > 0) return own[own.length - 1] as SkillId;
  // Si aún no hace problemas, el primero cuyas operaciones ya conoce.
  return stories[0] as SkillId;
}

function storyMania(profile: MasteryProfile, rng: Rng, young: boolean): StoryMania {
  const ex = resultExercise(storySkill(profile), rng);
  const known = knownOperators(profile);
  const pool: Operator[] = young ? ['+', '-'] : known.length >= 2 ? known : ['+', '-'];
  const options = (['+', '-', '*', '/'] as const).filter((op) => pool.includes(op) || op === ex.operator);
  return { kind: 'story', story: ex.story ?? { es: '', ca: '' }, answer: ex.operator, options };
}

function orderMania(profile: MasteryProfile, rng: Rng, young: boolean): OrderMania {
  const max = levelSkill(profile, '+')?.includes('100') || levelSkill(profile, '*') ? 99 : levelSkill(profile, '+')?.includes('20') ? 20 : 10;
  const count = young ? 3 : 4;
  const set = new Set<number>();
  while (set.size < count) set.add(rng.int(1, max));
  const numbers = shuffled([...set], rng);
  // Nunca salen ya ordenados: si pasa, se da la vuelta.
  const answer = [...numbers].sort((a, b) => a - b);
  if (numbers.every((n, i) => n === answer[i])) numbers.reverse();
  return { kind: 'order', numbers, answer };
}

/** La manía de este turno, con números del nivel del niño. Con la misma semilla, la misma. */
export function createMania(mania: ManiaId, profile: MasteryProfile, seed: number, band: 'young' | 'older' = 'older'): ManiaChallenge {
  const rng = createRng(seed);
  const young = band === 'young';
  switch (mania) {
    case 'jump':
      return jumpMania(profile, rng);
    case 'hide':
      return hideMania(profile, rng);
    case 'grow':
      return growMania(profile, rng);
    case 'split':
      return splitMania(profile, rng);
    case 'story':
      return storyMania(profile, rng, young);
    case 'order':
      return orderMania(profile, rng, young);
  }
}

/** ¿Es esta la respuesta? (El orden se comprueba entero; ver `orderStep` para tocar de uno en uno.) */
export function checkMania(challenge: ManiaChallenge, given: ManiaAnswer): boolean {
  switch (challenge.kind) {
    case 'order':
      return Array.isArray(given) && given.length === challenge.answer.length && given.every((n, i) => n === challenge.answer[i]);
    case 'story':
      return given === challenge.answer;
    default:
      return given === challenge.answer;
  }
}

/** Tachones: ¿es `n` el siguiente que toca, tras los ya tocados? */
export function orderStep(challenge: OrderMania, tapped: readonly number[], n: number): boolean {
  return challenge.answer[tapped.length] === n;
}

/** Si la manía pide un número, se puede escribir con el teclado (tras fallar eligiendo: no se adivina probando). */
export function maniaTypes(challenge: ManiaChallenge): boolean {
  return challenge.kind === 'jump' || challenge.kind === 'grow' || challenge.kind === 'split';
}
