import { describe, expect, it } from 'vitest';
import { createRng, generateExercise } from '@kalku/exercises';
import {
  CASTLE_PLANS,
  CASTLES,
  creaturesForSkill,
  DUEL,
  insideSpawn,
  KEY_EXERCISES,
  KEY_SESSION_MAX,
  motifHint,
  motifHintLevel,
  canTalk,
  castleInside,
  castlesWithoutPlan,
  insideLegs,
  insidePath,
  insideTarget,
  INSIDE_RULES,
  openDoors,
  openSections,
  sectionAt,
  thingAt,
  validateCastleInside,
  winCastle,
  winKey,
  type CastlesState,
} from '../src/index.js';

describe('castillos por dentro', () => {
  it('todos los castillos tienen plano', () => {
    expect(castlesWithoutPlan()).toEqual([]);
  });

  it.each(CASTLES.map((c) => c.id))('el plano de %s cumple las reglas del debate', (id) => {
    expect(validateCastleInside(id)).toEqual([]);
  });

  it.each(CASTLES.map((c) => c.id))('%s: andar poco (cada tramo y el total)', (id) => {
    const legs = insideLegs(id);
    expect(legs).toHaveLength(CASTLES.find((c) => c.id === id)!.rooms.length + 1);
    for (const leg of legs) expect(leg.steps).toBeLessThanOrEqual(INSIDE_RULES.maxLeg);
    const seconds = (legs.reduce((s, l) => s + l.steps, 0) * INSIDE_RULES.stepMs) / 1000;
    expect(seconds).toBeLessThan(INSIDE_RULES.maxTotalSeconds);
  });

  it('al entrar solo está abierto el vestíbulo; cada llave abre la sección siguiente', () => {
    const castle = CASTLES[0]!;
    const inside = castleInside(castle.id);
    let state: CastlesState = {};
    expect([...openSections(inside, state)].sort()).toEqual([0]);
    castle.rooms.forEach((room, i) => {
      expect(openSections(inside, state).has(i + 1)).toBe(false);
      state = winKey(state, castle.id, room.id);
      if (i < castle.rooms.length - 1) expect(openSections(inside, state).has(i + 1)).toBe(true);
    });
    // Con las cuatro, también el trono.
    expect(openSections(inside, state).has(inside.throneSection)).toBe(true);
  });

  it('las puertas salen de las llaves guardadas, en cualquier orden (guardados de antes)', () => {
    const castle = CASTLES[0]!;
    const inside = castleInside(castle.id);
    const third = castle.rooms[2]!;
    const state = winKey({}, castle.id, third.id);
    expect(openDoors(state, castle)).toEqual([false, false, true, false]);
    // Lo siguiente sigue siendo la primera llave que falta, y se llega a ella.
    const target = insideTarget(inside, state);
    expect(target?.thing).toEqual({ kind: 'giver', room: 0 });
    const route = insidePath(inside, state, inside.start, target!.point);
    expect(route.length).toBeGreaterThan(0);
  });

  it('con el castillo ganado, todo abierto y sin objetivo', () => {
    const castle = CASTLES[1]!;
    const inside = castleInside(castle.id);
    const state = winCastle({}, castle.id);
    expect(openDoors(state, castle).every(Boolean)).toBe(true);
    expect(openSections(inside, state).has(inside.throneSection)).toBe(true);
    expect(insideTarget(inside, state)).toBeUndefined();
  });

  it('no se cruza una puerta cerrada: sin llaves, el camino a la segunda llave se queda antes', () => {
    for (const castle of CASTLES) {
      const inside = castleInside(castle.id);
      const second = inside.givers[1]!;
      const route = insidePath(inside, {}, inside.start, second);
      const end = route[route.length - 1] ?? inside.start;
      expect(sectionAt(inside, end)).toBe(0);
    }
  });

  it('la puerta que habla solo habla con quien llega por su lado', () => {
    const castle = CASTLES.find((c) => c.id === 'castillo-sumas')!;
    const inside = castleInside(castle.id);
    const room = castle.rooms.findIndex((r) => r.key === 'choice');
    const door = inside.givers[room]!;
    expect(thingAt(inside, door)).toEqual({ kind: 'giver', room });
    const sides = [{ x: door.x - 1, y: door.y }, { x: door.x + 1, y: door.y }];
    const talks = sides.map((p) => canTalk(inside, p, door));
    // Un lado sí (su sección) y el otro no (el vestíbulo).
    expect(talks.filter(Boolean)).toHaveLength(1);
    expect(sides.filter((p, i) => talks[i]).map((p) => sectionAt(inside, p))).toEqual([room]);
  });

  it('el objetivo es la primera llave que falta y, con todas, el Guardián', () => {
    const castle = CASTLES[0]!;
    const inside = castleInside(castle.id);
    let state: CastlesState = {};
    for (let i = 0; i < castle.rooms.length; i++) {
      expect(insideTarget(inside, state)?.thing).toEqual({ kind: 'giver', room: i });
      state = winKey(state, castle.id, castle.rooms[i]!.id);
    }
    expect(insideTarget(inside, state)?.thing).toEqual({ kind: 'guardian' });
  });

  it('al volver otro día se aparece al principio de la sección que toca, cerca de su llave', () => {
    for (const castle of CASTLES) {
      const inside = castleInside(castle.id);
      let state: CastlesState = {};
      expect(insideSpawn(inside, state)).toEqual(inside.start);
      castle.rooms.forEach((room, i) => {
        state = winKey(state, castle.id, room.id);
        const spawn = insideSpawn(inside, state);
        const want = i + 1 < castle.rooms.length ? i + 1 : inside.throneSection;
        expect(sectionAt(inside, spawn)).toBe(want);
      });
      expect(insideSpawn(inside, winCastle({}, castle.id))).toEqual(inside.start);
    }
  });

  it('cada castillo tiene su forma y su manera de abrir', () => {
    const openers = new Set(CASTLES.map((c) => CASTLE_PLANS[c.id]!.opener));
    const motifs = new Set(CASTLES.map((c) => CASTLE_PLANS[c.id]!.motif));
    const sizes = new Set(CASTLES.map((c) => `${castleInside(c.id).width}x${castleInside(c.id).height}`));
    expect(openers.size).toBe(CASTLES.length);
    expect(motifs.size).toBe(CASTLES.length);
    expect(sizes.size).toBe(CASTLES.length);
    // La torre sube: el trono arriba del todo.
    const tower = castleInside('torre-restas');
    expect(tower.reading).toBe('up');
    expect(tower.guardian.y).toBeLessThan(Math.min(...tower.givers.map((p) => p.y)));
  });

  it('el público del trono espera fuera de la alfombra y no tapa el paso al Guardián', () => {
    for (const castle of CASTLES) {
      const inside = castleInside(castle.id);
      expect(inside.audience.length).toBe(castle.keysForThrone);
      for (const p of inside.audience) {
        expect(sectionAt(inside, p)).toBe(inside.throneSection);
        expect(inside.tiles[p.y * inside.width + p.x]).toBe('floor');
      }
      const all = winCastle({}, castle.id);
      const route = insidePath(inside, all, inside.start, { x: inside.guardian.x, y: inside.guardian.y + 1 });
      expect(route.length).toBeGreaterThan(0);
    }
  });

  it('una llave cabe en una sesión de clase', () => {
    expect(KEY_EXERCISES.painting).toBeLessThanOrEqual(KEY_SESSION_MAX);
    expect(KEY_EXERCISES.choice).toBeLessThanOrEqual(KEY_SESSION_MAX);
    expect(KEY_EXERCISES.room).toBeLessThanOrEqual(KEY_SESSION_MAX);
    // Combates de llave: cada turno, una carta de lo que toca (la mayoría, 60 %) y, como mucho, un escudo.
    for (const castle of CASTLES) {
      for (const skill of castle.skills) {
        for (const creature of creaturesForSkill(skill)) {
          const turns = Math.ceil(creature.hp / DUEL.damage.current);
          expect(turns * 2, `${castle.id} · ${creature.id}`).toBeLessThanOrEqual(KEY_SESSION_MAX);
        }
      }
    }
  });
});

describe('la pista dibuja la cosa contable del castillo', () => {
  const rng = createRng(4242);
  const sample = (skill: Parameters<typeof generateExercise>[0], n = 200) => Array.from({ length: n }, () => generateExercise(skill, rng));

  it('cada castillo dibuja su familia de cuentas y nunca la respuesta', () => {
    const cases = [
      ['bunch', 'add-within-10'],
      ['steps', 'sub-within-10'],
      ['tens', 'add-within-100-no-carry'],
      ['rows', 'mult-3-4'],
      ['channels', 'div-share'],
    ] as const;
    for (const [kind, skill] of cases) {
      const drawn = sample(skill).filter((ex) => ex.hidden === 'c').map((ex) => [ex, motifHint(kind, ex)] as const);
      expect(drawn.some(([, h]) => h !== undefined), `${kind} con ${skill}`).toBe(true);
      for (const [ex, h] of drawn) {
        if (!h) continue;
        expect(h.kind).toBe(kind);
        // El texto lleva los datos, no el resultado (salvo que coincida con un dato).
        if (ex.answer !== ex.a && ex.answer !== ex.b && !String(ex.a).includes(String(ex.answer)) && !String(ex.b).includes(String(ex.answer))) {
          expect(h.text.es.includes(` ${ex.answer} `) || h.text.es.endsWith(` ${ex.answer}.`)).toBe(false);
        }
      }
    }
  });

  it('si la cuenta no es de la familia del castillo, sale la pista de siempre', () => {
    for (const ex of sample('mult-3-4', 50)) expect(motifHint('bunch', ex)).toBeUndefined();
    for (const ex of sample('add-within-10', 50)) expect(motifHint('channels', ex)).toBeUndefined();
    const missing = sample('add-within-10', 200).filter((ex) => ex.hidden !== 'c');
    for (const ex of missing) expect(motifHint('bunch', ex)).toBeUndefined();
  });

  it('el texto de la pista dice «1 flor», no «1 flores», en los dos idiomas', () => {
    const ex = sample('add-within-10', 400).find((e) => e.hidden === 'c' && e.b === 1);
    if (!ex) throw new Error('No ha salido ninguna suma con un 1');
    const h = motifHint('bunch', ex);
    expect(h?.text.es).toContain(' 1 flor.');
    expect(h?.text.ca).toContain(' 1 flor.');
  });

  it('en Brote se dibuja desde la primera pista; en Aventura, desde la segunda', () => {
    expect(motifHintLevel('young')).toBe(1);
    expect(motifHintLevel('older')).toBe(2);
  });
});
