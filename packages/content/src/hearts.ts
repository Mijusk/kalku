import type { Band } from './story/scenes.js';

/**
 * Corazones del niño (27 nov 2026: que fallar tenga consecuencias).
 *
 * - Duelo de operaciones (1 dic 2026, ver `duel.ts`): la criatura actúa cada
 *   turno y avisa antes; si ataca, pierdes un corazón (dos con el golpe
 *   fuerte) aunque aciertes. Fallar no quita corazones: da la pista y otra
 *   oportunidad, y el hechizo sale a medias.
 * - **Los corazones se guardan entre combates** (1 dic 2026, petición de Luis:
 *   «si pierdes, pierdes»). No se rellenan al empezar cada combate ni en cada
 *   fase del jefe: solo al descansar en tu casa. Sin corazones no se puede
 *   luchar hasta ir a casa.
 * - Sin corazones, la criatura se escapa: ese combate no da victoria ni
 *   rescate. **No se pierde nada de lo ganado** (Cifras, XP, dominio,
 *   colección): la regla 2 se mantiene.
 * - El único escudo es el hechizo Escudo (ya no hay escudo de regalo por
 *   aciertos seguidos): así se entiende para qué sirve.
 * - Combate perfecto (28 nov): ganar sin perder ningún corazón en ese combate
 *   da unas Cifras de más.
 * - Trocitos de corazón (1 dic, #118): cada sala terminada da uno; cada 4,
 *   un corazón más de máximo, como mucho 2 (`extraHearts` en `rooms.ts`).
 *   Solo se ganan resolviendo puzles.
 */
export const HEARTS = {
  /** Corazones máximos según el inicio de la historia (5–8 años y 8–12 años), sin trocitos. */
  base: { young: 6, older: 6 } as Readonly<Record<Band, number>>,
  /** Cifras extra por ganar sin perder ningún corazón (el escudo no cuenta como perder). */
  perfectBonus: { normal: 10, boss: 25 },
} as const;

export interface HeartsState {
  readonly hearts: number;
  readonly max: number;
  readonly shield: boolean;
}

/** Corazones máximos del niño. `extra`: corazones ganados con trocitos de corazón. */
export function maxHearts(band: Band, extra = 0): number {
  return HEARTS.base[band] + Math.max(0, Math.floor(extra));
}

/**
 * Corazones al empezar un combate: los que le quedaban (guardados en su
 * progreso; sin dato, llenos), nunca más que el máximo ni menos que 0.
 */
export function startHearts(band: Band, saved: number | undefined, extra = 0): HeartsState {
  const max = maxHearts(band, extra);
  const hearts = saved === undefined || !Number.isFinite(saved) ? max : Math.min(max, Math.max(0, Math.floor(saved)));
  return { hearts, max, shield: false };
}

/** Lee los corazones guardados: un número entero de 0 en adelante, o undefined (llenos). */
export function parseSavedHearts(raw: unknown): number | undefined {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 ? raw : undefined;
}

/** ¿Puede empezar un combate? Hace falta al menos un corazón (el primer combate, siempre). */
export function canFight(saved: number | undefined): boolean {
  return saved === undefined || saved > 0;
}

export type HitResult = { readonly state: HeartsState; readonly blocked: boolean };

/**
 * La criatura ataca: el escudo lo para entero; si no, se pierden `power`
 * corazones (1, o 2 con el golpe fuerte), nunca por debajo de 0.
 */
export function takeHit(state: HeartsState, power = 1): HitResult {
  if (state.shield) return { state: { ...state, shield: false }, blocked: true };
  return { state: { ...state, hearts: Math.max(0, state.hearts - Math.max(1, Math.floor(power))) }, blocked: false };
}

/** El Escudo del duelo: se levanta (si ya lo había, se queda igual; nunca hay dos). */
export function raiseShield(state: HeartsState): HeartsState {
  return { ...state, shield: true };
}

/** El escudo se gasta sin quitar nada (cuando el golpe fuerte rebota en él). */
export function useShield(state: HeartsState): HeartsState {
  return { ...state, shield: false };
}

/** ¿Se ha quedado sin corazones? Entonces la criatura se escapa. */
export function outOfHearts(state: HeartsState): boolean {
  return state.hearts <= 0;
}

/** ¿Tiene todos los corazones? */
export function isPerfect(state: HeartsState): boolean {
  return state.hearts >= state.max;
}

/** Cifras extra por un combate perfecto. */
export function perfectBonus(boss: boolean): number {
  return boss ? HEARTS.perfectBonus.boss : HEARTS.perfectBonus.normal;
}
