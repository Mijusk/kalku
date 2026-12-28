/**
 * Mide la sala con una clase entera de aparatos simulados (sin ningún niño):
 * cada uno es una conexión de verdad que se mueve, saluda y abre ventanas.
 * Antes: `npm run dev -w @kalku/class-room` en otra terminal.
 *
 *   npm run medir -w @kalku/class-room -- [niños=30] [segundos=60] [salas=1]
 */
import { BotClient, endOf } from '@kalku/online';
import { generateRegion, pathTo, regionSpec } from '@kalku/world';

const [kids = 30, seconds = 60, rooms = 1] = process.argv.slice(2).map(Number);
const spec = regionSpec('pradera-uno');
const map = generateRegion(spec, spec.seed);
const spots = map.places.map((p) => ({ x: p.x, y: p.y }));
const total = { sent: 0, sentBytes: 0, got: 0, gotBytes: 0, closed: 0 };
const delays = [];
const clients = [];

for (let r = 0; r < rooms; r++) {
  /** Cuándo salió cada paso, para saber cuánto tarda en verlo otro. */
  const left = new Map();
  for (let i = 0; i < kids; i++) {
    const start = pathTo(map, map.entrance, spots[i % spots.length]).at(-1) ?? map.entrance;
    const bot = new BotClient({ seed: r * 100 + i, kind: i === 3 ? 'solo' : i === 7 ? 'pesado' : 'normal', region: spec.id, map, spots, start });
    const socket = new WebSocket(`ws://127.0.0.1:8799/sala/prueba-${r}`);
    const send = (m) => {
      const text = JSON.stringify(m);
      total.sent += 1;
      total.sentBytes += text.length;
      socket.send(text);
    };
    socket.addEventListener('open', () => send({ t: 'hello', clave: 'local', aparato: `${r}-${i}`, nick: `Sim ${i + 1}`, look: { outfit: { body: 'piel-1', hair: 'corto', clothes: 'camiseta' }, badge: i % 6 } }));
    socket.addEventListener('close', () => (total.closed += 1));
    socket.addEventListener('message', (e) => {
      const now = performance.now();
      total.got += 1;
      total.gotBytes += e.data.length;
      const m = JSON.parse(e.data);
      bot.receive(m, now);
      for (const [id, x, y, s] of m.move ?? []) {
        const end = endOf({ x, y }, s);
        const at = left.get(`${id}:${end.x},${end.y}`);
        if (at !== undefined && now - at < 5000) delays.push(now - at);
      }
    });
    clients.push({ bot, socket, send, left });
  }
}

const timer = setInterval(() => {
  const now = performance.now();
  for (const { bot, socket, send, left } of clients) {
    if (socket.readyState !== WebSocket.OPEN || bot.id === 0) continue;
    for (const m of bot.think(now)) {
      send(m);
      if (m.t === 'go') {
        const end = endOf(m, m.s);
        left.set(`${bot.id}:${end.x},${end.y}`, now);
      }
    }
  }
}, 100);

setTimeout(() => {
  clearInterval(timer);
  const cut = total.closed;
  for (const { socket } of clients) socket.close();
  delays.sort((a, b) => a - b);
  const at = (q) => Math.round(delays[Math.floor(delays.length * q)] ?? 0);
  const n = kids * rooms;
  const hour = 3600 / seconds;
  const perRoom = (total.sent / rooms) * hour;
  console.log(JSON.stringify({
    aparatos: n,
    salas: rooms,
    segundos: seconds,
    cortes: cut,
    'mensajes que manda cada niño por segundo': +(total.sent / n / seconds).toFixed(2),
    'mensajes que recibe cada niño por segundo': +(total.got / n / seconds).toFixed(2),
    'KB por segundo que recibe cada niño': +(total.gotBytes / n / seconds / 1024).toFixed(2),
    'MB por niño en una hora': +(((total.gotBytes + total.sentBytes) / n / 1024 / 1024) * hour).toFixed(2),
    'retraso de un paso (ms)': { mitad: at(0.5), 'casi todos (95 %)': at(0.95), peor: at(1 - 1e-9) },
    'una sala en una hora': {
      'mensajes que entran': Math.round(perRoom),
      'peticiones que cobra Cloudflare (20 a 1, más las conexiones)': Math.round(perRoom / 20 + kids),
      'GB-s (128 MB encendidos la hora entera)': 0.125 * 3600,
      'mensajes que cobraría Supabase Realtime (entran + salen)': Math.round(perRoom + (total.got / rooms) * hour),
    },
  }, null, 2));
  process.exit(cut > 0 ? 1 : 0);
}, seconds * 1000);
