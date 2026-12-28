import { CORRO, NEW_CORRO } from '@kalku/content';
import { describe, expect, it } from 'vitest';
import { CORRO_KEY, loadCorro, saveCorro, trainMine } from '../src/corroStore';
import { LOCAL_KEYS } from '../src/sync';

function memory(): Pick<Storage, 'getItem' | 'setItem'> {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('lo del Corro guardado en el aparato', () => {
  it('la quinta cuenta da la Lupa y después no se acumula', () => {
    const store = memory();
    const got = Array.from({ length: CORRO.lensAt }, () => trainMine(store));
    expect(got).toEqual([false, false, false, false, true]);
    expect(trainMine(store)).toBe(false);
    expect(loadCorro(store, []).mine).toEqual({ ...NEW_CORRO, training: 0, lens: true });
  });

  it('lo de un compañero borrado se va con él', () => {
    const store = memory();
    saveCorro({ mine: NEW_CORRO, partners: { a: { training: 3, lens: false }, b: { training: 0, lens: true } } }, store);
    expect(loadCorro(store, ['b']).partners).toEqual({ b: { training: 0, lens: true } });
  });

  it('lo estropeado se lee como nuevo', () => {
    const store = memory();
    store.setItem(CORRO_KEY, '{no');
    expect(loadCorro(store, ['a'])).toEqual({ mine: NEW_CORRO, partners: {} });
    store.setItem(CORRO_KEY, JSON.stringify({ mine: 7, partners: [1] }));
    expect(loadCorro(store, ['__proto__'])).toEqual({ mine: NEW_CORRO, partners: {} });
  });

  it('es del niño: se borra con su cuenta y al salir de un aparato de clase', () => {
    expect(LOCAL_KEYS).toContain(CORRO_KEY);
  });
});
