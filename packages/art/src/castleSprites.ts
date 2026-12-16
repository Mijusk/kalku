/**
 * Personajes y cosas de los castillos (hito 11), dibujados como texto igual
 * que los demás sprites del mapa (una letra por píxel, '.' transparente):
 * los cinco guardianes, Trufa, Nora, los Tachones, quien da cada llave y los
 * sitios de los puzles de elegir (zarzas, bloques, cuerda), sin hacer y hechos.
 */
export type CastleSpriteId =
  | 'aina'
  | 'quito'
  | 'decimon'
  | 'multina'
  | 'mitad'
  | 'molan'
  | 'romana'
  | 'prisma'
  | 'moda'
  | 'trufa'
  | 'nora'
  | 'tachon'
  | 'capitan-tachon'
  | 'key-creature'
  | 'painting'
  | 'book'
  | 'talking-door'
  | 'brambles'
  | 'bush-small'
  | 'bush-done'
  | 'blocks'
  | 'blocks-done'
  | 'rope-post'
  | 'rope-done';

interface SpriteSpec {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

const K = '#1b2a1f';
const BLANK = '................';

/** Pinta encima de unas filas: `patch` empieza en (x, y) y sus '.' dejan lo de debajo. */
function overlay(rows: readonly string[], patch: readonly string[], x: number, y: number): string[] {
  return rows.map((row, ry) => {
    const p = patch[ry - y];
    if (p === undefined) return row;
    return [...row].map((c, rx) => {
      const pc = p[rx - x];
      return pc !== undefined && pc !== '.' ? pc : c;
    }).join('');
  });
}

/** La banderita roja de «hecho» arriba a la derecha (como en los saltos de piedra). */
function withFlag(rows: readonly string[]): string[] {
  return overlay(rows, ['kFF.', 'kFFF', 'kF..', 'k...', 'k...'], 12, 0);
}

const FLAG = { F: '#e04848' };

/**
 * Un guardián de castillo: casco con penacho (`o`), cara (`s`), armadura
 * (`b`) y el signo de su castillo en el pecho (`e`). `emblem` va en (5, 9).
 */
function guardianRows(emblem: readonly string[]): string[] {
  const base = [
    '.......kk.......',
    '......kook......',
    '.....kkookk.....',
    '....kmmmmmmk....',
    '...kmwmmmmmdk...',
    '...kmmmmmmmdk...',
    '...kssssssssk...',
    '...kskssssksk...',
    '....kssppssk....',
    '...kbbbbbbbbk...',
    '..kbwbbbbbbbdk..',
    '..ksbbbbbbbbsk..',
    '..kkbbbbbbbbkk..',
    '...kbbbbbbbbk...',
    '...kddk..kddk...',
    '...kkkk..kkkk...',
  ];
  return overlay(base, emblem, 5, 9);
}

const GUARDIAN = { k: K, m: '#c9d1d9', w: '#ffffff', d: '#6b7178', p: '#d9707a' };

export const CASTLE_SPRITES: Readonly<Record<CastleSpriteId, SpriteSpec>> = {
  // Guardiana Aina, del Castillo de las Sumas: armadura azul con un «+» dorado.
  aina: {
    rows: guardianRows(['.....', '..e..', '.eee.', '..e..']),
    palette: { ...GUARDIAN, o: '#ffd84d', s: '#f2c79b', b: '#3b6fb6', e: '#ffd84d' },
  },
  // Quito, de la Torre de las Restas: un casco de olla que le tapa la cara y un «−» en el pecho.
  quito: {
    rows: [
      '....kkkkkkkk....',
      '...kmmmmmmmmk...',
      '..kmwmmmmmmmdk..',
      '..kmkkkkkkkkdk..',
      '..kmmmmmmmmmdk..',
      '...kmmmmmmmdk...',
      '....kkkkkkkk....',
      '...krrrrrrrrk...',
      '..krwrrrrrrrdk..',
      '..ksrryyyyrrsk..',
      '..ksrrrrrrrrsk..',
      '..kkrrrrrrrrkk..',
      '...krrrrrrrrk...',
      '...kddkkkkddk...',
      '...kddk..kddk...',
      '...kkkk..kkkk...',
    ],
    palette: { k: K, m: '#c9d1d9', w: '#ffffff', d: '#6b7178', r: '#c8452f', y: '#ffd84d', s: '#9aa3a8' },
  },
  // Decimón, del Castillo de las Decenas: armadura verde con un «10».
  decimon: {
    rows: guardianRows(['.....', 'e.eee', 'e.e.e', 'e.eee']),
    palette: { ...GUARDIAN, o: '#8a5a2b', s: '#c68a5a', b: '#4f9a5c', e: '#ffd84d' },
  },
  // Multina, de la Fortaleza de las Tablas: armadura morada con un «×».
  multina: {
    rows: guardianRows(['.....', '.e.e.', '..e..', '.e.e.']),
    palette: { ...GUARDIAN, o: '#ffffff', s: '#8d5a3b', b: '#7a4fa3', e: '#ffd84d' },
  },
  // Mitad, del Palacio del Reparto: armadura turquesa con un «÷».
  mitad: {
    rows: guardianRows(['..e..', '.....', 'eeeee', '.....', '..e..']),
    palette: { ...GUARDIAN, o: '#9fd8f7', s: '#f2c79b', b: '#2f9fb0', e: '#ffffff' },
  },
  // Molán, del Molino de los Trozos: armadura color pan con una muela partida en cuatro.
  molan: {
    rows: guardianRows(['.eee.', 'e.e.e', 'eeeee', 'e.e.e', '.eee.']),
    palette: { ...GUARDIAN, o: '#fbf3dc', s: '#e0a878', b: '#c98436', e: '#fbf3dc' },
  },
  // La Romana, del Castillo del Mercado: armadura morada de comerciante con una balanza dorada.
  romana: {
    rows: guardianRows(['..e..', 'eeeee', 'e...e', 'e...e', '..e..']),
    palette: { ...GUARDIAN, o: '#e0b84a', s: '#c68a5a', b: '#7a4fa3', e: '#ffd84d' },
  },
  // Prisma, del Castillo de los Espejos: caballero de cristal azul claro con un triángulo brillante.
  prisma: {
    rows: guardianRows(['..e..', '.e.e.', '.e.e.', 'e...e', 'eeeee']),
    palette: { ...GUARDIAN, o: '#daf4ff', s: '#e8c6a0', b: '#53a8e4', e: '#ffffff' },
  },
  // Moda, del Observatorio de las Nubes: armadura lavanda con un gráfico de barras dorado (la más alta, la que más se lleva).
  moda: {
    rows: guardianRows(['....e', '..e.e', '..e.e', 'e.e.e', 'eeeee']),
    palette: { ...GUARDIAN, o: '#d8c8f6', s: '#e8b48c', b: '#7462b4', e: '#ffe470' },
  },
  // Trufa: un bicho de hocico rosa que se come las zarzas.
  trufa: {
    rows: [
      BLANK,
      BLANK,
      BLANK,
      '....kk....kk....',
      '...kbbk..kbbk...',
      '...kbbbkkbbbk...',
      '..kbbbbbbbbbbk..',
      '..kbwbbbbbbbbk..',
      '.kbbkbbbbbbkbbk.',
      '.kbbbbppppbbbbk.',
      '.kbbbpkppkpbbdk.',
      '.kbbbbppppbbddk.',
      '..kbbbbbbbbddk..',
      '..kbdkkkkkkddk..',
      '..kkk......kkk..',
      BLANK,
    ],
    palette: { k: K, b: '#a8763f', w: '#d9a86c', d: '#6e4527', p: '#f4a6b8' },
  },
  // Nora (Aventura): pelo oscuro y capa morada con un broche dorado.
  nora: {
    rows: [
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khhhhhhhhk...',
      '...khhssssshk...',
      '...khsksskshk...',
      '...khsssssshk...',
      '...khhsppshhk...',
      '..kvvvvyyvvvvk..',
      '.kvvvvvyyvvvvvk.',
      '.kvwvvvvvvvvvdk.',
      '.kvvsvvvvvvsvdk.',
      '.kvvvvvvvvvvddk.',
      '..kvvvvvvvvvdk..',
      '..kvvvvvvvvddk..',
      '...kkdk..kdkk...',
      '....kk....kk....',
    ],
    palette: { k: K, h: '#3b2a2a', s: '#c68a5a', p: '#d9707a', v: '#7a4fa3', w: '#a57fd0', d: '#5b3a7a', y: '#ffd84d' },
  },
  // Un Tachón: una goma de borrar enfadada con su banda azul.
  tachon: {
    rows: [
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      '.....kkkkkk.....',
      '....kpwppppk....',
      '...kpkppppkpk...',
      '...kppkppkppk...',
      '...kggggggggk...',
      '...kggggggggk...',
      '...kppppppppk...',
      '...kpppppppdk...',
      '....kkkkkkkk....',
      BLANK,
    ],
    palette: { k: K, p: '#f4a6b8', w: '#ffe2ee', g: '#4a7bd6', d: '#c4517e' },
  },
  // El Capitán Tachón: más grande, con banda roja y sombrero con un cero dorado.
  'capitan-tachon': {
    rows: [
      BLANK,
      '....kkkkkkkk....',
      '...knnnnnnnnk...',
      '..knnnnyynnnnk..',
      '..knnnynnynnnk..',
      '.knnnnnyynnnnnk.',
      '.kkkkkkkkkkkkkk.',
      '...kpwppppppk...',
      '...kpkppppkpk...',
      '...kppkppkppk...',
      '...kppppppppk...',
      '...krrrrrrrrk...',
      '...krrrrrrrrk...',
      '...kppppppppk...',
      '...kpppppppdk...',
      '....kkkkkkkk....',
    ],
    palette: { k: K, n: '#2b2440', y: '#ffd84d', p: '#f4a6b8', w: '#ffe2ee', r: '#c8452f', d: '#c4517e' },
  },
  // Quien guarda una llave de rescate: un bichito azul con la llave clavada en la cabeza.
  'key-creature': {
    rows: [
      '......kkkk......',
      '.....kyyyyk.....',
      '.....kykkyk.....',
      '.....kyyyyk.....',
      '......kyyk......',
      '....kkkyykkk....',
      '...klwlyylllk...',
      '..kllllllllllk..',
      '..kllkllllkllk..',
      '..kllllkkllllk..',
      '..klllllllllbk..',
      '..kllllllllbbk..',
      '...kllllllbbk...',
      '....kkkkkkkk....',
      BLANK,
      BLANK,
    ],
    palette: { k: K, y: '#ffd84d', l: '#9fd8f7', w: '#ffffff', b: '#53a8e4' },
  },
  // El cuadro que pone acertijos (llave de cuadro).
  painting: {
    rows: [
      BLANK,
      '.kkkkkkkkkkkkkk.',
      '.kyyyyyyyyyyyok.',
      '.kykkkkkkkkkkok.',
      '.kykbbbbbbbbkok.',
      '.kykbbbssbbbkok.',
      '.kykbbssssbbkok.',
      '.kykbbsksksbkok.',
      '.kykbbssssbbkok.',
      '.kykbbbssbbbkok.',
      '.kykbmmmmmmbkok.',
      '.kykmmmmmmmmkok.',
      '.kykkkkkkkkkkok.',
      '.kyoooooooooook.',
      '.kkkkkkkkkkkkkk.',
      BLANK,
    ],
    palette: { k: K, y: '#ffd84d', o: '#c99b20', b: '#4f6fa8', s: '#f2c79b', m: '#8a4f8a' },
  },
  // El libro abierto de la sala de los problemas.
  book: {
    rows: [
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      '.kkkk......kkkk.',
      'kwwwwkk..kkwwwwk',
      'kwllllwkkwllllwk',
      'kwwwwwwkkwwwwwwk',
      'kwllllwkkwllllwk',
      'kwwwwwwkkwwwwwwk',
      'kwlllwwkkwlllwwk',
      'kwwwwwwkkwwwwwwk',
      'kbbbbbbkkbbbbbbk',
      '.kkkkkkkkkkkkkk.',
      BLANK,
      BLANK,
    ],
    palette: { k: K, w: '#fff8e8', l: '#9aa3a8', b: '#c8452f' },
  },
  // La puerta que habla (llave de elegir): madera con ojos y boca.
  'talking-door': {
    rows: [
      '....kkkkkkkk....',
      '...kobbbbbbbk...',
      '..kobbbbbbbbbk..',
      '..kobbbbbbbbdk..',
      '..kobkkbbkkbdk..',
      '..kobkwbbkwbdk..',
      '..kobbbbbbbbdk..',
      '..kobbbbbbbydk..',
      '..kobbkkkkbbdk..',
      '..kobbkrrkbbdk..',
      '..kobbbkkbbbdk..',
      '..kobbbbbbbbdk..',
      '..kodddddddddk..',
      '..kobbbbbbbbdk..',
      '..kobbbbbbbbdk..',
      '.kkkkkkkkkkkkkk.',
    ],
    palette: { k: K, o: '#c99a64', b: '#9a6a3c', d: '#6e4527', w: '#ffffff', y: '#ffd84d', r: '#d9707a' },
  },
  // La muralla de zarzas de Pradera Uno: una casilla entera de pinchos y moras.
  brambles: {
    rows: [
      '..kkk..kkkk..kk.',
      '.kGGgk.kGGgk.kGk',
      'kGGggkkGGgggkkGk',
      'kGgrgggGgggrggk.',
      'kggggkggggggkggk',
      '.kgGGggrggGGgggk',
      'kGGggggggGggggrk',
      'kGgggrgdggggdggk',
      'kgggdggggrgggdgk',
      'kgrggggGGggdgggk',
      'kggGGgdgggggggrk',
      'kgGggggggrgdgggk',
      'kdgggrggdgggggdk',
      'kddgggdddgggdddk',
      'kddddddddddddddk',
      'kkkkkkkkkkkkkkkk',
    ],
    palette: { k: K, G: '#6fae4f', g: '#3f7a3a', d: '#2a5530', r: '#c8452f' },
  },
  // Una zarza pequeña de un secreto de Trufa, y el hoyo que queda al comérsela.
  'bush-small': {
    rows: [
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      '.....kkkkk......',
      '...kkGGGggkk....',
      '..kGGgggrgggk...',
      '..kGgrgggggdk...',
      '.kGggggggrgddk..',
      '.kggdggggggddk..',
      '.kgggrgggdddk...',
      '..kddddddddk....',
      '...kkkkkkkk.....',
      BLANK,
    ],
    palette: { k: K, G: '#6fae4f', g: '#3f7a3a', d: '#2a5530', r: '#c8452f' },
  },
  'bush-done': {
    rows: withFlag([
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      '....kkkkkk......',
      '...ktttttttk....',
      '....kkkkkkk.....',
      BLANK,
    ]),
    palette: { k: K, t: '#a87d45', ...FLAG },
  },
  // Bloques de piedra amontonados (secreto de los bloques) y lo que queda al quitarlos.
  blocks: {
    rows: [
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      '....kkkkkkkk....',
      '....kwwmmmmk....',
      '....kwmmmmdk....',
      '....kmmmmmdk....',
      '....kmmmmddk....',
      'kkkkkkkkkkkkkkkk',
      'kwwmmmdkkwwmmmdk',
      'kwmmmmdkkwmmmmdk',
      'kmmmmmdkkmmmmmdk',
      'kmmmmddkkmmmmddk',
      'kmmmdddkkmmmdddk',
      'kkkkkkkkkkkkkkkk',
    ],
    palette: { k: K, w: '#e1e4e8', m: '#b2b8c0', d: '#848c96' },
  },
  'blocks-done': {
    rows: withFlag([
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      BLANK,
      '..kk......kk....',
      '.kmmk....kmdk...',
      '..kk......kk....',
      BLANK,
    ]),
    palette: { k: K, m: '#b2b8c0', d: '#848c96', ...FLAG },
  },
  // Un poste al borde de un barranco (secreto de la cuerda): sin cuerda y con la cuerda atada.
  'rope-post': {
    rows: [
      BLANK,
      BLANK,
      '......kkkk......',
      '.....kobbdk.....',
      '.....kobbdk.....',
      '.....kkkkkk.....',
      '.....kobbdk.....',
      '.....kobbdk.....',
      '.....kobbdk.....',
      '.....kobbdk.....',
      '.....kobbdk.....',
      '..kkkkobbdkkkk..',
      '.kmmmkobbdkmmdk.',
      'kmmmmmkkkkmmmmdk',
      'kmmmmmmmmmmmmddk',
      'kkkkkkkkkkkkkkkk',
    ],
    palette: { k: K, o: '#c99a64', b: '#9a6a3c', d: '#6e4527', m: '#9aa3a8' },
  },
  'rope-done': {
    rows: withFlag(
      overlay(
        [
          BLANK,
          BLANK,
          '......kkkk......',
          '.....kobbdk.....',
          '.....kobbdk.....',
          '.....kkkkkk.....',
          '.....kobbdk.....',
          '.....kobbdk.....',
          '.....kobbdk.....',
          '.....kobbdk.....',
          '.....kobbdk.....',
          '..kkkkobbdkkkk..',
          '.kmmmkobbdkmmdk.',
          'kmmmmmkkkkmmmmdk',
          'kmmmmmmmmmmmmddk',
          'kkkkkkkkkkkkkkkk',
        ],
        ['krrrrrrk', 'krrrrrrk', '......r.', '......r.', '......r.', '......r.', '......r.', '......r.'],
        4,
        6,
      ),
    ),
    palette: { k: K, o: '#c99a64', b: '#9a6a3c', d: '#6e4527', m: '#9aa3a8', r: '#e4c98a', ...FLAG },
  },
};
