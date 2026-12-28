import { hex, newGrid, setPx, type Grid } from './grid.js';
import { OUTLINE } from './palette.js';

/**
 * El suelo del Corro (la arena de batallas, debate del 28 dic 2026): losas de
 * piedra que cada uno pinta de su color **y con su dibujo** (rombos ámbar
 * contra rayas azules), para que se distingan también sin ver los colores.
 */
export type SlabKind = 'stone' | 'amber' | 'blue';

/** Una losa: 16 × 10 píxeles, vista un poco desde arriba. */
export const SLAB = { width: 16, height: 10 } as const;

const FACE: Readonly<Record<SlabKind, { base: string; light: string; dark: string; mark: string }>> = {
  stone: { base: '#a9a596', light: '#c4c0b0', dark: '#837f72', mark: '#97937f' },
  amber: { base: '#f2a62e', light: '#ffc95c', dark: '#b86a10', mark: '#8a4a08' },
  blue: { base: '#3b78d0', light: '#6ba4f0', dark: '#1f4c94', mark: '#cfe4ff' },
};

/** ¿Lleva dibujo este punto de la losa? El rombo o las rayas ocupan el centro. */
function marked(kind: SlabKind, x: number, y: number): boolean {
  const { width, height } = SLAB;
  if (kind === 'amber') return Math.abs(x - (width - 1) / 2) / 4.5 + Math.abs(y - (height - 2) / 2) / 3 <= 1;
  if (kind === 'blue') return (x + y) % 5 < 2;
  // Piedra sin pintar: dos motas.
  return (x === 4 && y === 3) || (x === 11 && y === 6);
}

export function drawSlab(kind: SlabKind): Grid {
  const { width, height } = SLAB;
  const g = newGrid(width, height);
  const c = FACE[kind];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const corner = (x === 0 || x === width - 1) && (y === 0 || y === height - 1);
      const edge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      if (corner) continue;
      if (edge) setPx(g, x, y, OUTLINE);
      else if (marked(kind, x, y)) setPx(g, x, y, hex(c.mark));
      else if (y === 1 || x === 1) setPx(g, x, y, hex(c.light));
      else if (y === height - 2) setPx(g, x, y, hex(c.dark));
      else setPx(g, x, y, hex(c.base));
    }
  }
  return g;
}

/** Un eslabón de la Cadena que se lanza: de frente (el aro) o de canto (la barra). Se ponen alternos. */
export function drawChainLink(edge: boolean): Grid {
  const rows = edge ? ['.oooooo.', 'ollmmmdo', '.oooooo.'] : ['.oooooo.', 'ollllmmo', 'olo..omo', 'olo..odo', 'ommmmddo', '.oooooo.'];
  const paint: Readonly<Record<string, string>> = { l: '#e4e7ee', m: '#aab0be', d: '#747b8c' };
  const g = newGrid(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const color = paint[c];
      if (c === 'o') setPx(g, x, y, OUTLINE);
      else if (color) setPx(g, x, y, hex(color));
    }),
  );
  return g;
}

/** Filas del suelo: 36 losas en un corro (caben de sobra las 30 que se pueden pintar). */
export const CORRO_ROWS: readonly number[] = [6, 8, 8, 8, 6];

/** Medidas del corro en el mapa: 3 × 2 casillas de 16. */
export const CORRO_RING = { width: 48, height: 32 } as const;

/**
 * El Corro en el mapa: un redondel de losas en el suelo (se pisa), con unas
 * cuantas pintadas de cada color y un borde de piedras.
 */
export function drawCorroRing(): Grid {
  const { width, height } = CORRO_RING;
  const g = newGrid(width, height);
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const rim = hex('#837f72');
  const rimLight = hex('#c4c0b0');
  const kinds: readonly SlabKind[] = ['amber', 'stone', 'blue', 'stone', 'amber', 'blue', 'stone', 'amber', 'stone', 'blue', 'amber', 'stone'];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot((x - cx) / (width / 2), (y - cy) / (height / 2));
      if (d > 1) continue;
      if (d > 0.93) setPx(g, x, y, OUTLINE);
      else if (d > 0.8) setPx(g, x, y, x + y < cx + cy ? rimLight : rim);
      else {
        // Losas pequeñas de 8 × 6 con su junta oscura.
        const col = Math.floor(x / 8);
        const row = Math.floor(y / 6);
        const c = FACE[kinds[(col + row * 5) % kinds.length] as SlabKind];
        const joint = x % 8 === 0 || y % 6 === 0;
        setPx(g, x, y, joint ? hex('#5d5a50') : hex(x % 8 === 1 || y % 6 === 1 ? c.light : c.base));
      }
    }
  }
  return g;
}
