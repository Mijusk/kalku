import { hex, newGrid, setPx, type Grid } from './grid.js';

/**
 * El laberinto de setos de la entrada (22 dic 2026): camino de tierra clara y
 * setos verdes con flores, como la Pradera. Cada casilla mide 16 píxeles y
 * los setos 4, así que caben los personajes del mapa.
 */

export const MAZE_FLOOR_PX = 16;
export const MAZE_HEDGE_PX = 4;
/** De una casilla a la siguiente. */
export const MAZE_PITCH_PX = MAZE_FLOOR_PX + MAZE_HEDGE_PX;

export function mazeSidePx(size: number): number {
  return size * MAZE_PITCH_PX + MAZE_HEDGE_PX;
}

const FLOOR = hex('#efd9a7');
const PEBBLE = hex('#dcc08a');
const HEDGE = hex('#2f7d3b');
const HEDGE_LIGHT = hex('#55a84f');
const HEDGE_DARK = hex('#1d5530');
const FLOWER = hex('#ffd84d');

/** El laberinto entero. `open[c]` son las casillas a las que se puede pasar desde `c`. */
export function drawMaze(size: number, open: readonly (readonly number[])[]): Grid {
  const side = mazeSidePx(size);
  const g = newGrid(side, side);
  /** ¿Es camino el punto (x, y)? Dentro de una casilla o en un paso abierto. */
  const floor = (x: number, y: number): boolean => {
    if (x < MAZE_HEDGE_PX || y < MAZE_HEDGE_PX || x >= side - MAZE_HEDGE_PX || y >= side - MAZE_HEDGE_PX) return false;
    const cx = Math.floor(x / MAZE_PITCH_PX);
    const cy = Math.floor(y / MAZE_PITCH_PX);
    const inX = x % MAZE_PITCH_PX >= MAZE_HEDGE_PX;
    const inY = y % MAZE_PITCH_PX >= MAZE_HEDGE_PX;
    if (inX && inY) return true;
    if (!inX && !inY) return false;
    const cell = cy * size + cx;
    return open[cell]?.includes(inX ? cell - size : cell - 1) ?? false;
  };
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      if (floor(x, y)) {
        setPx(g, x, y, (x * 7 + y * 13) % 61 === 0 ? PEBBLE : FLOOR);
        continue;
      }
      // La luz viene de arriba: borde claro donde encima hay camino y oscuro donde lo hay debajo.
      const lit = floor(x, y - 1) || floor(x - 1, y);
      const shade = floor(x, y + 1) || floor(x + 1, y);
      const leaf = (x * 5 + y * 3) % 7 === 0;
      const flower = (x * 11 + y * 17) % 149 === 0;
      setPx(g, x, y, flower && !shade ? FLOWER : shade ? HEDGE_DARK : lit || leaf ? HEDGE_LIGHT : HEDGE);
    }
  }
  return g;
}
