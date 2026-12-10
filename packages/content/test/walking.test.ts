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
