import { CASTLES, LIVE, PIZARRA, classRoute, clampTeams, parsePizarraGame, parseRouteScene, type Band, type PizarraGame } from '@kalku/content';
import { SKILL_IDS, type Locale, type SkillId } from '@kalku/exercises';
import { clampDiplomas, cleanClassName, DIPLOMAS } from './diplomas';

/**
 * Lo que el modo pizarra (#125) guarda en el aparato del aula: la partida a medias
 * (para seguir otro día) y lo último que eligió el docente, para no tener que
 * volver a elegirlo. No es de ningún niño: no se envía al servidor ni cuenta
 * para la partida de nadie.
 */
export const PIZARRA_KEY = 'kalku:pizarra';

export interface PizarraSetup {
  skill: SkillId;
  teams: number;
  minutes: number;
  /** `null`: el jefe de la región de la habilidad. */
  boss: string | null;
  sound: boolean;
  locale: Locale;
  /** Para los diplomas (#126): nombre de la clase («2.º B», puede ir vacío) y cuántos. */
  className: string;
  diplomas: number;
  /** Clase en directo (#127): sin aparatos (equipos en papel) o con los aparatos de la clase. */
  mode: PizarraMode;
  /** Con aparatos: qué clase y cuántos niños juegan (para la vida del jefe). */
  classId: string | null;
  players: number;
}

export type PizarraMode = 'offline' | 'live';

/** Niños que juegan con aparatos: de 1 a 30. */
export function clampPlayers(n: number): number {
  return Math.min(LIVE.maxPlayers, Math.max(LIVE.minPlayers, Math.round(Number.isFinite(n) ? n : LIVE.minPlayers)));
}

export interface PizarraSave {
  game: PizarraGame | null;
  setup: PizarraSetup;
}

export function defaultSetup(locale: Locale): PizarraSetup {
  return { skill: 'add-within-10', teams: PIZARRA.defaultTeams, minutes: PIZARRA.defaultMinutes, boss: null, sound: true, locale, className: '', diplomas: DIPLOMAS.default, mode: 'offline', classId: null, players: PIZARRA.defaultTeams * 4 };
}

interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Lee lo guardado; lo que no valga se cambia por lo de siempre. */
export function loadPizarra(store: Store, locale: Locale): PizarraSave {
  let raw: unknown = null;
  try {
    raw = JSON.parse(store.getItem(PIZARRA_KEY) ?? 'null');
  } catch {
    raw = null;
  }
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const s = (typeof r.setup === 'object' && r.setup !== null ? r.setup : {}) as Record<string, unknown>;
  const base = defaultSetup(locale);
  const setup: PizarraSetup = {
    skill: typeof s.skill === 'string' && (SKILL_IDS as readonly string[]).includes(s.skill) ? (s.skill as SkillId) : base.skill,
    teams: typeof s.teams === 'number' ? clampTeams(s.teams) : base.teams,
    minutes: typeof s.minutes === 'number' && (PIZARRA.minutes as readonly number[]).includes(s.minutes) ? s.minutes : base.minutes,
    boss: typeof s.boss === 'string' ? s.boss : null,
    sound: typeof s.sound === 'boolean' ? s.sound : base.sound,
    locale: s.locale === 'es' || s.locale === 'ca' ? s.locale : base.locale,
    className: typeof s.className === 'string' ? cleanClassName(s.className) : base.className,
    diplomas: typeof s.diplomas === 'number' ? clampDiplomas(s.diplomas) : base.diplomas,
    mode: s.mode === 'live' ? 'live' : 'offline',
    classId: typeof s.classId === 'string' && s.classId.length > 0 ? s.classId : null,
    players: typeof s.players === 'number' ? clampPlayers(s.players) : base.players,
  };
  const game = parsePizarraGame(r.game);
  // Un jefe ya salvado no se guarda: al volver se empieza otra partida.
  return { game: game && game.hp > 0 ? game : null, setup };
}

export function savePizarra(store: Store, save: PizarraSave): void {
  try {
    store.setItem(PIZARRA_KEY, JSON.stringify({ game: save.game && save.game.hp > 0 ? save.game : null, setup: save.setup }));
  } catch {
    // Sin espacio o sin permiso: se sigue jugando, solo que no se podrá seguir otro día.
  }
}

/** ¿Se ha pedido el modo pizarra en la dirección? (`?pizarra`, desde la página de docentes). */
export function wantsPizarra(search: string): boolean {
  return new URLSearchParams(search).has('pizarra');
}

/** `?pizarra&directo=<clase>` (desde «Mis clases»): con los aparatos de esa clase. */
export function liveClassFromUrl(search: string): string | null {
  const id = new URLSearchParams(search).get('directo');
  return id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

/**
 * Escena de clase (#269): lo último que eligió el docente (castillo, sesión del
 * camino de clase, tono y voz), en el aparato del aula. No es de ningún niño.
 */
export const SCENE_KEY = 'kalku:pizarra-escena';

export interface ScenePick {
  castle: string;
  session: number;
  band: Band;
  voice: boolean;
}

export function defaultScenePick(): ScenePick {
  // En 3.º, Aventura (debate de la escuela, duda 5).
  return { castle: CASTLES[0]?.id ?? '', session: 1, band: 'older', voice: true };
}

/** Lo elegido, sin fiarse: un castillo o una sesión que ya no existe vuelve a lo de siempre. */
export function parseScenePick(raw: unknown): ScenePick {
  const base = defaultScenePick();
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const castle = typeof r.castle === 'string' && classRoute(r.castle) ? r.castle : base.castle;
  const sessions = classRoute(castle)?.sessions.length ?? 1;
  const session = typeof r.session === 'number' && Number.isInteger(r.session) && r.session >= 1 && r.session <= sessions ? r.session : 1;
  return { castle, session, band: r.band === 'young' ? 'young' : 'older', voice: r.voice !== false };
}

export function loadScenePick(store: Store): ScenePick {
  try {
    return parseScenePick(JSON.parse(store.getItem(SCENE_KEY) ?? 'null'));
  } catch {
    return defaultScenePick();
  }
}

export function saveScenePick(store: Store, pick: ScenePick): void {
  try {
    store.setItem(SCENE_KEY, JSON.stringify(pick));
  } catch {
    // Sin espacio: la próxima vez se vuelve a elegir.
  }
}

/** `?pizarra&escena=castillo-sumas:2` (desde la guía del camino de clase): esa escena, ya elegida. */
export function sceneFromUrl(search: string): { castle: string; session: number } | null {
  return parseRouteScene(new URLSearchParams(search).get('escena'));
}
