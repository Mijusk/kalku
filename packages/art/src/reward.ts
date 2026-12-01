import { EMPTY, getPx, newGrid, setPx, tone, type Grid } from './grid.js';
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

/** Herramientas de la historia que se pueden dibujar sueltas. */
export type ToolArt = 'boots' | 'basket';

/**
 * Las botas de saltos (sobre sus muelles) y la cesta del reparto, de 16 px,
 * con la luz desde arriba a la izquierda y contorno oscuro.
 */
export function drawTool(tool: ToolArt): Grid {
  const wood = MATERIAL.tierra;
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
