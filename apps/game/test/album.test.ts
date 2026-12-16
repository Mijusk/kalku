import { describe, expect, it } from 'vitest';
import { addToCollection, albumPages, CASTLES, CREATURES, EVENTS_ALBUM, MEDALS, NEW_MEDALS, scholarsInGame, TREASURE_SOURCES, winCastle } from '@kalku/content';
import { SKILL_IDS } from '@kalku/exercises';
import { albumSections, firstPick, GEMS_SECTION, MEDALS_SECTION, openingSection, SCHOLARS_SECTION, SEALS_SECTION, TREASURES_SECTION, turnPage, type AlbumState } from '../src/album';

const empty: AlbumState = { collection: [], gems: [], treasures: [], medals: NEW_MEDALS, castles: {}, scholars: [] };

describe('álbum como libro', () => {
  it('tiene una página por región y la de invitados, y al final sellos, sabias y sabios, gemas, tesoros y medallas', () => {
    const sections = albumSections(empty);
    const pages = albumPages([]).map((p) => p.id);
    expect(sections.map((s) => s.id)).toEqual([...pages, SEALS_SECTION, SCHOLARS_SECTION, GEMS_SECTION, TREASURES_SECTION, MEDALS_SECTION]);
    expect(pages).toContain(EVENTS_ALBUM);
    // Ninguna página se queda sin hueco: todas tienen algo que conseguir.
    for (const s of sections) expect(s.total).toBeGreaterThan(0);
    expect(sections.every((s) => s.have === 0 && !s.complete)).toBe(true);
  });

  it('cuenta lo que lleva en cada página y la marca completa cuando lo tiene todo', () => {
    const first = albumPages([])[0]!;
    let collection = addToCollection([], first.entries[0]!.creature.id, '2026-12-01');
    let page = albumSections({ ...empty, collection })[0]!;
    expect(page.have).toBe(1);
    expect(page.complete).toBe(false);
    for (const e of first.entries) collection = addToCollection(collection, e.creature.id, '2026-12-01');
    page = albumSections({ ...empty, collection })[0]!;
    expect(page.have).toBe(page.total);
    expect(page.complete).toBe(true);

    const full = albumSections({
      collection: CREATURES.reduce((c, cr) => addToCollection(c, cr.id, '2026-12-01'), collection),
      gems: SKILL_IDS,
      treasures: TREASURE_SOURCES.map((t) => t.treasure.id),
      medals: { halves: [], done: MEDALS.map((m) => m.id), claimed: [] },
      castles: CASTLES.reduce((state, c) => winCastle(state, c.id), {}),
      scholars: scholarsInGame().map((s) => s.id),
    });
    expect(full.every((s) => s.complete)).toBe(true);
    // Los sellos cuentan los Guardianes ganados, no las llaves sueltas.
    const seals = albumSections({ ...empty, castles: { 'castillo-sumas': { keys: ['patio'], won: false } } }).find((s) => s.id === SEALS_SECTION);
    expect(seals?.have).toBe(0);
  });

  it('la página de sabias y sabios tiene un hueco por castillo y cuenta a quien ya conoce (ids viejos o raros no cuentan)', () => {
    const page = (scholars: readonly string[]) => albumSections({ ...empty, scholars }).find((s) => s.id === SCHOLARS_SECTION);
    expect(page([])?.total).toBe(CASTLES.length);
    expect(page(['casamayor', 'no-existe'])?.have).toBe(1);
    // Quien aún no tiene castillo en el juego (Lovelace, en la Sala de los Autómatas) no ocupa hueco ni cuenta.
    expect(page(['lovelace'])?.have).toBe(0);
    // Ahmes ya tiene el Molino de los Trozos, Hipatia el Castillo del Mercado, Germain el de los Espejos,
    // Nightingale el Observatorio y Huygens la Torre del Reloj.
    expect(page(['huygens'])?.have).toBe(1);
    expect(page(['nightingale'])?.have).toBe(1);
    expect(page(['ahmes'])?.have).toBe(1);
    expect(page(['hipatia'])?.have).toBe(1);
    expect(page(['germain'])?.have).toBe(1);
  });

  it('se abre por la última página que miró; si no, por la región donde está', () => {
    const sections = albumSections(empty);
    const second = sections[1]!.id;
    expect(openingSection(sections, MEDALS_SECTION, second)).toBe(MEDALS_SECTION);
    expect(openingSection(sections, undefined, second)).toBe(second);
    expect(openingSection(sections, 'ya-no-existe', 'tampoco')).toBe(sections[0]!.id);
  });

  it('las flechas pasan página y dan la vuelta al llegar al final', () => {
    const sections = albumSections(empty);
    const ids = sections.map((s) => s.id);
    expect(turnPage(sections, ids[0]!, 1)).toBe(ids[1]);
    expect(turnPage(sections, ids[0]!, -1)).toBe(ids.at(-1));
    expect(turnPage(sections, ids.at(-1)!, 1)).toBe(ids[0]);
  });

  it('de cerca se ve primero la primera pegatina que ya tiene', () => {
    expect(firstPick([false, false, true, true])).toBe(2);
    expect(firstPick([false, false])).toBe(0);
    expect(firstPick([])).toBe(0);
  });
});
