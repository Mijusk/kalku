import { afterEach, describe, expect, it, vi } from 'vitest';
import { winCastle, winRematch } from '@kalku/content';
import { announceGadgets, BIKE_GIFT_SEEN, gadgetNews } from '../src/gadgetNews';
import { defaultProgress, parseProgress, type PlayerProgress } from '../src/progress';

afterEach(() => vi.unstubAllGlobals());

/** Guardar sin navegador: lo que se escribe se queda aquí. */
function stubSave(): { saved: string[] } {
  const out = { saved: [] as string[] };
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: (_k: string, v: string) => out.saved.push(v) });
  return out;
}

function withCastles(...ids: string[]): PlayerProgress {
  const p = defaultProgress();
  p.castles = ids.reduce((s, id) => winCastle(s, id), p.castles);
  return parseProgress(JSON.parse(JSON.stringify(p)));
}

describe('artilugios en el guardado (mochila, 10 dic)', () => {
  it('lo que se lleva puesto solo puede ser lo que se tiene', () => {
    const p = { ...defaultProgress(), backpack: { big: ['varita', 'tambor'], small: ['remache'] } };
    expect(parseProgress(p).backpack).toEqual({ big: [], small: [] });
    const won = { ...p, castles: winCastle({}, 'castillo-sumas') };
    expect(parseProgress(won).backpack).toEqual({ big: ['varita'], small: [] });
  });

  it('la Bici de Bruno llega sola al ganar la Torre de las Restas', () => {
    expect(withCastles('castillo-sumas').gear).not.toContain('bici-justita');
    expect(withCastles('castillo-sumas', 'torre-restas').gear).toContain('bici-justita');
  });

  it('el nivel reluciente solo se guarda de lo que se tiene', () => {
    expect(parseProgress({ ...defaultProgress(), gadgetsShiny: ['varita', 'lupa'] }).gadgetsShiny).toEqual([]);
  });
});

describe('«¡Has conseguido…!» con lo nuevo de la mochila', () => {
  it('cada artilugio se enseña una vez, entra en la mochila si cabe y se apunta', async () => {
    const store = stubSave();
    const p = withCastles('castillo-sumas', 'torre-restas');
    p.castles = winRematch(p.castles, 'castillo-sumas');
    const news = gadgetNews(p);
    expect(news.fresh.sort()).toEqual(['goma', 'pluma-aina', 'varita']);
    expect(news.bike).toBe(true);
    // En el combate o en el castillo la bici espera: Bruno la trae en el mapa.
    await announceGadgets(p, { bike: false });
    expect(p.gadgetsSeen).toEqual(expect.arrayContaining(['varita', 'goma', 'pluma-aina']));
    expect(p.gadgetsSeen).not.toContain(BIKE_GIFT_SEEN);
    expect(gadgetNews(p).bike).toBe(true);
    await announceGadgets(p);
    expect(p.gadgetsSeen).toContain(BIKE_GIFT_SEEN);
    // Un grande y un pequeño: lo primero que cabe.
    expect(p.backpack.big).toHaveLength(1);
    expect(p.backpack.small).toEqual(['pluma-aina']);
    expect(store.saved.length).toBeGreaterThan(0);
    const again = gadgetNews(p);
    expect(again.fresh).toEqual([]);
    expect(again.bike).toBe(false);
  });

  it('sin nada nuevo no hace nada', async () => {
    const store = stubSave();
    await announceGadgets(defaultProgress());
    expect(store.saved).toEqual([]);
  });
});
