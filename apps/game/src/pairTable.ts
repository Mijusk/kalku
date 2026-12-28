import type Phaser from 'phaser';
import { DEFAULT_OUTFIT, gradeStartProfile, pairAnswer, type PairPlayer, type Seat } from '@kalku/content';
import { xpForAnswer, type Exercise, type Locale, type Slot } from '@kalku/exercises';
import type { ClassStudentName } from './classLogin';
import { NICKNAMES } from './nickname';
import { PAIR_CLASS, unregisterPartner, withServerSkills, type CloseResult, type PartnerSender } from './pairClass';
import { savePairProfile, type PairProfile } from './pairProfiles';
import { loadProgress, saveProgress, type PlayerProgress } from './progress';
import { exerciseView, NICKNAME_KEY, sendAnswer, type ServerSkills } from './sync';

/**
 * Los que juegan en el mismo aparato (#182, #274): quién es el compañero y qué
 * se guarda de cada respuesta. Lo usan la pareja contra un jefe (`PairScene`) y
 * el Corro (`CorroScene`).
 */

/**
 * El compañero: un perfil guardado en el aparato, un invitado (no se guarda nada) o,
 * en un aparato de clase, un alumno con su tarjeta y su sesión en memoria (#274).
 */
export type Partner =
  | { kind: 'saved'; saved: PairProfile }
  | { kind: 'guest'; nick: number; grade: number }
  | { kind: 'class'; student: ClassStudentName; grade: number; profile: PairPlayer['profile']; sender: PartnerSender };

/** El compañero se dibuja con otro atuendo, para distinguirlos de un vistazo. */
export const PARTNER_OUTFIT = { ...DEFAULT_OUTFIT, body: 'piel-3', hair: 'pelo-largo', clothes: 'ropa-verde' };
export const PARTNER_KEY = 'pair-partner';

/** El curso del dueño de la partida (si no lo ha dicho, el de su historia). */
export function ownGrade(progress: Pick<PlayerProgress, 'grade' | 'band'>): number {
  return progress.grade ?? (progress.band === 'young' ? 1 : 3);
}

export function partnerGrade(partner: Partner): number {
  return partner.kind === 'saved' ? partner.saved.grade : partner.grade;
}

export function partnerPlayer(partner: Partner): PairPlayer {
  const grade = partnerGrade(partner);
  const profile = partner.kind === 'saved' ? partner.saved.profile : partner.kind === 'class' ? partner.profile : gradeStartProfile(grade);
  return { grade, profile };
}

export function partnerName(partner: Partner, locale: Locale): string {
  return partner.kind === 'class' ? partner.student.nickname : NICKNAMES[partner.kind === 'saved' ? partner.saved.nick : partner.nick]?.[locale] ?? '?';
}

/** El apodo del dueño de la partida (se guarda en el aparato al crear la cuenta). */
export function ownNick(): string {
  try {
    return localStorage.getItem(NICKNAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Una cuenta ya acabada, tal como se guarda. */
export interface TableAnswer {
  exercise: Exercise;
  seed: number;
  slot: Slot;
  given?: number | undefined;
  /** Pistas pedidas; 3 si la hizo Uni con él. */
  hintsUsed: 0 | 1 | 2 | 3;
  correct: boolean;
  helped: boolean;
}

export interface Table {
  progress: PlayerProgress;
  players: [PairPlayer, PairPlayer];
  partner: Partner | undefined;
}

/**
 * Guarda una respuesta: cuenta solo para quien la ha dado. La del primero va a
 * su partida y a su cuenta; la de un compañero de clase, con su sesión; la de
 * uno guardado, a su perfil del aparato; la de un invitado, a ningún sitio.
 */
export function recordAnswer(table: Table, seat: Seat, a: TableAnswer, onPartnerSkills: (skills: ServerSkills | null) => void = () => undefined): Table & { xp: number } {
  const skill = a.exercise.skill;
  const players = pairAnswer(table.players, seat, skill, { correct: a.correct, helped: a.helped, slot: a.slot });
  const xp = xpForAnswer({ correct: a.correct, difficulty: a.exercise.difficulty, helped: a.helped });
  const { partner } = table;
  const body = a.given === undefined ? undefined : ({ kind: 'answer', skill, seed: String(a.seed), given: a.given, exercise: exerciseView(a.exercise), helped: a.helped, slot: a.slot, hintsUsed: a.hintsUsed } as const);
  if (seat === 0) {
    const progress = loadProgress();
    progress.profile = players[0].profile;
    progress.xp += xp;
    saveProgress(progress);
    if (body) void sendAnswer(progress, body);
    return { progress, players, partner, xp };
  }
  if (partner?.kind === 'class') {
    // Con su sesión, nunca con la del primero ni por la cola de la app.
    partner.sender.addXp(xp);
    if (body) void partner.sender.send(body).then(onPartnerSkills);
  } else if (partner?.kind === 'saved') {
    const saved = { ...partner.saved, profile: players[1].profile, xp: partner.saved.xp + xp };
    savePairProfile(saved);
    return { ...table, players, partner: { kind: 'saved', saved }, xp };
  }
  return { ...table, players, xp };
}

/** Cierra al segundo de la pareja de clase (envía lo pendiente 3 s como mucho y borra lo suyo). */
export async function closeClassPartner(partner: Partner | undefined): Promise<CloseResult | null> {
  if (partner?.kind !== 'class') return null;
  const result = await partner.sender.close();
  unregisterPartner();
  return result;
}

/** El dominio que devolvió el servidor pasa al perfil en memoria del compañero de clase. */
export function withPartnerSkills(players: [PairPlayer, PairPlayer], skills: ServerSkills | null): [PairPlayer, PairPlayer] {
  const [first, second] = players;
  return skills ? [first, { ...second, profile: withServerSkills(second.profile, skills) }] : players;
}

/**
 * Mientras la escena está abierta, cuida al compañero de clase: reintenta lo
 * pendiente al volver la red y avisa si nadie toca en 15 minutos.
 */
export function watchPartner(scene: Phaser.Scene, o: { partner(): Partner | undefined; onSkills(skills: ServerSkills | null): void; onIdle(): void }): void {
  let lastTouch = Date.now();
  const touched = (): void => {
    lastTouch = Date.now();
  };
  const online = (): void => {
    const partner = o.partner();
    if (partner?.kind === 'class') void partner.sender.retry().then((skills) => o.onSkills(skills));
  };
  window.addEventListener('pointerdown', touched, true);
  window.addEventListener('keydown', touched, true);
  window.addEventListener('online', online);
  scene.time.addEvent({
    delay: 30_000,
    loop: true,
    callback: () => {
      if (o.partner()?.kind === 'class' && Date.now() - lastTouch >= PAIR_CLASS.idleMs) o.onIdle();
    },
  });
  scene.events.once('shutdown', () => {
    window.removeEventListener('pointerdown', touched, true);
    window.removeEventListener('keydown', touched, true);
    window.removeEventListener('online', online);
  });
}
