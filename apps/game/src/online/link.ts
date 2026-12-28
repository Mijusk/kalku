import { BotClient, Room, ROOM, type BotKind, type ClientMessage, type MateLook, type ServerMessage, type TeacherCommand, type TeacherView } from '@kalku/online';
import { createRng, type Locale } from '@kalku/exercises';
import { pathTo, regionSpec, type Point } from '@kalku/world';
import { regionMap } from '../regionMaps';
import type { ClassLink } from './liveClass';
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

/** Cada cuánto piensan los compañeros simulados (ms). */
const THINK_MS = 100;

/**
 * La clase simulada, entera dentro del aparato: la misma sala que usará el
 * servidor y 29 compañeros que solo saben mandar los mensajes de siempre. No
 * sale nada a internet ni hay ningún niño de verdad. Uno va a su aire y otro
 * es un pesado, para ver cómo le frenan los límites.
 */
export class SimulatedClass implements ClassLink {
  private readonly room = new Room({ open: true });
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
    const nicks = [...NICKNAMES, ...MORE_NICKS].map((n) => n[options.locale]).filter((n) => n !== options.nick);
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
      this.bots.set(id, new BotClient({ seed: 1000 + i, kind, region, map, spots: mine, start }));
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

/**
 * La sala en el servidor (`apps/class-room`), por WebSocket. De momento solo
 * se usa para medir en local: no hay ningún servidor publicado.
 */
export class SocketLink implements ClassLink {
  private readonly socket: WebSocket;
  private readonly waiting: string[] = [];

  constructor(url: string, deliver: (message: ServerMessage) => void, hello: { nick: string; look: MateLook }) {
    this.socket = new WebSocket(url);
    this.socket.addEventListener('open', () => {
      this.socket.send(JSON.stringify({ t: 'hello', ...hello }));
      for (const m of this.waiting.splice(0)) this.socket.send(m);
    });
    this.socket.addEventListener('message', (e) => {
      if (typeof e.data === 'string') deliver(JSON.parse(e.data) as ServerMessage);
    });
  }

  send(message: ClientMessage): void {
    const text = JSON.stringify(message);
    if (this.socket.readyState === WebSocket.OPEN) this.socket.send(text);
    else if (this.socket.readyState === WebSocket.CONNECTING) this.waiting.push(text);
  }

  close(): void {
    this.socket.close();
  }
}
