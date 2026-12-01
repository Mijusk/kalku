import { hex, newGrid, setPx, type Grid } from './grid.js';

/**
 * Personajes y objetos de la historia en el mapa, dibujados como texto
 * (una letra por píxel, '.' transparente). Personas de 16×16 como el
 * personaje; el Borrón del mapa, de 32×32. Contorno oscuro y luz desde
 * arriba a la izquierda.
 */
export type MapSpriteId =
  | 'tecla'
  | 'bruno'
  | 'lina'
  | 'pedrolo'
  | 'uni'
  | 'borron'
  | 'borroncito'
  | 'olma'
  | 'cuco'
  | 'enredo'
  | 'ovillo'
  | 'crystal-off'
  | 'crystal-on'
  | 'lantern-off'
  | 'lantern-on'
  | 'signpost'
  | 'plank'
  | 'bridge-broken'
  | 'bridge-fixed'
  | 'frog'
  | 'room-off'
  | 'room-on'
  | 'room-done'
  | 'chispita';

interface SpriteSpec {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

const K = '#1b2a1f';

/** Portal de piedra de las salas de una idea (#118), 16×32: encima de la entrada y del árbol de detrás. */
const PORTAL_ROWS: readonly string[] = [
  '................',
  '................',
  '................',
  '.....kkkkkk.....',
  '...kkssssmmkk...',
  '..ksssmmmmmmdk..',
  '.ksmmmkkkkmmmdk.',
  '.ksmmkrrrrkmmdk.',
  '.ksmmkrggrkmmdk.',
  '.ksmmkrggrkmmdk.',
  '.ksmmkrrrrkmmdk.',
  '.ksmmmkkkkmmmdk.',
  '.ksmkkkkkkkkmdk.',
  '.kddkooooookddk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.kddkooooookddk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.kddkooooookddk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.kddkooooookddk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.ksmkooooookmdk.',
  '.kddkoggggokddk.',
  '.kkkkkkkkkkkkkk.',
  'kssssssmmmmmmddk',
];

const PORTAL_STONE = { k: K, s: '#c9c4b8', m: '#9d978a', d: '#6b665b' };

export const MAP_SPRITES: Readonly<Record<MapSpriteId, SpriteSpec>> = {
  tecla: {
    rows: [
      '.....kkkk.......',
      '....kggggk......',
      '...kkggggkk.....',
      '...kgggggggk....',
      '...ksksskssk....',
      '...kssssssk.....',
      '....kssssk......',
      '...kmmymmmk.....',
      '..kmmmymmmmk....',
      '..ksmmymmmsk.b..',
      '..kmmmmmmmmkkb..',
      '..kmmmmmmmmk.b..',
      '...kmmmmmmk..b..',
      '...kpppppk...b..',
      '....kk.kk....b..',
      '...kkk.kkk...b..',
    ],
    palette: { k: K, g: '#c9c4d6', s: '#f2c79b', m: '#7a4fa3', y: '#f4c542', p: '#5b3a7a', b: '#8a5a2b' },
  },
  bruno: {
    rows: [
      '....kkkkkkkk....',
      '...krrrrrrrrk...',
      '..kkkkkkkkkkkk..',
      '...kssssssssk...',
      '...kskssssksk...',
      '...kbsssssbbk...',
      '...kbbbbbbbbk...',
      '....kbbbbbbk....',
      '..kooooooooook..',
      '.kooooooooooook.',
      '.ksoooooooooosk.',
      '.ksooyyyyyyoosk.',
      '..koooooooooook.',
      '...kddkkkkddk...',
      '...kddk..kddk...',
      '...kkkk..kkkk...',
    ],
    palette: { k: K, r: '#c8452f', s: '#e8b68a', b: '#6b3e26', o: '#3b6fb6', y: '#8a5a2b', d: '#3b2a20' },
  },
  lina: {
    rows: [
      '......kwk.......',
      '....kkyyykk.....',
      '...kyyyyyyyk....',
      '..kkkkkkkkkkk...',
      '..knsssssssnk...',
      '..knskssksnnk...',
      '..knsssssssnk...',
      '...knsssssnk....',
      '...kggggggggk...',
      '..kggggggggggk..',
      '..ksggggggggsk..',
      '..ksggbbbbggsk..',
      '...kggggggggk...',
      '....kddkkddk....',
      '....kddk.kddk...',
      '....kkkk.kkkk...',
    ],
    palette: { k: K, w: '#fff6c2', y: '#f4c542', n: '#e0782f', s: '#f2c79b', g: '#4f9a5c', b: '#8a5a2b', d: '#3b2a20' },
  },
  pedrolo: {
    rows: [
      '..kkkkkkkkkkkk..',
      '.kmmmllllllllpk.',
      '.kllllllllllppk.',
      '.kllkkllllkklpk.',
      '.kllkyllllkylpk.',
      '.kllllllllllppk.',
      '.klllkkkkklllpk.',
      '.klllllllllllpk.',
      'kkllllllllllllpk',
      'klllllllllllllpk',
      'klllllllllllllpk',
      'kplllllllllllppk',
      '.kpllllllllpppk.',
      '.kpppkkkkkpppk..',
      '.kkkkk...kkkkk..',
      '................',
    ],
    palette: { k: K, l: '#a9a39a', p: '#7d776f', m: '#5fae3f', y: '#ffd84a' },
  },
  uni: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.......ww.......',
      '.....kkkkk......',
      '....kwyyyyk.....',
      '....kyykykk.....',
      '....kyyyyyk.....',
      '.....koook......',
      '......kk........',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: { k: K, w: '#ffffff', y: '#ffd84a', o: '#e8a020' },
  },
  borron: {
    rows: [
      '................................',
      '..........kkkk....kkkk..........',
      '........kkllllkkkkllllkk........',
      '......kkllllgggggggglllkk.......',
      '.....kllgggggggggggggggglk......',
      '....klgggggggggggggggggggk......',
      '...klggggggggggggggggggggk......',
      '..kkgggggggggggggggggggggkk.....',
      '.klgggwwwwkggggggwwwwkggggk.....',
      '.kgggwwwwkkkggggwwwwkkkgggk.....',
      'klgggwwwkkkkggggwwwkkkkgggkk....',
      'kgggwwwwkkkkggggwwwkkkkggggk....',
      'kgggwwwwwkkwggggwwwwkkwggggk....',
      'kgggwwwwwwwwggggwwwwwwwggggk....',
      'kggggwwwwwwgggggggwwwwgggggk....',
      'kgggggggggggggggggggggggggggk...',
      'kggggggkkkkkkkkkkkkkkgggggggk...',
      'kgggggkrrrrrrrrrrrrrrkggggggk...',
      'kgggggkrrwkrrrrrrwkrrkggggggk...',
      'kggggggkrrrrrrrrrrrrkgggggggk...',
      'kgggggggkkkkkkkkkkkkggggggggk...',
      '.kgggggggggggggggggggggggggdk...',
      '.kdggggggggggggggggggggggggdk...',
      '..kdgggggggggggggggggggggddk....',
      '..kddggdggggdggggdgggggdddk.....',
      '...kddddgddddgddddgdddddkk......',
      '....kkddkddkkddkkddkddkk........',
      '......kkkkk.kkkk.kkkkk..........',
      '................................',
      '................................',
      '................................',
      '................................',
    ],
    palette: { k: K, l: '#d6d1e2', g: '#9a94a8', d: '#6c6680', w: '#ffffff', r: '#c0516a' },
  },
  borroncito: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkllggkk....',
      '...klgggggggk...',
      '..klgwkggwkggk..',
      '..kggkkggkkggk..',
      '..kpgggggggpgk..',
      '..kggkkkkkkggk..',
      '...kdggggggdk...',
      '....kkdkkdkk....',
      '................',
      '................',
      '................',
    ],
    palette: { k: K, l: '#e3dfec', g: '#b4aec2', d: '#7d7790', w: '#ffffff', p: '#ff9fb4' },
  },
  olma: {
    rows: [
      '......kkkk......',
      '....kkhhggkk....',
      '...khhgggggk..l.',
      '...kgggggggk.lll',
      '...kgkkkkkgk..t.',
      '...kkssssskk..t.',
      '...kkseesesk..t.',
      '....ksssssk...t.',
      '....kkssskk..kt.',
      '...kccccccck.kt.',
      '..kcccbccccckst.',
      '..ksccbcccccks..',
      '..kkccbccccck...',
      '...kccccccck....',
      '....kddkkddk....',
      '....kkkk.kkkk...',
    ],
    palette: { k: K, h: '#6fb55a', g: '#3f7d3a', s: '#b9825a', e: K, c: '#7a5230', b: '#d9b24a', d: '#3b2a20', l: '#8fd16a', t: '#8a5a2b' },
  },
  cuco: {
    rows: [
      '................',
      '...kk......kk...',
      '...kbk....kbk...',
      '...kbbkkkkbbk...',
      '..kbbbbbbbbbbk..',
      '..kbwwkbbkwwbk..',
      '..kbwkwbbwkwbk..',
      '..kbwwkoowwwbk..',
      '..kbbbkookbbbk..',
      '..kblllllllbbk..',
      '..kbllkllklbbk..',
      '..kblllllllbbk..',
      '...kbllkllbbk...',
      '....kbbbbbbk....',
      '....kokkkkok....',
      '...kokk..kkok...',
    ],
    palette: { k: K, b: '#8a6a4a', w: '#fff6d8', o: '#f2a33a', l: '#d9c09a' },
  },
  enredo: {
    rows: [
      '................................',
      '................................',
      '................................',
      '................................',
      '.................f..............',
      '........f.......ff......f.......',
      '.........f...kkkkkkk...f........',
      '..........kkklldddggkkk.........',
      '.........kllllldggdggdgk........',
      '.......kkllllldggggdddggkk......',
      '......kdlddllgdgggggddggggk.....',
      '......klllldgdggggggdgddggk.....',
      '.....kdllllgkdgggggdkgggdggk....',
      '....kdllllkkdgdgggdgkkgggdggk...',
      '....kdlllgwwwggddgdgwwwgdgddk...',
      '...kdddlggwwkggggdggwwkgdgggdk..',
      '...kllldggwwkggggddgwwkdgggggk..',
      '...kllggddggggggdggddggggggggk..',
      '...klggggddggggdgggggddggggggk..',
      '...kggggdggdgggdgggggdddggggdk..',
      '...kggggdgggdddggggggdggdggdgk..',
      '...kgggdggggggdgggggdggggdddgk..',
      '....kddgggggrdrdrgrgrgggggddk...',
      '....kgdgggggdrgrgrgrggggggggk...',
      '.....kgdggggdgggggddgggggdgk....',
      '......kgddgdggggggdgdgggdgk.....',
      '......kgggddgggggdgggdggdgk.....',
      '.......kkgdddgggggggggddkk......',
      '.........kgggdggdggggggk........',
      '..........kkkgddggggkkk.........',
      '.............kkkkkkk............',
      '................................',
    ],
    palette: { k: K, g: '#5fa046', d: '#32642d', l: '#aadc78', w: '#ffffff', r: '#c0516a', f: '#8cd264' },
  },
  ovillo: {
    rows: [
      '................',
      '................',
      '........ff......',
      '.....kkkkkkk....',
      '....klllgdggk...',
      '...kldlgggdggk..',
      '..kdlldgggggdgk.',
      '..kllwwwdwwwddk.',
      '.kllgwkwdwkwgggk',
      '.klggwkwgwkwggdk',
      '.kgggggdggggdggk',
      '..kdggrgdgrggdk.',
      '..kgdgdrrrggggk.',
      '...kgdgggggdgk..',
      '....kgggdggdk...',
      '.....kkkkkkk....',
    ],
    palette: { k: K, g: '#96cd78', d: '#5fa055', l: '#cdf0aa', w: '#ffffff', r: '#ff9fb4', f: '#8cd264' },
  },
  signpost: {
    rows: [
      '................',
      '..kkkkkkkkkkk...',
      '..kwwwwwwwwwwk..',
      '..kwddwdwdddwwk.',
      '..kwwwwwwwwwwk..',
      '..kkkkkkkkkkk...',
      '......kpk.......',
      '......kpk.......',
      '......kpk.......',
      '......kpk.......',
      '......kpk.......',
      '......kpk.......',
      '.....kpppk......',
      '....kgkkkgk.....',
      '...kggggggk.....',
      '................',
    ],
    palette: { k: K, w: '#e8c690', d: '#8a5a2b', p: '#9a6a3c', g: '#4f9a5c' },
  },
  'lantern-off': {
    rows: [
      '................',
      '................',
      '.....kkkkkk.....',
      '....kmmmmmmk....',
      '...kmmmmmmmmk...',
      '..kmmmdmmdmmmk..',
      '..kkkkkkkkkkkk..',
      '......kssk......',
      '......kssk......',
      '.....kssssk.....',
      '......kssk......',
      '......kssk......',
      '....kkssssk.....',
      '...kggggggggk...',
      '...kkkkkkkkkk...',
      '................',
    ],
    palette: { k: K, m: '#6c6680', d: '#4b4658', s: '#a9a39a', g: '#4f9a5c' },
  },
  'lantern-on': {
    rows: [
      '..y..........y..',
      '.......y........',
      '.....kkkkkk.....',
      '....kooooyyk....',
      '...koooooyyyk...',
      '..kooowooowyyk..',
      '..kkkkkkkkkkkk..',
      '.y....kwwk....y.',
      '......kwyk......',
      '.....kwyyyk.....',
      '......kwyk......',
      '......kyyk...y..',
      '....kkyyyyk.....',
      '...kggggggggk...',
      '...kkkkkkkkkk...',
      '................',
    ],
    palette: { k: K, o: '#ff8a5c', y: '#ffe470', w: '#ffffff', g: '#4f9a5c' },
  },
  'crystal-off': {
    rows: [
      '................',
      '.......kk.......',
      '......kddk......',
      '.....kdmmdk.....',
      '....kdmmmmdk....',
      '....kdmmmmdk.k..',
      '...kdmmmmmmdkdk.',
      '...kdmmmmmmdkmk.',
      '...kdmmmmmmdkmk.',
      '...kdmmmmmmdkdk.',
      '....kdmmmmdk.k..',
      '..kkkkkkkkkkkkk.',
      '.kppppppppppppk.',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................',
    ],
    palette: { k: K, d: '#4b4658', m: '#6c6680', p: '#5a5476' },
  },
  'crystal-on': {
    rows: [
      '.......w........',
      '.......kk.......',
      '......kwck......',
      '.....kwcccbk....',
      '....kwccccbk....',
      '....kwccccbk.k..',
      '..w.kwccccccbkwk',
      '...kwccccccbkck.',
      '...kwccccccbkck.',
      '...kwccccccbkbk.',
      '....kccccccbk.k.',
      '..kkkkkkkkkkkkk.',
      '.kppppppppppppk.',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................',
    ],
    palette: { k: K, w: '#ffffff', c: '#8fe8ff', b: '#3fa8d8', p: '#5a5476' },
  },
  plank: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.kkkkkkkkkkkkkk.',
      'kooooooooooooook',
      'kowooooodoooooodk',
      'koooooooooooodok',
      'kddddddddddddddk',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ].map((r) => r.slice(0, 16)),
    palette: { k: K, o: '#c98a4b', w: '#e8b878', d: '#8a5a2b' },
  },
  'bridge-broken': {
    rows: [
      'k..............k',
      'kk............kk',
      'kok..........kok',
      'kok..........kok',
      'kok..........kok',
      'kokk........kkok',
      'kodk........kdok',
      'kodk..kk....kdok',
      'kok...kok....kok',
      'kok...kdk....kok',
      'kok....k.....kok',
      'kok..........kok',
      'kok..........kok',
      'kok..........kok',
      'kok..........kok',
      'kk............kk',
    ],
    palette: { k: K, o: '#c98a4b', d: '#8a5a2b' },
  },
  'bridge-fixed': {
    rows: [
      'kkkkkkkkkkkkkkkk',
      'koooooooooooooook',
      'kddddddddddddddk',
      'kkkkkkkkkkkkkkkk',
      'koooooooooooooook',
      'kddddddddddddddk',
      'kkkkkkkkkkkkkkkk',
      'koooooooooooooook',
      'kddddddddddddddk',
      'kkkkkkkkkkkkkkkk',
      'koooooooooooooook',
      'kddddddddddddddk',
      'kkkkkkkkkkkkkkkk',
      'koooooooooooooook',
      'kddddddddddddddk',
      'kkkkkkkkkkkkkkkk',
    ].map((r) => r.slice(0, 16)),
    palette: { k: K, o: '#c98a4b', d: '#8a5a2b' },
  },
  // Rana de los puzles del río (#117): verde, luz arriba a la izquierda.
  frog: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '...kkk....kkk...',
      '..kwwwk..kwwwk..',
      '..kwkwkkkkwkwk..',
      '.klllgggggggggk.',
      '.klgggggggggggk.',
      '.kgkkkkkkkkkkgk.',
      '.kgggyyyyyygggk.',
      '..kgggyyyygggk..',
      '.kgdkkkkkkkkdgk.',
      'kgdk........kdgk',
      'kkk..........kkk',
      '................',
    ],
    palette: { k: K, w: '#ffffff', l: '#9be36b', g: '#4fb04a', d: '#2f7a33', y: '#e8f0a0' },
  },
  // Sala sin descubrir (gris), pendiente (runa amarilla) y hecha (runa azul).
  'room-off': { rows: PORTAL_ROWS, palette: { ...PORTAL_STONE, r: '#7d786c', g: '#8f8a7e', o: '#24212a' } },
  'room-on': { rows: PORTAL_ROWS, palette: { ...PORTAL_STONE, r: '#f4c542', g: '#fff3b0', o: '#3b2f52' } },
  'room-done': { rows: PORTAL_ROWS, palette: { ...PORTAL_STONE, r: '#4aa8ff', g: '#c9ecff', o: '#1f3a5c' } },
  // Chispita perdida (#119): estrella de cuatro puntas con dos destellos sueltos.
  chispita: {
    rows: [
      '................',
      '................',
      '................',
      '.......k........',
      '......kyk...w...',
      '......kyk.......',
      '.....kywyk......',
      '..kkkywwwykkk...',
      '.kyyywwwwwyyyk..',
      '..kkkywwwykkk...',
      '.....kywyk......',
      '......kyk.......',
      '..w...kyk.......',
      '.......k........',
      '................',
      '................',
    ],
    palette: { k: K, y: '#ffd84d', w: '#fff8d0' },
  },
};

/** Dibuja un sprite del mapa. */
export function drawMapSprite(id: MapSpriteId): Grid {
  const spec = MAP_SPRITES[id];
  const width = Math.max(...spec.rows.map((r) => r.length));
  const g = newGrid(width, spec.rows.length);
  spec.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = spec.palette[ch];
      if (color !== undefined) setPx(g, x, y, hex(color));
    });
  });
  return g;
}

/** Errores de los datos: filas del mismo ancho y letras con color. */
export function validateMapSprites(): string[] {
  const errors: string[] = [];
  for (const [id, spec] of Object.entries(MAP_SPRITES)) {
    const width = spec.rows[0]?.length ?? 0;
    spec.rows.forEach((row, y) => {
      if (row.length !== width) errors.push(`${id}: la fila ${y} mide ${row.length} y no ${width}`);
      for (const ch of row) if (ch !== '.' && spec.palette[ch] === undefined) errors.push(`${id}: letra sin color «${ch}»`);
    });
  }
  return errors;
}
