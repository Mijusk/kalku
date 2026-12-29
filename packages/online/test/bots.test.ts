import { canWalk } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import { BotClient, decodeSteps, parseClientMessage, ROOM, type ClientMessage, type SayEntry } from '../src/index';
import { PRADERA, room } from './helpers';

/** Una clase entera de compañeros simulados durante `seconds`, en la sala de verdad. */
function classOf(kinds: ('normal' | 'solo' | 'pesado')[], seconds: number) {
  const r = room();
  const spots = PRADERA.places.map((p) => ({ x: p.x, y: p.y }));
  const bots = kinds.map((kind, i) => new BotClient({ seed: 100 + i, kind, region: 'pradera-uno', map: PRADERA, spots, start: PRADERA.entrance }));
  const byId = new Map<number, BotClient>();
  for (const [i, bot] of bots.entries()) {
    const j = r.join({ nick: `Sim ${i + 1}`, look: { outfit: {}, badge: i % 6 } });
    if (!('id' in j)) throw new Error(j.error);
    byId.set(j.id, bot);
  }
  const sent: { from: number; message: ClientMessage }[] = [];
  const heard: { to: number; at: number; say: SayEntry }[] = [];
  let bytes = 0;
  let out = 0;
  for (let now = 0; now < seconds * 1000; now += 100) {
    for (const [id, bot] of byId) {
      for (const message of bot.think(now)) {
        sent.push({ from: id, message });
        r.receive(id, message, now);
      }
    }
    if (now % ROOM.tickMs !== 0) continue;
    for (const o of r.tick(now)) {
      out += 1;
      bytes += JSON.stringify(o.message).length;
      byId.get(o.to)?.receive(o.message, now);
      if (o.message.t === 'tick') for (const say of o.message.say ?? []) heard.push({ to: o.to, at: now, say });
    }
  }
  return { r, sent, heard, bytes, out, byId };
}

describe('la clase simulada', () => {
  it('30 compañeros: todos los mensajes valen, nadie pisa donde no se puede y la sala da abasto', () => {
    const { r, sent, bytes, out } = classOf(Array.from({ length: 30 }, (_, i) => (i === 4 ? 'solo' : 'normal')), 120);
    expect(r.size).toBe(30);
    for (const { message } of sent) {
      expect(parseClientMessage(message)).toEqual(message);
      if (message.t === 'go') for (const p of decodeSteps({ x: message.x, y: message.y }, message.s)) expect(canWalk(PRADERA, p)).toBe(true);
    }
    // Menos de un mensaje por segundo de cada niño, y menos de 2 KB por segundo a cada aparato.
    expect(sent.length / 30 / 120).toBeLessThan(1);
    expect(bytes / 30 / 120).toBeLessThan(2000);
    expect(out / 30 / 120).toBeLessThanOrEqual(2.1);
  });

  it('el pesado no pasa de los límites: pide una vez, le dicen que no y acaban sin verse', () => {
    const { r, heard, byId } = classOf(['solo', 'pesado'], 180);
    const [victim, pest] = [...byId.keys()];
    expect(heard.filter((h) => h.to === victim && h.say[1] === 'jugamos')).toHaveLength(1);
    const nick = (id: number | undefined): string | undefined => r.teacherView().present.find((p) => p.id === id)?.nick;
    expect(r.teacherView().apart.map((p) => [p.a.nick, p.b.nick].sort())).toEqual([[nick(victim), nick(pest)].sort()]);
  });

  it('con la misma semilla hacen lo mismo', () => {
    const a = classOf(['normal', 'normal', 'solo'], 40).sent;
    const b = classOf(['normal', 'normal', 'solo'], 40).sent;
    expect(a).toEqual(b);
  });
});
