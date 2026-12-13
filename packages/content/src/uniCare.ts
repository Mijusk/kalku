import { SKILL_IDS, type MasteryProfile, type SkillId } from '@kalku/exercises';
import type { Band } from './story/scenes.js';

/**
 * Las tres cosas de Uni (debate de cuatro, ideas de Elena votadas 4 Sí; #263;
 * dudas cerradas en `debate-correcciones.md`, duda 6). Lógica pura, sin
 * pantalla: la escena pregunta y enseña.
 *
 * - **Detector de frustración:** tres fallos seguidos contestados deprisa, o
 *   muchos toques al azar, y Uni baja la dificultad y llega una victoria fácil.
 * - **Campana de parar:** a los 15–20 min (Brote) o 30 (Aventura), en un buen
 *   sitio, Uni propone dejarlo.
 * - **Caritas que sirven:** «¿Cómo vas?» de vez en cuando; la carita triste
 *   ofrece parar, una cuenta fácil o respirar.
 *
 * Nada de esto se guarda: ni en el aparato ni en el servidor (datos mínimos).
 */

// ---------------------------------------------------------------- Detector

export const FRUSTRATION = {
  /** Un fallo es «rápido» si se contesta antes de esto desde que salió la cuenta (o desde el fallo anterior). */
  fastMissMs: 4000,
  /** Fallos rápidos seguidos que hacen saltar el detector. */
  fastMisses: 3,
  /** Toques al azar: tantos toques del teclado… */
  taps: 8,
  /** …en tan poco tiempo. */
  tapWindowMs: 2500,
} as const;

export interface FrustrationState {
  /** Fallos rápidos seguidos (un acierto o un fallo pensado lo vuelve a 0). */
  fastMisses: number;
  /** Cuándo fueron los últimos toques del teclado (ms), para los toques al azar. */
  taps: readonly number[];
}

export const CALM: FrustrationState = { fastMisses: 0, taps: [] };

/** Un fallo, `ms` después de que saliera la cuenta (o del fallo anterior). Sin mutar. */
export function noteMiss(state: FrustrationState, ms: number): FrustrationState {
  const fast = Number.isFinite(ms) && ms >= 0 && ms < FRUSTRATION.fastMissMs;
  return { ...state, fastMisses: fast ? state.fastMisses + 1 : 0 };
}

/** Un acierto: se olvida todo. */
export function noteCorrect(): FrustrationState {
  return CALM;
}

/** Un toque del teclado en el instante `at` (ms). Solo se guardan los de la ventana. */
export function noteTap(state: FrustrationState, at: number): FrustrationState {
  const taps = [...state.taps, at].filter((t) => at - t <= FRUSTRATION.tapWindowMs);
  return { ...state, taps };
}

/** ¿Salta el detector? */
export function isFrustrated(state: FrustrationState): boolean {
  return state.fastMisses >= FRUSTRATION.fastMisses || state.taps.length >= FRUSTRATION.taps;
}

/**
 * La habilidad de la cuenta fácil: la más alta que ya domina (70 o más) por
 * debajo de la de ahora; si no hay, la de justo antes; y si la de ahora es la
 * primera, la primera. Nunca una más difícil.
 */
export function easierSkill(profile: MasteryProfile, current: SkillId): SkillId {
  const at = SKILL_IDS.indexOf(current);
  if (at <= 0) return SKILL_IDS[0] as SkillId;
  const below = SKILL_IDS.slice(0, at);
  const mastered = below.filter((s) => profile[s].mastery >= 70);
  return mastered[mastered.length - 1] ?? (below[below.length - 1] as SkillId);
}

// ---------------------------------------------------------------- Campana de parar

/** Minutos de juego: primera propuesta, la más tarde (si antes no hubo un buen sitio) y cada cuánto vuelve tras «Un poco más». */
export const STOP_BELL: Readonly<Record<Band, { first: number; latest: number; again: number }>> = {
  young: { first: 15, latest: 20, again: 10 },
  older: { first: 30, latest: 30, again: 15 },
};

export interface StopBellState {
  /** Minuto de juego a partir del cual toca la próxima propuesta. */
  nextAt: number;
}

export function newStopBell(band: Band): StopBellState {
  return { nextAt: STOP_BELL[band].first };
}

/**
 * ¿Suena ahora? Solo en un buen sitio (en el mapa, sin nada abierto): nunca a
 * mitad de una cuenta o de un combate. Si pasa del tope sin buen sitio, suena
 * en el primero que llegue (lo mismo: un buen sitio).
 */
export function stopBellDue(state: StopBellState, playedMs: number, goodPlace: boolean): boolean {
  return goodPlace && playedMs >= state.nextAt * 60_000;
}

/** «Un poco más»: vuelve a sonar dentro de `again` minutos de juego. */
export function snoozeStopBell(state: StopBellState, band: Band, playedMs: number): StopBellState {
  return { nextAt: Math.max(state.nextAt, playedMs / 60_000) + STOP_BELL[band].again };
}

// ---------------------------------------------------------------- Caritas

export type Mood = 'happy' | 'ok' | 'sad';
export const MOODS: readonly Mood[] = ['happy', 'ok', 'sad'];
/** Lo que ofrece Uni con la carita triste. */
export type MoodOffer = 'stop' | 'easy' | 'breathe';

export const MOOD_ASK = {
  /** Nunca en los primeros minutos de juego. */
  notBeforeMin: 5,
  /** Como mucho una vez cada tanto. */
  everyMin: 10,
} as const;

/**
 * ¿Pregunta Uni «¿Cómo vas?» al volver al mapa tras un combate? Siempre si la
 * criatura se ha escapado (sin corazones); si no, como mucho una vez cada 10
 * minutos y nunca en los 5 primeros. `lastAskedMs`: cuándo preguntó, o
 * `undefined` si aún no.
 */
export function moodAskDue(playedMs: number, lastAskedMs: number | undefined, afterEscape: boolean): boolean {
  if (afterEscape) return true;
  if (playedMs < MOOD_ASK.notBeforeMin * 60_000) return false;
  return lastAskedMs === undefined || playedMs - lastAskedMs >= MOOD_ASK.everyMin * 60_000;
}

/** Lo que ofrece Uni según la carita: con la triste, parar, una fácil o respirar; con las otras, nada. */
export function moodOffers(mood: Mood): readonly MoodOffer[] {
  return mood === 'sad' ? ['stop', 'easy', 'breathe'] : [];
}

// ---------------------------------------------------------------- Regla de texto

/**
 * «Nadie te echa de menos con pena» (idea de Elena, 4 Sí): Trufa y Uni nunca
 * están tristes porque no vengas. Frases que no pueden salir en ningún texto
 * del juego (es y ca); el test las busca en todos.
 */
export const MISSES_YOU_SADLY: readonly RegExp[] = [
  /echa(do|ba|mos|n)? de menos/i,
  /te (hemos )?extra(ñ|n)ad[oa]/i,
  /¿?d[oó]nde (estabas|te hab[ií]as metido)/i,
  /triste[s]? (porque|si) no (vienes|has venido|vuelves|juegas)/i,
  /(trobat|trobo|trobem|troba) a faltar/i,
  /on (eres|t['’]havies ficat)\?/i,
  /trist[ae]?s? (perquè|si) no (vens|has vingut|tornes|jugues)/i,
  /no (te )?olvides de (mí|nosotros|volver)/i,
  /no t['’]oblidis de (mi|nosaltres|tornar)/i,
];

/**
 * Prisa y miedo a perdérselo (#180; acta de las sorpresas, tema 6): las
 * sorpresas del mapa (Bartola, el cofre, las brillantes) nunca meten prisa ni
 * dicen que algo no vuelve. Frases que no pueden salir en ningún texto (es y ca).
 */
export const HURRIES: readonly RegExp[] = [
  /\bsolo (por )?hoy\b/i,
  /\bnom[eé]s (per )?avui\b/i,
  /\bdate prisa\b/i,
  /\bafanya't\b/i,
  /\b[uú]ltima (oportunidad|ocasi[oó]n)\b/i,
  /\bdarrera (oportunitat|ocasi[oó])\b/i,
  /\bno (lo )?vuelve nunca\b/i,
  /\bno torna mai\b/i,
  /\bse acaba (hoy|pronto)\b/i,
  /\bs['’]acaba (avui|aviat)\b/i,
  /\bedici[oó]n limitada\b/i,
  /\bedici[oó] limitada\b/i,
  /\bquedan? (solo )?\d+ (horas|minutos)\b/i,
  /\bqueden? (només )?\d+ (hores|minuts)\b/i,
];

/** ¿Este texto mete prisa o dice que algo no volverá? */
export function hurries(text: string): boolean {
  return HURRIES.some((r) => r.test(text));
}

/** ¿Este texto hace sentir culpa por no venir? */
export function missesYouSadly(text: string): boolean {
  return MISSES_YOU_SADLY.some((r) => r.test(text));
}
