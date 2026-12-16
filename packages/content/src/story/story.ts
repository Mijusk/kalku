import type { Localized, PickLook } from '@kalku/exercises';
import { getCastle } from '../castles.js';
import { FIRST_REGION, REGION_STORIES, regionIndex, regionStory, type Anchor, type RegionStory } from './regions.js';
import { CHARACTERS, SCENES, type CharacterId, type SceneId } from './scenes.js';
import { END_STEP, LEGACY_STEPS, STEP_RENAMES, type LegacyStep } from './stepIds.js';

/**
 * La historia de Pradera Uno como una lista de pasos (guion en docs/HISTORIA.md).
 * El estado del niño es solo en qué paso va, un contador y unas marcas: todo
 * lo demás sale de estos datos. Las funciones son puras y no mutan nada.
 *
 * Reglas que se cumplen aquí (y tienen test):
 * - Solo se avanza acertando (ganando combates, resolviendo acertijos) o hablando.
 * - Perder un combate no es un evento: nunca hace retroceder la historia.
 * - Ningún paso se cumple con monedas.
 */

export type StepKind =
  /** Viñetas del principio. */
  | 'prologue'
  /** Crear el personaje. */
  | 'create'
  /** Entrenamiento con la abuela (la prueba de nivel). */
  | 'training'
  /** Primer combate guiado. */
  | 'firstRescue'
  /** Ir a hablar con alguien. */
  | 'talk'
  /** Ganar combates en la pradera; cada uno da un objeto (tablón). */
  | 'collect'
  /** Ganar el combate de cada cristal de la cueva. */
  | 'crystals'
  /** Resolver acertijos con el guardián. */
  | 'riddles'
  /**
   * Hacer el puzle de la herramienta de la región en cada sitio del mapa
   * (`RegionStory.stoneSpots`): subir con las botas en los Montes, repartir con
   * la cesta en las compuertas del Lago (`RegionStory.tool`).
   */
  | 'stones'
  /**
   * Puzle de varias soluciones (#197) con quien lo pide (`npc`): los huecos del
   * puente de Bruno, el hambre de Trufa… Cada uno resuelto cuenta uno; el último, con giro.
   */
  | 'pick'
  /** Ganar al Guardián del castillo (`castle`, ver `castles.ts`): llaves, trono y prueba. */
  | 'castle'
  /** El jefe final. */
  | 'boss';

/** Id de un paso, único dentro de su región (por ejemplo «meet-bruno»). */
export type StepId = string;

export interface ChapterInfo {
  chapter: number;
  title: Localized;
}

export type ItemId = 'plank' | 'crystal' | 'rune' | 'acorn' | 'lantern' | 'spring' | 'ledge' | 'reed' | 'sluice' | 'bramble' | 'grain' | 'label' | 'crate' | 'map-piece' | 'broken-tile' | 'shell' | 'sky-count' | 'fog-bank' | 'kite';

export interface StoryStep {
  id: StepId;
  /** Capítulo (1–5). Al pasar al siguiente, el pueblo recupera color. */
  chapter: number;
  kind: StepKind;
  /** Con quién hay que hablar (pasos `talk`) o quién da la misión. */
  npc?: CharacterId;
  /** Diálogo que pone en marcha el paso; lo enseña la pantalla de ese paso (prólogo, entrenamiento, jefe…). */
  intro?: SceneId;
  /** Diálogo que sale al cumplir el paso. */
  outro?: SceneId;
  /** Cuántas veces hay que cumplirlo (tablones, cristales, acertijos). */
  count?: number;
  item?: ItemId;
  /** Zona del mapa que se abre al cumplir el paso (`ZONES`). */
  opensZone?: string;
  /** Solo en pasos `pick`: cómo se ve el puzle (tablones, zarzas, sacos…). */
  look?: PickLook;
  /** Solo en pasos `castle`: el castillo (`CASTLES`). */
  castle?: string;
  /**
   * Diálogos a mitad del paso: al llegar el contador a `at` (por ejemplo, el
   * Tachón que se cae al agua en el tercer hueco del puente).
   */
  beats?: readonly { at: number; scene: SceneId }[];
  /**
   * Para quién es la misión (la primera de las cuatro preguntas, docs/MISIONES-3.md).
   * Obligatorio en las misiones de ayudar a alguien (`HELP_KINDS`): la tarjeta
   * de misión lo enseña («Olma», con su retrato) y, al tocarla, repite `why`.
   */
  helps?: CharacterId;
  /**
   * La escena que cuenta quién lo necesita y por qué. Sale al empezar la
   * misión (si no acaba de salir como final del paso anterior) y se puede
   * volver a oír desde la tarjeta.
   */
  why?: SceneId;
  /** Lo que pone la tarjeta de misión. */
  objective: Localized;
}

/** Misiones de ayudar a alguien: tienen que decir para quién son y por qué (`helps` y `why`). */
export const HELP_KINDS: ReadonlySet<StepKind> = new Set<StepKind>(['pick', 'collect', 'crystals', 'stones']);

/** Nombre de los objetos de las misiones (para «¡Has encontrado un tablón!»). */
export const ITEMS: Readonly<Record<ItemId, { one: Localized; found: Localized }>> = {
  plank: { one: { es: 'Tablón', ca: 'Tauló' }, found: { es: '¡Has recuperado un tablón!', ca: 'Has recuperat un tauló!' } },
  crystal: { one: { es: 'Cristal', ca: 'Cristall' }, found: { es: '¡Cristal encendido!', ca: 'Cristall encès!' } },
  rune: { one: { es: 'Acertijo', ca: 'Endevinalla' }, found: { es: '¡Acertijo resuelto!', ca: 'Endevinalla resolta!' } },
  acorn: { one: { es: 'Bellota', ca: 'Gla' }, found: { es: '¡Has encontrado una bellota!', ca: 'Has trobat un gla!' } },
  lantern: { one: { es: 'Farolillo', ca: 'Fanalet' }, found: { es: '¡Farolillo encendido!', ca: 'Fanalet encès!' } },
  spring: { one: { es: 'Muelle', ca: 'Molla' }, found: { es: '¡Has encontrado un muelle!', ca: 'Has trobat una molla!' } },
  ledge: { one: { es: 'Salto de piedra', ca: 'Salt de pedra' }, found: { es: '¡Has subido un salto de piedra!', ca: 'Has pujat un salt de pedra!' } },
  reed: { one: { es: 'Mimbre', ca: 'Vim' }, found: { es: '¡Has encontrado un mimbre!', ca: 'Has trobat un vim!' } },
  sluice: { one: { es: 'Compuerta', ca: 'Comporta' }, found: { es: '¡Compuerta abierta!', ca: 'Comporta oberta!' } },
  bramble: { one: { es: 'Capa de zarzas', ca: "Capa d'esbarzers" }, found: { es: '¡Trufa se ha comido una capa de zarzas!', ca: "La Trufa s'ha menjat una capa d'esbarzers!" } },
  grain: { one: { es: 'Saco de trigo', ca: 'Sac de blat' }, found: { es: '¡Has recuperado un saco de trigo!', ca: 'Has recuperat un sac de blat!' } },
  label: { one: { es: 'Etiqueta', ca: 'Etiqueta' }, found: { es: '¡Has recuperado una etiqueta!', ca: 'Has recuperat una etiqueta!' } },
  crate: { one: { es: 'Caja de tela', ca: 'Caixa de tela' }, found: { es: '¡Caja pesada y apartada!', ca: 'Caixa pesada i apartada!' } },
  'map-piece': { one: { es: 'Trozo del mapa', ca: 'Tros del mapa' }, found: { es: '¡Has encontrado un trozo del mapa!', ca: 'Has trobat un tros del mapa!' } },
  'broken-tile': { one: { es: 'Losa rota', ca: 'Llosa trencada' }, found: { es: '¡Losa completa: ya se puede pisar!', ca: 'Llosa completa: ja es pot trepitjar!' } },
  shell: { one: { es: 'Caracola', ca: 'Cargola' }, found: { es: '¡La caracola brilla!', ca: 'La cargola brilla!' } },
  'sky-count': { one: { es: 'Noche contada', ca: 'Nit comptada' }, found: { es: '¡Noche contada: un palito más en la libreta!', ca: 'Nit comptada: un bastonet més a la llibreta!' } },
  'fog-bank': { one: { es: 'Banco de niebla', ca: 'Banc de boira' }, found: { es: '¡La niebla se va: ya se ve el camino!', ca: 'La boira se’n va: ja es veu el camí!' } },
  kite: { one: { es: 'Cometa', ca: 'Estel' }, found: { es: '¡La cometa sube!', ca: 'L’estel puja!' } },
};

/** Pasos en los que importa cuál de los sitios del mapa se ha hecho (luces o saltos de piedra), no solo cuántos. */
const MARKED_STEPS: ReadonlySet<StepKind> = new Set<StepKind>(['crystals', 'stones']);

/** ¿Apunta el paso qué sitios se han hecho (en `crystals`)? Luces, saltos de piedra y el escudo del jefe. */
function marksSpots(step: StoryStep | undefined, region: string | undefined): boolean {
  if (!step) return false;
  return MARKED_STEPS.has(step.kind) || (step.kind === 'boss' && regionStory(region).boss.shield !== undefined);
}

/** En qué va el niño. `step` = índice en los pasos de su región; igual a su longitud = historia terminada. */
export interface StoryState {
  /** Región de la historia (`REGION_STORIES`). Sin ella, la primera (guardados del hito 3). */
  region?: string;
  step: number;
  /** Cuántas veces se ha cumplido el paso actual (tablones, cristales, acertijos). */
  count: number;
  /** Sitios ya hechos en un paso `crystals` (luces encendidas) o `stones` (saltos subidos): sus índices. */
  crystals: number[];
}

export const NEW_STORY: StoryState = { region: FIRST_REGION, step: 0, count: 0, crystals: [] };

/** Pasos de la región en la que va el niño. */
export function stepsOf(state: StoryState): readonly StoryStep[] {
  return regionStory(state.region).steps;
}

export type StoryEvent =
  | { type: 'prologueSeen' }
  | { type: 'created' }
  | { type: 'trained' }
  | { type: 'battleWon'; where: 'wild' | 'crystal' | 'boss'; crystal?: number }
  | { type: 'talked'; npc: CharacterId }
  | { type: 'riddleSolved' }
  /** Subido con las botas el salto de piedra `spot` del mapa. */
  | { type: 'stonesClimbed'; spot: number }
  /** Rota la parte `part` del escudo del jefe (#141): no termina el paso, solo se apunta. */
  | { type: 'shieldBroken'; part: number }
  /** Resuelto un puzle de varias soluciones del paso `pick` (un hueco del puente, una capa de zarzas). */
  | { type: 'picked' }
  /** Ganado el Guardián del castillo `castle`. */
  | { type: 'castleWon'; castle: string };

/** Lo que pasa al aplicar un evento, para que el juego lo enseñe. */
export interface StoryOutcome {
  state: StoryState;
  /** Si ha cambiado algo. */
  changed: boolean;
  /** Diálogo que hay que enseñar ahora (el final del paso o el principio del siguiente). */
  scenes: SceneId[];
  /** Objeto conseguido y cuántos van. */
  item?: { id: ItemId; have: number; need: number };
  /** Capítulo terminado (el pueblo recupera color). */
  chapterDone?: number;
  /** Zona que se abre ahora. */
  zoneOpened?: string;
  /** Se ha terminado la historia. */
  finished?: boolean;
}

export function currentStep(state: StoryState): StoryStep | undefined {
  return stepsOf(state)[state.step];
}

export function isStoryDone(state: StoryState): boolean {
  return state.step >= stepsOf(state).length;
}

/** Capítulos ya terminados (0–5): cuánto color ha recuperado el pueblo. */
export function chaptersDone(state: StoryState): number {
  const step = currentStep(state);
  if (!step) return regionStory(state.region).chapters.length;
  return step.chapter - 1;
}

/** Zonas que la historia ya ha abierto. */
export function zonesOpenedByStory(state: StoryState): string[] {
  const steps = stepsOf(state);
  return steps.slice(0, Math.min(state.step, steps.length))
    .map((s) => s.opensZone)
    .filter((z): z is string => z !== undefined);
}

/**
 * Todas las zonas que la historia ya ha abierto, también las de las regiones
 * terminadas. Al leer un guardado se suman a las apuntadas: si un paso cambia
 * de sitio (#196), nunca se queda cerrada una zona que ya tocaba tener abierta.
 */
export function zonesOpenedSoFar(state: StoryState): string[] {
  const here = regionIndex(regionStory(state.region).id);
  const before = REGION_STORIES.slice(0, Math.max(0, here)).flatMap((r) => r.steps.map((s) => s.opensZone));
  return [...new Set([...before.filter((z): z is string => z !== undefined), ...zonesOpenedByStory(state)])];
}

function matches(step: StoryStep, event: StoryEvent, state: StoryState): boolean {
  switch (step.kind) {
    case 'prologue':
      return event.type === 'prologueSeen';
    case 'create':
      return event.type === 'created';
    case 'training':
      return event.type === 'trained';
    case 'firstRescue':
      return event.type === 'battleWon' && event.where === 'wild';
    case 'talk':
      return event.type === 'talked' && event.npc === step.npc;
    case 'collect':
      return event.type === 'battleWon' && event.where === 'wild';
    case 'crystals':
      return (
        event.type === 'battleWon' &&
        event.where === 'crystal' &&
        event.crystal !== undefined &&
        Number.isInteger(event.crystal) &&
        event.crystal >= 0 &&
        event.crystal < (step.count ?? 0) &&
        !state.crystals.includes(event.crystal)
      );
    case 'riddles':
      return event.type === 'riddleSolved';
    case 'stones':
      return (
        event.type === 'stonesClimbed' &&
        Number.isInteger(event.spot) &&
        event.spot >= 0 &&
        event.spot < (step.count ?? 0) &&
        !state.crystals.includes(event.spot)
      );
    case 'pick':
      return event.type === 'picked';
    case 'castle':
      return event.type === 'castleWon' && event.castle === step.castle;
    case 'boss':
      // Con escudo, primero hay que romperlo (#141).
      return event.type === 'battleWon' && event.where === 'boss' && shieldLeft(state) === 0;
  }
}

/** Partes del escudo del jefe que quedan por romper (0 si no hay escudo o no toca el jefe). */
export function shieldLeft(state: StoryState): number {
  const shield = regionStory(state.region).boss.shield;
  if (!shield || currentStep(state)?.kind !== 'boss') return 0;
  return Math.max(0, shield.parts - state.crystals.length);
}

/** Rompe una parte del escudo: se apunta y, si queda otra, sale el diálogo de la grieta. */
function breakShield(state: StoryState, part: number): StoryOutcome {
  const shield = regionStory(state.region).boss.shield;
  const unchanged = { state, changed: false, scenes: [] };
  if (!shield || currentStep(state)?.kind !== 'boss') return unchanged;
  if (!Number.isInteger(part) || part < 0 || part >= shield.parts || state.crystals.includes(part)) return unchanged;
  const crystals = [...state.crystals, part];
  return { state: { ...withRegion(state), step: state.step, count: state.count, crystals }, changed: true, scenes: crystals.length < shield.parts ? [shield.crack] : [] };
}

/**
 * Aplica un evento a la historia. Si el evento no toca al paso actual, no
 * cambia nada (por ejemplo, hablar con Lina cuando toca Bruno). No muta `state`.
 */
export function advanceStory(state: StoryState, event: StoryEvent): StoryOutcome {
  if (event.type === 'shieldBroken') return breakShield(state, event.part);
  const step = currentStep(state);
  if (!step || !matches(step, event, state)) return { state, changed: false, scenes: [] };

  const need = step.count ?? 1;
  const have = state.count + 1;
  const spot = event.type === 'battleWon' ? event.crystal : event.type === 'stonesClimbed' ? event.spot : undefined;
  const crystals = spot !== undefined && MARKED_STEPS.has(step.kind) ? [...state.crystals, spot] : state.crystals;
  const item = step.item ? { id: step.item, have, need } : undefined;

  const beats = (step.beats ?? []).filter((b) => b.at === have).map((b) => b.scene);
  if (have < need) {
    return { state: { ...withRegion(state), step: state.step, count: have, crystals }, changed: true, scenes: beats, ...(item ? { item } : {}) };
  }

  // Paso cumplido: se pasa al siguiente.
  const nextIndex = state.step + 1;
  const next = stepsOf(state)[nextIndex];
  const scenes: SceneId[] = [...beats];
  if (step.outro) scenes.push(step.outro);
  // La misión que empieza cuenta para quién es, si no lo acaba de contar el final de este paso.
  if (next?.why && !scenes.includes(next.why)) scenes.push(next.why);
  const outcome: StoryOutcome = {
    state: { ...withRegion(state), step: nextIndex, count: 0, crystals: marksSpots(next, state.region) ? [] : crystals },
    changed: true,
    scenes,
    ...(item ? { item } : {}),
  };
  if (!next || next.chapter > step.chapter) outcome.chapterDone = step.chapter;
  if (step.opensZone) outcome.zoneOpened = step.opensZone;
  if (!next) outcome.finished = true;
  return outcome;
}

/** Para quién es la misión actual y la escena que lo cuenta (para la tarjeta de misión). */
export function missionHelper(state: StoryState): { who: CharacterId; why: SceneId } | undefined {
  const step = currentStep(state);
  if (!step?.helps || !step.why) return undefined;
  return { who: step.helps, why: step.why };
}

/** Texto de la tarjeta de misión: objetivo y, si hay contador, «1/3». */
export function objectiveText(state: StoryState, locale: 'es' | 'ca'): { title: string; counter?: string; chapter: number } | undefined {
  const step = currentStep(state);
  if (!step) return undefined;
  const counter = step.count ? `${MARKED_STEPS.has(step.kind) ? state.crystals.length : state.count}/${step.count}` : undefined;
  return { title: step.objective[locale], chapter: step.chapter, ...(counter ? { counter } : {}) };
}

/** La región del estado, con la primera si es un guardado antiguo. */
function withRegion(state: StoryState): { region: string } {
  return { region: regionStory(state.region).id };
}

/** Lo que se guarda de la historia: el estado y, además, el id del paso (#196). */
export type SavedStory = StoryState & { stepId: StepId };

/**
 * El estado tal como se guarda: con el id del paso (o `end` si la región está
 * terminada). Así, si una región cambia de pasos, el guardado sigue sabiendo
 * dónde iba el niño. Se llama en cada guardado (local y en el servidor).
 */
export function serializeStory(state: StoryState): SavedStory {
  const region = regionStory(state.region);
  const step = region.steps[state.step];
  return { region: region.id, step: state.step, count: state.count, crystals: [...state.crystals], stepId: step ? step.id : END_STEP };
}

/** Dónde cae ahora un paso guardado por su id: su posición, si ha cambiado de sitio y cuánto se lleva hecho. */
interface ResolvedStep {
  index: number;
  /** El paso guardado ya no existe tal cual: se reinicia lo hecho dentro de él (salvo `count`). */
  moved: boolean;
  count?: number | 'keep';
}

function resolveId(region: RegionStory, id: StepId, renames: Readonly<Record<StepId, LegacyStep>> | undefined): ResolvedStep | undefined {
  if (id === END_STEP) return { index: region.steps.length, moved: false };
  const here = region.steps.findIndex((s) => s.id === id);
  if (here >= 0) return { index: here, moved: false };
  const renamed = renames?.[id];
  if (!renamed?.to) return undefined;
  const index = region.steps.findIndex((s) => s.id === renamed.to);
  return index >= 0 ? { index, moved: true, ...(renamed.count !== undefined ? { count: renamed.count } : {}) } : undefined;
}

/**
 * Paso de un guardado: por su id si lo lleva; si no (guardados de antes del
 * hito 11), por su número en la lista de pasos de entonces (`LEGACY_STEPS`).
 */
function resolveSaved(region: RegionStory, r: Record<string, unknown>): ResolvedStep | undefined {
  if (typeof r.stepId === 'string') return resolveId(region, r.stepId, STEP_RENAMES[region.id]);
  if (typeof r.step !== 'number' || !Number.isInteger(r.step)) return undefined;
  const legacy = LEGACY_STEPS[region.id];
  if (!legacy) return { index: Math.min(Math.max(0, r.step), region.steps.length), moved: false };
  if (r.step >= legacy.length) return { index: region.steps.length, moved: false };
  const old = legacy[Math.max(0, r.step)];
  if (!old) return undefined;
  const target = old.to ?? old.id;
  const index = region.steps.findIndex((s) => s.id === target);
  if (index < 0) return undefined;
  return { index, moved: old.to !== undefined, ...(old.count !== undefined ? { count: old.count } : {}) };
}

/** Lee el estado guardado. Lo que no sea válido vuelve al principio o se corrige. */
export function parseStory(raw: unknown, fallback: StoryState = NEW_STORY): StoryState {
  if (typeof raw !== 'object' || raw === null) return { ...withRegion(fallback), step: fallback.step, count: fallback.count, crystals: [...fallback.crystals] };
  const r = raw as Record<string, unknown>;
  // Guardados del hito 3: sin región, son de Pradera Uno.
  const region = regionStory(typeof r.region === 'string' ? r.region : undefined);
  const steps = region.steps;
  const resolved = resolveSaved(region, r);
  // Un id desconocido (guardado tocado a mano): lo más parecido es su número, dentro de los límites.
  const numeric = typeof r.step === 'number' && Number.isInteger(r.step) ? Math.min(Math.max(0, r.step), steps.length) : fallback.step;
  const step = resolved ? resolved.index : numeric;
  const current = steps[step];
  const max = current?.count ?? 1;
  const savedCount = typeof r.count === 'number' && Number.isInteger(r.count) ? r.count : 0;
  const wanted = !resolved?.moved ? savedCount : resolved.count === 'keep' ? savedCount : (resolved.count ?? 0);
  const count = Math.min(Math.max(0, wanted), Math.max(0, max - 1));
  // En el escudo del jefe se pueden tener todas las partes rotas (falta el combate); en lo demás, una menos que el total.
  const shield = current?.kind === 'boss' ? region.boss.shield : undefined;
  const spots = shield ? shield.parts : max;
  const keep = shield ? spots : max - 1;
  const crystals =
    !resolved?.moved && marksSpots(current, region.id) && Array.isArray(r.crystals)
      ? [...new Set(r.crystals.filter((c): c is number => typeof c === 'number' && Number.isInteger(c) && c >= 0 && c < spots))].slice(0, keep)
      : [];
  return { region: region.id, step, count, crystals };
}

/** Índice de un paso por su id en una región (para empezar a mitad, en pruebas o al migrar guardados antiguos). */
export function stepIndex(id: StepId, region: string = FIRST_REGION): number {
  return regionStory(region).steps.findIndex((s) => s.id === id);
}

/**
 * La historia vista desde la región `at` del mapa: la región de la historia,
 * tal cual; una anterior, ya terminada (se puede volver a ella).
 */
export function storyIn(state: StoryState, at: string | undefined): StoryState {
  const here = regionStory(at ?? state.region);
  const current = regionStory(state.region);
  if (regionIndex(here.id) < regionIndex(current.id)) return { region: here.id, step: here.steps.length, count: 0, crystals: [] };
  return state;
}

/** Si la historia de la región `id` ya está terminada: las anteriores a la actual, y la actual al acabarla. */
export function regionDone(state: StoryState, id: string): boolean {
  const i = regionIndex(id);
  const current = regionIndex(regionStory(state.region).id);
  if (i < 0) return false;
  return i < current || (i === current && isStoryDone(state));
}

/** Si se puede ir a una región: las ya empezadas y la siguiente cuando se termina la actual. Nunca con Cifras. */
export function regionOpen(state: StoryState, id: string): boolean {
  const target = regionIndex(id);
  if (target < 0) return false;
  const current = regionStory(state.region);
  if (target <= regionIndex(current.id)) return true;
  return current.next === id && isStoryDone(state);
}

/**
 * Herramientas de la historia: se ganan jugando (nunca se compran) y valen en
 * todas las regiones, también en las de antes. Cada una abre un puzle en los
 * sitios del mapa. Desde el hito 11, casi todas son el poder del sello de un
 * castillo (`castles.ts`): el tablón tiende tablones sobre los huecos del río,
 * quitar bloques aparta piedras, la cuerda de nudos cruza entre los árboles,
 * las botas suben por las piedras de saltos (#140) y la cesta reparte los peces
 * de las compuertas (#167). Trufa, la compañera de la abuela, come zarzas.
 * Se tienen al pasar el paso donde se ganan (`step`): quien ya tenía las botas
 * o la cesta las conserva.
 */
export type ToolId = 'boots' | 'basket' | 'plank' | 'block' | 'trufa' | 'rope' | 'split' | 'scale' | 'shapes' | 'wind';

/** Cómo es el puzle de una herramienta: saltos de piedra, repartir peces, elegir piezas (#197, con su dibujo) o equilibrar la balanza. */
export type ToolPuzzle = 'stones' | 'share' | 'pick' | 'scale';

export const TOOLS: Readonly<Record<ToolId, { region: string; step: StepId; puzzle: ToolPuzzle; look?: PickLook }>> = {
  plank: { region: 'pradera-uno', step: 'castle-sumas', puzzle: 'pick', look: 'planks' },
  trufa: { region: 'pradera-uno', step: 'brambles', puzzle: 'pick', look: 'brambles' },
  block: { region: 'pradera-uno', step: 'castle-restas', puzzle: 'pick', look: 'blocks' },
  rope: { region: 'bosque-decenas', step: 'castle-decenas', puzzle: 'pick', look: 'rope' },
  boots: { region: 'montes-tablas', step: 'castle-tablas', puzzle: 'stones' },
  basket: { region: 'lago-reparto', step: 'castle-reparto', puzzle: 'share' },
  // La muela partidora del Molino de los Trozos (15 dic): partir en trozos iguales es repartir.
  split: { region: 'lago-reparto', step: 'castle-trozos', puzzle: 'share' },
  // La balanza de bolsillo del Castillo del Mercado (15 dic): se pesa poniendo pesas hasta equilibrar.
  scale: { region: 'valle-mercado', step: 'castle-mercado', puzzle: 'scale' },
  // El Sello de las Formas del Castillo de los Espejos (15 dic): junta baldosas hasta completar la figura.
  shapes: { region: 'costa-espejos', step: 'castle-espejos', puzzle: 'pick', look: 'tiles' },
  // El Sello de los Datos del Observatorio de las Nubes (15 dic): ráfagas de viento que suman lo que tapa la niebla.
  wind: { region: 'cumbres-viento', step: 'castle-nubes', puzzle: 'pick', look: 'gusts' },
};

/** Todas las herramientas, en el orden en que se ganan. */
export const TOOL_IDS: readonly ToolId[] = ['plank', 'trufa', 'block', 'rope', 'boots', 'basket', 'split', 'scale', 'shapes', 'wind'];

/** Dónde da Cima las botas de saltos (#140): al terminar este paso de los Montes. */
export const BOOTS_FROM = TOOLS.boots;

/** ¿Tiene ya la herramienta? Al pasar el paso donde se da, o en una región de después. */
export function hasTool(state: StoryState, tool: ToolId): boolean {
  const from = TOOLS[tool];
  const at = regionIndex(from.region);
  const here = regionIndex(regionStory(state.region).id);
  if (here !== at) return here > at;
  return state.step > stepIndex(from.step, from.region);
}

/**
 * La herramienta que se da con este diálogo: el del final del paso donde se
 * gana (el sello de un castillo, Trufa al comerse las zarzas). Así el juego
 * enseña «¡Has conseguido…!» justo después.
 */
export function toolOfScene(scene: SceneId): ToolId | undefined {
  return TOOL_IDS.find((tool) => {
    const from = TOOLS[tool];
    return regionStory(from.region).steps.find((s) => s.id === from.step)?.outro === scene;
  });
}

/** Dónde está un personaje del mapa ahora: en su sitio de después (`later`) si la historia ya ha llegado allí. */
export function npcAnchor(region: RegionStory, npc: CharacterId, state: StoryState): Anchor | undefined {
  const def = region.npcs[npc];
  if (!def) return undefined;
  const later = def.later;
  if (later && reached(region, state, later.from)) return later;
  return def;
}

/** Si un personaje se ve ya en el mapa: los de `afterEnd`, al terminar; los de `from`, desde ese paso. */
export function npcVisible(region: RegionStory, npc: CharacterId, state: StoryState): boolean {
  const def = region.npcs[npc];
  if (!def) return false;
  if (def.afterEnd) return state.step >= region.steps.length;
  return def.from === undefined || reached(region, state, def.from);
}

/** ¿Ha llegado ya la historia (de esa región) al paso `id`? */
function reached(region: RegionStory, state: StoryState, id: StepId): boolean {
  const index = region.steps.findIndex((s) => s.id === id);
  return index >= 0 && state.step >= index;
}

/** ¿Tiene ya las botas de saltos? */
export function hasBoots(state: StoryState): boolean {
  return hasTool(state, 'boots');
}

/** La herramienta de los sitios del mapa (`stoneSpots`) y del escudo del jefe de una región: las botas si no dice otra. */
export function regionTool(region: string | undefined): ToolId {
  return regionStory(region).tool ?? 'boots';
}

/** En qué región está el niño: la guardada si ya la ha empezado; si no, la de su historia. */
export function parseAt(raw: unknown, state: StoryState): string {
  const story = regionStory(state.region).id;
  if (typeof raw !== 'string') return story;
  const index = regionIndex(raw);
  return index >= 0 && index <= regionIndex(story) ? raw : story;
}

/**
 * Ir por el camino de `from` a `to`. Si `to` es la región siguiente, empieza
 * su historia (`first`). Devuelve `undefined` si no hay camino o no está abierta.
 */
export function travel(state: StoryState, from: string, to: string): { story: StoryState; at: string; first: boolean } | undefined {
  if (!regionStory(from).paths.some((p) => p.to === to) || !regionOpen(state, to)) return undefined;
  if (regionIndex(to) > regionIndex(regionStory(state.region).id)) return { story: { region: to, step: 0, count: 0, crystals: [] }, at: to, first: true };
  return { story: state, at: to, first: false };
}

/**
 * Comprueba los datos de la historia de cada región: ids únicos, capítulos en
 * orden y con título, contadores, textos es/ca, personajes y luces.
 */
export function validateStory(regions: readonly RegionStory[] = REGION_STORIES): string[] {
  const errors: string[] = [];
  const regionIds = new Set<string>();
  for (const region of regions) {
    const where = (msg: string): string => `${region.id}: ${msg}`;
    if (regionIds.has(region.id)) errors.push(where('región repetida'));
    regionIds.add(region.id);
    if (!region.name.es.trim() || !region.name.ca.trim()) errors.push(where('falta el nombre en es o ca'));
    if (region.steps.length === 0) errors.push(where('no tiene pasos'));
    const ids = new Set<string>();
    let chapter = 1;
    for (const step of region.steps) {
      if (ids.has(step.id)) errors.push(where(`paso repetido: ${step.id}`));
      ids.add(step.id);
      if (step.chapter < chapter || step.chapter > chapter + 1) errors.push(where(`${step.id}: capítulo fuera de orden`));
      chapter = step.chapter;
      if (!region.chapters.some((c) => c.chapter === step.chapter)) errors.push(where(`${step.id}: el capítulo ${step.chapter} no tiene título`));
      if (step.objective.es.trim() === '' || step.objective.ca.trim() === '') errors.push(where(`${step.id}: falta el objetivo en es o ca`));
      if (['collect', 'crystals', 'riddles', 'stones'].includes(step.kind) && !(step.count && step.count > 0)) errors.push(where(`${step.id}: falta el contador`));
      if (step.kind === 'talk' && !step.npc) errors.push(where(`${step.id}: ¿con quién se habla?`));
      if (step.kind === 'talk' && step.npc && !region.npcs[step.npc]) errors.push(where(`${step.id}: ${step.npc} no está en el mapa`));
      if (step.kind === 'crystals' && (step.count ?? 0) > region.lights.length) errors.push(where(`${step.id}: hay menos luces que el contador`));
      if (step.kind === 'stones' && (step.count ?? 0) > (region.stoneSpots?.length ?? 0)) errors.push(where(`${step.id}: hay menos saltos de piedra que el contador`));
      if (step.kind === 'riddles' && (!region.riddler || !region.npcs[region.riddler.npc])) errors.push(where(`${step.id}: no hay guardián de acertijos en el mapa`));
      if (step.kind === 'riddles' && step.npc && region.riddler && step.npc !== region.riddler.npc) errors.push(where(`${step.id}: los acertijos son de ${region.riddler.npc}`));
      if (step.kind === 'firstRescue' && !region.firstCreature) errors.push(where(`${step.id}: falta la criatura del primer rescate`));
      if (step.kind === 'pick' && !(step.count && step.count > 0)) errors.push(where(`${step.id}: falta el contador`));
      if (step.kind === 'pick' && (!step.npc || !region.npcs[step.npc])) errors.push(where(`${step.id}: ¿quién pide el puzle?`));
      if (step.kind === 'pick' && !step.look) errors.push(where(`${step.id}: falta cómo se ve el puzle`));
      if (step.kind === 'castle') {
        const castle = getCastle(step.castle);
        if (!castle) errors.push(where(`${step.id}: el castillo «${step.castle ?? ''}» no existe`));
        else if (castle.region !== region.id || castle.step !== step.id) errors.push(where(`${step.id}: el castillo ${castle.id} es de otro paso`));
      }
      for (const beat of step.beats ?? []) if (beat.at < 1 || beat.at > (step.count ?? 1)) errors.push(where(`${step.id}: diálogo a mitad fuera del contador`));
      // Las cuatro preguntas (docs/MISIONES-3.md): toda misión de ayudar dice para quién es y por qué.
      if (HELP_KINDS.has(step.kind) && (!step.helps || !step.why)) errors.push(where(`${step.id}: ¿para quién es la misión y qué escena lo cuenta?`));
      if (step.helps && !CHARACTERS.some((c) => c.id === step.helps)) errors.push(where(`${step.id}: ${step.helps} no es un personaje`));
      if (step.why && !(step.why in SCENES)) errors.push(where(`${step.id}: la escena «${step.why}» no existe`));
    }
    for (const [npc, def] of Object.entries(region.npcs)) {
      if (!def) continue;
      for (const from of [def.from, def.later?.from]) if (from !== undefined && !ids.has(from)) errors.push(where(`${npc}: el paso «${from}» no existe`));
    }
    const shield = region.boss.shield;
    if (shield && (!Number.isInteger(shield.parts) || shield.parts < 1)) errors.push(where('el escudo del jefe necesita al menos una parte'));
    for (const path of region.paths) {
      if (!regions.some((r) => r.id === path.to)) errors.push(where(`el camino a «${path.to}» no lleva a ninguna región`));
      if (path.to === region.id) errors.push(where('un camino no puede llevar a la misma región'));
    }
    if (region.next !== undefined && !region.paths.some((p) => p.to === region.next)) errors.push(where(`falta el camino a la región siguiente «${region.next}»`));
    for (const c of region.chapters) if (!c.title.es.trim() || !c.title.ca.trim()) errors.push(where(`capítulo ${c.chapter}: falta el título en es o ca`));
    if (region.next !== undefined && !regions.some((r) => r.id === region.next)) errors.push(where(`la región siguiente «${region.next}» no existe`));
  }
  return errors;
}
