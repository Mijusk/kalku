import { describe, expect, it } from 'vitest';
import {
  CASTLES,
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
});
