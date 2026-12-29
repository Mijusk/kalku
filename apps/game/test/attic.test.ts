import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ATTIC_GAMES, atticToday, atticTwists, dayAfter, NEW_ATTIC, noteScore, startAttempt, triesLeft, type AtticPick } from '@kalku/content';
import { ATTIC_KEY, atticNow, atticOpen, loadAttic, saveAttic } from '../src/atticStore';
import { STRINGS } from '../src/i18n';
import { LOCAL_KEYS } from '../src/sync';
import { GAME_NAME, pickName, ruleKey } from '../src/ui/attic/play';
import { atticGameSize } from '../src/scenes/atticStage';

vi.mock('phaser', () => ({ default: {} }));

const DAY = '2026-12-28';

describe('Desván de Tecla: lo que se guarda en el aparato', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('un intento gastado sigue gastado al volver a entrar, y mañana hay tres otra vez', () => {
    const pick = atticToday(DAY);
    saveAttic(startAttempt(atticNow(DAY), DAY, pick.game, true));
    expect(triesLeft(atticNow(DAY), DAY)).toBe(2);
    expect(triesLeft(atticNow(dayAfter(DAY)), dayAfter(DAY))).toBe(3);
  });

  it('la marca guardada no baja nunca', () => {
    const pick = atticToday(DAY);
    saveAttic(noteScore(atticNow(DAY), pick, 3, 14));
    saveAttic(noteScore(atticNow(DAY), pick, 3, 9));
    expect(Object.values(loadAttic().marks)).toEqual([14]);
  });

  it('con algo roto guardado, empieza de cero sin romperse', () => {
    localStorage.setItem(ATTIC_KEY, '{no es json');
    expect(loadAttic()).toEqual(NEW_ATTIC);
  });

  it('se borra con lo demás del niño al salir de un aparato de clase', () => {
    expect(LOCAL_KEYS).toContain(ATTIC_KEY);
  });

  it('se abre tras el primer rescate', () => {
    expect(atticOpen({ collection: [] })).toBe(false);
  });
});

describe('Desván de Tecla: textos', () => {
  const picks = ATTIC_GAMES.flatMap((game) => atticTwists(game).map((twist) => ({ game, twist }) as AtticPick));

  it('cada versión tiene nombre corto y regla propios, en castellano y catalán', () => {
    expect(new Set(picks.map((p) => ruleKey(p))).size).toBe(12);
    for (const locale of ['es', 'ca'] as const) expect(new Set(picks.map((p) => pickName(p, locale))).size).toBe(12);
    expect(STRINGS[GAME_NAME.eye].ca).toBe('A Ull');
  });

  it('ningún texto promete entrenar el cerebro ni compara con nadie', () => {
    for (const [key, text] of Object.entries(STRINGS)) {
      if (!key.startsWith('attic')) continue;
      expect(`${text.es} ${text.ca}`, key).not.toMatch(/cerebro|cervell|ranking|récord|rècord|mejor que|millor que/i);
    }
  });
});

describe('Desván de Tecla: tamaño del dibujo', () => {
  it('en vertical llena su hueco sin bandas, por bajito que sea', () => {
    for (const [w, h] of [[390, 80], [390, 150], [360, 260], [412, 500]] as const) {
      const size = atticGameSize(w, h, true);
      expect(Math.abs(size.width / size.height - w / h)).toBeLessThan(0.05);
    }
  });

  it('con el hueco cerrado del todo no sale un tamaño imposible', () => {
    const size = atticGameSize(390, 0, true);
    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);
  });
});
