import { createRng, formatExercise, generateExercise, getSkill, SKILL_IDS, skillDifficulty, type Exercise, type Localized, type SkillId } from '@kalku/exercises';
import { BOSS_EXAM_SKILLS } from './bossExam.js';
import { characterName, REGION_STORIES, regionStory, type BossInfo, type CharacterId } from './story/index.js';

/**
 * Modo pizarra (#125): la clase entera contra un jefe en la pantalla del aula,
 * sin aparatos para los niños. Cada turno hay tres cuentas de la habilidad que
 * elige el docente, de menos a más difícil; cada equipo (mesa o pizarrita)
 * escoge una y la resuelve en papel. El docente marca cuántos equipos
 * acertaron y cada acierto es un golpe, sea cual sea la cuenta escogida (así
 * nadie elige la difícil por presión: cada equipo juega a su nivel, regla 4).
 * Fallar no quita nada. Todo vive en el aparato: no se envía nada al servidor.
 */
export const PIZARRA = {
  /** Minutos que puede elegir el docente: ratos cortos, con un final claro. */
  minutes: [10, 15, 20] as const,
  defaultMinutes: 15,
  minTeams: 1,
  maxTeams: 30,
  defaultTeams: 6,
  /** Lo que dura un turno de media: leer, resolver en papel, ver las soluciones y marcar. */
  minutesPerTurn: 2.5,
  /**
   * Parte de los aciertos con la que se calcula la vida del jefe. Algo por debajo
   * del 70–85 % al que apunta el juego, para que la clase suela salvarlo a tiempo.
   */
  share: 0.6,
  minHp: 3,
} as const;

export type PizarraMinutes = (typeof PIZARRA.minutes)[number];

/** Nivel de cada cuenta del turno: una estrella repaso, dos estrellas la de hoy, tres estrellas reto. */
export type PizarraLevel = 1 | 2 | 3;

export interface PizarraCard {
  level: PizarraLevel;
  exercise: Exercise;
}

/** Una partida de pizarra. Se guarda en el aparato para seguir otro día. */
export interface PizarraGame {
  /** Región del jefe (Pradera Uno → Gran Borrón, Bosque → Gran Enredo). */
  boss: string;
  skill: SkillId;
  teams: number;
  minutes: number;
  maxHp: number;
  hp: number;
  /** Turnos jugados (también en otros días). */
  turn: number;
  seed: number;
}

/** Jefes que se pueden elegir: los de la historia, uno por región. */
export const PIZARRA_BOSSES: readonly string[] = REGION_STORIES.map((r) => r.id);

export function pizarraBoss(region: string): BossInfo {
  return regionStory(region).boss;
}

/** Nombre del jefe y de en quién se convierte al salvarlo (Gran Borrón → Borroncito). */
export function pizarraNames(region: string): { boss: Localized; rescued: Localized } {
  const info = pizarraBoss(region);
  const boss = characterName(info.character);
  // El dibujo del jefe salvado se llama como el personaje (borroncito, ovillo).
  const rescued = characterName(info.becomes as CharacterId);
  return { boss, rescued: rescued.es ? rescued : boss };
}

/** Jefe que toca por defecto: el de la región donde se trabaja esa habilidad (la de su prueba de jefe). */
export function defaultPizarraBoss(skill: SkillId): string {
  const home = PIZARRA_BOSSES.find((region) => BOSS_EXAM_SKILLS[region]?.includes(skill));
  if (home) return home;
  // Una habilidad que no está en ninguna prueba: la última región que ya se ha abierto a su nivel.
  const d = skillDifficulty(skill);
  const index = d >= skillDifficulty('div-share') ? 3 : d >= skillDifficulty('mult-2-5-10') ? 2 : d >= skillDifficulty('tens-units') ? 1 : 0;
  return PIZARRA_BOSSES[index] ?? 'pradera-uno';
}

/** Turnos que caben en el rato elegido (al menos uno). */
export function pizarraTurns(minutes: number): number {
  return Math.max(1, Math.floor(minutes / PIZARRA.minutesPerTurn));
}

/** Vida del jefe: la clase lo salva en el tiempo elegido si acierta más o menos el 60 % de las veces. */
export function pizarraBossHp(teams: number, minutes: number): number {
  return Math.max(PIZARRA.minHp, Math.floor(clampTeams(teams) * pizarraTurns(minutes) * PIZARRA.share));
}

export function clampTeams(teams: number): number {
  return Math.min(PIZARRA.maxTeams, Math.max(PIZARRA.minTeams, Math.round(Number.isFinite(teams) ? teams : PIZARRA.defaultTeams)));
}

function clampMinutes(minutes: number): number {
  return (PIZARRA.minutes as readonly number[]).includes(minutes) ? minutes : PIZARRA.defaultMinutes;
}

export function newPizarraGame(options: { boss: string; skill: SkillId; teams: number; minutes: number }, seed: number): PizarraGame {
  const teams = clampTeams(options.teams);
  const minutes = clampMinutes(options.minutes);
  const maxHp = pizarraBossHp(teams, minutes);
  const boss = PIZARRA_BOSSES.includes(options.boss) ? options.boss : defaultPizarraBoss(options.skill);
  return { boss, skill: options.skill, teams, minutes, maxHp, hp: maxHp, turn: 0, seed: seed >>> 0 };
}

/**
 * Seguir otro día con el jefe que se guardó: la vida que le queda no cambia; los
 * equipos y los minutos pueden ser otros (hoy faltan niños, hoy hay menos rato).
 */
export function resumePizarraGame(game: PizarraGame, options: { teams: number; minutes: number }): PizarraGame {
  return { ...game, teams: clampTeams(options.teams), minutes: clampMinutes(options.minutes) };
}

/** Los equipos que acertaron golpean al jefe. Nunca resta nada y nunca baja de 0. */
export function hitPizarraBoss(game: PizarraGame, hits: number): PizarraGame {
  const n = Math.min(game.teams, Math.max(0, Math.floor(Number.isFinite(hits) ? hits : 0)));
  return { ...game, hp: Math.max(0, game.hp - n), turn: game.turn + 1 };
}

/** 0: entero; 1: ya se ha encogido (le queda la mitad o menos); 2: salvado. */
export function pizarraPhase(game: Pick<PizarraGame, 'hp' | 'maxHp'>): 0 | 1 | 2 {
  if (game.hp <= 0) return 2;
  return game.hp * 2 <= game.maxHp ? 1 : 0;
}

/** Habilidad de repaso: la anterior de la misma operación (o la primera que pide antes), o ella misma. */
export function reviewSkill(skill: SkillId): SkillId {
  const def = getSkill(skill);
  const same = def.prerequisites.find((p) => getSkill(p).operator === def.operator);
  return same ?? def.prerequisites[0] ?? skill;
}

/**
 * Las tres cuentas de un turno, siempre las mismas para la misma partida y turno:
 * una estrella: una de repaso; dos estrellas: una de la habilidad elegida; tres estrellas: la misma habilidad
 * completando el hueco (o, si es un problema, otro problema). Distintas entre sí.
 */
export function pizarraTurn(game: Pick<PizarraGame, 'skill' | 'seed' | 'turn'>): PizarraCard[] {
  const rng = createRng((game.seed ^ Math.imul(game.turn + 1, 0x9e3779b1)) >>> 0);
  const seen = new Set<string>();
  const pick = (skill: SkillId, format: 'result' | 'missing'): Exercise => {
    let ex = generateExercise(skill, rng, { format });
    for (let i = 0; i < 30 && seen.has(formatExercise(ex)); i++) ex = generateExercise(skill, rng, { format });
    seen.add(formatExercise(ex));
    return ex;
  };
  const easy = pick(reviewSkill(game.skill), 'result');
  const mid = pick(game.skill, 'result');
  const hard = pick(game.skill, 'missing');
  return [
    { level: 1, exercise: easy },
    { level: 2, exercise: mid },
    { level: 3, exercise: hard },
  ];
}

/** Lee una partida guardada; `null` si no vale (de otra versión o tocada a mano). */
export function parsePizarraGame(raw: unknown): PizarraGame | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const int = (v: unknown, min: number, max: number): number | null =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null;
  const skill = typeof r.skill === 'string' && (SKILL_IDS as readonly string[]).includes(r.skill) ? (r.skill as SkillId) : null;
  const boss = typeof r.boss === 'string' && PIZARRA_BOSSES.includes(r.boss) ? r.boss : null;
  const teams = int(r.teams, PIZARRA.minTeams, PIZARRA.maxTeams);
  const minutes = typeof r.minutes === 'number' && (PIZARRA.minutes as readonly number[]).includes(r.minutes) ? r.minutes : null;
  const maxHp = int(r.maxHp, 1, 10_000);
  const hp = int(r.hp, 0, maxHp ?? 0);
  const turn = int(r.turn, 0, 100_000);
  const seed = int(r.seed, 0, 0xffffffff);
  if (!skill || !boss || teams === null || minutes === null || maxHp === null || hp === null || turn === null || seed === null) return null;
  return { boss, skill, teams, minutes, maxHp, hp, turn, seed };
}
