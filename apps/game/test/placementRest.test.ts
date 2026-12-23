import { describe, expect, it } from 'vitest';
import { nextPlacementSkill, recordPlacement, startPlacement } from '@kalku/exercises';
import { parsePlacementRest, TECLA_COUNTS } from '../src/placementRestData';
import { defaultProgress } from '../src/progress';
import { placementCardSkill } from '../src/placementRest';

describe('la escalera de nivel que sigue tras Tecla', () => {
  const answer = { skill: 'add-within-10' as const, seed: '7', given: 5, exercise: { a: 2, b: 3, c: 5, hidden: 'c' as const }, helped: false, hintsUsed: 0 as const };

  it('con Tecla son 3 cuentas y la escalera sigue después (6 en Brote, 8 en Aventura)', () => {
    let state = startPlacement(4, 8);
    for (let i = 0; i < TECLA_COUNTS; i++) state = recordPlacement(state, true);
    expect(TECLA_COUNTS).toBe(3);
    expect(nextPlacementSkill(state)).toBeDefined();
  });

  it('se guarda y se lee igual', () => {
    const state = recordPlacement(startPlacement(2, 6), true);
    const rest = { state, answers: [answer], start: 2 };
    expect(parsePlacementRest(JSON.parse(JSON.stringify(rest)))).toEqual(rest);
  });

  it('guarda cuántas eran directas; lo empezado antes, sin eso, se lee igual', () => {
    const now = { state: recordPlacement(startPlacement(5, 8, TECLA_COUNTS), true), answers: [answer], start: 5 };
    expect(parsePlacementRest(JSON.parse(JSON.stringify(now)))).toEqual(now);
    const before = { state: recordPlacement(startPlacement(14, 8), true), answers: [answer], start: 14 };
    expect(parsePlacementRest(JSON.parse(JSON.stringify(before)))).toEqual(before);
    expect(parsePlacementRest({ ...now, state: { ...now.state, direct: 'x' } })?.state.direct).toBeUndefined();
  });

  it('lo roto no se lee: se juega con el dominio normal', () => {
    expect(parsePlacementRest(null)).toBeNull();
    expect(parsePlacementRest({ state: { asked: 1 }, answers: [], start: 0 })).toBeNull();
    expect(parsePlacementRest({ state: startPlacement(0, 6), answers: [{ ...answer, skill: 'nada' }], start: 0 })).toBeNull();
  });

  it('la primera carta sigue la escalera solo si queda escalera', () => {
    const progress = defaultProgress();
    expect(placementCardSkill(progress)).toBeUndefined();
    progress.placementRest = { state: startPlacement(3, 8), answers: [], start: 3 };
    expect(placementCardSkill(progress)).toBe(nextPlacementSkill(progress.placementRest.state));
  });
});
