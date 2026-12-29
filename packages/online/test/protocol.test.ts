import { createRng } from '@kalku/exercises';
import { describe, expect, it } from 'vitest';
import { advance, BADGE_STEPS, badgeFor, BANNER_COUNT, bannerAt, createTrack, decodeSteps, encodeSteps, footprints, freeBanner, LIMITS, parseClientMessage, parseLook, parseTeacherCommand, pushMove } from '../src/index';

describe('las órdenes de la maestra', () => {
  it('solo pasa lo que se conoce, sin nada de más', () => {
    expect(parseTeacherCommand({ t: 'open', on: true, extra: 1 })).toEqual({ t: 'open', on: true });
    expect(parseTeacherCommand({ t: 'apart', a: 'Luna', b: 'Rayo', on: false })).toEqual({ t: 'apart', a: 'Luna', b: 'Rayo', on: false });
    expect(parseTeacherCommand({ t: 'seen', n: 3 })).toEqual({ t: 'seen', n: 3 });
    for (const bad of [undefined, 'open', {}, { t: 'open' }, { t: 'open', on: 1 }, { t: 'apart', a: 1, b: 'x', on: true }, { t: 'seen', n: -1 }, { t: 'echar', on: true }]) expect(parseTeacherCommand(bad)).toBeUndefined();
  });
});

describe('los mensajes', () => {
  it('un camino va y vuelve igual', () => {
    const from = { x: 5, y: 5 };
    const path = [{ x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 5, y: 5 }];
    expect(encodeSteps(from, path)).toBe('rdlu');
    expect(decodeSteps(from, 'rdlu')).toEqual(path);
  });

  it('no deja pasar texto libre ni nada que no conozca', () => {
    const bad: unknown[] = [
      null, 3, 'hola', [], {}, { t: 'say', p: 'eres tonto' }, { t: 'say', p: 'jugamos' }, { t: 'go', x: 1, y: 1, s: '', ms: 150 },
      { t: 'go', x: 1, y: 1, s: 'rx', ms: 150 }, { t: 'go', x: -1, y: 1, s: 'r', ms: 150 }, { t: 'go', x: 0, y: 0, s: 'l', ms: 150 },
      { t: 'go', x: 1, y: 1, s: 'r'.repeat(LIMITS.steps + 1), ms: 150 }, { t: 'go', x: 1, y: 1, s: 'r', ms: Number.NaN },
      { t: 'enter', region: '<b>hola</b>', x: 1, y: 1 }, { t: 'rest', id: '2' }, { t: 'face', f: 'enfadado' }, { t: 'busy' },
    ];
    for (const m of bad) expect(parseClientMessage(m), JSON.stringify(m)).toBeUndefined();
  });

  it('lo que sobra en un mensaje bueno no pasa', () => {
    expect(parseClientMessage({ t: 'say', p: 'hola', texto: 'mi teléfono es…', to: 4 })).toEqual({ t: 'say', p: 'hola' });
    expect(parseClientMessage({ t: 'go', x: 1, y: 1, s: 'r', ms: 1, nota: 'x' })).toEqual({ t: 'go', x: 1, y: 1, s: 'r', ms: LIMITS.stepMs.min });
  });

  it('del aspecto solo quedan ids: ni nivel, ni aciertos, ni frases', () => {
    const look = parseLook({ outfit: { hat: 'gorra', nota: 'hola a todos' }, badge: 99, mastery: 80, level: 12, companion: { id: 'sumus-brote', stage: 7 } });
    expect(look).toEqual({ outfit: { hat: 'gorra' }, badge: 5, companion: { id: 'sumus-brote', stage: 1 } });
  });
});

describe('banderines e insignias', () => {
  it('hay 42 banderines distintos', () => {
    expect(new Set(Array.from({ length: BANNER_COUNT }, (_, i) => JSON.stringify(bannerAt(i)))).size).toBe(42);
  });

  it('da el siguiente libre y se acaba en 42', () => {
    expect(freeBanner(new Set([0, 1]), 0)).toBe(2);
    expect(freeBanner(new Set([41]), 41)).toBe(0);
    expect(freeBanner(new Set(Array.from({ length: 42 }, (_, i) => i)))).toBeUndefined();
  });

  it('jugar todos los días no da más insignia que jugar tres', () => {
    expect(footprints(2, [7, 7])).toBe(footprints(2, [3, 3]));
    expect(badgeFor(0)).toBe(0);
    expect(badgeFor(BADGE_STEPS[5])).toBe(5);
    expect(badgeFor(BADGE_STEPS[5] - 1)).toBe(4);
  });
});

describe('por dónde va un compañero', () => {
  it('anda casilla a casilla y acaba donde toca', () => {
    const t = createTrack({ x: 2, y: 2 });
    pushMove(t, { x: 2, y: 2 }, 'rrd', 100);
    expect(advance(t, 50)).toMatchObject({ x: 2.5, y: 2, moving: true, side: 1 });
    expect(advance(t, 1000)).toMatchObject({ x: 4, y: 3, moving: false });
  });

  it('un hueco pequeño lo anda; uno grande, aparece', () => {
    const t = createTrack({ x: 2, y: 2 });
    expect(pushMove(t, { x: 3, y: 3 }, 'r', 100)).toBe(false);
    expect(advance(t, 10_000)).toMatchObject({ x: 4, y: 3 });
    expect(pushMove(t, { x: 40, y: 3 }, 'r', 100)).toBe(true);
    expect(advance(t, 0)).toMatchObject({ x: 40, y: 3 });
  });

  it('con tirones de red se pone al día y nunca se salta casillas', () => {
    const rng = createRng(7);
    const t = createTrack({ x: 50, y: 50 });
    let end = { x: 50, y: 50 };
    let last = { x: 50, y: 50 };
    for (let i = 0; i < 400; i++) {
      if (rng.chance(0.15)) {
        const s = Array.from({ length: rng.int(1, 8) }, () => rng.pick(['u', 'd', 'l', 'r'])).join('');
        pushMove(t, end, s, 150);
        end = decodeSteps(end, s).at(-1) ?? end;
      }
      const v = advance(t, 100);
      expect(Math.abs(v.x - last.x) + Math.abs(v.y - last.y)).toBeLessThan(2.01);
      last = { x: v.x, y: v.y };
    }
    expect(advance(t, 60_000)).toMatchObject({ x: end.x, y: end.y, moving: false });
  });
});
