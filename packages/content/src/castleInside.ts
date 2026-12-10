import { motifFits, motifTiles, type InsideOpener, type InsideTile, type MotifKind } from '@kalku/art';
import type { Localized } from '@kalku/exercises';
import { pathOn, type Point } from '@kalku/world';
import { CASTLE_PLANS, type CastlePlan } from './castlePlans.js';
import { CASTLES, castleProgress, getCastle, nextRoom, throneOpen, winKey, type CastleDefinition, type CastlesState } from './castles.js';

/**
 * Los castillos por dentro (acta del debate del 10 dic, «castillos por dentro
 * para explorar», `docs/CASTILLOS.md`): se anda. Vestíbulo con el portero y
 * el cuadro de la sabia o el sabio, cuatro secciones en cadena y el salón del
 * trono. Cada llave abre sola lo que cierra la sección siguiente (puerta,
 * rastrillo, puente, escala o compuerta; sin inventario) y enciende una
 * cerradura de la puerta del trono. La última da junto a la puerta del trono,
 * lejos de la entrada. La puerta que habla es la propia puerta de su sección.
 * Cada castillo tiene su forma (anillo, torre, galería, terrazas, islas), pero
 * todos se leen igual: la primera llave a la izquierda de la entrada y las
 * demás como las agujas del reloj, o hacia arriba en la torre y las terrazas,
 * con la alfombra de la entrada al trono.
 *
 * Nada nuevo que guardar: qué puertas están abiertas sale de las llaves que ya
 * se guardan (`CastleProgress.keys`). Un guardado con llaves ganadas en
 * cualquier orden sigue valiendo: ninguna se pierde y cada puerta se abre en
 * cuanto se tiene su llave.
 *
 * Reglas (con test, `validateCastleInside`):
 * - Quien da la llave de la sala `i` está en la sección `i`: se llega con las
 *   puertas de antes abiertas, y no antes.
 * - Andar poco: como mucho `INSIDE_RULES.maxLeg` casillas de la entrada a la
 *   primera llave, de cada llave a la siguiente y de la última al Guardián, y
 *   todo el castillo en menos de `INSIDE_RULES.maxTotalSeconds`.
 * - Cada sección cabe entera en la pantalla (`INSIDE_RULES.screen`).
 */

/** Topes del debate (punto 4). Andar una casilla tarda `stepMs`, como en el mapa. */
export const INSIDE_RULES = {
  maxLeg: 20,
  maxTotalSeconds: 20,
  stepMs: 150,
  /** Una pantalla del juego en casillas (480 × 270 píxeles, casillas de 16). */
  screen: { width: 30, height: 17 },
} as const;

/** Lo que hay en una casilla además del suelo: con quién se habla o qué se abre. */
export type InsideThing =
  | { kind: 'giver'; room: number }
  | { kind: 'door'; room: number }
  | { kind: 'doorman' }
  | { kind: 'scholar' }
  | { kind: 'guardian' }
  | { kind: 'throneDoor' }
  | { kind: 'note' }
  | { kind: 'exit' };

/** La cosa contable de una sección (acta, punto 6): dónde está y cuántas cosas tiene. */
export interface InsideMotif {
  /** La casilla de la izquierda: ocupa `width` casillas hacia la derecha. */
  at: Point;
  width: number;
  section: number;
  /** Cuántas cosas y en grupos de cuántas (columnas de un macizo, gotas por canal…). */
  n: number;
  per: number;
}

/** Un castillo por dentro, ya leído del plano. */
export interface CastleInside {
  castle: string;
  reading: CastlePlan['reading'];
  opener: InsideOpener;
  motif: MotifKind;
  /** Una cosa contable por sección con llave y otra en el trono. */
  motifs: readonly InsideMotif[];
  /** Lo que cuenta cada cerradura del trono al encenderse. */
  locks: readonly number[];
  locksLine: Localized;
  /** Dónde espera, junto al trono, quien te dio cada llave (el público del trono). */
  audience: readonly Point[];
  width: number;
  height: number;
  /** El dibujo de fondo de cada casilla, por filas. */
  tiles: readonly InsideTile[];
  /** La casilla de la entrada (`E`): pisarla es salir. */
  entrance: Point;
  /** Donde aparece el personaje al entrar: la casilla de dentro junto a la entrada. */
  start: Point;
  doorman: Point;
  scholar: Point | undefined;
  throneDoor: Point;
  guardian: Point;
  /** La puerta de la llave de cada sala (en el orden de `rooms`). */
  doors: readonly Point[];
  /** Quien da cada llave; en la puerta que habla, su propia puerta. */
  givers: readonly Point[];
  note: Point | undefined;
  /**
   * Sección de cada casilla, por filas: 0 el vestíbulo, `i` la que abre la
   * llave `i − 1`, `rooms.length + 1` el salón del trono. Los muros y las
   * cosas que no se pisan llevan la de la casilla de al lado más baja (así el
   * gris de una sección cerrada no tapa los muros del vestíbulo). −1 si no
   * toca a ninguna.
   */
  sections: readonly number[];
  /** Número de la sección del trono. */
  throneSection: number;
}

const TILE_OF: Readonly<Record<string, InsideTile>> = {
  '#': 'wall',
  t: 'torch',
  w: 'window',
  '.': 'floor',
  '=': 'carpet',
  '^': 'stairs',
  '~': 'water',
  o: 'column',
  '*': 'plant',
};

/** Casillas de fondo que se pisan. */
const WALKABLE_TILES: ReadonlySet<InsideTile> = new Set<InsideTile>(['floor', 'carpet', 'stairs']);

const ROOM_LETTERS = 'abcdef';
const DOOR_DIGITS = '123456';

const cache = new Map<string, CastleInside>();

/** El castillo por dentro (lo lee del plano la primera vez). Lanza un error si el plano no vale. */
export function castleInside(castleId: string): CastleInside {
  const hit = cache.get(castleId);
  if (hit) return hit;
  const castle = getCastle(castleId);
  const plan = CASTLE_PLANS[castleId];
  if (!castle || !plan) throw new RangeError(`El castillo ${castleId} no tiene plano`);
  const inside = parsePlan(castle, plan);
  cache.set(castleId, inside);
  return inside;
}

/** ¿Tiene plano este castillo? */
export function hasCastleInside(castleId: string): boolean {
  return CASTLE_PLANS[castleId] !== undefined && getCastle(castleId) !== undefined;
}

function parsePlan(castle: CastleDefinition, plan: CastlePlan): CastleInside {
  const rows = plan.rows;
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  if (width === 0) throw new RangeError(`El plano de ${castle.id} está vacío`);
  const tiles: InsideTile[] = [];
  const found = new Map<string, Point[]>();
  rows.forEach((row, y) => {
    if (row.length !== width) throw new RangeError(`La fila ${y} del plano de ${castle.id} mide ${row.length} y debería medir ${width}`);
    [...row].forEach((ch, x) => {
      const plain = TILE_OF[ch];
      if (plain) {
        tiles.push(plain);
        return;
      }
      if (!'EPSTGnm'.includes(ch) && !ROOM_LETTERS.includes(ch) && !DOOR_DIGITS.includes(ch)) {
        throw new RangeError(`Letra desconocida «${ch}» en el plano de ${castle.id} (${x}, ${y})`);
      }
      found.set(ch, [...(found.get(ch) ?? []), { x, y }]);
      // Debajo de cada cosa: suelo, salvo los cuadros, que van en un muro.
      const onWall = ch === 'S' || (ROOM_LETTERS.includes(ch) && castle.rooms[ROOM_LETTERS.indexOf(ch)]?.who.sprite === 'painting');
      tiles.push(onWall ? 'wall' : 'floor');
    });
  });
  const one = (ch: string, what: string): Point => {
    const list = found.get(ch) ?? [];
    if (list.length !== 1 || !list[0]) throw new RangeError(`El plano de ${castle.id} necesita una sola «${ch}» (${what}) y tiene ${list.length}`);
    return list[0];
  };
  const maybe = (ch: string): Point | undefined => {
    const list = found.get(ch) ?? [];
    if (list.length > 1) throw new RangeError(`El plano de ${castle.id} tiene ${list.length} «${ch}»`);
    return list[0];
  };
  const entrance = one('E', 'entrada');
  if (entrance.y !== height - 1) throw new RangeError(`La entrada de ${castle.id} tiene que estar en el borde de abajo`);
  const start = { x: entrance.x, y: entrance.y - 1 };
  const doors = castle.rooms.map((_, i) => one(DOOR_DIGITS[i] ?? '?', `puerta de la llave ${i + 1}`));
  const givers = castle.rooms.map((room, i) => {
    const letter = ROOM_LETTERS[i] ?? '?';
    if (room.key === 'choice') {
      if ((found.get(letter) ?? []).length > 0) throw new RangeError(`En ${castle.id}, la puerta que habla (${room.id}) es su propia puerta: sobra la «${letter}»`);
      return doors[i] as Point;
    }
    return one(letter, `quien da la llave de ${room.id}`);
  });
  for (const [ch] of found) {
    if (ch === 'm') continue;
    const index = ROOM_LETTERS.indexOf(ch) >= 0 ? ROOM_LETTERS.indexOf(ch) : DOOR_DIGITS.indexOf(ch);
    if (index >= castle.rooms.length) throw new RangeError(`El plano de ${castle.id} tiene «${ch}», pero el castillo solo tiene ${castle.rooms.length} salas`);
  }
  // Las `m` seguidas en una fila son una sola cosa contable más ancha.
  const runs: { at: Point; width: number }[] = [];
  for (const p of (found.get('m') ?? []).slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
    const last = runs[runs.length - 1];
    if (last && last.at.y === p.y && last.at.x + last.width === p.x) last.width++;
    else runs.push({ at: p, width: 1 });
  }
  const base = {
    castle: castle.id,
    reading: plan.reading,
    opener: plan.opener,
    motif: plan.motif,
    motifs: runs.map((r) => ({ ...r, section: -1, n: 0, per: 1 })),
    locks: plan.locks,
    locksLine: plan.locksLine,
    audience: [] as Point[],
    width,
    height,
    tiles,
    entrance,
    start,
    doorman: one('P', 'portero'),
    scholar: maybe('S'),
    throneDoor: one('T', 'puerta del trono'),
    guardian: one('G', 'Guardián'),
    doors,
    givers,
    note: maybe('n'),
  };
  const { sections, throneSection } = computeSections(base, castle.rooms.length);
  const laid = { ...base, sections, throneSection };
  // Cada cosa contable es de la sección de al lado; sus números, en orden de sección.
  const motifs = base.motifs
    .map((m) => ({ ...m, section: motifSection(laid, m) }))
    .sort((a, b) => a.section - b.section)
    .map((m, i) => ({ ...m, n: plan.counts[i]?.[0] ?? 0, per: plan.counts[i]?.[1] ?? 1 }));
  return { ...laid, motifs, audience: audienceSpots(laid) };
}

type Layout = Omit<CastleInside, 'sections' | 'throneSection'>;

/** La sección de una cosa contable: la de las casillas que se pisan a su lado. */
function motifSection(inside: Layout & { sections: readonly number[] }, m: { at: Point; width: number }): number {
  const own = new Set<number>();
  for (const o of inside.motifs) for (let dx = 0; dx < o.width; dx++) own.add(key(inside.width, { x: o.at.x + dx, y: o.at.y }));
  let best = -1;
  for (let dx = 0; dx < m.width; dx++) {
    for (const [ox, oy] of [[0, 1], [0, -1], [-1, 0], [1, 0]] as const) {
      const x = m.at.x + dx + ox;
      const y = m.at.y + oy;
      if (x < 0 || y < 0 || x >= inside.width || y >= inside.height) continue;
      const i = y * inside.width + x;
      if (own.has(i) || !WALKABLE_TILES.has(inside.tiles[i] as InsideTile)) continue;
      const s = inside.sections[i] ?? -1;
      if (s >= 0 && (best === -1 || s < best)) best = s;
    }
  }
  return best;
}

/**
 * El público del trono (acta, punto 10): hasta cuatro sitios de suelo en el
 * salón del trono, cerca del Guardián y fuera de la alfombra, separados entre
 * sí. Quien te dio cada llave espera ahí mirando al Guardián.
 */
function audienceSpots(inside: Layout & { sections: readonly number[]; throneSection: number }): Point[] {
  const g = inside.guardian;
  const busy = new Set<number>([inside.doorman, inside.guardian, ...inside.givers, ...inside.doors, inside.throneDoor, ...(inside.scholar ? [inside.scholar] : [])].map((p) => key(inside.width, p)));
  for (const m of inside.motifs) for (let dx = 0; dx < m.width; dx++) busy.add(key(inside.width, { x: m.at.x + dx, y: m.at.y }));
  const near = (p: Point, q: Point): number => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y));
  const spots: Point[] = [];
  for (let y = 0; y < inside.height; y++) {
    for (let x = 0; x < inside.width; x++) {
      const i = y * inside.width + x;
      const d = near({ x, y }, g);
      if (inside.sections[i] !== inside.throneSection || inside.tiles[i] !== 'floor' || busy.has(i) || d < 2 || d > 4) continue;
      // Que no tape el paso: no al lado de la alfombra ni de una puerta.
      const besideCarpet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside.tiles[(y + (dy as number)) * inside.width + x + (dx as number)] === 'carpet');
      if (besideCarpet) continue;
      spots.push({ x, y });
    }
  }
  spots.sort((a, b) => near(a, g) - near(b, g) || Math.abs(a.y - g.y) - Math.abs(b.y - g.y) || a.x - b.x);
  const out: Point[] = [];
  for (const p of spots) {
    if (out.length >= 4) break;
    if (out.every((q) => near(p, q) >= 2)) out.push(p);
  }
  return out;
}

const key = (w: number, p: Point): number => p.y * w + p.x;

/** ¿Se pisa la casilla `i` con estas puertas abiertas (y la del trono si `throne`)? */
function walkableWith(inside: Layout, open: readonly boolean[], throne: boolean): (i: number) => boolean {
  const doorAt = new Map<number, number>(inside.doors.map((d, i) => [key(inside.width, d), i]));
  const throneAt = key(inside.width, inside.throneDoor);
  const noteAt = inside.note ? key(inside.width, inside.note) : -1;
  const solid = new Set<number>([inside.doorman, inside.guardian, ...(inside.scholar ? [inside.scholar] : []), ...inside.givers, ...inside.audience].map((p) => key(inside.width, p)));
  for (const m of inside.motifs) for (let dx = 0; dx < m.width; dx++) solid.add(key(inside.width, { x: m.at.x + dx, y: m.at.y }));
  return (i: number): boolean => {
    const door = doorAt.get(i);
    if (door !== undefined) return open[door] === true;
    if (i === throneAt) return throne;
    if (i === noteAt) return true;
    if (solid.has(i)) return false;
    const t = inside.tiles[i];
    return t !== undefined && WALKABLE_TILES.has(t);
  };
}

/** Casillas a las que se llega andando desde la entrada con estas puertas. */
function reachFrom(inside: Layout, walkable: (i: number) => boolean): Set<number> {
  const { width, height } = inside;
  const start = key(width, inside.start);
  const seen = new Set<number>();
  if (!walkable(start)) return seen;
  seen.add(start);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (seen.has(n) || !walkable(n)) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  return seen;
}

function computeSections(inside: Layout, rooms: number): { sections: number[]; throneSection: number } {
  const size = inside.width * inside.height;
  const sections = new Array<number>(size).fill(-1);
  const throneSection = rooms + 1;
  for (let k = 0; k <= rooms + 1; k++) {
    const open = Array.from({ length: rooms }, (_, i) => i < k);
    for (const i of reachFrom(inside, walkableWith(inside, open, k === rooms + 1))) {
      if (sections[i] === -1) sections[i] = k === rooms + 1 ? throneSection : k;
    }
  }
  // Las puertas son de la sección desde la que se llega a ellas (se ven antes de abrirlas).
  inside.doors.forEach((d, i) => (sections[key(inside.width, d)] = i));
  sections[key(inside.width, inside.throneDoor)] = minNeighbour(inside, sections, inside.throneDoor);
  // Quien da cada llave es de su sección.
  inside.givers.forEach((g, i) => (sections[key(inside.width, g)] = i));
  // El resto (muros, columnas, el portero, el Guardián): la sección más baja de al lado, en las 8 direcciones.
  for (let pass = 0; pass < 2; pass++) {
    const before = sections.slice();
    for (let y = 0; y < inside.height; y++) {
      for (let x = 0; x < inside.width; x++) {
        const i = y * inside.width + x;
        if (before[i] !== -1) continue;
        let best = Number.POSITIVE_INFINITY;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= inside.width || ny >= inside.height) continue;
            const s = before[ny * inside.width + nx] ?? -1;
            if (s >= 0 && s < best) best = s;
          }
        }
        if (best !== Number.POSITIVE_INFINITY) sections[i] = best;
      }
    }
  }
  return { sections, throneSection };
}

function minNeighbour(inside: Layout, sections: readonly number[], p: Point): number {
  let best = -1;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const s = sections[(p.y + dy) * inside.width + p.x + dx] ?? -1;
    if (s >= 0 && (best === -1 || s < best)) best = s;
  }
  return best;
}

// ---------------------------------------------------------------- lo de ahora

/** Qué puertas están abiertas: la de cada sala cuya llave ya se tiene (o todas si el castillo está ganado). */
export function openDoors(state: CastlesState, castle: CastleDefinition): boolean[] {
  const now = castleProgress(state, castle.id);
  return castle.rooms.map((r) => now.won || now.keys.includes(r.id));
}

/** ¿Se pisa ahora la casilla `p`? (con las puertas que abren las llaves ganadas) */
export function insideWalkable(inside: CastleInside, state: CastlesState): (p: Point) => boolean {
  const castle = getCastle(inside.castle);
  if (!castle) return () => false;
  const test = walkableWith(inside, openDoors(state, castle), throneOpen(state, castle));
  return (p) => p.x >= 0 && p.y >= 0 && p.x < inside.width && p.y < inside.height && test(key(inside.width, p));
}

/** Camino andando de `from` a `target` con las puertas de ahora (como `pathTo` en el mapa). */
export function insidePath(inside: CastleInside, state: CastlesState, from: Point, target: Point): Point[] {
  const walk = insideWalkable(inside, state);
  return pathOn(inside.width, inside.height, (i) => walk({ x: i % inside.width, y: Math.floor(i / inside.width) }), from, target);
}

/** Secciones a las que ya se llega andando (las demás se ven en gris). */
export function openSections(inside: CastleInside, state: CastlesState): Set<number> {
  const castle = getCastle(inside.castle);
  const out = new Set<number>();
  if (!castle) return out;
  for (const i of reachFrom(inside, walkableWith(inside, openDoors(state, castle), throneOpen(state, castle)))) {
    const s = inside.sections[i];
    if (s !== undefined && s >= 0) out.add(s);
  }
  return out;
}

/** La sección de una casilla (−1 si no es de ninguna). */
export function sectionAt(inside: CastleInside, p: Point): number {
  if (p.x < 0 || p.y < 0 || p.x >= inside.width || p.y >= inside.height) return -1;
  return inside.sections[key(inside.width, p)] ?? -1;
}

/** Lo que hay en una casilla (con quién se habla, qué puerta es…). */
export function thingAt(inside: CastleInside, p: Point): InsideThing | undefined {
  const same = (q: Point | undefined): boolean => q !== undefined && q.x === p.x && q.y === p.y;
  const door = inside.doors.findIndex(same);
  const giver = inside.givers.findIndex(same);
  // La puerta que habla es a la vez puerta y quien da la llave: manda quien la da.
  if (giver >= 0) return { kind: 'giver', room: giver };
  if (door >= 0) return { kind: 'door', room: door };
  if (same(inside.doorman)) return { kind: 'doorman' };
  if (same(inside.scholar)) return { kind: 'scholar' };
  if (same(inside.guardian)) return { kind: 'guardian' };
  if (same(inside.throneDoor)) return { kind: 'throneDoor' };
  if (same(inside.note)) return { kind: 'note' };
  if (same(inside.entrance)) return { kind: 'exit' };
  return undefined;
}

/**
 * ¿Se puede hablar desde `hero` con lo que hay en `at`? Hay que estar al lado
 * (en cruz) y en su sección: así la puerta que habla solo habla con quien
 * llega por su lado (desde el vestíbulo dice que por ahí no).
 */
export function canTalk(inside: CastleInside, hero: Point, at: Point): boolean {
  if (Math.abs(hero.x - at.x) + Math.abs(hero.y - at.y) !== 1) return false;
  const thing = thingAt(inside, at);
  if (!thing) return false;
  const mine = sectionAt(inside, hero);
  if (thing.kind === 'giver') return mine === thing.room;
  if (thing.kind === 'guardian') return mine === inside.throneSection;
  return true;
}

/**
 * Lo siguiente que toca (para la flecha y la «!»): quien da la primera llave
 * que falta o, con todas, el Guardián. Con el castillo ganado, nada.
 */
export function insideTarget(inside: CastleInside, state: CastlesState): { point: Point; thing: InsideThing } | undefined {
  const castle = getCastle(inside.castle);
  if (!castle) return undefined;
  const next = nextRoom(state, castle);
  if (next === undefined) return undefined;
  if (next === 'throne') return { point: inside.guardian, thing: { kind: 'guardian' } };
  const room = castle.rooms.findIndex((r) => r.id === next.id);
  const point = inside.givers[room];
  return point ? { point, thing: { kind: 'giver', room } } : undefined;
}

/** Una casilla de al lado de `p`, en su sección `section`, desde la que se habla (para ir andando a alguien). */
export function talkSpot(inside: CastleInside, p: Point, section?: number): Point | undefined {
  const spots = ([[0, 1], [-1, 0], [1, 0], [0, -1]] as const)
    .map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }))
    .filter((q) => q.x >= 0 && q.y >= 0 && q.x < inside.width && q.y < inside.height)
    .filter((q) => {
      const thing = thingAt(inside, q);
      return WALKABLE_TILES.has(inside.tiles[key(inside.width, q)] as InsideTile) && (thing === undefined || thing.kind === 'note');
    });
  return spots.find((q) => section === undefined || sectionAt(inside, q) === section) ?? spots[0];
}

/**
 * Dónde aparece el personaje al volver otro día (acta, punto 4): al principio
 * de la sección que toca, junto a lo que la abrió (después del repaso «Lo que
 * llevas despertado»). La primera vez, sin llaves o con el castillo ganado, en
 * la entrada.
 */
export function insideSpawn(inside: CastleInside, state: CastlesState): Point {
  const target = insideTarget(inside, state);
  if (!target) return inside.start;
  const walk = insideWalkable(inside, state);
  let gate: Point | undefined;
  let section = 0;
  if (target.thing.kind === 'guardian') {
    gate = inside.throneDoor;
    section = inside.throneSection;
  } else if (target.thing.kind === 'giver' && target.thing.room > 0) {
    gate = inside.doors[target.thing.room - 1];
    section = target.thing.room;
  }
  if (!gate) return inside.start;
  const spot = ([[0, 1], [0, -1], [-1, 0], [1, 0]] as const)
    .map(([dx, dy]) => ({ x: (gate as Point).x + dx, y: (gate as Point).y + dy }))
    .find((q) => walk(q) && sectionAt(inside, q) === section && thingAt(inside, q) === undefined);
  // Que se llegue andando desde la entrada (un guardado raro no deja a nadie encerrado).
  if (!spot || insidePath(inside, state, inside.start, spot).length === 0) return inside.start;
  return spot;
}

/** Las secciones a las que se llega con las llaves de `k` primeras salas (para comprobar los planos). */
function stage(inside: CastleInside, n: number, k: number): { open: boolean[]; throne: boolean } {
  return { open: Array.from({ length: n }, (_, j) => j < k), throne: k >= n };
}

/** ¿Va la alfombra de la entrada a la puerta del trono y de ahí al Guardián? (puertas y trono cuentan como paso) */
function carpetReaches(inside: CastleInside): boolean {
  const { width, height } = inside;
  const passable = new Set<number>([...inside.doors, inside.throneDoor].map((p) => key(width, p)));
  const ok = (i: number): boolean => inside.tiles[i] === 'carpet' || passable.has(i);
  const start = key(width, inside.start);
  if (!ok(start)) return false;
  const seen = new Set<number>([start]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const j = ny * width + nx;
      if (seen.has(j) || !ok(j)) continue;
      seen.add(j);
      queue.push(j);
    }
  }
  const g = inside.guardian;
  const nextToGuardian = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => seen.has(key(width, { x: g.x + (dx as number), y: g.y + (dy as number) })));
  return seen.has(key(width, inside.throneDoor)) && nextToGuardian;
}

// ---------------------------------------------------------------- comprobación

/** Pasos andando de `from` a `to` con estas puertas (Infinity si no se llega). */
function steps(inside: CastleInside, open: readonly boolean[], throne: boolean, from: Point, to: Point): number {
  const walk = walkableWith(inside, open, throne);
  const route = pathOn(inside.width, inside.height, walk, from, to);
  const end = route[route.length - 1] ?? from;
  return end.x === to.x && end.y === to.y ? route.length : Number.POSITIVE_INFINITY;
}

/** Los tramos andando de un castillo en orden (entrada → llave 1 → … → Guardián), en casillas. Para el test y la documentación. */
export function insideLegs(castleId: string): { from: string; to: string; steps: number }[] {
  const inside = castleInside(castleId);
  const castle = getCastle(castleId);
  if (!castle) return [];
  const n = castle.rooms.length;
  const legs: { from: string; to: string; steps: number }[] = [];
  let here = inside.start;
  let label = 'entrada';
  for (let i = 0; i < n; i++) {
    const open = Array.from({ length: n }, (_, j) => j < i);
    const spot = talkSpot(inside, inside.givers[i] as Point, i);
    const room = castle.rooms[i];
    if (!spot || !room) return [...legs, { from: label, to: room?.id ?? `${i}`, steps: Number.POSITIVE_INFINITY }];
    legs.push({ from: label, to: room.id, steps: steps(inside, open, false, here, spot) });
    here = spot;
    label = room.id;
  }
  const spot = talkSpot(inside, inside.guardian, inside.throneSection);
  const all = Array.from({ length: n }, () => true);
  legs.push({ from: label, to: 'guardian', steps: spot ? steps(inside, all, true, here, spot) : Number.POSITIVE_INFINITY });
  return legs;
}

/**
 * Comprueba el plano de cada castillo con las reglas del debate. Devuelve los
 * errores en castellano (vacío si todo está bien).
 */
export function validateCastleInside(castleId: string): string[] {
  const errors: string[] = [];
  let inside: CastleInside;
  try {
    inside = castleInside(castleId);
  } catch (e) {
    return [(e as Error).message];
  }
  const castle = getCastle(castleId);
  if (!castle) return [`No existe el castillo ${castleId}`];
  const n = castle.rooms.length;

  // El borde es muro, salvo la entrada.
  for (let x = 0; x < inside.width; x++) {
    for (const y of [0, inside.height - 1]) if (!(x === inside.entrance.x && y === inside.entrance.y) && inside.tiles[y * inside.width + x] !== 'wall' && inside.tiles[y * inside.width + x] !== 'torch' && inside.tiles[y * inside.width + x] !== 'window') errors.push(`${castleId}: el borde no está cerrado en (${x}, ${y})`);
  }
  for (let y = 0; y < inside.height; y++) {
    for (const x of [0, inside.width - 1]) if (inside.tiles[y * inside.width + x] !== 'wall') errors.push(`${castleId}: el borde no está cerrado en (${x}, ${y})`);
  }
  if (sectionAt(inside, inside.start) !== 0) errors.push(`${castleId}: no se puede entrar (la casilla de dentro de la entrada no se pisa)`);

  // Cada llave en su sección: se llega a quien la da con las puertas de antes, y no antes.
  for (let i = 0; i < n; i++) {
    const g = inside.givers[i] as Point;
    if (!talkSpot(inside, g, i) || sectionAt(inside, talkSpot(inside, g, i) as Point) !== i) errors.push(`${castleId}: a quien da la llave ${i + 1} no se llega desde su sección (${i})`);
  }
  // Cada puerta (menos la última, que puede ser el atajo) abre una sección nueva.
  for (let i = 0; i < n - 1; i++) {
    if (!inside.sections.some((s, j) => s === i + 1 && WALKABLE_TILES.has(inside.tiles[j] as InsideTile))) errors.push(`${castleId}: la puerta ${i + 1} no abre ninguna sección nueva`);
  }
  // El Guardián, solo con la puerta del trono abierta.
  const guardianSpot = talkSpot(inside, inside.guardian, inside.throneSection);
  if (!guardianSpot || sectionAt(inside, guardianSpot) !== inside.throneSection) errors.push(`${castleId}: al Guardián no se llega por la puerta del trono`);
  for (const thing of [inside.doorman, ...(inside.scholar ? [inside.scholar] : [])]) {
    const spot = talkSpot(inside, thing, 0);
    if (!spot || sectionAt(inside, spot) !== 0) errors.push(`${castleId}: al portero o al cuadro de la sabia no se llega desde el vestíbulo`);
  }
  if (inside.note && sectionAt(inside, inside.note) !== 0) errors.push(`${castleId}: la nota de Nora tiene que estar en el vestíbulo o la primera sala`);

  // Topes de andar.
  const legs = insideLegs(castleId);
  for (const leg of legs) {
    if (leg.steps > INSIDE_RULES.maxLeg) errors.push(`${castleId}: de ${leg.from} a ${leg.to} hay ${leg.steps} casillas (tope ${INSIDE_RULES.maxLeg})`);
  }
  const total = legs.reduce((s, l) => s + l.steps, 0);
  if ((total * INSIDE_RULES.stepMs) / 1000 >= INSIDE_RULES.maxTotalSeconds) errors.push(`${castleId}: andar todo el castillo cuesta ${((total * INSIDE_RULES.stepMs) / 1000).toFixed(1)} s (tope ${INSIDE_RULES.maxTotalSeconds} s)`);

  // Lectura fija (acta, punto 1).
  const half = { x: Math.floor(INSIDE_RULES.screen.width / 2) - 1, y: Math.floor(INSIDE_RULES.screen.height / 2) };
  const first = inside.givers[0] as Point;
  if (first.x >= inside.entrance.x) errors.push(`${castleId}: la primera llave tiene que estar a la izquierda de la entrada`);
  if (inside.reading === 'up') {
    const ys = [...inside.givers.map((p) => p.y), inside.guardian.y];
    for (let i = 1; i < ys.length; i++) if ((ys[i] as number) >= (ys[i - 1] as number)) errors.push(`${castleId}: en la torre o las terrazas, cada llave va más arriba que la anterior (y el trono, arriba del todo)`);
  } else {
    // Como las agujas del reloj alrededor de la puerta del trono: el ángulo baja siempre, menos de una vuelta.
    const t = inside.throneDoor;
    let last = Number.POSITIVE_INFINITY;
    let turned = 0;
    for (const p of inside.givers) {
      let a = (Math.atan2(t.y - p.y, p.x - t.x) * 180) / Math.PI;
      if (a < -90) a += 360;
      if (last !== Number.POSITIVE_INFINITY) {
        if (a >= last) errors.push(`${castleId}: las llaves no siguen las agujas del reloj (${room(castle, inside, p)})`);
        turned += last - a;
      }
      last = a;
    }
    if (turned >= 360) errors.push(`${castleId}: las llaves dan más de una vuelta`);
    // El trono, a la vista desde la entrada.
    if (Math.abs(t.x - inside.start.x) > half.x || Math.abs(t.y - inside.start.y) > half.y) errors.push(`${castleId}: la puerta del trono no se ve desde la entrada`);
  }
  if (!carpetReaches(inside)) errors.push(`${castleId}: la alfombra no va de la entrada a la puerta del trono y al Guardián`);
  // La siguiente cerradura se ve desde donde se gana cada llave.
  for (let i = 0; i < n; i++) {
    const spot = talkSpot(inside, inside.givers[i] as Point, i);
    const d = inside.doors[i] as Point;
    if (spot && (Math.abs(spot.x - d.x) > half.x || Math.abs(spot.y - d.y) > half.y)) errors.push(`${castleId}: desde la llave ${i + 1} no se ve lo que abre`);
  }
  // La última puerta, lejos de la entrada (junto al trono).
  const lastDoor = inside.doors[n - 1] as Point;
  const far = (p: Point, q: Point): number => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  if (far(lastDoor, inside.throneDoor) >= far(lastDoor, inside.entrance)) errors.push(`${castleId}: la última puerta tiene que dar junto al trono, no junto a la entrada`);
  // Una cosa contable por sección con llave y otra en el trono, que quepa en su dibujo.
  const want = [...Array.from({ length: n }, (_, i) => i), inside.throneSection];
  const have = inside.motifs.map((m) => m.section);
  if (have.join() !== want.join()) errors.push(`${castleId}: tiene que haber una cosa contable en cada sección (${want.join(', ')}) y hay en ${have.join(', ')}`);
  const plan = CASTLE_PLANS[castleId];
  if (plan && plan.counts.length !== inside.motifs.length) errors.push(`${castleId}: hay ${inside.motifs.length} cosas contables y ${plan.counts.length} números`);
  for (const m of inside.motifs) {
    if (!motifFits(inside.motif, m.n, m.per)) errors.push(`${castleId}: ${m.n} en grupos de ${m.per} no cabe en el dibujo de ${inside.motif}`);
    else if (motifTiles(inside.motif, m.n, m.per) !== m.width) errors.push(`${castleId}: la cosa contable de la sección ${m.section} necesita ${motifTiles(inside.motif, m.n, m.per)} «m» y tiene ${m.width}`);
  }
  if (inside.locks.length !== castle.keysForThrone) errors.push(`${castleId}: hay ${inside.locks.length} números de cerradura para ${castle.keysForThrone} llaves`);
  // Volver otro día: de donde se aparece a lo que toca, poco camino.
  for (let k = 0; k <= n; k++) {
    const st = castle.rooms.slice(0, k).reduce<CastlesState>((acc, r) => winKey(acc, castleId, r.id), {});
    const spawn = insideSpawn(inside, st);
    const target = insideTarget(inside, st);
    if (!target) continue;
    const section = target.thing.kind === 'guardian' ? inside.throneSection : target.thing.kind === 'giver' ? target.thing.room : undefined;
    const spot = talkSpot(inside, target.point, section);
    const { open, throne } = stage(inside, n, k);
    const walked = spot ? steps(inside, open, throne, spawn, spot) : Number.POSITIVE_INFINITY;
    if (walked > INSIDE_RULES.maxLeg) errors.push(`${castleId}: al volver con ${k} llaves se aparece a ${walked} casillas de lo que toca (tope ${INSIDE_RULES.maxLeg})`);
  }

  // Cada sección cabe en una pantalla.
  for (let s = 0; s <= inside.throneSection; s++) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    inside.sections.forEach((sec, i) => {
      if (sec !== s || !WALKABLE_TILES.has(inside.tiles[i] as InsideTile)) return;
      const x = i % inside.width;
      const y = Math.floor(i / inside.width);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    });
    if (x1 < x0) continue;
    if (x1 - x0 + 1 > INSIDE_RULES.screen.width || y1 - y0 + 1 > INSIDE_RULES.screen.height) errors.push(`${castleId}: la sección ${s} mide ${x1 - x0 + 1} × ${y1 - y0 + 1} y no cabe en una pantalla`);
  }
  return errors;
}

function room(castle: CastleDefinition, inside: CastleInside, p: Point): string {
  const i = inside.givers.findIndex((q) => q.x === p.x && q.y === p.y);
  return castle.rooms[i]?.id ?? `${p.x}, ${p.y}`;
}

/** Todos los castillos tienen plano (para el test). */
export function castlesWithoutPlan(): string[] {
  return CASTLES.filter((c) => !hasCastleInside(c.id)).map((c) => c.id);
}
