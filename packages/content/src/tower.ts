import { challengeSkill, createRng, currentSkill, masteredSkills, type MasteryProfile, type Rng } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import { castleProgress, type CastlesState } from './castles.js';
import { CREATURES, type CreatureId } from './creatures.js';
import { cardExercise, dealCards, exerciseSeed, makeCard, DUEL, type Card, type IntentId } from './duel.js';
import { distanceToPlace, reachableFromEntrance } from './mapSpots.js';
import { textSeed } from './missions.js';
import { OUTFIT_PIECES, type OutfitPiece } from './outfit.js';
import { sparkSpots } from './sparks.js';
import type { Band } from './story/scenes.js';

/**
 * Torre del día (#181; acta en docs/DECISIONS.md y debate de la torre). Diez
 * pisos iguales para todos ese día (la semilla es la fecha de Madrid): cada
 * piso es un minicombate con una regla que cambia los gestos o la criatura,
 * nunca qué cuentas tocan, que siguen saliendo del motor a su nivel. Arriba
 * espera el Vigía de la torre. Corazones propios que no tocan los guardados,
 * se repite un piso sin límite y nunca se baja. No subir no quita nada: solo
 * se guarda el piso de hoy y cuántas cumbres lleva.
 */
export const TOWER = {
  floors: 10,
  /** El Mirador: rellano para parar a mitad. */
  lookout: 5,
  /** Vida de la criatura de cada piso; con la regla Repaso, menos (las cartas pegan 8). */
  hp: { young: 20, older: 28 } as Readonly<Record<Band, number>>,
  reviewHp: { young: 16, older: 24 } as Readonly<Record<Band, number>>,
  /** El Vigía del piso 10: una sola fase. */
  topHp: { young: 30, older: 40 } as Readonly<Record<Band, number>>,
  /** Corazones de la torre al empezar cada piso (no son los guardados). */
  hearts: { young: 4, older: 3 } as Readonly<Record<Band, number>>,
  /** Comodines de Uni en cada piso. */
  wildcards: { young: 2, older: 1 } as Readonly<Record<Band, number>>,
  /** Intentos perdidos en un piso tras los que el siguiente va sin regla y con un comodín más. */
  easeAfter: 2,
  /** Cifras de una cumbre cuando ya se tienen todos sus regalos. */
  summitCoins: 30,
  /** Piso desde el que puede salir el golpe fuerte. */
  smashFrom: 4,
} as const;

/** Las diez reglas de piso. Solo tocan gestos o criatura (nunca la habilidad). */
export const TOWER_RULES = ['sleepy', 'chainReady', 'shielded', 'smash', 'oneCard', 'review', 'challenge', 'maniaNow', 'echo', 'mirror'] as const;
export type TowerRule = (typeof TOWER_RULES)[number];

/** Reglas de respiro: el piso 1 es siempre una de ellas. */
export const GENTLE_RULES: readonly TowerRule[] = ['sleepy', 'chainReady', 'mirror'];
/** Reglas duras: nunca dos seguidas. */
export const HARD_RULES: readonly TowerRule[] = ['shielded', 'smash', 'oneCard', 'challenge'];

export interface TowerFloor {
  /** Piso, de 1 a 10. */
  floor: number;
  /** La regla del piso; el 10 es el del Vigía. */
  rule: TowerRule | 'top';
  /** La criatura del piso (decorado del día: su familia, su manía y su debilidad). */
  creature: CreatureId;
}

export interface TowerPlan {
  day: string;
  floors: TowerFloor[];
}

/** Criaturas que pueden salir en la torre: las de la hierba (ni jefes, ni invitadas, ni visitantes). */
export function towerCreatures(): CreatureId[] {
  return CREATURES.filter((c) => !c.boss && !c.visitor && c.guest === undefined).map((c) => c.id);
}

/** ¿Cumple el orden las tres condiciones del debate? */
export function towerOrderOk(rules: readonly TowerRule[]): boolean {
  if (rules.length !== TOWER.floors - 1 || new Set(rules).size !== rules.length) return false;
  if (!GENTLE_RULES.includes(rules[0] as TowerRule)) return false;
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i] as TowerRule;
    if (rule === 'smash' && i + 1 < TOWER.smashFrom) return false;
    if (i > 0 && HARD_RULES.includes(rule) && HARD_RULES.includes(rules[i - 1] as TowerRule)) return false;
  }
  return true;
}

/** Un orden que siempre vale, por si la semilla no encuentra otro (no pasa, pero el día nunca se queda sin torre). */
const FALLBACK: readonly TowerRule[] = ['sleepy', 'review', 'shielded', 'maniaNow', 'smash', 'echo', 'oneCard', 'chainReady', 'challenge'];

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * La torre de un día (AAAA-MM-DD): igual para todos y para las dos edades.
 * Salen 9 de las 10 reglas en los pisos 1–9 y el Vigía en el 10.
 */
export function towerPlan(day: string): TowerPlan {
  const rng = createRng(textSeed(`torre:${day}`));
  let rules: TowerRule[] = [...FALLBACK];
  for (let attempt = 0; attempt < 400; attempt++) {
    const candidate = shuffle(TOWER_RULES, rng).slice(0, TOWER.floors - 1);
    if (towerOrderOk(candidate)) {
      rules = candidate;
      break;
    }
  }
  const pool = towerCreatures();
  const floors: TowerFloor[] = [];
  let previous: CreatureId | undefined;
  for (let floor = 1; floor <= TOWER.floors; floor++) {
    const options = pool.filter((id) => id !== previous);
    const creature = rng.pick(options.length > 0 ? options : pool);
    previous = creature;
    floors.push({ floor, rule: floor === TOWER.floors ? 'top' : (rules[floor - 1] as TowerRule), creature });
  }
  return { day, floors };
}

/** La regla que vale en este intento: tras `TOWER.easeAfter` intentos perdidos, el piso va sin regla (el Vigía sigue igual). */
export function ruleNow(floor: TowerFloor, losses: number): TowerRule | 'top' | undefined {
  if (floor.rule === 'top') return 'top';
  return losses >= TOWER.easeAfter ? undefined : floor.rule;
}

/** Vida de la criatura del piso. */
export function towerHp(band: Band, rule: TowerRule | 'top' | undefined): number {
  if (rule === 'top') return TOWER.topHp[band];
  return rule === 'review' ? TOWER.reviewHp[band] : TOWER.hp[band];
}

/** Comodines del piso: uno más tras perder dos veces. */
export function towerWildcards(band: Band, losses: number): number {
  return TOWER.wildcards[band] + (losses >= TOWER.easeAfter ? 1 : 0);
}

/** Lo que el Vigía anuncia en sus primeros turnos: un ataque, carga, el golpe fuerte y su manía. Luego, lo de siempre. */
const TOP_PATTERN: readonly IntentId[] = ['attack', 'charge', 'smash', 'mania'];

/**
 * Lo que la regla obliga a anunciar en este turno (desde 0), o `undefined` si
 * la criatura hace lo de siempre. Quien lo usa respeta el tope de turnos sin
 * actuar y que haya de qué protegerse o manía.
 */
export function towerIntent(rule: TowerRule | 'top' | undefined, turn: number): IntentId | undefined {
  switch (rule) {
    case 'sleepy':
      return turn === 0 || turn === 2 ? 'rest' : undefined;
    case 'smash':
      return turn === 0 ? 'charge' : turn === 1 ? 'smash' : undefined;
    case 'shielded':
      return turn % 2 === 1 ? 'guard' : undefined;
    case 'maniaNow':
      return turn === 0 || turn === 3 ? 'mania' : undefined;
    case 'top':
      return TOP_PATTERN[turn];
    default:
      return undefined;
  }
}

/**
 * Las cartas del turno con la regla del piso, o `undefined` si se reparten como
 * siempre. Ninguna regla pide algo que el niño no tiene: sin repaso o sin reto,
 * sale lo que aprende. `previous`: resultado de la última cuenta resuelta (Eco).
 */
export function towerCards(rule: TowerRule | 'top' | undefined, profile: MasteryProfile, rng: Rng, previous?: number): Card[] | undefined {
  const current = currentSkill(profile);
  switch (rule) {
    case 'oneCard':
      return [makeCard(current, 'current', exerciseSeed(rng))];
    case 'review': {
      const known = masteredSkills(profile).filter((s) => s !== current);
      if (known.length === 0) return undefined;
      const first = rng.pick(known);
      const others = known.filter((s) => s !== first);
      return [makeCard(first, 'review', exerciseSeed(rng)), makeCard(others.length > 0 ? rng.pick(others) : first, 'review', exerciseSeed(rng))];
    }
    case 'challenge': {
      const next = challengeSkill(profile);
      if (!next) return undefined;
      return [makeCard(current, 'current', exerciseSeed(rng)), makeCard(next, 'challenge', exerciseSeed(rng))];
    }
    case 'echo': {
      if (previous === undefined) return undefined;
      const echo = echoCard(profile, rng, previous);
      return echo ? [makeCard(current, 'current', exerciseSeed(rng)), echo] : undefined;
    }
    default:
      return undefined;
  }
}

/** Una carta cuya cuenta empieza por `start` (como el segundo eslabón de la Cadena), si se encuentra. */
export function echoCard(profile: MasteryProfile, rng: Rng, start: number): Card | undefined {
  const current = currentSkill(profile);
  const known = masteredSkills(profile).filter((s) => s !== current).reverse();
  for (const skill of [current, ...known]) {
    for (let i = 0; i < DUEL.linkTries; i++) {
      const seed = exerciseSeed(rng);
      const ex = cardExercise({ skill, seed });
      if (ex.a === start && ex.hidden !== 'a' && ex.story === undefined) return makeCard(skill, skill === current ? 'current' : 'review', seed);
    }
  }
  return undefined;
}

/** Las cartas de siempre (para quien no tiene regla de cartas en este piso). */
export function towerDeal(rule: TowerRule | 'top' | undefined, profile: MasteryProfile, rng: Rng, previous?: number): Card[] {
  return towerCards(rule, profile, rng, previous) ?? dealCards(profile, rng);
}

// ——— Lo que se guarda ———

/** Por dónde va hoy: pisos subidos (0–10) y los intentos perdidos en el siguiente. */
export interface TowerState {
  day: string;
  floor: number;
  losses: number;
}

/** La torre de `today`: si lo guardado es de otro día, se empieza abajo. */
export function towerToday(saved: TowerState | null, today: string): TowerState {
  return saved && saved.day === today ? saved : { day: today, floor: 0, losses: 0 };
}

/** Piso ganado: se sube uno (nunca más de 10) y se olvidan los intentos. */
export function climbFloor(state: TowerState): TowerState {
  return { day: state.day, floor: Math.min(TOWER.floors, state.floor + 1), losses: 0 };
}

/** Piso perdido: se queda donde estaba (nunca se baja) y se apunta el intento. */
export function loseFloor(state: TowerState): TowerState {
  return { ...state, losses: Math.min(99, state.losses + 1) };
}

/** Lee lo guardado; cualquier cosa rara es `null` (se empieza abajo). */
export function parseTower(raw: unknown): TowerState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const day = typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) ? r.day : null;
  const floor = typeof r.floor === 'number' && Number.isInteger(r.floor) ? Math.min(TOWER.floors, Math.max(0, r.floor)) : 0;
  const losses = typeof r.losses === 'number' && Number.isInteger(r.losses) ? Math.min(99, Math.max(0, r.losses)) : 0;
  return day ? { day, floor, losses } : null;
}

/** ¿Se ve la torre? Desde que se gana el Castillo de las Sumas. */
export function towerOpen(castles: CastlesState): boolean {
  return castleProgress(castles, 'castillo-sumas').won;
}

// ——— La cumbre ———

/** Los regalos de la cumbre, en el orden en que salen. */
export function towerPieces(): OutfitPiece[] {
  return OUTFIT_PIECES.filter((p) => p.get?.kind === 'tower');
}

export type SummitPrize = { readonly piece: OutfitPiece; readonly owned: string[]; readonly coins: 0 } | { readonly piece: undefined; readonly owned: string[]; readonly coins: number };

/** Lo que da llegar arriba: el siguiente regalo que no tiene o, con todos, unas pocas Cifras. No muta. */
export function summitPrize(owned: readonly string[]): SummitPrize {
  const piece = towerPieces().find((p) => !owned.includes(p.id));
  return piece ? { piece, owned: [...owned, piece.id], coins: 0 } : { piece: undefined, owned: [...owned], coins: TOWER.summitCoins };
}

// ——— Dónde está ———

/** Sitio principal de cada región, junto al que está la torre. */
export const TOWER_PLACE: Readonly<Record<string, string>> = {
  'pradera-uno': 'pueblo-pradera',
  'bosque-decenas': 'campamento-bosque',
  'montes-tablas': 'refugio-montes',
  'lago-reparto': 'muelle-lago',
};

/** Ancho y alto de la torre en casillas. */
export const TOWER_SIZE = { width: 2, height: 5 } as const;

const DOOR: ReadonlySet<string> = new Set(['grass', 'flowers', 'path']);
/** Lo que puede quedar tapado por el dibujo: hierba, flores, árboles o roca (nunca caminos, agua ni hierba alta). */
const UNDER: ReadonlySet<string> = new Set(['grass', 'flowers', 'tree', 'rock']);

export interface TowerSpot {
  /** Las dos casillas delante de la puerta: pisar cualquiera entra. El dibujo va en las 5 filas de encima. */
  doors: [Point, Point];
  /** Las casillas del dibujo y las de delante de la puerta (ahí no cae nada más). */
  tiles: Point[];
}

/**
 * Dónde está la torre en esta región: siempre el mismo sitio, a entre 3 y 12
 * casillas del sitio principal, sin tapar caminos, agua ni la hierba alta, con
 * la puerta en un sitio al que se llega andando y sin pisar chispitas. `undefined` si la región no tiene sitio.
 */
export function towerSpot(map: RegionMap, regionId: string): TowerSpot | undefined {
  const { width, height, tiles } = map;
  const placeId = TOWER_PLACE[regionId];
  const place = map.places.find((p) => p.id === placeId) ?? map.places.find((p) => p.zone === undefined && p.room === undefined);
  if (!place) return undefined;
  const reach = reachableFromEntrance(map);
  const sparks = new Set(sparkSpots(map, regionId).map((s) => s.tile.y * width + s.tile.x));
  const near = (x: number, y: number): number => {
    const dx = Math.max(place.x - x, 0, x - (place.x + place.width - 1));
    const dy = Math.max(place.y - y, 0, y - (place.y + place.height - 1));
    return dx + dy;
  };
  /** Árboles y rocas que taparía: mejor un claro que el medio del bosque. */
  const covered = (x: number, y: number): number => {
    let n = 0;
    for (let dy = 1; dy <= TOWER_SIZE.height; dy++) for (let dx = 0; dx < TOWER_SIZE.width; dx++) if (!['grass', 'flowers'].includes(tiles[(y - dy) * width + x + dx] ?? '')) n++;
    return n;
  };
  const fits = (x: number, y: number): boolean => {
    for (let dy = 0; dy <= TOWER_SIZE.height; dy++) {
      for (let dx = 0; dx < TOWER_SIZE.width; dx++) {
        const tx = x + dx;
        const ty = y - dy;
        if (tx < 0 || ty < 0 || tx >= width || ty >= height - 1) return false;
        const i = ty * width + tx;
        const kind = tiles[i] ?? '';
        if (sparks.has(i) || distanceToPlace(map, { x: tx, y: ty }) === 0) return false;
        if (dy === 0 ? !(DOOR.has(kind) && reach[i]) : !UNDER.has(kind)) return false;
      }
    }
    return true;
  };
  // Lo más cerca del sitio principal y en un claro (cada árbol tapado cuenta como 2 casillas más lejos).
  // A igual puntuación, el de más arriba y a la izquierda: fijo para todos.
  let best: { x: number; y: number; score: number } | undefined;
  for (let y = TOWER_SIZE.height; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const d = near(x, y);
      if (d < 3 || d > 12) continue;
      if (best && d >= best.score) continue;
      if (!fits(x, y)) continue;
      const score = d + 2 * covered(x, y);
      if (!best || score < best.score) best = { x, y, score };
    }
  }
  if (!best) return undefined;
  const out: Point[] = [];
  for (let dy = 0; dy <= TOWER_SIZE.height; dy++) for (let dx = 0; dx < TOWER_SIZE.width; dx++) out.push({ x: best.x + dx, y: best.y - dy });
  return { doors: [{ x: best.x, y: best.y }, { x: best.x + 1, y: best.y }], tiles: out };
}

/** ¿Tapa la torre esta casilla? (para que el cofre, Bartola y Brinco no caigan debajo). */
export function underTower(map: RegionMap, regionId: string, p: Point): boolean {
  const spot = towerSpot(map, regionId);
  return spot !== undefined && spot.tiles.some((t) => t.x === p.x && t.y === p.y);
}
