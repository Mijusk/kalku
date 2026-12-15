import { EMPTY, newGrid, setPx, type Grid } from './grid.js';
import { CREATURE_RAMPS, GOLD, MATERIAL, OUTLINE, WHITE } from './palette.js';
import { gridFromRows } from './reward.js';

/**
 * Artilugios dibujados por código (guion de 3.º, «El combate y los
 * artilugios»): los grandes en 12×12 y los pequeños en 9×9, como texto, con
 * las reglas de siempre (contorno oscuro, color por material y luz desde
 * arriba a la izquierda: el primer tono de cada escala es el más claro).
 * Los ids son los de `@kalku/content` (`gadgets.ts`); un artilugio sin
 * dibujo todavía sale como una silueta con interrogante.
 */

const K = OUTLINE;
const wood = MATERIAL.tierra;
const stone = MATERIAL.piedra;
const pink = CREATURE_RAMPS.rosa;
const blue = CREATURE_RAMPS.azul;
const yellow = CREATURE_RAMPS.amarillo;
const brown = CREATURE_RAMPS.marron;
const purple = CREATURE_RAMPS.morado;

const at = (ramp: readonly number[], i: number): number => ramp[Math.min(i, ramp.length - 1)] ?? K;

interface Drawing {
  rows: readonly string[];
  colors: Record<string, number>;
}

const DRAWINGS: Readonly<Record<string, Drawing>> = {
  // Grandes (12×12).
  varita: {
    rows: [
      '.........y..',
      '........yky.',
      '........kwk.',
      '.......kwlk.',
      '......kwlk..',
      '.....kttk...',
      '....kttk....',
      '...kttk.....',
      '..kttk......',
      '.kddk.......',
      '.kkk........',
    ],
    colors: { k: K, w: WHITE, l: at(stone, 0), t: at(wood, 1), d: at(wood, 3), y: GOLD },
  },
  // Catalejo de las Nubes: latón dorado con un aro rojo y la lente azul.
  catalejo: {
    rows: [
      '........kkk.',
      '.......kwaak',
      '......kyaaak',
      '.....kyyyak.',
      '....kryyyk..',
      '...krrryk...',
      '..kyrrrk....',
      '.kyyyrk.....',
      'kddyk.......',
      'kddk........',
      '.kk.........',
      '............',
    ],
    colors: { k: K, w: WHITE, a: at(MATERIAL.agua, 1), y: at(yellow, 2), r: at(MATERIAL.tejadoRojo, 1), d: at(wood, 3) },
  },
  goma: {
    rows: [
      '............',
      '............',
      '..kkkkkkkkk.',
      '.kppppkbbbbk',
      '.kPpppkBbbbk',
      '.kppppkbbbbk',
      '.kppppkbbbbk',
      '.kddddkeeeek',
      '..kkkkkkkkk.',
    ],
    colors: { k: K, P: at(pink, 0), p: at(pink, 2), d: at(pink, 3), B: at(blue, 1), b: at(blue, 2), e: at(blue, 3) },
  },
  lupa: {
    rows: [
      '..kkkkk.....',
      '.kwaaaak....',
      'kwaaaaaak...',
      'kaaaaaaak...',
      'kaaaaaaak...',
      'kaaaaaaak...',
      '.kaaaaak....',
      '..kkkkkk....',
      '.......ktk..',
      '........ktk.',
      '.........ktk',
      '..........kk',
    ],
    colors: { k: K, w: WHITE, a: at(blue, 1), t: at(brown, 2) },
  },
  tambor: {
    rows: [
      '.t........t.',
      '..t......t..',
      '...kkkkkk...',
      '.kkwwwwwwkk.',
      'kwwwwwwwwwwk',
      'krrrrrrrrrrk',
      'kryrrryrrryk',
      'krryryryryrk',
      'krrryrrryrrk',
      'kddddddddddk',
      '.kkkkkkkkkk.',
    ],
    colors: { k: K, t: at(wood, 2), w: at(stone, 0), r: at(MATERIAL.tejadoRojo, 1), d: at(MATERIAL.tejadoRojo, 3), y: GOLD },
  },
  paraguas: {
    rows: [
      '.....kk.....',
      '...kkBbkk...',
      '..kBbbbbbk..',
      '.kBbbbbbbbk.',
      'kbbbbbbbbbbk',
      'kkdkkdkkdkkk',
      '.....kt.....',
      '.....kt.....',
      '.....kt.....',
      '..kt.kt.....',
      '..kttt......',
    ],
    colors: { k: K, B: at(blue, 0), b: at(blue, 2), d: at(blue, 3), t: at(wood, 2) },
  },
  // Pequeños (9×9).
  remache: {
    rows: ['.........', '..kkkkk..', '.kwssssk.', '.ksssssk.', '.ksssssk.', '.kssssdk.', '..kkkkk..'],
    colors: { k: K, w: WHITE, s: at(stone, 1), d: at(stone, 3) },
  },
  hebilla: {
    rows: ['.kkkkkkk.', '.kyyyyyk.', '.kyk.kyk.', '.kyk.kyk.', 'kkykkkykk', '.kyk.kyk.', '.kyyyyyk.', '.kkkkkkk.'],
    colors: { k: K, y: GOLD },
  },
  sacapuntas: {
    rows: ['.........', '.kkkkkk..', 'kbbbbbbk.', 'kbkkkbbk.', 'kbkwkbbkk', 'kbkkkbbkt', 'kddddddk.', '.kkkkkk..'],
    colors: { k: K, b: at(blue, 1), d: at(blue, 3), w: at(stone, 0), t: at(wood, 1) },
  },
  'boton-tecla': {
    rows: ['..kkkkk..', '.krrrrrk.', 'krrkrkrrk', 'krrrrrrrk', 'krrkrkrrk', '.krrrrdk.', '..kkkkk..'],
    colors: { k: K, r: at(MATERIAL.tejadoRojo, 1), d: at(MATERIAL.tejadoRojo, 3) },
  },
  'tiza-colores': {
    rows: ['.k.k.k...', 'kakbkck..', 'kakbkck..', 'kakbkck..', 'kakbkck..', 'kAkBkCk..', '.k.k.k...'],
    colors: { k: K, a: at(pink, 1), A: at(pink, 3), b: at(yellow, 1), B: at(yellow, 3), c: at(blue, 1), C: at(blue, 3) },
  },
  'pluma-aina': {
    rows: ['......kk.', '.....kwbk', '....kwbk.', '...kwbbk.', '..kwbbk..', '.kwbbk...', '.kbbk....', 'kkkk.....', 'k........'],
    colors: { k: K, w: WHITE, b: at(blue, 1) },
  },
  'cubo-remo': {
    rows: ['.kkkkkkk.', 'k.......k', 'kkkkkkkkk', 'kaaaaaaak', '.kssssk..', '.ksssssk.', '.ksssssk.', '..kdddk..', '..kkkkk..'],
    colors: { k: K, a: at(blue, 1), s: at(stone, 1), d: at(stone, 3) },
  },
  'esponja-aina': {
    rows: ['.........', '.kkkkkkk.', 'kyyyyyyyk', 'kyoyyyoyk', 'kyyyoyyyk', 'kyoyyyyyk', 'kddddddyk', '.kkkkkkk.'],
    colors: { k: K, y: at(yellow, 1), o: at(yellow, 3), d: at(yellow, 2) },
  },
  'bola-abaco': {
    rows: ['....k....', '....t....', '..kkkkk..', '.krrrrrk.', 'tkwrrrrkt', '.krrrrdk.', '..kkkkk..', '....t....', '....k....'],
    colors: { k: K, t: at(wood, 2), r: at(MATERIAL.tejadoRojo, 1), d: at(MATERIAL.tejadoRojo, 3), w: WHITE },
  },
  'eslabon-hierro': {
    rows: ['..kkkkk..', '.kssssk..', 'ksk..ksk.', 'ksk..ksk.', 'ksk..ksk.', 'ksk..ksk.', '.ksssdk..', '..kkkkk..'],
    colors: { k: K, s: at(stone, 2), d: at(stone, 3) },
  },
  'nudo-marinero': {
    rows: ['.k.....k.', 'ktk...ktk', '.ktkkktk.', '..kttk...', '.ktkktk..', 'ktk..ktk.', '.k....kk.'],
    colors: { k: K, t: at(wood, 0) },
  },
  'lazo-olivia': {
    rows: ['.........', 'kk.....kk', 'kpk...kpk', 'kppkkkppk', 'kppkdkppk', 'kpk.k.kpk', 'kk.kpk.kk', '...k.k...'],
    colors: { k: K, p: at(pink, 1), d: at(pink, 3) },
  },
  'red-mimbre': {
    rows: ['kkkkkkkkk', 'kt.t.t.tk', 'k.t.t.t.k', 'kt.t.t.tk', 'k.t.t.t.k', 'kt.t.t.tk', 'kkkkkkkkk'],
    colors: { k: K, t: at(wood, 1) },
  },
};

/** ¿Tiene dibujo propio? */
export function hasGadgetArt(id: string): boolean {
  return DRAWINGS[id] !== undefined;
}

/** Silueta con interrogante para lo que aún no tiene dibujo. */
function unknownGadget(): Grid {
  return gridFromRows(['.kkkkkkk.', 'kpppppppk', 'kppkkkppk', 'kpppppkpk', 'kppppkppk', 'kpppkpppk', 'kpppppppk', 'kpppkpppk', '.kkkkkkk.'], { k: K, p: at(purple, 1) });
}

/** El dibujo de un artilugio (para la mochila, el cuaderno y «¡Has conseguido…!»). */
export function drawGadget(id: string): Grid {
  const d = DRAWINGS[id];
  return d ? gridFromRows(d.rows, d.colors) : unknownGadget();
}

/** La silueta de un artilugio que aún no se tiene: la misma forma, toda de un color apagado. */
export function drawGadgetSilhouette(id: string): Grid {
  const g = drawGadget(id);
  const out = newGrid(g.width, g.height);
  const shade = at(stone, 2);
  for (let i = 0; i < g.px.length; i += 1) {
    if (g.px[i] === EMPTY) continue;
    setPx(out, i % g.width, Math.floor(i / g.width), g.px[i] === K ? at(stone, 3) : shade);
  }
  return out;
}
