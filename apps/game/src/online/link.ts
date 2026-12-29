import { BotClient, Room, ROOM, type BotKind, type ClientMessage, type MateLook, type ServerMessage, type TeacherCommand, type TeacherMessage, type TeacherView } from '@kalku/online';
import { createRng, randomSeed, type Locale } from '@kalku/exercises';
import { pathTo, regionSpec, type Point } from '@kalku/world';
import { regionMap } from '../regionMaps';
import type { ClassLink, LinkStatus } from './liveClass';
import { randomLook } from './look';
import { NICKNAMES } from '../nickname';

/** Compañeros de la clase simulada: contigo, 30. */
export const SIMULATED_MATES = 29;

/** Apodos de mentira para la clase simulada (los de la lista y unos cuantos más). */
const MORE_NICKS: readonly Record<Locale, string>[] = [
  { es: 'Rayo', ca: 'Llamp' },
  { es: 'Cometa', ca: 'Cometa' },
  { es: 'Nutria', ca: 'Llúdriga' },
  { es: 'Búho', ca: 'Mussol' },
  { es: 'Tigre', ca: 'Tigre' },
  { es: 'Brújula', ca: 'Brúixola' },
  { es: 'Menta', ca: 'Menta' },
  { es: 'Canela', ca: 'Canyella' },
  { es: 'Chispa', ca: 'Espurna' },
  { es: 'Erizo', ca: 'Eriçó' },
  { es: 'Delfín', ca: 'Dofí' },
  { es: 'Trufa', ca: 'Tòfona' },
  { es: 'Tambor', ca: 'Tambor' },
  { es: 'Koala', ca: 'Coala' },
  { es: 'Ola', ca: 'Onada' },
  { es: 'Roca', ca: 'Roca' },
  { es: 'Lince', ca: 'Linx' },
  { es: 'Pluma', ca: 'Ploma' },
  { es: 'Volcán', ca: 'Volcà' },
  { es: 'Niebla', ca: 'Boira' },
  { es: 'Cactus', ca: 'Cactus' },
];

/** Apodos para pruebas, sin ninguno de verdad. */
export const testNicks = (locale: Locale): string[] => [...NICKNAMES, ...MORE_NICKS].map((n) => n[locale]);

/** Cada cuánto piensan los compañeros simulados (ms). */
const THINK_MS = 100;

/**
 * La clase simulada, entera dentro del aparato: la misma sala que usará el
 * servidor y 29 compañeros que solo saben mandar los mensajes de siempre. No
 * sale nada a internet ni hay ningún niño de verdad. Uno va a su aire y otro
 * es un pesado, para ver cómo le frenan los límites.
 */
export class SimulatedClass implements ClassLink {
  private readonly room = new Room({ open: true }, { seed: randomSeed() });
  private bots = new Map<number, BotClient>();
  private readonly me: number;
  private readonly timer: number;
  private beat = 0;
  private region = '';

  constructor(
    private readonly deliver: (message: ServerMessage) => void,
    private readonly now: () => number,
    options: { nick: string; look: MateLook; locale: Locale },
  ) {
    const mine = this.room.join({ nick: options.nick, look: options.look });
    if (!('id' in mine)) throw new Error(`No se ha podido entrar: ${mine.error}`);
    this.me = mine.id;
    const rng = createRng(20261228);
    const nicks = testNicks(options.locale).filter((n) => n !== options.nick);
    for (let i = 0; i < SIMULATED_MATES; i++) this.room.join({ nick: nicks[i % nicks.length] ?? '', look: randomLook(rng) });
    this.timer = window.setInterval(() => this.run(), THINK_MS);
  }

  send(message: ClientMessage): void {
    // La clase simulada va al mapa donde está quien la prueba.
    if (message.t === 'enter' && message.region !== this.region) this.gather(message.region, { x: message.x, y: message.y });
    this.room.receive(this.me, message, this.now());
  }

  close(): void {
    window.clearInterval(this.timer);
  }

  teacher(command: TeacherCommand): void {
    this.room.teacher(command);
  }

  teacherView(): TeacherView {
    return this.room.teacherView();
  }

  /** Un compañero avisa de otro, para ver llegar el aviso al panel de la maestra. */
  tellSomething(): void {
    const others = this.room.teacherView().present.filter((p) => p.id !== this.me);
    const rng = createRng(randomSeed());
    const from = rng.pick(others);
    const about = rng.pick(others.filter((p) => p !== from));
    this.room.receive(from.id, { t: 'tell', id: about.id }, this.now());
  }

  /** Reparte a los compañeros por el mapa: la mitad, cerca. */
  private gather(region: string, at: Point): void {
    this.region = region;
    const { map } = regionMap(regionSpec(region));
    const rng = createRng(77);
    const far = (p: Point): number => Math.abs(p.x - at.x) + Math.abs(p.y - at.y);
    const spots = map.places.map((p) => ({ x: p.x, y: p.y })).sort((a, b) => far(a) - far(b));
    const close = [at, ...spots.slice(0, 5)];
    this.bots = new Map();
    this.room.teacherView().present.forEach(({ id }, i) => {
      if (id === this.me) return;
      const kind: BotKind = i === 3 ? 'solo' : i === 7 ? 'pesado' : 'normal';
      const mine = i % 2 === 0 ? close : spots;
      const goal = rng.pick(mine);
      const start = pathTo(map, at, { x: goal.x + rng.int(-3, 3), y: goal.y + rng.int(-3, 3) }).at(-1) ?? at;
      this.bots.set(id, new BotClient({ seed: 1000 + i, kind, region, map, spots: mine, start, plays: true }));
    });
  }

  private run(): void {
    const now = this.now();
    for (const [id, bot] of this.bots) for (const m of bot.think(now)) this.room.receive(id, m, now);
    if (now - this.beat < ROOM.tickMs) return;
    this.beat = now;
    for (const { to, message } of this.room.tick(now)) {
      // Como por la red: cada uno recibe su copia.
      if (to === this.me) this.deliver(JSON.parse(JSON.stringify(message)) as ServerMessage);
      else this.bots.get(to)?.receive(message, now);
    }
  }
}

/** Cada cuánto dice «sigo aquí» aunque el niño esté quieto (el servidor da por ido a quien calla 75 s). */
const ALIVE_MS = 30_000;
/** Códigos con los que el servidor dice que no hay que insistir: no cabe, mucho rato quieto, clave mala, abierto en otro sitio. */
const DO_NOT_RETRY: ReadonlySet<number> = new Set([4000, 4001, 4003, 4004]);

/**
 * El cable hasta la sala del servidor (`apps/class-room`), por WebSocket. Si se
 * corta (el móvil se duerme, cambia de wifi a datos), vuelve a entrar solo.
 */
class RoomSocket {
  private socket: WebSocket | undefined;
  private closed = false;
  private tries = 0;
  private retry: number | undefined;
  private readonly alive: number;

  constructor(
    private readonly url: string,
    private readonly hello: object,
    /** Llega un mensaje. El primero quiere decir que ya está dentro. */
    private readonly deliver: (message: unknown) => void,
    private readonly status: (status: LinkStatus) => void,
  ) {
    this.connect();
    this.alive = window.setInterval(() => this.write({ t: 'vivo' }), ALIVE_MS);
    document.addEventListener('visibilitychange', this.wake);
  }

  /** Al volver a la pestaña no espera a que toque: entra ya. */
  private readonly wake = (): void => {
    if (document.visibilityState !== 'visible' || this.retry === undefined) return;
    window.clearTimeout(this.retry);
    this.connect();
  };

  private connect(): void {
    this.retry = undefined;
    this.status('connecting');
    const socket = new WebSocket(this.url);
    let inside = false;
    this.socket = socket;
    socket.addEventListener('open', () => this.write(this.hello));
    socket.addEventListener('message', (e) => {
      if (this.socket !== socket || typeof e.data !== 'string') return;
      if (!inside) {
        inside = true;
        this.tries = 0;
        this.status('on');
      }
      this.deliver(JSON.parse(e.data));
    });
    socket.addEventListener('close', (e) => {
      if (this.closed || this.socket !== socket) return;
      if (DO_NOT_RETRY.has(e.code)) return void this.status('refused');
      this.status('connecting');
      this.retry = window.setTimeout(() => this.connect(), Math.min(15_000, 1000 * 2 ** this.tries++));
    });
  }

  write(message: object): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  close(): void {
    this.closed = true;
    window.clearInterval(this.alive);
    window.clearTimeout(this.retry);
    document.removeEventListener('visibilitychange', this.wake);
    this.socket?.close();
  }
}

export interface SocketOptions {
  url: string;
  key: string;
  nick: string;
  look: MateLook;
  /** Este aparato puede mandar las órdenes de la maestra. */
  teacher: boolean;
}

/** El aparato de un niño en la sala del servidor. */
export class SocketLink implements ClassLink {
  private readonly socket: RoomSocket;

  constructor({ url, key, nick, look, teacher }: SocketOptions, deliver: (message: ServerMessage) => void, status: (status: LinkStatus) => void) {
    // El aparato es distinto en cada pestaña, y el mismo al recargarla: al volver, sigue en su sitio (y en su duelo).
    this.socket = new RoomSocket(url, { t: 'hello', clave: key, aparato: deviceId(), nick, look, maestra: teacher }, (m) => deliver(m as ServerMessage), status);
  }

  /** Sin conexión no se guarda nada para luego: al volver, `LiveClass` dice dónde está. */
  send(message: ClientMessage): void {
    this.socket.write(message);
  }

  teacher(command: TeacherCommand): void {
    this.socket.write({ t: 'maestra', orden: command });
  }

  close(): void {
    this.socket.close();
  }
}

/** El panel de la maestra en la sala del servidor: no es un niño más, solo mira y manda. */
export class PanelLink {
  private readonly socket: RoomSocket;

  constructor(o: { url: string; key: string }, view: (view: TeacherView) => void, status: (status: LinkStatus) => void) {
    this.socket = new RoomSocket(o.url, { t: 'hello', clave: o.key, maestra: true, panel: true }, (m) => view((m as TeacherMessage).view), status);
  }

  teacher(command: TeacherCommand): void {
    this.socket.write({ t: 'maestra', orden: command });
  }

  close(): void {
    this.socket.close();
  }
}

const DEVICE_KEY = 'kalku:clase-viva-aparato';

/** Un número al azar que se borra al cerrar la pestaña: no dice nada de quién es. */
function deviceId(): string {
  try {
    const id = sessionStorage.getItem(DEVICE_KEY) ?? crypto.randomUUID();
    sessionStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}
