import type { Localized } from '@kalku/exercises';
import { CASTLES, getCastle, type CastleDefinition, type KeyKind } from './castles.js';
import { homeLetter } from './homeLetters.js';
import { REGION_STORIES } from './story/regions.js';
import { characterName, type SceneId } from './story/scenes.js';
import type { StepKind, StoryStep } from './story/story.js';

/**
 * Camino de clase (#269, idea de Carme en el debate de cuatro, punto 18 de
 * «Escuela»; debate de la escuela del 11 dic, duda 6).
 *
 * En clase cada niño tiene unos 20 minutos de aparato a la semana, así que la
 * historia no puede depender del ordenador de casa. Por castillo, la ruta que
 * mueve la historia (hablar con quien lo necesita, su misión, las llaves, el
 * Guardián y la campana; el último castillo de la región se lleva también lo
 * que queda hasta su jefe) en sesiones de unos 20 minutos que empiezan con la
 * escena de la semana en la pizarra. Lo demás es extra.
 *
 * - Los minutos salen de los datos (cuántos huecos, cristales o llaves y de qué
 *   tipo) con la tabla `ROUTE_MINUTES`. Son una estimación: se miden en el piloto.
 * - Cada castillo cae entre 60 y 90 minutos (test).
 * - No cambia nada del juego: es una guía para el docente y el juego es el
 *   mismo para todos (#261).
 */

/** Minutos estimados de cada cosa de la historia en el aparato de un niño de 3.º que acierta el 75 %. */
export const ROUTE_MINUTES = {
  /** Por paso (se cuenta una vez). */
  step: { prologue: 4, create: 3, training: 8, firstRescue: 3, talk: 2, castle: 0, boss: 12 } as Partial<Record<StepKind, number>>,
  /** Por cada vez que hay que cumplir el paso (`count`). */
  each: { pick: 2, collect: 4, crystals: 4, riddles: 3, stones: 3 } as Partial<Record<StepKind, number>>,
  /** Cada parte del escudo del jefe (puzle de su herramienta). */
  shieldPart: 3,
  /** Entrar en el castillo, andar y conocer a su sabia o sabio. */
  enter: 4,
  /** Cada llave, según su tipo. */
  key: { rescue: 5, painting: 2, room: 6, choice: 3, lookout: 4 } satisfies Record<KeyKind, number>,
  /** El Guardián con sus 12 preguntas y los turnos libres. */
  throne: 12,
  /** La campana vuelve a la torre (escena final). */
  bell: 1,
  /** El final (Torre del Reloj): la revancha de 15 preguntas, y el Cero, la décima campana y Trotamundos. */
  finalThrone: 15,
  finale: 10,
} as const;

/** Lo que tiene que durar un camino de castillo, en minutos. */
export const ROUTE_LIMITS = { min: 60, max: 90 } as const;

/** Minutos de aparato de una sesión de clase, como mucho (unos 20 a la semana, con margen). */
export const SESSION_MAX = 25;

export type RouteStopKind = 'story' | 'enter' | 'key' | 'throne' | 'bell' | 'boss';

export interface RouteStop {
  kind: RouteStopKind;
  /** El paso de la historia de donde sale. */
  step: string;
  minutes: number;
  /** La escena que se puede proyectar para esta parada, si tiene. */
  scene?: SceneId;
  label: Localized;
}

export interface RouteSession {
  /** Desde 1. */
  index: number;
  minutes: number;
  /** La escena de la semana: la primera escena de la sesión. */
  scene?: SceneId;
  stops: RouteStop[];
}

export interface ClassRoute {
  castle: CastleDefinition;
  region: string;
  minutes: number;
  sessions: RouteSession[];
}

/** Lo que no entra en el camino: para quien quiera, en casa o al acabar. Nada dice «te falta». */
export const ROUTE_EXTRAS: readonly Localized[] = [
  { es: 'Criaturas de la hierba alta y el álbum', ca: 'Criatures de l’herba alta i l’àlbum' },
  { es: 'Chispitas perdidas y el cambio de la abuela Tecla', ca: 'Espurnetes perdudes i el canvi de l’àvia Tecla' },
  { es: 'Salas de una idea del mapa', ca: 'Sales d’una idea del mapa' },
  { es: 'Medallas partidas', ca: 'Medalles partides' },
  { es: 'Encargos y cadena de favores de los vecinos', ca: 'Encàrrecs i cadena de favors dels veïns' },
  { es: 'Secretos, atajos y escondites', ca: 'Secrets, dreceres i amagatalls' },
  { es: 'Revancha del Guardián (repaso sin nota)', ca: 'Revenja del Guardià (repàs sense nota)' },
  { es: 'Cofre sorpresa, casa, armario y tienda', ca: 'Cofre sorpresa, casa, armari i botiga' },
];

function stepMinutes(step: StoryStep, shieldParts: number): number {
  const base = ROUTE_MINUTES.step[step.kind] ?? 0;
  const each = (ROUTE_MINUTES.each[step.kind] ?? 0) * (step.count ?? 1);
  const shield = step.kind === 'boss' ? shieldParts * ROUTE_MINUTES.shieldPart : 0;
  return base + each + shield;
}

/** La escena que cuenta un paso: la de empezar, la de quién lo necesita o la de acabar. */
function stepScene(step: StoryStep): SceneId | undefined {
  return step.intro ?? step.why ?? step.outro;
}

/** `doorman`: la escena del portero (el último «hablar con» antes del castillo), para la sesión que empieza en la puerta. */
function castleStops(castle: CastleDefinition, step: StoryStep, doorman: SceneId | undefined): RouteStop[] {
  const guardian = characterName(castle.guardian);
  // «al Castillo de las Sumas», «a la Torre de les Restes»: el sitio con su artículo, el de la carta.
  const place = homeLetter(castle.id)?.place ?? castle.name;
  const stops: RouteStop[] = [
    {
      kind: 'enter',
      step: step.id,
      minutes: ROUTE_MINUTES.enter,
      ...(doorman ? { scene: doorman } : {}),
      label: { es: `Entrar ${place.es} y conocer a su sabia o sabio`, ca: `Entrar ${place.ca} i conèixer-ne la sàvia o el savi` },
    },
  ];
  castle.rooms.slice(0, castle.keysForThrone).forEach((room, i) => {
    // Si la sesión empieza en la primera llave, se proyecta quién necesita el castillo (la Torre del Reloj).
    const scene = i === 0 ? step.why : undefined;
    stops.push({ kind: 'key', step: step.id, minutes: ROUTE_MINUTES.key[room.key], ...(scene ? { scene } : {}), label: { es: `Llave: ${room.name.es}`, ca: `Clau: ${room.name.ca}` } });
  });
  stops.push(
    castle.final
      ? {
          kind: 'throne',
          step: step.id,
          minutes: ROUTE_MINUTES.finalThrone,
          scene: castle.scenes.throne,
          label: { es: `Arriba: la revancha con el ${guardian.es}, de 15 preguntas`, ca: `A dalt: la revenja amb el ${guardian.ca}, de 15 preguntes` },
        }
      : {
          kind: 'throne',
          step: step.id,
          minutes: ROUTE_MINUTES.throne,
          scene: castle.scenes.throne,
          label: { es: `El trono: ${guardian.es} y su prueba de 12 preguntas`, ca: `El tron: ${guardian.ca} i la seva prova de 12 preguntes` },
        },
    castle.final
      ? {
          kind: 'bell',
          step: step.id,
          minutes: ROUTE_MINUTES.finale,
          scene: 'zero-meets',
          label: { es: 'El Cero, la décima campana y Trotamundos', ca: 'El Zero, la desena campana i Rodamón' },
        }
      : {
          kind: 'bell',
          step: step.id,
          minutes: ROUTE_MINUTES.bell,
          ...(step.outro ? { scene: step.outro } : {}),
          label: { es: `La campana ${castle.bell} vuelve a la torre del reloj`, ca: `La campana ${castle.bell} torna a la torre del rellotge` },
        },
  );
  return stops;
}

/** Junta las paradas en sesiones de `SESSION_MAX` minutos como mucho, sin cambiar el orden. */
function toSessions(stops: readonly RouteStop[]): RouteSession[] {
  const sessions: RouteSession[] = [];
  let current: RouteStop[] = [];
  let minutes = 0;
  const close = (): void => {
    if (current.length === 0) return;
    const scene = current.find((s) => s.scene)?.scene;
    sessions.push({ index: sessions.length + 1, minutes, ...(scene ? { scene } : {}), stops: current });
    current = [];
    minutes = 0;
  };
  for (const stop of stops) {
    if (current.length > 0 && minutes + stop.minutes > SESSION_MAX) close();
    current.push(stop);
    minutes += stop.minutes;
  }
  close();
  return sessions;
}

type RegionStory = (typeof REGION_STORIES)[number];

/** Las paradas de unos pasos de la historia, en orden. */
function routeStops(region: RegionStory, steps: readonly StoryStep[]): RouteStop[] {
  const stops: RouteStop[] = [];
  let doorman: SceneId | undefined;
  for (const step of steps) {
    if (step.kind === 'castle') {
      const c = getCastle(step.castle);
      if (c) stops.push(...castleStops(c, step, doorman));
      continue;
    }
    if (step.kind === 'talk' && step.outro) doorman = step.outro;
    const scene = step.kind === 'boss' ? step.intro : stepScene(step);
    stops.push({ kind: step.kind === 'boss' ? 'boss' : 'story', step: step.id, minutes: stepMinutes(step, region.boss.shield?.parts ?? 0), ...(scene ? { scene } : {}), label: step.objective });
  }
  return stops;
}

/**
 * Qué pasos de la región lleva el camino de cada castillo (índices de
 * principio y fin): desde lo que dejó el castillo de antes hasta el suyo, y
 * el último de la región, hasta el jefe. Lo que queda entre dos castillos va
 * con el de antes mientras no llegue a la hora (`ROUTE_LIMITS.min`): después
 * de un castillo la clase sigue la historia hasta llenar su hora (con dos
 * castillos en el Lago, el Palacio se quedaba en 47 minutos).
 */
function regionRanges(region: RegionStory): Map<string, readonly [number, number]> {
  const castleIndex = (c: CastleDefinition): number => region.steps.findIndex((s) => s.id === c.step);
  const inRegion = CASTLES.filter((c) => c.region === region.id && castleIndex(c) >= 0).sort((a, b) => castleIndex(a) - castleIndex(b));
  const minutesOf = (steps: readonly StoryStep[]): number => routeStops(region, steps).reduce((n, s) => n + s.minutes, 0);
  const ranges = new Map<string, readonly [number, number]>();
  let from = 0;
  inRegion.forEach((c, i) => {
    const next = inRegion[i + 1];
    let to = next ? castleIndex(c) : region.steps.length - 1;
    if (next) {
      while (to + 1 < castleIndex(next) && minutesOf(region.steps.slice(from, to + 1)) < ROUTE_LIMITS.min) to += 1;
    }
    ranges.set(c.id, [from, to]);
    from = to + 1;
  });
  return ranges;
}

/** El camino de clase de un castillo, o `undefined` si no existe o no está en la historia. */
export function classRoute(castleId: string): ClassRoute | undefined {
  const castle = getCastle(castleId);
  const region = REGION_STORIES.find((r) => r.id === castle?.region);
  if (!castle || !region) return undefined;
  const range = regionRanges(region).get(castle.id);
  if (!range) return undefined;
  const sessions = toSessions(routeStops(region, region.steps.slice(range[0], range[1] + 1)));
  return { castle, region: region.id, minutes: sessions.reduce((n, s) => n + s.minutes, 0), sessions };
}

/** Los caminos de todos los castillos, en orden. */
export function classRoutes(): ClassRoute[] {
  return CASTLES.flatMap((c) => {
    const r = classRoute(c.id);
    return r ? [r] : [];
  });
}

/** Lee «castillo:sesión» del enlace de la pizarra (`?escena=castillo-sumas:2`). */
export function parseRouteScene(raw: string | null | undefined): { castle: string; session: number } | null {
  if (!raw) return null;
  const [castle = '', n = '1'] = raw.split(':');
  const route = classRoute(castle);
  const session = Number(n);
  if (!route || !Number.isInteger(session) || session < 1 || session > route.sessions.length) return null;
  return { castle, session };
}
