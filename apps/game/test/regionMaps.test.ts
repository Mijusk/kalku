import { REGIONS } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import { cachedRegionMaps, regionMap } from '../src/regionMaps';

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
});
