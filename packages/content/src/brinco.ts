import { createRng } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import { addToCollection, type Collection } from './collection.js';
import { distanceToPlace, reachableFromEntrance } from './mapSpots.js';
import { textSeed } from './missions.js';
import { OUTFIT_PIECES, type OutfitPiece } from './outfit.js';
import { sparkSpots } from './sparks.js';
import { surpriseSpot } from './surprise.js';
import { towerSpot } from './tower.js';

/**
 * Brinco / Saltiró, el visitante del mapa (#180; acta del debate de las
 * sorpresas, temas 1 y 2). Algunos días está en una región. No huye: cuando
 * el niño se acerca, da un salto de 5 a 8 casillas, deja huellas y espera.
 * Tras 3 saltos se queda quieto. Sin reloj, sin reflejos y sin suerte en lo que
 * da: la primera vez se une a la colección, luego regala piezas en orden fijo
 * y, cuando ya las tiene todas, unas pocas Cifras. Se alcanza una vez al día.
 */
export const BRINCO = {
  /** Probabilidad de que esté en una región un día (con semilla `brinco:región:día`). */
  chancePerRegionDay: 0.5,
  /** Saltos antes de quedarse quieto. */
  hops: 3,
  hopMin: 5,
  hopMax: 8,
  /** A esta distancia (en cruz) del personaje, salta. */
  wakeDistance: 3,
  /** Cuentas para alcanzarle (de su nivel, sin corazones). */
  counts: 3,
  /** Cifras cuando ya se tienen todas sus piezas. */
  coinsWhenComplete: 20,
  /** Distancia mínima (en cruz) de su primer sitio a la entrada del mapa. */
  minFromEntrance: 8,
} as const;

/** Su id en la colección. */
export const BRINCO_ID = 'problemus-brinco';

/** ¿Está hoy en esta región? Igual para todos con la misma fecha. */
export function brincoVisits(regionId: string, day: string): boolean {
  return createRng(textSeed(`brinco:${regionId}:${day}`)).chance(BRINCO.chancePerRegionDay);
}

/** ¿Se le puede alcanzar hoy? `lastDay` es el día (AAAA-MM-DD) en que se le alcanzó por última vez. */
export function brincoAvailable(lastDay: string | null, today: string): boolean {
  return lastDay !== today;
}

const FREE: ReadonlySet<string> = new Set(['grass', 'flowers', 'path']);

/**
 * Su rastro de hoy en esta región: el sitio donde empieza y los de cada salto
 * (`BRINCO.hops + 1` casillas). Todos se alcanzan andando desde la entrada sin
 * abrir zonas, nunca en hierba alta, ni encima de una chispita o del cofre del
 * día, ni dentro de un lugar hecho a mano. `undefined` si el mapa no da.
 */
export function brincoTrail(map: RegionMap, regionId: string, day: string): Point[] | undefined {
  const { width, tiles } = map;
  const reach = reachableFromEntrance(map);
  const busy = new Set(sparkSpots(map, regionId).map((s) => s.tile.y * width + s.tile.x));
  const chest = surpriseSpot(map, regionId, day);
  if (chest) busy.add(chest.y * width + chest.x);
  for (const t of towerSpot(map, regionId)?.tiles ?? []) busy.add(t.y * width + t.x);
  const free: Point[] = [];
  for (let i = 0; i < tiles.length; i++) {
    if (!reach[i] || !FREE.has(tiles[i] ?? '') || busy.has(i)) continue;
    const p = { x: i % width, y: Math.floor(i / width) };
    if (distanceToPlace(map, p) === 0) continue;
    free.push(p);
  }
  const rng = createRng(textSeed(`brinco-rastro:${regionId}:${day}`));
  const starts = free.filter((p) => Math.abs(p.x - map.entrance.x) + Math.abs(p.y - map.entrance.y) >= BRINCO.minFromEntrance);
  // Se prueban unos cuantos comienzos: casi siempre vale el primero.
  for (let attempt = 0; attempt < 20 && starts.length > 0; attempt++) {
    const trail: Point[] = [rng.pick(starts)];
    for (let hop = 0; hop < BRINCO.hops; hop++) {
      const from = trail[trail.length - 1] as Point;
      const next = free.filter((p) => {
        const d = Math.abs(p.x - from.x) + Math.abs(p.y - from.y);
        // Siempre hacia sitios nuevos: lejos de todos los anteriores, no de vuelta atrás.
        return d >= BRINCO.hopMin && d <= BRINCO.hopMax && trail.every((t) => Math.abs(p.x - t.x) + Math.abs(p.y - t.y) >= BRINCO.hopMin);
      });
      if (next.length === 0) break;
      trail.push(rng.pick(next));
    }
    if (trail.length === BRINCO.hops + 1) return trail;
  }
  return undefined;
}

/** Las piezas que regala, en el orden en que salen. */
export function brincoPieces(): OutfitPiece[] {
  return OUTFIT_PIECES.filter((p) => p.get?.kind === 'brinco');
}

export type BrincoPrize =
  | { readonly kind: 'join'; readonly collection: Collection }
  | { readonly kind: 'piece'; readonly piece: OutfitPiece; readonly owned: string[] }
  | { readonly kind: 'coins'; readonly coins: number };

/**
 * Lo que da alcanzarle. No muta nada. `undefined` si hoy ya se le alcanzó.
 * La primera vez se une a la colección; después, la siguiente pieza que no
 * se tiene; con todas, `BRINCO.coinsWhenComplete` Cifras.
 */
export function catchBrinco(state: { collection: Collection; owned: readonly string[] }, lastDay: string | null, today: string): BrincoPrize | undefined {
  if (!brincoAvailable(lastDay, today)) return undefined;
  if (!state.collection.some((e) => e.id === BRINCO_ID)) return { kind: 'join', collection: addToCollection(state.collection, BRINCO_ID, today) };
  const piece = brincoPieces().find((p) => !state.owned.includes(p.id));
  if (piece) return { kind: 'piece', piece, owned: [...state.owned, piece.id] };
  return { kind: 'coins', coins: BRINCO.coinsWhenComplete };
}
