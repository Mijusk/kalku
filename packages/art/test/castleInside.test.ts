import { describe, expect, it } from 'vitest';
import {
  CASTLE_STYLES,
  drawCastleInside,
  drawFlyingKey,
  drawInsideDoor,
  drawInsideMotif,
  drawNoraNote,
  drawSleepZ,
  drawThrone,
  drawThroneDoor,
  EMPTY,
  getPx,
  greyedTiles,
  motifFits,
  motifTiles,
  OUTLINE,
  TILE_PX,
  type InsideOpener,
  type InsideTile,
  type LockSymbol,
  type MotifKind,
} from '../src/index.js';

const SMALL: InsideTile[] = [
  'wall', 'torch', 'window', 'wall',
  'wall', 'floor', 'carpet', 'wall',
  'wall', 'stairs', 'water', 'wall',
  'wall', 'column', 'plant', 'wall',
  'wall', 'wall', 'wall', 'wall',
];

const OPENERS: InsideOpener[] = ['door', 'portcullis', 'bridge', 'ladder', 'sluice'];
const MOTIFS: MotifKind[] = ['bunch', 'steps', 'tens', 'rows', 'channels'];

describe('castillos por dentro (dibujos)', () => {
  it.each(CASTLE_STYLES)('el interior de %s mide sus casillas y no deja huecos', (style) => {
    const g = drawCastleInside(style, 4, 5, SMALL);
    expect(g.width).toBe(4 * TILE_PX);
    expect(g.height).toBe(5 * TILE_PX);
    for (let i = 0; i < g.px.length; i++) expect(g.px[i]).not.toBe(EMPTY);
  });

  it('el gris solo tapa las casillas que se piden y no repite el color', () => {
    const g = drawCastleInside('sumas', 4, 5, SMALL);
    const grey = greyedTiles(g, (tx, ty) => tx === 1 && ty === 1);
    expect(getPx(grey, 0, 0)).toBe(EMPTY);
    const c = getPx(grey, TILE_PX + 4, TILE_PX + 4);
    expect(c).not.toBe(EMPTY);
    expect(c).not.toBe(getPx(g, TILE_PX + 4, TILE_PX + 4));
  });

  it('las puertas miden una casilla, con contorno, cerradas y abiertas, de frente y de lado', () => {
    const symbols: LockSymbol[] = ['rescue', 'painting', 'room', 'choice', 'lookout'];
    for (const symbol of symbols) {
      for (const side of [false, true]) {
        for (const open of [false, true]) {
          for (const opener of OPENERS) {
            const d = drawInsideDoor('restas', symbol, side, open, opener);
            expect([d.width, d.height]).toEqual([TILE_PX, TILE_PX]);
            expect([...d.px].includes(OUTLINE)).toBe(true);
          }
        }
      }
    }
  });

  it('la puerta del trono enciende tantas cerraduras como llaves', () => {
    const none = drawThroneDoor('sumas', 0, 4, false);
    const two = drawThroneDoor('sumas', 2, 4, false);
    expect([none.width, none.height]).toEqual([TILE_PX * 3, TILE_PX]);
    expect([...two.px].filter((c) => c === 0xffd84d).length).toBeGreaterThan([...none.px].filter((c) => c === 0xffd84d).length);
  });

  it('cerrado y abierto se ven distintos en cada forma de abrir', () => {
    for (const opener of OPENERS) {
      const shut = drawInsideDoor('tablas', 'room', false, false, opener);
      const open = drawInsideDoor('tablas', 'room', false, true, opener);
      expect([...shut.px].some((c, i) => c !== open.px[i])).toBe(true);
    }
  });

  it('cada cosa contable mide las casillas que dice motifTiles', () => {
    const cases: [MotifKind, number, number][] = [
      ['bunch', 3, 1],
      ['bunch', 10, 1],
      ['steps', 5, 1],
      ['tens', 10, 10],
      ['tens', 25, 10],
      ['rows', 12, 4],
      ['rows', 6, 3],
      ['channels', 12, 3],
      ['channels', 8, 4],
    ];
    for (const [kind, n, per] of cases) {
      expect(motifFits(kind, n, per)).toBe(true);
      for (const asleep of [false, true]) {
        const g = drawInsideMotif(kind, n, per, asleep);
        expect([g.width, g.height]).toEqual([motifTiles(kind, n, per) * TILE_PX, TILE_PX]);
        expect([...g.px].includes(OUTLINE)).toBe(true);
      }
    }
    expect(motifFits('rows', 7, 3)).toBe(false);
    expect(motifFits('steps', 9, 1)).toBe(false);
  });

  it('las cerraduras del trono llevan el dibujo de la cosa contable de su castillo', () => {
    const looks = MOTIFS.map((m) => drawThroneDoor('sumas', 4, 4, false, m).px.join(','));
    expect(new Set(looks).size).toBe(MOTIFS.length);
  });

  it('trono, llave, nota y «Zz» tienen dibujo', () => {
    expect([...drawSleepZ().px].some((c) => c !== EMPTY)).toBe(true);
    for (const g of [drawThrone('reparto'), drawFlyingKey(), drawNoraNote()]) expect([...g.px].some((c) => c !== EMPTY)).toBe(true);
  });
});
