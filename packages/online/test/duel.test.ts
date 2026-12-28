import { CORRO, corroOptions, type CorroGesture } from '@kalku/content/corro';
import { describe, expect, it } from 'vitest';
import { BotClient, parseClientMessage, Room, ROOM, type ClientMessage, type DuelView, type RoomFlags, type RoomOptions, type ServerMessage } from '../src/index';
import { joined, PRADERA } from './helpers';

/** Dos aparatos en la misma sala: guarda la última vista del duelo de cada uno y todo lo que han recibido. */
class Table {
  now = 0;
  readonly room: Room;
  readonly a: number;
  readonly b: number;
  readonly got = new Map<number, ServerMessage[]>();

  constructor(flags: Partial<RoomFlags> = {}, options: RoomOptions = {}) {
    this.room = new Room({ open: true, ...flags }, options);
    this.a = joined(this.room, 'Zorro', 5, 5);
    this.b = joined(this.room, 'Nutria', 6, 5);
    this.beat();
  }

  send(id: number, m: ClientMessage): void {
    this.room.receive(id, m, this.now);
  }

  beat(ms = 500): void {
    this.now += ms;
    for (const { to, message } of this.room.tick(this.now)) this.got.set(to, [...(this.got.get(to) ?? []), message]);
  }

  view(id: number): DuelView {
    const views = (this.got.get(id) ?? []).filter((m): m is DuelView => m.t === 'duel');
    const last = views.at(-1);
    if (!last) throw new Error('No hay duelo');
    return last;
  }

  has(id: number, t: ServerMessage['t']): boolean {
    return (this.got.get(id) ?? []).some((m) => m.t === t);
  }

  start(): this {
    this.send(this.a, { t: 'say', p: 'jugamos', to: this.b });
    this.beat();
    this.send(this.b, { t: 'play', id: this.a });
    this.beat();
    return this;
  }

  pick(id: number, g: CorroGesture, more: { lens?: boolean; again?: boolean } = {}): void {
    this.send(id, { t: 'pick', r: this.view(id).round, g, ...more });
    this.beat();
  }

  ready(id: number): void {
    this.send(id, { t: 'ready', r: this.view(id).round });
    this.beat();
  }

  round(a: CorroGesture, b: CorroGesture): void {
    this.pick(this.a, a);
    this.pick(this.b, b);
    this.ready(this.a);
    this.ready(this.b);
  }

  whole(): void {
    this.round('shield', 'card');
    this.round('card', 'shield');
    this.round('chain', 'chain');
    this.round('shield', 'card');
  }
}

describe('el Corro entre dos aparatos', () => {
  it('se empieza con «¿Jugamos?» y «¡Vale!», y cada uno se ve el primero', () => {
    const t = new Table().start();
    const [a, b] = [t.view(t.a), t.view(t.b)];
    expect(a.n).toBe(b.n);
    expect([a.rival.nick, b.rival.nick]).toEqual(['Nutria', 'Zorro']);
    expect([a.turn, b.turn]).toEqual(['choose', 'choose']);
    t.round('shield', 'card');
    expect(t.view(t.a)).toMatchObject({ round: 1, tiles: [4, 2], history: [{ picks: ['shield', 'card'], winner: 0, tiles: [4, 2] }] });
    expect(t.view(t.b)).toMatchObject({ round: 1, tiles: [2, 4], history: [{ picks: ['card', 'shield'], winner: 1, tiles: [2, 4] }] });
  });

  it('nadie empieza un duelo con quien no se lo ha preguntado, ni pasado un minuto', () => {
    const t = new Table();
    t.send(t.b, { t: 'play', id: t.a });
    t.beat();
    expect(t.has(t.a, 'duel')).toBe(false);
    t.send(t.a, { t: 'say', p: 'jugamos', to: t.b });
    t.beat(ROOM.askLivesMs + 1);
    t.send(t.b, { t: 'play', id: t.a });
    t.beat();
    expect(t.has(t.a, 'duel')).toBe(false);
    expect(t.got.get(t.b)).toContainEqual({ t: 'wait', what: 'play', id: t.a });
  });

  it('si quien pregunta ya está con otra cosa, no se le saca de ella', () => {
    const t = new Table();
    t.send(t.a, { t: 'say', p: 'jugamos', to: t.b });
    t.send(t.a, { t: 'busy', on: true });
    t.beat();
    t.send(t.b, { t: 'play', id: t.a });
    t.beat();
    expect(t.has(t.a, 'duel')).toBe(false);
  });

  it('el otro no puede saber si he elegido, si he acabado ni cómo me ha ido: no le llega nada', () => {
    const t = new Table().start();
    const before = t.got.get(t.b)?.length;
    t.pick(t.a, 'shield');
    t.ready(t.a);
    expect(t.view(t.a).turn).toBe('wait');
    expect(t.got.get(t.b)?.length).toBe(before);
    // Y al elegir él, su vista tampoco lo dice.
    t.pick(t.b, 'card');
    const view = JSON.stringify(t.view(t.b));
    expect(view).not.toMatch(/ready|wait|shield":1/);
    expect(t.view(t.b).turn).toBe('sum');
  });

  it('un gesto gastado, de otra ronda o repetido no hace nada', () => {
    const t = new Table().start();
    t.send(t.a, { t: 'pick', r: 2, g: 'card' });
    t.beat();
    expect(t.view(t.a).turn).toBe('choose');
    t.pick(t.a, 'shield');
    t.pick(t.a, 'card');
    expect(t.view(t.a).pick).toBe('shield');
    t.pick(t.b, 'shield');
    t.ready(t.a);
    t.ready(t.b);
    t.round('shield', 'card');
    t.pick(t.a, 'shield');
    expect(t.view(t.a)).toMatchObject({ round: 2, turn: 'choose', hands: [{ shield: 0 }, {}] });
  });

  it('sin haber elegido no se puede dar la cuenta por hecha', () => {
    const t = new Table().start();
    t.ready(t.a);
    expect(t.view(t.a).turn).toBe('choose');
  });

  it('la Lupa espera al gesto del otro, tacha uno que no ha sacado y deja cambiar el mío una vez', () => {
    const t = new Table().start();
    t.pick(t.a, 'shield', { lens: true });
    expect(t.view(t.a).turn).toBe('look');
    t.pick(t.b, 'chain');
    const v = t.view(t.a);
    expect(v).toMatchObject({ turn: 'choose', lens: false });
    expect(v.crossed).toBeDefined();
    expect(v.crossed).not.toBe('chain');
    // El mensaje de antes, repetido tras un corte, no gasta el cambio.
    t.pick(t.a, 'shield', { lens: true });
    expect(t.view(t.a).turn).toBe('choose');
    t.pick(t.a, 'card', { again: true });
    expect(t.view(t.a)).toMatchObject({ turn: 'sum', pick: 'card' });
    expect(t.view(t.b).turn).toBe('sum');
    expect(JSON.stringify(t.view(t.b))).not.toContain('crossed');
  });

  it('con dos Lupas a la vez mira una y la otra se guarda: nadie se queda esperando', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const t = new Table({}, { seed }).start();
      t.pick(t.a, 'shield', { lens: true });
      t.pick(t.b, 'chain', { lens: true });
      const views = [t.view(t.a), t.view(t.b)];
      const looks = views.filter((v) => v.crossed !== undefined);
      const keeps = views.filter((v) => v.kept);
      expect([looks.length, keeps.length]).toEqual([1, 1]);
      expect(looks[0]).toMatchObject({ turn: 'choose', lens: false });
      expect(keeps[0]).toMatchObject({ turn: 'sum', lens: true });
    }
  });

  it('en la última ronda la Lupa no mira', () => {
    const t = new Table().start();
    t.round('shield', 'card');
    t.round('card', 'shield');
    t.round('chain', 'chain');
    t.pick(t.a, 'shield', { lens: true });
    expect(t.view(t.a)).toMatchObject({ turn: 'sum', lens: true });
  });

  it('salir a medias acaba el duelo sin ganador', () => {
    const t = new Table().start();
    t.pick(t.a, 'shield');
    t.send(t.a, { t: 'quit' });
    t.beat();
    expect(t.view(t.b)).toMatchObject({ turn: 'end', over: 'left', gone: true, left: 0 });
  });

  it('quien se queda sin conexión vuelve a su duelo donde estaba', () => {
    const t = new Table().start();
    t.pick(t.a, 'shield');
    expect(t.room.disconnect(t.a, t.now)).toBe(true);
    t.beat();
    expect(t.view(t.b).away).toBe(true);
    t.pick(t.b, 'card');
    t.beat(20_000);
    expect(t.room.resume(t.a)).toBe(true);
    t.beat();
    expect(t.got.get(t.a)?.at(-2)).toMatchObject({ t: 'welcome', you: t.a, resumed: true });
    expect(t.view(t.a)).toMatchObject({ turn: 'sum', pick: 'shield' });
    expect(t.view(t.b).away).toBeUndefined();
    t.ready(t.a);
    t.ready(t.b);
    expect(t.view(t.b).round).toBe(1);
  });

  it('si no vuelve, el duelo se acaba y sale de la sala', () => {
    const t = new Table().start();
    t.room.disconnect(t.a, t.now);
    t.beat(ROOM.graceMs + 1);
    expect(t.view(t.b)).toMatchObject({ over: 'cut', gone: true });
    expect(t.room.size).toBe(1);
    expect(t.room.resume(t.a)).toBe(false);
  });

  it('sin duelo, un corte es salir de la sala', () => {
    const t = new Table();
    expect(t.room.disconnect(t.a, t.now)).toBe(false);
    expect(t.room.size).toBe(1);
  });

  it('la revancha empieza cuando la piden los dos', () => {
    const t = new Table().start();
    t.whole();
    const first = t.view(t.a);
    expect(first).toMatchObject({ turn: 'end', over: 'done', left: 2 });
    t.send(t.a, { t: 'rematch' });
    t.beat();
    expect(t.view(t.b)).toMatchObject({ n: first.n, again: [false, true] });
    t.send(t.b, { t: 'rematch' });
    t.beat();
    expect(t.view(t.a)).toMatchObject({ turn: 'choose', round: 0, tiles: [0, 0], left: 1 });
    expect(t.view(t.a).n).not.toBe(first.n);
  });

  it('tres duelos con el mismo y ya no se puede más hoy, ni saliendo y volviendo a entrar', () => {
    const t = new Table();
    for (let i = 0; i < CORRO.perRival; i++) {
      t.start();
      t.beat(ROOM.sayGapMs);
      t.send(t.a, { t: 'quit' });
      t.send(t.b, { t: 'quit' });
      t.beat();
    }
    t.room.leave(t.a);
    const again = joined(t.room, 'Zorro', 5, 5);
    t.beat();
    t.send(again, { t: 'say', p: 'jugamos', to: t.b });
    t.beat();
    t.send(t.b, { t: 'play', id: again });
    t.beat();
    expect(t.has(again, 'duel')).toBe(false);
  });

  it('en la sala de pruebas no hay tope', () => {
    const t = new Table({}, { duelLimits: false });
    for (let i = 0; i < CORRO.perDay + 2; i++) {
      t.start();
      expect(t.view(t.a).left).toBe(CORRO.perRival);
      t.beat(ROOM.sayGapMs);
      t.send(t.a, { t: 'quit' });
      t.send(t.b, { t: 'quit' });
      t.beat();
    }
  });

  it('la maestra apaga el Corro sin cortar a los que juegan, y al cerrar el mapa se cierra todo', () => {
    const t = new Table().start();
    t.room.teacher({ t: 'corro', on: false });
    t.whole();
    expect(t.view(t.a).over).toBe('done');
    t.send(t.a, { t: 'rematch' });
    t.send(t.b, { t: 'rematch' });
    t.beat();
    expect(t.view(t.a).turn).toBe('end');
    const u = new Table().start();
    u.room.teacher({ t: 'open', on: false });
    u.beat();
    expect([u.view(u.a).over, u.view(u.b).over]).toEqual(['closed', 'closed']);
  });

  it('para los demás, los que juegan llevan el cuaderno de siempre hasta que vuelven', () => {
    const t = new Table();
    const c = joined(t.room, 'Olmo', 7, 5);
    t.beat();
    t.start();
    const busy = (t.got.get(c) ?? []).flatMap((m) => (m.t === 'tick' ? (m.busy ?? []) : []));
    expect(busy).toEqual([[t.a, 1], [t.b, 1]]);
    expect(t.has(c, 'duel')).toBe(false);
  });

  it('dos compañeros simulados llegan siempre al final, elijan lo que elijan', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const t = new Table({}, { seed, duelLimits: false }).start();
      const bots = [t.a, t.b].map((id, i) => ({ id, bot: new BotClient({ seed: seed * 10 + i, region: 'pradera-uno', map: PRADERA, spots: [{ x: 8, y: 6 }], start: { x: 5 + i, y: 5 }, plays: true }) }));
      for (const { id, bot } of bots) bot.receive(t.view(id), t.now);
      let done = false;
      for (let s = 0; s < 400 && !done; s++) {
        t.now += 500;
        for (const { id, bot } of bots) for (const m of bot.think(t.now)) if (m.t !== 'enter') t.send(id, m);
        for (const { to, message } of t.room.tick(t.now)) {
          bots.find((b) => b.id === to)?.bot.receive(message, t.now);
          if (message.t === 'duel' && message.over === 'done') {
            done = true;
            expect(message.history).toHaveLength(CORRO.rounds);
            expect(corroOptions(message.hands[0]).length).toBeGreaterThan(0);
          }
        }
      }
      expect(done).toBe(true);
    }
  });

  it('de los mensajes nuevos solo pasa lo que vale', () => {
    expect(parseClientMessage({ t: 'pick', r: 0, g: 'espada' })).toBeUndefined();
    expect(parseClientMessage({ t: 'pick', r: 9, g: 'card' })).toBeUndefined();
    expect(parseClientMessage({ t: 'pick', r: 1, g: 'card', lens: 'si', bien: true })).toEqual({ t: 'pick', r: 1, g: 'card', lens: false, again: false });
    expect(parseClientMessage({ t: 'ready', r: 1, fallos: 3 })).toEqual({ t: 'ready', r: 1 });
    expect(parseClientMessage({ t: 'play', id: 'x' })).toBeUndefined();
  });
});
