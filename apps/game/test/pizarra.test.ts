import { describe, expect, it } from 'vitest';
import { hitPizarraBoss, newPizarraGame } from '@kalku/content';
import { PIZARRA_KEY, clampPlayers, liveClassFromUrl, loadPizarra, savePizarra, wantsPizarra } from '../src/pizarra';
import { clampDiplomas, cleanClassName, diplomaSheets, diplomaText } from '../src/diplomas';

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
    expect(save.setup).toMatchObject({ skill: 'add-within-10', teams: 6, minutes: 15, boss: null, sound: true, locale: 'ca', className: '', diplomas: 25 });
  });

  it('guarda la partida a medias y lo último elegido, y lo lee igual', () => {
    const store = new MemoryStore();
    const game = hitPizarraBoss(newPizarraGame({ boss: 'pradera-uno', skill: 'sub-within-10', teams: 5, minutes: 10 }, 99), 3);
    const setup = { skill: 'sub-within-10' as const, teams: 5, minutes: 10, boss: 'pradera-uno', sound: false, locale: 'es' as const, className: '2.º B', diplomas: 24, mode: 'offline' as const, classId: null, players: 24 };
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
    store.setItem(PIZARRA_KEY, JSON.stringify({ game: { hp: 3 }, setup: { skill: 'volar', teams: 500, minutes: 7, locale: 'fr', className: `  3.º   A ${'x'.repeat(60)}`, diplomas: 99 } }));
    const save = loadPizarra(store, 'es');
    expect(save.game).toBeNull();
    expect(save.setup).toMatchObject({ skill: 'add-within-10', teams: 30, minutes: 15, locale: 'es', diplomas: 30 });
    expect(save.setup.className.startsWith('3.º A x')).toBe(true);
    expect([...save.setup.className].length).toBe(30);
  });

  it('se pide con ?pizarra', () => {
    expect(wantsPizarra('?pizarra')).toBe(true);
    expect(wantsPizarra('?pizarra&lang=ca')).toBe(true);
    expect(wantsPizarra('?clase')).toBe(false);
  });
});

describe('pizarra con los aparatos de la clase (#127)', () => {
  const CLASS = 'b0000000-0000-0000-0000-000000000001';

  it('por defecto, sin aparatos; recuerda el modo, la clase y los niños', () => {
    expect(loadPizarra(new MemoryStore(), 'es').setup).toMatchObject({ mode: 'offline', classId: null });
    const store = new MemoryStore();
    const { setup } = loadPizarra(store, 'es');
    savePizarra(store, { game: null, setup: { ...setup, mode: 'live', classId: CLASS, players: 22 } });
    expect(loadPizarra(store, 'es').setup).toMatchObject({ mode: 'live', classId: CLASS, players: 22 });
  });

  it('lo que no vale se cambia: modo raro, clase vacía, niños fuera de rango', () => {
    const store = new MemoryStore();
    store.setItem(PIZARRA_KEY, JSON.stringify({ setup: { mode: 'magia', classId: '', players: 400 } }));
    expect(loadPizarra(store, 'es').setup).toMatchObject({ mode: 'offline', classId: null, players: 30 });
    expect(clampPlayers(0)).toBe(1);
    expect(clampPlayers(Number.NaN)).toBe(1);
  });

  it('?directo= solo con un id de clase', () => {
    expect(liveClassFromUrl(`?pizarra&directo=${CLASS}`)).toBe(CLASS);
    expect(liveClassFromUrl('?pizarra')).toBeNull();
    expect(liveClassFromUrl('?pizarra&directo=<script>')).toBeNull();
  });
});

describe('diplomas de la clase (#126)', () => {
  const info = { boss: 'pradera-uno', skill: 'add-within-20-carry' as const, className: ' 2.º  B ', locale: 'es' as const, date: new Date(2026, 11, 1) };

  it('dicen a quién salvó la clase, qué practicó, la clase y la fecha; el nombre del niño queda en blanco', () => {
    const text = diplomaText(info);
    expect(text.title).toBe('Diploma de rescate');
    expect(text.body).toContain('Gran Borrón');
    expect(text.result).toContain('Borroncito');
    expect(text.skill).toContain('Sumas hasta 20 llevando');
    expect(text.footer).toBe('Clase 2.º B · 1 de diciembre de 2026');
    expect(text.nameLabel).toBe('Nombre');
  });

  it('en catalán, y sin nombre de clase solo la fecha', () => {
    const text = diplomaText({ ...info, boss: 'bosque-decenas', className: '', locale: 'ca' });
    expect(text.title).toBe('Diploma de rescat');
    expect(text.body).toContain('Gran Embolic');
    expect(text.result).toContain('Cabdell');
    // Según la versión de ICU sale «de 2026» o «del 2026»: las dos formas son correctas.
    expect(text.footer).toMatch(/^1 de desembre del? 2026$/);
  });

  it('entre 1 y 30, dos por hoja', () => {
    expect(clampDiplomas(0)).toBe(1);
    expect(clampDiplomas(100)).toBe(30);
    expect(clampDiplomas(Number.NaN)).toBe(25);
    expect(diplomaSheets(25)).toBe(13);
    expect(diplomaSheets(2)).toBe(1);
    expect(cleanClassName('   ')).toBe('');
  });
});
