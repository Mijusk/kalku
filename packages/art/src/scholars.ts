import { EMPTY, getPx, hex, newGrid, setPx, type Grid } from './grid.js';

/**
 * Sabias y sabios de los castillos (docs/SABIOS.md): personas reales de la
 * historia de las matemáticas. Cada una tiene un retrato de 16×16, con la
 * misma cara que el resto de personajes de Kalku (dos puntitos de ojos y una
 * boca), y un objeto suyo de verdad, también de 16×16. Se reconocen por el
 * pelo, la ropa de su época, el tono de piel y el objeto, nunca por rasgos
 * exagerados. No se copia ningún cuadro: de casi ninguna se sabe la cara.
 *
 * El cromo del álbum junta los dos con un marco dorado (`drawScholarCard`).
 */
export type ScholarId =
  | 'casamayor'
  | 'al-juarismi'
  | 'gerberto'
  | 'wang-zhenyi'
  | 'agnesi'
  | 'ahmes'
  | 'hipatia'
  | 'germain'
  | 'nightingale'
  | 'lovelace'
  | 'huygens';

export const SCHOLAR_IDS: readonly ScholarId[] = ['casamayor', 'al-juarismi', 'gerberto', 'wang-zhenyi', 'agnesi', 'ahmes', 'hipatia', 'germain', 'nightingale', 'lovelace', 'huygens'];

export const SCHOLAR_PX = 16;

interface ArtSpec {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

export interface ScholarArt {
  portrait: ArtSpec;
  object: ArtSpec;
  /** Color del fondo del cromo (el suyo, para reconocerlo de lejos). */
  card: string;
}

const K = '#1b2a1f';

/** Una fila de 16 centrada: contorno, `inner` y contorno; lo demás, transparente. */
function c(inner: string): string {
  const pad = Math.floor((SCHOLAR_PX - 2 - inner.length) / 2);
  const row = `${'.'.repeat(pad)}k${inner}k`;
  return row + '.'.repeat(Math.max(0, SCHOLAR_PX - row.length));
}

const EMPTY_ROW = '.'.repeat(SCHOLAR_PX);
const SHOULDERS = '.kkkkkkkkkkkkkk.';

/** La cara de todos: ojos con brillo, mejillas y boca (filas 6 a 10). `side` es lo que hay a los lados (pelo o piel). */
function face(): string[] {
  return [c('skksskks'), c('skwsskws'), c('pssssssp'), c('sssrrsss'), c('ssssss')];
}

/**
 * Dibuja `rows` a partir de una función por píxel y le pone contorno oscuro
 * alrededor de lo pintado (para objetos redondos, donde el texto a mano se
 * tuerce).
 */
function fromFn(fn: (x: number, y: number) => string): string[] {
  const cells = Array.from({ length: SCHOLAR_PX }, (_, y) => Array.from({ length: SCHOLAR_PX }, (_, x) => fn(x, y)));
  const painted = (x: number, y: number): boolean => (cells[y]?.[x] ?? '.') !== '.';
  return cells.map((row, y) =>
    row
      .map((ch, x) => {
        if (ch !== '.') return ch;
        const near = painted(x - 1, y) || painted(x + 1, y) || painted(x, y - 1) || painted(x, y + 1);
        return near ? 'k' : '.';
      })
      .join(''),
  );
}

export const SCHOLAR_ART: Readonly<Record<ScholarId, ScholarArt>> = {
  // María Andresa Casamayor: maestra de Zaragoza, cofia blanca y vestido azul con pañoleta. Su libro de cuentas, abierto.
  casamayor: {
    portrait: {
      rows: [EMPTY_ROW, c('kkkk'), c('wwwwwW'), c('wwwwwwwW'), c('hHhhhhhh'), c('hssssssh'), ...face(), '....kkwwwwkk....', c('cccwwwwccc'), c('ccccwwwwcccc'), c('cccccccccccC'), SHOULDERS],
      palette: { k: K, s: '#f2c79b', p: '#e39a7f', r: '#b8432f', h: '#4a2e1f', H: '#6e4a33', w: '#ffffff', W: '#d9d6e6', c: '#2f5aa8', C: '#22407a' },
    },
    object: {
      rows: [
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
        '..kkkkk..kkkkk..',
        '.kwwwwwkkwwwwwk.',
        '.kwwiwwkkwwwwwk.',
        '.kwiiiwkkwiiiwk.',
        '.kwwiwwkkwwwwwk.',
        '.kwwwwwkkwiiiwk.',
        '.kwrwrwkkwwwwwk.',
        '.kwwwwwkkwrwrwk.',
        '.kWWWWWkkWWWWWk.',
        '.kbbbbbkkbbbbbk.',
        '..kkkkkkkkkkkk..',
        EMPTY_ROW,
        EMPTY_ROW,
      ],
      palette: { k: K, w: '#fffaf0', W: '#e6dcc4', i: '#2f5aa8', r: '#9a8a6a', b: '#8a2e22' },
    },
    card: '#cfe0f7',
  },
  // al-Juarismi: turbante blanco, barba y túnica verde azulado con ribete dorado. Su libro de «completar y equilibrar», con un «=».
  'al-juarismi': {
    portrait: {
      rows: [
        EMPTY_ROW,
        c('kkkk'),
        c('tttttT'),
        c('tTttTttT'),
        c('ttTttTtt'),
        c('hssssssh'),
        c('skksskks'),
        c('skwsskws'),
        c('ssssssss'),
        c('bssrrssb'),
        c('bbbbbb'),
        c('bbbb'),
        c('ggggbbgggg'),
        c('gggggyyggggG'),
        c('ggggggyggggG'),
        SHOULDERS,
      ],
      palette: { k: K, s: '#c68a5a', r: '#7a3b2b', h: '#1f1a17', b: '#2a211c', w: '#ffffff', t: '#f4efe2', T: '#c9c2b0', g: '#2f8f86', G: '#1f6660', y: '#e0b84a' },
    },
    object: {
      rows: [
        EMPTY_ROW,
        EMPTY_ROW,
        '...kkkkkkkkkk...',
        '...kHgggggggk...',
        '...kgyyyyyygk...',
        '...kgyggggygk...',
        '...kgywwwwygk...',
        '...kgyggggygk...',
        '...kgywwwwygk...',
        '...kgyggggygk...',
        '...kgyyyyyygk...',
        '...kggggggggk...',
        '...kwwwwwwwwk...',
        '...kkkkkkkkkk...',
        EMPTY_ROW,
        EMPTY_ROW,
      ],
      palette: { k: K, g: '#2f8f86', H: '#5fc0b4', y: '#e0b84a', w: '#fffaf0' },
    },
    card: '#cdeee9',
  },
  // Gerberto: monje profesor (corona rapada y hábito con capucha), como cuando estudiaba en Vic. Su ábaco de columnas con fichas.
  gerberto: {
    portrait: {
      rows: [EMPTY_ROW, c('kkkk'), c('sWssss'), c('hssssssh'), c('hhhhhhhh'), c('hssssssh'), ...face(), c('OooooooO'), c('ooOooooOoo'), c('oooooooooooo'), c('oooooooooooO'), SHOULDERS],
      palette: { k: K, s: '#f2c79b', W: '#fbe3c4', p: '#e39a7f', r: '#b8432f', h: '#6b4a2e', w: '#ffffff', o: '#7a5233', O: '#5b3a22' },
    },
    object: {
      rows: [
        EMPTY_ROW,
        EMPTY_ROW,
        '.kkkkkkkkkkkkkk.',
        '.kooooooooooook.',
        '.kowwwlwwlwwwok.',
        '.kowcclcclwccok.',
        '.kowCClCClwCCok.',
        '.kowwwlwwlwwwok.',
        '.kowwwlcclwwwok.',
        '.kowwwlCClwwwok.',
        '.kowcclwwlwccok.',
        '.kowCClwwlwCCok.',
        '.kowwwlwwlwwwok.',
        '.kooooooooooook.',
        '.kkkkkkkkkkkkkk.',
        EMPTY_ROW,
      ],
      palette: { k: K, o: '#8a5a2b', w: '#2f6b4a', l: '#1f4a33', c: '#f4efe2', C: '#c9c2b0' },
    },
    card: '#e8dcc4',
  },
  // Wang Zhenyi: moño alto con horquilla y chaqueta de cuello alto color jade. Un eclipse de luna: el Sol, la Tierra y la Luna roja en su sombra.
  'wang-zhenyi': {
    portrait: {
      rows: [c('hh'), c('Hhhy'), c('hhhhhh'), c('hHhhhhhh'), c('hhhhhhhh'), c('hssssssh'), ...face(), c('jjjj'), c('jjjjjjyjjj'), c('jjjjjjjyjjjj'), c('jjjjjjjjyjjJ'), SHOULDERS],
      palette: { k: K, s: '#ecc296', p: '#e39a7f', r: '#b8432f', h: '#1f1a17', H: '#3d3530', y: '#e0b84a', w: '#ffffff', j: '#3f9f8f', J: '#2b7466' },
    },
    object: {
      rows: [
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
        '..y.............',
        'y...y...........',
        '.kkk...kkk......',
        'kYyyk.kbgbk..kk.',
        'kyyyk.kggbk.krrk',
        'kyyyk.kbbbk.krRk',
        '.kkk...kkk...kk.',
        'y...y...........',
        '..y.............',
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
      ],
      palette: { k: K, y: '#ffd84d', Y: '#fff3b0', b: '#3b6fb6', g: '#4f9a5c', r: '#c8452f', R: '#8a2e22' },
    },
    card: '#d3efe8',
  },
  // Maria Gaetana Agnesi: pelo recogido con rizos a los lados y vestido granate con encaje. Los dos tomos de su libro.
  agnesi: {
    portrait: {
      rows: [
        EMPTY_ROW,
        c('kkkk'),
        c('hhhhhh'),
        c('hHhhhhhh'),
        c('hhhhhhhh'),
        c('hssssssh'),
        c('hskksskksh'),
        c('hskwsskwsh'),
        c('hpssssssph'),
        c('sssrrsss'),
        c('ssssss'),
        '....kkwwwwkk....',
        c('dddwwwwddd'),
        c('ddddwwwwdddd'),
        c('dddddddddddD'),
        SHOULDERS,
      ],
      palette: { k: K, s: '#f2c79b', p: '#e39a7f', r: '#b8432f', h: '#3b2a1f', H: '#5c4330', w: '#ffffff', d: '#8a2e4a', D: '#651f35' },
    },
    object: {
      rows: [
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
        '..kkkkkkkkkkkk..',
        '..kdddddddddwk..',
        '..kdyyyyydddwk..',
        '..kdddddddddwk..',
        '.kkkkkkkkkkkkk..',
        '.keeeeeeeeeewk..',
        '.keyyyyyeeeewk..',
        '.keeeeeeeeeewk..',
        '.kkkkkkkkkkkkk..',
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
      ],
      palette: { k: K, d: '#8a2e4a', e: '#2f6b4a', y: '#e0b84a', w: '#fffaf0' },
    },
    card: '#f3d3dd',
  },
  // Ahmes: escriba de Egipto, peluca negra lisa y collar ancho azul y dorado. El papiro, con la tinta negra y la roja de los títulos.
  ahmes: {
    portrait: {
      rows: [
        EMPTY_ROW,
        c('kkkk'),
        c('hhhhhh'),
        c('hHhhhhhh'),
        c('hhhhhhhhhh'),
        c('hhsssssshh'),
        c('hskksskksh'),
        c('hskwsskwsh'),
        c('hssssssssh'),
        c('hsssrrsssh'),
        c('hhsssssshh'),
        c('ssss'),
        c('yybbyybbyy'),
        c('sbbyybbyybbs'),
        c('swwwwwwwwwwW'),
        SHOULDERS,
      ],
      palette: { k: K, s: '#a86a42', r: '#5e2a1e', h: '#141414', H: '#3a3a44', w: '#f4efe2', W: '#c9c2b0', b: '#2f6fd0', y: '#e0b84a' },
    },
    object: {
      rows: [
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
        '.kk..........kk.',
        'kRSkkkkkkkkkkRSk',
        'kRSppppppppppRSk',
        'kRSprrrpprrppRSk',
        'kRSppppppppppRSk',
        'kRSpiiipiiippRSk',
        'kRSppppppppppRSk',
        'kRSpiipiiiippRSk',
        'kRSppppppppppRSk',
        'kRSkkkkkkkkkkRSk',
        '.kk..........kk.',
        EMPTY_ROW,
        EMPTY_ROW,
      ],
      palette: { k: K, R: '#d9b97a', S: '#a8824a', p: '#ead7a4', r: '#c8452f', i: '#2a211c' },
    },
    card: '#f1e3bd',
  },
  // Hipatia: pelo oscuro rizado recogido y manto azul sobre túnica clara. El tubo de bronce con rayitas para saber cuánto pesa un líquido, flotando en un vaso de agua.
  hipatia: {
    portrait: {
      rows: [
        EMPTY_ROW,
        c('kkkk'),
        c('hhhhhh'),
        c('hHhhhhhh'),
        c('hhhhhhhhhh'),
        c('hhsssssshh'),
        c('hskksskksh'),
        c('hskwsskwsh'),
        c('hpssssssph'),
        c('hsssrrsssh'),
        '..khksssssskhk..',
        '..khkkwwwwkkhk..',
        c('bbwwwwwwww'),
        c('bbbwwwwwwwwW'),
        c('bbbbwwwwwwwW'),
        SHOULDERS,
      ],
      palette: { k: K, s: '#d9a06e', p: '#c9786a', r: '#8a3b2b', h: '#2a1d17', H: '#4a372c', w: '#f4efe2', W: '#c9c2b0', b: '#3b6fb6' },
    },
    object: {
      rows: [
        '......kkkk......',
        '......kyYk......',
        '......kiyk......',
        '......kyyk......',
        '......kiyk......',
        '......kyyk......',
        '.k....kiyk....k.',
        '.k....kyyk....k.',
        '.kbbbbkiykbbbbk.',
        '.kBBBkyyyykBBBk.',
        '.kBBkyyYyyykBBk.',
        '.kBBkyyyyyykBBk.',
        '.kBBBkyyyykBBBk.',
        '.kBBBBkkkkBBBBk.',
        '.kkkkkkkkkkkkkk.',
        EMPTY_ROW,
      ],
      palette: { k: K, y: '#c98a3a', Y: '#f0c070', i: '#5e3a1e', b: '#9fd8f7', B: '#5fb0e0' },
    },
    card: '#d6e6fb',
  },
  // Sophie Germain: pelo castaño con rizos en la frente y vestido blanco de talle alto con cinta azul. Una placa con la figura simétrica que dibuja la arena al vibrar.
  germain: {
    portrait: {
      rows: [EMPTY_ROW, c('kkkk'), c('hhhhhh'), c('hHhHhhhh'), c('hhhhhhhh'), c('hhsssshh'), ...face(), '....kkwwwwkk....', c('wwwwwwwwwW'), c('aaaaaaaaaaaA'), c('wwwwwwwwwwwW'), SHOULDERS],
      palette: { k: K, s: '#f2c79b', p: '#e39a7f', r: '#b8432f', h: '#7a4a2a', H: '#9c6a44', w: '#ffffff', W: '#d9d6e6', a: '#5fa8e0', A: '#3f7fb8' },
    },
    object: {
      rows: fromFn((x, y) => {
        if (x < 1 || x > 14 || y < 1 || y > 14) return '.';
        const dx = Math.abs(x - 7.5);
        const dy = Math.abs(y - 7.5);
        // Arena donde la placa no se mueve: las diagonales y un rombo, simétrico por los dos lados.
        if (Math.abs(dx - dy) < 0.6 || Math.abs(dx + dy - 5) < 0.6) return 'a';
        return x === 1 || y === 1 ? 'M' : 'm';
      }),
      palette: { k: K, m: '#4a5560', M: '#6b7682', a: '#f0d98a' },
    },
    card: '#e3effa',
  },
  // Florence Nightingale: pelo oscuro con raya al medio, cofia blanca y vestido oscuro con cuello blanco. Su gráfico de colores en forma de rosa.
  nightingale: {
    portrait: {
      rows: [EMPTY_ROW, c('kkkk'), c('wwwwwW'), c('wwwwwwwW'), c('hhhsshhh'), c('hssssssh'), ...face(), '....kkwwwwkk....', c('nnnwwwwnnn'), c('nnnnnwwnnnnn'), c('nnnnnnnnnnnN'), SHOULDERS],
      palette: { k: K, s: '#f4cfa8', p: '#e8a088', r: '#b8432f', h: '#3b2a1f', w: '#ffffff', W: '#d9d6e6', n: '#2b2d42', N: '#1c1d2c' },
    },
    object: {
      rows: fromFn((x, y) => {
        const dx = x - 7.5;
        const dy = y - 7.5;
        const r = Math.hypot(dx, dy);
        // Ocho gajos de tamaños distintos, como su gráfico de la rosa: el tamaño dice cuánto.
        const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
        const wedge = Math.floor(angle / (Math.PI / 4)) % 8;
        const size = [6.5, 4.5, 5.5, 3.5, 6.5, 5, 4, 6][wedge] ?? 4;
        if (r > size) return '.';
        return ['b', 'r', 'b', 'n', 'b', 'r', 'n', 'b'][wedge] ?? 'b';
      }),
      palette: { k: K, b: '#5fa8e0', r: '#e07070', n: '#4a4a5a' },
    },
    card: '#f7d6d2',
  },
  // Ada Lovelace: raya al medio, tirabuzones a los lados y vestido morado. Una tarjeta perforada como las de su máquina de calcular.
  lovelace: {
    portrait: {
      rows: [
        EMPTY_ROW,
        c('kkkk'),
        c('hhhhhh'),
        c('hhhHhhhh'),
        c('hhhsshhh'),
        c('hssssssh'),
        c('hskksskksh'),
        c('hskwsskwsh'),
        c('hpssssssph'),
        c('hsssrrsssh'),
        '..khksssssskhk..',
        c('hssssssh'),
        c('vvssssssvv'),
        c('vvvvvvvvvvvv'),
        c('vvvvvvvvvvvV'),
        SHOULDERS,
      ],
      palette: { k: K, s: '#f4cfa8', p: '#e8a088', r: '#b8432f', h: '#2a1d17', H: '#4a372c', w: '#ffffff', v: '#7a4fa3', V: '#5b3a7a' },
    },
    object: {
      rows: [
        EMPTY_ROW,
        EMPTY_ROW,
        '.kkkkkkkkkkkkk..',
        '.kccccccccccck..',
        '.kckcckcckckck..',
        '.kcccckcccckck..',
        '.kckccccckccck..',
        '.kccckckcccckk..',
        '.kckccccckckck..',
        '.kccccccccccck..',
        '.kCCCCCCCCCCCk..',
        '.kkkkkkkkkkkkk..',
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
        EMPTY_ROW,
      ],
      palette: { k: K, c: '#f0e2b6', C: '#c9b48a' },
    },
    card: '#e4d6f3',
  },
  // Christiaan Huygens: peluca larga y rizada, bigote, cuello blanco y casaca negra. Su reloj de péndulo.
  huygens: {
    portrait: {
      rows: [
        EMPTY_ROW,
        c('kkkk'),
        c('hhhhhh'),
        c('hHhhhhhh'),
        c('hhhhhhhhhh'),
        c('hhsssssshh'),
        c('hskksskksh'),
        c('hskwsskwsh'),
        c('hssssssssh'),
        c('hssmmmmssh'),
        '..khksssssskhk..',
        '..khkwwwwwwkhk..',
        c('hhcwwwwchh'),
        c('hccccwwcccch'),
        c('cccccccccccC'),
        SHOULDERS,
      ],
      palette: { k: K, s: '#f2c79b', h: '#6b4a2e', H: '#8c6a4a', m: '#4a2e1f', w: '#ffffff', c: '#26262e', C: '#16161c' },
    },
    object: {
      rows: [
        '....kkkkkkkk....',
        '...kooooooook...',
        '...kowwwwwwok...',
        '...kowwkwwwok...',
        '...kowwkkkwok...',
        '...kowwwwwwok...',
        '...kooooooook...',
        '...kollllllok...',
        '...kolllyllok...',
        '...kolllyllok...',
        '...kolllyllok...',
        '...kollYYYlok...',
        '...kollYYYlok...',
        '...kollllllok...',
        '...kooooooook...',
        '....kkkkkkkk....',
      ],
      palette: { k: K, o: '#6b3e26', w: '#fffaf0', l: '#2b2440', y: '#e0b84a', Y: '#ffd84d' },
    },
    card: '#efe2bf',
  },
};

function paint(spec: ArtSpec): Grid {
  const g = newGrid(SCHOLAR_PX, SCHOLAR_PX);
  spec.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = spec.palette[ch];
      if (color !== undefined) setPx(g, x, y, hex(color));
    });
  });
  return g;
}

/** El retrato de 16×16 (diálogos, plano del castillo y trono). */
export function drawScholarPortrait(id: ScholarId): Grid {
  return paint(SCHOLAR_ART[id].portrait);
}

/** Su objeto de 16×16. */
export function drawScholarObject(id: ScholarId): Grid {
  return paint(SCHOLAR_ART[id].object);
}

/** Medidas del cromo: marco de 2, margen de 2 y los dos dibujos uno encima del otro. */
export const SCHOLAR_CARD = { width: 24, height: 40 } as const;

const GOLD = hex('#e0b84a');
const GOLD_DARK = hex('#a8822a');
const OUTLINE = hex(K);
const SILHOUETTE = hex('#1b2a1f');
const GREY = hex('#c9c9c9');

/**
 * El cromo del álbum (24×40): marco dorado, el retrato arriba y su objeto
 * abajo, sobre su color. Si aún no la ha conocido (`met` false), el fondo es
 * gris y los dos dibujos salen en silueta, como las criaturas que faltan.
 */
export function drawScholarCard(id: ScholarId, met: boolean): Grid {
  const { width, height } = SCHOLAR_CARD;
  const g = newGrid(width, height);
  const back = met ? hex(SCHOLAR_ART[id].card) : GREY;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const edge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      const frame = x === 1 || y === 1 || x === width - 2 || y === height - 2;
      // Luz desde arriba a la izquierda: el marco brilla arriba y a la izquierda.
      setPx(g, x, y, edge ? OUTLINE : frame ? (x === 1 || y === 1 ? GOLD : GOLD_DARK) : back);
    }
  }
  // Una raya dorada separa el retrato del objeto.
  for (let x = 2; x < width - 2; x++) setPx(g, x, 20, met ? GOLD_DARK : OUTLINE);
  const stamp = (art: Grid, oy: number): void => {
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        const color = getPx(art, x, y);
        if (color !== EMPTY) setPx(g, 4 + x, oy + y, met ? color : SILHOUETTE);
      }
    }
  };
  stamp(drawScholarPortrait(id), 3);
  stamp(drawScholarObject(id), 22);
  return g;
}

/** Errores de los datos: 16 filas de 16, letras con color y contorno oscuro en cada dibujo. */
export function validateScholarArt(): string[] {
  const errors: string[] = [];
  for (const id of SCHOLAR_IDS) {
    const art = SCHOLAR_ART[id];
    for (const [part, spec] of [['retrato', art.portrait], ['objeto', art.object]] as const) {
      if (spec.rows.length !== SCHOLAR_PX) errors.push(`${id} (${part}): tiene ${spec.rows.length} filas`);
      spec.rows.forEach((row, y) => {
        if ([...row].length !== SCHOLAR_PX) errors.push(`${id} (${part}): la fila ${y} mide ${[...row].length}`);
        for (const ch of row) if (ch !== '.' && spec.palette[ch] === undefined) errors.push(`${id} (${part}): letra sin color «${ch}»`);
      });
      if (!spec.rows.some((row) => row.includes('k'))) errors.push(`${id} (${part}): no tiene contorno`);
    }
    if (!/^#[0-9a-f]{6}$/i.test(art.card)) errors.push(`${id}: color del cromo no válido`);
  }
  return errors;
}
