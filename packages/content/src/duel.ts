import { challengeSkill, currentSkill, getSkill, masteredSkills, type MasteryProfile, type Operator, type Rng, type SkillId, type Slot } from '@kalku/exercises';
import type { CreatureFamily } from './creatures.js';
import type { Band } from './story/scenes.js';
import { RESCUE_HP_RATIO } from './collection.js';
import { WEAKNESS_MULTIPLIER } from './weakness.js';

/**
 * Duelo de operaciones (1 dic 2026, aprobado por Luis tras estudiar Pokémon y
 * Prodigy). Sustituye a «Leer al bicho», donde el Escudo siempre convenía
 * (acertar no costaba nada) y la debilidad no se podía usar (el juego elegía
 * la operación).
 *
 * - **Los hechizos son las operaciones que ya sabes**: ➕ ➖ ✖️ ➗, y 💡 si lo
 *   que estás aprendiendo es de pensar (problemas, decenas, euros…). Cada uno
 *   pide un ejercicio a tu nivel en esa operación: lo que estás aprendiendo si
 *   es de esa operación y, si no, lo más alto que ya dominas de ella (repaso).
 * - **La operación contraria hace el doble** (un Sumus es débil a la resta).
 * - **Los repasos y el Rayo se recargan**: después de usar uno, el turno
 *   siguiente toca lo que estás aprendiendo (o el Escudo). Así, aunque el niño
 *   busque siempre la debilidad, sigue practicando lo de ahora.
 * - **⚡ Rayo**: una cuenta más difícil (la siguiente habilidad) que hace más
 *   daño. No es ninguna operación: ni hace el doble ni se le protege.
 * - **🛡️ Escudo**: no atacas este turno; para el siguiente golpe y, si es un
 *   golpe fuerte, se lo devuelve.
 * - **La criatura actúa cada turno** y avisa antes: ataca (−1 ♥), carga y
 *   luego da un golpe fuerte (−2 ♥), descansa o se protege de una operación de
 *   repaso (esa no le hace nada, y además ataca; lo de ahora siempre le da).
 * - **Fallar ya no quita corazones**: da una pista y otra oportunidad, como
 *   siempre. Si aciertas con ayuda, el hechizo sale a medias; tras tres
 *   intentos se pierde. Nunca se pierde nada de lo ganado (regla 2).
 * - Acertando todo con hechizos normales se gana siempre: lo comprueban los
 *   tests con todas las criaturas.
 *
 * Nada de esto toca Cifras, XP ni dominio: solo cambia lo que pasa en el combate.
 */

export type SpellId = 'add' | 'sub' | 'mult' | 'div' | 'think' | 'rayo' | 'escudo';
export type IntentId = 'attack' | 'charge' | 'smash' | 'rest' | 'guard';

/** Números del duelo: único sitio donde viven. Se afinarán en el piloto. */
export const DUEL = {
  /** Daño de un hechizo de operación y del Rayo, antes de la debilidad. Fijo: la rapidez no lo cambia (regla 3). */
  damage: { normal: 10, rayo: 15 },
  /** Daño que se lleva la criatura cuando su golpe fuerte rebota en el escudo. */
  bounce: 10,
  /** Corazones que quita lo que anuncia, al final del turno (si no hay escudo). */
  hits: { attack: 1, guard: 1, smash: 2, charge: 0, rest: 0 } as Readonly<Record<IntentId, number>>,
  /** Vida de cada una de las tres fases del jefe. */
  bossPhaseHp: 32,
  /** Probabilidad de que se proteja justo de la operación que le hace daño doble. */
  guardWeakChance: 0.6,
} as const;

/** El hechizo de cada operación. */
const OPERATOR_SPELL: Record<Operator, SpellId> = { '+': 'add', '-': 'sub', '*': 'mult', '/': 'div' };
const OPERATORS: readonly Operator[] = ['+', '-', '*', '/'];

/** Un hechizo que puede lanzar el niño: qué ejercicio pide y de qué operación es. */
export interface Spell {
  id: SpellId;
  skill: SkillId;
  slot: Slot;
  /** Operación del hechizo (para la debilidad y la guardia). 💡 y el Rayo no tienen. */
  operator: Operator | undefined;
}

function operatorOf(skill: SkillId): Operator | undefined {
  const op = getSkill(skill).operator;
  return op === 'mixed' ? undefined : op;
}

function spellOf(skill: SkillId, slot: Slot): Spell {
  const operator = operatorOf(skill);
  return { id: operator ? OPERATOR_SPELL[operator] : 'think', skill, slot, operator };
}

/**
 * Los hechizos del niño según lo que sabe.
 * - `forced`: habilidad obligada (prueba del jefe o de clase, rato de clase):
 *   un solo hechizo de esa habilidad, y el Escudo con la misma.
 * - `shield: false` quita el Escudo (primer combate).
 */
export function spellBook(profile: MasteryProfile, options: { forced?: SkillId; shield?: boolean } = {}): Spell[] {
  const withShield = options.shield !== false;
  if (options.forced) {
    const only = spellOf(options.forced, 'current');
    return withShield ? [only, { id: 'escudo', skill: options.forced, slot: 'current', operator: undefined }] : [only];
  }
  const current = currentSkill(profile);
  const mastered = masteredSkills(profile);
  const spells: Spell[] = [];
  for (const op of OPERATORS) {
    if (operatorOf(current) === op) {
      spells.push(spellOf(current, 'current'));
      continue;
    }
    // Lo más alto que ya domina de esa operación (SKILLS va en orden de currículo).
    const best = [...mastered].reverse().find((s) => operatorOf(s) === op);
    if (best) spells.push(spellOf(best, 'review'));
  }
  if (operatorOf(current) === undefined) spells.push(spellOf(current, 'current'));
  const next = challengeSkill(profile);
  // El Rayo es «una cuenta más difícil»: no cuenta como ninguna operación (ni debilidad ni guardia).
  if (next) spells.push({ id: 'rayo', skill: next, slot: 'challenge', operator: undefined });
  if (withShield) spells.push({ id: 'escudo', skill: current, slot: 'current', operator: undefined });
  return spells;
}

/**
 * ¿Se puede lanzar ahora? Lo de ahora y el Escudo, siempre. Un repaso o el
 * Rayo, solo si el turno anterior no fue también un repaso o un Rayo
 * (se recargan con un turno de lo que está aprendiendo).
 */
export function spellReady(spell: Spell, last: Spell | undefined): boolean {
  return spell.slot === 'current' || last === undefined || last.slot === 'current';
}

/**
 * Operaciones de las que se puede proteger la criatura: las de los repasos.
 * Nunca de lo que está aprendiendo, que siempre le hace daño (y así protegerse
 * empuja a practicar lo de ahora).
 */
export function guardableOperators(spells: readonly Spell[]): Operator[] {
  return spells.filter((s) => s.slot === 'review' && s.operator !== undefined).map((s) => s.operator as Operator);
}

/** Lo que hace un hechizo si se acierta. */
export interface SpellEffect {
  damage: number;
  /** La criatura se protegía de esa operación: no le hace nada. */
  guarded: boolean;
  /** Es su debilidad: daño doble. */
  weak: boolean;
  /** Se levanta el escudo. */
  shield: boolean;
}

export interface EffectContext {
  /** La operación a la que es débil la criatura (ninguna para el jefe y los Problemus). */
  weakTo: Operator | undefined;
  intent: IntentId;
  /** La operación de la que se protege, si `intent` es `guard`. */
  guard: Operator | undefined;
  /** Se acertó después de fallar o con pista: el hechizo sale a medias. */
  helped?: boolean;
}

export function spellEffect(spell: Spell, ctx: EffectContext): SpellEffect {
  if (spell.id === 'escudo') return { damage: 0, guarded: false, weak: false, shield: true };
  const guarded = ctx.intent === 'guard' && spell.operator !== undefined && spell.operator === ctx.guard;
  const weak = spell.operator !== undefined && spell.operator === ctx.weakTo;
  const base = spell.id === 'rayo' ? DUEL.damage.rayo : DUEL.damage.normal;
  const full = guarded ? 0 : Math.round(base * (weak ? WEAKNESS_MULTIPLIER : 1));
  return { damage: ctx.helped ? Math.ceil(full / 2) : full, guarded, weak: weak && !guarded, shield: false };
}

/**
 * Cómo se comporta cada familia (pesos de lo que anuncia). Los Sumus cargan,
 * los Restus y los Repartus se protegen, los Multiplus cargan golpes fuertes y
 * los Problemus cambian de plan. Una familia nueva sin entrada usa `default`.
 * Los de 5–8 años no ven protegerse: solo atacar, cargar y descansar.
 */
const BEHAVIOUR: Record<Band, Partial<Record<CreatureFamily, Partial<Record<IntentId, number>>>> & { default: Partial<Record<IntentId, number>> }> = {
  young: {
    sumus: { attack: 5, charge: 3, rest: 3 },
    default: { attack: 6, charge: 2, rest: 3 },
  },
  older: {
    sumus: { attack: 40, charge: 25, rest: 15, guard: 20 },
    restus: { attack: 40, guard: 30, charge: 15, rest: 15 },
    multiplus: { attack: 35, charge: 30, rest: 15, guard: 20 },
    repartus: { attack: 35, guard: 30, rest: 20, charge: 15 },
    problemus: { attack: 30, charge: 20, rest: 20, guard: 30 },
    default: { attack: 45, charge: 20, rest: 15, guard: 20 },
  },
};

/**
 * Jefes: un patrón fijo por fase, que se repite y se puede aprender.
 * El golpe fuerte va siempre detrás de cargar.
 */
const BOSS_PATTERNS: Record<Band, readonly (readonly IntentId[])[]> = {
  young: [
    ['attack', 'rest', 'charge', 'smash'],
    ['charge', 'smash', 'rest', 'attack'],
    ['attack', 'charge', 'smash', 'rest'],
  ],
  older: [
    ['attack', 'charge', 'smash', 'rest'],
    ['guard', 'attack', 'charge', 'smash', 'rest'],
    ['charge', 'smash', 'guard', 'attack', 'rest'],
  ],
};

export interface IntentContext {
  band: Band;
  /** Familia de la criatura, o `boss` para el jefe. */
  who: CreatureFamily | 'boss';
  /** Lo que anunció en el turno anterior (sin nada, es su primer turno). */
  previous: IntentId | undefined;
  /** Turno dentro de la fase del jefe (desde 0). */
  turn: number;
  /** Fase del jefe (desde 0). */
  phase: number;
  /** Primer combate (tutorial): ataca y descansa por turnos, sin sorpresas. */
  tutorial: boolean;
  /** Operaciones de las que se puede proteger (las de los repasos del niño, ver `guardableOperators`). */
  guardable: readonly Operator[];
  /** Su debilidad: se protege de ella más a menudo. */
  weakTo: Operator | undefined;
}

export interface Intent {
  id: IntentId;
  /** De qué operación se protege (solo con `guard`). */
  guard?: Operator;
}

/** Solo de 8 a 12 años, y solo si tiene de qué protegerse (lo de ahora siempre le hace daño). */
function canGuard(ctx: IntentContext): boolean {
  return ctx.band === 'older' && ctx.guardable.length >= 1;
}

function guardIntent(ctx: IntentContext, rng: Rng): Intent {
  const weak = ctx.weakTo;
  const guard = weak !== undefined && ctx.guardable.includes(weak) && rng.next() < DUEL.guardWeakChance ? weak : rng.pick(ctx.guardable);
  return { id: 'guard', guard };
}

/** Lo que anunciará la criatura en este turno. Con la misma semilla, siempre lo mismo. */
export function nextIntent(ctx: IntentContext, rng: Rng): Intent {
  if (ctx.tutorial) return { id: ctx.previous === 'attack' ? 'rest' : 'attack' };
  // Tras cargar llega siempre el golpe fuerte.
  if (ctx.previous === 'charge') return { id: 'smash' };
  if (ctx.who === 'boss') {
    const patterns = BOSS_PATTERNS[ctx.band];
    const pattern = patterns[Math.min(ctx.phase, patterns.length - 1)] ?? ['attack'];
    const planned = pattern[ctx.turn % pattern.length] ?? 'attack';
    // Un golpe fuerte sin carga (al cambiar de fase) se queda en un ataque.
    if (planned === 'smash') return { id: 'attack' };
    if (planned === 'guard') return canGuard(ctx) ? guardIntent(ctx, rng) : { id: 'attack' };
    return { id: planned };
  }
  // Empieza siempre atacando, para que el primer turno sea fácil de leer.
  if (ctx.previous === undefined) return { id: 'attack' };
  const table = BEHAVIOUR[ctx.band];
  const weights = table[ctx.who] ?? table.default;
  const options = (Object.entries(weights) as [IntentId, number][]).filter(([id]) => {
    if (id === 'guard') return canGuard(ctx) && ctx.previous !== 'guard';
    // No descansa dos veces seguidas ni carga justo después de un golpe fuerte.
    if (id === 'rest') return ctx.previous !== 'rest';
    if (id === 'charge') return ctx.previous !== 'smash';
    return true;
  });
  const total = options.reduce((n, [, w]) => n + w, 0);
  let roll = rng.next() * total;
  let chosen: IntentId = options[options.length - 1]?.[0] ?? 'attack';
  for (const [id, weight] of options) {
    roll -= weight;
    if (roll < 0) {
      chosen = id;
      break;
    }
  }
  return chosen === 'guard' ? guardIntent(ctx, rng) : { id: chosen };
}

/** Lo que pasa al final del turno, cuando la criatura hace lo que anunció. */
export interface CreatureAction {
  /** Corazones que pierde el niño. */
  hearts: number;
  /** El escudo ha parado el golpe (y se gasta). */
  blocked: boolean;
  /** Daño que se lleva la criatura porque su golpe fuerte ha rebotado en el escudo. */
  bounce: number;
}

export function creatureAction(intent: IntentId, shield: boolean): CreatureAction {
  const power = DUEL.hits[intent];
  if (power === 0) return { hearts: 0, blocked: false, bounce: 0 };
  if (shield) return { hearts: 0, blocked: true, bounce: intent === 'smash' ? DUEL.bounce : 0 };
  return { hearts: power, blocked: false, bounce: 0 };
}

/**
 * Pista para los de 5–8 años (una bombilla): el Escudo contra un golpe fuerte
 * si aún no lo tiene y, si no, la operación que más daño hace ahora. Sin pista
 * cuando todas hacen lo mismo. Solo entre los hechizos que se pueden lanzar.
 */
export function suggestSpell(spells: readonly Spell[], ctx: EffectContext, hasShield: boolean, last?: Spell): SpellId | undefined {
  const ready = spells.filter((s) => spellReady(s, last));
  if (ctx.intent === 'smash' && !hasShield && ready.some((s) => s.id === 'escudo')) return 'escudo';
  // El Rayo es un reto: la bombilla no lo empuja.
  const attacks = ready.filter((s) => s.id !== 'escudo' && s.id !== 'rayo').map((s) => ({ id: s.id, damage: spellEffect(s, ctx).damage }));
  const best = attacks.reduce<{ id: SpellId; damage: number } | undefined>((a, b) => (a === undefined || b.damage > a.damage ? b : a), undefined);
  const plain = attacks.every((a) => a.damage === attacks[0]?.damage);
  return best && !plain ? best.id : undefined;
}

/**
 * Daño de verdad contra una criatura que se puede rescatar: un golpe que la
 * dejaría a 0 sin haber pasado por «casi sin chispa» la deja con 1 de vida,
 * para que el niño siempre tenga la ocasión de rescatarla (o de rematar).
 */
export function rescuableDamage(hp: number, maxHp: number, damage: number): number {
  if (maxHp <= 0 || hp <= 0) return 0;
  const alreadyWeak = hp / maxHp <= RESCUE_HP_RATIO;
  return !alreadyWeak && damage >= hp ? hp - 1 : Math.min(damage, hp);
}
