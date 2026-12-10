import { isWalkable, REGIONS } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import { cachedRegionMaps, disguised, regionMap } from '../src/regionMaps';

describe('mapa guardado de cada región (#227)', () => {
  it('la segunda vez no se rehace: es el mismo mapa y los mismos fotogramas', () => {
    const spec = REGIONS[0];
    if (!spec) throw new Error('falta Pradera Uno');
    const first = regionMap(spec);
    const again = regionMap(spec);
    expect(again).toBe(first);
    expect(again.map).toBe(first.map);
    expect(first.ground).toHaveLength(first.map.height);
    expect(first.ground[0]).toHaveLength(first.map.width);
  });

  it('guarda un mapa por región', () => {
    for (const spec of REGIONS) regionMap(spec);
    expect(cachedRegionMaps()).toBe(REGIONS.length);
    expect(regionMap(REGIONS[1] ?? REGIONS[0]!).map.width).toBeGreaterThan(0);
  });

  it('con un atajo abierto (#237), sus casillas se pisan y el suelo se dibuja de otra forma; sin abrir, como siempre', () => {
    const spec = REGIONS[0];
    if (!spec) throw new Error('falta Pradera Uno');
    const closed = regionMap(spec);
    const shortcut = closed.map.shortcuts?.[0];
    if (!shortcut) throw new Error('falta un atajo');
    for (const c of shortcut.cells) expect(isWalkable(closed.map.tiles[c.y * closed.map.width + c.x])).toBe(false);
    const open = regionMap(spec, [shortcut.id, 'atajo-de-otra-region']);
    for (const c of shortcut.cells) expect(isWalkable(open.map.tiles[c.y * open.map.width + c.x])).toBe(true);
    expect(open.ground).not.toEqual(closed.ground);
    expect(regionMap(spec, [shortcut.id])).toBe(open);
    expect(regionMap(spec, ['atajo-de-otra-region'])).toBe(closed);
  });

  it('el paso de un secreto escondido (#238) se pisa, pero se dibuja disfrazado', () => {
    for (const spec of REGIONS) {
      const { map } = regionMap(spec);
      const shown = disguised(map);
      for (const h of map.hidden ?? []) {
        for (const p of h.passage) {
          expect(isWalkable(map.tiles[p.y * map.width + p.x])).toBe(true);
          expect(shown.tiles[p.y * map.width + p.x]).toBe(h.disguise);
        }
      }
    }
  });
});
