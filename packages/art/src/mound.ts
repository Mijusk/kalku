import { hex, newGrid, setPx, type Grid } from './grid.js';
import { OUTLINE } from './palette.js';

/**
 * Montoncito de tierra del cofre del día (#180): discreto, sin brillo. Con
 * `stones`, unas piedras encima puestas como en un marco de diez (dos filas
 * de cinco), para contarlas de un vistazo (de 5 a 8 años). Con `mark`, una X
 * roja encima (el montón ya señalado). 16 × 16, luz desde arriba a la izquierda.
 */
export function drawMound(stones = 0, mark = false): Grid {
  const g = newGrid(16, 16);
  const dark = hex('#6e4527');
  const mid = hex('#9a6a3c');
  const light = hex('#b88a55');
  // El montón: media elipse de la fila 6 a la 14.
  const rows: readonly [number, number][] = [
    [4, 11],
    [2, 13],
    [1, 14],
    [0, 15],
    [0, 15],
    [0, 15],
    [0, 15],
    [1, 14],
  ];
  rows.forEach(([from, to], i) => {
    const y = 6 + i;
    for (let x = from; x <= to; x++) {
      const edge = x === from || x === to || i === rows.length - 1;
      setPx(g, x, y, edge ? OUTLINE : x < (from + to) / 2 && i < 3 ? light : i > 4 ? dark : mid);
    }
  });
  for (let x = 4; x <= 11; x++) setPx(g, x, 5, OUTLINE);
  // Piedras: dos filas de cinco, 2 × 2 cada una, encima del montón.
  const stone = hex('#c9c4b8');
  const shade = hex('#8d887c');
  const n = Math.max(0, Math.min(10, Math.floor(stones)));
  for (let i = 0; i < n; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 1 + col * 3;
    const y = 8 + row * 3;
    setPx(g, x, y, stone);
    setPx(g, x + 1, y, stone);
    setPx(g, x, y + 1, shade);
    setPx(g, x + 1, y + 1, shade);
  }
  if (mark) {
    const red = hex('#d9453a');
    for (let i = 0; i < 5; i++) {
      setPx(g, 5 + i, i, red);
      setPx(g, 9 - i, i, red);
    }
  }
  return g;
}
