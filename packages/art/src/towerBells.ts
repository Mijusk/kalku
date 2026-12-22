import { hex, newGrid, setPx, type Grid } from './grid.js';
import { OUTLINE } from './palette.js';

/**
 * Las tres campanas de la torre (la prueba del orden, 22 dic 2026). Cada una
 * tiene su color y su dibujo (un punto, una raya y una cruz): se distinguen
 * también sin ver los colores.
 */

export const TOWER_BELL_PX = 14;
export const TOWER_BELLS = 3;

/** `c` cuerpo, `l` luz, `s` sombra, `k` contorno, `m` la marca (que cambia en cada una). */
const BODY = [
  '......kk......',
  '.....kllk.....',
  '....kkkkkk....',
  '...kllccccsk..',
  '..kllcccccsk..',
  '..klcccccccsk.',
  '..klcccccccsk.',
  '..klcccccccsk.',
  '.kllcccccccsk.',
  '.klccccccccssk',
  'kllccccccccssk',
  'kkkkkkkkkkkkkk',
  '.....kssk.....',
  '......kk......',
] as const;

/** La marca de cada campana, en crema con borde oscuro, dentro del cuerpo (columna 4, fila 4). */
const MARKS = [
  ['......', '..kk..', '.kwwk.', '.kwwk.', '..kk..', '......'],
  ['......', 'kkkkkk', 'kwwwwk', 'kwwwwk', 'kkkkkk', '......'],
  ['..kk..', 'kkwwkk', 'kwwwwk', 'kwwwwk', 'kkwwkk', '..kk..'],
] as const;

const COLORS = [
  { l: '#ffb3a8', c: '#e0523f', s: '#a8322a' },
  { l: '#a9d4ff', c: '#3b7dd8', s: '#24539a' },
  { l: '#ffe9a0', c: '#f2b632', s: '#c0841c' },
] as const;

/** La campana `kind` (0, 1 o 2), de 14 × 14. */
export function drawTowerBell(kind: number): Grid {
  const g = newGrid(TOWER_BELL_PX, TOWER_BELL_PX);
  const ramp = COLORS[kind % TOWER_BELLS] ?? COLORS[0];
  const colors: Readonly<Record<string, number>> = { k: OUTLINE, w: hex('#fffaf0'), l: hex(ramp.l), c: hex(ramp.c), s: hex(ramp.s) };
  const paint = (rows: readonly string[], ox: number, oy: number): void =>
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = colors[row[x] ?? '.'];
        if (color !== undefined) setPx(g, ox + x, oy + y, color);
      }
    });
  paint(BODY, 0, 0);
  paint(MARKS[kind % TOWER_BELLS] ?? MARKS[0], 4, 4);
  return g;
}
