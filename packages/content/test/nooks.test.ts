import { generateRegion, REGIONS, walkFrom, type Point } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import { sparkSpots } from '../src/index.js';
import { SECONDS_PER_TILE } from './storyWalk.js';

/**
 * Rincones (#254; debate del pulido del mapa): algo que hacer (una chispita) y
 * algo que mirar en los rincones que se veían vacíos, sin que ningún tramo
 * pase de 15 s andando: el claro queda a 15 s o menos de una posta, de un
 * lugar o de la entrada.
 */
describe('rincones del mapa (#254)', () => {
  for (const spec of REGIONS.filter((r) => (r.nooks ?? []).length > 0)) {
    const map = generateRegion(spec, spec.seed);
    const at = (p: Point): number => p.y * map.width + p.x;

    it(`${spec.id}: cada rincón tiene su chispita en el claro`, () => {
      const sparks = sparkSpots(map, spec.id);
      for (const nook of map.nooks ?? []) {
        const cells = new Set(nook.cells.map(at));
        expect(sparks.some((s) => cells.has(at(s.tile))), nook.id).toBe(true);
      }
    });

    it(`${spec.id}: cada rincón está a 15 s o menos andando de una posta, de un lugar o de la entrada`, () => {
      const from = [map.entrance, ...map.places.flatMap((p) => [p.link, ...(p.door ? [p.door] : [])]), ...(map.posts ?? []).map((p) => p.at)].map(at);
      const dist = walkFrom(map.tiles, map.width, map.height, from);
      for (const nook of map.nooks ?? []) {
        const tiles = Math.max(...nook.cells.map((c) => dist[at(c)] ?? -1));
        expect(tiles, nook.id).toBeGreaterThan(0);
        expect(tiles * SECONDS_PER_TILE, `${nook.id}: ${tiles} casillas`).toBeLessThanOrEqual(15);
      }
    });
  }
});
