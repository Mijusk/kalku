import { masteredSkills, SKILLS, type MasteryProfile } from '@kalku/exercises';
import { DUEL } from './duel.js';

/**
 * 💎 Saber (#223, debate del 10 dic, tema 2): el único poder nuevo de «Mis
 * poderes». Cuenta las habilidades dominadas (también las que la prueba de
 * nivel dio por sabidas) y guarda la mejor marca, así que **nunca baja**
 * aunque el dominio de una habilidad baje un poco.
 *
 * Solo sube el golpe de la carta de reto: 14 de partida, 16 con 4 habilidades
 * dominadas, 18 con 10 y 20 con 16. No toca la mezcla de práctica (el reparto
 * de cartas no cambia) ni el Guardián (su prueba solo reparte cartas de lo que
 * se aprende). Nunca se compra (regla 1) y no mira la rapidez (regla 3).
 */
export const KNOWLEDGE = {
  /** Golpe del reto sin ninguna marca: el de siempre. */
  base: DUEL.damage.challenge,
  /** Marcas: con tantas habilidades dominadas, el reto pega esto. En orden. */
  steps: [
    { mastered: 4, challenge: 16 },
    { mastered: 10, challenge: 18 },
    { mastered: 16, challenge: 20 },
  ],
} as const;

export type KnowledgeStep = (typeof KNOWLEDGE.steps)[number];

/** Casillas de la barra de Saber: una por habilidad del currículo. */
export function knowledgeMax(): number {
  return SKILLS.length;
}

/** Lee la mejor marca guardada sin fiarse: entero de 0 al número de habilidades. */
export function parseKnowledge(raw: unknown): number {
  return typeof raw === 'number' && Number.isInteger(raw) && raw > 0 ? Math.min(raw, knowledgeMax()) : 0;
}

/**
 * Saber de ahora: las habilidades dominadas o la mejor marca guardada, lo que
 * sea más. Así nunca baja.
 */
export function knowledgeLevel(best: number, profile: MasteryProfile): number {
  return Math.max(parseKnowledge(best), masteredSkills(profile).length);
}

/** Golpe de la carta de reto con ese Saber (14, 16, 18 o 20). */
export function challengeDamage(knowledge: number): number {
  let damage: number = KNOWLEDGE.base;
  for (const step of KNOWLEDGE.steps) if (knowledge >= step.mastered) damage = step.challenge;
  return damage;
}

/** La siguiente marca de Saber, o `undefined` si ya tiene la última. */
export function nextKnowledgeStep(knowledge: number): KnowledgeStep | undefined {
  return KNOWLEDGE.steps.find((s) => knowledge < s.mastered);
}
