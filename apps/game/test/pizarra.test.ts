import { describe, expect, it } from 'vitest';
import { hitPizarraBoss, newPizarraGame } from '@kalku/content';
import { PIZARRA_KEY, loadPizarra, savePizarra, wantsPizarra } from '../src/pizarra';

class MemoryStore {
  data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe('modo pizarra (#125): lo que se guarda en el aparato', () => {
  it('sin nada guardado, lo de siempre y ninguna partida', () => {
    const save = loadPizarra(new MemoryStore(), 'ca');
    expect(save.game).toBeNull();
    expect(save.setup).toMatchObject({ skill: 'add-within-10', teams: 6, minutes: 15, boss: null, sound: true, locale: 'ca' });
  });

  it('guarda la partida a medias y lo último elegido, y lo lee igual', () => {
    const store = new MemoryStore();
    const game = hitPizarraBoss(newPizarraGame({ boss: 'pradera-uno', skill: 'sub-within-10', teams: 5, minutes: 10 }, 99), 3);
    const setup = { skill: 'sub-within-10' as const, teams: 5, minutes: 10, boss: 'pradera-uno', sound: false, locale: 'es' as const };
    savePizarra(store, { game, setup });
    expect(loadPizarra(store, 'ca')).toEqual({ game, setup });
  });

  it('un jefe salvado no se guarda: la próxima vez se empieza otra partida', () => {
    const store = new MemoryStore();
    let game = newPizarraGame({ boss: 'pradera-uno', skill: 'add-within-10', teams: 1, minutes: 10 }, 1);
    while (game.hp > 0) game = hitPizarraBoss(game, 1);
    savePizarra(store, { game, setup: loadPizarra(store, 'es').setup });
    expect(loadPizarra(store, 'es').game).toBeNull();
  });

  it('lo que no vale se ignora sin romper nada', () => {
    const store = new MemoryStore();
    store.setItem(PIZARRA_KEY, '{no es json');
    expect(loadPizarra(store, 'es').game).toBeNull();
    store.setItem(PIZARRA_KEY, JSON.stringify({ game: { hp: 3 }, setup: { skill: 'volar', teams: 500, minutes: 7, locale: 'fr' } }));
    const save = loadPizarra(store, 'es');
    expect(save.game).toBeNull();
    expect(save.setup).toMatchObject({ skill: 'add-within-10', teams: 30, minutes: 15, locale: 'es' });
  });

  it('se pide con ?pizarra', () => {
    expect(wantsPizarra('?pizarra')).toBe(true);
    expect(wantsPizarra('?pizarra&lang=ca')).toBe(true);
    expect(wantsPizarra('?clase')).toBe(false);
  });
});
