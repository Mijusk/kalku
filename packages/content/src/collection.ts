import { CREATURES, type CreatureDefinition, type CreatureId } from './creatures.js';
import { clampGrowth } from './growth.js';

/**
 * Colección de criaturas rescatadas. Fallar un rescate no quita nada. Lo
 * único que cuenta en el combate es lo que ha crecido la compañera, y solo se
 * gana resolviendo cuentas con ella (`growth.ts`, #177).
 */

/** Con esta fracción de vida o menos (y más de 0) se puede rescatar. */
export const RESCUE_HP_RATIO = 0.25;

export interface CollectionEntry {
  id: CreatureId;
  /** Fecha del primer rescate, en ISO (`2026-11-06`). */
  date: string;
  /** Fecha del primer rescate en versión brillante (#101). Solo es una pegatina: no da ventaja. */
  shiny?: string;
  /** Cuentas resueltas con ella de compañera (0 a `GROWTH.max`, #177). La normal y la brillante comparten. */
  grown?: number;
  /** Veces que se ha rescatado (#180). Sin el campo, 1. A las `SHINY_RESCUES`, la próxima sale brillante. */
  rescues?: number;
}

/** Tope de rescates que se guardan: más no cambia nada. */
const MAX_RESCUES = 999;

export type Collection = readonly CollectionEntry[];

/** ¿Sale el botón «Rescatar»? Nunca con un jefe ni con la criatura ya derrotada. */
export function canRescue(creature: CreatureDefinition, hp: number, maxHp: number, ratio: number = RESCUE_HP_RATIO): boolean {
  if (creature.boss === true) return false;
  if (!(maxHp > 0) || !(hp > 0)) return false;
  return hp / maxHp <= ratio;
}

/**
 * Colección nueva con la criatura añadida. Si ya estaba, devuelve la misma sin
 * tocar su fecha; si ahora es brillante y antes no, se apunta también eso.
 */
export function addToCollection(collection: Collection, id: CreatureId, date: string, shiny = false): Collection {
  const had = collection.find((e) => e.id === id);
  if (!had) return [...collection, shiny ? { id, date, shiny: date } : { id, date }];
  if (!shiny || had.shiny !== undefined) return collection;
  return collection.map((e) => (e.id === id ? { ...e, shiny: date } : e));
}

/**
 * Un rescate de verdad (desde el combate): la añade si no estaba y, si ya
 * estaba, suma uno a sus rescates (#180). No muta la colección que recibe.
 */
export function recordRescue(collection: Collection, id: CreatureId, date: string, shiny = false): Collection {
  const had = collection.some((e) => e.id === id);
  const next = addToCollection(collection, id, date, shiny);
  if (!had) return next;
  return next.map((e) => (e.id === id ? { ...e, rescues: Math.min(MAX_RESCUES, (e.rescues ?? 1) + 1) } : e));
}

/** Lee el guardado: descarta ids desconocidos, entradas sin fecha y repetidas. */
export function parseCollection(raw: unknown): Collection {
  if (!Array.isArray(raw)) return [];
  const known = new Set<string>(CREATURES.map((c) => c.id));
  let result: Collection = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const { id, date, shiny, grown, rescues } = item as Record<string, unknown>;
    if (typeof id !== 'string' || !known.has(id) || typeof date !== 'string' || date === '') continue;
    result = addToCollection(result, id as CreatureId, date);
    if (typeof shiny === 'string' && shiny !== '') result = addToCollection(result, id as CreatureId, shiny, true);
    // Lo crecido, sin fiarse (fuera de rango, el tope o 0); si está repetida, el mayor.
    const n = clampGrowth(grown);
    if (n > 0) result = result.map((e) => (e.id === id ? { ...e, grown: Math.max(n, e.grown ?? 0) } : e));
    // Los rescates, igual: entero de 2 en adelante (1 es no ponerlo); si está repetida, el mayor.
    if (typeof rescues === 'number' && Number.isInteger(rescues) && rescues > 1) {
      const r = Math.min(MAX_RESCUES, rescues);
      result = result.map((e) => (e.id === id ? { ...e, rescues: Math.max(r, e.rescues ?? 1) } : e));
    }
  }
  return result;
}

export interface CollectionStatus {
  creature: CreatureDefinition;
  rescued: boolean;
  /** Rescatada también en versión brillante. */
  shiny: boolean;
}

/** Todas las criaturas, en orden de contenido, con si ya están rescatadas (para la pantalla). */
export function collectionStatus(collection: Collection): CollectionStatus[] {
  return CREATURES.map((creature) => {
    const entry = collection.find((e) => e.id === creature.id);
    return { creature, rescued: entry !== undefined, shiny: entry?.shiny !== undefined };
  });
}

export interface AlbumPage {
  /** Id de la región (o `eventos`). */
  id: string;
  entries: CollectionStatus[];
  /** Todas rescatadas: la página gana su pegatina. */
  complete: boolean;
}

/** El álbum por páginas, en el orden en que aparecen las criaturas (una página por región y la de eventos). */
export function albumPages(collection: Collection): AlbumPage[] {
  const pages: AlbumPage[] = [];
  for (const entry of collectionStatus(collection)) {
    let page = pages.find((p) => p.id === entry.creature.album);
    if (!page) {
      page = { id: entry.creature.album, entries: [], complete: false };
      pages.push(page);
    }
    page.entries.push(entry);
  }
  for (const page of pages) page.complete = page.entries.every((e) => e.rescued);
  return pages;
}
