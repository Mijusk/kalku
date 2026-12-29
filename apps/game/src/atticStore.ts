import { atticOn, dateKey, dayAfter, NEW_ATTIC, parseAttic, type AtticState } from '@kalku/content';
import type { PlayerProgress } from './progress';

/**
 * Lo del Desván de Tecla que se guarda **solo en este aparato**: los intentos
 * de hoy, su mejor marca de cada juego y el escalón en que juega. No pasa por
 * `sync.ts`, no se envía y nadie más lo ve. Se borra con la cuenta y al salir
 * de un aparato de clase (`LOCAL_KEYS`).
 */
export const ATTIC_KEY = 'kalku:desvan';

/** Días de más forzados desde el panel de desarrollo, para ver las doce versiones (solo con __DEV_TOOLS__). */
export const DEV_ATTIC_KEY = 'kalku:dev-desvan';

/** El día del desván: el de Madrid, igual para toda la clase. */
export function atticDay(now = new Date()): string {
  const today = dateKey(now);
  if (!__DEV_TOOLS__) return today;
  try {
    const days = Number(localStorage.getItem(DEV_ATTIC_KEY) ?? 0);
    return Number.isInteger(days) && days !== 0 ? dayAfter(today, days) : today;
  } catch {
    return today;
  }
}

export function loadAttic(): AtticState {
  try {
    const raw = localStorage.getItem(ATTIC_KEY);
    return raw ? parseAttic(JSON.parse(raw)) : NEW_ATTIC;
  } catch {
    return NEW_ATTIC;
  }
}

/** Lo de hoy: si es otro día, con sus tres intentos (aún sin guardar). */
export function atticNow(day = atticDay()): AtticState {
  return atticOn(loadAttic(), day);
}

export function saveAttic(state: AtticState): void {
  try {
    localStorage.setItem(ATTIC_KEY, JSON.stringify(state));
  } catch {
    // Modo privado o almacenamiento lleno: se juega igual, solo no guarda la marca.
  }
}

/** El desván se abre tras el primer rescate, como los demás sitios opcionales. */
export function atticOpen(progress: Pick<PlayerProgress, 'collection'>): boolean {
  return progress.collection.length > 0;
}
