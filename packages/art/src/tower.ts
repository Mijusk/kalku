import { hex, newGrid, setPx, type Grid } from './grid.js';
import { OUTLINE } from './palette.js';

/** Medidas de la Torre del día en el mapa: 2 × 5 casillas. */
export const TOWER_ART = { width: 32, height: 80, floors: 10, block: 6 } as const;

/** Colores de los bloques de juguete, de abajo arriba (se repiten). */
const BLOCKS = ['#d9573a', '#f2c14e', '#3a7bd5', '#5fae5a'] as const;

/** Un color un poco más claro u oscuro (luz desde arriba a la izquierda). */
function shade(color: string, amount: number): string {
  const n = parseInt(color.slice(1), 16);
  const ch = (v: number): number => Math.max(0, Math.min(255, Math.round(v + amount)));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/**
 * Torre del día (#181): diez bloques de juguete apilados, con almenas y un
 * banderín arriba y la puerta en el de abajo. Las ventanas de los `lit` pisos
 * subidos hoy están encendidas. 32 × 80, luz desde arriba a la izquierda.
 */
export function drawTower(lit = 0): Grid {
  const { width, height, floors, block } = TOWER_ART;
  const g = newGrid(width, height);
  const left = 5;
  const right = width - 6;
  const bottom = height - 1;
  const on = Math.max(0, Math.min(floors, Math.floor(lit)));
  for (let k = 1; k <= floors; k++) {
    const top = bottom - k * block + 1;
    const base = BLOCKS[(k - 1) % BLOCKS.length] as string;
    const light = hex(shade(base, 40));
    const mid = hex(base);
    const dark = hex(shade(base, -50));
    for (let y = top; y < top + block; y++) {
      for (let x = left; x <= right; x++) {
        const edge = x === left || x === right || y === top;
        setPx(g, x, y, edge ? OUTLINE : x <= left + 2 ? light : x >= right - 2 ? dark : mid);
      }
    }
    if (k === 1) {
      // La puerta: un arco oscuro de madera.
      const wood = hex('#6e4527');
      for (let y = top + 1; y < top + block; y++) for (let x = 13; x <= 18; x++) setPx(g, x, y, x === 13 || x === 18 || y === top + 1 ? OUTLINE : wood);
      continue;
    }
    const glow = k <= on ? hex('#ffe066') : hex('#2b2b40');
    for (let y = top + 2; y <= top + 4; y++) for (let x = 14; x <= 17; x++) setPx(g, x, y, glow);
  }
  // Almenas encima del piso 10.
  const stone = hex('#b8b2a6');
  const roof = bottom - floors * block;
  for (let x = left; x <= right; x++) setPx(g, x, roof, OUTLINE);
  for (const from of [left, left + 6, left + 12, left + 18]) {
    for (let y = roof - 4; y < roof; y++) for (let x = from; x <= Math.min(right, from + 3); x++) setPx(g, x, y, x === from || x === Math.min(right, from + 3) || y === roof - 4 ? OUTLINE : stone);
  }
  // El mástil y el banderín.
  const pole = hex('#5a4632');
  for (let y = 1; y < roof - 4; y++) setPx(g, 15, y, pole);
  const flag = hex('#ff6b4a');
  for (let y = 1; y <= 5; y++) for (let x = 16; x <= 16 + (y <= 3 ? y + 2 : 8 - y); x++) setPx(g, x, y, flag);
  return g;
}
