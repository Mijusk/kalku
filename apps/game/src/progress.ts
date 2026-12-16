import { parsePlacementRest, type PlacementRest } from './placementRestData';
import { backpackSlots, parseColdOpenMemory, type ColdOpenMemory, castleProgress, gadgetsOwned, NEW_TRICK_BOOK, parseBackpack, parseTrickBook, parseTower, withGiftedGear, type Backpack, type TowerState, type TrickBook } from '@kalku/content';
import { parseHidden, parseShortcuts, parseScholarsMet, extraHearts, heartPieces, levelUpHeal, startHearts, knowledgeLevel, parseKnowledge, parseMeter, type MeterState, parseCastles, withCastlesSoFar, type CastlesState, parseSavedHearts, parseExamHalf, type ExamHalf, parseGear, FAVORS_TREASURE, favorsComplete, NEW_FAVORS, parseFavors, type FavorsState, NEW_MEDALS, parseMedals, type MedalsState, NEW_STUDY, parseStudy, type StudyState, parseExamBests, type ExamBest, DEFAULT_HOME, parseHome, parseRoomIds, parseSparkIds, type Home, DEFAULT_OUTFIT, parseCompanion, type Companion, ownedOutfit, parseOwned, parseSurpriseDay, FIRST_REGION, GRADES, NEW_STORY, parseAt, parseMissions, parseQuest, type Band, type MissionsState, type Quest, parseCollection, parseOutfit, parseEncounters, parseStory, parseTreasures, parseZonesOpened, serializeStory, stepIndex, zonesOpenedSoFar, type SavedStory, type Collection, type EncounterCounts, type Outfit, type StoryState } from '@kalku/content';
import { setAudioPrefs } from './audio/sound';
import { MAP_VERSION, parseMapVersion } from './mapNews';
import { createProfile, parseCoinDay, sanitizeXp, SKILL_IDS, type CoinDay, type Locale, type MasteryProfile, type SkillId, type SkillProgress } from '@kalku/exercises';

/**
 * Progreso del jugador.
 *
 * Fuente de verdad: Supabase (UE), ligado al niño (cuenta anónima, ver
 * `sync.ts`). localStorage es solo la copia local para jugar sin conexión.
 */
export interface Settings {
  /** Con false no se mide el tiempo ni hay bonus de rapidez (los puntos no bajan). */
  timed: boolean;
  textSize: 'normal' | 'large';
  /** Lee el ejercicio en voz alta al aparecer (si el navegador tiene voz en el idioma). */
  autoVoice: boolean;
  /** Efectos de sonido (generados por código). */
  sound: boolean;
  /** Música de fondo (generada por código). */
  music: boolean;
  /** «A mi ritmo» (#262), encendido por la familia en «Para adultos». Solo un sí/no, sin motivo. */
  ownPace: boolean;
  /** «A mi ritmo» encendido por el docente en el panel (lo dice el servidor al entrar con la clase). */
  ownPaceClass: boolean;
  /** «Menos movimiento»: transiciones y efectos solo con fundidos cortos (además de lo que pida el sistema). */
  lessMotion: boolean;
}

export const DEFAULT_SETTINGS: Settings = { timed: true, textSize: 'normal', autoVoice: false, sound: true, music: true, ownPace: false, ownPaceClass: false, lessMotion: false };

/** Completa con valores por defecto e ignora lo que no sea válido. */
export function parseSettings(raw: unknown): Settings {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    timed: typeof r.timed === 'boolean' ? r.timed : DEFAULT_SETTINGS.timed,
    textSize: r.textSize === 'large' || r.textSize === 'normal' ? r.textSize : DEFAULT_SETTINGS.textSize,
    autoVoice: typeof r.autoVoice === 'boolean' ? r.autoVoice : DEFAULT_SETTINGS.autoVoice,
    sound: typeof r.sound === 'boolean' ? r.sound : DEFAULT_SETTINGS.sound,
    music: typeof r.music === 'boolean' ? r.music : DEFAULT_SETTINGS.music,
    ownPace: r.ownPace === true,
    ownPaceClass: r.ownPaceClass === true,
    lessMotion: r.lessMotion === true,
  };
}

/** Aplica los ajustes que no son del juego en sí: tamaño del texto, movimiento y sonido. */
export function applySettings(settings: Settings): void {
  document.documentElement.dataset.text = settings.textSize;
  document.documentElement.dataset.motion = settings.lessMotion ? 'less' : 'full';
  setAudioPrefs(settings);
}

export interface PlayerProgress {
  version: 1;
  locale: Locale;
  coins: number;
  /** Experiencia del personaje. Solo sube; el nivel se calcula a partir de ella (`levelForXp`). */
  xp: number;
  profile: MasteryProfile;
  /** Habilidades por las que ya se ha dado la gema de dominio. */
  gems: string[];
  settings: Settings;
  /** Encuentros por familia de criatura (para retirar el cartel de debilidad). */
  encounters: EncounterCounts;
  /** La prueba de nivel inicial ya se hizo (o se saltó). Solo sale la primera vez. */
  placementDone: boolean;
  /** Criaturas rescatadas (id y fecha). Solo para coleccionar: no da ventaja en el combate. */
  collection: Collection;
  /** Zonas del mapa ya abiertas (ids). Se abren con gemas o nivel, nunca con monedas. */
  zonesOpened: string[];
  /** Tesoros cosméticos recogidos en los cofres de las zonas (ids). No dan ventaja en el combate. */
  treasures: string[];
  /** En qué punto de la historia va (docs/HISTORIA.md). Solo avanza. */
  story: StoryState;
  /** Región del mapa en la que está ahora (puede volver a las ya jugadas). */
  at: string;
  /** Qué pieza lleva el personaje en cada capa (cuerpo, pelo, ropa, accesorio). Solo estética. */
  outfit: Outfit;
  /** Curso escolar (0 = Infantil 5 años, 1–6 = Primaria) o `null` si aún no lo ha dicho. Nunca la edad. */
  grade: number | null;
  /** Tono de la historia: «Brote» (5–8) o «Aventura» (8–12). Solo cambia los textos, nunca las mates. */
  band: Band;
  /** Encargo de un personaje en curso (después del final de la historia), o `null`. */
  quest: Quest | null;
  /** Misiones del día y de la semana: cuánto lleva y cuáles ya dieron su premio. */
  missions: MissionsState | null;
  /** Piezas compradas en la tienda o sacadas del cofre sorpresa (ids). Solo estética. */
  owned: string[];
  /** Día (AAAA-MM-DD, Madrid) del último cofre sorpresa abierto, o `null`. */
  surpriseDay: string | null;
  /** Día (AAAA-MM-DD) en que alcanzó a Brinco por última vez (#180). */
  brincoDay: string | null;
  /** Las dos cuentas de la entrada y si hubo ayuda, para recordarlas al ganar al Borrón. Solo en el aparato. */
  coldOpen: ColdOpenMemory | null;
  /** La escalera de nivel a medias: con Tecla se hacen 3 y sigue en los primeros combates (`placementRest.ts`). */
  placementRest: PlacementRest | null;
  /** Torre del día (#181): solo el piso de hoy (otro día empieza abajo). Sin rachas ni historial. */
  tower: TowerState | null;
  /** Cumbres de la Torre del día (para el siguiente regalo). */
  towerSummits: number;
  /** Cifras de habilidades ya dominadas que lleva hoy (límite diario, #13). */
  coinDay: CoinDay | null;
  /** Criatura rescatada que le acompaña por el mapa y le anima en el combate (solo compañía). */
  companion: Companion | null;
  /** Su casa: muebles comprados y dónde están puestos (solo estética). */
  home: Home;
  /** Salas de una idea que ya ha visto en el mapa (ids, #118). Solo cambia cómo brilla la puerta. */
  roomsSeen: string[];
  /** Salas terminadas (ids): cada una es un trocito de corazón. Solo se ganan resolviendo. */
  roomsDone: string[];
  /** Chispitas perdidas recogidas (`región:número`, #119). */
  sparks: string[];
  /** Mejor marca de la prueba de cada jefe, por región (#136). Repetir nunca la baja. */
  exams: Record<string, ExamBest>;
  /** Ficha de estudio de cada criatura y rango de explorador (#145). Solo se suma. */
  study: StudyState;
  /** Medallas partidas (#146): mitades encontradas, encajadas y premios recogidos. */
  medals: MedalsState;
  /** Por qué eslabón va la cadena de favores (#148). */
  favors: FavorsState;
  /** Llaves y Guardianes ganados de cada castillo (hito 11). Solo se suma: nada se pierde. */
  castles: CastlesState;
  /** Equipo para moverse por el mapa (bambas y bici, ids de `gear.ts`). Solo cambia lo rápido que anda. */
  gear: string[];
  /** Va en bici por el mapa (si tiene). */
  riding: boolean;
  /** Corazones que le quedan (se guardan entre combates y se llenan en casa). `null`: llenos. */
  hearts: number | null;
  /** «A mi ritmo» (#262): la primera mitad de la prueba de un castillo, hecha y guardada. `null`: ninguna. */
  examHalf: ExamHalf | null;
  /** Chispómetro del duelo (casillas y ábaco): nunca baja y pasa al combate siguiente (#212). */
  meter: MeterState;
  /** Saber (#223): mejor marca de habilidades dominadas. Nunca baja; sube el golpe del reto. */
  knowledge: number;
  /** Sabias y sabios de los castillos que ya ha conocido (ids, docs/SABIOS.md): sus cromos del álbum. Solo se suma. */
  scholars: string[];
  /** Mochila: artilugios que lleva puestos (`gadgets.ts`). Lo que tiene sale de lo que ha hecho, no se guarda. */
  backpack: Backpack;
  /** Cuaderno de trucos: combos descubiertos y combates con las dos piezas sin que salga. */
  tricks: TrickBook;
  /** Artilugios (y regalos) que ya se le han enseñado con «¡Has conseguido…!». */
  gadgetsSeen: string[];
  /** Grandes que ya han sido relucientes: el nivel nunca baja aunque baje el dominio. */
  gadgetsShiny: string[];
  /** Pizarra Llena: la tiza del último combate sigue escrita para el siguiente. */
  chalk: boolean;
  /** Ya ha visto el final de 3.º (el Cero, la décima campana y Trotamundos). Si se cierra a medias, vuelve a salir. */
  trotamundos: boolean;
  /**
   * Lo que le quedaba al jefe de una región la última vez que se escapó (debate del 15 dic): la siguiente
   * vez sigue desde ahí en vez de empezar de cero. Se borra al ganarle.
   */
  bossLeft: BossLeft | null;
  /** Golpes parados con el Escudo (hasta 3): mientras no llega a 3, el Escudo brilla cuando la criatura avisa (15 dic). */
  shieldParries: number;
  /** Postas de Uni encendidas (`región:barrio`, #235). Solo se suman. */
  posts: string[];
  /** Atajos con sello abiertos (#237). Solo se suman. */
  shortcuts: string[];
  /** Secretos escondidos encontrados (#238). Solo se suman. */
  hidden: string[];
  /** Versión del mapa que ya conoce (#252, `mapNews.ts`): si es de antes del mapa grande, Uni avisa una vez. */
  mapVersion: number;
}

const STORAGE_KEY = 'kalku:progress';

export function defaultProgress(): PlayerProgress {
  return {
    version: 1,
    locale: 'es',
    coins: 0,
    xp: 0,
    profile: createProfile(),
    gems: [],
    settings: { ...DEFAULT_SETTINGS },
    encounters: {},
    placementDone: false,
    collection: [],
    zonesOpened: [],
    treasures: [],
    story: { ...NEW_STORY, crystals: [] },
    at: FIRST_REGION,
    outfit: { ...DEFAULT_OUTFIT },
    grade: null,
    band: 'young',
    quest: null,
    missions: null,
    owned: [],
    surpriseDay: null,
    brincoDay: null,
    coldOpen: null,
    placementRest: null,
    tower: null,
    towerSummits: 0,
    coinDay: null,
    companion: null,
    home: DEFAULT_HOME,
    roomsSeen: [],
    roomsDone: [],
    sparks: [],
    posts: [],
    shortcuts: [],
    hidden: [],
    // Quien empieza ya conoce el mapa grande: no hay nada que avisar (#252).
    mapVersion: MAP_VERSION,
    exams: {},
    study: NEW_STUDY,
    medals: NEW_MEDALS,
    favors: NEW_FAVORS,
    castles: {},
    gear: [],
    riding: false,
    hearts: null,
    examHalf: null,
    meter: { sparks: 0, reserve: 0 },
    knowledge: 0,
    scholars: [],
    backpack: { big: [], small: [] },
    tricks: NEW_TRICK_BOOK,
    gadgetsSeen: [],
    gadgetsShiny: [],
    chalk: false,
    trotamundos: false,
    shieldParries: 0,
    bossLeft: null,
  };
}

/** Lista de textos guardada, sin repetir (lo que no sea texto se descarta). */
function parseIds(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string'))] : [];
}

/** Valida datos de fuera (localStorage o servidor): completa lo que falte e ignora lo inválido. */
export function parseProgress(raw: unknown): PlayerProgress {
  if (typeof raw !== 'object' || raw === null) return defaultProgress();
  const parsed = raw as Partial<PlayerProgress>;
  if (parsed.version !== 1) return defaultProgress();
  // Añade habilidades nuevas que no existían cuando se guardó.
  const profile = { ...createProfile(), ...(typeof parsed.profile === 'object' ? parsed.profile : {}) };
  for (const id of SKILL_IDS) profile[id] = sanitizeSkill(profile[id]);
  // Datos guardados a mano o corruptos: solo se aceptan textos.
  const gems = Array.isArray(parsed.gems) ? parsed.gems.filter((g): g is string => typeof g === 'string') : [];
  const locale: Locale = parsed.locale === 'ca' ? 'ca' : 'es';
  // Un guardado antiguo con intentos cuenta como hecho: no se molesta a quien ya juega.
  const placementDone = typeof parsed.placementDone === 'boolean' ? parsed.placementDone : hasAttempts(profile);
  const coins = typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, parsed.coins) : 0;
  // Quien ya jugaba antes de la historia empieza en su primer combate guiado, sin prólogo a la fuerza.
  const storyFallback = placementDone ? { step: stepIndex('first-rescue'), count: 0, crystals: [] } : NEW_STORY;
  const story = parseStory(parsed.story, storyFallback);
  const owned = parseOwned(parsed.owned);
  const collection = parseCollection(parsed.collection);
  const favors = parseFavors(parsed.favors, story);
  // El árbol de los favores solo se tiene con la cadena terminada (#148).
  const treasures = parseTreasures(parsed.treasures).filter((id) => id !== FAVORS_TREASURE.id || favorsComplete(favors));
  const xp = sanitizeXp(parsed.xp);
  // Solo se lleva puesto lo que se tiene (un guardado tocado a mano no se pone lo que no ha ganado).
  const outfit = ownedOutfit(parseOutfit(parsed.outfit), { owned, treasures, gems, xp }, DEFAULT_OUTFIT);
  const band: Band = parsed.band === 'older' ? 'older' : 'young';
  const castles = withCastlesSoFar(parseCastles(parsed.castles), story);
  const study = parseStudy(parsed.study);
  const medals = parseMedals(parsed.medals);
  // Los artilugios salen de lo que ya ha hecho (castillos, revanchas, secretos, álbum, medallas, fichas): solo se lleva lo que se tiene.
  const gadgets = gadgetsOwned({ castles, treasures, collection, study, medals });
  // La Bici de Bruno es el regalo de la Torre de las Restas (guion de 3.º): quien ya la ganó la tiene.
  const gear = withGiftedGear(parseGear(parsed.gear), (id) => castleProgress(castles, id).won);
  const backpack = parseBackpack(parsed.backpack, gadgets, backpackSlots(band, castles));
  // Con la Bola de ábaco puesta cabe una bola más en la reserva.
  const meter = parseMeter(parsed.meter, band, backpack.small.includes('bola-abaco') ? 1 : 0);
  return { ...defaultProgress(), ...parsed, locale, coins, xp, profile, gems, settings: parseSettings(parsed.settings), placementDone, encounters: parseEncounters(parsed.encounters), collection, zonesOpened: [...new Set([...parseZonesOpened(parsed.zonesOpened), ...zonesOpenedSoFar(story)])], treasures, story, at: parseAt(parsed.at, story), outfit, grade: parseGrade(parsed.grade), band, quest: parseQuest(parsed.quest), missions: parseMissions(parsed.missions), owned, surpriseDay: parseSurpriseDay(parsed.surpriseDay), brincoDay: parseSurpriseDay(parsed.brincoDay), coldOpen: parseColdOpenMemory(parsed.coldOpen), placementRest: parsePlacementRest(parsed.placementRest), tower: parseTower(parsed.tower), towerSummits: parseSummits(parsed.towerSummits), coinDay: parseCoinDay(parsed.coinDay), companion: parseCompanion(parsed.companion, collection), home: parseHome(parsed.home, { owned, treasures, gems, xp }), roomsSeen: parseRoomIds(parsed.roomsSeen), roomsDone: parseRoomIds(parsed.roomsDone), sparks: parseSparkIds(parsed.sparks), exams: parseExamBests(parsed.exams), study, medals, favors, castles, gear, riding: parsed.riding === true, hearts: parseSavedHearts(parsed.hearts) ?? null, examHalf: parseExamHalf(parsed.examHalf), meter, knowledge: knowledgeLevel(parseKnowledge(parsed.knowledge), profile), backpack, tricks: parseTrickBook(parsed.tricks), gadgetsSeen: parseIds(parsed.gadgetsSeen), gadgetsShiny: parseIds(parsed.gadgetsShiny).filter((id) => gadgets.includes(id as never)), chalk: parsed.chalk === true, trotamundos: parsed.trotamundos === true, shieldParries: parseShieldParries(parsed.shieldParries), bossLeft: parseBossLeft(parsed.bossLeft), scholars: parseScholarsMet(parsed.scholars), posts: parseIds(parsed.posts), shortcuts: parseShortcuts(parsed.shortcuts), hidden: parseHidden(parsed.hidden), mapVersion: parseMapVersion(parsed.mapVersion) };
}

function parseGrade(raw: unknown): number | null {
  return typeof raw === 'number' && (GRADES as readonly number[]).includes(raw) ? raw : null;
}

/** Dominio entre 0 y 100, intentos enteros ≥ 0 y aciertos ≤ intentos (lo mismo que exige la base de datos). */
function sanitizeSkill(raw: unknown): SkillProgress {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const attempts = Math.max(0, Math.floor(num(r.attempts)));
  const correct = Math.min(attempts, Math.max(0, Math.floor(num(r.correct))));
  return { mastery: Math.min(100, Math.max(0, num(r.mastery))), attempts, correct };
}

export function hasAttempts(profile: MasteryProfile): boolean {
  return SKILL_IDS.some((id) => profile[id].attempts > 0);
}

/** Guardado local, sin pasar por el servidor. Devuelve `null` si no hay nada guardado. */
export function loadLocalProgress(): PlayerProgress | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseProgress(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function loadProgress(): PlayerProgress {
  return loadLocalProgress() ?? defaultProgress();
}

/** Lo que se sube a `children.extra`: todo menos el dominio, que va en `progress`. Sin datos personales. */
export interface ExtraData {
  locale: Locale;
  coins: number;
  xp: number;
  gems: string[];
  settings: Settings;
  encounters: EncounterCounts;
  placementDone: boolean;
  collection: Collection;
  zonesOpened: string[];
  treasures: string[];
  /** Con el id del paso (#196): si la región cambia de pasos, el guardado sigue sabiendo dónde iba. */
  story: SavedStory;
  at: string;
  outfit: Outfit;
  grade: number | null;
  band: Band;
  quest: Quest | null;
  missions: MissionsState | null;
  owned: string[];
  surpriseDay: string | null;
  /** Día (AAAA-MM-DD) en que alcanzó a Brinco por última vez (#180). */
  brincoDay: string | null;
  tower: TowerState | null;
  towerSummits: number;
  coinDay: CoinDay | null;
  companion: Companion | null;
  home: Home;
  roomsSeen: string[];
  roomsDone: string[];
  sparks: string[];
  exams: Record<string, ExamBest>;
  study: StudyState;
  medals: MedalsState;
  favors: FavorsState;
  castles: CastlesState;
  gear: string[];
  riding: boolean;
  hearts: number | null;
  examHalf: ExamHalf | null;
  meter: MeterState;
  knowledge: number;
  scholars: string[];
  backpack: Backpack;
  tricks: TrickBook;
  gadgetsSeen: string[];
  gadgetsShiny: string[];
  chalk: boolean;
  trotamundos: boolean;
  shieldParries: number;
  bossLeft: BossLeft | null;
  posts: string[];
  shortcuts: string[];
  hidden: string[];
  mapVersion: number;
}

export interface ProgressRow {
  skill: SkillId;
  mastery: number;
  attempts: number;
  correct: number;
}

/** Cumbres de la torre: un entero de 0 a 9999. */
function parseSummits(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.min(9999, Math.max(0, Math.floor(raw))) : 0;
}

export function toServerRows(progress: PlayerProgress): { extra: ExtraData; rows: ProgressRow[] } {
  // El recuerdo de la entrada no se sube: se queda en el aparato (remates de la entrada, 14 dic). Al bajar del servidor sale la frase sin números.
  const { profile, version: _version, coldOpen: _coldOpen, ...rest } = progress;
  const rows = SKILL_IDS.map((skill) => ({ skill, ...sanitizeSkill(profile[skill]) }));
  return { extra: { ...rest, story: serializeStory(progress.story) }, rows };
}

/** Inversa de `toServerRows`. Ignora habilidades desconocidas y datos corruptos. */
export function fromServerRows(extra: unknown, rows: readonly { skill: string; mastery: unknown; attempts: unknown; correct: unknown }[]): PlayerProgress {
  const profile = createProfile();
  for (const row of rows) {
    if ((SKILL_IDS as readonly string[]).includes(row.skill)) {
      // La base devuelve `numeric` como número o como texto según el cliente.
      profile[row.skill as SkillId] = sanitizeSkill({ mastery: Number(row.mastery), attempts: Number(row.attempts), correct: Number(row.correct) });
    }
  }
  const e = typeof extra === 'object' && extra !== null && !Array.isArray(extra) ? extra : {};
  return parseProgress({ ...e, version: 1, profile });
}

type SaveListener = (progress: PlayerProgress) => void;
let saveListener: SaveListener | undefined;

/** `sync` se registra aquí para enterarse de cada guardado sin que este fichero dependa de él. */
export function onProgressSaved(listener: SaveListener | undefined): void {
  saveListener = listener;
}

/** Guarda la copia local (también tras bajar del servidor, para jugar sin conexión). */
export function writeLocalProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...progress, story: serializeStory(progress.story) }));
  } catch {
    // Modo privado o almacenamiento lleno: el juego sigue, solo no guarda.
  }
}

export function saveProgress(progress: PlayerProgress): void {
  writeLocalProgress(progress);
  saveListener?.(progress);
}

/**
 * Subir de nivel fuera del combate (puzles, salas, acertijos, cofre, encargos)
 * cura 1 corazón al momento, sin tope y sin pasar del máximo con los trocitos (acta
 * del Guardián, 10 dic, tema 3; `levelUpHeal`). Lo guarda y dice si ha curado,
 * para enseñar «+1 corazón» con la celebración del nivel.
 */
export function healOnLevelUp(progress: PlayerProgress): boolean {
  const now = startHearts(progress.band, progress.hearts ?? undefined, extraHearts(heartPieces(progress.roomsDone)));
  const out = levelUpHeal(now, 0, { boss: false, exam: false, world: true });
  if (out.healed === 0) return false;
  progress.hearts = out.state.hearts;
  saveProgress(progress);
  return true;
}

/**
 * El servidor corrige y manda: pone el dominio que él calculó en la copia local y en
 * el progreso en memoria de la escena. No toca monedas ni nada más, y no se sube
 * (el dominio solo lo escribe el servidor).
 */
export function applyServerSkills(progress: PlayerProgress, skills: Partial<Record<SkillId, SkillProgress>>): void {
  const stored = loadProgress();
  for (const skill of SKILL_IDS) {
    const server = skills[skill];
    if (!server) continue;
    stored.profile[skill] = { ...server };
    progress.profile[skill] = { ...server };
  }
  writeLocalProgress(stored);
}

/** Guarda un atajo con sello abierto (#237). Solo se suma: lo abierto sigue abierto. */
export function openShortcutSaved(id: string): void {
  const progress = loadProgress();
  if (progress.shortcuts.includes(id)) return;
  progress.shortcuts = [...progress.shortcuts, id];
  saveProgress(progress);
}

/** Guarda un secreto escondido encontrado (#238) y suma las Cifras de su cofre. Devuelve false si ya estaba. */
export function findHiddenSaved(id: string, coins: number): boolean {
  const progress = loadProgress();
  if (progress.hidden.includes(id)) return false;
  progress.hidden = [...progress.hidden, id];
  progress.coins += coins;
  saveProgress(progress);
  return true;
}

/** Apunta que ya ha visto el aviso «¡El mapa ha crecido!» (#252): no vuelve a salir. No toca nada más. */
export function markMapNewsSeen(): void {
  const progress = loadProgress();
  if (progress.mapVersion >= MAP_VERSION) return;
  progress.mapVersion = MAP_VERSION;
  saveProgress(progress);
}

/** Golpes parados con el Escudo que se recuerdan: de 0 a 3 (más no hace falta). */
export const SHIELD_LEARNED = 3;

function parseShieldParries(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(SHIELD_LEARNED, Math.floor(raw))) : 0;
}

/** El jefe de una región a medias: su fase (0 o 1) y la vida que le quedaba en ella. */
export interface BossLeft {
  region: string;
  phase: number;
  hp: number;
}

function parseBossLeft(raw: unknown): BossLeft | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { region, phase, hp } = raw as Record<string, unknown>;
  if (typeof region !== 'string' || typeof phase !== 'number' || typeof hp !== 'number') return null;
  if (!Number.isFinite(phase) || !Number.isFinite(hp) || hp < 1) return null;
  return { region, phase: Math.max(0, Math.floor(phase)), hp: Math.floor(hp) };
}
