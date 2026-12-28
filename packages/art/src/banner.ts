import { gridFromRows } from './reward.js';
import { hex, type Grid } from './grid.js';

/**
 * El banderín de cada niño en «Mi clase en directo» (debate del 28 dic 2026):
 * 7 colores × 6 dibujos, 42 distintos, elegidos para que se distingan también
 * con daltonismo (el dibujo cambia siempre que el color se parece). Los ids son
 * los de `BANNER_COLORS` y `BANNER_MOTIFS` en `@kalku/online`.
 */
export const BANNER_PX = 16;

const DARK = '#1c2430';
const LIGHT = '#ffffff';

/** Color de la tela y del dibujo (oscuro sobre los claros, blanco sobre los oscuros). */
const CLOTH: Readonly<Record<string, readonly [cloth: string, mark: string]>> = {
  amarillo: ['#ffe14d', DARK],
  rosa: ['#ff86a8', DARK],
  celeste: ['#66e8fa', DARK],
  verde: ['#1a8a2c', LIGHT],
  morado: ['#7e38f5', LIGHT],
  granate: ['#6e0c18', LIGHT],
  marino: ['#0a3070', LIGHT],
};

/** Los dibujos, de 12 × 10. */
const MARKS: Readonly<Record<string, readonly string[]>> = {
  luna: [
    '....####....',
    '...####.....',
    '..####......',
    '..###.......',
    '..###.......',
    '..###.......',
    '..####....#.',
    '...#######..',
    '....#####...',
    '............',
  ],
  monte: [
    '............',
    '.....##.....',
    '.....##.....',
    '....####....',
    '....####....',
    '...######...',
    '...######...',
    '..########..',
    '.##########.',
    '............',
  ],
  flor: [
    '....####....',
    '....####....',
    '..##.##.##..',
    '.####..####.',
    '.####..####.',
    '..##.##.##..',
    '....####....',
    '....####....',
    '............',
    '............',
  ],
  olas: [
    '..##...##...',
    '.####.####..',
    '.#..###..##.',
    '............',
    '............',
    '..##...##...',
    '.####.####..',
    '.#..###..##.',
    '............',
    '............',
  ],
  hoja: [
    '........###.',
    '......#####.',
    '....######..',
    '...####.##..',
    '..####.###..',
    '..###.###...',
    '..##.###....',
    '..#.###.....',
    '.#..........',
    '............',
  ],
  ancla: [
    '.....##.....',
    '....#..#....',
    '.....##.....',
    '..########..',
    '.....##.....',
    '.#...##...#.',
    '.##..##..##.',
    '..########..',
    '....####....',
    '............',
  ],
};

/** La tela: `c` es el color; las filas del dibujo se meten entre las dos primeras y las cuatro últimas. */
const TOP = ['.kkkkkkkkkkkkkk.', '.kcccccccccccck.'];
const BOTTOM = ['.kcccccccccccck.', '.kcccckkkkcccck.', '.kcckk....kkcck.', '.kkk........kkk.'];

/** El banderín de ese color con ese dibujo (16 × 16, con las dos puntas abajo). */
export function drawBanner(color: string, motif: string): Grid {
  const cloth = CLOTH[color];
  const mark = MARKS[motif];
  if (!cloth || !mark) throw new RangeError(`Banderín desconocido: ${color} ${motif}`);
  const middle = mark.map((row) => `.k${row.replaceAll('.', 'c').replaceAll('#', 'm')}k.`);
  return gridFromRows([...TOP, ...middle, ...BOTTOM], { k: hex(DARK), c: hex(cloth[0]), m: hex(cloth[1]) });
}

/**
 * La insignia de aventurero: un farol que se va haciendo más noble (0–5). El
 * dibujo cambia de forma además de color, y no lleva ningún número.
 */
export const LANTERN_PX = 16;
export const LANTERN_COUNT = 6;

const LANTERNS: readonly { metal: string; light: string; dark: string; rows: readonly string[] }[] = [
  { metal: '#a9713f', light: '#d39a5c', dark: '#6e4524', rows: lantern('.......kk.......', '......k..k......', false, false) },
  { metal: '#8d96a3', light: '#b9c1cc', dark: '#5c6470', rows: lantern('......kkkk......', '......k..k......', false, false) },
  { metal: '#c9713a', light: '#f0a064', dark: '#87441c', rows: lantern('......kkkk......', '.....km..mk.....', true, false) },
  { metal: '#c9d2de', light: '#ffffff', dark: '#8592a5', rows: lantern('.....kkkkkk.....', '.....km..mk.....', true, false) },
  { metal: '#f3b52b', light: '#fff3b0', dark: '#b8801a', rows: lantern('.....kkkkkk.....', '....kmm..mmk....', true, true) },
  { metal: '#7fd8f0', light: '#ffffff', dark: '#3f86c9', rows: lantern('....kkykkykk....', '....kmm..mmk....', true, true) },
];

function lantern(top: string, ring: string, base: boolean, rays: boolean): readonly string[] {
  const y = rays ? 'y' : '.';
  return [
    top,
    ring,
    '.....kkkkkk.....',
    '....klmmmmdk....',
    '...klmmmmmmdk...',
    `.${y}.kkkkkkkkkk.${y}.`,
    '...kmggffGGmk...',
    '...kmgffffGmk...',
    `${y}..kmgffffGmk..${y}`,
    '...kmgfoofGmk...',
    '...kmgfoofGmk...',
    `.${y}.kkkkkkkkkk.${y}.`,
    '...klmmmmmmdk...',
    base ? '..klmmmmmmmmdk..' : '...kkkkkkkkkk...',
    base ? '..kkkkkkkkkkkk..' : '................',
    '................',
  ];
}

/** El farol de la insignia `level` (de 0 a 5; lo que se sale se queda en el borde). */
export function drawLantern(level: number): Grid {
  const l = LANTERNS[Math.min(LANTERN_COUNT - 1, Math.max(0, Math.floor(level)))];
  if (!l) throw new RangeError(`Insignia desconocida: ${level}`);
  const colors = { k: DARK, m: l.metal, l: l.light, d: l.dark, g: '#ffe9a3', f: '#ffd84d', G: '#f3a62b', o: '#fff8dc', y: '#ffd84d' };
  return gridFromRows(l.rows, Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, hex(v)])));
}
