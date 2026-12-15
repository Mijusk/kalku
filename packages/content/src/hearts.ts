import type { Band } from './story/scenes.js';

/**
 * Corazones del niño (27 nov 2026: que fallar tenga consecuencias).
 *
 * - Duelo de tres gestos (10 dic 2026, ver `duel.ts`): la criatura actúa cada
 *   turno y avisa antes. Solo se pierde un corazón si ataca y no la has
 *   parado con el Escudo (dos con el golpe fuerte). Fallar nunca quita
 *   corazones: da la pista y otra oportunidad.
 * - Rescatar da un corazón, y el Escudo dorado cura uno al parar a la
 *   primera un golpe fuerte. Como mucho se recupera 1 por combate
 *   (`HEARTS.healPerBattle`): los corazones siguen dependiendo de cómo se juega.
 * - **Los corazones se guardan entre combates** (1 dic 2026, petición de Luis:
 *   «si pierdes, pierdes»). No se rellenan al empezar cada combate ni en cada
 *   fase del jefe: solo al descansar en tu casa. Sin corazones no se puede
 *   luchar hasta ir a casa.
 * - Sin corazones, la criatura se escapa: ese combate no da victoria ni
 *   rescate. **No se pierde nada de lo ganado** (Cifras, XP, dominio,
 *   colección): la regla 2 se mantiene.
 * - El único escudo es el gesto Escudo, y solo para el golpe de ese turno.
 * - Red de corazones (13 dic, revisión con niños simulados): con 3 o más, un
 *   solo golpe nunca deja a 0. Sin corazones, la flecha lleva a Olivia.
 * - Combate perfecto (28 nov): ganar sin perder ningún corazón en ese combate
 *   da unas Cifras de más.
 * - Subir de nivel cura 1 (10 dic, #225; acta del Guardián, tema 3): en un
 *   combate normal, dentro del mismo tope por combate; fuera del combate, al
 *   momento y sin tope; en el jefe, el Guardián o una prueba, se guarda y se
 *   da al acabar, gane o pierda (`levelUpHeal`, `healSaved`).
 * - Trocitos de corazón (1 dic, #118): cada sala terminada da uno; cada 4,
 *   un corazón más de máximo, como mucho 2 (`extraHearts` en `rooms.ts`).
 *   Solo se ganan resolviendo puzles.
 */
export const HEARTS = {
  /** Corazones máximos según el inicio de la historia (5–8 años y 8–12 años), sin trocitos. */
  base: { young: 6, older: 6 } as Readonly<Record<Band, number>>,
  /** Cifras extra por ganar sin perder ningún corazón (el escudo no cuenta como perder). */
  perfectBonus: { normal: 10, boss: 25 },
  /** Corazones que se pueden recuperar en un combate (rescatar, Escudo dorado, subir de nivel). */
  healPerBattle: 1,
  /**
   * Red de corazones (revisión con niños simulados del 13 dic 2026, cambio 5):
   * con esta cantidad o más, un solo golpe nunca deja a 0; se queda en 1.
   */
  safetyFrom: 3,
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
 * corazones (1, o 2 con el golpe fuerte), nunca por debajo de 0. Red de
 * corazones: con `HEARTS.safetyFrom` o más, un solo golpe deja al menos 1.
 */
export function takeHit(state: HeartsState, power = 1): HitResult {
  if (state.shield) return { state: { ...state, shield: false }, blocked: true };
  const floor = state.hearts >= HEARTS.safetyFrom ? 1 : 0;
  return { state: { ...state, hearts: Math.max(floor, state.hearts - Math.max(1, Math.floor(power))) }, blocked: false };
}

/** El Escudo del duelo: se levanta para el golpe de este turno (nunca hay dos). */
export function raiseShield(state: HeartsState): HeartsState {
  return { ...state, shield: true };
}

/** El escudo se baja sin quitar nada (al acabar el turno: solo para el golpe de ese turno). */
export function useShield(state: HeartsState): HeartsState {
  return { ...state, shield: false };
}

/**
 * Recupera un corazón dentro del combate (al rescatar o con el Escudo dorado),
 * sin pasar del máximo ni del tope de `HEARTS.healPerBattle` por combate.
 * `healedSoFar`: los que ya se han recuperado en este combate.
 */
export function healHeart(state: HeartsState, healedSoFar: number): { state: HeartsState; healed: number } {
  if (healedSoFar >= HEARTS.healPerBattle || state.hearts >= state.max) return { state, healed: 0 };
  return { state: { ...state, hearts: state.hearts + 1 }, healed: 1 };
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

/** Dónde se sube de nivel. */
export interface LevelUpPlace {
  /** Jefe de región o Guardián de un castillo (también su revancha). */
  boss: boolean;
  /** Prueba con nota (del jefe, del Guardián o de clase). */
  exam: boolean;
  /** Fuera del combate: puzles, salas, acertijos, cofre, encargos. */
  world?: boolean;
}

/** Lo que pasa al subir de nivel: el corazón que se cura ahora y el que se guarda para el final del combate. */
export interface LevelUpHeal {
  state: HeartsState;
  /** Curados ahora (cuentan para el tope por combate). */
  healed: number;
  /** Guardados para el final del combate (jefe, Guardián o prueba). */
  saved: number;
}

/**
 * Subir de nivel cura 1 corazón, sin pasar del máximo (#225; acta del Guardián del
 * 10 dic, tema 3: «una regla con excepciones es una regla que no existe»):
 * - En un combate normal, al momento, dentro del tope de
 *   `HEARTS.healPerBattle` recuperados por combate (como rescatar o el Escudo
 *   dorado). `healedSoFar`: los ya recuperados en este combate.
 * - Fuera del combate (`world`), al momento y sin tope: se sube de nivel muy
 *   pocas veces fuera (una cada media hora o cada hora).
 * - En el jefe, el Guardián o una prueba no cambia el combate: el corazón se
 *   guarda (`saved`) y se da al acabar, gane o pierda (`healSaved`). Es suyo
 *   (regla 2).
 */
export function levelUpHeal(state: HeartsState, healedSoFar: number, place: LevelUpPlace): LevelUpHeal {
  if (place.world) return state.hearts >= state.max ? { state, healed: 0, saved: 0 } : { state: { ...state, hearts: state.hearts + 1 }, healed: 1, saved: 0 };
  if (place.boss || place.exam) return { state, healed: 0, saved: 1 };
  return { ...healHeart(state, healedSoFar), saved: 0 };
}

/** Al acabar el jefe, el Guardián o una prueba: los corazones guardados al subir de nivel, sin pasar del máximo. */
export function healSaved(state: HeartsState, saved: number): { state: HeartsState; healed: number } {
  const n = Number.isFinite(saved) ? Math.max(0, Math.floor(saved)) : 0;
  const healed = Math.max(0, Math.min(n, state.max - state.hearts));
  return healed > 0 ? { state: { ...state, hearts: state.hearts + healed }, healed } : { state, healed: 0 };
}
