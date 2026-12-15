import { CASTLE_SPRITES, type CastleSpriteId } from './castleSprites.js';
import { hex, newGrid, setPx, type Grid } from './grid.js';

/**
 * Personajes y objetos de la historia en el mapa, dibujados como texto
 * (una letra por píxel, '.' transparente). Personas de 16×16 como el
 * personaje; los jefes del mapa (Borrón, Enredo, Alud, Remolino), de 32×32. Contorno oscuro y luz desde
 * arriba a la izquierda.
 */
export type MapSpriteId =
  | 'tecla'
  | 'bartola'
  | 'brinco-steps'
  | 'merchant-cart'
  | 'bruno'
  | 'lina'
  | 'pedrolo'
  | 'uni'
  | 'borron'
  | 'borroncito'
  | 'olma'
  | 'cuco'
  | 'mia'
  | 'campanero'
  | 'enredo'
  | 'ovillo'
  | 'cima'
  | 'eco'
  | 'alud'
  | 'bolita'
  | 'remo'
  | 'nacar'
  | 'remolino'
  | 'rizo'
  | 'merce'
  | 'teo'
  | 'ona'
  | 'tortuga'
  | 'platillo'
  | 'crate'
  | 'crate-done'
  | 'sluice'
  | 'sluice-open'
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
  | 'chispita'
  | 'stone-steps'
  | 'stone-steps-done'
  | 'medal'
  | 'medal-half'
  | 'ladybug'
  | 'mushroom'
  | 'snowball'
  | 'shell'
  | 'gift'
  | 'ford-stones'
  | 'post-off'
  | 'post-on'
  | 'hollow-knot'
  | 'waterfall'
  | 'tunnel-crack'
  | 'cave-mouth'
  | CastleSpriteId;

interface SpriteSpec {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

const K = '#1b2a1f';

/**
 * Saltos de piedra (#140): tres piedras con nieve que suben en diagonal, para
 * subir con las botas de saltos. Subidos, con una banderita arriba.
 */
function stoneStepsRows(flag: boolean): string[] {
  const grid = Array.from({ length: 16 }, () => Array<string>(16).fill('.'));
  const put = (x: number, y: number, c: string): void => {
    const row = grid[y];
    if (row && x >= 0 && x < 16) row[x] = c;
  };
  const stone = ['.kkkk.', 'kwwwwk', 'kmmmdk', 'kmmddk', '.kkkk.'];
  for (const [sx, sy] of [[0, 10], [5, 7], [10, 4]] as const) {
    stone.forEach((row, dy) => [...row].forEach((c, dx) => c !== '.' && put(sx + dx, sy + dy, c)));
  }
  if (flag) {
    for (let y = 0; y < 5; y++) put(12, y, 'k');
    for (const [x, y] of [[13, 0], [14, 0], [13, 1], [14, 1], [15, 1], [13, 2]] as const) put(x, y, 'r');
  }
  return grid.map((row) => row.join(''));
}

const STONE_STEPS_PALETTE = { k: K, w: '#ffffff', m: '#9aa3a8', d: '#6b7178', r: '#e04848' };

/**
 * Medalla dorada con su cinta (#146), entera o partida: la media es la mitad
 * izquierda con el borde en zigzag. Luz desde arriba a la izquierda.
 */
function medalRows(half: boolean): string[] {
  const grid = Array.from({ length: 16 }, () => Array<string>(16).fill('.'));
  const disc = (x: number, y: number): boolean => Math.hypot(x - 7.5, y - 9.5) <= 5 && (!half || x <= 7 + (y % 2));
  const ribbon = (x: number, y: number): string | undefined => {
    if (y < 1 || y > 4) return undefined;
    if (x >= 2 + y && x <= 3 + y) return 'r';
    if (!half && x >= 12 - y && x <= 13 - y) return 'b';
    return undefined;
  };
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const row = grid[y];
      if (!row) continue;
      if (disc(x, y)) {
        const lit = x - 7.5 + (y - 9.5);
        row[x] = lit < -5 ? 'w' : lit > 3.5 ? 'o' : 'y';
      } else {
        const r = ribbon(x, y);
        if (r) row[x] = r;
      }
    }
  }
  const filled = (x: number, y: number): boolean => (grid[y]?.[x] ?? '.') !== '.' && grid[y]?.[x] !== 'k';
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const row = grid[y];
      if (!row || row[x] !== '.') continue;
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) row[x] = 'k';
    }
  }
  return grid.map((row) => row.join(''));
}

const MEDAL_PALETTE = { k: K, y: '#ffd84d', w: '#fff8d0', o: '#c99b20', r: '#e04848', b: '#4a7bd6' };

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
  ...CASTLE_SPRITES,
  // Bartola, la viajera (#180): sombrero ancho, bufanda y capa de remiendos.
  bartola: {
    rows: [
      '.....kkkkkk.....',
      '....kbbbbbbk....',
      '....krrrrrrk....',
      '.kkkbbbbbbbbkkk.',
      '.kbbbbbbbbbbbbk.',
      '...kssssssssk...',
      '...kskssssksk...',
      '....kssssssk....',
      '...kooooooook...',
      '..kppoppppoppk..',
      '.kspppyppppppsk.',
      '.kspppppppyppsk.',
      '..kppppppppppk..',
      '...kddkkkkddk...',
      '...kddk..kddk...',
      '...kkkk..kkkk...',
    ],
    palette: { k: K, b: '#7a5a8c', r: '#e8a33c', s: '#d9a07a', o: '#e8a33c', p: '#8a6a9c', y: '#f2d27a', d: '#3b2a20' },
  },
  // Huellas de Brinco (#180): dos patitas en la hierba.
  'brinco-steps': {
    rows: [
      '................',
      '................',
      '..o.o...........',
      '.ooooo..........',
      '..ooo...........',
      '................',
      '..........o.o...',
      '.........ooooo..',
      '..........ooo...',
      '................',
      '...o.o..........',
      '..ooooo.........',
      '...ooo..........',
      '................',
      '................',
      '................',
    ],
    palette: { o: '#b8662e' },
  },
  // Su carro: toldo de rayas y la ropa colgada.
  'merchant-cart': {
    rows: [
      '.kkkkkkkkkkkkkk.',
      'krwrwrwrwrwrwrwk',
      'krwrwrwrwrwrwrwk',
      '.kkkkkkkkkkkkkk.',
      '..kb........bk..',
      '..kb.ggyyp..bk..',
      '..kb.ggyyp..bk..',
      '.kkkkkkkkkkkkkk.',
      '.knnnnnnnnnnnnk.',
      '.knmnmnmnmnmnmk.',
      '.knnnnnnnnnnnnk.',
      '.kkkkkkkkkkkkkk.',
      '..kak......kak..',
      '.kaaak....kaaak.',
      '..kak......kak..',
      '...k........k...',
    ],
    palette: { k: K, r: '#d9534f', w: '#f6f1e3', b: '#7a5a34', g: '#5fae8a', y: '#f2d27a', p: '#c27ab8', n: '#a0703c', m: '#7a5a34', a: '#6e4527' },
  },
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
  // La entrada (14 dic): Mía, la panadera, y el campanero, un búho viejo y sordo de la torre del reloj.
  mia: {
    rows: [
      '.....kkkkkk.....',
      '....kwwwwwwk....',
      '...kwwwwwwwwk...',
      '...kkkkkkkkkk...',
      '...kssssssssk...',
      '...kskssssksk...',
      '...khsssssshk...',
      '....kssppssk....',
      '..kooooooooook..',
      '.kowwwwwwwwwwok.',
      '.ksowwwwwwwwosk.',
      '.ksowwwwwwwwosk.',
      '..kowwwwwwwwok..',
      '...kddkkkkddk...',
      '...kddk..kddk...',
      '...kkkk..kkkk...',
    ],
    palette: { k: K, w: '#fff6e6', s: '#f0c39a', h: '#7a4a2a', p: '#e0705a', o: '#f08a2c', d: '#3b2a20' },
  },
  campanero: {
    rows: [
      '................',
      '..kk........kk..',
      '..kgk......kgk..',
      '..kggkkkkkkggk..',
      '.kggggggggggggk.',
      '.kgkkkkggkkkkgk.',
      '.kkwwkkggkkwwkk.',
      '.kgkkkkookkkkgk.',
      '.kgggggookggggk.',
      '.kgllllllllllgk.',
      '.kgllkllkllllgk.',
      '..kgllllllllgk..',
      '..kgglllllllgkyk',
      '...kggggggggkyyk',
      '....kokkkkok.kk.',
      '...kokk..kkok...',
    ],
    palette: { k: K, g: '#8c8578', w: '#fffbe8', o: '#e8a23a', l: '#d8cfbd', y: '#f2c94c' },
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
  cima: {
    rows: [
      '......kwk.......',
      '....kkrrrkk.....',
      '...krwrrrwrk....',
      '..kwwwwwwwwwk...',
      '..knsssssssnk...',
      '..knskssksnnk...',
      '..knspssspsnk...',
      '...knsssssnk....',
      '...krrrrrrrrk...',
      '..kccrccccccck..',
      '..kscrccccccsk..',
      '..kscccbbcccsk..',
      '...kcccccccck...',
      '....kddkkddk....',
      '....kddk.kddk...',
      '....kkkk.kkkk...',
    ],
    palette: { k: K, w: '#ffffff', r: '#d9453a', n: '#7a5230', s: '#f2c79b', p: '#f29a8a', c: '#3d7fc4', b: '#2a5a8f', d: '#5a3a22' },
  },
  eco: {
    rows: [
      '................',
      '................',
      '...kk......kk...',
      '..kbbk....kbbk..',
      '..kbbbkkkkbbbk..',
      '..kbbbbbbbbbbk..',
      '.kbbbbbbbbbbbbk.',
      '.kbbkkbbbbkkbbk.',
      '.kbbwkbbbbwkbbk.',
      '.kbbbbllllbbbbk.',
      '.kbblllkklllbbk.',
      '.kbbllllllllbbk.',
      '..kbbllwwllbbk..',
      '...kbbllllbbk...',
      '....kbbbbbbk....',
      '.....kkkkkk.....',
    ],
    palette: { k: K, b: '#9a6a3e', l: '#e8d2aa', w: '#ffffff' },
  },
  alud: {
    rows: [
      '................................',
      '................................',
      '................................',
      '............kkkkkkkk............',
      '..........kkwkkwwwwwkk..........',
      '........kkwwkggkwwwwwwkk........',
      '.......kwwwwkgmkwwwwwwwwk.......',
      '......kwwllwwkkwwwwwwwwwwk......',
      '.....kwwlwwwwwwwwwwwwwwkkwk.....',
      '....kwwwlwwwwwwwwwwwwwkggkwk....',
      '....kwwwwwwwwwwwwwwwwwkgmkwk....',
      '...kwwwwwkwwwwwwwwwwwkwkkwwwk...',
      '...kwwwwwwkkwwwwwwwkkwwwwwwwk...',
      '..kwwwwwwwwwkwwwwwkwwwwwwwwwwk..',
      '..kwwwwwwwekwwwwwwwekwwwwwwwwk..',
      '..kwwwwwwwkkwwwwwwwkkwwwwwwwbk..',
      '..kwwwwwwwwwwwwwwwwwwwwwwwwbbk..',
      '..kwwwwwwwwwwwwwwwwwwwwwwbbbbk..',
      '..kwwwkkwwwwwwwwwwwwwwwwbbbbbk..',
      '..kwwkggkwwwkkkkkkkwwwwbbbbbbk..',
      '..kwwkgmkwwkrerererkwbbbbbbbdk..',
      '...kwwkkwwwkrrrrrrrkbbbbbbbdk...',
      '...kwwwwwwwwkkkkkkkbbbbbbbddk...',
      '....kwwwwwwwwwwwwbbbkkbbdddk....',
      '....kwwwwwwwwwwwbbbkggkddddk....',
      '.....kwwwwwwwwwbbbbkgmkdddk.....',
      '......kwwwwwwbbbbbbbkkdddk......',
      '.......kwwwwbbbbbbbdddddk.......',
      '........kkwbbbbbbbddddkk........',
      '..........kkbbbbddddkk..........',
      '............kkkkkkkk............',
      '................................',
    ],
    palette: { k: K, w: '#f4f8ff', l: '#ffffff', b: '#bcd4ec', d: '#8fb0d4', g: '#8a8f99', m: '#5f6470', e: '#ffffff', r: '#c0516a' },
  },
  bolita: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.....kkkkkk.....',
      '....kwwwwwwk....',
      '...kwwwwwwwwk...',
      '..kwwkwwwwkwwk..',
      '..kwwkwwwwkwwk..',
      '..kwpwwggwwpwk..',
      '..kwwwkwwkwwwk..',
      '..kbwwwkkwwwbk..',
      '...kbbwwwwbbk...',
      '....kbbbbbbk....',
      '.....kkkkkk.....',
      '................',
    ],
    palette: { k: K, w: '#f4f8ff', b: '#bcd4ec', g: '#8a8f99', p: '#ff9fb4' },
  },
  // Lago del Reparto (#166): Remo el barquero, Nácar la nutria, el Gran Remolino y Rizo.
  remo: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kyyyyyyk....',
      '....krrrrrrk....',
      '..kkyyyyyyyykk..',
      '..kyyyyyyyyyyk..',
      '...kkssssssk....',
      '...kskssksk.....',
      '...ksssssssk....',
      '...knnsppsnk....',
      '....knnnnnk.....',
      '..kbwbwbwbwbk...',
      '..ksbwbwbwbsk...',
      '...kbwbwbwbk....',
      '....kddkddk.....',
      '....kkkkkkk.....',
    ],
    palette: { k: K, y: '#f2d27a', r: '#2f6fb0', s: '#f2c79b', n: '#8a5a2b', p: '#d98a7a', b: '#2f6fb0', w: '#ffffff', d: '#4a3a2a' },
  },
  nacar: {
    rows: [
      '................',
      '................',
      '....kk....kk....',
      '...kbbk..kbbk...',
      '...kbbbkkbbbk...',
      '..kbbbbbbbbbbk..',
      '..kbkkbbbbkkbk..',
      '..kbwkbbbbwkbk..',
      '.kbbbbllllbbbbk.',
      '.kwbllkkkkllbwk.',
      '.kbbllllllllbbk.',
      '..kbbllppllbbk..',
      '...kbbllllbbkk..',
      '....kbbbbbbkbbk.',
      '....kbkkkkbkkbk.',
      '.....k....k..k..',
    ],
    palette: { k: K, b: '#6e4a2e', l: '#e6cfa8', w: '#ffffff', p: '#2a1a10' },
  },
  remolino: {
    rows: [
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '..............kkkk..............',
      '..........kkkkddddkkkk..........',
      '........kkddddddddddddkk........',
      '......kkdddbbbbbbdddddddkk......',
      '.....kddbbbbbbbbbbbddddddwk.....',
      '....kdbbbbbbbbbbbbbbbdddddwk....',
      '...kdbbbbblllllllbbbbbddddwwk...',
      '...kbbbblllllllllllbbbbddddwk...',
      '..kbbbblllekkwwwwlllekkddddwwk..',
      '..kbbbllllkkkdddwwllkkkbdddwwk..',
      '..kbbblllwkkkddddwllkkkbddddwk..',
      '..kbblllwwddddbbdwlllbbbdddwwk..',
      '..kbbblllwwdddbbllllbbbddddwwk..',
      '..kbbblllwwdddbbbllbbbbddddwwk..',
      '..kbbblllwwddddbbbbbbbdddddwlk..',
      '..kbbbblllwdkkkkkkkkkdddddwwlk..',
      '...kbbblllwwdrrrrrrrdddddwwlk...',
      '...kbbbblllwwdkkkkkddddwwwllk...',
      '....kbbbblllwwwwdddddwwwlllk....',
      '.....kbbbbllllwwwwwwwwllllk.....',
      '......kkbbblllllllllllllkk......',
      '........kkbbbbllllllllkk........',
      '..........kkkkbbbbkkkk..........',
      '..............kkkk..............',
      '................................',
      '................................',
      '................................',
    ],
    palette: { k: K, w: '#f2fbff', l: '#9fd8f7', b: '#4f9fe0', d: '#2c64a8', e: '#ffffff', r: '#c0516a' },
  },
  rizo: {
    rows: [
      '................',
      '................',
      '................',
      '.......kk.......',
      '......kwlk......',
      '.....kwllck.....',
      '....kwllllck....',
      '...kllkllkllk...',
      '...klwkllwklk...',
      '..klllllllllck..',
      '..kllppllppllk..',
      '..kcllkkkkllck..',
      '...kcllllllck...',
      '.kkkkcccccckkkk.',
      'kdddkkkkkkkkdddk',
      '.kkk........kkk.',
    ],
    palette: { k: K, w: '#ffffff', l: '#9fd8f7', c: '#4f9fe0', p: '#ff9fb4', d: '#7cc8f2' },
  },
  // Compuerta del lago (#167): bajada (tablones) y subida (pasa el agua, con banderita).
  sluice: {
    rows: [
      'kkkk........kkkk',
      'kodk........kodk',
      'kodkkkkkkkkkkodk',
      'kodooooooooooodk',
      'kodkkkkkkkkkkodk',
      'kodkkkkkkkkkkodk',
      'kodkooooooookodk',
      'kodkddddddddkodk',
      'kodkddddddddkodk',
      'kodkkkkkkkkkkodk',
      'kodkooooooookodk',
      'kodkddddddddkodk',
      'kodkddddddddkodk',
      'kodkddddddddkodk',
      'kodkkkkkkkkkkodk',
      'kodkafaaaafakodk',
    ],
    palette: { k: K, o: '#c98a4b', d: '#8a5a2b', a: '#4f9fe0', f: '#c6efff', g: '#5cc65a' },
  },
  'sluice-open': {
    rows: [
      'kkkk..kgg...kkkk',
      'kodk..kggg..kodk',
      'kodkkkkgkkkkkodk',
      'kodooooooooooodk',
      'kodkkkkkkkkkkodk',
      'kodkaaafaaafkodk',
      'kodkaafaaafakodk',
      'kodkafaaafaakodk',
      'kodkfaaafaaakodk',
      'kodkaaafaaafkodk',
      'kodkaafaaafakodk',
      'kodkafaaafaakodk',
      'kodkfaaafaaakodk',
      'kodkaaafaaafkodk',
      'kodkaafaaafakodk',
      'kodkafaaaafakodk',
    ],
    palette: { k: K, o: '#c98a4b', d: '#8a5a2b', a: '#4f9fe0', f: '#c6efff', g: '#5cc65a' },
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
  // Vado del río (#233): piedras planas que se pisan para cruzar, de arriba abajo (girado si se cruza de lado).
  'ford-stones': {
    rows: [
      '.....kkkkk......',
      '....kwmmmmk.....',
      '....kmmmmdk.....',
      '.....kkddk......',
      '................',
      '.........kkkkk..',
      '........kwmmmmk.',
      '........kmmmmdk.',
      '.........kkddk..',
      '...kkkkk........',
      '..kwmmmmk.......',
      '..kmmmmdk.......',
      '...kkddk........',
      '................',
      '.......kkkkk....',
      '......kwmmmdk...',
    ],
    palette: { k: K, w: '#f2f4f6', m: '#c3c9cf', d: '#8e969f' },
  },
  // Posta de Uni (#235): un poste de madera con un farolillo; encendida, el farolillo brilla.
  'post-off': {
    rows: [
      '................',
      '.......kk.......',
      '......kddk......',
      '.....kddddk.....',
      '.....kgwggk.....',
      '.....kggggk.....',
      '.....kggggk.....',
      '......kddk......',
      '......kbbk......',
      '......kbbk......',
      '......kbbk......',
      '......kbbk......',
      '......kbbk......',
      '....kkkbbkkk....',
      '...kppppppppk...',
      '....kkkkkkkk....',
    ],
    palette: { k: K, d: '#4a5560', g: '#7d8a96', w: '#c9d3dc', b: '#9a6a3c', p: '#8e969f' },
  },
  'post-on': {
    rows: [
      '...o........o...',
      '.......kk.......',
      '..o...kddk...o..',
      '.....kddddk.....',
      '...o.kywyyk.o...',
      '.....kyyyyk.....',
      '..o..kyyyyk..o..',
      '......kddk......',
      '......kbbk......',
      '......kbbk......',
      '......kbbk......',
      '......kbbk......',
      '......kbbk......',
      '....kkkbbkkk....',
      '...kppppppppk...',
      '....kkkkkkkk....',
    ],
    palette: { k: K, d: '#4a5560', y: '#ffd84d', w: '#fff6c2', o: '#fff1a6', b: '#9a6a3c', p: '#b2b8c0' },
  },
  // Secretos escondidos (#238): el agujero de un árbol hueco (encima del árbol), la cascada que tapa
  // el paso, la grieta de la roca donde hay un túnel y, ya encontrado, la boca del túnel.
  'hollow-knot': {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '......kkkk......',
      '.....kddddk.....',
      '.....kddddk.....',
      '.....kddddk.....',
      '......kddk......',
      '.......kk.......',
      '................',
      '................',
    ],
    palette: { k: K, d: '#2a1a10' },
  },
  waterfall: {
    rows: [
      'kkkkkkkkkkkkkkkk',
      'kccwbcwbbwcbwcck',
      'kwbbwcbwccwbcwbk',
      'kwbcwbbwcbwccwbk',
      'kbwcbwccwbcwbbwk',
      'kcwbbwcbwccwbcwk',
      'kcbwccwbcwbbwcbk',
      'kbbwcbwccwbcwbbk',
      'kwccwbcwbbwcbwck',
      'kwcbwccwbcwbbwck',
      'kcwbcwbbwcbwccwk',
      'kbwccwbcwbbwcbwk',
      'kbcwbbwcbwccwbck',
      'kccwbcwbbwcbwcck',
      'kwbbwcbwccwbcwbk',
      'kmwwmwwmmwwmwwmk',
    ],
    palette: { k: K, w: '#f4fbff', b: '#4a9be0', c: '#7cc0f0', m: '#cfe9fb' },
  },
  // La grieta del túnel (#254): una cuña oscura que se abre hacia abajo, con su borde claro y dos piedrecitas
  // caídas al pie. Antes era una raya fina que casi no se veía; sigue siendo más pequeña que la boca ya encontrada.
  'tunnel-crack': {
    rows: [
      '................',
      '........kk......',
      '........kdk.....',
      '.......kddk.....',
      '.......kdk......',
      '......kddk......',
      '......khdk......',
      '.....khddkk.....',
      '.....khdddk.....',
      '....khddddk.....',
      '....khdddddk....',
      '...khddddddk....',
      '...khdddddddk...',
      '...kkkkkkkkkk...',
      '..pp........pp..',
      '...p.........p..',
    ],
    palette: { k: K, d: '#120c10', h: '#4a4250', p: '#8a8f99' },
  },
  'cave-mouth': {
    rows: [
      '................',
      '................',
      '.....pppppp.....',
      '...ppddddddpp...',
      '..pddddddddddp..',
      '..pddddddddddp..',
      '.pddddddddddddp.',
      '.pddddddddddddp.',
      '.pddddddddddddp.',
      '.pddddddddddddp.',
      '.pddddddddddddp.',
      '.pddddddddddddp.',
      '.pddddddddddddp.',
      '.pddddddddddddp.',
      '.ppddddddddddpp.',
      '................',
    ],
    palette: { p: '#8a8f99', d: '#120c10' },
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
  'stone-steps': { rows: stoneStepsRows(false), palette: STONE_STEPS_PALETTE },
  'stone-steps-done': { rows: stoneStepsRows(true), palette: STONE_STEPS_PALETTE },
  medal: { rows: medalRows(false), palette: MEDAL_PALETTE },
  'medal-half': { rows: medalRows(true), palette: MEDAL_PALETTE },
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
  // Cosas de los encargos de contar (#147): pequeñas, centradas y distintas de las flores del suelo.
  // Concha del encargo de contar de Rizo (#166): abanico rosado con estrías.
  shell: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkwpwpkk....',
      '...kwpwpwpwpk...',
      '...kpwpwpwpdk...',
      '..kwpwpwpwpddk..',
      '..kpwpwpwpdpdk..',
      '...kpwpwpdpdk...',
      '....kkpppdkk....',
      '......kkkk......',
      '................',
      '................',
      '................',
    ],
    palette: { k: K, w: '#fff0f4', p: '#f4a6bc', d: '#c97890' },
  },
  ladybug: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.......kk.......',
      '......kkkk......',
      '.....krrkrrk....',
      '....krwrkrrrk...',
      '....krrkkkrrk...',
      '....krrrkrrrk...',
      '....kkrrkrkrk...',
      '.....krrkrrk....',
      '......kkkkk.....',
      '................',
      '................',
      '................',
    ],
    palette: { k: K, r: '#e04848', w: '#ffb0a8' },
  },
  mushroom: {
    rows: [
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkrrrrkk....',
      '...krrwrrrrrk...',
      '..krrwwrrwrrrk..',
      '..krrrrrrwwrrk..',
      '..kkkkkkkkkkkk..',
      '.....kccck......',
      '.....kcccck.....',
      '.....kccsck.....',
      '.....kcccck.....',
      '......kkkk......',
      '................',
      '................',
    ],
    palette: { k: K, r: '#d83a3a', w: '#fff8f0', c: '#f4e6c8', s: '#cbb88e' },
  },
  snowball: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkwwwwkk....',
      '...kwwwwwwwbk...',
      '...kwwlwwwwbk...',
      '..kwwwwwwwwbbk..',
      '..kwwwwwwwbbbk..',
      '...kwwwwwbbbk...',
      '...kbwwbbbbbk...',
      '....kkbbbbkk....',
      '......kkkk......',
      '................',
      '................',
    ],
    palette: { k: K, w: '#ffffff', l: '#ffffff', b: '#b8cce8' },
  },
  // Marca de la cadena de favores (#148) sobre el vecino al que hay que ir.
  gift: {
    rows: [
      '................',
      '................',
      '................',
      '.....kk..kk.....',
      '....kyyk.kyyk...',
      '.....kyykyyk....',
      '..kkkkkkkkkkkk..',
      '..kppppyyppqqk..',
      '..kkkkkyykkkkk..',
      '...kpppyyppqk...',
      '...kpppyyppqk...',
      '...kpppyyqqqk...',
      '...kqqqyyqqqk...',
      '...kkkkkkkkkk...',
      '................',
      '................',
    ],
    palette: { k: K, y: '#ffd84d', p: '#f07ea6', q: '#c4517e' },
  },
  // Valle del Mercado (15 dic): Mercè la tendera, Teo el tejedor, Ona la aguadora, la Tortuga Báscula y Platillo.
  merce: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....knnnnnnk....',
      '...knnnnnnnnk...',
      '...knssssssnk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '....kssppssk....',
      '.....kssssk.....',
      '...kkrrrrrrkk...',
      '..krrggggggrrk..',
      '..ksrggwwggrsk..',
      '...krggggggrk...',
      '....kggggggk....',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: K, n: '#3a2418', s: '#d9a37a', p: '#b0453f', r: '#c0392b', g: '#4f9a5c', w: '#ffffff', d: '#4a3a2a' },
  },
  teo: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kcccccck....',
      '...kcwcccccck...',
      '..kkkkkkkkkkkk..',
      '....kssssssk....',
      '....kskssksk....',
      '....kssssssk....',
      '....knsppsnk....',
      '.....knnnnk.....',
      '...kyyyyyyyyk...',
      '..kbybbbbbbybk..',
      '..ksbbbbbbbbsk..',
      '...kbbbbbbbbk...',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: K, c: '#7a4fa3', w: '#ffffff', s: '#f2c79b', n: '#8a5a2b', p: '#d98a7a', y: '#ffd84d', b: '#3b6fb6', d: '#4a3a2a' },
  },
  ona: {
    rows: [
      '.....kkkkkk.....',
      '....kjjjjjjk....',
      '....kjwjjjjk....',
      '.....kkkkkk.....',
      '....knnnnnnk....',
      '...knssssssnk...',
      '...knskssksnk...',
      '...knssssssnk...',
      '...knssppssnk...',
      '...knkssssknk...',
      '...kkaaaaaakk...',
      '..ksaaaaaaaask..',
      '...kaaaaaaaak...',
      '...kaawaawaak...',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: K, j: '#c87a4a', w: '#ffffff', n: '#2a1a10', s: '#a8744f', p: '#b0453f', a: '#2fa39a', d: '#4a3a2a' },
  },
  tortuga: {
    rows: [
      '................................',
      '................................',
      '.............kkkkk..............',
      '............kwwwwwk.............',
      '............kyyyyyk.............',
      '...........kkyyyyykk............',
      '..........kwwwwwwwwwk...........',
      '..........kyyyyyyyyyk...........',
      '.........kkyyyyyyyyykk..........',
      '........kkkwwwwwwwwwkkk.........',
      '........kyyyyyyyyyyyyyk.........',
      '........kyyyyyyyyyyyyyk.........',
      '........kkkstssstsskkk..........',
      '.......kllllssstssstssk.........',
      '.....kksllllsstssstssstkk.......',
      '....ktssllllstssstssstsssk......',
      '....kssslllltssstssstssstk......',
      '...kssstssstssstssstssstsskkk...',
      '...ksstssstssstssstssstssskggk..',
      '...kstssstssstssstssstssstggggk.',
      '..kktssstssstssstssstssstsggekgk',
      '.kkooooooooooooooooooooooogggggk',
      '.kppppppppppppppppppppppppggrrk.',
      '..kkkkgggggggggggggggggggkkggk..',
      '.....kgggkkkkkkkkkkkkkgggk.kk...',
      '.....kgggk...........kgggk......',
      '......kkk.............kkk.......',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
    ],
    palette: { k: K, w: '#fff2b0', y: '#c99b20', s: '#5f9a4c', t: '#3f7a3a', l: '#9fd07a', o: '#e0b84a', p: '#a87a20', g: '#7cbf5a', e: '#ffffff', r: '#c0516a' },
  },
  platillo: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '...kkkkkkk......',
      '..kyyyyyyyk.....',
      '.kywyyyyyyyk....',
      '.kyyyyyyyyyk.kk.',
      'kooooooooooookgk',
      '.kgggggggggggggk',
      '..kgkkgggggkgk..',
      '...kk.kkkkk.kk..',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: { k: K, y: '#e0b84a', w: '#fff8d0', o: '#c99b20', g: '#6fb35a' },
  },
  // Caja de tela del Valle: cerrada (con su cinta) y pesada y apartada (con banderita).
  crate: {
    rows: [
      '................',
      '................',
      '..kkkkkkkkkkkk..',
      '..kwwwwwwwwwwk..',
      '..kmmmmmmmmmmk..',
      '..kmrrmmmmrrmk..',
      '..kmmmmmmmmmmk..',
      '..kkkkkkkkkkkk..',
      '..kwwwwwwwwwwk..',
      '..kmmbbmmbbmmk..',
      '..kmmmmmmmmmmk..',
      '..kmmmmmmmmmmk..',
      '..kddddddddddk..',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
    ],
    palette: { k: K, w: '#d9b26f', m: '#a8763f', r: '#e04848', b: '#3b6fb6', d: '#6b4a2f' },
  },
  'crate-done': {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '.....kkkkkk.....',
      '....kwwwwwwk....',
      '....kmmrrmmk....',
      '....kmmmmmmk....',
      '....kddddddk..k.',
      '....kkkkkkkk.kyk',
      '.............kyk',
      '..............k.',
      '................',
    ],
    palette: { k: K, w: '#d9b26f', m: '#a8763f', r: '#e04848', d: '#6b4a2f', y: '#ffd84d' },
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
