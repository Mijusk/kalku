import { albumPages, castleProgress, CASTLES, gemStatus, MEDALS, scholarsInGame, TREASURE_SOURCES, type AlbumPage, type CastlesState, type Collection, type MedalsState } from '@kalku/content';

/**
 * El álbum como libro: una página por región (y la de invitados), y al final
 * los sellos de los castillos (#201), las sabias y sabios de los castillos
 * (docs/SABIOS.md), las gemas, los tesoros y las medallas. Aquí solo está qué páginas hay, cuánto
 * lleva el niño en cada una y cómo se pasa de una a otra; el dibujo está en
 * `CollectionScene`.
 */

export const SEALS_SECTION = 'sellos';
export const SCHOLARS_SECTION = 'sabios';
export const GEMS_SECTION = 'gemas';
export const TREASURES_SECTION = 'tesoros';
export const MEDALS_SECTION = 'medallas';

export type AlbumSection =
  | { kind: 'creatures'; id: string; have: number; total: number; complete: boolean; page: AlbumPage }
  | { kind: 'seals' | 'scholars' | 'gems' | 'treasures' | 'medals'; id: string; have: number; total: number; complete: boolean };

export interface AlbumState {
  collection: Collection;
  gems: readonly string[];
  treasures: readonly string[];
  medals: MedalsState;
  castles: CastlesState;
  /** Sabias y sabios que ya ha conocido (ids). */
  scholars: readonly string[];
}

function counted(have: number, total: number): { have: number; total: number; complete: boolean } {
  return { have, total, complete: total > 0 && have === total };
}

/** Las páginas del álbum, en el orden de las pestañas. */
export function albumSections(state: AlbumState): AlbumSection[] {
  const creatures: AlbumSection[] = albumPages(state.collection).map((page) => ({
    kind: 'creatures',
    id: page.id,
    page,
    ...counted(page.entries.filter((e) => e.rescued).length, page.entries.length),
  }));
  const gems = gemStatus(state.gems);
  const treasures = new Set(state.treasures);
  const medals = new Set(state.medals.done);
  // Un hueco por cada sabia o sabio de los castillos que ya existen.
  const scholars = scholarsInGame();
  const met = new Set(state.scholars);
  return [
    ...creatures,
    { kind: 'seals', id: SEALS_SECTION, ...counted(CASTLES.filter((c) => castleProgress(state.castles, c.id).won).length, CASTLES.length) },
    { kind: 'scholars', id: SCHOLARS_SECTION, ...counted(scholars.filter((s) => met.has(s.id)).length, scholars.length) },
    { kind: 'gems', id: GEMS_SECTION, ...counted(gems.filter((g) => g.earned).length, gems.length) },
    { kind: 'treasures', id: TREASURES_SECTION, ...counted(TREASURE_SOURCES.filter((t) => treasures.has(t.treasure.id)).length, TREASURE_SOURCES.length) },
    { kind: 'medals', id: MEDALS_SECTION, ...counted(MEDALS.filter((m) => medals.has(m.id)).length, MEDALS.length) },
  ];
}

/**
 * Por qué página se abre: la última que miró (si sigue existiendo); si no, la
 * de la región en la que está; si no, la primera.
 */
export function openingSection(sections: readonly AlbumSection[], last: string | undefined, at: string): string {
  if (last !== undefined && sections.some((s) => s.id === last)) return last;
  return sections.find((s) => s.id === at)?.id ?? sections[0]?.id ?? '';
}

/** La página de al lado (`step` 1 adelante, -1 atrás); de la última se pasa a la primera. */
export function turnPage(sections: readonly AlbumSection[], current: string, step: 1 | -1): string {
  if (sections.length === 0) return current;
  const index = Math.max(0, sections.findIndex((s) => s.id === current));
  const next = (index + step + sections.length) % sections.length;
  return sections[next]?.id ?? current;
}

/** Qué pegatina se ve de cerca al abrir una página: la primera que ya tiene; si no tiene ninguna, la primera. */
export function firstPick(owned: readonly boolean[]): number {
  const index = owned.indexOf(true);
  return index >= 0 ? index : 0;
}
