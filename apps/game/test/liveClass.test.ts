import type { ClientMessage, DuelView, Mate, RoomFlags } from '@kalku/online';
import { createRng } from '@kalku/exercises';
import { parseLook } from '@kalku/online';
import { describe, expect, it } from 'vitest';
import { LiveClass, nearest, SEND_MS, SPEECH_MS, type LiveEvent } from '../src/online/liveClass';
import { lookKey, mateOutfit, myLook, randomLook } from '../src/online/look';
import { defaultProgress } from '../src/progress';

const OPEN: RoomFlags = { open: true, frozen: false, phrases: true, corro: true };
const mate = (id: number, x: number, y: number): Mate => ({ id, nick: `Sim ${id}`, banner: id, outfit: {}, badge: 0, x, y });

function setup() {
  const sent: ClientMessage[] = [];
  const events: LiveEvent[] = [];
  const clock = { now: 0 };
  const live = new LiveClass({ send: (m) => sent.push(m), close: () => undefined }, () => clock.now);
  live.on((e) => events.push(e));
  live.receive({ t: 'welcome', you: 1, banner: 0, nick: 'Zorro', flags: OPEN });
  live.enter('pradera-uno', { x: 5, y: 5 });
  live.receive({ t: 'here', region: 'pradera-uno', mates: [mate(2, 6, 5)] });
  sent.length = 0;
  return { live, sent, events, clock };
}

describe('la clase en directo en el aparato', () => {
  it('junta los pasos y los manda de una vez', () => {
    const { live, sent, clock } = setup();
    live.step({ x: 5, y: 5 }, { x: 6, y: 5 }, 150);
    live.step({ x: 6, y: 5 }, { x: 7, y: 5 }, 150);
    live.step({ x: 7, y: 5 }, { x: 7, y: 6 }, 150);
    live.update(16, () => undefined);
    expect(sent).toEqual([]);
    clock.now = SEND_MS;
    live.update(16, () => undefined);
    expect(sent).toEqual([{ t: 'go', x: 5, y: 5, s: 'rrd', ms: 150 }]);
  });

  it('un salto (viajar con Uni) no se anda: aparece allí', () => {
    const { live, sent, clock } = setup();
    live.step({ x: 5, y: 5 }, { x: 30, y: 9 }, 150);
    clock.now = SEND_MS;
    live.update(16, () => undefined);
    expect(sent).toEqual([{ t: 'enter', region: 'pradera-uno', x: 30, y: 9 }]);
  });

  it('un compañero anda por donde dice la sala', () => {
    const { live } = setup();
    live.receive({ t: 'tick', move: [[2, 6, 5, 'rr', 100]] });
    const seen: number[] = [];
    live.update(100, (_, at) => seen.push(at.x));
    live.update(100, (_, at) => seen.push(at.x));
    expect(seen).toEqual([7, 8]);
  });

  it('con «Ojos a la pizarra» nadie se mueve ni se puede hablar', () => {
    const { live, sent, clock } = setup();
    live.receive({ t: 'tick', move: [[2, 6, 5, 'rr', 100]] });
    live.step({ x: 5, y: 5 }, { x: 6, y: 5 }, 150);
    live.receive({ t: 'flags', flags: { ...OPEN, frozen: true } });
    clock.now = SEND_MS;
    let x = 0;
    live.update(500, (_, at) => (x = at.x));
    live.say('hola');
    expect(x).toBe(6);
    expect(sent).toEqual([]);
  });

  it('las frases se ven un rato, y la maestra las puede apagar', () => {
    const { live, events, clock } = setup();
    live.receive({ t: 'tick', say: [[2, 'jugamos', 1]] });
    expect(events.at(-1)).toEqual({ t: 'said', id: 2, phrase: 'jugamos', toYou: true });
    expect(live.mates.get(2)?.speech?.phrase).toBe('jugamos');
    clock.now = SPEECH_MS;
    live.update(16, () => undefined);
    expect(live.mates.get(2)?.speech).toBeUndefined();
    live.receive({ t: 'tick', say: [[2, 'hola', 0]] });
    live.receive({ t: 'flags', flags: { ...OPEN, phrases: false } });
    expect(live.mates.get(2)?.speech).toBeUndefined();
    expect(live.canTalk()).toBe(false);
  });

  it('descansar de alguien le quita del mapa en el momento', () => {
    const { live, sent } = setup();
    live.rest(2);
    expect(live.mates.has(2)).toBe(false);
    expect(sent).toEqual([{ t: 'rest', id: 2 }]);
  });

  it('si se corta la conexión no se ve a nadie, y al volver dice dónde está', () => {
    const { live, sent, clock } = setup();
    live.step({ x: 5, y: 5 }, { x: 6, y: 5 }, 150);
    clock.now = SEND_MS;
    live.update(16, () => undefined);
    live.setStatus('connecting');
    expect(live.mates.size).toBe(0);
    expect(live.canTalk()).toBe(false);
    sent.length = 0;
    live.setStatus('on');
    live.receive({ t: 'welcome', you: 7, banner: 3, nick: 'Zorro', flags: OPEN });
    expect(sent).toEqual([{ t: 'enter', region: 'pradera-uno', x: 6, y: 5 }]);
    expect(live.canTalk()).toBe(true);
  });

  it('una lista de otra región llega tarde y no se usa', () => {
    const { live } = setup();
    live.enter('bosque-decenas', { x: 1, y: 1 });
    live.receive({ t: 'here', region: 'pradera-uno', mates: [mate(9, 1, 1)] });
    expect(live.mates.size).toBe(0);
  });

  it('los apodos son de los más cercanos, y siempre de quien te habla', () => {
    const list = [{ id: 1, x: 9, y: 0 }, { id: 2, x: 1, y: 0 }, { id: 3, x: 50, y: 0, first: true }, { id: 4, x: 3, y: 0 }];
    expect(nearest(list, { x: 0, y: 0 }, 2).map((l) => l.id)).toEqual([3, 2]);
  });
});

describe('lo que se ve de un niño', () => {
  it('solo aspecto e insignia: nada de curso, nivel, aciertos ni tiempos', () => {
    expect(Object.keys(myLook(defaultProgress())).sort()).toEqual(['badge', 'outfit']);
  });

  it('pasa entero por el filtro de la sala y se puede dibujar', () => {
    const rng = createRng(5);
    for (let i = 0; i < 300; i++) {
      const look = randomLook(rng);
      expect(parseLook(JSON.parse(JSON.stringify(look)))).toEqual(look);
      expect(lookKey(look)).toContain(mateOutfit(look).body);
    }
  });
});

describe('un duelo del Corro en el aparato', () => {
  const HAND = { shield: 2, card: 2, chain: 2 };
  const duel = (n: number, more: Partial<DuelView> = {}): DuelView => ({
    t: 'duel', n, rival: { nick: 'Nutria', banner: 2, look: { outfit: {}, badge: 0 } }, turn: 'choose', round: 0, hands: [HAND, HAND], tiles: [0, 0], history: [], lens: true, left: 2, ...more,
  });
  const welcome = (resumed?: boolean) => ({ t: 'welcome', you: 1, banner: 0, nick: 'Zorro', flags: OPEN, ...(resumed ? { resumed } : {}) }) as const;

  it('guarda la última vista y avisa', () => {
    const { live, events } = setup();
    live.receive(duel(7));
    expect(live.duel?.n).toBe(7);
    expect(events.at(-1)).toEqual({ t: 'duel' });
  });

  it('de la cuenta solo dice que ya está hecha', () => {
    const { live, sent } = setup();
    live.receive(duel(7));
    live.pick(0, 'shield', { lens: false, again: false });
    live.ready(0);
    expect(sent).toEqual([{ t: 'pick', r: 0, g: 'shield', lens: false, again: false }, { t: 'ready', r: 0 }]);
  });

  it('si salgo sin conexión y la sala no se entera, se lo vuelve a decir', () => {
    const { live, sent } = setup();
    live.receive(duel(7));
    live.quit();
    live.receive(duel(7));
    expect(live.duel).toBeUndefined();
    expect(sent).toEqual([{ t: 'quit' }, { t: 'quit' }]);
    // Un duelo nuevo con el mismo, sí.
    live.receive(duel(8));
    expect(live.duel?.n).toBe(8);
  });

  it('al volver de un corte, el duelo sigue si la sala lo guarda y se acaba si no', () => {
    const { live } = setup();
    live.receive(duel(7));
    live.setStatus('connecting');
    live.receive(welcome(true));
    expect(live.duel?.turn).toBe('choose');
    live.receive(welcome());
    expect(live.duel).toMatchObject({ turn: 'end', over: 'cut', left: 0 });
  });

  it('un duelo ya acabado sigue acabado, sin revancha', () => {
    const { live } = setup();
    live.receive(duel(7, { turn: 'end', over: 'done' }));
    live.setStatus('refused');
    expect(live.duel).toMatchObject({ over: 'done', left: 0, gone: true });
  });
});
