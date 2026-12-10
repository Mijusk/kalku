import { generateRegion, REGIONS } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import { REGION_STORIES } from '../src/index.js';
import { playRegion, SECONDS_PER_CALCULATION, SECONDS_PER_TILE } from './storyWalk.js';

/**
 * #205: que la dificultad esté en pensar, no en andar ni en perderse. El
 * jugador simulado de `storyWalk.ts` sigue la flecha de cada paso y cuenta lo
 * que anda y las cuentas que resuelve.
 */

describe('andar frente a calcular (#205)', () => {
  for (const region of REGION_STORIES) {
    it(`${region.id}: la flecha siempre lleva a un sitio al que se llega y la historia acaba con cuentas`, () => {
      const missions = playRegion(region);
      expect(missions.length).toBeGreaterThan(0);
      expect(missions.at(-1)?.step).toBe(region.steps.at(-1)?.id);
    });

    it(`${region.id}: en ninguna misión se tarda más andando que calculando`, () => {
      for (const m of playRegion(region)) {
        const walking = m.tiles * SECONDS_PER_TILE;
        const thinking = m.calculations * SECONDS_PER_CALCULATION;
        expect.soft(walking, `${region.id} ${m.step}: ${m.tiles} casillas (${walking.toFixed(0)} s) para ${m.calculations} cuentas (${thinking} s)`).toBeLessThanOrEqual(thinking);
      }
    });
  }

  it('Brote: ningún tramo hasta las cuentas pasa de 15 segundos andando (con la flecha delante)', () => {
    for (const region of REGION_STORIES) {
      for (const m of playRegion(region)) expect.soft(m.tiles * SECONDS_PER_TILE, `${region.id} ${m.step}`).toBeLessThanOrEqual(15);
    }
  });
});

/**
 * Hito 13 (#236, acta del debate del mapa, apartado 6, y debate-parte-2): la
 * historia usa el mapa grande sin alargar lo que se anda. Pasa por todos los
 * barrios, cruza el río y, donde hay colina, sube por una escalera; y toda la
 * historia de una región se anda en 3 minutos como mucho.
 */
describe('la historia recorre el mapa (#236)', () => {
  for (const region of REGION_STORIES) {
    const spec = REGIONS.find((r) => r.id === region.id);
    if (!spec) continue;
    const map = generateRegion(spec, spec.seed);
    const trail = new Set<number>();
    const missions = playRegion(region, trail);
    const at = (p: { x: number; y: number }): number => p.y * map.width + p.x;

    it(`${region.id}: toda la historia se anda en 3 minutos como mucho`, () => {
      const total = missions.reduce((sum, m) => sum + m.tiles, 0) * SECONDS_PER_TILE;
      expect(total).toBeLessThanOrEqual(180);
    });

    it(`${region.id}: pasa por todos los barrios`, () => {
      const seen = new Set([...trail].map((i) => map.districtOf?.[i]));
      (map.districts ?? []).forEach((d, k) => expect(seen.has(k), d.id).toBe(true));
    });

    it(`${region.id}: cruza el río por un puente o por el vado`, () => {
      const crossings = [...(map.river?.bridges.flat() ?? []), ...(map.river?.ford ?? [])].map(at);
      expect(crossings.some((i) => trail.has(i))).toBe(true);
    });

    if ((spec.hills ?? []).length > 0) {
      it(`${region.id}: sube a la colina por una escalera`, () => {
        expect((map.stairs ?? []).some((s) => trail.has(at(s.at)))).toBe(true);
      });
    }
  }
});
