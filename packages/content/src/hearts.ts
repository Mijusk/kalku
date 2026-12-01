import type { Band } from './story/scenes.js';

/**
 * Corazones del combate (27 nov 2026, petición de Luis: que fallar tenga
 * consecuencias y el juego tenga un toque de dificultad).
 *
 * - Duelo de operaciones (1 dic 2026, ver `duel.ts`): la criatura actúa cada
 *   turno y avisa antes; si ataca, pierdes un corazón (dos con el golpe
 *   fuerte) aunque aciertes. Fallar ya no quita corazones: da la pista y otra
 *   oportunidad, y el hechizo sale a medias. Por eso hay más corazones que
 *   antes (6 en vez de 4 y 3), y contra el jefe se rellenan en cada fase.
 * - Sin corazones, la criatura se escapa: ese combate no da victoria ni
 *   rescate. **No se pierde nada de lo ganado** (Cifras, XP, dominio,
 *   colección): la regla 2 se mantiene.
 * - Escudo (comodín): cada 3 aciertos seguidos ganas uno, como mucho uno a la
 *   vez. Para el siguiente golpe.
 * - Combate perfecto (28 nov): ganar sin perder ningún corazón da unas
 *   Cifras de más. Se gana solo acertando; nunca se resta nada.
 * - Si pierdes dos combates seguidos, el siguiente empieza con un corazón más
 *   (sin avisar), para que nadie se quede atascado.
 * - Trocitos de corazón (1 dic, #118): cada sala terminada da uno; cada 4,
 *   un corazón más en todos los combates, como mucho 2 (`extraHearts` en
 *   `rooms.ts`). Solo se ganan resolviendo puzles.
 */
export const HEARTS = {
  /** Corazones por combate según el inicio de la historia (5–8 años y 8–12 años). */
  base: { young: 6, older: 6 } as Readonly<Record<Band, number>>,
  /** Contra el jefe el combate es más largo (tres fases): un corazón más. */
  bossExtra: 1,
  /** Aciertos seguidos para ganar un escudo. */
  shieldStreak: 3,
  /** Combates perdidos seguidos a partir de los que se da un corazón de más. */
  comebackAfter: 2,
  /** Cifras extra por ganar sin perder ningún corazón (el escudo no cuenta como perder). */
  perfectBonus: { normal: 10, boss: 25 },
} as const;

export interface HeartsState {
  readonly hearts: number;
  readonly max: number;
  readonly shield: boolean;
  /** Aciertos seguidos (para el escudo). */
  readonly streak: number;
}

/** Corazones al empezar un combate. `extra`: corazones ganados con trocitos de corazón. */
export function startHearts(band: Band, boss: boolean, lossStreak: number, extra = 0): HeartsState {
  const max = HEARTS.base[band] + (boss ? HEARTS.bossExtra : 0) + (lossStreak >= HEARTS.comebackAfter ? 1 : 0) + Math.max(0, Math.floor(extra));
  return { hearts: max, max, shield: false, streak: 0 };
}

export type HitResult = { readonly state: HeartsState; readonly blocked: boolean };

/**
 * La criatura ataca: el escudo lo para entero; si no, se pierden `power`
 * corazones (1, o 2 con el golpe fuerte del duelo), nunca por debajo de 0.
 */
export function takeHit(state: HeartsState, power = 1): HitResult {
  if (state.shield) return { state: { ...state, shield: false }, blocked: true };
  return { state: { ...state, hearts: Math.max(0, state.hearts - Math.max(1, Math.floor(power))) }, blocked: false };
}

/** Un fallo corta la racha de aciertos (los golpes de la criatura no: llegan aunque aciertes). */
export function breakStreak(state: HeartsState): HeartsState {
  return { ...state, streak: 0 };
}

/** El Escudo del duelo: se levanta (si ya lo había, se queda igual; nunca hay dos). */
export function raiseShield(state: HeartsState): HeartsState {
  return { ...state, shield: true };
}

/** El escudo se gasta sin quitar nada (cuando el golpe fuerte rebota en él). */
export function useShield(state: HeartsState): HeartsState {
  return { ...state, shield: false };
}

/** Corazones llenos otra vez (el jefe cambia de fase). El escudo y la racha se quedan. */
export function refillHearts(state: HeartsState): HeartsState {
  return { ...state, hearts: state.max };
}

/** Un acierto: suma a la racha y, cada `shieldStreak` seguidos, da un escudo si no lo tiene. */
export function scoreHit(state: HeartsState): { readonly state: HeartsState; readonly gotShield: boolean } {
  const streak = state.streak + 1;
  const gotShield = !state.shield && streak % HEARTS.shieldStreak === 0;
  return { state: { ...state, streak, shield: state.shield || gotShield }, gotShield };
}

/** ¿Se ha quedado sin corazones? Entonces la criatura se escapa. */
export function outOfHearts(state: HeartsState): boolean {
  return state.hearts <= 0;
}

/** ¿Ha ganado sin perder ningún corazón? */
export function isPerfect(state: HeartsState): boolean {
  return state.hearts >= state.max;
}

/** Cifras extra por un combate perfecto. */
export function perfectBonus(boss: boolean): number {
  return boss ? HEARTS.perfectBonus.boss : HEARTS.perfectBonus.normal;
}
