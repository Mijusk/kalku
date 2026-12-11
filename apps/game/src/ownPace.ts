import type { PlayerProgress } from './progress';

/**
 * Modo «a mi ritmo» (#262, corrección 17 del debate de cuatro): para niños con
 * TDAH, discalculia, dislexia o un plan individualizado. Lo enciende la familia
 * («Para adultos» → este aparato) o el docente (panel, fila del alumno). Solo
 * es un sí/no: nunca se guarda por qué. Por fuera se ve igual que para todos.
 *
 * Lo que cambia: voz siempre, la prueba del Guardián en dos mitades, el
 * Guardián no bloquea, sin perder corazones y la prueba a su nivel (el
 * informe del adulto lo dice).
 */
export function ownPaceOn(progress: Pick<PlayerProgress, 'settings'>): boolean {
  return progress.settings.ownPace || progress.settings.ownPaceClass;
}

/** Leer en voz alta: con la voz automática o, siempre, «a mi ritmo». */
export function voiceOn(progress: Pick<PlayerProgress, 'settings'>): boolean {
  return progress.settings.autoVoice || ownPaceOn(progress);
}
