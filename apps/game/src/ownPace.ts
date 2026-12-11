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
  return progress.settings.ownPace || (classFlag ?? progress.settings.ownPaceClass);
}

/** Lo último que dijo el servidor en esta sesión (una escena con la partida vieja en memoria no lo pisa). */
let classFlag: boolean | undefined;

/** Leer en voz alta: con la voz automática o, siempre, «a mi ritmo». */
export function voiceOn(progress: Pick<PlayerProgress, 'settings'>): boolean {
  return progress.settings.autoVoice || ownPaceOn(progress);
}

/**
 * Lo que dice el servidor del docente (`my_own_pace`): se apunta en la partida.
 * `undefined` es «sin red o sin servidor»: no cambia nada. Devuelve si ha cambiado.
 */
export function applyClassOwnPace(progress: Pick<PlayerProgress, 'settings'>, fromServer: boolean | undefined): boolean {
  if (fromServer !== undefined) classFlag = fromServer;
  if (fromServer === undefined || progress.settings.ownPaceClass === fromServer) return false;
  progress.settings = { ...progress.settings, ownPaceClass: fromServer };
  return true;
}

/** Pregunta al servidor si el docente le ha puesto «a mi ritmo» (solo un sí/no de sí mismo). */
export async function fetchClassOwnPace(client: { rpc(fn: string): PromiseLike<{ data: unknown; error: unknown }> } | null): Promise<boolean | undefined> {
  if (!client) return undefined;
  try {
    const { data, error } = await client.rpc('my_own_pace');
    if (error || typeof data !== 'boolean') return undefined;
    return data;
  } catch {
    return undefined;
  }
}
