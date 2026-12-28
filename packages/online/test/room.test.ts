import { describe, expect, it } from 'vitest';
import { PRADERA, room, joined, ticks } from './helpers';
import { ROOM, type ServerMessage, type TickMessage } from '../src/index';

const tickOf = (out: { to: number; message: ServerMessage }[], to: number): TickMessage | undefined =>
  out.find((o): o is { to: number; message: TickMessage } => o.to === to && o.message.t === 'tick')?.message;

describe('la sala de la clase', () => {
  it('está cerrada hasta que el docente la abre', () => {
    const r = room({ open: false });
    expect(r.join({ nick: 'Zorro', look: { outfit: {}, badge: 0 } })).toEqual({ error: 'closed' });
    r.teacher({ t: 'open', on: true });
    expect(r.join({ nick: 'Zorro', look: { outfit: {}, badge: 0 } })).toEqual({ id: 1 });
  });

  it('caben 40, cada uno con su banderín, y el 41 no entra', () => {
    const r = room();
    for (let i = 0; i < ROOM.max; i++) joined(r, `N${i}`);
    expect(new Set(r.teacherView().present.map((p) => p.banner)).size).toBe(ROOM.max);
    expect(r.join({ nick: 'Uno más', look: { outfit: {}, badge: 0 } })).toEqual({ error: 'full' });
  });

  it('el banderín de la tarjeta se respeta si está libre', () => {
    const r = room();
    r.join({ nick: 'A', look: { outfit: {}, badge: 0 }, banner: 17 });
    r.join({ nick: 'B', look: { outfit: {}, badge: 0 }, banner: 17 });
    const [a, b] = r.teacherView().present;
    expect(a?.banner).toBe(17);
    expect(b?.banner).not.toBe(17);
  });

  it('al entrar en una región ve a los que están, y ellos a él', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    r.tick(0);
    const b = joined(r, 'B', 6, 5);
    const out = r.tick(500);
    const here = out.find((o) => o.to === b && o.message.t === 'here')?.message;
    expect(here && here.t === 'here' ? here.mates.map((m) => m.nick) : []).toEqual(['A']);
    expect(tickOf(out, a)?.join?.map((m) => m.nick)).toEqual(['B']);
  });

  it('en otra región no se ven, y al cambiar de región se va de la vista', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 6, 5);
    r.tick(0);
    r.receive(b, { t: 'enter', region: 'bosque-decenas', x: 3, y: 3 }, 100);
    expect(tickOf(r.tick(500), a)?.left).toEqual([b]);
  });

  it('un paso se manda a los demás y no vuelve a quien lo da', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 6, 6);
    r.tick(0);
    r.receive(a, { t: 'go', x: 5, y: 5, s: 'rr', ms: 150 }, 100);
    r.receive(a, { t: 'go', x: 7, y: 5, s: 'd', ms: 150 }, 200);
    const out = r.tick(500);
    // Los dos trozos del mismo camino viajan juntos.
    expect(tickOf(out, b)?.move).toEqual([[a, 5, 5, 'rrd', 150]]);
    expect(tickOf(out, a)).toBeUndefined();
  });

  it('con todo quieto no manda nada', () => {
    const r = room();
    joined(r, 'A', 5, 5);
    joined(r, 'B', 6, 6);
    r.tick(0);
    r.tick(500);
    expect(r.tick(1000)).toEqual([]);
  });

  it('nadie recibe nunca más de tres frases por minuto', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const others = Array.from({ length: 10 }, (_, i) => joined(r, `N${i}`, 6, 5));
    r.tick(0);
    let heard = 0;
    for (let s = 0; s < 60; s++) {
      for (const o of others) r.receive(o, { t: 'say', p: 'hola' }, s * 1000);
      heard += tickOf(r.tick(s * 1000 + 1), a)?.say?.length ?? 0;
    }
    expect(heard).toBe(ROOM.heardPerMinute);
  });

  it('las frases para todos solo se oyen de cerca', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 40, 30);
    r.tick(0);
    r.receive(b, { t: 'say', p: 'hola' }, 100);
    expect(tickOf(r.tick(500), a)?.say).toBeUndefined();
  });

  it('«¿Jugamos?» solo lo ve a quien se le pide, una vez cada diez minutos, y tras «Ahora no» nunca más en la sesión', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 6, 5);
    const c = joined(r, 'C', 6, 6);
    r.tick(0);
    r.receive(a, { t: 'say', p: 'jugamos', to: b }, 1000);
    let out = r.tick(1500);
    expect(tickOf(out, b)?.say).toEqual([[a, 'jugamos', 1]]);
    expect(tickOf(out, c)?.say).toBeUndefined();
    r.receive(a, { t: 'say', p: 'jugamos', to: b }, 10_000);
    out = r.tick(10_500);
    expect(tickOf(out, b)?.say).toBeUndefined();
    expect(out.some((o) => o.to === a && o.message.t === 'wait')).toBe(true);
    r.receive(b, { t: 'say', p: 'ahora-no', to: a }, 11_000);
    expect(tickOf(r.tick(11_500), a)?.say).toEqual([[b, 'ahora-no', 1]]);
    r.receive(a, { t: 'say', p: 'jugamos', to: b }, 11_000 + ROOM.askGapMs * 3);
    expect(tickOf(r.tick(11_500 + ROOM.askGapMs * 3), b)?.say).toBeUndefined();
  });

  it('seguir 20 s a quien ha dicho «Ahora no» hace que dejen de verse; dos amigos que corren juntos, no', () => {
    const follow = (refused: boolean): number[] => {
      const r = room();
      const a = joined(r, 'A', 5, 5);
      const b = joined(r, 'B', 6, 5);
      r.tick(0);
      if (refused) r.receive(b, { t: 'say', p: 'ahora-no', to: a }, 0);
      for (let s = 0; s < 25; s++) {
        r.receive(b, { t: 'go', x: 6 + s, y: 5, s: 'r', ms: 150 }, s * 1000);
        r.receive(a, { t: 'go', x: 5 + s, y: 5, s: 'r', ms: 150 }, s * 1000);
        ticks(r, s * 1000);
      }
      return r.teacherView().apart.flat();
    };
    expect(follow(true)).toEqual([1, 2]);
    expect(follow(false)).toEqual([]);
  });

  it('«Descansar de este compañero» les quita de la vista a los dos', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 6, 5);
    r.tick(0);
    r.receive(a, { t: 'rest', id: b }, 100);
    const out = r.tick(500);
    expect(tickOf(out, a)?.left).toEqual([b]);
    expect(tickOf(out, b)?.left).toEqual([a]);
  });

  it('«Ojos a la pizarra» para los pasos y las frases de todos, y lo dice', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 6, 5);
    r.tick(0);
    r.teacher({ t: 'freeze', on: true });
    r.receive(a, { t: 'go', x: 5, y: 5, s: 'r', ms: 150 }, 100);
    r.receive(a, { t: 'say', p: 'hola' }, 100);
    const out = r.tick(500);
    expect(tickOf(out, b)).toBeUndefined();
    expect(out.filter((o) => o.message.t === 'flags').map((o) => o.to)).toEqual([a, b]);
  });

  it('el aviso a la maestra le llega solo a ella y una vez', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 6, 5);
    r.tick(0);
    r.receive(a, { t: 'tell', id: b }, 100);
    r.receive(a, { t: 'tell', id: b }, 200);
    expect(r.teacherView().told).toEqual([{ from: a, about: b }]);
    expect(r.tick(500)).toEqual([]);
  });

  it('un aparato que manda sin parar no se come la sala', () => {
    const r = room();
    const a = joined(r, 'A', 5, 5);
    const b = joined(r, 'B', 6, 5);
    r.tick(0);
    for (let i = 0; i < 500; i++) r.receive(a, { t: 'busy', on: i % 2 === 0 }, 2000);
    expect(tickOf(r.tick(2500), b)?.busy?.length ?? 0).toBeLessThanOrEqual(1);
  });

  it('usa el mapa de verdad', () => {
    expect(PRADERA.width).toBeGreaterThan(40);
  });
});

describe('cerrar y volver a abrir', () => {
  it('al cerrar dejan de verse todos y al abrir vuelven', () => {
    const r = room();
    const a = joined(r, 'Zorro', 1, 1);
    const b = joined(r, 'Luna', 2, 1);
    ticks(r, 0);
    r.teacher({ t: 'open', on: false });
    const closed = r.tick(2000).filter((o) => o.to === a).map((o) => o.message);
    expect(closed).toContainEqual({ t: 'flags', flags: { open: false, frozen: false, phrases: true, corro: true } });
    expect(closed).toContainEqual({ t: 'tick', left: [b] });
    r.teacher({ t: 'open', on: true });
    const back = r.tick(2500).filter((o) => o.to === a).map((o) => o.message);
    expect(back.some((m) => m.t === 'tick' && m.join?.some((x) => x.id === b))).toBe(true);
  });
});
