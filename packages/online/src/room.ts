import type { Point } from '@kalku/world';
import { freeBanner } from './banner.js';
import {
  DIRECT_PHRASES,
  endOf,
  LIMITS,
  parseClientMessage,
  type ClientMessage,
  type Face,
  type Mate,
  type MateLook,
  type MoveEntry,
  type PhraseId,
  type RoomFlags,
  type SayEntry,
  type ServerMessage,
  type TickMessage,
} from './protocol.js';

/**
 * La sala de una clase (debate del 28 dic 2026, acta en
 * debate-online-clase/debate.md). Es lógica pura: recibe mensajes y la hora, y
 * devuelve qué hay que mandar a cada uno. La usan igual el servidor
 * (`apps/class-room`) y la clase simulada que corre dentro del propio juego.
 *
 * - Cerrada por defecto: solo la abre el docente.
 * - No guarda nada: al cerrarse se olvida todo.
 * - Junta lo que pasa y lo manda en cada latido (`ROOM.tickMs`), no uno a uno.
 * - Los límites para que nadie moleste están aquí, no en el aparato del niño.
 */
export const ROOM = {
  /** Niños en una sala. */
  max: 40,
  /** Cada cuánto se manda lo que ha pasado (ms). */
  tickMs: 500,
  /** Una frase cada tanto por niño (ms). */
  sayGapMs: 3000,
  /** Frases que un niño puede recibir en un minuto, entre todos. */
  heardPerMinute: 3,
  /** Un «¿Jugamos?» al mismo compañero cada tanto (ms). */
  askGapMs: 10 * 60_000,
  /** A cuántas casillas se oyen las frases que son para todos. */
  hearTiles: 9,
  /** Seguir a quien ha dicho «Ahora no»: a cuántas casillas y cuánto rato para dejar de verse. */
  follow: { tiles: 4, ms: 20_000 },
  /** Mensajes por segundo de un aparato; los de más no se leen. */
  messagesPerSecond: 12,
} as const;

interface Member {
  id: number;
  nick: string;
  banner: number;
  look: MateLook;
  region: string | undefined;
  at: Point;
  busy: boolean;
  /** Cuándo se movió por última vez. */
  movedAt: number;
  saidAt: number;
  /** Cuándo ha recibido frases (el último minuto). */
  heard: number[];
  /** A quién ha pedido jugar y cuándo. */
  asked: Map<number, number>;
  /** Quién le ha dicho «Ahora no»: ya no puede volver a pedírselo en esta sesión. */
  refusedBy: Set<number>;
  /** Cuánto rato (ms) lleva pegado a alguien que le ha dicho «Ahora no». */
  following: Map<number, number>;
  /** Mensajes leídos en el segundo en marcha. */
  window: { from: number; count: number };
}

export interface JoinRequest {
  nick: string;
  look: MateLook;
  /** El banderín de su tarjeta de clase, si ya tiene (se respeta si está libre). */
  banner?: number;
}

export interface Outgoing {
  to: number;
  message: ServerMessage;
}

/** Lo que ve el docente. No se guarda y no dice nada de mates. */
export interface TeacherView {
  flags: RoomFlags;
  present: { id: number; nick: string; banner: number; region: string | undefined }[];
  /** Avisos de los niños: quién avisa y de quién. */
  told: { from: number; about: number }[];
  /** Parejas que ahora no se ven. */
  apart: [number, number][];
}

export type TeacherCommand =
  | { t: 'open'; on: boolean }
  | { t: 'freeze'; on: boolean }
  | { t: 'phrases'; on: boolean }
  | { t: 'apart'; a: number; b: number; on: boolean };

interface Pending {
  move: Map<number, MoveEntry>;
  say: { from: number; phrase: PhraseId; to?: number }[];
  face: Map<number, Face>;
  busy: Map<number, boolean>;
}

const pairKey = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);
const near = (a: Point, b: Point, tiles: number): boolean => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= tiles;

export class Room {
  private readonly members = new Map<number, Member>();
  private nextId = 1;
  private flags: RoomFlags;
  private readonly apart = new Set<string>();
  private told: { from: number; about: number }[] = [];
  private pending: Pending = { move: new Map(), say: [], face: new Map(), busy: new Map() };
  /** A quién ve ya cada uno, para mandar solo entradas y salidas. */
  private readonly seen = new Map<number, Set<number>>();
  private outbox: Outgoing[] = [];
  private watchedAt = 0;

  constructor(flags: Partial<RoomFlags> = {}) {
    this.flags = { open: false, frozen: false, phrases: true, ...flags };
  }

  get size(): number {
    return this.members.size;
  }

  /** Entra un niño. `closed`: el docente no la ha abierto; `full`: no cabe nadie más. */
  join(request: JoinRequest): { id: number } | { error: 'closed' | 'full' } {
    if (!this.flags.open) return { error: 'closed' };
    if (this.members.size >= ROOM.max) return { error: 'full' };
    const banner = freeBanner(new Set([...this.members.values()].map((m) => m.banner)), request.banner ?? this.nextId - 1);
    if (banner === undefined) return { error: 'full' };
    const id = this.nextId++;
    this.members.set(id, {
      id,
      nick: request.nick,
      banner,
      look: request.look,
      region: undefined,
      at: { x: 0, y: 0 },
      busy: false,
      movedAt: -Infinity,
      saidAt: -Infinity,
      heard: [],
      asked: new Map(),
      refusedBy: new Set(),
      following: new Map(),
      window: { from: -Infinity, count: 0 },
    });
    this.seen.set(id, new Set());
    this.outbox.push({ to: id, message: { t: 'welcome', you: id, banner, nick: request.nick, flags: this.flags } });
    return { id };
  }

  leave(id: number): void {
    this.members.delete(id);
    this.seen.delete(id);
    this.pending.move.delete(id);
    this.pending.face.delete(id);
    this.pending.busy.delete(id);
    this.pending.say = this.pending.say.filter((s) => s.from !== id && s.to !== id);
    this.outbox = this.outbox.filter((o) => o.to !== id);
  }

  /** ¿Se pueden ver estos dos ahora? Sala abierta, misma región y nadie los ha separado. */
  private sees(a: Member, b: Member): boolean {
    return this.flags.open && a.id !== b.id && a.region !== undefined && a.region === b.region && !this.apart.has(pairKey(a.id, b.id));
  }

  /** Llega un mensaje de un aparato. Lo que no vale o pasa de los límites no hace nada. */
  receive(id: number, raw: unknown, now: number): void {
    const me = this.members.get(id);
    if (!me) return;
    if (now - me.window.from >= 1000) me.window = { from: now, count: 0 };
    me.window.count += 1;
    if (me.window.count > ROOM.messagesPerSecond) return;
    const message = parseClientMessage(raw);
    if (!message) return;
    this.handle(me, message, now);
  }

  private handle(me: Member, m: ClientMessage, now: number): void {
    switch (m.t) {
      case 'enter':
        me.region = m.region;
        me.at = { x: m.x, y: m.y };
        this.pending.move.delete(me.id);
        this.arrive(me);
        return;
      case 'go': {
        if (this.flags.frozen || me.region === undefined) return;
        const before = this.pending.move.get(me.id);
        const start = { x: m.x, y: m.y };
        const joined = before && before[4] === m.ms && before[3].length + m.s.length <= LIMITS.steps ? endOf({ x: before[1], y: before[2] }, before[3]) : undefined;
        // Sigue el mismo camino antes del latido: se alarga. Si no, vale lo último.
        if (before && joined && joined.x === start.x && joined.y === start.y) this.pending.move.set(me.id, [me.id, before[1], before[2], before[3] + m.s, m.ms]);
        else this.pending.move.set(me.id, [me.id, m.x, m.y, m.s, m.ms]);
        me.at = endOf(start, m.s);
        me.movedAt = now;
        return;
      }
      case 'say':
        this.say(me, m.p, m.to, now);
        return;
      case 'face':
        if (this.flags.phrases && !this.flags.frozen) this.pending.face.set(me.id, m.f);
        return;
      case 'busy':
        if (me.busy === m.on) return;
        me.busy = m.on;
        this.pending.busy.set(me.id, m.on);
        return;
      case 'rest':
        if (this.members.has(m.id) && m.id !== me.id) this.apart.add(pairKey(me.id, m.id));
        return;
      case 'tell':
        if (this.members.has(m.id) && m.id !== me.id && !this.told.some((t) => t.from === me.id && t.about === m.id)) this.told.push({ from: me.id, about: m.id });
        return;
    }
  }

  private say(me: Member, phrase: PhraseId, to: number | undefined, now: number): void {
    if (!this.flags.phrases || this.flags.frozen || me.region === undefined) return;
    const target = to === undefined ? undefined : this.members.get(to);
    if (DIRECT_PHRASES.has(phrase) && (!target || !this.sees(me, target))) return;
    // Decir que no siempre se puede: es la única que no espera.
    if (phrase !== 'ahora-no') {
      if (now - me.saidAt < ROOM.sayGapMs) {
        this.outbox.push({ to: me.id, message: { t: 'wait', what: 'say' } });
        return;
      }
      me.saidAt = now;
    }
    if (phrase === 'jugamos' && target) {
      if (me.refusedBy.has(target.id) || now - (me.asked.get(target.id) ?? -Infinity) < ROOM.askGapMs) {
        this.outbox.push({ to: me.id, message: { t: 'wait', what: 'ask', id: target.id } });
        return;
      }
      me.asked.set(target.id, now);
    }
    if (phrase === 'ahora-no' && target) target.refusedBy.add(me.id);
    this.pending.say.push({ from: me.id, phrase, ...(target ? { to: target.id } : {}) });
  }

  /** Al llegar a una región, ve de golpe a quien ya está; los demás le ven en el siguiente latido. */
  private arrive(me: Member): void {
    const mates = [...this.members.values()].filter((o) => this.sees(me, o));
    this.seen.set(me.id, new Set(mates.map((o) => o.id)));
    // Quien ya le tuviera a la vista le recoloca (vuelve de un castillo, de su casa…).
    for (const o of mates) this.seen.get(o.id)?.delete(me.id);
    this.outbox = this.outbox.filter((o) => !(o.to === me.id && o.message.t === 'here'));
    this.outbox.push({ to: me.id, message: { t: 'here', region: me.region ?? '', mates: mates.map((o) => this.mateOf(o)) } });
  }

  private mateOf(m: Member): Mate {
    return { ...m.look, id: m.id, nick: m.nick, banner: m.banner, x: m.at.x, y: m.at.y, ...(m.busy ? { busy: true } : {}) };
  }

  /**
   * El que se pasa 20 s detrás de quien le ha dicho «Ahora no» deja de verle,
   * y al revés, toda la sesión. El rato sube mientras van juntos y alguno de
   * los dos anda, se queda igual si están quietos (los dos hacen una cuenta en
   * la misma plaza) y baja despacio al irse: el que siempre vuelve no se libra. Solo cuenta tras
   * un «Ahora no»: dos amigos que corren juntos no se separan.
   */
  private watchFollowers(now: number): void {
    const dt = Math.min(1000, Math.max(0, now - this.watchedAt));
    this.watchedAt = now;
    for (const me of this.members.values()) {
      for (const otherId of me.refusedBy) {
        const other = this.members.get(otherId);
        if (!other || !this.sees(me, other)) continue;
        const close = near(me.at, other.at, ROOM.follow.tiles);
        const walking = now - Math.max(me.movedAt, other.movedAt) < 3000;
        const change = !close ? -dt / 4 : walking ? dt : 0;
        const total = Math.max(0, (me.following.get(otherId) ?? 0) + change);
        me.following.set(otherId, total);
        if (total >= ROOM.follow.ms) this.apart.add(pairKey(me.id, otherId));
      }
    }
  }

  /** Un latido: lo que hay que mandar a cada uno. Con todo quieto no manda nada. */
  tick(now: number): Outgoing[] {
    this.watchFollowers(now);
    const { move, say, face, busy } = this.pending;
    this.pending = { move: new Map(), say: [], face: new Map(), busy: new Map() };
    const out = this.outbox;
    this.outbox = [];
    for (const me of this.members.values()) {
      if (me.region === undefined) continue;
      const seen = this.seen.get(me.id) ?? new Set<number>();
      const join: Mate[] = [];
      const left: number[] = [];
      const moves: MoveEntry[] = [];
      const says: SayEntry[] = [];
      const faces: [number, Face][] = [];
      const busies: [number, 0 | 1][] = [];
      const visible = new Set<number>();
      for (const other of this.members.values()) {
        if (!this.sees(me, other)) continue;
        visible.add(other.id);
        if (!seen.has(other.id)) {
          join.push(this.mateOf(other));
          continue;
        }
        const m = move.get(other.id);
        if (m) moves.push(m);
        const b = busy.get(other.id);
        if (b !== undefined) busies.push([other.id, b ? 1 : 0]);
        const f = face.get(other.id);
        if (f && near(me.at, other.at, ROOM.hearTiles)) faces.push([other.id, f]);
      }
      for (const id of seen) if (!visible.has(id)) left.push(id);
      this.seen.set(me.id, visible);
      me.heard = me.heard.filter((t) => now - t < 60_000);
      for (const s of say) {
        const from = this.members.get(s.from);
        if (!from || !visible.has(s.from)) continue;
        const direct = s.to === me.id;
        if (s.to !== undefined ? !direct : !near(me.at, from.at, ROOM.hearTiles)) continue;
        // «Ahora no» llega siempre: es la respuesta a lo que ha preguntado él.
        if (s.phrase !== 'ahora-no') {
          if (me.heard.length >= ROOM.heardPerMinute) continue;
          me.heard.push(now);
        }
        says.push([s.from, s.phrase, direct ? 1 : 0]);
      }
      const message: TickMessage = {
        t: 'tick',
        ...(join.length > 0 ? { join } : {}),
        ...(left.length > 0 ? { left } : {}),
        ...(moves.length > 0 ? { move: moves } : {}),
        ...(says.length > 0 ? { say: says } : {}),
        ...(faces.length > 0 ? { face: faces } : {}),
        ...(busies.length > 0 ? { busy: busies } : {}),
      };
      if (Object.keys(message).length > 1) out.push({ to: me.id, message });
    }
    return out;
  }

  // -------------------------------------------------------------- el docente

  teacher(command: TeacherCommand): void {
    const before = this.flags;
    switch (command.t) {
      case 'open':
        this.flags = { ...before, open: command.on };
        break;
      case 'freeze':
        this.flags = { ...before, frozen: command.on };
        if (command.on) this.pending = { ...this.pending, move: new Map(), say: [], face: new Map() };
        break;
      case 'phrases':
        this.flags = { ...before, phrases: command.on };
        if (!command.on) this.pending = { ...this.pending, say: [], face: new Map() };
        break;
      case 'apart':
        if (command.on) this.apart.add(pairKey(command.a, command.b));
        else this.apart.delete(pairKey(command.a, command.b));
        return;
    }
    if (before.open === this.flags.open && before.frozen === this.flags.frozen && before.phrases === this.flags.phrases) return;
    for (const id of this.members.keys()) this.outbox.push({ to: id, message: { t: 'flags', flags: this.flags } });
  }

  teacherView(): TeacherView {
    return {
      flags: this.flags,
      present: [...this.members.values()].map((m) => ({ id: m.id, nick: m.nick, banner: m.banner, region: m.region })),
      told: [...this.told],
      apart: [...this.apart].map((k) => k.split('-').map(Number) as [number, number]),
    };
  }
}
