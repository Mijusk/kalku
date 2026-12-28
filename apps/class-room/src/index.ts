import { randomSeed } from '@kalku/exercises';
import { parseLook, parseTeacherCommand, Room, ROOM, type TeacherMessage } from '@kalku/online';

/**
 * La sala de una clase en un servidor: un Durable Object por sala, con la
 * misma `Room` que la clase simulada del juego. Solo pone los cables: quién
 * está conectado y el latido. No guarda nada en disco y, cuando sale el
 * último, se olvida todo.
 *
 * Es para pruebas entre adultos (Luis lo aprobó el 28 dic 2026). Se entra con
 * una clave que solo está en Cloudflare (`CLAVE_PRUEBA`); sin ella puesta no
 * entra nadie. Antes de un niño de verdad hace falta la evaluación de impacto,
 * y entrar con la tarjeta de clase en lugar de con una clave.
 */
export interface Env {
  ROOMS: DurableObjectNamespace;
  CLAVE_PRUEBA?: string;
  /** Solo la pone `npm run dev`: en local no existe elegir país. */
  EN_LOCAL?: string;
}

/** Un mensaje nunca pasa de esto (el más largo es el primero, con el aspecto). */
const MAX_MESSAGE = 1024;
/** El juego dice que sigue ahí cada 30 s: sin noticias en este rato, se ha ido (se durmió el móvil, se cortó la red). */
const GONE_MS = 75_000;
/** Un aparato olvidado encima de la mesa no gasta sala todo el día. */
const IDLE_MS = 30 * 60_000;
/** Para decir quién es. */
const HELLO_MS = 10_000;

/** Solo desde Kalku (la web y sus vistas previas) o desde el propio ordenador. Los programas sin navegador no mandan origen: les para la clave. */
function allowedOrigin(origin: string | null): boolean {
  return origin === null || /^https:\/\/([a-z0-9-]+\.)?kalku-6ty\.pages\.dev$/.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!env.CLAVE_PRUEBA) return new Response('La sala está cerrada: falta la clave.', { status: 503 });
    if (!allowedOrigin(request.headers.get('Origin'))) return new Response('Solo se entra desde Kalku.', { status: 403 });
    const room = /^\/sala\/([a-z0-9-]{1,40})$/.exec(new URL(request.url).pathname)?.[1];
    if (!room) return new Response('La sala funciona. Se entra desde Kalku.', { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Se entra por WebSocket.', { status: 426 });
    // Siempre dentro de la Unión Europea.
    const rooms = env.EN_LOCAL === 'si' ? env.ROOMS : env.ROOMS.jurisdiction('eu');
    return rooms.get(rooms.idFromName(room)).fetch(request);
  },
};

interface Client {
  socket: CfWebSocket;
  /** El aparato: si vuelve a entrar antes de que se note que se fue, sustituye al de antes. */
  device: string;
  teacher: boolean;
  heardAt: number;
  playedAt: number;
}

export class ClassRoom {
  private room = newRoom();
  /** Quien se ha cortado en mitad de un duelo: su aparato y su sitio, por si vuelve. */
  private readonly waiting = new Map<string, number>();
  private readonly clients = new Map<number, Client>();
  /** La última vez que hubo un niño dentro. */
  private playedAt = 0;
  /** Los paneles del docente (uno, o dos si lo abre también en el móvil), con lo último que se les ha mandado. */
  private readonly panels = new Map<CfWebSocket, { heardAt: number; shown: string }>();
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(
    _state: unknown,
    private readonly env: Env,
  ) {}

  async fetch(): Promise<Response> {
    const pair = new WebSocketPair();
    const socket = pair[1];
    socket.accept();
    let id: number | undefined;
    const late = setTimeout(() => socket.close(4002, 'sin saludo'), HELLO_MS);
    socket.addEventListener('message', (e) => {
      const message = read(e.data);
      if (message === undefined) return;
      const panel = this.panels.get(socket);
      if (panel) {
        panel.heardAt = Date.now();
        const command = message.t === 'maestra' ? parseTeacherCommand(message.orden) : undefined;
        if (command) this.room.teacher(command);
        return;
      }
      if (id === undefined) {
        clearTimeout(late);
        id = this.hello(socket, message);
        return;
      }
      const client = this.clients.get(id);
      // Si ha vuelto a entrar por otra conexión, esta ya no cuenta.
      if (client?.socket !== socket) return;
      client.heardAt = Date.now();
      if (message.t === 'vivo') return;
      client.playedAt = client.heardAt;
      if (message.t !== 'maestra') return void this.room.receive(id, message, client.heardAt);
      const command = client.teacher ? parseTeacherCommand(message.orden) : undefined;
      if (command) this.room.teacher(command);
    });
    const leave = (): void => {
      clearTimeout(late);
      if (this.panels.has(socket)) this.dropPanel(socket);
      else if (id !== undefined && this.clients.get(id)?.socket === socket) this.drop(id);
    };
    socket.addEventListener('close', leave);
    socket.addEventListener('error', leave);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private hello(socket: CfWebSocket, m: Record<string, unknown>): number | undefined {
    if (m.t !== 'hello' || !this.env.CLAVE_PRUEBA || m.clave !== this.env.CLAVE_PRUEBA) return void socket.close(4003, 'clave');
    if (m.panel === true && m.maestra === true) return void this.openPanel(socket);
    const device = typeof m.aparato === 'string' ? m.aparato.slice(0, 40) : '';
    for (const [other, c] of this.clients) if (device !== '' && c.device === device) this.drop(other, 4004, 'ha vuelto a entrar');
    const back = this.waiting.get(device);
    this.waiting.delete(device);
    if (back !== undefined && this.room.resume(back)) return this.welcome(back, socket, device, m.maestra === true);
    // Con la tarjeta de clase, el apodo lo pondrá la sala con la lista; de momento, el del aparato.
    const nick = typeof m.nick === 'string' ? m.nick.slice(0, 30) : '';
    const joined = this.room.join({ nick, look: parseLook(m.look) });
    if (!('id' in joined)) return void socket.close(joined.error === 'closed' ? 4006 : 4000, joined.error);
    return this.welcome(joined.id, socket, device, m.maestra === true);
  }

  private welcome(id: number, socket: CfWebSocket, device: string, teacher: boolean): number {
    const now = Date.now();
    this.clients.set(id, { socket, device, teacher, heardAt: now, playedAt: now });
    this.startBeat(now);
    return id;
  }

  private startBeat(now: number): void {
    this.playedAt = now;
    this.timer ??= setInterval(() => this.beat(), ROOM.tickMs);
  }

  private openPanel(socket: CfWebSocket): void {
    const now = Date.now();
    this.panels.set(socket, { heardAt: now, shown: '' });
    this.room.attend(true, now);
    this.startBeat(now);
  }

  private dropPanel(socket: CfWebSocket, code?: number, reason?: string): void {
    this.panels.delete(socket);
    if (this.panels.size === 0) this.room.attend(false, Date.now());
    if (code !== undefined) socket.close(code, reason);
    this.restIfEmpty();
  }

  private beat(): void {
    const now = Date.now();
    for (const { to, message } of this.room.tick(now)) this.clients.get(to)?.socket.send(JSON.stringify(message));
    for (const [id, c] of this.clients) {
      if (now - c.heardAt > GONE_MS) this.drop(id, 4005, 'sin noticias');
      else if (now - c.playedAt > IDLE_MS) this.drop(id, 4001, 'mucho rato quieto');
    }
    if (this.clients.size > 0) this.playedAt = now;
    this.showPanels(now);
    this.restIfEmpty();
  }

  /** A cada panel, la sala entera cuando algo ha cambiado. */
  private showPanels(now: number): void {
    if (this.panels.size === 0) return;
    const text = JSON.stringify({ t: 'sala', view: this.room.teacherView() } satisfies TeacherMessage);
    for (const [socket, p] of this.panels) {
      if (now - p.heardAt > GONE_MS) this.dropPanel(socket, 4005, 'sin noticias');
      // Un panel olvidado sin nadie en el mapa tampoco gasta sala todo el día.
      else if (now - this.playedAt > IDLE_MS) this.dropPanel(socket, 4001, 'mucho rato sin nadie');
      else if (p.shown !== text) {
        p.shown = text;
        socket.send(text);
      }
    }
  }

  private drop(id: number, code?: number, reason?: string): void {
    const client = this.clients.get(id);
    if (!client) return;
    this.clients.delete(id);
    if (this.room.disconnect(id, Date.now()) && client.device !== '') this.waiting.set(client.device, id);
    if (code !== undefined) client.socket.close(code, reason);
    this.restIfEmpty();
  }

  private restIfEmpty(): void {
    // En la sala también está quien se ha cortado en un duelo y puede volver.
    if (this.clients.size > 0 || this.panels.size > 0 || this.room.size > 0) return;
    // Sin nadie dentro no hay latido (ni gasto), y la sala vuelve a empezar de cero.
    clearInterval(this.timer);
    this.timer = undefined;
    this.room = newRoom();
    this.waiting.clear();
  }
}

/** Entre adultos, sin el tope de duelos al día: si no, a la quinta partida no se podría seguir probando. */
function newRoom(): Room {
  return new Room({ open: true }, { seed: randomSeed(), duelLimits: false });
}

function read(data: unknown): Record<string, unknown> | undefined {
  if (typeof data !== 'string' || data.length > MAX_MESSAGE) return undefined;
  try {
    const value: unknown = JSON.parse(data);
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}
