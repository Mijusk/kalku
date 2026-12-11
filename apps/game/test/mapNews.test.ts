import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAP_VERSION, needsMapNews, parseMapVersion } from '../src/mapNews';
import { defaultProgress, loadProgress, markMapNewsSeen, parseProgress } from '../src/progress';

/** localStorage de mentira que sí guarda (para ver que el aviso sale una sola vez). */
function memoryStorage(initial: unknown): void {
  let raw: string | null = initial === undefined ? null : JSON.stringify(initial);
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_k: string, v: string) => (raw = v) });
}

afterEach(() => vi.unstubAllGlobals());

describe('aviso «¡El mapa ha crecido!» (#252)', () => {
  it('un guardado sin versión del mapa es de antes del mapa grande', () => {
    expect(parseMapVersion(undefined)).toBe(1);
    expect(parseMapVersion(2)).toBe(2);
    expect(parseMapVersion(1.5)).toBe(1);
    expect(parseMapVersion(-3)).toBe(1);
  });

  it('avisa a quien ya jugaba con el mapa de antes, no a quien empieza ni a quien aún no ha llegado al mapa', () => {
    expect(needsMapNews(parseProgress({ version: 1, placementDone: true }))).toBe(true);
    expect(needsMapNews(defaultProgress())).toBe(false);
    expect(needsMapNews({ ...defaultProgress(), placementDone: true })).toBe(false);
    expect(needsMapNews(parseProgress({ version: 1, placementDone: false }))).toBe(false);
  });

  it('sale una sola vez y no se pierde nada', () => {
    const before = { version: 1, placementDone: true, coins: 75, xp: 300, sparks: ['pradera-uno:3'], posts: ['pradera-uno:prado'], story: { region: 'bosque-decenas', step: 4, count: 0, crystals: [] } };
    memoryStorage(before);
    const old = loadProgress();
    expect(needsMapNews(old)).toBe(true);
    markMapNewsSeen();
    const after = loadProgress();
    expect(after.mapVersion).toBe(MAP_VERSION);
    expect(needsMapNews(after)).toBe(false);
    // Lo demás, igual que antes.
    expect({ ...after, mapVersion: old.mapVersion }).toEqual(old);
    // Volver a marcarlo no cambia nada.
    markMapNewsSeen();
    expect(loadProgress()).toEqual(after);
  });
});
