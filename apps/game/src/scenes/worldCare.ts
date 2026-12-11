import type Phaser from 'phaser';
import { easierSkill, moodAskDue, stopBellDue } from '@kalku/content';
import { createRng, currentSkill, generateExercise, randomSeed } from '@kalku/exercises';
import { loadProgress } from '../progress';
import { markMoodAsked, moodAskedAt, playedMs, snoozeBell, stopBell, today } from '../session';
import { askMood, breathe, careOpen, easySum, moodReply, offerAfterSad, showBye, showStopBell, type CareOptions } from '../ui/UniCare';
import { voiceOn } from '../ownPace';

/** ¿Tiene Uni algo que decir ahora? (sin enseñar nada: el mapa lo mira a menudo). */
export function careDue(after: { battle: boolean; escaped: boolean }): boolean {
  if (careOpen()) return false;
  const progress = loadProgress();
  if (stopBellDue(stopBell(progress.band), playedMs(), true)) return true;
  return after.battle && moodAskDue(playedMs(), moodAskedAt(), after.escaped);
}

/**
 * Uni en un buen sitio del mapa (#263): primero la campana de parar, si toca;
 * si no, después de un combate, «¿Cómo vas?» de vez en cuando (y siempre si
 * la criatura se ha escapado). Devuelve `true` si el niño ha decidido parar
 * (la escena ya se ha ido al inicio).
 */
export async function careAtGoodPlace(scene: Phaser.Scene, after: { battle: boolean; escaped: boolean }): Promise<boolean> {
  if (careOpen()) return false;
  const progress = loadProgress();
  const options: CareOptions = { locale: progress.locale, voice: voiceOn(progress) };
  const stop = async (): Promise<boolean> => {
    await showBye(options);
    if (scene.scene.isActive()) scene.scene.start('title');
    return true;
  };
  if (stopBellDue(stopBell(progress.band), playedMs(), true)) {
    const answer = await showStopBell(options, today);
    if (answer === 'stop') return stop();
    snoozeBell(progress.band);
    return false;
  }
  if (!after.battle || !moodAskDue(playedMs(), moodAskedAt(), after.escaped)) return false;
  markMoodAsked();
  const mood = await askMood(options);
  if (mood === undefined) return false;
  if (mood !== 'sad') {
    await moodReply(options, mood);
    return false;
  }
  const offer = await offerAfterSad(options);
  if (offer === 'stop') return stop();
  if (offer === 'breathe') await breathe(options);
  if (offer === 'easy') {
    const skill = easierSkill(progress.profile, currentSkill(progress.profile));
    await easySum(options, generateExercise(skill, createRng(randomSeed())));
  }
  return false;
}
