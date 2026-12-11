import { describe, expect, it } from 'vitest';
import { gradeStartProfile, PAIR } from '@kalku/content';
import { addPairProfile, loadPairProfiles, PAIR_KEY, parsePairProfiles, removePairProfile, savePairProfile } from '../src/pairProfiles';
import { LOCAL_KEYS } from '../src/sync';

function memory(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, v),
  };
}

describe('compañeros de pareja en el aparato (#182)', () => {
  it('guarda como mucho 3 y solo apodo de la lista, curso, XP y dominio', () => {
    const store = memory();
    for (let i = 0; i < PAIR.maxProfiles; i += 1) expect(addPairProfile({ nick: i, grade: i + 1, profile: gradeStartProfile(i + 1) }, store)).not.toBeNull();
    expect(addPairProfile({ nick: 4, grade: 2, profile: gradeStartProfile(2) }, store)).toBeNull();
    const list = loadPairProfiles(store);
    expect(list).toHaveLength(PAIR.maxProfiles);
    const raw = JSON.parse(store.getItem(PAIR_KEY) ?? '{}') as { profiles: Record<string, unknown>[] };
    for (const p of raw.profiles) expect(Object.keys(p).sort()).toEqual(['grade', 'id', 'nick', 'profile', 'xp']);
  });

  it('guarda lo aprendido y se puede borrar', () => {
    const store = memory();
    const made = addPairProfile({ nick: 2, grade: 1, profile: gradeStartProfile(1) }, store);
    expect(made).not.toBeNull();
    if (!made) return;
    savePairProfile({ ...made, xp: 40 }, store);
    expect(loadPairProfiles(store)[0]?.xp).toBe(40);
    removePairProfile(made.id, store);
    expect(loadPairProfiles(store)).toEqual([]);
    expect(store.getItem(PAIR_KEY)).toBeNull();
  });

  it('no se fía de lo guardado', () => {
    expect(parsePairProfiles(null)).toEqual([]);
    expect(parsePairProfiles({ profiles: [{ id: 'a', nick: 99, grade: 1 }, { id: 'b', nick: 1, grade: 9 }, { id: '', nick: 1, grade: 1 }] })).toEqual([]);
    const ok = parsePairProfiles({ profiles: [{ id: 'a', nick: 1, grade: 2, xp: -5, profile: { 'add-within-10': { mastery: 500, attempts: 3, correct: 9 } } }] });
    expect(ok[0]?.xp).toBe(0);
    expect(ok[0]?.profile['add-within-10']).toEqual({ mastery: 100, attempts: 3, correct: 3 });
    const many = parsePairProfiles({ profiles: Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, nick: 0, grade: 1 })) });
    expect(many).toHaveLength(PAIR.maxProfiles);
  });

  it('no es una clave de la partida que se sincroniza', () => {
    expect((LOCAL_KEYS as readonly string[]).includes(PAIR_KEY)).toBe(false);
  });
});
