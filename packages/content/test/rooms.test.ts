import { describe, expect, it } from 'vitest';
import { PUZZLE_FAMILIES } from '@kalku/exercises';
import { generateRegion, isReachable, REGIONS } from '@kalku/world';
import { extraHearts, getRoom, HEART_PIECES, heartPieces, parseRoomIds, piecesTowardNext, ROOM_STEPS, ROOMS, roomsIn, startHearts } from '../src/index.js';

describe('salas de una idea (#118)', () => {
  it('4 salas en cada región, con ids únicos', () => {
    expect(roomsIn('pradera-uno')).toHaveLength(4);
    expect(roomsIn('bosque-decenas')).toHaveLength(4);
    expect(roomsIn('montes-tablas')).toHaveLength(4);
    expect(new Set(ROOMS.map((r) => r.id)).size).toBe(ROOMS.length);
  });

  it('cada sala tiene tres puzles de familias que existen, y textos en es y ca', () => {
    for (const room of ROOMS) {
      expect(room.steps).toHaveLength(ROOM_STEPS);
      for (const family of room.steps) expect(PUZZLE_FAMILIES).toContain(family);
      for (const text of [room.name, room.idea]) {
        expect(text.es.trim().length).toBeGreaterThan(0);
        expect(text.ca.trim().length).toBeGreaterThan(0);
      }
    }
    // En Pradera Uno (hasta 20) no hay vagoneta: sus cuentas no tienen decenas.
    for (const room of roomsIn('pradera-uno')) expect(room.steps).not.toContain('cart');
    expect(getRoom('sala-rana')?.region).toBe('pradera-uno');
    expect(getRoom('no-existe')).toBeUndefined();
  });

  it('cada sala está en el mapa de su región y se llega andando hasta su entrada', () => {
    for (const room of ROOMS) {
      const spec = REGIONS.find((r) => r.id === room.region);
      expect(spec, room.id).toBeDefined();
      if (!spec) continue;
      const map = generateRegion(spec, spec.seed);
      const placed = map.places.filter((p) => p.room === room.id);
      expect(placed, room.id).toHaveLength(1);
      const door = placed[0]?.door;
      expect(door && isReachable(map, map.entrance, door), room.id).toBe(true);
    }
    // Y no hay salas en el mapa que no existan en los datos.
    for (const spec of REGIONS) {
      for (const place of spec.places) if (place.room !== undefined) expect(getRoom(place.room)?.region).toBe(spec.id);
    }
  });

  it('guardados: solo ids de salas que existen, sin repetir', () => {
    expect(parseRoomIds(['sala-rana', 'sala-rana', 'inventada', 3, null])).toEqual(['sala-rana']);
    expect(parseRoomIds('sala-rana')).toEqual([]);
    expect(heartPieces(['sala-rana', 'inventada', 'sala-balanza'])).toBe(2);
  });

  it('con 4 trocitos, un corazón más; como mucho 2', () => {
    expect(extraHearts(0)).toBe(0);
    expect(extraHearts(3)).toBe(0);
    expect(extraHearts(HEART_PIECES.perHeart)).toBe(1);
    expect(extraHearts(7)).toBe(1);
    expect(extraHearts(8)).toBe(2);
    expect(extraHearts(100)).toBe(HEART_PIECES.maxExtra);
    expect(extraHearts(-5)).toBe(0);
    // Todas las salas juntas dan justo el máximo.
    expect(extraHearts(ROOMS.length)).toBe(HEART_PIECES.maxExtra);
  });

  it('el combate empieza con los corazones de más', () => {
    const base = startHearts('older', false, 0);
    const more = startHearts('older', false, 0, extraHearts(4));
    expect(more.hearts).toBe(base.hearts + 1);
    expect(more.max).toBe(base.max + 1);
    expect(startHearts('young', true, 2, 2).hearts).toBe(startHearts('young', true, 2).hearts + 2);
  });

  it('cuántos trocitos faltan para el siguiente corazón', () => {
    expect(piecesTowardNext(0)).toEqual({ have: 0, need: 4 });
    expect(piecesTowardNext(3)).toEqual({ have: 3, need: 4 });
    expect(piecesTowardNext(5)).toEqual({ have: 1, need: 4 });
    expect(piecesTowardNext(8)).toBeNull();
  });
});
