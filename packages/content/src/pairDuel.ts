import { applyAnswer, createProfile, createRng, MASTERY_MIN_ATTEMPTS, MASTERY_THRESHOLD, SKILLS, type AnswerOutcome, type MasteryProfile, type Rng, type SkillId } from '@kalku/exercises';
import { CREATURES, type CreatureDefinition } from './creatures.js';
import { BASE_KIT, chargeMeter, creatureAction, EMPTY_METER, idleAfter, meterFull, nextIntent, spendMeter, type CreatureAction, type Intent, type IntentId, type MeterState, type Parry } from './duel.js';
import { bandForGrade, type Band } from './story/scenes.js';

/**
 * Dos jugadores en el mismo aparato (#182; acta del 11 dic,
 * debate-dos-en-un-aparato): hermanos o compañeros de mesa contra un jefe de
 * pareja, por turnos completos, cada uno con cuentas de su nivel.
 *
 * - Empieza el de curso más bajo y luego se alternan.
 * - Los dos con el equipo de partida (`BASE_KIT`): cada gesto pega lo mismo
 *   sea cual sea el curso, así no se nota quién va detrás.
 * - Chispómetro compartido de 3 casillas; 6 corazones compartidos solo para
 *   este combate (no tocan los guardados de nadie). Solo se pierden por no
 *   parar el golpe anunciado, como siempre.
 * - El jefe es una criatura grande de práctica que cambia de familia: no se
 *   rescata y no cuenta para la historia, el álbum ni las misiones.
 * - Cada perfil cambia SOLO con sus propias respuestas (`pairAnswer`).
 */
export const PAIR = {
  hearts: 6,
  phases: 3,
  phaseHp: 40,
  /** Casillas del Chispómetro compartido (las de 5 a 8 años, para los dos). */
  meterBand: 'young' as Band,
  /** Perfiles del compañero guardados en el aparato, como mucho (Luis, 11 dic). */
  maxProfiles: 3,
} as const;

export type Seat = 0 | 1;

/** Lo que el combate necesita de cada jugador (el primero es el dueño de la partida). */
export interface PairPlayer {
  grade: number;
  profile: MasteryProfile;
}

export interface PairState {
  hearts: number;
  phase: number;
  hp: number;
  meter: MeterState;
  /** De quién es el turno. */
  seat: Seat;
  /** Turnos de la criatura dentro de la fase (para su patrón). */
  turn: number;
  previous: IntentId | undefined;
  idle: number;
  /** `won`: el jefe se rinde; `rest`: sin corazones, el jefe se va a descansar (se puede volver a empezar). */
  done: 'won' | 'rest' | undefined;
}

/** Empieza el de curso más bajo; si son del mismo curso, el primero. */
export function firstSeat(players: readonly [PairPlayer, PairPlayer]): Seat {
  return players[1].grade < players[0].grade ? 1 : 0;
}

export function otherSeat(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

/** El tono del jefe: si alguno es de 5 a 8 años, el patrón tranquilo para los dos. */
export function pairBand(players: readonly [PairPlayer, PairPlayer]): Band {
  return players.some((p) => bandForGrade(p.grade) === 'young') ? 'young' : 'older';
}

export function startPair(players: readonly [PairPlayer, PairPlayer]): PairState {
  return { hearts: PAIR.hearts, phase: 0, hp: PAIR.phaseHp, meter: EMPTY_METER, seat: firstSeat(players), turn: 0, previous: undefined, idle: 0, done: undefined };
}

/** Lo que anuncia el jefe de pareja este turno (patrón de jefe, sin protegerse de nada). */
export function pairIntent(state: PairState, players: readonly [PairPlayer, PairPlayer], rng: Rng): Intent {
  return nextIntent(
    { band: pairBand(players), who: 'boss', previous: state.previous, turn: state.turn, phase: state.phase, tutorial: false, guardable: [], weakTo: undefined, idle: state.idle },
    rng,
  );
}

/**
 * Una respuesta: solo cambia el perfil de quien la ha dado. Devuelve los dos
 * perfiles nuevos (el otro, el mismo objeto de antes).
 */
export function pairAnswer(players: readonly [PairPlayer, PairPlayer], seat: Seat, skill: SkillId, outcome: AnswerOutcome): [PairPlayer, PairPlayer] {
  const updated = { ...players[seat], profile: applyAnswer(players[seat].profile, skill, outcome) };
  return seat === 0 ? [updated, players[1]] : [players[0], updated];
}

/** Daño al jefe: al vaciar una fase empieza la siguiente con la vida llena; tras la última, se rinde. */
export function hitPairBoss(state: PairState, damage: number): PairState {
  if (state.done) return state;
  const hp = state.hp - Math.max(0, Math.floor(damage));
  if (hp > 0) return { ...state, hp };
  if (state.phase + 1 >= PAIR.phases) return { ...state, hp: 0, done: 'won' };
  return { ...state, phase: state.phase + 1, hp: PAIR.phaseHp, turn: 0, previous: undefined, idle: 0 };
}

/** Un acierto a la primera llena una casilla del Chispómetro compartido (nunca baja). */
export function chargePair(state: PairState, firstTry: boolean): PairState {
  return firstTry ? { ...state, meter: chargeMeter(state.meter, PAIR.meterBand, 1, BASE_KIT) } : state;
}

export function pairChainReady(state: PairState): boolean {
  return meterFull(state.meter, PAIR.meterBand);
}

export function spendPairChain(state: PairState): PairState {
  return { ...state, meter: spendMeter(state.meter, PAIR.meterBand) };
}

/**
 * Fin del turno: el jefe hace lo que anunció (el Escudo lo para), se pierden
 * corazones solo si no se ha parado, y el turno pasa al otro jugador.
 * `cut`: la Cadena le ha cortado la carga.
 */
export function pairCreatureTurn(state: PairState, intent: Intent, parry: Parry | undefined, cut = false): { state: PairState; action: CreatureAction } {
  if (state.done) return { state, action: { hearts: 0, blocked: false, bounce: 0, heal: 0 } };
  const action = creatureAction(intent.id, parry, cut);
  const hearts = Math.max(0, state.hearts - action.hearts);
  const previous: IntentId = cut && (intent.id === 'charge' || intent.id === 'smash') ? 'stun' : intent.id;
  return {
    state: {
      ...state,
      hearts,
      seat: otherSeat(state.seat),
      turn: state.turn + 1,
      previous,
      idle: idleAfter(state.idle, previous),
      done: hearts === 0 ? 'rest' : undefined,
    },
    action,
  };
}

/** Criaturas que pueden hacer de jefe de pareja: las del mapa (ni jefes ni invitadas de temporada). */
export function pairBossPool(creatures: readonly CreatureDefinition[] = CREATURES): CreatureDefinition[] {
  return creatures.filter((c) => !c.boss && !c.guest && !c.visitor);
}

/** El jefe de pareja de este combate: cambia de familia según la semilla (siempre el mismo con la misma). */
export function pairBoss(seed: number, creatures: readonly CreatureDefinition[] = CREATURES): CreatureDefinition {
  const pool = pairBossPool(creatures);
  const rng = createRng(seed);
  const families = [...new Set(pool.map((c) => c.family))];
  const family = rng.pick(families);
  const of = pool.filter((c) => c.family === family);
  const chosen = of.length > 0 ? rng.pick(of) : pool[0];
  if (!chosen) throw new Error('No hay criaturas para el jefe de pareja');
  return chosen;
}

/**
 * Lo que aprende un compañero nuevo según su curso (no hace la prueba de
 * nivel: así empiezan a jugar enseguida). Lo de antes, dominado como en la
 * prueba de nivel; esta, a 40. El motor lo ajusta en unas pocas cuentas.
 */
export const GRADE_START: Readonly<Record<number, SkillId>> = {
  0: 'add-within-10',
  1: 'add-within-20-no-carry',
  2: 'add-within-100-no-carry',
  3: 'mult-2-5-10',
  4: 'div-share',
  5: 'div-remainder',
  6: 'div-remainder',
};

export function gradeStartProfile(grade: number): MasteryProfile {
  const profile = createProfile();
  const start = GRADE_START[Math.min(6, Math.max(0, Math.floor(grade)))] ?? 'add-within-10';
  const at = SKILLS.findIndex((s) => s.id === start);
  SKILLS.forEach((skill, index) => {
    if (index < at) profile[skill.id] = { mastery: MASTERY_THRESHOLD, attempts: MASTERY_MIN_ATTEMPTS, correct: MASTERY_MIN_ATTEMPTS };
    else if (index === at) profile[skill.id] = { mastery: 40, attempts: 0, correct: 0 };
  });
  return profile;
}

/**
 * Frases que nunca salen en la pareja (es y ca): culpas, quién ha perdido y
 * comparaciones entre los dos. Los tests las buscan en los textos `pair*`.
 */
export const PAIR_BLAME: readonly RegExp[] = [
  /por tu culpa/i,
  /per culpa teva/i,
  /has perdido tú/i,
  /has perdut tu/i,
  /\b(mejor|peor) que\b/i,
  /\b(millor|pitjor) que\b/i,
  /\bva (por )?detrás\b/i,
  /\bva (per )?darrere\b/i,
  /\bmás (rápid|list)[oa]\b/i,
  /\bmés (ràpid|llest)\b/i,
];

export function blames(text: string): boolean {
  return PAIR_BLAME.some((r) => r.test(text));
}
