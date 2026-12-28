import { textSeed } from '../missions.js';
import type { Band } from '../story/scenes.js';

/**
 * El Desván de Tecla / Les golfes de la Tecla (debate del 28 dic 2026): tres
 * minijuegos de memoria, cálculo flexible y estimación. Cada día hay **uno
 * destacado, el mismo para toda la clase**, con tres intentos que cuentan para
 * la marca. La marca es solo del niño, nunca baja y nunca se compara con nadie.
 * Sin reloj, sin premios y sin dominio: aquí se juega contra uno mismo.
 *
 * Todo esto es lógica pura; se guarda solo en el aparato (`atticStore.ts`).
 */
export const ATTIC_GAMES = ['ghost', 'path', 'eye'] as const;
export type AtticGame = (typeof ATTIC_GAMES)[number];

/** El Número Fantasma: tal cual, del revés, dos fantasmas (se pregunta por uno) y de menor a mayor. */
export const GHOST_TWISTS = ['same', 'back', 'pair', 'sorted'] as const;
export type GhostTwist = (typeof GHOST_TWISTS)[number];
/** El Camino Justo: libre, de orilla a orilla, bajar hasta cero y pasar por la trufa. */
export const PATH_TWISTS = ['free', 'shore', 'zero', 'truffle'] as const;
export type PathTwist = (typeof PATH_TWISTS)[number];
/** A Ojo: colocar un número, leer una marca, una recta que no empieza en 0 y colocar una cuenta sin hacerla. */
export const EYE_TWISTS = ['place', 'read', 'far', 'sum'] as const;
export type EyeTwist = (typeof EYE_TWISTS)[number];

/** Un juego con su versión. */
export type AtticPick = { readonly game: 'ghost'; readonly twist: GhostTwist } | { readonly game: 'path'; readonly twist: PathTwist } | { readonly game: 'eye'; readonly twist: EyeTwist };

export const ATTIC = {
  /** Intentos al día que cuentan para la marca. */
  tries: 3,
  /** Escalones de dificultad de El Camino Justo y A Ojo: uno por curso (0 = Infantil 5 años). */
  steps: 7,
  /** Días de una vuelta: las doce versiones. */
  round: 12,
} as const;

/** Las versiones de cada juego, en el orden en que salen. */
export function atticTwists(game: AtticGame): readonly AtticPick['twist'][] {
  return game === 'ghost' ? GHOST_TWISTS : game === 'path' ? PATH_TWISTS : EYE_TWISTS;
}

/** El juego y la versión del número `n` (da la vuelta a las 12 sin repetir). */
function pickNumber(n: number): AtticPick {
  const at = ((n % 12) + 12) % 12;
  switch (ATTIC_GAMES[at % 3]) {
    case 'path':
      return { game: 'path', twist: PATH_TWISTS[at % 4] as PathTwist };
    case 'eye':
      return { game: 'eye', twist: EYE_TWISTS[at % 4] as EyeTwist };
    default:
      return { game: 'ghost', twist: GHOST_TWISTS[at % 4] as GhostTwist };
  }
}

/** Días desde el 1 de enero de 1970 de una fecha AAAA-MM-DD. */
function dayNumber(day: string): number {
  return Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
}

/** La fecha de `n` días después (o antes) de una fecha AAAA-MM-DD. */
export function dayAfter(day: string, n = 1): string {
  return new Date((dayNumber(day) + n) * 86_400_000).toISOString().slice(0, 10);
}

/**
 * El destacado de un día (AAAA-MM-DD, fecha de Madrid): igual para todos. Cada
 * día cambia de juego y de versión, y no se repite hasta doce días después,
 * tampoco si una clase juega siempre el mismo día de la semana.
 */
export function atticToday(day: string): AtticPick {
  return pickNumber(dayNumber(day));
}

/** Semilla de un intento: a dos compañeros del mismo escalón les sale lo mismo ese día. */
export function atticSeed(day: string, pick: AtticPick, tryNumber: number): number {
  return textSeed(`desvan:${day}:${pick.game}:${pick.twist}:${tryNumber}`);
}

// ——— Lo que se guarda (solo en el aparato) ———

/** Lo que cambia el escalón de El Camino Justo y A Ojo según cómo le va. */
export type AtticShift = Readonly<Record<'path' | 'eye', number>>;

export interface AtticState {
  /** Día de los intentos de abajo. */
  readonly day: string;
  /** Intentos con marca gastados ese día. */
  readonly tries: number;
  /** Juegos que ya ha destapado (la primera vez se quita la sábana). */
  readonly opened: readonly AtticGame[];
  /** Mejor marca de cada versión (`markKey`). Nunca baja. */
  readonly marks: Readonly<Record<string, number>>;
  /** Escalones de más o de menos sobre los de su curso. */
  readonly shift: AtticShift;
  /** Votos de los intentos para subir (+1) o bajar (−1) de escalón. Bajar se aplica mañana; subir, al acabar la vuelta de doce días. */
  readonly drift: AtticShift;
}

export const NEW_ATTIC: AtticState = { day: '', tries: 0, opened: [], marks: {}, shift: { path: 0, eye: 0 }, drift: { path: 0, eye: 0 } };

const clampShift = (n: number): number => Math.max(-ATTIC.steps, Math.min(ATTIC.steps, n));

const roundOf = (day: string): number => Math.floor(dayNumber(day) / ATTIC.round);

/**
 * Lo guardado visto hoy: si es de otro día, tres intentos nuevos. El escalón
 * baja al día siguiente (quien se atasca no espera), pero solo sube al empezar
 * otra vuelta: así cada versión se reencuentra con su marca de la vuelta.
 */
export function atticOn(state: AtticState, today: string): AtticState {
  if (state.day === today) return state;
  const newRound = roundOf(state.day) !== roundOf(today);
  const move = (game: 'path' | 'eye'): { shift: number; drift: number } => {
    const votes = state.drift[game];
    if (votes < 0 || newRound) return { shift: clampShift(state.shift[game] + Math.sign(votes)), drift: 0 };
    return { shift: state.shift[game], drift: votes };
  };
  const [path, eye] = [move('path'), move('eye')];
  return { ...state, day: today, tries: 0, shift: { path: path.shift, eye: eye.shift }, drift: { path: path.drift, eye: eye.drift } };
}

/** Escalón (0–6) de El Camino Justo o A Ojo: el de su curso, movido por cómo le va. Sin curso, según la edad de la historia. */
export function atticStep(state: Pick<AtticState, 'shift'>, game: 'path' | 'eye', grade: number | null, band: Band): number {
  const base = grade ?? (band === 'young' ? 1 : 3);
  return Math.max(0, Math.min(ATTIC.steps - 1, base + state.shift[game]));
}

/** Con qué nombre se guarda una marca. En El Número Fantasma no hay escalón: el largo ya lo dice. */
export function markKey(pick: AtticPick, step: number): string {
  return pick.game === 'ghost' ? `ghost:${pick.twist}` : `${pick.game}:${pick.twist}:${step}`;
}

export function atticMark(state: AtticState, pick: AtticPick, step: number): number | undefined {
  return state.marks[markKey(pick, step)];
}

export function triesLeft(state: AtticState, today: string): number {
  return Math.max(0, ATTIC.tries - atticOn(state, today).tries);
}

/** Empieza un intento: el destacado de hoy gasta uno al empezar (salir a medias no regala otro). Practicar no gasta. */
export function startAttempt(state: AtticState, today: string, game: AtticGame, counts: boolean): AtticState {
  const now = atticOn(state, today);
  const opened = now.opened.includes(game) ? now.opened : [...now.opened, game];
  return { ...now, opened, tries: counts ? Math.min(ATTIC.tries, now.tries + 1) : now.tries };
}

/** Apunta lo conseguido hasta ahora en un intento que cuenta. Se puede llamar en cada ronda: la marca solo sube. */
export function noteScore(state: AtticState, pick: AtticPick, step: number, score: number): AtticState {
  const key = markKey(pick, step);
  if (!(score > 0) || (state.marks[key] ?? 0) >= score) return state;
  return { ...state, marks: { ...state.marks, [key]: Math.floor(score) } };
}

/** Un intento vota subir, seguir o bajar un escalón: manda lo que más se repita. */
export function noteDrift(state: AtticState, game: 'path' | 'eye', vote: -1 | 0 | 1): AtticState {
  return { ...state, drift: { ...state.drift, [game]: Math.max(-ATTIC.round, Math.min(ATTIC.round, state.drift[game] + vote)) } };
}

const MARK_KEY = /^(?:ghost:(?:same|back|pair|sorted)|path:(?:free|shore|zero|truffle):[0-6]|eye:(?:place|read|far|sum):[0-6])$/;

/** Lee lo guardado; lo que no se entiende se ignora. */
export function parseAttic(raw: unknown): AtticState {
  if (typeof raw !== 'object' || raw === null) return NEW_ATTIC;
  const r = raw as Record<string, unknown>;
  const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const int = (v: unknown, min: number, max: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : undefined);
  const day = typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) ? r.day : '';
  const marks: Record<string, number> = {};
  for (const [key, value] of Object.entries(obj(r.marks))) {
    const n = int(value, 0, 99);
    if (MARK_KEY.test(key) && n) marks[key] = n;
  }
  const shift = obj(r.shift);
  const drift = obj(r.drift);
  return {
    day,
    tries: int(r.tries, 0, ATTIC.tries) ?? 0,
    opened: ATTIC_GAMES.filter((g) => Array.isArray(r.opened) && r.opened.includes(g)),
    marks,
    shift: { path: int(shift.path, -ATTIC.steps, ATTIC.steps) ?? 0, eye: int(shift.eye, -ATTIC.steps, ATTIC.steps) ?? 0 },
    drift: { path: int(drift.path, -ATTIC.round, ATTIC.round) ?? 0, eye: int(drift.eye, -ATTIC.round, ATTIC.round) ?? 0 },
  };
}
