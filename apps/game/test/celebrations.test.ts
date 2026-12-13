import { afterEach, describe, expect, it, vi } from 'vitest';
import { celebrate, clearCelebrations, pendingCelebrations, resetCelebrations } from '../src/ui/celebrations';

describe('una cosa a la vez: celebraciones en fila (revisión del 13 dic)', () => {
  afterEach(() => {
    resetCelebrations();
    vi.useRealTimers();
  });

  it('la segunda espera a que acabe la primera, nunca dos a la vez', () => {
    vi.useFakeTimers();
    const shown: string[] = [];
    celebrate(() => (shown.push('gema'), 2400), 'big');
    celebrate(() => (shown.push('nivel'), 2600), 'big');
    expect(shown).toEqual(['gema']);
    vi.advanceTimersByTime(2000);
    expect(shown).toEqual(['gema']);
    vi.advanceTimersByTime(700);
    expect(shown).toEqual(['gema', 'nivel']);
  });

  it('lo pequeño (la racha) no hace cola si hay algo en pantalla', () => {
    vi.useFakeTimers();
    const shown: string[] = [];
    celebrate(() => (shown.push('gema'), 2400), 'big');
    celebrate(() => (shown.push('racha'), 1100), 'small');
    vi.advanceTimersByTime(5000);
    expect(shown).toEqual(['gema']);
  });

  it('no repite el mismo aviso en cola y al cambiar de escena solo queda lo importante', () => {
    vi.useFakeTimers();
    celebrate(() => 2000, 'normal', 'a');
    celebrate(() => 1000, 'normal', 'b');
    celebrate(() => 1000, 'normal', 'b');
    celebrate(() => 1000, 'big', 'gema');
    expect(pendingCelebrations()).toBe(2);
    clearCelebrations();
    expect(pendingCelebrations()).toBe(1);
  });
});
