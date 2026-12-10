import { createRng } from '@kalku/exercises';
import type { Landscape } from '@kalku/world';
import { hex, light, newGrid, setPx, shape, tone, type Grid, type Ramp } from './grid.js';
import { GOLD, FOAM, MATERIAL, OUTLINE, WHITE } from './palette.js';
import { drawTree, paintGrass, TILE_PX } from './tiles.js';

/**
 * Paisajes de los barrios (#230, #232) como datos: el suelo, las formas de
 * árbol y los adornos de cada uno. Todo se dibuja por código con las reglas de
 * siempre (luz desde arriba a la izquierda, contorno oscuro, casillas de 16 px).
 */

const ramp = (...colors: string[]): Ramp => colors.map(hex);

/** Suelos: la hierba de siempre, la del bosque espeso, la seca de la colina y la nieve. */
export const GROUNDS = {
  verde: MATERIAL.hierba,
  oscura: ramp('#93cf63', '#5fae4a', '#43893c', '#2d6238'),
  seca: ramp('#d3dc80', '#b0c25e', '#8ea24c', '#66793c'),
  nieve: ramp('#ffffff', '#e6eff7', '#c6d5e3', '#93a8bd'),
} as const satisfies Record<string, Ramp>;

export type GroundId = keyof typeof GROUNDS;
export const GROUND_IDS = Object.keys(GROUNDS) as GroundId[];

/** Colores de cada forma de árbol. */
const LEAVES = {
  pino: ramp('#7fcf8c', '#45a062', '#2c7a4c', '#1c5236'),
  abedul: ramp('#e3f59a', '#b4dc5e', '#86bb45', '#567f33'),
  roble: ramp('#74c25e', '#479a48', '#2f763c', '#1d522c'),
  sauce: ramp('#c4e887', '#93c862', '#66a14a', '#427338'),
  junco: ramp('#a9d46a', '#77ad48', '#4f8638', '#34602c'),
} as const;

/** Formas de árbol (y de lo que no se pisa como un árbol: arbustos y juncos). */
export type TreeShape = 'round' | 'pine' | 'snowPine' | 'fruit' | 'birch' | 'oak' | 'willow' | 'bush' | 'reed';
export const TREE_SHAPES: readonly TreeShape[] = ['round', 'pine', 'snowPine', 'fruit', 'birch', 'oak', 'willow', 'bush', 'reed'];

/** Adornos que se pisan, sobre el suelo: dan variedad sin cambiar por dónde se anda. */
export type DecorKind = 'pebble' | 'clover' | 'mushroom' | 'leaves' | 'tuft' | 'snowdrift' | 'shell' | 'sprout';
export const DECOR_KINDS: readonly DecorKind[] = ['pebble', 'clover', 'mushroom', 'leaves', 'tuft', 'snowdrift', 'shell', 'sprout'];

/** Lo que lleva encima una roca grande: nieve (los Montes), nada o musgo. */
export type BoulderTop = 'snow' | 'bare' | 'moss';
export const BOULDER_TOPS: readonly BoulderTop[] = ['snow', 'bare', 'moss'];

/** Cómo se ve un paisaje. Las listas se eligen por casilla con la semilla (repetir una forma la hace más común). */
export interface LandscapeArt {
  readonly ground: GroundId;
  readonly trees: readonly TreeShape[];
  readonly decor: readonly DecorKind[];
  /** Parte de la hierba lisa que lleva un adorno (0–1). */
  readonly decorChance: number;
  readonly boulder: BoulderTop;
  /** Suelo de lo alto (#234), si es distinto: así la colina se ve de otro color que lo de abajo. */
  readonly topGround?: GroundId;
}

/** El paisaje de cada barrio. */
export const LANDSCAPE_ART: Readonly<Record<Landscape, LandscapeArt>> = {
  prado: { ground: 'verde', trees: ['round', 'round', 'round', 'fruit'], decor: ['pebble', 'clover'], decorChance: 0.05, boulder: 'bare' },
  huerto: { ground: 'seca', trees: ['fruit', 'fruit', 'bush'], decor: ['sprout', 'sprout', 'pebble'], decorChance: 0.1, boulder: 'bare' },
  colina: { ground: 'verde', topGround: 'seca', trees: ['pine', 'round', 'bush'], decor: ['tuft', 'pebble'], decorChance: 0.08, boulder: 'bare' },
  bosqueClaro: { ground: 'verde', trees: ['birch', 'round', 'round'], decor: ['clover', 'mushroom', 'leaves'], decorChance: 0.06, boulder: 'moss' },
  bosqueEspeso: { ground: 'oscura', trees: ['oak', 'oak', 'pine'], decor: ['mushroom', 'leaves', 'leaves'], decorChance: 0.09, boulder: 'moss' },
  arroyo: { ground: 'oscura', trees: ['willow', 'round', 'bush'], decor: ['clover', 'pebble'], decorChance: 0.06, boulder: 'moss' },
  falda: { ground: 'verde', trees: ['pine', 'pine', 'round'], decor: ['pebble', 'tuft'], decorChance: 0.06, boulder: 'bare' },
  roquedal: { ground: 'seca', trees: ['pine', 'bush'], decor: ['pebble', 'pebble', 'tuft'], decorChance: 0.1, boulder: 'snow' },
  cima: { ground: 'nieve', trees: ['snowPine', 'snowPine', 'pine'], decor: ['snowdrift', 'pebble'], decorChance: 0.08, boulder: 'snow' },
  orilla: { ground: 'verde', trees: ['willow', 'round'], decor: ['shell', 'pebble'], decorChance: 0.06, boulder: 'bare' },
  islas: { ground: 'verde', trees: ['round', 'bush', 'fruit'], decor: ['shell', 'clover'], decorChance: 0.06, boulder: 'bare' },
  juncal: { ground: 'oscura', trees: ['reed', 'reed', 'willow'], decor: ['clover', 'pebble'], decorChance: 0.05, boulder: 'moss' },
  gruta: { ground: 'oscura', trees: ['bush', 'pine'], decor: ['mushroom', 'pebble'], decorChance: 0.08, boulder: 'moss' },
};

/** Paisaje de un mapa sin barrios: la pradera de siempre. */
export const DEFAULT_LANDSCAPE: Landscape = 'prado';

/** Sombra redonda del árbol en el suelo. */
function shadow(g: Grid, ground: Ramp, cx: number, cy: number, rx: number, ry: number): void {
  for (let py = 0; py < TILE_PX; py++) {
    for (let px = 0; px < TILE_PX; px++) {
      const u = (px + 0.5 - cx) / rx;
      const v = (py + 0.5 - cy) / ry;
      if (u * u + v * v <= 1) setPx(g, px, py, tone(ground, 3));
    }
  }
}

function trunk(g: Grid, x0: number, x1: number, y0: number, color: Ramp = MATERIAL.corteza): void {
  shape(g, 0, 0, TILE_PX, TILE_PX, (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= 15, (x) => (x < (x0 + x1) / 2 ? tone(color, 0) : tone(color, 1)), OUTLINE);
}

/** Copa hecha de círculos, con luz desde arriba a la izquierda. */
function crown(g: Grid, blobs: readonly (readonly [number, number, number])[], leaves: Ramp, cx = 8, cy = 7.4, rx = 7.2, ry = 6.4): void {
  shape(
    g, 0, 0, TILE_PX, TILE_PX,
    (x, y) => blobs.some(([bx, by, r]) => (x - bx) ** 2 + (y - by) ** 2 <= r * r),
    (x, y, px, py) => tone(leaves, light((x - cx) / rx, (y - cy) / ry, px, py)),
    OUTLINE,
  );
}

/** Pino de tres pisos; con nieve en lo alto de cada piso si `snow`. */
function drawPine(g: Grid, ground: Ramp, snow: boolean): void {
  shadow(g, ground, 8.5, 14.2, 5.5, 1.8);
  trunk(g, 6.8, 9.2, 12);
  const tiers = [
    [1, 5.5, 0.8, 3.4],
    [4, 9.5, 1.8, 5.2],
    [7.5, 13.2, 2.6, 6.8],
  ] as const;
  const tierOf = (x: number, y: number): number =>
    tiers.findIndex(([t0, t1, w0, w1]) => y >= t0 && y <= t1 && Math.abs(x - 8) <= w0 + ((y - t0) / (t1 - t0)) * (w1 - w0));
  shape(
    g, 0, 0, TILE_PX, TILE_PX,
    (x, y) => tierOf(x, y) >= 0,
    (x, y, px, py) => {
      const k = Math.max(0, tierOf(x, y));
      const [t0] = tiers[k] ?? [0];
      if (snow && y - t0 < 2.6 + (x < 8 ? 0.8 : 0)) return x < 8.5 ? WHITE : FOAM;
      return tone(LEAVES.pino, light((x - 8) / 6.5, (y - 7) / 7, px, py));
    },
    OUTLINE,
  );
}

/** Dibuja una forma de árbol sobre el suelo de su paisaje. */
export function drawTreeShape(kind: TreeShape, seed: number, ground: Ramp = GROUNDS.verde): Grid {
  // El árbol redondo es el de siempre.
  if (kind === 'round') return drawTree(seed, ground);
  const g = newGrid(TILE_PX, TILE_PX);
  const rng = createRng(seed);
  paintGrass(g, rng, ground);
  switch (kind) {
    case 'pine':
    case 'snowPine':
      drawPine(g, ground, kind === 'snowPine');
      break;
    case 'fruit': {
      shadow(g, ground, 8.5, 14, 6, 2);
      trunk(g, 6.8, 9.2, 10);
      crown(g, [[8, 6, 5.2], [4.8, 8.4, 3.2], [11.2, 8.4, 3.2]], MATERIAL.hoja, 8, 6.8, 6.8, 5.6);
      // Fruta: rojas y amarillas, siempre en el mismo sitio.
      for (const [x, y, c] of [[5, 6, 0xe8483f], [10, 4, 0xe8483f], [11, 9, GOLD], [7, 9, 0xe8483f], [4, 9, GOLD]] as const) {
        setPx(g, x, y, c);
        setPx(g, x + 1, y, c);
      }
      break;
    }
    case 'birch': {
      shadow(g, ground, 8.5, 14.2, 5.5, 1.8);
      shape(g, 0, 0, TILE_PX, TILE_PX, (x, y) => x >= 7 && x <= 9.2 && y >= 7 && y <= 15, () => WHITE, OUTLINE);
      for (const y of [9, 12, 14]) setPx(g, 8, y, OUTLINE);
      crown(g, [[8, 5, 4.6], [5.2, 7.2, 2.8], [10.8, 7.2, 2.8]], LEAVES.abedul, 8, 5.6, 6, 4.8);
      break;
    }
    case 'oak': {
      shadow(g, ground, 8.5, 14.4, 7, 1.6);
      trunk(g, 6.2, 9.8, 11);
      crown(g, [[8, 5.6, 6], [3.6, 8.6, 3.6], [12.4, 8.6, 3.6], [8, 9.4, 4.4]], LEAVES.roble);
      break;
    }
    case 'willow': {
      shadow(g, ground, 8.5, 14.4, 6.5, 1.6);
      trunk(g, 7, 9, 10);
      const strands = (x: number, y: number): boolean => {
        const column = Math.floor(x);
        return column % 2 === 1 && Math.abs(x - 8) <= 6.6 && y >= 6 && y <= 11.5 + (column % 4 === 1 ? 1.5 : 0);
      };
      shape(
        g, 0, 0, TILE_PX, TILE_PX,
        (x, y) => ((x - 8) ** 2) / 36 + ((y - 6) ** 2) / 22 <= 1 || strands(x, y),
        (x, y, px, py) => tone(LEAVES.sauce, light((x - 8) / 7, (y - 7) / 6, px, py)),
        OUTLINE,
      );
      break;
    }
    case 'bush': {
      shadow(g, ground, 8.5, 14.6, 7, 1.4);
      crown(g, [[8, 9, 5], [4, 11, 3.2], [12, 11, 3.2], [8, 12, 4]], MATERIAL.hoja, 8, 10, 7, 5);
      for (const [x, y] of [[6, 9], [10, 11]] as const) setPx(g, x, y, 0xd8436a);
      break;
    }
    case 'reed': {
      // Juncos: tallos altos con la espiga marrón arriba.
      for (const [x, top] of [[2, 6], [4, 3], [6, 5], [8, 2], [10, 4], [12, 3], [14, 6]] as const) {
        const h = rng.int(0, 1);
        for (let y = top + 3 + h; y <= 15; y++) {
          setPx(g, x, y, tone(LEAVES.junco, y < 10 ? 1 : 2));
          setPx(g, x + 1, y, tone(LEAVES.junco, 3));
        }
        for (let y = top + h; y < top + 3 + h; y++) {
          setPx(g, x, y, tone(MATERIAL.corteza, 0));
          setPx(g, x + 1, y, tone(MATERIAL.corteza, 1));
        }
        setPx(g, x, top + h - 1, OUTLINE);
      }
      break;
    }
  }
  return g;
}

/** Dibuja un adorno que se pisa sobre el suelo de su paisaje. */
export function drawDecor(kind: DecorKind, seed: number, ground: Ramp = GROUNDS.verde): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  const rng = createRng(seed);
  paintGrass(g, rng, ground);
  switch (kind) {
    case 'pebble':
      shape(
        g, 0, 0, TILE_PX, TILE_PX,
        (x, y) => ((x - 8) / 3.4) ** 2 + ((y - 11) / 2.4) ** 2 <= 1,
        (x, y, px, py) => tone(MATERIAL.piedra, light((x - 8) / 3.4, (y - 11) / 2.4, px, py)),
        OUTLINE,
      );
      break;
    case 'clover':
      for (const [cx, cy] of [[4, 5], [11, 8], [6, 12]] as const) {
        for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]] as const) setPx(g, cx + dx, cy + dy, tone(MATERIAL.hoja, 2));
        setPx(g, cx, cy, tone(MATERIAL.hoja, 0));
        setPx(g, cx, cy + 1, tone(ground, 3));
      }
      break;
    case 'mushroom':
      for (const [cx, cy] of [[6, 10], [10, 12]] as const) {
        setPx(g, cx, cy + 1, WHITE);
        setPx(g, cx, cy + 2, tone(MATERIAL.pared, 2));
        for (const dx of [-1, 0, 1]) setPx(g, cx + dx, cy, 0xd8432e);
        setPx(g, cx - 1, cy - 1, OUTLINE);
        setPx(g, cx, cy - 1, 0xe8584a);
        setPx(g, cx + 1, cy - 1, OUTLINE);
        setPx(g, cx, cy, WHITE);
      }
      break;
    case 'leaves':
      for (let i = 0; i < 5; i++) {
        const x = rng.int(2, 13);
        const y = rng.int(2, 13);
        const c = rng.pick([0xe08a3c, 0xc9623a, GOLD]);
        setPx(g, x, y, c);
        setPx(g, x + 1, y, c);
        setPx(g, x + 1, y + 1, tone(MATERIAL.corteza, 1));
      }
      break;
    case 'tuft':
      for (const [cx, cy] of [[5, 12], [11, 9]] as const) {
        for (const [dx, h] of [[-2, 2], [-1, 3], [0, 4], [1, 3], [2, 2]] as const) {
          for (let k = 0; k < h; k++) setPx(g, cx + dx + (k > 2 ? Math.sign(dx) : 0), cy - k, k === h - 1 ? 0xe9d98a : 0xc4ad55);
        }
      }
      break;
    case 'snowdrift':
      shape(
        g, 0, 0, TILE_PX, TILE_PX,
        (x, y) => ((x - 8) / 5) ** 2 + ((y - 11) / 2.6) ** 2 <= 1 && y >= 8.6,
        (x, y) => (y < 10 && x < 9 ? WHITE : y < 11.5 ? FOAM : tone(GROUNDS.nieve, 2)),
        tone(GROUNDS.nieve, 3),
      );
      break;
    case 'shell':
      shape(
        g, 0, 0, TILE_PX, TILE_PX,
        (x, y) => ((x - 8) / 2.8) ** 2 + ((y - 10) / 2.4) ** 2 <= 1,
        (x, y) => ((Math.floor(x) + Math.floor(y)) % 2 === 0 ? 0xffd3dc : 0xf2a7b8),
        OUTLINE,
      );
      setPx(g, 8, 12, 0xf2a7b8);
      break;
    case 'sprout':
      // Un bancal: tierra en dos surcos con brotes.
      for (const row of [5, 11]) {
        for (let x = 1; x < 15; x++) {
          setPx(g, x, row, tone(MATERIAL.tierra, 2));
          setPx(g, x, row + 1, tone(MATERIAL.tierra, 3));
        }
        for (const x of [3, 7, 11]) {
          setPx(g, x, row - 1, tone(MATERIAL.hoja, 1));
          setPx(g, x + 1, row - 2, tone(MATERIAL.hoja, 0));
          setPx(g, x - 1, row - 2, tone(MATERIAL.hoja, 2));
        }
      }
      break;
  }
  return g;
}
