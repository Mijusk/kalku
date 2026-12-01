import { describe, expect, it } from 'vitest';
import {
  answerFavor,
  buyFurniture,
  DEFAULT_HOME,
  FAVOR_LINKS,
  FAVORS_TREASURE,
  favorAnswer,
  favorStatus,
  favorText,
  favorsComplete,
  favorsReachable,
  getFurniture,
  homeState,
  NEW_FAVORS,
  ownsFurniture,
  parseFavors,
  REGION_STORIES,
  validateFavors,
  type StoryState,
} from '../src/index.js';

const [pradera, bosque, montes] = REGION_STORIES;
if (!pradera || !bosque || !montes) throw new Error('faltan regiones');
const inPradera: StoryState = { region: pradera.id, step: 2, count: 0, crystals: [] };
const praderaDone: StoryState = { region: pradera.id, step: pradera.steps.length, count: 0, crystals: [] };
const inBosque: StoryState = { region: bosque.id, step: 1, count: 0, crystals: [] };
const bosqueDone: StoryState = { region: bosque.id, step: bosque.steps.length, count: 0, crystals: [] };
const inMontes: StoryState = { region: montes.id, step: 0, count: 0, crystals: [] };

describe('cadena de favores (#148)', () => {
  it('es coherente: cada eslabón empieza donde acabó el anterior, con respuesta entera y textos en es y ca', () => {
    expect(validateFavors(REGION_STORIES)).toEqual([]);
    for (let i = 1; i < FAVOR_LINKS.length; i++) expect(FAVOR_LINKS[i]?.wants).toBe(FAVOR_LINKS[i - 1]?.gives);
    for (const link of FAVOR_LINKS) {
      for (const band of ['young', 'older'] as const) {
        expect(Number.isInteger(favorAnswer(link, band)), `${link.id} ${band}`).toBe(true);
        for (const locale of ['es', 'ca'] as const) {
          expect(favorText(link.problem, link, band, locale)).not.toMatch(/\{[ab]\}/);
          expect(favorText(link.hint, link, band, locale).trim()).not.toBe('');
        }
      }
    }
    // Pasa por las tres regiones.
    expect(new Set(FAVOR_LINKS.map((l) => l.region))).toEqual(new Set([pradera.id, bosque.id, montes.id]));
  });

  it('detecta una cadena rota', () => {
    const [a, b] = FAVOR_LINKS;
    if (!a || !b) throw new Error('sin eslabones');
    expect(validateFavors(REGION_STORIES, [a, { ...b, wants: 'mapa' }, ...FAVOR_LINKS.slice(2)]).some((e) => e.includes('pide mapa'))).toBe(true);
    expect(validateFavors(REGION_STORIES, [a, { ...b, young: [7, 2], op: '÷' }, ...FAVOR_LINKS.slice(2)]).some((e) => e.includes('entero'))).toBe(true);
  });

  it('empieza al terminar Pradera Uno y los eslabones de otra región esperan a que se abra', () => {
    expect(favorStatus(NEW_FAVORS, inPradera).kind).toBe('closed');
    expect(favorStatus(NEW_FAVORS, praderaDone)).toMatchObject({ kind: 'active', index: 0 });
    // Al terminar Pradera Uno se abre el Bosque; los Montes, al terminar el Bosque.
    const firstMontes = FAVOR_LINKS.findIndex((l) => l.region === montes.id);
    expect(favorsReachable(praderaDone)).toBe(firstMontes);
    expect(favorsReachable(inBosque)).toBe(firstMontes);
    expect(favorStatus({ step: firstMontes }, inBosque).kind).toBe('waiting');
    expect(favorStatus({ step: firstMontes }, bosqueDone).kind).toBe('active');
    expect(favorsReachable(inMontes)).toBe(FAVOR_LINKS.length);
  });

  it('fallar no cambia nada; acertar pasa al siguiente y el último termina la cadena', () => {
    let state = NEW_FAVORS;
    const wrong = answerFavor(state, inMontes, 'young', 999);
    expect(wrong.right).toBe(false);
    expect(wrong.state).toEqual(state);
    FAVOR_LINKS.forEach((link, i) => {
      const out = answerFavor(state, inMontes, 'older', favorAnswer(link, 'older'));
      expect(out.right).toBe(true);
      expect(out.done).toBe(i === FAVOR_LINKS.length - 1);
      state = out.state;
    });
    expect(favorsComplete(state)).toBe(true);
    expect(answerFavor(state, inMontes, 'older', 1).right).toBe(false);
    // En una región cerrada no se puede contestar.
    const firstMontes = FAVOR_LINKS.findIndex((l) => l.region === montes.id);
    const link = FAVOR_LINKS[firstMontes];
    if (!link) throw new Error('sin eslabón de los Montes');
    expect(answerFavor({ step: firstMontes }, inBosque, 'young', favorAnswer(link, 'young')).right).toBe(false);
  });

  it('el guardado tocado no salta eslabones', () => {
    expect(parseFavors({ step: 99 }, inPradera)).toEqual({ step: 0 });
    expect(parseFavors({ step: 99 }, praderaDone)).toEqual({ step: favorsReachable(praderaDone) });
    expect(favorsReachable(praderaDone)).toBeLessThan(FAVOR_LINKS.length);
    expect(parseFavors({ step: 2 }, praderaDone)).toEqual({ step: 2 });
    expect(parseFavors({ step: -4 }, inMontes)).toEqual({ step: 0 });
    expect(parseFavors({ step: 2.5 }, inMontes)).toEqual({ step: 0 });
    expect(parseFavors('x', inMontes)).toEqual({ step: 0 });
    expect(parseFavors({ step: FAVOR_LINKS.length }, inMontes)).toEqual({ step: FAVOR_LINKS.length });
  });

  it('el adorno final solo sale de la cadena, nunca con Cifras', () => {
    const tree = getFurniture('arbol-favores');
    if (!tree) throw new Error('sin árbol');
    expect(tree.get).toEqual({ kind: 'treasure', treasure: FAVORS_TREASURE.id });
    const rich = { owned: [], treasures: [], gems: [], xp: 999999 };
    expect(ownsFurniture(tree, homeState(rich, DEFAULT_HOME))).toBe(false);
    expect(buyFurniture(DEFAULT_HOME, rich, 999999, tree.id)).toMatchObject({ ok: false, reason: 'not-for-sale' });
    expect(ownsFurniture(tree, homeState({ ...rich, treasures: [FAVORS_TREASURE.id] }, DEFAULT_HOME))).toBe(true);
  });
});
