import { generateRegion, regionSpec, type RegionMap } from '@kalku/world';
import { Room, type RoomFlags } from '../src/index';

export const PRADERA: RegionMap = generateRegion(regionSpec('pradera-uno'), regionSpec('pradera-uno').seed);

export function room(flags: Partial<RoomFlags> = {}): Room {
  return new Room({ open: true, ...flags });
}

/** Entra y se pone en la Pradera, en esa casilla. */
export function joined(r: Room, nick: string, x = 1, y = 1): number {
  const j = r.join({ nick, look: { outfit: {}, badge: 0 } });
  if (!('id' in j)) throw new Error(j.error);
  r.receive(j.id, { t: 'enter', region: 'pradera-uno', x, y }, 0);
  return j.id;
}

/** Los latidos de un segundo entero. */
export function ticks(r: Room, from: number): void {
  r.tick(from + 500);
  r.tick(from + 1000);
}
