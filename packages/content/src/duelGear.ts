import { createRng, currentSkill, getSkill, isMastered, MULT_TABLES, type Exercise, type MasteryProfile, type Operator, type Rng, type SkillId, type Slot } from '@kalku/exercises';
import { RESCUE_HP_RATIO } from './collection.js';
import { cardExercise, DUEL, exerciseSeed, type Card, type ChainLink, type CreatureAction, type DuelKit, type IntentId, type Parry, type SpecialCard } from './duel.js';
import { activeCombos, gadgetLevel, getBigGadget, type Backpack, type BigGadgetId, type ComboId, type GadgetLevel, type SmallGadgetId } from './gadgets.js';
import type { Band } from './story/scenes.js';

/**
 * Lo que hacen los artilugios en el duelo (debate de la mochila, 10 dic).
 * Funciones puras: las usan la escena del combate y el jugador simulado.
 *
 * Topes (con test, guion de 3.º, «Reglas que no se rompen»):
 * - Como mucho se recupera 1 corazón por combate: las curas pasan por `healHeart`.
 * - Un solo multiplicador por golpe (la debilidad); lo de aquí solo suma.
 * - La criatura nunca pasa más de `DUEL.maxIdle` turnos seguidos sin actuar.
 * - El Trazo de la tiza llega como mucho a +10.
 * - En las preguntas con nota no cambia nada: no sale carta especial, el
 *   Escudo se escribe y su cuenta es la de la prueba.
 * - Nada depende de lo rápido que se responda.
 */

export const GADGET_FX = {
  /** Lo que pega una carta de artilugio (como un repaso). La Lupa reluciente, 10. */
  specialPower: 8,
  lensShinyPower: 10,
  /** Golpes del tambor, normal y reluciente. */
  drum: { normal: 5, shiny: 6 },
  /** La carta especial sale, como tarde, en este turno (desde 0) si no ha salido un repaso antes. */
  specialLatestTurn: 2,
  /** Trazo de la tiza: con qué empieza, cuánto sube por golpe y hasta dónde. */
  trazo: { start: 2, step: 2, max: 10 },
  /** Lo que da la Pluma de Aina a la primera carta y la Tiza de colores a la carta estrella. */
  firstCardBonus: 4,
  starBonus: 2,
  /** Lo que devuelve de más el Remache de Quito. */
  rivetBonus: 1,
  /** Gotas que caben en el cubo (Aguacero) y lo que pega cada eslabón de gota. */
  drops: 2,
  dropPower: 5,
  /** Rescatar con la Red de mimbre: con el 30 % de vida. */
  netRatio: 0.3,
  /** Turnos aturdida con el Eslabón de hierro (dentro del tope de `DUEL.maxIdle`). */
  ironStun: 2,
} as const;

/** El equipo que lleva en este combate, ya con niveles y combos. */
export interface DuelGear {
  band: Band;
  big: Partial<Record<BigGadgetId, GadgetLevel>>;
  small: readonly SmallGadgetId[];
  combos: readonly ComboId[];
}

export const NO_GEAR: DuelGear = { band: 'young', big: {}, small: [], combos: [] };

/** El equipo del combate a partir de la mochila. `shinyKept`: los grandes que ya fueron relucientes (nunca bajan). */
export function duelGear(o: { pack: Backpack; band: Band; profile: MasteryProfile; shinyKept?: readonly string[] }): DuelGear {
  const big: Partial<Record<BigGadgetId, GadgetLevel>> = {};
  for (const id of o.pack.big) {
    const g = getBigGadget(id);
    if (g) big[id] = gadgetLevel(g, o.profile, o.shinyKept ?? []);
  }
  return { band: o.band, big, small: [...o.pack.small], combos: activeCombos(o.pack, o.band) };
}

export function hasBig(gear: DuelGear, id: BigGadgetId): boolean {
  return gear.big[id] !== undefined;
}

export function isShiny(gear: DuelGear, id: BigGadgetId): boolean {
  return gear.big[id] === 'shiny' || gear.big[id] === 'gold';
}

export function hasSmall(gear: DuelGear, id: SmallGadgetId): boolean {
  return gear.small.includes(id);
}

export function hasCombo(gear: DuelGear, id: ComboId): boolean {
  return gear.combos.includes(id);
}

/** El kit del duelo con lo que cambian los pequeños (hoy, la Bola de ábaco). */
export function kitWithGear(kit: DuelKit, gear: DuelGear): DuelKit {
  return hasSmall(gear, 'bola-abaco') && kit.reserve ? { ...kit, reserveBonus: 1 } : kit;
}

// ---------------------------------------------------------------- estado del combate

/** Lo que llevan los artilugios dentro de un combate. */
export interface GadgetBattle {
  /** La carta especial ya ha salido en este combate (o en esta fase del jefe). */
  specialDealt: boolean;
  /** Trazo de la tiza: lo que suma el próximo golpe (0 = sin tiza). */
  trazo: number;
  /** Goma: sin usar, lista para el turno siguiente, o gastada. */
  goma: 'idle' | 'armed' | 'spent';
  /** El Paraguas ya ha pedido su reparto en el Escudo. */
  shareUsed: boolean;
  /** Ya ha parado una vez (Sacapuntas). */
  parried: boolean;
  /** Ya ha jugado su primera carta (Pluma de Aina). */
  carded: boolean;
  /** Gotas en el cubo (Aguacero). */
  drops: number;
  /** Combos que han salido en este combate. */
  fired: ComboId[];
}

/** Al empezar el combate. `chalk`: con Pizarra Llena, la tiza del combate anterior sigue escrita. */
export function startGadgetBattle(gear: DuelGear, carry: { chalk?: boolean } = {}): GadgetBattle {
  const chalk = carry.chalk === true && hasCombo(gear, 'pizarra-llena') && hasBig(gear, 'varita');
  return {
    specialDealt: false,
    trazo: chalk ? GADGET_FX.trazo.start : 0,
    goma: 'idle',
    shareUsed: false,
    parried: false,
    carded: false,
    drops: 0,
    fired: chalk ? ['pizarra-llena'] : [],
  };
}

/** Fase nueva del jefe o del Guardián: la carta especial vuelve a salir (una por fase). */
export function nextPhaseGadgets(state: GadgetBattle): GadgetBattle {
  return { ...state, specialDealt: false };
}

function fire(state: GadgetBattle, id: ComboId): GadgetBattle {
  return state.fired.includes(id) ? state : { ...state, fired: [...state.fired, id] };
}

// ---------------------------------------------------------------- carta especial de la Mano

/** El artilugio que va en la Mano (solo cabe uno). */
export function handGadget(gear: DuelGear): 'varita' | 'lupa' | 'tambor' | undefined {
  if (hasBig(gear, 'varita')) return 'varita';
  if (hasBig(gear, 'lupa')) return 'lupa';
  if (hasBig(gear, 'tambor')) return 'tambor';
  return undefined;
}

const CHALK_SKILLS: readonly SkillId[] = ['add-within-100-carry', 'add-within-20-carry', 'add-within-100-no-carry', 'add-within-20-no-carry', 'add-within-10'];
const LENS_SKILLS: readonly SkillId[] = ['compare-within-199', 'count-within-199', 'tens-units'];
const MULT_SKILLS: readonly SkillId[] = ['mult-8-9', 'mult-6-7', 'mult-3-4', 'mult-2-5-10'];
const SUB_SKILLS: readonly SkillId[] = ['sub-within-100-borrow', 'sub-within-20-borrow', 'sub-within-100-no-borrow', 'sub-within-20-no-borrow', 'sub-within-10'];
const DIV_SKILLS: readonly SkillId[] = ['div-remainder', 'div-tables', 'div-share'];
/** El tambor: las tablas, y también al revés (dividir por la tabla) cuando lo que aprende es dividir. */
const DRUM_SKILLS: readonly SkillId[] = ['div-tables', 'div-share', ...MULT_SKILLS];

/**
 * La habilidad que usa un artilugio: lo que aprende si es de su familia
 * (guion: «cuando se puede, el artilugio usa lo que aprende»); si no, la
 * más alta de su familia que ya domina; si no, la más alta que ha
 * practicado; si no, `fallback` (o ninguna).
 */
export function gadgetSkill(profile: MasteryProfile, family: readonly SkillId[], fallback?: SkillId): SkillId | undefined {
  const current = currentSkill(profile);
  if (family.includes(current)) return current;
  return family.find((s) => isMastered(profile[s])) ?? family.find((s) => profile[s].attempts > 0) ?? fallback;
}

/** De qué es la cuenta: lo que aprende si coincide; si no, un repaso. */
function slotFor(profile: MasteryProfile, skill: SkillId): Slot {
  return skill === currentSkill(profile) ? 'current' : 'review';
}

function operatorOf(skill: SkillId): Operator | undefined {
  const op = getSkill(skill).operator;
  return op === 'mixed' ? undefined : op;
}

/** La carta especial del artilugio de la Mano, o undefined si no lleva ninguno. */
export function specialCard(gear: DuelGear, profile: MasteryProfile, rng: Rng): Card | undefined {
  const hand = handGadget(gear);
  if (!hand) return undefined;
  const seed = exerciseSeed(rng);
  const make = (skill: SkillId, special: SpecialCard, power: number, operator: Operator | undefined): Card => ({
    skill,
    slot: slotFor(profile, skill),
    operator,
    icon: special,
    seed,
    format: cardExercise({ skill, seed }).format,
    special,
    power,
  });
  if (hand === 'varita') {
    const skill = gadgetSkill(profile, CHALK_SKILLS, 'add-within-20-carry') as SkillId;
    return make(skill, 'chalk', GADGET_FX.specialPower, operatorOf(skill));
  }
  if (hand === 'lupa') {
    const skill = gadgetSkill(profile, LENS_SKILLS, 'tens-units') as SkillId;
    // No es de ninguna operación: le da aunque se proteja y no cuenta la debilidad.
    return make(skill, 'lens', isShiny(gear, 'lupa') ? GADGET_FX.lensShinyPower : GADGET_FX.specialPower, undefined);
  }
  const skill = gadgetSkill(profile, DRUM_SKILLS, 'mult-2-5-10') as SkillId;
  // El tambor no pega como carta: da sus tres golpes (`drumBeats`). Sin operación: no lo para la guardia.
  return make(skill, 'drum', drumPower(gear) * 3, undefined);
}

/**
 * Pone la carta especial en el sitio de la segunda carta: la primera vez que
 * esa carta es un repaso o, como tarde, en el turno `GADGET_FX.specialLatestTurn`
 * (debate de la mochila, tema 3). Una vez por combate (por fase en el jefe).
 * Con habilidad obligada (prueba con nota, rato de clase) nunca.
 */
export function withSpecial(
  cards: readonly Card[],
  o: { gear: DuelGear; state: GadgetBattle; turn: number; forced: boolean; profile: MasteryProfile; rng: Rng },
): { cards: Card[]; state: GadgetBattle } {
  if (o.forced || o.state.specialDealt || cards.length < 2) return { cards: [...cards], state: o.state };
  const second = cards[1];
  if (!second || (second.slot !== 'review' && o.turn < GADGET_FX.specialLatestTurn)) return { cards: [...cards], state: o.state };
  const special = specialCard(o.gear, o.profile, o.rng);
  if (!special) return { cards: [...cards], state: o.state };
  return { cards: [cards[0] as Card, special], state: { ...o.state, specialDealt: true } };
}

/** Golpe de cada redoble del tambor. */
export function drumPower(gear: DuelGear): number {
  return isShiny(gear, 'tambor') ? GADGET_FX.drum.shiny : GADGET_FX.drum.normal;
}

/**
 * Los tres redobles del tambor: tres cuentas de la misma tabla con el otro
 * número seguido (7 × 3, 7 × 4, 7 × 5) o, si lo que aprende es dividir, la
 * tabla al revés (21 ÷ 7, 28 ÷ 7, 35 ÷ 7). Siempre los mismos con la misma
 * carta. Son cuentas de verdad de su habilidad (el servidor las corrige
 * igual), con el resultado como hueco. Si no hay tres seguidas, cuentas
 * cualesquiera de la habilidad.
 */
export function drumBeats(card: Pick<Card, 'skill' | 'seed' | 'slot'>, gear: DuelGear): ChainLink[] {
  const first = cardExercise(card);
  const div = first.operator === '/';
  const tables = MULT_TABLES[card.skill] ?? [];
  const table = div ? first.b : tables.includes(first.a) ? first.a : tables.includes(first.b) ? first.b : (tables[0] ?? 2);
  const otherOf = (ex: Exercise): number | undefined => {
    if (ex.hidden !== 'c' || ex.story !== undefined) return undefined;
    if (div) return ex.b === table ? ex.c : undefined;
    return ex.a === table ? ex.b : ex.b === table ? ex.a : undefined;
  };
  const rng = createRng(card.seed);
  // Una cuenta de cada «otro número» que sale con esta tabla, con su semilla.
  const found = new Map<number, number>();
  for (let n = 0; n < 1500 && found.size < 9; n += 1) {
    const seed = exerciseSeed(rng);
    const other = otherOf(cardExercise({ skill: card.skill, seed }));
    if (other !== undefined && !found.has(other)) found.set(other, seed);
  }
  // Tres seguidas, lo más cerca posible de la cuenta de la carta.
  const near = div ? first.c : first.a === table ? first.b : first.a;
  const start = [...found.keys()].filter((k) => found.has(k + 1) && found.has(k + 2)).sort((x, y) => Math.abs(x - near) - Math.abs(y - near) || x - y)[0];
  const power = drumPower(gear);
  return [0, 1, 2].map((i) => ({ skill: card.skill, slot: card.slot, seed: (start !== undefined ? found.get(start + i) : undefined) ?? exerciseSeed(rng), damage: power }));
}

/** Lo que se lee encima del tambor: «7 · 14 · ?» (los múltiplos de antes y el que toca). */
export function drumRhythm(beats: readonly ChainLink[], index: number): string {
  const shown = beats.slice(0, index).map((b) => cardExercise(b).c);
  return [...shown, '?'].join(' · ');
}

// ---------------------------------------------------------------- golpes

/**
 * Lo que suma la tiza a un golpe tuyo (carta, eslabón, redoble y, con la
 * varita reluciente, lo que devuelve el escudo), y el Trazo que queda: cada
 * golpe pega 2 más que el anterior, como mucho +10. Un golpe de 0 (la
 * criatura se protegía) no suma ni sube el Trazo.
 */
export function chalkBonus(state: GadgetBattle, gear: DuelGear, o: { damage: number; bounce?: boolean }): { bonus: number; state: GadgetBattle } {
  if (state.trazo <= 0 || o.damage <= 0 || !hasBig(gear, 'varita')) return { bonus: 0, state };
  if (o.bounce && !isShiny(gear, 'varita')) return { bonus: 0, state };
  const bonus = Math.min(GADGET_FX.trazo.max, state.trazo);
  return { bonus, state: { ...state, trazo: Math.min(GADGET_FX.trazo.max, state.trazo + GADGET_FX.trazo.step) } };
}

/** Acertar la carta de tiza escribe el Trazo (+2). Si ya estaba escrito, no cambia. */
export function writeChalk(state: GadgetBattle): GadgetBattle {
  return state.trazo > 0 ? state : { ...state, trazo: GADGET_FX.trazo.start };
}

/**
 * Lo que suman los pequeños de cartas a una carta acertada: la Pluma de Aina
 * (+4 a la primera carta del combate, si es a la primera) y la Tiza de
 * colores (+2 a la carta estrella). La primera carta se gasta acierte o no.
 */
export function cardBonus(state: GadgetBattle, gear: DuelGear, o: { firstTry: boolean; star: boolean; damage: number }): { bonus: number; state: GadgetBattle } {
  let bonus = 0;
  if (o.damage > 0 && o.firstTry && !state.carded && hasSmall(gear, 'pluma-aina')) bonus += GADGET_FX.firstCardBonus;
  if (o.damage > 0 && o.star && hasSmall(gear, 'tiza-colores')) bonus += GADGET_FX.starBonus;
  return { bonus, state: { ...state, carded: true } };
}

// ---------------------------------------------------------------- escudo

/** La cuenta del Escudo este turno: resta con la goma, reparto con el Paraguas (una vez), o lo que aprende. */
export type ShieldTwist = 'goma' | 'share' | undefined;

export function shieldTwist(state: GadgetBattle, gear: DuelGear, profile: MasteryProfile): { twist: ShieldTwist; skill: SkillId | undefined } {
  if (state.goma === 'armed' && hasBig(gear, 'goma')) return { twist: 'goma', skill: gadgetSkill(profile, SUB_SKILLS) };
  if (!state.shareUsed && hasBig(gear, 'paraguas')) {
    const skill = gadgetSkill(profile, DIV_SKILLS);
    if (skill) return { twist: 'share', skill };
  }
  return { twist: undefined, skill: undefined };
}

/** El Paraguas ya ha pedido su reparto. */
export function useShare(state: GadgetBattle): GadgetBattle {
  return { ...state, shareUsed: true };
}

/** Cómo para con lo que lleva: la Hebilla devuelve como a la primera si solo falló eligiendo. */
export function gearParry(parry: Parry, gear: DuelGear, o: { tries: number; chose: boolean }): Parry {
  if (parry.firstTry || !hasSmall(gear, 'hebilla') || !o.chose || o.tries > 1) return parry;
  return { ...parry, bounce: true };
}

/**
 * Casillas que llena una parada (en vez de las de `gestureGain`): 1 a la
 * primera; 2 con el Paraguas; con ayuda, 1 con el Paraguas reluciente; y la
 * primera parada del combate, al menos 1 con el Sacapuntas.
 */
export function parryGain(state: GadgetBattle, gear: DuelGear, o: { firstTry: boolean; base: number }): number {
  let gain = o.base;
  if (hasBig(gear, 'paraguas')) gain = o.firstTry ? 2 : isShiny(gear, 'paraguas') ? 1 : gain;
  if (!state.parried && hasSmall(gear, 'sacapuntas')) gain = Math.max(gain, 1);
  return gain;
}

/**
 * Tras una parada resuelta: gotas para el cubo (Aguacero, con el Chispómetro
 * lleno y a la primera) y la goma, si estaba lista, devuelve el corazón.
 */
export function afterParry(state: GadgetBattle, gear: DuelGear, o: { firstTry: boolean; meterFull: boolean }): { state: GadgetBattle; gomaHeal: boolean; restNext: boolean } {
  let next: GadgetBattle = { ...state, parried: true };
  if (o.firstTry && o.meterFull && hasCombo(gear, 'aguacero') && next.drops < GADGET_FX.drops) next = fire({ ...next, drops: next.drops + 1 }, 'aguacero');
  const gomaHeal = state.goma === 'armed' && hasBig(gear, 'goma');
  if (gomaHeal) next = { ...next, goma: 'spent' };
  const restNext = gomaHeal && hasCombo(gear, 'borron-cuenta-nueva');
  if (restNext) next = fire(next, 'borron-cuenta-nueva');
  return { state: next, gomaHeal, restNext };
}

/**
 * Lo que devuelve el escudo con lo que lleva: el Remache suma 1 y la tiza
 * reluciente suma su Trazo. Solo si ya devolvía algo.
 */
export function gearBounce(act: CreatureAction, state: GadgetBattle, gear: DuelGear): { bounce: number; state: GadgetBattle } {
  if (act.bounce <= 0) return { bounce: 0, state };
  const rivet = hasSmall(gear, 'remache') ? GADGET_FX.rivetBonus : 0;
  const chalk = chalkBonus(state, gear, { damage: act.bounce, bounce: true });
  return { bounce: act.bounce + rivet + chalk.bonus, state: chalk.state };
}

/** Con 1 corazón, parar a la primera un golpe cura 1 (Botón de la abuela Tecla), dentro del tope. */
export function buttonHeal(gear: DuelGear, o: { hearts: number; firstTry: boolean; blocked: boolean }): boolean {
  return hasSmall(gear, 'boton-tecla') && o.hearts === 1 && o.firstTry && o.blocked;
}

/**
 * Se pierden corazones: la primera vez en el combate, la goma se prepara
 * para el turno siguiente (si fue 1; con la goma reluciente, también tras
 * un golpe fuerte). Después ya no vuelve.
 */
export function afterHeartsLost(state: GadgetBattle, gear: DuelGear, lost: number): GadgetBattle {
  if (lost <= 0 || state.goma !== 'idle') return state;
  if (!hasBig(gear, 'goma')) return { ...state, goma: 'spent' };
  return { ...state, goma: lost === 1 || isShiny(gear, 'goma') ? 'armed' : 'spent' };
}

/** La goma solo dura un turno: si no se ha usado, se gasta al acabar. */
export function endTurnGear(state: GadgetBattle, gomaWasArmed: boolean): GadgetBattle {
  return gomaWasArmed && state.goma === 'armed' ? { ...state, goma: 'spent' } : state;
}

// ---------------------------------------------------------------- Cadena

/** Golpe de un eslabón con lo que lleva: con el Cubo de Remo, con ayuda pega entero. */
export function gearLinkDamage(link: ChainLink, o: { solved: boolean; helped: boolean }, gear: DuelGear): number {
  if (!o.solved) return 0;
  return o.helped && !hasSmall(gear, 'cubo-remo') ? Math.ceil(link.damage / 2) : link.damage;
}

/** Eslabones de gota (Aguacero): un reparto de repaso (o lo que aprende) que pega 5 cada uno. Vacía el cubo. */
export function dropLinks(state: GadgetBattle, profile: MasteryProfile, rng: Rng): { links: ChainLink[]; state: GadgetBattle } {
  if (state.drops <= 0) return { links: [], state };
  const skill = gadgetSkill(profile, DIV_SKILLS) ?? currentSkill(profile);
  const slot = slotFor(profile, skill);
  const links = Array.from({ length: state.drops }, () => ({ skill, slot, seed: exerciseSeed(rng), damage: GADGET_FX.dropPower }));
  return { links, state: { ...state, drops: 0 } };
}

/** Turnos que aturde la Cadena: 1, o 2 con el Eslabón de hierro (el tope de turnos sin actuar sigue mandando). */
export function chainStun(gear: DuelGear): number {
  return hasSmall(gear, 'eslabon-hierro') ? GADGET_FX.ironStun : 1;
}

/** Casilla que devuelve el Nudo de marinero al soltar la Cadena mientras la criatura carga. */
export function knotRefund(gear: DuelGear, intent: IntentId): number {
  return hasSmall(gear, 'nudo-marinero') && (intent === 'charge' || intent === 'smash') ? 1 : 0;
}

// ---------------------------------------------------------------- rescate y final

/** Con cuánta vida se puede rescatar: el 25 %, o el 30 % con la Red de mimbre. */
export function rescueRatio(gear: DuelGear): number {
  return hasSmall(gear, 'red-mimbre') ? GADGET_FX.netRatio : RESCUE_HP_RATIO;
}

/** Casillas al rescatar (Lazo de Olivia). */
export function rescueGain(gear: DuelGear): number {
  return hasSmall(gear, 'lazo-olivia') ? 1 : 0;
}

/**
 * Al acabar el combate: la Esponja de Aina llena 1 casilla si se gana sin
 * perder corazones, y con Pizarra Llena la tiza sigue escrita para el
 * siguiente (si quedaba algo escrito).
 */
export function endBattleGear(state: GadgetBattle, gear: DuelGear, o: { won: boolean; lostHeart: boolean }): { meterGain: number; chalk: boolean } {
  const meterGain = o.won && !o.lostHeart && hasSmall(gear, 'esponja-aina') ? 1 : 0;
  const chalk = hasCombo(gear, 'pizarra-llena') && hasBig(gear, 'varita') && state.trazo > 0;
  return { meterGain, chalk };
}

/** Topes que no cambian con ningún equipo (para los tests y el cartel de la mochila). */
export const GADGET_CAPS = { healPerBattle: 1, maxIdle: DUEL.maxIdle, trazo: GADGET_FX.trazo.max } as const;
