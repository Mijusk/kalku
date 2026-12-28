import { parseLook, Room, ROOM, type TeacherCommand } from '@kalku/online';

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
  private room = new Room({ open: true });
  private readonly clients = new Map<number, Client>();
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
      if (id === undefined) {
        clearTimeout(late);
        id = this.hello(socket, message);
        return;
      }
      const client = this.clients.get(id);
      if (!client) return;
      client.heardAt = Date.now();
      if (message.t === 'vivo') return;
      client.playedAt = client.heardAt;
      if (message.t !== 'maestra') return void this.room.receive(id, message, client.heardAt);
      const command = client.teacher ? teacherCommand(message) : undefined;
      if (command) this.room.teacher(command);
    });
    const leave = (): void => {
      clearTimeout(late);
      if (id !== undefined) this.drop(id);
    };
    socket.addEventListener('close', leave);
    socket.addEventListener('error', leave);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private hello(socket: CfWebSocket, m: Record<string, unknown>): number | undefined {
    if (m.t !== 'hello' || !this.env.CLAVE_PRUEBA || m.clave !== this.env.CLAVE_PRUEBA) return void socket.close(4003, 'clave');
    const device = typeof m.aparato === 'string' ? m.aparato.slice(0, 40) : '';
    for (const [other, c] of this.clients) if (device !== '' && c.device === device) this.drop(other, 4004, 'ha vuelto a entrar');
    // Con la tarjeta de clase, el apodo lo pondrá la sala con la lista; de momento, el del aparato.
    const nick = typeof m.nick === 'string' ? m.nick.slice(0, 30) : '';
    const joined = this.room.join({ nick, look: parseLook(m.look) });
    if (!('id' in joined)) return void socket.close(4000, joined.error);
    const now = Date.now();
    this.clients.set(joined.id, { socket, device, teacher: m.maestra === true, heardAt: now, playedAt: now });
    this.timer ??= setInterval(() => this.beat(), ROOM.tickMs);
    return joined.id;
  }

  private beat(): void {
    const now = Date.now();
    for (const { to, message } of this.room.tick(now)) this.clients.get(to)?.socket.send(JSON.stringify(message));
    for (const [id, c] of this.clients) {
      if (now - c.heardAt > GONE_MS) this.drop(id, 4005, 'sin noticias');
      else if (now - c.playedAt > IDLE_MS) this.drop(id, 4001, 'mucho rato quieto');
    }
  }

  private drop(id: number, code?: number, reason?: string): void {
    const client = this.clients.get(id);
    if (!client) return;
    this.clients.delete(id);
    this.room.leave(id);
    if (code !== undefined) client.socket.close(code, reason);
    if (this.clients.size > 0) return;
    // Sin nadie dentro no hay latido (ni gasto), y la sala vuelve a empezar de cero.
    clearInterval(this.timer);
    this.timer = undefined;
    this.room = new Room({ open: true });
  }
}

function teacherCommand(m: Record<string, unknown>): TeacherCommand | undefined {
  const c = m.orden as { t?: unknown; on?: unknown } | undefined;
  if (typeof c !== 'object' || c === null || typeof c.on !== 'boolean') return undefined;
  return c.t === 'open' || c.t === 'freeze' || c.t === 'phrases' ? { t: c.t, on: c.on } : undefined;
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
