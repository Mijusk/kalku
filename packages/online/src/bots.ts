import { createRng, type Rng } from '@kalku/exercises';
import { pathTo, type Point, type WorldMap } from '@kalku/world';
import { encodeSteps, endOf, type ClientMessage, type Mate, type PhraseId, type ServerMessage } from './protocol.js';

/**
 * Compañeros simulados, para ver la clase llena sin datos de ningún niño.
 * Cada uno es un aparato más: solo sabe lo que le manda la sala y solo puede
 * mandar los mensajes de siempre, así que sirven igual para enseñarlo dentro
 * del juego y para medir el servidor. Con semilla: siempre hacen lo mismo.
 *
 * - `normal`: pasea entre los sitios del mapa, se para, saluda y se mete en cuentas.
 * - `solo`: no saluda a nadie; si le hablan, contesta.
 * - `pesado`: persigue a un compañero y le pide jugar sin parar (para ver los límites).
 */
export type BotKind = 'normal' | 'solo' | 'pesado';

export interface BotOptions {
  seed: number;
  kind?: BotKind;
  region: string;
  map: WorldMap;
  /** Sitios a los que le gusta ir. */
  spots: readonly Point[];
  start: Point;
  /** A quién persigue un `pesado` (si no, al primero que ve). */
  target?: number;
}

/** Pasos de cada mensaje: el camino se manda a trozos de unos 600 ms, como hace el juego (`LiveClass`). */
const CHUNK = 4;

export class BotClient {
  readonly kind: BotKind;
  id = 0;
  readonly mates = new Map<number, { x: number; y: number }>();
  private readonly rng: Rng;
  private at: Point;
  private route: Point[] = [];
  /** Hasta cuándo está haciendo lo que hace (andar un trozo, mirar, una cuenta). */
  private until = 0;
  private busy = false;
  private frozen = false;
  private ms: number;
  private answers: { at: number; message: ClientMessage }[] = [];
  private entered = false;

  constructor(private readonly options: BotOptions) {
    this.kind = options.kind ?? 'normal';
    this.rng = createRng(options.seed);
    this.at = { ...options.start };
    this.ms = this.rng.pick([150, 150, 150, 110, 95]);
  }

  /** Un mensaje de la sala. */
  receive(message: ServerMessage, now: number): void {
    switch (message.t) {
      case 'welcome':
        this.id = message.you;
        this.frozen = message.flags.frozen;
        return;
      case 'flags':
        this.frozen = message.flags.frozen;
        if (this.frozen) this.route = [];
        return;
      case 'here':
        this.mates.clear();
        for (const m of message.mates) this.see(m);
        return;
      case 'tick':
        for (const m of message.join ?? []) this.see(m);
        for (const id of message.left ?? []) this.mates.delete(id);
        for (const [id, x, y, s] of message.move ?? []) this.mates.set(id, endOf({ x, y }, s));
        for (const [id, phrase, toMe] of message.say ?? []) this.hear(id, phrase, toMe === 1, now);
        return;
      case 'wait':
        return;
    }
  }

  private see(m: Mate): void {
    this.mates.set(m.id, { x: m.x, y: m.y });
  }

  /** Contesta al cabo de un rato, como una persona (y no siempre). */
  private hear(from: number, phrase: PhraseId, toMe: boolean, now: number): void {
    const later = now + this.rng.int(900, 2600);
    if (phrase === 'jugamos' && toMe) this.answers.push({ at: later, message: { t: 'say', p: 'ahora-no', to: from } });
    else if (phrase === 'como-vas' && this.rng.chance(0.6)) this.answers.push({ at: later, message: { t: 'face', f: this.rng.pick(['happy', 'happy', 'focused', 'tired'] as const) } });
    else if (phrase === 'hola' && this.rng.chance(0.4)) this.answers.push({ at: later, message: { t: 'say', p: 'hola' } });
  }

  /** Qué hace ahora. Se llama cada poco; casi siempre no hace nada. */
  think(now: number): ClientMessage[] {
    const out: ClientMessage[] = [];
    if (!this.entered) {
      this.entered = true;
      this.until = now + this.rng.int(200, 6000);
      return [{ t: 'enter', region: this.options.region, x: this.at.x, y: this.at.y }];
    }
    for (const a of this.answers.filter((x) => x.at <= now)) out.push(a.message);
    this.answers = this.answers.filter((x) => x.at > now);
    if (this.frozen || now < this.until) return out;
    if (this.busy) {
      this.busy = false;
      out.push({ t: 'busy', on: false });
    }
    if (this.route.length === 0 && !this.decide(now, out)) return out;
    const part = this.route.splice(0, CHUNK);
    const s = encodeSteps(this.at, part);
    const end = part.at(-1);
    if (s.length === 0 || !end) return out;
    out.push({ t: 'go', x: this.at.x, y: this.at.y, s, ms: this.ms });
    this.at = end;
    this.until = now + s.length * this.ms;
    return out;
  }

  /** Elige lo siguiente. Devuelve true si tiene un camino por andar. */
  private decide(now: number, out: ClientMessage[]): boolean {
    const { rng } = this;
    if (this.kind === 'pesado') {
      const target = this.options.target ?? [...this.mates.keys()][0];
      const at = target === undefined ? undefined : this.mates.get(target);
      if (target !== undefined && at) {
        out.push({ t: 'say', p: 'jugamos', to: target });
        // Va detrás de donde está ahora, no de donde estaba.
        this.route = pathTo(this.options.map, this.at, at).slice(0, -1).slice(0, CHUNK);
        this.until = now + 700;
        return this.route.length > 0;
      }
    }
    const dice = rng.next();
    if (dice < 0.3) {
      // Una cuenta, la tienda, la mochila…: el mismo cuaderno para todo.
      this.busy = true;
      this.until = now + rng.int(8000, 25_000);
      out.push({ t: 'busy', on: true });
      return false;
    }
    if (dice < 0.5) {
      this.until = now + rng.int(1500, 6000);
      return false;
    }
    if (this.kind === 'normal' && dice < 0.58) {
      out.push({ t: 'say', p: rng.pick(['hola', 'como-vas', 'que-chulo', 'adios'] as const) });
      this.until = now + rng.int(1200, 3000);
      return false;
    }
    const spot = rng.pick(this.options.spots);
    const goal = { x: spot.x + rng.int(-4, 4), y: spot.y + rng.int(-4, 4) };
    this.route = pathTo(this.options.map, this.at, goal).slice(0, 60);
    if (this.route.length === 0) this.until = now + 1000;
    return this.route.length > 0;
  }
}
