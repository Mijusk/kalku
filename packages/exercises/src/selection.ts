import { isMastered, type MasteryProfile, type Slot } from './mastery.js';
import type { Rng } from './rng.js';
import { SKILLS } from './skills.js';
import type { SkillId } from './types.js';

/**
 * Mezcla de un combate (documento de diseño): 60 % habilidad actual,
 * 25 % repaso de lo ya dominado y 15 % reto de la siguiente.
 */
export const SLOT_WEIGHTS: Record<Slot, number> = {
  current: 0.6,
  review: 0.25,
  challenge: 0.15,
};

export interface SkillPick {
  skill: SkillId;
  slot: Slot;
}

/**
 * Habilidad actual: la primera del currículo que aún no está dominada y
 * cuyos requisitos sí lo están. Si todo está dominado, la última.
 */
export function currentSkill(profile: MasteryProfile): SkillId {
  for (const skill of SKILLS) {
    if (isMastered(profile[skill.id])) continue;
    if (skill.prerequisites.every((p) => isMastered(profile[p]))) return skill.id;
  }
  const last = SKILLS[SKILLS.length - 1];
  if (!last) throw new Error('No hay habilidades definidas');
  return last.id;
}

/** La siguiente habilidad en el currículo después de la actual, si existe. */
export function challengeSkill(profile: MasteryProfile): SkillId | undefined {
  const index = SKILLS.findIndex((s) => s.id === currentSkill(profile));
  return SKILLS[index + 1]?.id;
}

export function masteredSkills(profile: MasteryProfile): SkillId[] {
  return SKILLS.filter((s) => isMastered(profile[s.id])).map((s) => s.id);
}

/**
 * Elige la habilidad del próximo ejercicio. Si no hay nada que repasar o
 * no hay siguiente habilidad, se usa la actual. Con `focus` («lo de esta
 * semana», ya a su nivel), esa ocupa el sitio de la actual: repaso y reto
 * siguen igual.
 */
export function pickSkill(profile: MasteryProfile, rng: Rng, focus?: SkillId): SkillPick {
  // «Lo de esta semana» (revisión del 13 dic): la habilidad del docente, ya a su nivel, lleva el 60 %.
  const current = focus ?? currentSkill(profile);
  const roll = rng.next();

  if (roll < SLOT_WEIGHTS.current) return { skill: current, slot: 'current' };

  if (roll < SLOT_WEIGHTS.current + SLOT_WEIGHTS.review) {
    const review = masteredSkills(profile).filter((s) => s !== current);
    return review.length > 0 ? { skill: rng.pick(review), slot: 'review' } : { skill: current, slot: 'current' };
  }

  const challenge = challengeSkill(profile);
  return challenge ? { skill: challenge, slot: 'challenge' } : { skill: current, slot: 'current' };
}

/**
 * Familia de una habilidad: lo que «se hace» con ella, sin mirar el tamaño de
 * los números. Sirve para subir una cuenta al nivel del niño sin cambiar de
 * operación (la Torre de las Restas sigue siendo de restas).
 */
export type SkillFamily = 'add' | 'sub' | 'number' | 'word' | 'mult' | 'div';

export function skillFamily(id: SkillId): SkillFamily {
  if (id.startsWith('word-problems')) return 'word';
  if (id.startsWith('add-')) return 'add';
  if (id.startsWith('sub-')) return 'sub';
  if (id.startsWith('mult-')) return 'mult';
  if (id.startsWith('div-')) return 'div';
  return 'number';
}

/**
 * Las habilidades de una prueba (castillo, jefe), al nivel del niño (revisión
 * con niños simulados del 13 dic 2026: un niño de 5.º hacía el jefe de sumas
 * hasta 20). La historia es la misma para todos; solo cambian los números.
 *
 * Por familia: si ya domina todas las habilidades de esa familia que pide la
 * prueba, se cambian por las más altas de la misma familia hasta su nivel
 * (la habilidad actual), tantas como había. Si aún no las domina, se quedan
 * como están: la prueba ya es de su nivel. Nunca baja nada ni cambia de
 * operación, y sin dominio de más devuelve lo mismo.
 */
export function liftSkills(skills: readonly SkillId[], profile: MasteryProfile): SkillId[] {
  const reach = SKILLS.findIndex((s) => s.id === currentSkill(profile));
  const families = [...new Set(skills.map(skillFamily))];
  const lifted = new Map<SkillFamily, SkillId[]>();
  for (const family of families) {
    const asked = skills.filter((s) => skillFamily(s) === family);
    if (!asked.every((s) => isMastered(profile[s]))) continue;
    const top = SKILLS.map((s, i) => ({ id: s.id, i }))
      .filter((s) => s.i <= reach && skillFamily(s.id) === family)
      .slice(-asked.length)
      .map((s) => s.id);
    // Solo si sube: con menos habilidades de esa familia a su alcance, se queda lo de la prueba.
    if (top.length === asked.length && top.some((id) => !asked.includes(id))) lifted.set(family, top);
  }
  if (lifted.size === 0) return [...skills];
  const used = new Map<SkillFamily, number>();
  return skills.map((s) => {
    const family = skillFamily(s);
    const list = lifted.get(family);
    if (!list) return s;
    const n = used.get(family) ?? 0;
    used.set(family, n + 1);
    return list[n] ?? s;
  });
}
