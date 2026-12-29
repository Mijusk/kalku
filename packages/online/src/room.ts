import { CORRO } from '@kalku/content/corro';
import { createRng, type Rng } from '@kalku/exercises';
import type { Point } from '@kalku/world';
import { freeBanner } from './banner.js';
import { Duel, type Duelist } from './duel.js';
import {
  DIRECT_PHRASES,
  endOf,
  LIMITS,
  parseClientMessage,
  type ClientMessage,
  type Face,
  type Mate,
  type ApartWhy,
  type MateLook,
  type MateState,
  type MoveEntry,
  type Named,
  type Notice,
  type PhraseId,
  type RoomFlags,
  type SayEntry,
  type ServerMessage,
  type TeacherCommand,
  type TeacherView,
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
  /** Cuánto vale un «¿Jugamos?»: pasado este rato, «¡Vale!» ya no empieza un duelo. */
  askLivesMs: 60_000,
  /** Cuánto se espera a quien se le corta la conexión en un duelo. */
  graceMs: 45_000,
  /** Cuánto sigue abierto el mapa sin el panel del docente, si lo ha habido (se le corta la conexión, cierra el portátil). */
  teacherGraceMs: 60_000,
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
  /** Quién le ha dicho «Ahora no» (apodos): ya no puede volver a pedírselo en esta sesión. */
  refusedBy: Set<string>;
  /** A quién no ve, ni le ve (apodos). */
  hidden: Set<string>;
  /** Cuánto rato (ms) lleva pegado a alguien que le ha dicho «Ahora no». */
  following: Map<string, number>;
  /** El duelo en el que está, hasta que vuelve al mapa. */
  duel: Duel | undefined;
  /** Su última vista del duelo, para no mandarla otra vez si no ha cambiado (y que nadie note que el otro ha hecho algo). */
  shown: string;
  /** Desde cuándo se le ha cortado la conexión en mitad de un duelo. */
  awaySince: number | undefined;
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

export interface RoomOptions {
  /** Para lo que se decide al azar (quién mira primero con la Lupa…). */
  seed?: number;
  /** Duelos al día, como en el Corro sin red. `false`, solo para pruebas entre adultos. */
  duelLimits?: boolean;
}

interface Pending {
  move: Map<number, MoveEntry>;
  say: { from: number; phrase: PhraseId; to?: number }[];
  face: Map<number, Face>;
  busy: Map<number, boolean>;
}

/** Una pareja de apodos, dé igual el orden. */
const nickPair = (a: { nick: string }, b: { nick: string }): string => JSON.stringify([a.nick, b.nick].sort());
const setOf = (sets: Map<string, Set<string>>, nick: string): Set<string> => {
  const set = sets.get(nick) ?? new Set<string>();
  sets.set(nick, set);
  return set;
};
const near = (a: Point, b: Point, tiles: number): boolean => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= tiles;

export class Room {
  private readonly members = new Map<number, Member>();
  private nextId = 1;
  private flags: RoomFlags;
  /** Parejas que no se ven, y por qué. Como los «Ahora no», van por apodo: salir y volver a entrar no los borra. */
  private readonly apart = new Map<string, { a: Named; b: Named; why: ApartWhy }>();
  private readonly hidden = new Map<string, Set<string>>();
  private readonly refusals = new Map<string, Set<string>>();
  private told: Notice[] = [];
  private nextNotice = 1;
  /** Desde cuándo falta el docente. Mientras no haya habido un panel, no se le echa en falta. */
  private teacherGoneAt: number | undefined;
  private pending: Pending = { move: new Map(), say: [], face: new Map(), busy: new Map() };
  /** A quién ve ya cada uno, para mandar solo entradas y salidas. */
  private readonly seen = new Map<number, Set<number>>();
  private outbox: Outgoing[] = [];
  private watchedAt = 0;
  private readonly rng: Rng;
  private readonly duelLimits: boolean;
  /** Duelos empezados: de cada uno y de cada pareja. Por apodo, para que salir y volver a entrar no los borre. */
  private readonly duels = new Map<string, number>();

  constructor(flags: Partial<RoomFlags> = {}, options: RoomOptions = {}) {
    this.flags = { open: false, frozen: false, phrases: true, corro: true, ...flags };
    this.rng = createRng(options.seed ?? 1);
    this.duelLimits = options.duelLimits ?? true;
  }

  get size(): number {
    return this.members.size;
  }

  /** Entra un niño. `closed`: el docente no la ha abierto; `full`: no cabe nadie más. */
  join(request: JoinRequest): { id: number } | { error: 'closed' | 'full' } {
    if (!this.flags.open) return { error: 'closed' };
    if (this.members.size >= ROOM.max) return { error: 'full' };
    const nick = this.freeNick(request.nick);
    const banner = freeBanner(new Set([...this.members.values()].map((m) => m.banner)), request.banner ?? this.nextId - 1);
    if (banner === undefined) return { error: 'full' };
    const id = this.nextId++;
    this.members.set(id, {
      id,
      nick,
      banner,
      look: request.look,
      region: undefined,
      at: { x: 0, y: 0 },
      busy: false,
      movedAt: -Infinity,
      saidAt: -Infinity,
      heard: [],
      asked: new Map(),
      refusedBy: setOf(this.refusals, nick),
      hidden: setOf(this.hidden, nick),
      following: new Map(),
      duel: undefined,
      shown: '',
      awaySince: undefined,
      window: { from: -Infinity, count: 0 },
    });
    this.seen.set(id, new Set());
    this.outbox.push({ to: id, message: { t: 'welcome', you: id, banner, nick, flags: this.flags } });
    return { id };
  }

  /** Separar, avisar y «Ahora no» van por apodo: dos iguales a la vez se confundirían, así que al segundo se le pone un número. */
  private freeNick(wanted: string): string {
    const taken = new Set([...this.members.values()].map((m) => m.nick));
    let nick = wanted;
    for (let n = 2; taken.has(nick); n++) nick = `${wanted} ${n}`;
    return nick;
  }

  /**
   * Se le ha cortado la conexión. En mitad de un duelo se le guarda el sitio
   * un rato (`ROOM.graceMs`) y devuelve true: puede volver con `resume`. Si
   * no, sale de la sala.
   */
  disconnect(id: number, now: number): boolean {
    const me = this.members.get(id);
    if (me?.duel && me.duel.over === undefined) {
      me.awaySince = now;
      this.show(me.duel);
      return true;
    }
    this.leave(id);
    return false;
  }

  /** Vuelve quien se había cortado, con su sitio, su banderín y su duelo. */
  resume(id: number): boolean {
    const me = this.members.get(id);
    if (!me || me.awaySince === undefined || !me.duel) return false;
    me.awaySince = undefined;
    me.shown = '';
    this.outbox = this.outbox.filter((o) => o.to !== id);
    this.outbox.push({ to: id, message: { t: 'welcome', you: id, banner: me.banner, nick: me.nick, flags: this.flags, resumed: true } });
    this.show(me.duel);
    return true;
  }

  leave(id: number): void {
    const me = this.members.get(id);
    if (me?.duel) this.quit(me, me.awaySince === undefined ? 'left' : 'cut');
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
    return this.flags.open && a.id !== b.id && a.region !== undefined && a.region === b.region && !a.hidden.has(b.nick);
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
        this.setBusy(me, m.on || me.duel !== undefined);
        return;
      case 'rest':
        this.separate(me, this.members.get(m.id), 'asked');
        return;
      case 'tell':
        this.tell(me, this.members.get(m.id), now);
        return;
      case 'play':
        this.play(me, m.id, now);
        return;
      case 'pick':
        if (me.duel?.pick(me.duel.seatOf(me.id), { round: m.r, gesture: m.g, lens: m.lens === true, again: m.again === true })) this.show(me.duel);
        return;
      case 'ready':
        if (me.duel?.ready(me.duel.seatOf(me.id), m.r)) this.show(me.duel);
        return;
      case 'rematch':
        this.rematch(me);
        return;
      case 'quit':
        this.quit(me, 'left');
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
      if (me.refusedBy.has(target.nick) || now - (me.asked.get(target.id) ?? -Infinity) < ROOM.askGapMs) {
        this.outbox.push({ to: me.id, message: { t: 'wait', what: 'ask', id: target.id } });
        return;
      }
      me.asked.set(target.id, now);
    }
    if (phrase === 'ahora-no' && target) target.refusedBy.add(me.nick);
    this.pending.say.push({ from: me.id, phrase, ...(target ? { to: target.id } : {}) });
  }

  /** Dejan de verse. Si estaban en un duelo, se acaba como si el otro hubiera tenido que salir: a ninguno se le dice por qué. */
  private separate(a: Member, b: Member | undefined, why: ApartWhy): void {
    if (!b || a === b || a.hidden.has(b.nick)) return;
    const named = ({ nick, banner }: Member): Named => ({ nick, banner });
    this.apart.set(nickPair(a, b), { a: named(a), b: named(b), why });
    a.hidden.add(b.nick);
    b.hidden.add(a.nick);
    if (a.duel && a.duel === b.duel) {
      a.duel.over ??= 'left';
      this.show(a.duel);
    }
  }

  /** Vuelven a verse, con la cuenta de seguirse a cero. */
  private reunite(a: string, b: string): void {
    this.apart.delete(nickPair({ nick: a }, { nick: b }));
    this.hidden.get(a)?.delete(b);
    this.hidden.get(b)?.delete(a);
    for (const m of this.members.values()) m.following.delete(m.nick === a ? b : m.nick === b ? a : '');
  }

  /** «Avisar a mi maestra». Repetirlo no hace otro aviso hasta que ella mira el primero. */
  private tell(me: Member, about: Member | undefined, now: number): void {
    if (!about || about === me || this.told.some((t) => !t.seen && t.from.nick === me.nick && t.about.nick === about.nick)) return;
    this.told.push({ n: this.nextNotice++, from: { nick: me.nick, banner: me.banner }, about: { nick: about.nick, banner: about.banner }, at: now, seen: false });
  }

  // ------------------------------------------------------------ el Corro

  private duelsLeft(a: Member, b: Member): number {
    if (!this.duelLimits) return CORRO.perRival;
    const total = (m: Member): number => CORRO.perDay - (this.duels.get(m.nick) ?? 0);
    return Math.max(0, Math.min(CORRO.perRival - (this.duels.get(nickPair(a, b)) ?? 0), total(a), total(b)));
  }

  /** «¡Vale!»: solo a quien se lo ha preguntado hace poco, y si los dos siguen a la vista y libres. */
  private play(me: Member, id: number, now: number): void {
    const other = this.members.get(id);
    const asked = now - (other?.asked.get(me.id) ?? -Infinity) <= ROOM.askLivesMs;
    const free = other !== undefined && !me.duel && !other.duel && !other.busy;
    if (!other || !asked || !free || !this.canDuel(me, other)) {
      if (!me.duel) this.outbox.push({ to: me.id, message: { t: 'wait', what: 'play', id } });
      return;
    }
    // Ha dicho que sí: no era una molestia, así que puede volver a preguntárselo cuando quiera.
    other.asked.delete(me.id);
    this.start(other, me);
  }

  private canDuel(a: Member, b: Member): boolean {
    return this.flags.corro && !this.flags.frozen && this.sees(a, b) && this.duelsLeft(a, b) > 0;
  }

  private start(a: Member, b: Member): void {
    const duel = new Duel(this.rng.int(1, 2 ** 31 - 1), [a, b].map(({ id, nick, banner, look }) => ({ id, nick, banner, look })) as [Duelist, Duelist], this.rng);
    for (const key of [a.nick, b.nick, nickPair(a, b)]) this.duels.set(key, (this.duels.get(key) ?? 0) + 1);
    for (const m of [a, b]) {
      m.duel = duel;
      this.setBusy(m, true);
    }
    this.show(duel);
  }

  private rematch(me: Member): void {
    const duel = me.duel;
    const other = duel && this.members.get(duel.rivalOf(me.id));
    if (!duel || duel.over !== 'done' || !other || other.duel !== duel || !this.canDuel(me, other)) return;
    duel.again[duel.seatOf(me.id)] = true;
    if (duel.again.includes(false)) this.show(duel);
    else this.start(me, other);
  }

  /** Vuelve al mapa. A medias, el duelo se acaba para los dos sin que nadie pierda. */
  private quit(me: Member, why: 'left' | 'cut'): void {
    const duel = me.duel;
    if (!duel) return;
    me.duel = undefined;
    me.awaySince = undefined;
    this.setBusy(me, false);
    duel.over ??= why;
    this.show(duel);
  }

  /** Manda a cada uno su vista. Va entera: de las que aún no han salido, vale la última. */
  private show(duel: Duel): void {
    for (const { id } of duel.players) {
      const me = this.members.get(id);
      const other = this.members.get(duel.rivalOf(id));
      if (me?.duel !== duel || me.awaySince !== undefined) continue;
      const here = other?.duel === duel;
      const message = duel.view(id, {
        left: here ? this.duelsLeft(me, other) : 0,
        ...(here && other.awaySince !== undefined ? { away: true } : {}),
        ...(here ? {} : { gone: true }),
      });
      const text = JSON.stringify(message);
      if (text === me.shown) continue;
      me.shown = text;
      this.outbox = this.outbox.filter((o) => !(o.to === me.id && o.message.t === 'duel'));
      this.outbox.push({ to: me.id, message });
    }
  }

  private setBusy(me: Member, on: boolean): void {
    if (me.busy === on) return;
    me.busy = on;
    this.pending.busy.set(me.id, on);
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
      if (me.refusedBy.size === 0) continue;
      for (const other of this.members.values()) {
        if (!me.refusedBy.has(other.nick) || !this.sees(me, other)) continue;
        const close = near(me.at, other.at, ROOM.follow.tiles);
        const walking = now - Math.max(me.movedAt, other.movedAt) < 3000;
        const change = !close ? -dt / 4 : walking ? dt : 0;
        const total = Math.max(0, (me.following.get(other.nick) ?? 0) + change);
        me.following.set(other.nick, total);
        if (total >= ROOM.follow.ms) this.separate(me, other, 'follow');
      }
    }
  }

  /** Un latido: lo que hay que mandar a cada uno. Con todo quieto no manda nada. */
  tick(now: number): Outgoing[] {
    this.watchFollowers(now);
    for (const m of [...this.members.values()]) if (m.awaySince !== undefined && now - m.awaySince > ROOM.graceMs) this.leave(m.id);
    if (this.teacherGoneAt !== undefined && now - this.teacherGoneAt > ROOM.teacherGraceMs) {
      this.teacherGoneAt = undefined;
      this.teacher({ t: 'open', on: false });
    }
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

  /**
   * Entra o se va el panel del docente. El mapa no se queda abierto sin él: si
   * no vuelve en `ROOM.teacherGraceMs`, se cierra, y lo abre otra vez él.
   */
  attend(here: boolean, now: number): void {
    this.teacherGoneAt = here ? undefined : now;
  }

  teacher(command: TeacherCommand): void {
    const before = this.flags;
    switch (command.t) {
      case 'open':
        this.flags = { ...before, open: command.on };
        // Cerrar el mapa es cerrar también los duelos.
        if (!command.on) this.closeDuels();
        break;
      case 'freeze':
        this.flags = { ...before, frozen: command.on };
        if (command.on) this.pending = { ...this.pending, move: new Map(), say: [], face: new Map() };
        break;
      case 'phrases':
        this.flags = { ...before, phrases: command.on };
        if (!command.on) this.pending = { ...this.pending, say: [], face: new Map() };
        break;
      case 'corro':
        // Los que están jugando acaban su duelo.
        this.flags = { ...before, corro: command.on };
        break;
      case 'apart':
        if (command.on) {
          const find = (nick: string): Member | undefined => [...this.members.values()].find((m) => m.nick === nick);
          const a = find(command.a);
          if (a) this.separate(a, find(command.b), 'teacher');
        } else this.reunite(command.a, command.b);
        return;
      case 'seen':
        this.told = this.told.map((t) => (t.n === command.n ? { ...t, seen: true } : t));
        return;
    }
    if (before.open === this.flags.open && before.frozen === this.flags.frozen && before.phrases === this.flags.phrases && before.corro === this.flags.corro) return;
    for (const id of this.members.keys()) this.outbox.push({ to: id, message: { t: 'flags', flags: this.flags } });
  }

  private closeDuels(): void {
    for (const duel of new Set([...this.members.values()].flatMap((m) => (m.duel ? [m.duel] : [])))) {
      duel.over ??= 'closed';
      this.show(duel);
    }
  }

  teacherView(): TeacherView {
    return {
      flags: this.flags,
      present: [...this.members.values()].map((m) => ({ id: m.id, nick: m.nick, banner: m.banner, state: this.stateOf(m), played: (this.duels.get(m.nick) ?? 0) > 0 })),
      told: this.told,
      apart: [...this.apart.values()],
    };
  }

  private stateOf(m: Member): MateState {
    if (m.awaySince !== undefined) return 'away';
    if (m.region === undefined) return 'out';
    return m.duel ? 'duel' : m.busy ? 'busy' : 'map';
  }
}
