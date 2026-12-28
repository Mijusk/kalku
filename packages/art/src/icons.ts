import { EMPTY, getPx, newGrid, setPx, type Grid, type Ramp } from './grid.js';
import { CREATURE_RAMPS, GOLD, MATERIAL, OUTLINE, WHITE } from './palette.js';

/**
 * Iconos de la interfaz en pixel art (debate «sin emojis», 15 dic 2026):
 * sustituyen a los emojis, que Luis no quiere en el juego. Cada icono es una
 * silueta de 12 × 12 escrita como texto; el contorno oscuro y la luz desde
 * arriba a la izquierda se ponen por código, igual para todos.
 *
 * Letras de las siluetas:
 * - `x`: material principal, con luz automática; `y`: material secundario.
 * - `1`…`4`: tono fijo del principal (1 = luz, 4 = sombra); `a`…`d`, del secundario.
 * - `w` blanco, `g` dorado, `o` contorno a mano (detalles por dentro).
 */
export const ICON_PX = 12;

interface IconDef {
  rows: readonly string[];
  main: Ramp;
  alt?: Ramp;
  /** Otra silueta para `off` (la marca sin hacer es una casilla vacía). */
  offRows?: readonly string[];
}

const tones = (r: readonly number[]): Ramp => r.slice(0, 4);
const ROSA = tones(CREATURE_RAMPS.rosa);
const AMARILLO = tones(CREATURE_RAMPS.amarillo);
const NARANJA = tones(CREATURE_RAMPS.naranja);
const MORADO = tones(CREATURE_RAMPS.morado);
const MARRON = tones(CREATURE_RAMPS.marron);
const AZUL = tones(CREATURE_RAMPS.azul);
const GOLD_RAMP: Ramp = [0xfff3b0, GOLD, 0xf3b52b, 0xc98a1c];

const DEFS = {
  heart: {
    main: ROSA,
    rows: [
      '............',
      '..xxx..xxx..',
      '.xwxxxxxxxx.',
      '.xwxxxxxxxx.',
      '.xxxxxxxxxx.',
      '.xxxxxxxxxx.',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '....xxxx....',
      '.....xx.....',
      '............',
      '............',
    ],
  },
  shield: {
    main: MATERIAL.tejadoAzul,
    alt: MATERIAL.piedra,
    rows: [
      '............',
      '.....yy.....',
      '.xxxxxxxxxx.',
      '.xwwxxxxxxx.',
      '.xwxxxxxxxx.',
      '.xxxxxxxxxx.',
      '.xxxxxxxxxx.',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '....xxxx....',
      '.....xx.....',
      '............',
    ],
  },
  bolt: {
    main: AMARILLO,
    rows: [
      '............',
      '......xxx...',
      '.....xxx....',
      '....xxx.....',
      '...xxxxxxx..',
      '..xxxxxxx...',
      '.....xxx....',
      '....xxx.....',
      '...xxx......',
      '...xx.......',
      '............',
      '............',
    ],
  },
  sparkle: {
    main: GOLD_RAMP,
    rows: [
      '............',
      '.....w......',
      '.....w......',
      '....wwx.....',
      '..wwwwxxx...',
      '.wwwwxxxxx..',
      '...xxxxx....',
      '....xxx.....',
      '.....x......',
      '.....x......',
      '............',
      '............',
    ],
  },
  star: {
    main: GOLD_RAMP,
    rows: [
      '............',
      '.....xx.....',
      '.....wx.....',
      '....wwxx....',
      '.xxxwxxxxxx.',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '...xxxxxx...',
      '..xxx..xxx..',
      '..xx....xx..',
      '............',
      '............',
    ],
  },
  pip: {
    main: AMARILLO,
    rows: [
      '............',
      '............',
      '............',
      '....xxxx....',
      '...xwxxxx...',
      '...xxxxxx...',
      '...xxxxxx...',
      '...xxxxxx...',
      '....xxxx....',
      '............',
      '............',
      '............',
    ],
  },
  coin: {
    main: AMARILLO,
    rows: [
      '............',
      '....xxxx....',
      '..xxxxxxxx..',
      '..xw3333xx..',
      '.xxw2xxx3xx.',
      '.xx3xxxx3xx.',
      '.xx3xxxx3xx.',
      '.xx3xxxx3xx.',
      '..xx3333xx..',
      '..xxxxxxxx..',
      '....xxxx....',
      '............',
    ],
  },
  gem: {
    main: MORADO,
    rows: [
      '............',
      '............',
      '...xxxxxx...',
      '..xwwxxxxx..',
      '.xwxxxxxxxx.',
      '.xxxxxxxxxx.',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '....xxxx....',
      '.....xx.....',
      '............',
      '............',
    ],
  },
  card: {
    main: MATERIAL.pared,
    alt: MATERIAL.tejadoRojo,
    rows: [
      '............',
      '..xxxxxxx...',
      '..xbbxxxx...',
      '..xbxxxxx...',
      '..xxxxxxx...',
      '..xxxbxxx...',
      '..xxbbbxx...',
      '..xxxbxxx...',
      '..xxxxxxx...',
      '..xxxxxxx...',
      '............',
      '............',
    ].map((r) => r.replace(/x/g, '1')),
  },
  bulb: {
    main: AMARILLO,
    alt: MATERIAL.piedra,
    rows: [
      '............',
      '....xxxx....',
      '...xwxxxx...',
      '..xwxxxxxx..',
      '..xxxxxxxx..',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '....xxxx....',
      '....yyyy....',
      '....yyyy....',
      '.....yy.....',
      '............',
    ],
  },
  strike: {
    main: AMARILLO,
    rows: [
      '............',
      '............',
      '.....w......',
      '..w..w..w...',
      '...wwxww....',
      '..wwxxxww...',
      '.wwxxxxxww..',
      '...wxxxw....',
      '..w..w..w...',
      '.....w......',
      '............',
      '............',
    ],
  },
  charge: {
    main: NARANJA,
    rows: [
      '............',
      '.....xx.....',
      '....xxxx....',
      '...xxxxxx...',
      '..xxx..xxx..',
      '.....xx.....',
      '....xxxx....',
      '...xxxxxx...',
      '..xxx..xxx..',
      '............',
      '............',
      '............',
    ],
  },
  boom: {
    main: NARANJA,
    alt: AMARILLO,
    rows: [
      '............',
      '.x...x....x.',
      '..x.xxx..xx.',
      '..xxxxxxxx..',
      '.xxxxaaaxxx.',
      'xxxxaaaaxxx.',
      '.xxxaaaaxxxx',
      '..xxxaaxxxx.',
      '.xxxxxxxxx..',
      '.xx..xxx.x..',
      '.x....x...x.',
      '............',
    ],
  },
  dizzy: {
    main: GOLD_RAMP,
    alt: MATERIAL.piedra,
    rows: [
      '............',
      '...x........',
      '..xwx.......',
      '.xwwwx......',
      '..xwx.......',
      '...x...x....',
      '......xxx...',
      '.....xxwxx..',
      '....xxwwwxx.',
      '.....xxwxx..',
      '......xxx...',
      '.......x....',
    ],
  },
  trick: {
    main: MORADO,
    rows: [
      '............',
      '...xxxxxx...',
      '..xx....xx..',
      '.xx..xxx.xx.',
      '.x..xx.xx.x.',
      '.x..x...x.x.',
      '.x..x.xxx.x.',
      '.xx..xx..xx.',
      '..xx....xx..',
      '...xxxxxx...',
      '............',
      '............',
    ],
  },
  sleep: {
    main: GOLD_RAMP,
    rows: [
      '............',
      '...xxxx.....',
      '..xxxx...w..',
      '.xxxx...www.',
      '.xxx.....w..',
      '.xxx........',
      '.xxxx.......',
      '..xxxxx..xx.',
      '...xxxxxxx..',
      '....xxxxx...',
      '............',
      '............',
    ],
  },
  drop: {
    main: MATERIAL.agua,
    rows: [
      '............',
      '.....xx.....',
      '....xxxx....',
      '....xxxx....',
      '...xwxxxx...',
      '..xwxxxxxx..',
      '..xwxxxxxx..',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '....xxxx....',
      '............',
      '............',
    ],
  },
  pencil: {
    main: AMARILLO,
    alt: MATERIAL.tierra,
    rows: [
      '............',
      '.........dd.',
      '........dxxd',
      '.......xxxx.',
      '......xxxx..',
      '.....xxxx...',
      '....xxxx....',
      '...xxxx.....',
      '..aaxx......',
      '..aaa.......',
      '..o.........',
      '............',
    ].map((r) => r.replace(/d/g, '3')),
  },
  sound: {
    main: MATERIAL.piedra,
    alt: MATERIAL.tejadoAzul,
    rows: [
      '............',
      '....x.......',
      '...xx...b...',
      '..xxx..b..b.',
      'xxxxx...b..b',
      'xwxxx.b.b..b',
      'xxxxx...b..b',
      '..xxx..b..b.',
      '...xx...b...',
      '....x.......',
      '............',
      '............',
    ],
  },
  check: {
    main: tones(MATERIAL.hierba),
    rows: [
      '............',
      '..........x.',
      '.........xx.',
      '........xx..',
      '.......xx...',
      '.xx...xx....',
      '..xx.xx.....',
      '...xxx......',
      '....x.......',
      '............',
      '............',
      '............',
    ],
    offRows: [
      '............',
      '............',
      '..wwwwwwww..',
      '..wwwwwwww..',
      '..wwwwwwww..',
      '..wwwwwwww..',
      '..wwwwwwww..',
      '..wwwwwwww..',
      '..wwwwwwww..',
      '..wwwwwwww..',
      '............',
      '............',
    ],
  },
  erase: {
    main: MATERIAL.piedra,
    rows: [
      '............',
      '............',
      '....xxxxxxx.',
      '...xxxxxxxx.',
      '..xxxoxxoxx.',
      '.xxxxxooxxx.',
      '.xxxxxooxxx.',
      '..xxxoxxoxx.',
      '...xxxxxxxx.',
      '....xxxxxxx.',
      '............',
      '............',
    ],
  },
  close: {
    main: MATERIAL.piedra,
    rows: [
      '............',
      '.xx......xx.',
      '.xxx....xxx.',
      '..xxx..xxx..',
      '...xxxxxx...',
      '....xxxx....',
      '....xxxx....',
      '...xxxxxx...',
      '..xxx..xxx..',
      '.xxx....xxx.',
      '.xx......xx.',
      '............',
    ],
  },
  arrow: {
    main: [WHITE, 0xeef3f8, 0xd4d9e1, 0xa6afbc],
    rows: [
      '............',
      '......x.....',
      '......xx....',
      '......xxx...',
      '.xxxxxxxxx..',
      '.xxxxxxxxxx.',
      '.xxxxxxxxx..',
      '......xxx...',
      '......xx....',
      '......x.....',
      '............',
      '............',
    ],
  },
  book: {
    main: MATERIAL.pared,
    alt: MATERIAL.tejadoAzul,
    rows: [
      '............',
      '............',
      '.11112111...',
      '.1333233311.',
      '.1111211111.',
      '.1333233331.',
      '.1111211111.',
      '.1333233331.',
      '.1111211111.',
      'bbbbbbbbbbbb',
      '............',
      '............',
    ].map((r) => r.replace(/3/g, '3')),
  },
  notebook: {
    main: MATERIAL.tejadoRojo,
    alt: MATERIAL.piedra,
    rows: [
      '............',
      '..a.a.a.a...',
      '.xbxbxbxbx..',
      '.xxxxxxxxx..',
      '.xx11111xx..',
      '.xxxxxxxxx..',
      '.xxxxxxxxx..',
      '.xxxxxxxxx..',
      '.xxxxxxxxx..',
      '.xxxxxxxxx..',
      '............',
      '............',
    ].map((r) => r.replace(/1/g, 'w')),
  },
  lock: {
    main: GOLD_RAMP,
    alt: MATERIAL.piedra,
    rows: [
      '............',
      '....yyyy....',
      '...yy..yy...',
      '...y....y...',
      '...y....y...',
      '..xxxxxxxx..',
      '..xwxxxxxx..',
      '..xxxx4xxx..',
      '..xxxx4xxx..',
      '..xxxxxxxx..',
      '............',
      '............',
    ],
  },
  key: {
    main: GOLD_RAMP,
    rows: [
      '............',
      '..xxxx......',
      '.xx..xx.....',
      '.x....x.....',
      '.xx..xx.....',
      '..xxxxxxxxx.',
      '.......x.x..',
      '.......x.x..',
      '............',
      '............',
      '............',
      '............',
    ],
  },
  bag: {
    main: MATERIAL.tierra,
    alt: MATERIAL.tejadoRojo,
    rows: [
      '............',
      '....xxxx....',
      '...x....x...',
      '..xxxxxxxx..',
      '.xwxxxxxxxx.',
      '.xxxxxxxxxx.',
      '.xxbbbbbbxx.',
      '.xxbbbbbbxx.',
      '.xxxxxxxxxx.',
      '.xxxxxxxxxx.',
      '............',
      '............',
    ],
  },
  bell: {
    main: GOLD_RAMP,
    rows: [
      '............',
      '.....xx.....',
      '....xxxx....',
      '...xwxxxx...',
      '...xwxxxx...',
      '...xxxxxx...',
      '..xxxxxxxx..',
      '.xxxxxxxxxx.',
      '.xxxxxxxxxx.',
      '.....xx.....',
      '............',
      '............',
    ],
  },
  castle: {
    main: MATERIAL.piedra,
    alt: MATERIAL.tejadoRojo,
    rows: [
      '.....bb.....',
      '.....bbb....',
      '.....x......',
      '.x.x.x.x.x..',
      '.xxxxxxxxx..',
      '.xwxxxxxxx..',
      '.xxxxxxxxx..',
      '.xxxx4xxxx..',
      '.xxx444xxx..',
      '.xxx444xxx..',
      '............',
      '............',
    ],
  },
  map: {
    main: [MATERIAL.arena[0] ?? GOLD, MATERIAL.arena[1] ?? GOLD, MATERIAL.tierra[2] ?? GOLD, MATERIAL.tierra[3] ?? GOLD],
    alt: MATERIAL.tejadoRojo,
    rows: [
      '............',
      '.1111111111.',
      '.1111111111.',
      '.13111b1b11.',
      '.113111b111.',
      '.11131b1b11.',
      '.1111311111.',
      '.1111133111.',
      '.1111111111.',
      '.1111111111.',
      '............',
      '............',
    ],
  },
  paw: {
    main: MARRON,
    rows: [
      '............',
      '...xx..xx...',
      '...xx..xx...',
      '.x........x.',
      '.xx......xx.',
      '....xxxx....',
      '...xxxxxx...',
      '..xxxxxxxx..',
      '..xxxxxxxx..',
      '...xx..xx...',
      '............',
      '............',
    ],
  },
  sprout: {
    main: MATERIAL.hoja,
    alt: MATERIAL.tierra,
    rows: [
      '............',
      '.xxx...xxx..',
      'xxxxx.xxxxx.',
      '.xxxxxxxxx..',
      '...xxxxx....',
      '.....x......',
      '.....x......',
      '.....x......',
      '..yyyyyyy...',
      '.yyyyyyyyy..',
      '............',
      '............',
    ],
  },
  repeat: {
    main: tones(MATERIAL.hierba),
    rows: [
      '............',
      '...xxxxx.x..',
      '..xx....xx..',
      '.xx....xxx..',
      '.x..........',
      '.x........x.',
      '..........x.',
      '..xxx....xx.',
      '..xx....xx..',
      '..x.xxxxx...',
      '............',
      '............',
    ],
  },
  link: {
    main: MATERIAL.piedra,
    rows: [
      '............',
      '............',
      '.xxxx.......',
      'xx..xx......',
      'x....xxxxx..',
      'xx..xxx..xx.',
      '.xxxxx....x.',
      '......xx..xx',
      '.......xxxx.',
      '............',
      '............',
      '............',
    ],
  },
  mirror: {
    main: MATERIAL.tierra,
    alt: MATERIAL.agua,
    rows: [
      '............',
      '...xxxxx....',
      '..xaaabbx...',
      '..xaabbbx...',
      '..xabbbbx...',
      '..xbbbbbx...',
      '...xxxxx....',
      '.....x......',
      '.....x......',
      '.....xx.....',
      '............',
      '............',
    ],
  },
  // «Puede salir» (el azar del Observatorio): media bola llena y media vacía.
  maybe: {
    main: AZUL,
    alt: MATERIAL.piedra,
    rows: [
      '............',
      '....xxbb....',
      '...xxxbbb...',
      '..xxxxbbbb..',
      '..xxxxbbbb..',
      '..xxxxbbbb..',
      '..xxxxbbbb..',
      '...xxxbbb...',
      '....xxbb....',
      '............',
      '............',
      '............',
    ],
  },
  balloon: {
    main: ROSA,
    alt: MATERIAL.piedra,
    rows: [
      '............',
      '....xxxx....',
      '...xwxxxx...',
      '..xwxxxxxx..',
      '..xxxxxxxx..',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '....xxxx....',
      '.....xx.....',
      '......b.....',
      '.....b......',
      '......b.....',
    ],
  },
  pair: {
    main: AZUL,
    alt: NARANJA,
    rows: [
      '............',
      '..xx....yy..',
      '.xxxx..yyyy.',
      '..xx....yy..',
      '............',
      '.xxxx..yyyy.',
      '.xxxx..yyyy.',
      '.xxxx..yyyy.',
      '..x.x..y.y..',
      '..x.x..y.y..',
      '............',
      '............',
    ],
  },
  hand: {
    main: AMARILLO,
    rows: [
      '............',
      '...x.x.x....',
      '...x.x.x.x..',
      '...x.x.x.x..',
      '...xxxxxxx..',
      '.x.xxxxxxx..',
      '.xxxxxxxxx..',
      '..xxxxxxxx..',
      '...xxxxxx...',
      '...xxxxxx...',
      '............',
      '............',
    ],
  },
  /** Ajustes (pulir mirando a Prodigy, 20 dic 2026): un engranaje, arriba a la derecha, lejos de las cartas. */
  gear: {
    main: MATERIAL.piedra,
    rows: [
      '............',
      '.....22.....',
      '..2.2222.3..',
      '.2222222233.',
      '..222oo233..',
      '.222o..o333.',
      '.223o..o333.',
      '..233oo333..',
      '.2333333333.',
      '..3.3333.3..',
      '.....33.....',
      '............',
    ],
  },
  /** Globo de hablar: las seis frases de la clase en directo. */
  talk: {
    main: MATERIAL.pared,
    rows: [
      '............',
      '..11111111..',
      '.1111111111.',
      '.1111111111.',
      '.1o11oo11o1.',
      '.1111111111.',
      '.1111111111.',
      '..11111111..',
      '...111......',
      '...11.......',
      '...1........',
      '............',
    ],
  },
  /** Las tres caritas con las que se contesta a «¿Cómo vas?». */
  faceHappy: {
    main: AMARILLO,
    rows: [
      '............',
      '...xxxxxx...',
      '..xxxxxxxx..',
      '.xxoxxxxoxx.',
      '.xxoxxxxoxx.',
      '.xxxxxxxxxx.',
      '.xoxxxxxxox.',
      '.xxooooooxx.',
      '..xxwwwwxx..',
      '...xxxxxx...',
      '............',
      '............',
    ],
  },
  faceFocused: {
    main: NARANJA,
    rows: [
      '............',
      '...xxxxxx...',
      '..xxxxxxxx..',
      '.xooxxxxoox.',
      '.xxxoxxoxxx.',
      '.xxoxxxxoxx.',
      '.xxxxxxxxxx.',
      '.xxxxxxxxxx.',
      '..xxooooxx..',
      '...xxxxxx...',
      '............',
      '............',
    ],
  },
  faceTired: {
    main: AZUL,
    rows: [
      '............',
      '...xxxxxx...',
      '..xxxxxxxx..',
      '.xxxxxxxxxx.',
      '.xoooxxooox.',
      '.xxxxxxxxxx.',
      '.xxxxxxxxxx.',
      '.xxxxooxxxx.',
      '..xxxooxxx..',
      '...xxxxxx...',
      '............',
      '............',
    ],
  },
} satisfies Record<string, IconDef>;

export type IconId = keyof typeof DEFS;
export const ICONS = Object.keys(DEFS) as IconId[];

export function isIconId(v: unknown): v is IconId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(DEFS, v);
}

export interface IconOptions {
  /** Gastado o vacío (corazón perdido, estrella sin ganar): todo en gris. */
  off?: boolean;
  /** Otro material para el principal (escudo rojo o dorado, corazón dorado). */
  tint?: 'red' | 'gold' | 'blue';
  /** Hacia dónde mira (solo tiene sentido en `arrow`). */
  dir?: 'right' | 'left' | 'up' | 'down';
}

const TINTS: Record<NonNullable<IconOptions['tint']>, Ramp> = {
  red: MATERIAL.tejadoRojo,
  gold: GOLD_RAMP,
  blue: MATERIAL.tejadoAzul,
};

const GREY: Ramp = [0xd4d9e1, 0xb2b8c0, 0x969da7, 0x7a828d];

function shadeAt(x: number, y: number, filled: (x: number, y: number) => boolean): number {
  // Luz desde arriba a la izquierda: claro donde no hay nada encima o a la
  // izquierda, sombra donde se acaba la forma por abajo o por la derecha.
  const lit = !filled(x - 1, y) || !filled(x, y - 1);
  const dark = !filled(x + 1, y) || !filled(x, y + 1);
  if (lit && !dark) return 0;
  if (dark && !lit) return 2;
  return 1;
}

function rotate(g: Grid, dir: NonNullable<IconOptions['dir']>): Grid {
  if (dir === 'right') return g;
  const out = newGrid(g.width, g.height);
  const n = g.width - 1;
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      const c = getPx(g, x, y);
      if (c === EMPTY) continue;
      if (dir === 'left') setPx(out, n - x, y, c);
      else if (dir === 'down') setPx(out, n - y, x, c);
      else setPx(out, y, n - x, c);
    }
  }
  return out;
}

/** Un icono de 12 × 12, con contorno y luz. Se escala solo por números enteros. */
export function drawIcon(id: IconId, options: IconOptions = {}): Grid {
  const def: IconDef = DEFS[id];
  const main = options.off ? GREY : options.tint ? TINTS[options.tint] : def.main;
  const alt = options.off ? GREY : (def.alt ?? def.main);
  const rows = options.off && def.offRows ? def.offRows : def.rows;
  const at = (x: number, y: number): string => rows[y]?.[x] ?? '.';
  const filled = (x: number, y: number): boolean => at(x, y) !== '.';
  let g = newGrid(ICON_PX, ICON_PX);
  for (let y = 0; y < ICON_PX; y++) {
    for (let x = 0; x < ICON_PX; x++) {
      const ch = at(x, y);
      if (ch === '.') continue;
      let color: number | undefined;
      if (ch === 'x') color = main[shadeAt(x, y, filled)];
      else if (ch === 'y') color = alt[shadeAt(x, y, filled)];
      else if (ch >= '1' && ch <= '4') color = main[Number(ch) - 1];
      else if (ch >= 'a' && ch <= 'd') color = alt[ch.charCodeAt(0) - 97];
      else if (ch === 'w') color = options.off ? GREY[0] : WHITE;
      else if (ch === 'g') color = options.off ? GREY[1] : GOLD;
      else if (ch === 'o') color = OUTLINE;
      if (color !== undefined) setPx(g, x, y, color);
    }
  }
  // Contorno oscuro alrededor de toda la silueta (también en diagonal, para que no se rompa).
  const outline: [number, number][] = [];
  for (let y = 0; y < ICON_PX; y++) {
    for (let x = 0; x < ICON_PX; x++) {
      if (filled(x, y)) continue;
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) outline.push([x, y]);
    }
  }
  for (const [x, y] of outline) setPx(g, x, y, OUTLINE);
  if (options.dir) g = rotate(g, options.dir);
  return g;
}
