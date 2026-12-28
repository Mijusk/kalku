import { createRng, pickSkill, type MasteryProfile, type Rng, type SkillId, type Slot } from '@kalku/exercises';
import { exerciseSeed } from './duel.js';
import type { Band } from './story/scenes.js';

/**
 * El Corro / La Rotllana: la arena de batallas (debate del 28 dic 2026,
 * `debate-online-clase/debate.md`). Dos personas y un suelo de losas.
 *
 * - Cada una tiene 6 gestos: 2 Escudos, 2 Cartas y 2 Cadenas. Los que le
 *   quedan al otro **se ven siempre**: ahí se piensa.
 * - 4 rondas. En cada una se elige en secreto, se hace una cuenta (cada uno
 *   de su nivel) y los gestos se enseñan a la vez.
 * - Se pintan **siempre** 2 losas, también si se falla o ayuda Uni: así nadie
 *   ve quién no supo (reglas 2 y 3). Si tu gesto gana al suyo, 2 más. La
 *   última ronda vale doble.
 * - Escudo para Cartas, Cartas corta Cadena, Cadena rompe Escudo.
 * - Entrenar se nota: 5 cuentas de lo que aprendes, con ayuda o sin ella, dan
 *   **una Lupa**: una vez por duelo, y nunca en la última ronda, tacha un
 *   gesto que el otro no ha elegido. No caduca ni se acumula.
 * - Sin reloj. Artilugios, castillos y nivel no cuentan (`CorroState` no
 *   tiene dónde ponerlos).
 *
 * Todo son funciones puras con semilla: valen igual para jugar contra Nora,
 * para dos en un aparato y, más adelante, para el servidor. `corroView` es lo
 * único que puede ver el rival.
 */
export const CORRO = {
  rounds: 4,
  /** Gestos de cada tipo al empezar. */
  each: 2,
  tiles: { always: 2, win: 2 },
  /** Lo que multiplica la última ronda. */
  last: 2,
  /** Cuentas de lo que aprendes que dan una Lupa. */
  lensAt: 5,
  /** Desde qué curso (en 1.º y 2.º se juega juntos contra una criatura). */
  fromGrade: 3,
  /** Duelos al día: con el mismo rival y en total. Irse gasta uno. */
  perRival: 3,
  perDay: 5,
  /** Derrotas seguidas con el mismo rival tras las que se propone otra cosa. */
  consoleAfter: 2,
} as const;

export const CORRO_GESTURES = ['shield', 'card', 'chain'] as const;
export type CorroGesture = (typeof CORRO_GESTURES)[number];
export type CorroSeat = 0 | 1;
/** Cuántos gestos quedan de cada tipo. */
export type CorroHand = Readonly<Record<CorroGesture, number>>;

/** A quién gana cada gesto. */
const BEATS: Readonly<Record<CorroGesture, CorroGesture>> = { shield: 'card', card: 'chain', chain: 'shield' };

export function corroBeats(a: CorroGesture, b: CorroGesture): boolean {
  return BEATS[a] === b;
}

/** El gesto que gana a este. */
export function corroCounter(g: CorroGesture): CorroGesture {
  return CORRO_GESTURES.find((x) => BEATS[x] === g) as CorroGesture;
}

/** Lo que pasó en una ronda, ya a la vista de los dos. */
export interface CorroRound {
  picks: readonly [CorroGesture, CorroGesture];
  /** Quién ganó el gesto (sin dato: el mismo gesto, nadie). */
  winner: CorroSeat | undefined;
  /** Losas pintadas por cada uno en esta ronda. */
  tiles: readonly [number, number];
}

export interface CorroState {
  /** Ronda de ahora, desde 0. Al acabar vale `CORRO.rounds`. */
  round: number;
  /** Quién elige primero en la ronda de ahora si comparten aparato. */
  first: CorroSeat;
  hands: readonly [CorroHand, CorroHand];
  /** Lo elegido en secreto en esta ronda. */
  picks: readonly [CorroGesture | undefined, CorroGesture | undefined];
  /** ¿Ha acabado ya su cuenta de esta ronda? (bien, con ayuda o viendo cómo se hace: da igual). */
  ready: readonly [boolean, boolean];
  /** Lupas por gastar en este duelo. */
  lens: readonly [boolean, boolean];
  /** El gesto que la Lupa le ha tachado al rival en esta ronda (lo ve quien la usa). */
  crossed: readonly [CorroGesture | undefined, CorroGesture | undefined];
  tiles: readonly [number, number];
  history: readonly CorroRound[];
}

export function corroOther(seat: CorroSeat): CorroSeat {
  return seat === 0 ? 1 : 0;
}

function put<T>(pair: readonly [T, T], seat: CorroSeat, value: T): readonly [T, T] {
  return seat === 0 ? [value, pair[1]] : [pair[0], value];
}

const FULL_HAND: CorroHand = { shield: CORRO.each, card: CORRO.each, chain: CORRO.each };

/**
 * Un duelo nuevo. `first`: quién elige primero en la primera ronda (luego se
 * alternan). Para que la Lupa sirva más, si solo la tiene uno empieza el otro.
 */
export function startCorro(o: { lens?: readonly [boolean, boolean]; first?: CorroSeat } = {}): CorroState {
  const lens = o.lens ?? [false, false];
  const first = lens[0] !== lens[1] ? (lens[0] ? 1 : 0) : (o.first ?? 0);
  return { round: 0, first, hands: [FULL_HAND, FULL_HAND], picks: [undefined, undefined], ready: [false, false], lens, crossed: [undefined, undefined], tiles: [0, 0], history: [] };
}

export function corroDone(state: CorroState): boolean {
  return state.round >= CORRO.rounds;
}

export function corroLastRound(state: CorroState): boolean {
  return state.round === CORRO.rounds - 1;
}

/** Los gestos que aún se pueden elegir. */
export function corroOptions(hand: CorroHand): CorroGesture[] {
  return CORRO_GESTURES.filter((g) => hand[g] > 0);
}

/** Elige en secreto. Se puede cambiar hasta acabar la cuenta. Lo que no queda, no se puede elegir. */
export function pickCorro(state: CorroState, seat: CorroSeat, gesture: CorroGesture): CorroState {
  if (corroDone(state) || state.ready[seat] || state.hands[seat][gesture] <= 0) return state;
  return { ...state, picks: put(state.picks, seat, gesture) };
}

/**
 * Los gestos que la Lupa podría tachar: los que el rival aún tiene y no ha
 * elegido. Vacío si no se puede usar (gastada, última ronda, el rival no ha
 * elegido aún o la cuenta ya está hecha).
 */
export function lensTargets(state: CorroState, seat: CorroSeat): CorroGesture[] {
  const rival = corroOther(seat);
  const pick = state.picks[rival];
  if (corroDone(state) || corroLastRound(state) || !state.lens[seat] || state.ready[seat] || pick === undefined) return [];
  return corroOptions(state.hands[rival]).filter((g) => g !== pick);
}

/** Gasta la Lupa: tacha uno de los gestos que el rival no ha elegido. */
export function useCorroLens(state: CorroState, seat: CorroSeat, rng: Rng): CorroState {
  const targets = lensTargets(state, seat);
  if (targets.length === 0) return state;
  return { ...state, lens: put(state.lens, seat, false), crossed: put(state.crossed, seat, rng.pick(targets)) };
}

/** Ha acabado su cuenta. No se dice cómo ha ido: no cambia nada del duelo. */
export function readyCorro(state: CorroState, seat: CorroSeat): CorroState {
  if (corroDone(state) || state.picks[seat] === undefined) return state;
  return { ...state, ready: put(state.ready, seat, true) };
}

/** Los gestos se enseñan a la vez y se pintan las losas. Si falta alguien, no pasa nada. */
export function revealCorro(state: CorroState): CorroState {
  const [a, b] = state.picks;
  if (corroDone(state) || a === undefined || b === undefined || !state.ready[0] || !state.ready[1]) return state;
  const winner: CorroSeat | undefined = corroBeats(a, b) ? 0 : corroBeats(b, a) ? 1 : undefined;
  const times = corroLastRound(state) ? CORRO.last : 1;
  const painted = (seat: CorroSeat): number => (CORRO.tiles.always + (winner === seat ? CORRO.tiles.win : 0)) * times;
  const tiles: [number, number] = [painted(0), painted(1)];
  const spend = (hand: CorroHand, g: CorroGesture): CorroHand => ({ ...hand, [g]: hand[g] - 1 });
  return {
    ...state,
    round: state.round + 1,
    first: corroOther(state.first),
    hands: [spend(state.hands[0], a), spend(state.hands[1], b)],
    picks: [undefined, undefined],
    ready: [false, false],
    crossed: [undefined, undefined],
    tiles: [state.tiles[0] + tiles[0], state.tiles[1] + tiles[1]],
    history: [...state.history, { picks: [a, b], winner, tiles }],
  };
}

/** Quién ha pintado más al acabar; `tie`, tablas (celebran los dos). */
export function corroWinner(state: CorroState): CorroSeat | 'tie' | undefined {
  if (!corroDone(state)) return undefined;
  const [a, b] = state.tiles;
  return a === b ? 'tie' : a > b ? 0 : 1;
}

/** Las losas que puede haber pintadas al acabar, como mucho (para que el suelo tenga sitio de sobra). */
export const CORRO_MAX_TILES = (CORRO.rounds - 1 + CORRO.last) * (CORRO.tiles.always * 2 + CORRO.tiles.win);

/**
 * Lo que `seat` puede saber del otro: los gestos que le quedan y sus losas, y
 * nada más. Ni si ha elegido, ni si ha acabado, ni cómo le ha ido la cuenta.
 */
export interface CorroRivalView {
  hand: CorroHand;
  tiles: number;
  crossed: CorroGesture | undefined;
}

export function corroView(state: CorroState, seat: CorroSeat): CorroRivalView {
  const rival = corroOther(seat);
  return { hand: state.hands[rival], tiles: state.tiles[rival], crossed: state.crossed[seat] };
}

/** La ronda que más separó las losas (si hay varias iguales, la última). Sin dato si nadie ganó un gesto. */
export function corroKeyRound(state: Pick<CorroState, 'history'>, seat?: CorroSeat): CorroRound | undefined {
  let best: CorroRound | undefined;
  const gap = (r: CorroRound): number => Math.abs(r.tiles[0] - r.tiles[1]);
  for (const r of state.history) {
    if (r.winner === undefined || (seat !== undefined && r.winner !== seat)) continue;
    if (!best || gap(r) >= gap(best)) best = r;
  }
  return best;
}

// ---------------------------------------------------------------- la cuenta

/** La cuenta de una ronda: de su nivel, con la mezcla 60/25/15 de siempre. */
export interface CorroSum {
  skill: SkillId;
  slot: Slot;
  seed: number;
}

export function corroSum(profile: MasteryProfile, rng: Rng): CorroSum {
  const { skill, slot } = pickSkill(profile, rng);
  return { skill, slot, seed: exerciseSeed(rng) };
}

// ---------------------------------------------------------------- Nora

/**
 * Cómo juega Nora hoy. No ve lo que ha elegido el niño y no calcula mejor que
 * él: tiene una costumbre, la misma todo el día, y casi siempre la sigue. Así
 * mirar cómo juega sirve de algo («siempre abre con Escudo»).
 */
export const NORA_HABITS = ['keep-shield', 'keep-card', 'keep-chain', 'copycat', 'never-twice'] as const;
export type NoraHabit = (typeof NORA_HABITS)[number];

/** De cada 100 jugadas, cuántas sigue su costumbre. */
export const NORA_FOLLOWS = 0.8;

/** La costumbre del día: igual para todos con la misma fecha. */
export function noraHabit(daySeed: number): NoraHabit {
  return createRng(daySeed).pick(NORA_HABITS);
}

const KEEPS: Partial<Record<NoraHabit, CorroGesture>> = { 'keep-shield': 'shield', 'keep-card': 'card', 'keep-chain': 'chain' };

/** Los gestos que le pide su costumbre en esta ronda (vacío si no le quedan). Solo mira lo que está a la vista de los dos. */
function habitOptions(state: CorroState, seat: CorroSeat, habit: NoraHabit): CorroGesture[] {
  const options = corroOptions(state.hands[seat]);
  const last = state.history.at(-1);
  const kept = KEEPS[habit];
  // Guarda ese gesto para las dos últimas rondas.
  if (kept !== undefined) return state.round >= CORRO.rounds - CORRO.each ? options.filter((g) => g === kept) : options.filter((g) => g !== kept);
  if (last === undefined) return [];
  // Saca lo que acabas de sacar tú, o nunca repite lo que acaba de sacar ella.
  return habit === 'copycat' ? options.filter((g) => g === last.picks[corroOther(seat)]) : options.filter((g) => g !== last.picks[seat]);
}

export function noraPick(state: CorroState, seat: CorroSeat, habit: NoraHabit, rng: Rng): CorroGesture {
  const hand = state.hands[seat];
  const wanted = habitOptions(state, seat, habit);
  const from = wanted.length > 0 && rng.chance(NORA_FOLLOWS) ? wanted : corroOptions(hand);
  return rng.pick(from.flatMap((g) => Array.from({ length: hand[g] }, () => g)));
}

// ---------------------------------------------------------------- entrenar, límites y lo guardado

/** Lo entrenado para la Lupa: es de cada jugador. */
export interface CorroTraining {
  /** Cuentas de lo que aprende hechas para la próxima Lupa (0 a 4). */
  training: number;
  lens: boolean;
}

/** Lo del Corro que se guarda **solo en el aparato**. Ni derrotas ni marcadores: no hay dónde ponerlos. */
export interface CorroSaved extends CorroTraining {
  /** Duelos empezados hoy con cada rival (`nora`, `invitado` o el id del compañero guardado). */
  day: string;
  duels: Readonly<Record<string, number>>;
}

export const NEW_TRAINING: CorroTraining = { training: 0, lens: false };
export const NEW_CORRO: CorroSaved = { ...NEW_TRAINING, day: '', duels: {} };

/** Una cuenta de lo que aprende, bien hecha con o sin ayuda. Con la Lupa ya ganada no se acumula. */
export function trainCorro<T extends CorroTraining>(saved: T): { saved: T; earned: boolean } {
  if (saved.lens) return { saved, earned: false };
  const training = saved.training + 1;
  if (training < CORRO.lensAt) return { saved: { ...saved, training }, earned: false };
  return { saved: { ...saved, training: 0, lens: true }, earned: true };
}

export function duelsToday(saved: CorroSaved, day: string): Readonly<Record<string, number>> {
  return saved.day === day ? saved.duels : {};
}

/** Cuántos duelos le quedan hoy con ese rival (o en total, lo que sea menos). */
export function duelsLeft(saved: CorroSaved, day: string, rival: string): number {
  const today = duelsToday(saved, day);
  const total = Object.values(today).reduce((sum, n) => sum + n, 0);
  return Math.max(0, Math.min(CORRO.perRival - (today[rival] ?? 0), CORRO.perDay - total));
}

/** La Lupa se gasta al usarla, no al empezar: si no hace falta, se queda para otro duelo. */
export function spendCorroLens<T extends CorroTraining>(saved: T): T {
  return { ...saved, lens: false };
}

/** Empieza un duelo: gasta uno de los de hoy (aunque luego se vaya). */
export function enterCorro(saved: CorroSaved, day: string, rival: string): CorroSaved {
  const today = duelsToday(saved, day);
  return { ...saved, day, duels: { ...today, [rival]: (today[rival] ?? 0) + 1 } };
}

/** Lee lo entrenado sin fiarse. */
export function parseTraining(raw: unknown): CorroTraining {
  if (typeof raw !== 'object' || raw === null) return NEW_TRAINING;
  const { training, lens } = raw as Record<string, unknown>;
  if (lens === true) return { training: 0, lens: true };
  return { training: typeof training === 'number' && Number.isInteger(training) ? Math.min(CORRO.lensAt - 1, Math.max(0, training)) : 0, lens: false };
}

/** Lee lo guardado sin fiarse: lo raro se queda como nuevo. */
export function parseCorro(raw: unknown): CorroSaved {
  if (typeof raw !== 'object' || raw === null) return NEW_CORRO;
  const r = raw as Record<string, unknown>;
  const day = typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) ? r.day : '';
  const duels: Record<string, number> = {};
  if (day !== '' && typeof r.duels === 'object' && r.duels !== null) {
    for (const [id, n] of Object.entries(r.duels)) {
      if (id.length > 0 && id.length <= 64 && typeof n === 'number' && Number.isInteger(n) && n > 0) duels[id] = Math.min(n, CORRO.perDay);
    }
  }
  return { ...parseTraining(raw), day, duels };
}

/** ¿Puede jugar al Corro? Desde 3.º (sin curso dicho, si la historia es la de 8 a 12). */
export function corroForGrade(grade: number | null, band: Band = 'young'): boolean {
  return grade === null ? band === 'older' : grade >= CORRO.fromGrade;
}
