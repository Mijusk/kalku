import {
  corroDone,
  corroLastRound,
  corroOther,
  pickCorro,
  readyCorro,
  revealCorro,
  startCorro,
  useCorroLens,
  type CorroGesture,
  type CorroRound,
  type CorroSeat,
  type CorroState,
} from '@kalku/content/corro';
import type { Rng } from '@kalku/exercises';
import type { DuelOver, DuelTurn, DuelView, MateLook } from './protocol.js';

/** Uno de los dos, como se le veía al empezar (por si luego se va de la sala). */
export interface Duelist {
  readonly id: number;
  readonly nick: string;
  readonly banner: number;
  readonly look: MateLook;
}

/**
 * Un duelo del Corro entre dos aparatos. Las reglas son las de siempre
 * (`corro.ts`); aquí solo se decide qué le toca a cada uno y **qué puede
 * saber**. La sala lo lleva: cada aparato manda su gesto y «ya está», y
 * recibe su vista.
 *
 * Lo que nunca sale en una vista: el gesto del otro antes de enseñarlos a la
 * vez, si ha elegido, si ha acabado su cuenta ni cómo le ha ido. La cuenta se
 * hace en el aparato y a la sala solo llega que ya está hecha, haya salido
 * bien, con Uni o viendo cómo se hace.
 *
 * La Lupa se pide junto con el gesto: así el que espera a que el otro elija ya
 * ha elegido, y dos Lupas a la vez no se quedan esperándose. Mira cuando los
 * dos tienen gesto; el que la usa puede cambiar el suyo. Si la piden los dos,
 * mira una (se turnan) y la otra se guarda: si no, la primera mentiría cuando
 * el otro cambiase.
 */
export class Duel {
  over: DuelOver | undefined;
  /** Quién ha pedido la revancha. */
  readonly again: [boolean, boolean] = [false, false];
  private state: CorroState;
  private readonly wants: [boolean, boolean] = [false, false];
  /** La Lupa ya ha mirado: vuelve a elegir. */
  private readonly repick: [boolean, boolean] = [false, false];
  /** Su Lupa no ha podido mirar en esta ronda: se la guarda. */
  private readonly kept: [boolean, boolean] = [false, false];

  constructor(
    /** Distinto en cada duelo. */
    readonly n: number,
    readonly players: readonly [Duelist, Duelist],
    private readonly rng: Rng,
  ) {
    this.state = startCorro({ lens: [true, true], first: rng.chance(0.5) ? 0 : 1 });
  }

  seatOf(id: number): CorroSeat {
    return this.players[0].id === id ? 0 : 1;
  }

  rivalOf(id: number): number {
    return this.players[corroOther(this.seatOf(id))].id;
  }

  turn(seat: CorroSeat): DuelTurn {
    if (this.over !== undefined) return 'end';
    if (this.state.picks[seat] === undefined || this.repick[seat]) return 'choose';
    if (this.wants[seat]) return 'look';
    return this.state.ready[seat] ? 'wait' : 'sum';
  }

  /** Elige gesto. `again`: es el cambio tras la Lupa (un mensaje repetido del primero no lo gasta). Devuelve si ha valido. */
  pick(seat: CorroSeat, m: { round: number; gesture: CorroGesture; lens: boolean; again: boolean }): boolean {
    if (m.round !== this.state.round || this.turn(seat) !== 'choose' || m.again !== this.repick[seat]) return false;
    const next = pickCorro(this.state, seat, m.gesture);
    if (next === this.state) return false;
    this.state = next;
    if (this.repick[seat]) this.repick[seat] = false;
    else this.wants[seat] = m.lens && this.state.lens[seat] && !corroLastRound(this.state);
    this.look();
    return true;
  }

  /** Con los dos gestos elegidos, la Lupa mira. */
  private look(): void {
    if (this.state.picks.includes(undefined)) return;
    if (this.wants[0] && this.wants[1]) {
      const waits = corroOther(this.state.first);
      this.wants[waits] = false;
      this.kept[waits] = true;
    }
    for (const seat of [0, 1] as const) {
      if (!this.wants[seat]) continue;
      this.wants[seat] = false;
      this.state = useCorroLens(this.state, seat, this.rng);
      this.repick[seat] = this.state.crossed[seat] !== undefined;
    }
  }

  /** Ha acabado su cuenta, como sea. Si es el segundo, se enseñan los gestos. */
  ready(seat: CorroSeat, round: number): boolean {
    if (round !== this.state.round || this.turn(seat) !== 'sum') return false;
    this.state = revealCorro(readyCorro(this.state, seat));
    if (this.state.round !== round) this.kept.fill(false);
    if (corroDone(this.state)) this.over = 'done';
    return true;
  }

  /** Lo que ve `id`. Siempre desde su lado: él es el primero de cada pareja. */
  view(id: number, more: Pick<DuelView, 'left' | 'away' | 'gone'>): DuelView {
    const seat = this.seatOf(id);
    const other = corroOther(seat);
    const s = this.state;
    const mine = <T>(pair: readonly [T, T]): readonly [T, T] => [pair[seat], pair[other]];
    const round = (r: CorroRound): CorroRound => ({
      picks: mine(r.picks),
      winner: r.winner === undefined ? undefined : r.winner === seat ? 0 : 1,
      tiles: mine(r.tiles),
    });
    const pick = s.picks[seat];
    const crossed = s.crossed[seat];
    const { nick, banner, look } = this.players[other];
    return {
      t: 'duel',
      n: this.n,
      rival: { nick, banner, look },
      turn: this.turn(seat),
      round: s.round,
      hands: mine(s.hands),
      tiles: mine(s.tiles),
      history: s.history.map(round),
      lens: s.lens[seat],
      ...(pick === undefined ? {} : { pick }),
      ...(crossed === undefined ? {} : { crossed }),
      ...(this.kept[seat] ? { kept: true } : {}),
      ...(this.over === undefined ? {} : { over: this.over }),
      ...(this.again.includes(true) ? { again: mine(this.again) } : {}),
      ...more,
    };
  }
}
