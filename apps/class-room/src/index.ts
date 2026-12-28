import { parseLook, Room, ROOM } from '@kalku/online';

/**
 * La sala de una clase en un servidor: un Durable Object por clase, con la
 * misma `Room` que la clase simulada del juego. Solo pone los cables:
 * quién está conectado y el latido. No guarda nada en disco y, cuando sale el
 * último, se olvida todo.
 *
 * Es un prototipo para medir en local. Antes de publicarlo hace falta el sí de
 * Luis (es un servicio nuevo), la evaluación de impacto y entrar con la
 * tarjeta de clase; por eso, sin `PRUEBA_LOCAL`, no deja entrar a nadie.
 */
interface Env {
  ROOMS: DurableObjectNamespace;
  /** Solo la pone `npm run dev`. */
  PRUEBA_LOCAL?: string;
}

/** Un mensaje de un niño nunca pasa de esto (el camino más largo son 64 letras). El primero, el aspecto, tampoco. */
const MAX_MESSAGE = 1024;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (env.PRUEBA_LOCAL !== 'si') return new Response('Cerrado', { status: 403 });
    const room = /^\/sala\/([a-z0-9-]{1,40})$/.exec(new URL(request.url).pathname)?.[1];
    if (!room) return new Response('No existe', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Se entra por WebSocket', { status: 426 });
    // Siempre dentro de la Unión Europea. En local esa opción no existe, así que solo se usa si está.
    const rooms = env.PRUEBA_LOCAL === 'si' ? env.ROOMS : env.ROOMS.jurisdiction('eu');
    return rooms.get(rooms.idFromName(room)).fetch(request);
  },
};

export class ClassRoom {
  private room = new Room({ open: true });
  private readonly sockets = new Map<number, CfWebSocket>();
  private timer: ReturnType<typeof setInterval> | undefined;

  async fetch(): Promise<Response> {
    const pair = new WebSocketPair();
    const socket = pair[1];
    socket.accept();
    let id: number | undefined;
    const leave = (): void => {
      if (id === undefined) return;
      this.sockets.delete(id);
      this.room.leave(id);
      id = undefined;
      if (this.sockets.size === 0) this.sleep();
    };
    socket.addEventListener('message', (e) => {
      const message = read(e.data);
      if (message === undefined) return;
      if (id !== undefined) return void this.room.receive(id, message, Date.now());
      const hello = message as { t?: unknown; nick?: unknown; look?: unknown };
      if (hello.t !== 'hello') return;
      // Con la tarjeta de clase, el apodo lo pondrá la sala con la lista; de momento, el de la prueba.
      const nick = typeof hello.nick === 'string' ? hello.nick.slice(0, 30) : '';
      const joined = this.room.join({ nick, look: parseLook(hello.look) });
      if (!('id' in joined)) return void socket.close(4000, joined.error);
      id = joined.id;
      this.sockets.set(id, socket);
      this.timer ??= setInterval(() => this.beat(), ROOM.tickMs);
    });
    socket.addEventListener('close', leave);
    socket.addEventListener('error', leave);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private beat(): void {
    for (const { to, message } of this.room.tick(Date.now())) this.sockets.get(to)?.send(JSON.stringify(message));
  }

  /** Sin nadie dentro no hay latido (ni gasto), y la sala vuelve a empezar de cero. */
  private sleep(): void {
    clearInterval(this.timer);
    this.timer = undefined;
    this.room = new Room({ open: true });
  }
}

function read(data: unknown): unknown {
  if (typeof data !== 'string' || data.length > MAX_MESSAGE) return undefined;
  try {
    const value: unknown = JSON.parse(data);
    return typeof value === 'object' && value !== null ? value : undefined;
  } catch {
    return undefined;
  }
}
