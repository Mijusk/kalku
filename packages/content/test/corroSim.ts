import { applyAnswer, createRng, type MasteryProfile, type Rng } from '@kalku/exercises';
import {
  CORRO_GESTURES,
  corroBeats,
  corroDone,
  corroLastRound,
  corroOptions,
  corroOther,
  corroSum,
  corroView,
  corroWinner,
  lensTargets,
  noraPick,
  pickCorro,
  readyCorro,
  revealCorro,
  startCorro,
  useCorroLens,
  type CorroGesture,
  type CorroHand,
  type CorroSeat,
  type CorroState,
  type NoraHabit,
} from '../src/index.js';

/**
 * Jugadores simulados del Corro, con las mismas funciones que el juego. No
 * son niños: sirven para ver que las reglas no premian a quien acierta más.
 */
export interface CorroPlayer {
  /** Probabilidad de acertar cada cuenta a la primera. */
  accuracy: number;
  /** De cada ronda, con qué probabilidad mira lo que le queda al otro y saca lo que más le conviene. Si no, al azar. */
  reads: number;
  profile: MasteryProfile;
  /** Nora: juega con su costumbre en vez de con `reads`. */
  habit?: NoraHabit;
  /** Conoce la costumbre de Nora y cuenta con ella. */
  knows?: NoraHabit;
  /** Un orden fijo de gestos (para buscar trucos que ganen siempre). */
  order?: readonly CorroGesture[];
}

/** Lo que gana de media cada gesto contra uno al azar de los que le quedan al otro (sin el tachado). */
export function gestureEdge(g: CorroGesture, rival: CorroHand, crossed?: CorroGesture): number {
  let total = 0;
  let edge = 0;
  for (const other of CORRO_GESTURES) {
    const n = other === crossed ? 0 : rival[other];
    total += n;
    if (corroBeats(g, other)) edge += n;
    else if (corroBeats(other, g)) edge -= n;
  }
  return total === 0 ? 0 : edge / total;
}

function choose(state: CorroState, seat: CorroSeat, player: CorroPlayer, rng: Rng): CorroGesture {
  const options = corroOptions(state.hands[seat]);
  if (player.habit) return noraPick(state, seat, player.habit, rng);
  const planned = player.order?.[state.round];
  if (planned !== undefined && options.includes(planned)) return planned;
  if (player.knows) {
    // Imagina muchas veces lo que sacaría Nora y elige lo que mejor le va.
    const rivalSeat = corroOther(seat);
    const hand = { shield: 0, card: 0, chain: 0 };
    for (let i = 0; i < 40; i += 1) hand[noraPick(state, rivalSeat, player.knows, rng)] += 1;
    return best(options, (g) => gestureEdge(g, hand), rng);
  }
  // Quien gasta la Lupa siempre mira lo que le dice.
  const looks = corroView(state, seat).crossed !== undefined || rng.chance(player.reads);
  if (!looks) return rng.pick(CORRO_GESTURES.flatMap((g) => Array.from({ length: state.hands[seat][g] }, () => g)));
  const view = corroView(state, seat);
  return best(options, (g) => gestureEdge(g, view.hand, view.crossed), rng);
}

function best(options: readonly CorroGesture[], value: (g: CorroGesture) => number, rng: Rng): CorroGesture {
  const scored = options.map((g) => ({ g, v: value(g) }));
  const top = Math.max(...scored.map((s) => s.v));
  return rng.pick(scored.filter((s) => s.v > top - 1e-9)).g;
}

export interface CorroSimResult {
  winner: CorroSeat | 'tie';
  tiles: readonly [number, number];
  /** ¿Cambió quién iba ganando en algún momento? */
  swung: boolean;
  /** Cuentas acertadas a la primera de cada uno. */
  firstTry: [number, number];
  state: CorroState;
}

export function playCorro(players: readonly [CorroPlayer, CorroPlayer], seed: number, o: { lens?: readonly [boolean, boolean] } = {}): CorroSimResult {
  const rng = createRng(seed);
  let state = startCorro({ ...o, first: rng.chance(0.5) ? 1 : 0 });
  const profiles: [MasteryProfile, MasteryProfile] = [players[0].profile, players[1].profile];
  const firstTry: [number, number] = [0, 0];
  const leaders: number[] = [];
  while (!corroDone(state)) {
    // Contra Nora, ella ya ha elegido siempre; entre dos, quien toque.
    const order: CorroSeat[] = players[1].habit ? [1, 0] : [state.first, corroOther(state.first)];
    for (const seat of order) {
      const player = players[seat];
      // La Lupa, en cuanto sirva de verdad: en la penúltima ronda, o antes con un poco de azar.
      if (lensTargets(state, seat).length > 0 && (state.round === 2 || rng.chance(0.5))) state = useCorroLens(state, seat, rng);
      state = pickCorro(state, seat, choose(state, seat, player, rng));
      // La cuenta, con el motor de verdad: su resultado cambia el dominio, nunca el duelo.
      const sum = corroSum(profiles[seat], rng);
      const correct = rng.chance(player.accuracy);
      if (correct) firstTry[seat] += 1;
      profiles[seat] = applyAnswer(profiles[seat], sum.skill, { correct, helped: false, slot: sum.slot });
      state = readyCorro(state, seat);
    }
    const last = corroLastRound(state);
    state = revealCorro(state);
    leaders.push(Math.sign(state.tiles[0] - state.tiles[1]));
    if (last && !corroDone(state)) throw new Error('El Corro tiene que acabar en la última ronda');
  }
  const led = leaders.filter((x) => x !== 0);
  return { winner: corroWinner(state) as CorroSeat | 'tie', tiles: state.tiles, swung: led.some((x, i) => i > 0 && x !== led[i - 1]), firstTry, state };
}

/** De cada 100 duelos: ganados por el primero, empatados y ganados por el segundo. */
export function corroRates(players: readonly [CorroPlayer, CorroPlayer], n: number, o: { lens?: readonly [boolean, boolean]; seed?: number } = {}): { win: number; tie: number; lose: number; swung: number } {
  const count = { win: 0, tie: 0, lose: 0, swung: 0 };
  for (let i = 0; i < n; i += 1) {
    const r = playCorro(players, (o.seed ?? 1) * 1_000_003 + i, o);
    if (r.winner === 'tie') count.tie += 1;
    else if (r.winner === 0) count.win += 1;
    else count.lose += 1;
    if (r.swung) count.swung += 1;
  }
  const pct = (x: number): number => Math.round((x / n) * 1000) / 10;
  return { win: pct(count.win), tie: pct(count.tie), lose: pct(count.lose), swung: pct(count.swung) };
}
