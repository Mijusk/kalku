import { describe, expect, it } from 'vitest';
import {
  ACTIVE_COMBOS,
  activeCombos,
  autoEquip,
  backpackSlots,
  BIG_GADGETS,
  COMBOS,
  countComboMisses,
  EMPTY_BACKPACK,
  equipBlock,
  equipGadget,
  findCombo,
  gadgetAvailable,
  gadgetLevel,
  gadgetsOwned,
  GADGETS,
  getBigGadget,
  hintsFrom,
  NEW_MEDALS,
  NEW_STUDY,
  NEW_TRICK_BOOK,
  overlapsIn,
  parseBackpack,
  parseTrickBook,
  sourceText,
  SCHOLAR_COMBO_IDS,
  SMALL_GADGETS,
  trickPages,
  UNI_COMBO_HINT_AFTER,
  unequipGadget,
  uniComboHints,
  validateGadgets,
  winCastle,
  winRematch,
  type Backpack,
  type CastlesState,
  type GadgetProgress,
} from '../src/index.js';
import { createProfile } from '@kalku/exercises';
import { drawGadget, hasGadgetArt } from '@kalku/art';

const NOTHING: GadgetProgress = { castles: {}, treasures: [], collection: [], study: NEW_STUDY, medals: NEW_MEDALS };
const won = (...ids: string[]): CastlesState => ids.reduce<CastlesState>((s, id) => winCastle(s, id), {});

describe('artilugios como datos (guion de 3.º, debate de la mochila)', () => {
  it('10 grandes, 34 pequeños y 9 combos, sin errores en los datos', () => {
    expect(BIG_GADGETS).toHaveLength(10);
    expect(SMALL_GADGETS).toHaveLength(34);
    expect(COMBOS).toHaveLength(9);
    expect(validateGadgets()).toEqual([]);
  });

  it('los combos que citan las sabias y sabios son los mismos que los del cuaderno', () => {
    expect([...SCHOLAR_COMBO_IDS].sort()).toEqual(COMBOS.map((c) => c.id).sort());
  });

  it('todo texto existe en castellano y en catalán', () => {
    for (const g of GADGETS) {
      for (const text of [g.name, g.line, sourceText(g.source)]) {
        expect(text.es.length, g.id).toBeGreaterThan(0);
        expect(text.ca.length, g.id).toBeGreaterThan(0);
      }
    }
    for (const c of COMBOS) for (const text of [c.name, c.line, c.hint.text, c.uniHint]) expect(text.es.length > 0 && text.ca.length > 0, c.id).toBe(true);
  });

  it('se pueden conseguir ya los 5 grandes de los castillos que existen, 13 pequeños y 3 combos', () => {
    expect(BIG_GADGETS.filter(gadgetAvailable).map((g) => g.id)).toEqual(['varita', 'goma', 'lupa', 'tambor', 'paraguas']);
    expect(SMALL_GADGETS.filter(gadgetAvailable)).toHaveLength(13);
    expect(COMBOS.filter((c) => c.pieces.every((p) => GADGETS.some((g) => g.id === p && gadgetAvailable(g)))).map((c) => c.id).sort()).toEqual(['aguacero', 'borron-cuenta-nueva', 'pizarra-llena']);
  });

  it('todo lo que se puede conseguir tiene su dibujo por código (12 × 12 los grandes, 9 × 9 los pequeños)', () => {
    for (const g of GADGETS.filter(gadgetAvailable)) {
      expect(hasGadgetArt(g.id), g.id).toBe(true);
      const art = drawGadget(g.id);
      expect(art.width, g.id).toBe(BIG_GADGETS.some((b) => b.id === g.id) ? 12 : 9);
    }
  });

  it('nada se compra: cada artilugio sale de jugar y aprender, siempre del mismo sitio', () => {
    const kinds = new Set(GADGETS.map((g) => g.source.kind));
    for (const kind of kinds) expect(['castle', 'rematch', 'secret', 'album', 'study', 'medal', 'medals', 'later']).toContain(kind);
    // Un sitio, un artilugio (menos los que aún no existen).
    const sources = GADGETS.filter((g) => g.source.kind !== 'later').map((g) => JSON.stringify(g.source));
    expect(new Set(sources).size).toBe(sources.length);
  });

  it('sin haber hecho nada no se tiene nada; cada castillo y su revancha dan lo suyo', () => {
    expect(gadgetsOwned(NOTHING)).toEqual([]);
    expect(gadgetsOwned({ ...NOTHING, castles: won('castillo-sumas') })).toEqual(['varita']);
    const rematch = winRematch(won('castillo-sumas', 'torre-restas'), 'castillo-sumas');
    expect(gadgetsOwned({ ...NOTHING, castles: rematch }).sort()).toEqual(['goma', 'pluma-aina', 'varita']);
    // La revancha solo cuenta con el castillo ganado.
    expect(winRematch({}, 'castillo-sumas')).toEqual({});
  });

  it('lo que aún no existe no se puede conseguir aunque se haga todo', () => {
    const all = won('castillo-sumas', 'torre-restas', 'castillo-decenas', 'fortaleza-tablas', 'palacio-reparto');
    for (const g of gadgetsOwned({ ...NOTHING, castles: all })) expect(gadgetAvailable(GADGETS.find((x) => x.id === g)!)).toBe(true);
  });

  it('un grande es reluciente cuando domina lo de su castillo, y ya no baja', () => {
    const varita = getBigGadget('varita')!;
    expect(gadgetLevel(varita, createProfile())).toBe('normal');
    expect(gadgetLevel(varita, createProfile(), ['varita'])).toBe('shiny');
  });
});

describe('la mochila', () => {
  const owned = ['varita', 'goma', 'lupa', 'remache', 'hebilla', 'pluma-aina', 'cubo-remo'];

  it('de 5 a 8 años, un grande y un pequeño; de 8 a 12, dos y dos tras la Fortaleza de las Tablas', () => {
    expect(backpackSlots('young', {})).toEqual({ big: 1, small: 1 });
    expect(backpackSlots('young', won('fortaleza-tablas'))).toEqual({ big: 1, small: 1 });
    expect(backpackSlots('older', {})).toEqual({ big: 1, small: 1 });
    expect(backpackSlots('older', won('fortaleza-tablas'))).toEqual({ big: 2, small: 2 });
  });

  it('un grande por botón, un pequeño por color, y no más de los huecos', () => {
    const two = { big: 2, small: 2 };
    let pack: Backpack = equipGadget(EMPTY_BACKPACK, 'varita', owned, two);
    expect(equipBlock(pack, 'lupa', owned, two)).toBe('sameSlot');
    expect(equipBlock(pack, 'goma', owned, two)).toBeUndefined();
    pack = equipGadget(pack, 'remache', owned, two);
    expect(equipBlock(pack, 'hebilla', owned, two)).toBe('sameColor');
    pack = equipGadget(pack, 'pluma-aina', owned, two);
    expect(equipBlock(pack, 'cubo-remo', owned, two)).toBe('full');
    expect(equipBlock(pack, 'tambor', owned, two)).toBe('notOwned');
    // No muta y quitar deja el hueco.
    expect(EMPTY_BACKPACK).toEqual({ big: [], small: [] });
    expect(unequipGadget(pack, 'remache').small).toEqual(['pluma-aina']);
  });

  it('al leer lo guardado solo se lleva lo que se tiene y cabe', () => {
    expect(parseBackpack({ big: ['varita', 'tambor'], small: ['remache', 'hebilla', 'x'] }, owned, { big: 1, small: 1 })).toEqual({ big: ['varita'], small: ['remache'] });
    expect(parseBackpack('nada', owned, { big: 1, small: 1 })).toEqual(EMPTY_BACKPACK);
  });

  it('lo nuevo entra solo si hay sitio', () => {
    const one = { big: 1, small: 1 };
    expect(autoEquip(EMPTY_BACKPACK, ['varita', 'goma'], owned, one)).toEqual({ big: ['varita'], small: [] });
  });

  it('los combos se activan con las dos piezas: uno de 5 a 8, dos de 8 a 12', () => {
    expect(ACTIVE_COMBOS).toEqual({ young: 1, older: 2 });
    const pack: Backpack = { big: ['goma', 'varita'], small: ['sacapuntas', 'esponja-aina'] };
    expect(activeCombos(pack, 'young')).toHaveLength(1);
    expect(activeCombos(pack, 'older').sort()).toEqual(['borron-cuenta-nueva', 'pizarra-llena']);
  });

  it('avisa de lo que se pisa: la goma y el botón curan, y solo se cura 1 ♥ por combate', () => {
    expect(overlapsIn({ big: ['goma'], small: ['boton-tecla'] })).toHaveLength(1);
    expect(overlapsIn({ big: ['goma'], small: [] })).toHaveLength(0);
  });
});

describe('el cuaderno de trucos', () => {
  it('cuenta los combates con las dos piezas sin que salga, y Uni da pista a los tres', () => {
    let book = NEW_TRICK_BOOK;
    for (let i = 0; i < UNI_COMBO_HINT_AFTER - 1; i += 1) book = countComboMisses(book, ['aguacero'], []);
    expect(uniComboHints(book, ['aguacero'])).toEqual([]);
    book = countComboMisses(book, ['aguacero'], []);
    expect(uniComboHints(book, ['aguacero'])).toEqual(['aguacero']);
    // Si sale, se apunta y ya no hay pista.
    book = findCombo(book, 'aguacero');
    expect(book.found).toEqual(['aguacero']);
    expect(uniComboHints(book, ['aguacero'])).toEqual([]);
    expect(countComboMisses(book, ['aguacero'], [])).toEqual(book);
  });

  it('lee lo guardado sin fiarse', () => {
    expect(parseTrickBook(null)).toEqual(NEW_TRICK_BOOK);
    expect(parseTrickBook({ found: ['aguacero', 'nada', 'aguacero'], misses: { aguacero: 2, x: 9, 'pizarra-llena': -1 } }).found).toEqual(['aguacero']);
  });

  it('una página por combo de su edad: en blanco, con la pista o descubierta', () => {
    const young = trickPages(NOTHING, NEW_TRICK_BOOK, EMPTY_BACKPACK, 'young');
    const older = trickPages(NOTHING, NEW_TRICK_BOOK, EMPTY_BACKPACK, 'older');
    expect(young.length).toBeLessThanOrEqual(older.length);
    expect(older.every((p) => !p.found && !p.ready)).toBe(true);
    // Las pistas las da quien da la pieza: al conseguirla se puede leer.
    for (const c of COMBOS) expect(hintsFrom(c.hint.from).some((h) => h.id === c.id) || c.hint.from.kind === 'later').toBe(true);
  });
});
