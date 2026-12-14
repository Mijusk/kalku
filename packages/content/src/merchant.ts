import { createRng } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import { distanceToPlace, reachableFromEntrance } from './mapSpots.js';
import { getPiece, OUTFIT_PIECES, type OutfitPiece } from './outfit.js';
import { textSeed } from './missions.js';
import { sparkSpots } from './sparks.js';
import { surpriseSpot } from './surprise.js';
import { towerSpot } from './tower.js';
import { ownsPiece, type WardrobeState } from './wardrobe.js';

/**
 * Bartola, la viajera, y su caracol Calma (#180; acta del debate de las
 * sorpresas, tema 4). Viene dos días a la semana (fecha de Madrid, igual para
 * todos) con un carro de ropa propia que se compra con Cifras.
 *
 * Para que nadie sienta que se lo pierde:
 * - Trae 4 de sus 6 piezas en cada visita, en una rueda fija de 3 visitas:
 *   ninguna pieza tarda más de 7 días en volver (14 si solo se juega uno de los
 *   dos días). Dice qué traerá la próxima vez.
 * - Sin cuenta atrás, sin «solo hoy» ni «rara», y nada que dé ventaja (regla 1).
 * - No sale en un rato de clase.
 */
export const MERCHANT = {
  /** Días de la semana (0 domingo … 6 sábado) en que viene: miércoles y sábado. */
  weekdays: [3, 6] as readonly number[],
  /** Piezas que trae en cada visita (de `MERCHANT_PIECES`). */
  perVisit: 4,
} as const;

/** Un sábado de referencia para contar visitas (la rueda empieza aquí). */
const EPOCH = Date.UTC(2026, 0, 3);
const DAY_MS = 86_400_000;

function dayNumber(day: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return undefined;
  return Math.round((Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - EPOCH) / DAY_MS);
}

/** Día de la semana de una fecha `AAAA-MM-DD` (0 domingo … 6 sábado). */
export function weekdayOf(day: string): number | undefined {
  const n = dayNumber(day);
  if (n === undefined) return undefined;
  return (((n + 6) % 7) + 7) % 7;
}

/** ¿Viene hoy Bartola? */
export function merchantVisits(day: string): boolean {
  const w = weekdayOf(day);
  return w !== undefined && MERCHANT.weekdays.includes(w);
}

/** Las piezas de Bartola, en el orden de los datos (de más barata a más cara). */
export function merchantPieces(): OutfitPiece[] {
  return OUTFIT_PIECES.filter((p) => p.get?.kind === 'merchant');
}

/** El orden de la rueda, barajado una vez para siempre (igual para todos). */
function wheel(): OutfitPiece[] {
  const rng = createRng(textSeed('bartola'));
  const out = merchantPieces();
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as OutfitPiece, out[i] as OutfitPiece];
  }
  return out;
}

/** Número de visita (0, 1, 2…) de un día de visita, o `undefined` si ese día no viene. */
function visitIndex(day: string): number | undefined {
  const n = dayNumber(day);
  if (n === undefined || !merchantVisits(day)) return undefined;
  const week = Math.floor(n / 7);
  const offset = ((n % 7) + 7) % 7; // 0 sábado, 4 miércoles
  return week * 2 + (offset >= 4 ? 1 : 0);
}

function stockOfVisit(index: number): OutfitPiece[] {
  const all = wheel();
  const rest = all.length - MERCHANT.perVisit;
  // En cada visita se queda en casa un par distinto: la rueda da la vuelta cada 3 visitas.
  const turns = Math.max(1, Math.ceil(all.length / Math.max(1, rest)));
  const skip = (((index % turns) + turns) % turns) * rest;
  return all.filter((_, i) => i < skip || i >= skip + rest);
}

/** Lo que trae hoy (vacío si hoy no viene). */
export function merchantStock(day: string): OutfitPiece[] {
  const index = visitIndex(day);
  return index === undefined ? [] : stockOfVisit(index);
}

/** El día de la próxima visita después de `day` (sin contarlo). */
export function nextMerchantDay(day: string): string | undefined {
  const n = dayNumber(day);
  if (n === undefined) return undefined;
  for (let i = 1; i <= 7; i++) {
    const next = new Date(EPOCH + (n + i) * DAY_MS).toISOString().slice(0, 10);
    if (merchantVisits(next)) return next;
  }
  return undefined;
}

/** Lo que traerá la próxima vez: «La próxima vez traeré…». */
export function merchantNextStock(day: string): OutfitPiece[] {
  const next = nextMerchantDay(day);
  return next === undefined ? [] : merchantStock(next);
}

export type MerchantBuy =
  | { readonly ok: true; readonly coins: number; readonly owned: string[] }
  | { readonly ok: false; readonly reason: 'not-for-sale' | 'not-today' | 'owned' | 'coins' };

/**
 * Compra a Bartola. No muta nada. Solo un día de visita, si la trae ese día,
 * si no la tiene ya y si le llegan las Cifras.
 */
export function buyFromMerchant(state: WardrobeState, coins: number, id: string, day: string): MerchantBuy {
  const piece = getPiece(id);
  if (piece?.get?.kind !== 'merchant') return { ok: false, reason: 'not-for-sale' };
  if (!merchantStock(day).some((p) => p.id === id)) return { ok: false, reason: 'not-today' };
  if (ownsPiece(piece, state)) return { ok: false, reason: 'owned' };
  if (coins < piece.get.price) return { ok: false, reason: 'coins' };
  return { ok: true, coins: coins - piece.get.price, owned: [...state.owned, id] };
}

/** Junto a qué sitio pone el carro en cada región (el pueblo o el campamento de siempre). */
const MERCHANT_PLACE: Readonly<Record<string, string>> = {
  'pradera-uno': 'pueblo-pradera',
  'bosque-decenas': 'campamento-bosque',
  'montes-tablas': 'refugio-montes',
  'lago-reparto': 'muelle-lago',
};

const STAND: ReadonlySet<string> = new Set(['grass', 'flowers', 'path']);

/**
 * Dónde se pone Bartola en esta región: `stand` es su casilla (el carro, a su
 * derecha) y `talk`, la de delante, la que se pisa para hablar con ella. Cerca
 * del sitio principal (de 1 a 6 casillas), fuera de los lugares hechos a mano,
 * sin pisar chispitas ni el cofre del día. Siempre el mismo sitio en la región.
 */
export function merchantSpot(map: RegionMap, regionId: string, day: string): { stand: Point; talk: Point } | undefined {
  const { width, height, tiles } = map;
  const placeId = MERCHANT_PLACE[regionId];
  const place = map.places.find((p) => p.id === placeId) ?? map.places.find((p) => p.zone === undefined && p.room === undefined);
  if (!place) return undefined;
  const reach = reachableFromEntrance(map);
  const busy = new Set(sparkSpots(map, regionId).map((s) => s.tile.y * width + s.tile.x));
  const chest = surpriseSpot(map, regionId, day);
  if (chest) busy.add(chest.y * width + chest.x);
  for (const t of towerSpot(map, regionId)?.tiles ?? []) busy.add(t.y * width + t.x);
  const ok = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const i = y * width + x;
    return STAND.has(tiles[i] ?? '') && !busy.has(i) && distanceToPlace(map, { x, y }) > 0;
  };
  const near = (x: number, y: number): number => {
    const dx = Math.max(place.x - x, 0, x - (place.x + place.width - 1));
    const dy = Math.max(place.y - y, 0, y - (place.y + place.height - 1));
    return dx + dy;
  };
  let best: { stand: Point; talk: Point; d: number } | undefined;
  for (let y = 1; y < height; y++) {
    for (let x = 0; x < width - 1; x++) {
      const d = near(x, y - 1);
      if (d < 1 || d > 6) continue;
      if (!reach[y * width + x] || !ok(x, y) || !ok(x, y - 1) || !ok(x + 1, y - 1)) continue;
      // El más cercano; a igual distancia, el de más arriba y a la izquierda (fijo para todos).
      if (!best || d < best.d) best = { stand: { x, y: y - 1 }, talk: { x, y }, d };
    }
  }
  return best && { stand: best.stand, talk: best.talk };
}
