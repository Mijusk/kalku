import { describe, expect, it } from 'vitest';
import { generateRegion, isReachable, isWalkable, REGIONS } from '@kalku/world';
import {
  MEDALS,
  NEW_MEDALS,
  REGION_STORIES,
  claimMedal,
  getMedal,
  halvesInBag,
  medalFits,
  medalWhole,
  medalsIn,
  parseMedals,
  pickHalf,
  regionDone,
  secretsIn,
  sparkSpots,
  tryMedal,
  validateMedals,
  type Anchor,
} from '../src/index.js';

describe('medallas partidas (#146): los datos', () => {
  it('son coherentes y cada mitad solo encaja con la de su vecino', () => {
    expect(validateMedals(REGION_STORIES)).toEqual([]);
    for (const m of MEDALS) for (const other of MEDALS) expect(medalFits(m, other.mine), `${m.id} con ${other.id}`).toBe(m.id === other.id);
  });

  it('tres por región, de vecinos distintos, con las cuentas de cada región', () => {
    for (const story of REGION_STORIES) expect(medalsIn(story.id)).toHaveLength(3);
    for (const m of medalsIn('pradera-uno')) expect(medalWhole(m)).toBe(10);
    for (const m of medalsIn('bosque-decenas')) expect(medalWhole(m)).toBe(100);
    for (const m of medalsIn('montes-tablas')) expect(m.op).toBe('×');
    const mine = MEDALS.map((m) => m.mine);
    expect(new Set(mine).size).toBe(mine.length);
  });

  it('detecta una mitad que encaja con otra medalla', () => {
    const [a] = MEDALS;
    if (!a) throw new Error('sin medallas');
    const errors = validateMedals(REGION_STORIES, [a, { ...a, id: 'copia', npc: 'tecla', theirs: a.theirs, mine: a.mine }]);
    expect(errors.some((e) => e.includes('también encaja'))).toBe(true);
  });

  it('las mitades y los premios están en casillas que se pisan y se alcanzan, sin pisar otras cosas', () => {
    for (const story of REGION_STORIES) {
      const spec = REGIONS.find((r) => r.id === story.id);
      if (!spec) throw new Error(story.id);
      const map = generateRegion(spec, spec.seed);
      const resolve = (a: Anchor) => {
        const base = a.entrance ? map.entrance : a.place ? map.places.find((p) => p.id === a.place) : a.zone ? map.places.find((p) => p.zone === a.zone) : map.places.find((p) => p.zone === a.gate)?.gate;
        return base ? { x: base.x + a.dx, y: base.y + a.dy } : undefined;
      };
      const taken = new Set<string>();
      const mark = (p: { x: number; y: number } | undefined) => p && taken.add(`${p.x},${p.y}`);
      for (const a of Object.values(story.npcs)) mark(a ? resolve(a) : undefined);
      for (const a of story.stoneSpots ?? []) mark(resolve(a));
      for (const s of secretsIn(story.id)) mark(resolve(s.anchor));
      for (const s of sparkSpots(map, story.id)) mark(s.tile);
      for (const m of medalsIn(story.id)) {
        for (const [what, a] of [['mitad', m.half], ['premio', m.reward.at]] as const) {
          const p = resolve(a);
          expect(p, `${m.id}: ${what}`).toBeDefined();
          if (!p) continue;
          expect(isWalkable(map.tiles[p.y * map.width + p.x]), `${m.id}: ${what} en (${p.x}, ${p.y})`).toBe(true);
          expect(isReachable(map, map.entrance, p), `${m.id}: ${what}`).toBe(true);
          expect(taken.has(`${p.x},${p.y}`), `${m.id}: ${what} pisa otra cosa`).toBe(false);
          taken.add(`${p.x},${p.y}`);
        }
      }
    }
  });
});

describe('medallas partidas: jugar', () => {
  it('recoger, probar una que no encaja (no pasa nada) y la buena', () => {
    let state = pickHalf(NEW_MEDALS, 'medalla-cueva');
    state = pickHalf(state, 'medalla-puente');
    expect(halvesInBag(state).map((m) => m.mine)).toEqual([3, 6]);
    const wrong = tryMedal(state, 'medalla-puente', 'medalla-cueva');
    expect(wrong.fits).toBe(false);
    expect(wrong.state).toEqual(state);
    const right = tryMedal(state, 'medalla-puente', 'medalla-puente');
    expect(right.fits).toBe(true);
    expect(halvesInBag(right.state).map((m) => m.mine)).toEqual([6]);
    // Una medalla hecha no se puede volver a hacer.
    expect(tryMedal(right.state, 'medalla-puente', 'medalla-puente').fits).toBe(false);
    const claimed = claimMedal(right.state, 'medalla-puente');
    expect(claimed.claimed).toEqual(['medalla-puente']);
    expect(claimMedal(claimed, 'medalla-puente')).toEqual(claimed);
    expect(claimMedal(state, 'medalla-cueva')).toEqual(state);
  });

  it('sin la mitad no se puede encajar', () => {
    expect(tryMedal(NEW_MEDALS, 'medalla-puente', 'medalla-puente').fits).toBe(false);
    expect(pickHalf(NEW_MEDALS, 'no-existe')).toEqual(NEW_MEDALS);
  });

  it('el guardado tocado no da medallas que no existen ni premios sin medalla', () => {
    const state = claimMedal(tryMedal(pickHalf(NEW_MEDALS, 'medalla-eco'), 'medalla-eco', 'medalla-eco').state, 'medalla-eco');
    expect(parseMedals(JSON.parse(JSON.stringify(state)))).toEqual(state);
    expect(parseMedals({ halves: ['medalla-eco', 'falsa', 3], done: ['medalla-eco', 'medalla-nieve'], claimed: ['medalla-nieve', 'medalla-eco'] })).toEqual({
      halves: ['medalla-eco'],
      done: ['medalla-eco'],
      claimed: ['medalla-eco'],
    });
    expect(parseMedals('x')).toEqual(NEW_MEDALS);
    expect(getMedal('medalla-eco')?.npc).toBe('eco');
  });
});

describe('medallas partidas: cuándo salen', () => {
  it('solo en regiones con la historia terminada (también las de atrás), nunca en las de delante', () => {
    const [pradera, bosque, montes] = REGION_STORIES;
    if (!pradera || !bosque || !montes) throw new Error('faltan regiones');
    const enPradera = { region: pradera.id, step: 2, count: 0, crystals: [] };
    expect(regionDone(enPradera, pradera.id)).toBe(false);
    const praderaHecha = { ...enPradera, step: pradera.steps.length };
    expect(regionDone(praderaHecha, pradera.id)).toBe(true);
    expect(regionDone(praderaHecha, bosque.id)).toBe(false);
    const bosqueHecho = { region: bosque.id, step: bosque.steps.length, count: 0, crystals: [] };
    expect(regionDone(bosqueHecho, pradera.id)).toBe(true);
    expect(regionDone(bosqueHecho, bosque.id)).toBe(true);
    expect(regionDone(bosqueHecho, montes.id)).toBe(false);
    expect(regionDone(bosqueHecho, 'no-existe')).toBe(false);
  });
});
