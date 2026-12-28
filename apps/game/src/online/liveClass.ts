import {
  advance,
  createTrack,
  encodeSteps,
  pushMove,
  type ClientMessage,
  type DuelView,
  type Face,
  type Mate,
  type PhraseId,
  type RoomFlags,
  type ServerMessage,
  type Track,
  type TrackView,
} from '@kalku/online';
import type { CorroGesture } from '@kalku/content';
import type { Point } from '@kalku/world';

/**
 * «Mi clase en directo» vista desde el aparato de un niño: quién hay en el
 * mapa, por dónde va cada uno y qué ha dicho. No sabe de Phaser ni de por
 * dónde llegan los mensajes (`link.ts`), así que se puede probar sola, y vive
 * fuera de la escena del mapa: al volver de un combate la clase sigue ahí.
 */

/** Por donde van y vienen los mensajes: la clase simulada o el servidor. */
export interface ClassLink {
  send(message: ClientMessage): void;
  close(): void;
}

/** Cómo va la conexión: dentro, entrando (o volviendo a entrar) o la sala ha dicho que no. */
export type LinkStatus = 'on' | 'connecting' | 'refused';

/** Lo que se ve encima de alguien: una frase o una carita. */
export interface Speech {
  readonly phrase?: PhraseId;
  readonly face?: Face;
  readonly toYou: boolean;
  readonly until: number;
}

export interface LiveMate {
  mate: Mate;
  readonly track: Track;
  busy: boolean;
  speech: Speech | undefined;
}

/** Cuánto se ve una frase (ms). */
export const SPEECH_MS = 2500;
/** Cada cuánto se manda por dónde se va andando (ms). */
export const SEND_MS = 600;

export type LiveEvent =
  /** Han cambiado los permisos o la conexión. */
  | { t: 'flags' }
  | { t: 'said'; id: number; phrase: PhraseId; toYou: boolean }
  /** La sala no ha dejado pasar una frase. */
  | { t: 'wait'; what: 'say' | 'ask' | 'play' }
  /** Ha cambiado el duelo del Corro (o acaba de empezar uno). */
  | { t: 'duel' };

export class LiveClass {
  you = 0;
  nick = '';
  /** Número de mi banderín. */
  banner = 0;
  flags: RoomFlags = { open: false, frozen: false, phrases: false, corro: false };
  readonly mates = new Map<number, LiveMate>();
  /** Lo que he dicho yo (se ve encima de mi personaje). */
  speech: Speech | undefined;
  status: LinkStatus = 'on';
  /** El duelo en el que estoy, como lo ve la sala. */
  duel: DuelView | undefined;
  /** El último duelo del que he salido: si la sala aún me lo manda, es que no se enteró. */
  private quitted: number | undefined;
  private region: string | undefined;
  /** Dónde estoy, para volver a entrar si se corta la conexión. */
  private at: Point = { x: 0, y: 0 };
  private walk: { from: Point; path: Point[]; ms: number; since: number } | undefined;
  private busy = false;
  private readonly listeners = new Set<(event: LiveEvent) => void>();

  constructor(
    private readonly link: ClassLink,
    private readonly now: () => number,
    /** Los compañeros son inventados: se dice en pantalla. */
    readonly simulated = true,
  ) {}

  on(listener: (event: LiveEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close(): void {
    this.quit();
    this.listeners.clear();
    this.mates.clear();
    this.link.close();
  }

  // ------------------------------------------------------------ lo que llega

  receive(message: ServerMessage): void {
    const now = this.now();
    switch (message.t) {
      case 'welcome':
        this.you = message.you;
        this.nick = message.nick;
        this.banner = message.banner;
        this.setFlags(message.flags);
        // La sala no se acuerda de mi duelo (tardé demasiado en volver, o ha empezado de cero).
        if (message.resumed !== true) this.cutDuel();
        // Ya estaba en el mapa (acaba de conectar, o se cortó y ha vuelto): la sala no sabe dónde.
        if (this.region !== undefined) {
          this.link.send({ t: 'enter', region: this.region, x: this.at.x, y: this.at.y });
          if (this.busy) this.link.send({ t: 'busy', on: true });
        }
        return;
      case 'flags':
        this.setFlags(message.flags);
        return;
      case 'here':
        // Si ya se ha ido a otra región, esta lista llega tarde.
        if (message.region !== this.region) return;
        this.mates.clear();
        for (const m of message.mates) this.see(m);
        return;
      case 'duel':
        if (message.n === this.quitted) this.link.send({ t: 'quit' });
        else this.setDuel(message);
        return;
      case 'wait':
        this.emit({ t: 'wait', what: message.what });
        return;
      case 'tick':
        for (const id of message.left ?? []) this.mates.delete(id);
        for (const m of message.join ?? []) this.see(m);
        for (const [id, x, y, steps, ms] of message.move ?? []) {
          const mate = this.mates.get(id);
          if (mate) pushMove(mate.track, { x, y }, steps, ms);
        }
        for (const [id, on] of message.busy ?? []) {
          const mate = this.mates.get(id);
          if (mate) mate.busy = on === 1;
        }
        for (const [id, face] of message.face ?? []) {
          const mate = this.mates.get(id);
          if (mate) mate.speech = { face, toYou: false, until: now + SPEECH_MS };
        }
        for (const [id, phrase, toYou] of message.say ?? []) {
          const mate = this.mates.get(id);
          if (!mate) continue;
          mate.speech = { phrase, toYou: toYou === 1, until: now + SPEECH_MS };
          this.emit({ t: 'said', id, phrase, toYou: toYou === 1 });
        }
        return;
    }
  }

  /** El duelo ya no puede seguir. Si había acabado, se queda como estaba, sin revancha. */
  private cutDuel(): void {
    if (this.duel) this.setDuel({ ...this.duel, turn: 'end', over: this.duel.over ?? 'cut', left: 0, gone: true });
  }

  private setDuel(duel: DuelView): void {
    this.duel = duel;
    this.emit({ t: 'duel' });
  }

  private see(m: Mate): void {
    // Quien vuelve a entrar (o ya estaba) se coloca donde dice la sala.
    this.mates.set(m.id, { mate: m, track: createTrack({ x: m.x, y: m.y }), busy: m.busy === true, speech: undefined });
  }

  private setFlags(flags: RoomFlags): void {
    this.flags = flags;
    if (flags.frozen) this.walk = undefined;
    if (!flags.phrases) {
      this.speech = undefined;
      for (const m of this.mates.values()) m.speech = undefined;
    }
    this.emit({ t: 'flags' });
  }

  /** Cambia la conexión. Sin ella no se ve a nadie: mejor que ver muñecos parados. */
  setStatus(status: LinkStatus): void {
    this.status = status;
    if (status !== 'on') {
      this.walk = undefined;
      this.mates.clear();
      this.flags = { open: false, frozen: false, phrases: false, corro: false };
    }
    this.emit({ t: 'flags' });
    if (status === 'refused') this.cutDuel();
  }

  private emit(event: LiveEvent): void {
    for (const l of [...this.listeners]) l(event);
  }

  // ------------------------------------------------------------ lo que se manda

  /** Entra en el mapa de una región (o vuelve a él). */
  enter(region: string, at: Point): void {
    this.region = region;
    this.at = { ...at };
    this.walk = undefined;
    this.mates.clear();
    this.link.send({ t: 'enter', region, x: at.x, y: at.y });
    this.setBusy(false);
  }

  /** El personaje da un paso. Se juntan y se mandan cada `SEND_MS`. */
  step(from: Point, to: Point, ms: number): void {
    const w = this.walk;
    const last = w?.path.at(-1);
    if (w && last && (last.x !== from.x || last.y !== from.y || Math.abs(w.ms - ms) > 15)) this.flush();
    this.walk ??= { from: { ...from }, path: [], ms, since: this.now() };
    this.walk.path.push({ ...to });
    this.at = { ...to };
  }

  private flush(): void {
    const w = this.walk;
    this.walk = undefined;
    if (!w) return;
    const s = encodeSteps(w.from, w.path);
    const end = w.path.at(-1);
    if (s.length > 0) this.link.send({ t: 'go', x: w.from.x, y: w.from.y, s, ms: Math.round(w.ms) });
    // Un salto sin casillas seguidas (un túnel, viajar con Uni): se aparece allí.
    else if (end && this.region) this.link.send({ t: 'enter', region: this.region, x: end.x, y: end.y });
  }

  /** Cada fotograma: manda el camino si toca y mueve a los compañeros. */
  update(dt: number, view: (mate: LiveMate, at: TrackView) => void): void {
    const now = this.now();
    if (this.walk && now - this.walk.since >= SEND_MS) this.flush();
    if (this.speech && this.speech.until <= now) this.speech = undefined;
    for (const m of this.mates.values()) {
      if (m.speech && m.speech.until <= now) m.speech = undefined;
      view(m, advance(m.track, this.flags.frozen ? 0 : dt));
    }
  }

  setBusy(on: boolean): void {
    if (on === this.busy) return;
    this.busy = on;
    this.link.send({ t: 'busy', on });
  }

  canTalk(): boolean {
    return this.flags.open && this.flags.phrases && !this.flags.frozen;
  }

  say(phrase: PhraseId, to?: number): void {
    if (!this.canTalk()) return;
    this.link.send({ t: 'say', p: phrase, ...(to === undefined ? {} : { to }) });
    this.speech = { phrase, toYou: false, until: this.now() + SPEECH_MS };
  }

  face(face: Face): void {
    if (!this.canTalk()) return;
    this.link.send({ t: 'face', f: face });
    this.speech = { face, toYou: false, until: this.now() + SPEECH_MS };
  }

  /** «Descansar de este compañero»: deja de verse ya, sin esperar a la sala. */
  rest(id: number): void {
    this.link.send({ t: 'rest', id });
    this.mates.delete(id);
  }

  // ------------------------------------------------------------ el Corro

  /** «¡Vale!» a quien ha preguntado «¿Jugamos?». */
  play(id: number): void {
    this.link.send({ t: 'play', id });
  }

  pick(round: number, gesture: CorroGesture, o: { lens: boolean; again: boolean }): void {
    this.link.send({ t: 'pick', r: round, g: gesture, ...o });
  }

  /** La cuenta de esta ronda ya está hecha. No se dice cómo ha ido. */
  ready(round: number): void {
    this.link.send({ t: 'ready', r: round });
  }

  rematch(): void {
    this.link.send({ t: 'rematch' });
  }

  /** Sale del duelo. */
  quit(): void {
    if (!this.duel) return;
    this.quitted = this.duel.n;
    this.duel = undefined;
    this.link.send({ t: 'quit' });
  }

  /** «Avisar a mi maestra». */
  tell(id: number): void {
    this.link.send({ t: 'tell', id });
  }
}

/**
 * De todos los que se ven, los que llevan el apodo escrito o el globo: los
 * `max` más cercanos, y siempre los `first` (quien te habla a ti).
 */
export function nearest<T extends { x: number; y: number; first?: boolean }>(list: readonly T[], from: Point, max: number): T[] {
  const far = (t: T): number => (t.first ? -1 : (t.x - from.x) ** 2 + (t.y - from.y) ** 2);
  return [...list].sort((a, b) => far(a) - far(b)).slice(0, max);
}
