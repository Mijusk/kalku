import { describe, expect, it } from 'vitest';
import { createProfile, liftSkills, SKILLS, skillFamily, type MasteryProfile, type SkillId } from '../src/index.js';

/** Perfil que domina todo hasta `upTo` (sin incluirla). */
function reachedUpTo(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  const end = SKILLS.findIndex((s) => s.id === upTo);
  SKILLS.slice(0, end).forEach((s) => (profile[s.id] = { mastery: 80, attempts: 10, correct: 10 }));
  return profile;
}

const sumas: SkillId[] = ['add-within-10', 'add-within-20-no-carry', 'add-within-20-carry'];
const pradera: SkillId[] = ['add-within-10', 'sub-within-10', 'add-within-20-no-carry', 'sub-within-20-no-borrow', 'add-within-20-carry', 'sub-within-20-borrow', 'word-problems-within-10'];

describe('las pruebas con los números de cada niño (revisión del 13 dic)', () => {
  it('quien empieza no cambia nada: la prueba ya es de su nivel', () => {
    expect(liftSkills(sumas, createProfile())).toEqual(sumas);
    expect(liftSkills(pradera, reachedUpTo('add-within-20-no-carry'))).toEqual(pradera);
  });

  it('un niño de 5.º en el castillo de las sumas hace sumas, pero hasta 100', () => {
    const lifted = liftSkills(sumas, reachedUpTo('mult-8-9'));
    expect(lifted).toHaveLength(sumas.length);
    expect(lifted.every((s) => skillFamily(s) === 'add')).toBe(true);
    expect(lifted).toContain('add-within-100-carry');
    expect(lifted).not.toContain('add-within-10');
  });

  it('nunca cambia de operación ni pasa de su habilidad actual', () => {
    for (const upTo of ['tens-units', 'add-within-100-carry', 'mult-3-4', 'div-tables', 'word-problems-div'] as SkillId[]) {
      const profile = reachedUpTo(upTo);
      const reach = SKILLS.findIndex((s) => s.id === upTo);
      const lifted = liftSkills(pradera, profile);
      lifted.forEach((s, i) => {
        expect(skillFamily(s)).toBe(skillFamily(pradera[i] as SkillId));
        expect(SKILLS.findIndex((x) => x.id === s)).toBeLessThanOrEqual(reach);
      });
    }
  });

  it('nunca baja: cada familia queda igual o más arriba', () => {
    const index = (s: SkillId) => SKILLS.findIndex((x) => x.id === s);
    const lifted = liftSkills(pradera, reachedUpTo('div-share'));
    const max = (list: SkillId[], f: string) => Math.max(...list.filter((s) => skillFamily(s) === f).map(index));
    for (const f of ['add', 'sub', 'word']) expect(max(lifted, f)).toBeGreaterThanOrEqual(max(pradera, f));
  });

  it('no muta la lista de entrada', () => {
    const copy = [...sumas];
    liftSkills(sumas, reachedUpTo('mult-8-9'));
    expect(sumas).toEqual(copy);
  });
});
