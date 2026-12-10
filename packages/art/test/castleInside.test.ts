import { describe, expect, it } from 'vitest';
import { CASTLE_STYLES, drawCastleInside, drawFlyingKey, drawInsideDoor, drawNoraNote, drawThrone, drawThroneDoor, EMPTY, getPx, greyedTiles, OUTLINE, TILE_PX, type InsideTile, type LockSymbol } from '../src/index.js';

const SMALL: InsideTile[] = [
  'wall', 'torch', 'window', 'wall',
  'wall', 'floor', 'carpet', 'wall',
  'wall', 'stairs', 'water', 'wall',
  'wall', 'column', 'plant', 'wall',
  'wall', 'wall', 'wall', 'wall',
];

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
          const d = drawInsideDoor('restas', symbol, side, open);
          expect([d.width, d.height]).toEqual([TILE_PX, TILE_PX]);
          expect([...d.px].includes(OUTLINE)).toBe(true);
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

  it('trono, llave y nota tienen dibujo', () => {
    for (const g of [drawThrone('reparto'), drawFlyingKey(), drawNoraNote()]) expect([...g.px].some((c) => c !== EMPTY)).toBe(true);
  });
});
