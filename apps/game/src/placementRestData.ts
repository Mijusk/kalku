import { isPlacementDirect, isPlacementLength, SKILL_IDS, type PlacementAnswer, type PlacementState, type PlacementStep } from '@kalku/exercises';

/**
 * El resto de la escalera de nivel (debate del entrenamiento, 14 dic 2026).
 * Con Tecla se hacen solo 3 cuentas; la escalera sigue, sin que se note, en
 * la primera carta de los primeros combates hasta llegar a las 6 (Brote) u 8
 * (Aventura) de siempre. Hasta entonces no se da dominio provisional:
 * `applyPlacement` nunca baja, y un acierto de suerte se quedaría para siempre.
 */
export interface PlacementRest {
  state: PlacementState;
  /** Lo que se manda al servidor al cerrar: él repite la escalera entera para dar el dominio. */
  answers: PlacementAnswer[];
  /** Dónde empezó (según su curso). */
  start: number;
}

/** Cuentas que se hacen con Tecla antes del primer combate. */
export const TECLA_COUNTS = 3;

const HINTS = [0, 1, 2, 3] as const;

function isStep(raw: unknown): raw is PlacementStep {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  return typeof s.level === 'number' && Number.isInteger(s.level) && s.level >= 0 && typeof s.correct === 'boolean';
}

function isAnswer(raw: unknown): raw is PlacementAnswer {
  if (!raw || typeof raw !== 'object') return false;
  const a = raw as Record<string, unknown>;
  const ex = a.exercise as Record<string, unknown> | undefined;
  return (
    typeof a.skill === 'string' &&
    (SKILL_IDS as readonly string[]).includes(a.skill) &&
    typeof a.seed === 'string' &&
    typeof a.given === 'number' &&
    Number.isFinite(a.given) &&
    typeof a.helped === 'boolean' &&
    HINTS.includes(a.hintsUsed as 0) &&
    !!ex &&
    typeof ex.a === 'number' &&
    typeof ex.b === 'number' &&
    typeof ex.c === 'number' &&
    typeof ex.hidden === 'string'
  );
}

/** Lo guardado, o `null` si no hay escalera a medias (o está rota: entonces se juega con el dominio normal). */
export function parsePlacementRest(raw: unknown): PlacementRest | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const state = r.state as Record<string, unknown> | undefined;
  if (!state || typeof state.asked !== 'number' || typeof state.level !== 'number' || !Array.isArray(state.history)) return null;
  if (!state.history.every(isStep) || !Array.isArray(r.answers) || !r.answers.every(isAnswer)) return null;
  if (typeof r.start !== 'number' || !Number.isInteger(r.start)) return null;
  const length = isPlacementLength(state.length) ? state.length : undefined;
  const direct = isPlacementDirect(state.direct) && state.direct > 0 ? state.direct : undefined;
  return {
    state: { asked: Math.max(0, Math.floor(state.asked)), level: Math.max(0, Math.floor(state.level)), history: state.history, ...(length ? { length } : {}), ...(direct ? { direct } : {}) },
    answers: r.answers,
    start: r.start,
  };
}
