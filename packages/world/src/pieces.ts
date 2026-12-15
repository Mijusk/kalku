import type { PieceSpec, TileKind } from './types.js';

/**
 * Leyenda de las piezas: una letra por tipo de casilla.
 *
 * | Letra | Casilla      |
 * | ----- | ------------ |
 * | `.`   | hierba       |
 * | `"`   | hierba alta  |
 * | `*`   | flores       |
 * | `T`   | árbol        |
 * | `O`   | roca grande (no se pisa) |
 * | `A`   | agua         |
 * | `#`   | camino       |
 * | `C`   | casa         |
 * | `S`   | tienda       |
 * | `J`   | jefe         |
 * | `G`   | puerta (cerrada, no se pisa hasta abrirla) |
 * | `K`   | cofre        |
 * | `M`   | gran hito o fachada de castillo: no se pisa |
 * | `R`   | entrada de una sala o de un castillo (se pisa como el camino) |
 */
export const PIECE_LEGEND: Readonly<Record<string, TileKind>> = {
  '.': 'grass',
  '"': 'tallGrass',
  '*': 'flowers',
  T: 'tree',
  O: 'rock',
  A: 'water',
  '#': 'path',
  C: 'house',
  S: 'shop',
  J: 'boss',
  G: 'gate',
  K: 'chest',
  // Entrada de una sala de una idea o de un castillo: se pisa como el camino y se apunta en `PlacedPiece.door`.
  R: 'path',
  M: 'landmark',
};

/** Casillas por las que se puede andar (un switch y no un Set: se llama muchísimas veces al generar el mapa). */
export function isWalkable(kind: TileKind | undefined): boolean {
  switch (kind) {
    case 'grass':
    case 'tallGrass':
    case 'flowers':
    case 'path':
    case 'boss':
    case 'chest':
    case 'stairs':
    case 'ford':
      return true;
    default:
      return false;
  }
}

/** Tamaño de una pieza: ancho = largo de las filas, alto = número de filas. */
export function pieceSize(piece: PieceSpec): { width: number; height: number } {
  return { width: piece.rows[0]?.length ?? 0, height: piece.rows.length };
}

/**
 * Convierte una pieza de texto en casillas, por filas. Comprueba que todas
 * las filas miden lo mismo, que todas las letras están en la leyenda y que
 * el enlace está en el borde y se puede pisar.
 */
export function parsePiece(piece: PieceSpec): TileKind[][] {
  const { width, height } = pieceSize(piece);
  if (width === 0 || height === 0) throw new RangeError(`La pieza ${piece.id} está vacía`);

  const grid = piece.rows.map((row, y) => {
    if (row.length !== width) {
      throw new RangeError(`La fila ${y} de la pieza ${piece.id} mide ${row.length} y debería medir ${width}`);
    }
    return Array.from(row, (char, x) => {
      const kind = PIECE_LEGEND[char];
      if (kind === undefined) throw new RangeError(`Letra desconocida «${char}» en la pieza ${piece.id} (${x}, ${y})`);
      return kind;
    });
  });

  const { x, y } = piece.link;
  const onBorder = x === 0 || y === 0 || x === width - 1 || y === height - 1;
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height || !onBorder) {
    throw new RangeError(`El enlace de la pieza ${piece.id} tiene que estar en su borde`);
  }
  if (!isWalkable(grid[y]?.[x])) throw new RangeError(`El enlace de la pieza ${piece.id} no se puede pisar`);

  return grid;
}

/**
 * Pueblo de Pradera Uno (PROVISIONAL): tres casas y la tienda alrededor de
 * una plaza. El camino entra por abajo.
 */
export const PUEBLO_PRADERA: PieceSpec = {
  id: 'pueblo-pradera',
  rows: [
    '*.........*',
    '.CCC...SSS.',
    '.CCC...SSS.',
    '...#####...',
    '.CCC.#.CCC.',
    '.CCC.#.CCC.',
    '*....#....*',
  ],
  link: { x: 5, y: 6 },
};

/**
 * Arena del jefe de Pradera Uno (PROVISIONAL): un claro rodeado de árboles
 * con el jefe en el centro. El camino entra por la izquierda.
 */
export const ARENA_PRADERA: PieceSpec = {
  id: 'arena-pradera',
  rows: [
    'TTTTTTTT',
    'TT....TT',
    'T......T',
    '###.J..T',
    'T......T',
    'TT....TT',
    'TTTTTTTT',
  ],
  link: { x: 0, y: 3 },
};

/**
 * Zona cerrada (PROVISIONAL): un claro con hierba alta y un cofre, rodeado
 * de árboles, con una puerta (`G`) abajo. El camino llega al enlace, justo
 * delante de la puerta. La cueva de Pradera Uno y las zonas del Bosque usan
 * esta forma con su id.
 */
function zonePiece(id: string): PieceSpec {
  return {
    id,
    rows: [
      'TTTTTTT',
      'T"""""T',
      'T".K."T',
      'TTTGTTT',
      '...#...',
    ],
    link: { x: 3, y: 4 },
  };
}

/**
 * Sala de una idea (#118): un santuario pequeño entre árboles. La entrada
 * (`R`) mira hacia abajo y el camino llega justo delante; el portal de piedra
 * se dibuja encima (sobre la entrada y el árbol de detrás). Cada sala usa
 * esta forma con su id.
 */
export function roomPiece(id: string): PieceSpec {
  return {
    id,
    rows: [
      'TTTTT',
      'TTRTT',
      '..#..',
    ],
    link: { x: 2, y: 2 },
  };
}

/**
 * Zona del puente: una isla en el río con el Castillo de las Sumas (hito 11).
 * La puerta es el puente roto, que se arregla hueco a hueco en el capítulo 2
 * (docs/HISTORIA.md). La fachada del castillo tapa las casillas `M` y su
 * puerta es la `R`; Pedrolo espera al lado.
 */
export const ZONA_PUENTE: PieceSpec = {
  id: 'zona-puente',
  rows: [
    'AAAAAAAAAAA',
    'AA.......AA',
    'A..MMMMM..A',
    'A..MMMMM..A',
    'A..MMMMM..A',
    'A..MMRMM.KA',
    'A....#....A',
    'AAAAAGAAAAA',
    '.....#.....',
  ],
  link: { x: 5, y: 8 },
};

/**
 * La muralla de zarzas y la Torre de las Restas (hito 11): la puerta (`G`)
 * es la muralla, que Trufa se come capa a capa. Detrás, la torre: fachada en
 * las casillas `M` y puerta en la `R`.
 */
export const ZONA_ZARZAS: PieceSpec = {
  id: 'zona-zarzas',
  rows: [
    'TTTTTTTTT',
    'TT.MMM.TT',
    'T..MMM..T',
    'T..MMM..T',
    'T..MMM..T',
    'T..MRM.KT',
    'T...#...T',
    'TTTTGTTTT',
    '....#....',
  ],
  link: { x: 4, y: 8 },
};

/**
 * Castillo suelto en el mapa (hito 11): fachada en las casillas `M`, puerta
 * en la `R` y el camino que llega por abajo. `around` es lo que lo rodea:
 * hierba en el Bosque, rocas en la fortaleza de los Montes y agua en el
 * palacio del Lago.
 */
export function castlePiece(id: string, around: '.' | 'O' | 'A'): PieceSpec {
  const a = around;
  return {
    id,
    rows: [
      `${a}${a}.....${a}${a}`,
      `${a}.MMMMM.${a}`,
      `${a}.MMMMM.${a}`,
      `${a}.MMMMM.${a}`,
      `${a}.MMRMM.${a}`,
      `${a}...#...${a}`,
      `${a}${a}..#..${a}${a}`,
    ],
    link: { x: 4, y: 6 },
  };
}

export const ZONA_CUEVA: PieceSpec = zonePiece('zona-cueva');

/**
 * Grandes hitos (#120): uno por región, para orientarse de un vistazo. El
 * dibujo (de `@kalku/art`) tapa justo las casillas `M`; el camino llega por abajo.
 */
export const TORRE_RELOJ: PieceSpec = {
  id: 'torre-reloj',
  rows: ['*.....*', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '.*MMM*.', '...#...'],
  link: { x: 3, y: 6 },
};
export const ARBOL_GIGANTE: PieceSpec = {
  id: 'arbol-gigante',
  rows: ['.......', '.MMMMM.', '.MMMMM.', '.MMMMM.', '.MMMMM.', '.MMMMM.', '*..#..*'],
  link: { x: 3, y: 6 },
};

/** Campamento de Olma en el Bosque de las Decenas: una cabaña, una tienda pequeña y un claro. El camino entra por abajo. */
export const CAMPAMENTO_BOSQUE: PieceSpec = {
  id: 'campamento-bosque',
  rows: [
    '*.......*',
    '.CCC..SS.',
    '.CCC..SS.',
    '....#....',
    '*...#...*',
  ],
  link: { x: 4, y: 4 },
};

/** El corazón del bosque, donde espera el Gran Enredo. El camino entra por la izquierda. */
export const ARENA_BOSQUE: PieceSpec = {
  id: 'arena-bosque',
  rows: [
    'TTTTTTTTT',
    'TTT...TTT',
    'T.......T',
    '###..J..T',
    'T.......T',
    'TTT...TTT',
    'TTTTTTTTT',
  ],
  link: { x: 0, y: 3 },
};

export const ZONA_CLARO: PieceSpec = zonePiece('zona-claro');
export const ZONA_ARBOL: PieceSpec = zonePiece('zona-arbol');

/** Refugio de Cima en los Montes de las Tablas: cabaña y tienda entre rocas. El camino entra por abajo. */
export const REFUGIO_MONTES: PieceSpec = {
  id: 'refugio-montes',
  rows: [
    'O.......O',
    '.CCC..SS.',
    '.CCC..SS.',
    '....#....',
    'O...#...O',
  ],
  link: { x: 4, y: 4 },
};

/** La cima, donde espera el Gran Alud: un rellano entre rocas. El camino sube por abajo. */
export const ARENA_MONTES: PieceSpec = {
  id: 'arena-montes',
  rows: [
    'OOOOOOOOO',
    'OOO...OOO',
    'O.......O',
    'O...J...O',
    'O.......O',
    'OOO...OOO',
    'OOOO#OOOO',
  ],
  link: { x: 4, y: 6 },
};

/** Zona cerrada de los Montes: como las otras, pero rodeada de rocas. */
function rockZonePiece(id: string): PieceSpec {
  return {
    id,
    rows: [
      'OOOOOOO',
      'O"""""O',
      'O".K."O',
      'OOOGOOO',
      '...#...',
    ],
    link: { x: 3, y: 4 },
  };
}
export const ZONA_PASO: PieceSpec = rockZonePiece('zona-paso');
export const ZONA_ECO: PieceSpec = rockZonePiece('zona-eco');

/** Gran hito de los Montes: la Piedra de las Tablas, una losa con la tabla de multiplicar grabada. */
export const PIEDRA_TABLAS: PieceSpec = {
  id: 'piedra-tablas',
  rows: ['*.....*', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '...#...'],
  link: { x: 3, y: 6 },
};

/**
 * Muelle de Remo en el Lago del Reparto: cabaña y tienda en la orilla, con
 * un embarcadero que entra en el agua. El camino llega por arriba.
 */
export const MUELLE_LAGO: PieceSpec = {
  id: 'muelle-lago',
  rows: [
    '*...#...*',
    '.CCC#.SS.',
    '.CCC#.SS.',
    '....#....',
    'AA..#..AA',
    'AAA.#.AAA',
    'AAAA#AAAA',
    'AAAAAAAAA',
  ],
  link: { x: 4, y: 0 },
};

/**
 * El remolino, donde espera el Gran Remolino: una plataforma de madera en
 * mitad del agua. El camino llega por arriba, por una pasarela.
 */
export const ARENA_LAGO: PieceSpec = {
  id: 'arena-lago',
  rows: [
    'AAAA#AAAA',
    'AAA...AAA',
    'AA.....AA',
    'A...J...A',
    'AA.....AA',
    'AAA...AAA',
    'AAAAAAAAA',
  ],
  link: { x: 4, y: 0 },
};

/** Zona cerrada del lago: una cala con arena (hierba) y un cofre, cerrada por una compuerta (`G`) abajo. */
function waterZonePiece(id: string): PieceSpec {
  return {
    id,
    rows: [
      'AAAAAAA',
      'A"""""A',
      'A".K."A',
      'AAAGAAA',
      '...#...',
    ],
    link: { x: 3, y: 4 },
  };
}
export const ZONA_CALA: PieceSpec = waterZonePiece('zona-cala');
export const ZONA_GRUTA: PieceSpec = waterZonePiece('zona-gruta');

/** Gran hito del Lago: el faro, en una punta de tierra; se ve desde todo el lago. */
export const FARO_LAGO: PieceSpec = {
  id: 'faro-lago',
  rows: ['*.....*', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '...#...'],
  link: { x: 3, y: 6 },
};

/**
 * Plaza de los Toldos en el Valle del Mercado (15 dic): la casa de Mercè, la
 * tienda y los puestos alrededor. El camino entra por abajo.
 */
export const PLAZA_MERCADO: PieceSpec = {
  id: 'plaza-mercado',
  rows: [
    '*.......*',
    '.CCC..SS.',
    '.CCC..SS.',
    '....#....',
    '*...#...*',
  ],
  link: { x: 4, y: 4 },
};

/** El patio de la Tortuga Báscula: un claro entre árboles con el plato en medio. El camino sube por abajo. */
export const ARENA_MERCADO: PieceSpec = {
  id: 'arena-mercado',
  rows: [
    'TTTTTTTTT',
    'TTT...TTT',
    'T.......T',
    'T...J...T',
    'T.......T',
    'TTT...TTT',
    'TTTT#TTTT',
  ],
  link: { x: 4, y: 6 },
};

/** Zona cerrada del Valle: la Fuente de los Cántaros, detrás de las cajas de tela. */
export const ZONA_FUENTE: PieceSpec = zonePiece('zona-fuente');

/** Gran hito del Valle: la balanza grande de la plaza, con sus dos platos. */
export const BALANZA_MERCADO: PieceSpec = {
  id: 'balanza-mercado',
  rows: ['*.....*', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '.*MMM*.', '...#...'],
  link: { x: 3, y: 6 },
};

/**
 * Puerto del Faro en la Costa de los Espejos (15 dic): la casa del farero Albert y
 * el puesto de la pescadora Nerea, con el embarcadero abajo. El camino llega por arriba.
 */
export const PUERTO_FARO: PieceSpec = {
  id: 'puerto-faro',
  rows: [
    '*...#...*',
    '.CCC#.SS.',
    '.CCC#.SS.',
    '....#....',
    'AA..#..AA',
    'AAA...AAA',
  ],
  link: { x: 4, y: 0 },
};

/** La poza del Cangrejo Ermitaño: una plataforma de roca entre charcas. El camino llega por arriba. */
export const ARENA_COSTA: PieceSpec = {
  id: 'arena-costa',
  rows: [
    'AAAA#AAAA',
    'AA.....AA',
    'A.......A',
    'A...J...A',
    'A.......A',
    'AA.....AA',
    'AAAAAAAAA',
  ],
  link: { x: 4, y: 0 },
};

/** Zona cerrada de la costa: Las Charcas, detrás de las rocas que se apartan con el Sello de las Formas. */
export const ZONA_CHARCAS: PieceSpec = zonePiece('zona-charcas');

/** Gran hito de la costa: el faro del farero Albert, en una punta de tierra junto al mar. */
export const FARO_COSTA: PieceSpec = {
  id: 'faro-costa',
  rows: ['*.....*', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '...#...'],
  link: { x: 3, y: 6 },
};

/**
 * Refugio de Bolita en las Cumbres del Viento (Observatorio de las Nubes, 15 dic): la cabaña
 * de Bolita y el corral del pastor Bernat, con el prado abajo. El camino llega por arriba.
 */
export const REFUGIO_CUMBRES: PieceSpec = {
  id: 'refugio-cumbres',
  rows: [
    '*...#...*',
    '.CCC#.SS.',
    '.CCC#.SS.',
    '....#....',
    'TT..#..TT',
    'TTT...TTT',
  ],
  link: { x: 4, y: 0 },
};

/** La cima del Nubarrón: una plataforma de roca entre nubes. El camino llega por arriba. */
export const ARENA_CUMBRES: PieceSpec = {
  id: 'arena-cumbres',
  rows: [
    'OOOO#OOOO',
    'OO.....OO',
    'O.......O',
    'O...J...O',
    'O.......O',
    'OO.....OO',
    'OOOOOOOOO',
  ],
  link: { x: 4, y: 0 },
};

/** Zona cerrada de las cumbres: el Collado de las Cometas, detrás de las rocas que aparta el viento. */
export const ZONA_COLLADO: PieceSpec = zonePiece('zona-collado');

/** Gran hito de las cumbres: la veleta de Estela, en lo alto de un mástil, junto al camino. */
export const VELETA_CUMBRES: PieceSpec = {
  id: 'veleta-cumbres',
  rows: ['*.....*', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '..MMM..', '...#...'],
  link: { x: 3, y: 6 },
};
