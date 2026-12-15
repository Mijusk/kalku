import { CASTLE_SPRITES } from './castleSprites.js';
import { EMPTY, getPx, hex, newGrid, setPx, tone, type Grid } from './grid.js';
import { GOLD, MATERIAL, OUTLINE, WHITE } from './palette.js';

/**
 * Dibujos del momento «¡Has conseguido…!»: el objeto suelto, recortado, para
 * que el personaje lo levante por encima de la cabeza.
 */

/** Una rejilla a partir de filas de texto: cada letra es un color, '.' es transparente. */
export function gridFromRows(rows: readonly string[], colors: Readonly<Record<string, number>>): Grid {
  const width = Math.max(0, ...rows.map((r) => [...r].length));
  const g = newGrid(width, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = colors[ch];
      if (color !== undefined) setPx(g, x, y, color);
    });
  });
  return g;
}

/** Quita los bordes transparentes. Una rejilla vacía queda de 1×1 (transparente). */
export function cropGrid(g: Grid): Grid {
  let x0 = g.width;
  let y0 = g.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      if (getPx(g, x, y) === EMPTY) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) return newGrid(1, 1);
  const out = newGrid(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) setPx(out, x - x0, y - y0, getPx(g, x, y));
  }
  return out;
}

/**
 * Una bamba vista de lado (11×6), con los colores de las bambas del
 * personaje: `main` el cuerpo, `lace` los cordones y la suela y, si las
 * hay, `wing` una pluma detrás.
 */
export function drawShoe(main: number, lace: number, wing?: number): Grid {
  const shoe = ['....kkkk...', '...kbbbbk..', '...kblblkk.', '..kbbbbbbbk', '.kllllllllk', '..kkkkkkkk.'];
  // La pluma sale del talón, pegada a la bamba.
  const feather = ['..ww', '.www', 'ww.', 'w.'];
  const rows = wing === undefined ? shoe : shoe.map((row, y) => {
    const f = feather[y] ?? '';
    return f + row.slice(f.length);
  });
  const colors: Record<string, number> = { k: OUTLINE, b: main, l: lace };
  if (wing !== undefined) colors.w = wing;
  return gridFromRows(rows, colors);
}

/** Herramientas de la historia que se pueden dibujar sueltas (las mismas que `ToolId` de `@kalku/content`). */
export type ToolArt = 'boots' | 'basket' | 'plank' | 'trufa' | 'block' | 'rope' | 'split' | 'scale' | 'shapes' | 'wind';

/** Herramientas nuevas del hito 11 (poderes de los sellos y Trufa), dibujadas como texto. */
const TOOL_ROWS: Readonly<Record<'plank' | 'block' | 'rope' | 'split' | 'scale' | 'shapes' | 'wind', { rows: readonly string[]; colors: Record<string, number> }>> = {
  // El Sello de las Formas (Castillo de los Espejos): un triángulo y un cuadrado de cristal, juntos.
  shapes: {
    rows: [
      '...k............',
      '..kwk...........',
      '..kwk...........',
      '.kwggk..........',
      '.kwggk.kkkkkkkk.',
      'kwgggbkkyyyyyyk.',
      'kwgggbkkyyyyyyk.',
      'kggggbbkyyyyyyk.',
      'kkkkkkkkyyyyyyk.',
      '.......kyyyyyyk.',
      '.......kkkkkkkk.',
    ],
    colors: { k: OUTLINE, w: hex('#ffffff'), g: hex('#92d4f7'), b: hex('#53a8e4'), y: hex('#ffe470') },
  },
  // El Sello de los Datos (Observatorio de las Nubes): tres ráfagas de viento y una barrita de gráfico.
  wind: {
    rows: [
      '................',
      '.kkkkkkkkk......',
      'kwwwwwwwwwk.....',
      '.kkkkkkkkwk.....',
      '........kk..kk..',
      '.kkkkkkkkkkkyk..',
      'kwwwwwwwwwwkyk..',
      '.kkkkkkkkkkkyk..',
      '..........kkyk..',
      '.kkkkkk..kykyk..',
      'kwwwwwwk.kykyk..',
      '.kkkkkwk.kykyk..',
      '.....kk..kkkkk..',
    ],
    colors: { k: OUTLINE, w: hex('#eef2f8'), y: hex('#ffe470') },
  },
  // La balanza de bolsillo (Castillo del Mercado): el brazo de latón y dos platos.
  scale: {
    rows: [
      '.......kk.......',
      '......kyyk......',
      'kkkkkkkyykkkkkkk',
      'kyyyyyyyyyyyyyyk',
      'kkkkkkkyykkkkkkk',
      '.k.....kyk....k.',
      '.k.....kyk....k.',
      'kkkk...kyk..kkkk',
      'kyyk...kyk..kyyk',
      '.kk..kkkyykk.kk.',
      '.....kddddddk...',
    ],
    colors: { k: OUTLINE, y: hex('#e0b84a'), d: tone(MATERIAL.corteza, 1) },
  },
  // La muela partidora (Molino de los Trozos): una muela redonda partida en cuatro trozos iguales.
  split: {
    rows: [
      '.....kkkkkk.....',
      '...kksssskmkk...',
      '..ksssssskmmmk..',
      '.kssssssskmmmmk.',
      '.ksssssskkmmmmk.',
      '.kkkkkkkkkkkkkk.',
      '.kmmmmmkkmmmmdk.',
      '.kmmmmmmkmmmmdk.',
      '..kmmmmmkmmmdk..',
      '...kkmmmkmdkk...',
      '.....kkkkkk.....',
    ],
    colors: { k: OUTLINE, s: tone(MATERIAL.piedra, 0), m: tone(MATERIAL.piedra, 1), d: tone(MATERIAL.piedra, 3) },
  },
  plank: {
    rows: [
      'kkkkkkkkkkkkkkkk',
      'kllllllllllllllk',
      'kltlllltllllltlk',
      'klllnlllllnllllk',
      'kttttttttttttttk',
      'kddddddddddddddk',
      'kkkkkkkkkkkkkkkk',
    ],
    colors: { k: OUTLINE, l: tone(MATERIAL.tierra, 0), t: tone(MATERIAL.tierra, 1), d: tone(MATERIAL.tierra, 3), n: tone(MATERIAL.piedra, 2) },
  },
  block: {
    rows: [
      '....kkkkkkk.....',
      '...kssssssdk....',
      '...ksmmmmmdk....',
      '...kkkkkkkkk....',
      '.......kbk......',
      '.......kbk......',
      '.......kbk......',
      '.......kbk......',
      '.......kbk......',
      '.......kkk......',
    ],
    colors: { k: OUTLINE, s: tone(MATERIAL.piedra, 0), m: tone(MATERIAL.piedra, 1), d: tone(MATERIAL.piedra, 3), b: tone(MATERIAL.corteza, 0) },
  },
  rope: {
    rows: [
      '....kkkkkkk.....',
      '..kkrrrrrrrkk...',
      '.krrkkkkkkkrrk..',
      '.krk.......krk..',
      '.krk.......krk..',
      '.krrkkkkkkkrrk..',
      '..kkrrrnrrrkk...',
      '....kkkkkkkrk...',
      '..........krk...',
      '..........knk...',
      '..........krk...',
      '..........kkk...',
    ],
    colors: { k: OUTLINE, r: tone(MATERIAL.arena, 1), n: tone(MATERIAL.tierra, 2) },
  },
};

/**
 * Las herramientas de la historia, de 16 px de ancho: botas de saltos, cesta
 * del reparto, tablón, mazo, cuerda de nudos y Trufa. Luz desde arriba a la
 * izquierda y contorno oscuro.
 */
export function drawTool(tool: ToolArt): Grid {
  const wood = MATERIAL.tierra;
  if (tool === 'plank' || tool === 'block' || tool === 'rope' || tool === 'split' || tool === 'scale' || tool === 'shapes' || tool === 'wind') return gridFromRows(TOOL_ROWS[tool].rows, TOOL_ROWS[tool].colors);
  if (tool === 'trufa') {
    const spec = CASTLE_SPRITES.trufa;
    const colors: Record<string, number> = {};
    for (const [c, v] of Object.entries(spec.palette)) colors[c] = c === 'k' ? OUTLINE : hex(v);
    return gridFromRows(spec.rows.slice(3, 15), colors);
  }
  if (tool === 'boots') {
    return gridFromRows(
      [
        '.kkkk....kkkk...',
        '.kltk....kltk...',
        '.kltk....kltk...',
        '.kyyk....kyyk...',
        '.kltk....kltk...',
        '.klttkk..klttkk.',
        '.kltttdk.kltttdk',
        '.kkkkkkk.kkkkkkk',
        '...sk.......sk..',
        '...ks.......ks..',
        '...sk.......sk..',
        '..kkkk.....kkkk.',
      ],
      { k: OUTLINE, l: tone(wood, 0), t: tone(wood, 2), d: tone(wood, 3), y: GOLD, s: tone(MATERIAL.piedra, 1) },
    );
  }
  return gridFromRows(
    [
      '.....kkkkkk.....',
      '....kt....tk....',
      '...kt......tk...',
      '...kt......tk...',
      '..kkkkkkkkkkkk..',
      '..kllllllllllk..',
      '..ktltltltltlk..',
      '..kltltltltltk..',
      '...ktltltltlk...',
      '...kltltltltk...',
      '....kddddddk....',
      '....kkkkkkkk....',
    ],
    { k: OUTLINE, l: tone(wood, 0), t: tone(wood, 2), d: tone(wood, 3) },
  );
}

/** Destello blanco para poner junto al objeto (5×5). */
export function drawTwinkle(): Grid {
  return gridFromRows(['..w..', '..w..', 'wwyww', '..w..', '..w..'], { w: WHITE, y: GOLD });
}
