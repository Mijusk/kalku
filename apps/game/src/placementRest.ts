import { applyPlacement, isPlacementDone, nextPlacementSkill, placementLength, placementResult, recordPlacement, type PlacementAnswer, type SkillId } from '@kalku/exercises';
import type { PlacementRest } from './placementRestData';
import { applyServerSkills, saveProgress, type PlayerProgress } from './progress';
import { sendAnswer } from './sync';

/** La habilidad de la carta que sigue la escalera, si queda escalera. */
export function placementCardSkill(progress: Pick<PlayerProgress, 'placementRest'>): SkillId | undefined {
  const rest = progress.placementRest;
  return rest ? nextPlacementSkill(rest.state) : undefined;
}

/**
 * Apunta una respuesta de la escalera (`correct`: a la primera y sin ayuda).
 * Si con esta se completa, la cierra. Devuelve el progreso (el mismo objeto).
 */
export function notePlacement(progress: PlayerProgress, answer: PlacementAnswer | undefined, correct: boolean): PlayerProgress {
  const rest = progress.placementRest;
  if (!rest) return progress;
  const next: PlacementRest = { ...rest, state: recordPlacement(rest.state, correct), answers: answer ? [...rest.answers, answer] : rest.answers };
  progress.placementRest = next;
  if (isPlacementDone(next.state)) closePlacement(progress);
  saveProgress(progress);
  return progress;
}

/** Cierra la escalera: da el dominio inicial (sin bajar nada) y se lo manda al servidor, que lo repite. */
export function closePlacement(progress: PlayerProgress): void {
  const rest = progress.placementRest;
  if (!rest) return;
  progress.profile = applyPlacement(progress.profile, placementResult(rest.state));
  progress.placementRest = null;
  saveProgress(progress);
  if (rest.answers.length === 0) return;
  void sendAnswer(progress, { kind: 'placement', answers: rest.answers, start: rest.start, length: placementLength(rest.state), ...(rest.state.direct ? { direct: rest.state.direct } : {}) }).then((skills) => {
    if (skills) applyServerSkills(progress, skills);
  });
}
