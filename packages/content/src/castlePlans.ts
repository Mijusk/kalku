import type { InsideOpener, MotifKind } from '@kalku/art';
import type { Localized } from '@kalku/exercises';

/**
 * Planos de los castillos por dentro, escritos como texto (acta del debate
 * del 10 dic, `docs/CASTILLOS.md`): una fila por string y una letra por
 * casilla. Se pueden cambiar sin tocar código; el test de
 * `castleInside.test.ts` comprueba las reglas (lectura fija, cada llave abre
 * la sección siguiente, topes de andar, cada sección cabe en una pantalla…).
 *
 * | Letra | Qué es |
 * | ----- | ------ |
 * | `#` | muro |
 * | `t` | muro con antorcha |
 * | `w` | muro con ventana (o espejo) |
 * | `.` | suelo |
 * | `=` | alfombra (se pisa): va de la entrada al trono, por donde se sube |
 * | `^` | escalones (se pisan) |
 * | `~` | agua (no se pisa) |
 * | `o` | columna (no se pisa) |
 * | `*` | maceta con planta (no se pisa) |
 * | `m` | la cosa contable de la sección (no se pisa); varias `m` seguidas son una sola más ancha |
 * | `E` | entrada: en el borde de abajo; al pisarla se sale al mapa |
 * | `P` | el portero |
 * | `S` | el cuadro de la sabia o el sabio, en un muro |
 * | `T` | la puerta del salón del trono (se abre con todas las llaves) |
 * | `G` | el Guardián en su trono |
 * | `1`–`4` | lo que abre la llave de la sala 1–4 (en el orden de `rooms`): puerta, rastrillo, puente, escala, compuerta, trampilla o montacargas |
 * | `a`–`d` | quien da la llave de la sala 1–4 (la puerta que habla no lleva letra: es su propia puerta) |
 * | `n` | la nota de Nora en el suelo (solo en Aventura) |
 */
export interface CastlePlan {
  /**
   * Cómo se lee (acta, punto 1): `clockwise`, la primera llave a la izquierda
   * de la entrada y las demás como las agujas del reloj alrededor del trono;
   * `up`, cada llave más arriba (la torre y las terrazas).
   */
  reading: 'clockwise' | 'up';
  /** Lo que cierra cada sección (acta, punto 2). */
  opener: InsideOpener;
  /** La cosa contable del castillo (acta, punto 6). */
  motif: MotifKind;
  /** Cuántas cosas hay en cada sección y en grupos de cuántas, en orden: vestíbulo, secciones 1, 2, 3 y el trono. */
  counts: readonly (readonly [number, number])[];
  /** Lo que cuentan las cerraduras del trono al encenderse cada llave (acta, punto 7). */
  locks: readonly number[];
  /** Lo que dice Uni al encenderse la última cerradura. */
  locksLine: Localized;
  rows: readonly string[];
}

export const CASTLE_PLANS: Readonly<Record<string, CastlePlan>> = {
  // Castillo de las Sumas: el anillo alrededor del trono, con puertas. Patio de flores (rescate), galería (cuadro), biblioteca (sala) y la puerta que habla, que da junto a la puerta del trono. Las flores se juntan en ramos.
  'castillo-sumas': {
    reading: 'clockwise',
    opener: 'door',
    motif: 'bunch',
    counts: [[3, 1], [4, 1], [5, 1], [6, 1], [10, 1]],
    locks: [1, 2, 3, 4],
    locksLine: { es: '¡Uno, dos, tres y cuatro! ¡Ramo completo!', ca: 'Un, dos, tres i quatre! Ram complet!' },
    rows: [
      '##############################',
      '##t#w#b######t#w#t#####w#t#w##',
      '#........2...................#',
      '#........#..............c....#',
      '#.o....o.###t#####t###.......#',
      '#........#.*...G...*.#.......#',
      '#........#.....=.....#.......#',
      '#.o....o.#..o..=..o..#.......#',
      '#........#.....=.....#.....m.#',
      '#.m......#.mm..=.....#.......#',
      '####1#######S##T##t######3####',
      '#*......*#.....=.....4......*#',
      '#........#.....=.....#.......#',
      '#..a.....#.....=...m.#.......#',
      '#..............=.....#.......#',
      '#..............=.....#.......#',
      '#.....n..#.....=.....#....m..#',
      '#*......*#...P.=.....#......*#',
      '###############E##############',
    ],
  },
  // Torre de las Restas: una torre de verdad, más estrecha arriba. Se sube piso a piso por rastrillos: mazmorra (rescate), salón de los espejos (cuadro), escalera con la puerta que habla, almenas (vigía), el rellano y el trono en lo alto. Cada piso tiene un peldaño menos.
  'torre-restas': {
    reading: 'up',
    opener: 'portcullis',
    motif: 'steps',
    counts: [[5, 1], [4, 1], [3, 1], [2, 1], [1, 1]],
    locks: [3, 2, 1, 0],
    locksLine: { es: '¡Tres, dos, uno… cero! ¡Arriba!', ca: 'Tres, dos, un… zero! Amunt!' },
    rows: [
      '######################',
      '#####*..........*#####',
      '#####.....G...m..#####',
      '#####.....=......#####',
      '#####.....=......#####',
      '#####.....=......#####',
      '##########T###########',
      '#######^^^=^^^########',
      '#######^^^=^^^########',
      '######t#w#4#w#t#######',
      '####*.....=......*####',
      '####......=...d...####',
      '####..m...=.......####',
      '####......=.......####',
      '####......=.......####',
      '########t#3#t#########',
      '###*......=.......*###',
      '###.......=........###',
      '###...o...=..m.o...###',
      '###.......=........###',
      '###.......=........###',
      '####t#w#b#2##w##t#w###',
      '##........=.........##',
      '##........=.........##',
      '##........=......m..##',
      '##........=.........##',
      '##........=.........##',
      '###t######1##S###t####',
      '#..o.o.#..=..........#',
      '#...a..#..=..........#',
      '#......#..=.....n....#',
      '#.........=..........#',
      '#.........=..........#',
      '#.........=..P....m..#',
      '#*........=.........*#',
      '##########E###########',
    ],
  },
  // Castillo de las Decenas: la galería del trono con dos filas de diez columnas, y alas a los dos lados unidas por puentes de tablones. Establo (rescate), archivo (cuadro), despensa (sala) y la puerta de roble, que da junto al trono. Bellotas en cajas de diez.
  'castillo-decenas': {
    reading: 'clockwise',
    opener: 'bridge',
    motif: 'tens',
    counts: [[10, 10], [20, 10], [25, 10], [40, 10], [30, 10]],
    locks: [10, 20, 30, 40],
    locksLine: { es: '¡Diez, veinte, treinta, cuarenta! ¡Cuatro decenas!', ca: 'Deu, vint, trenta, quaranta! Quatre desenes!' },
    rows: [
      '##################################',
      '###t#w#b######t#w##t#####w#t#w#t##',
      '#*........2.............c.......*#',
      '#.........#......................#',
      '#.........##t########t##.........#',
      '#.........#.....=......#.........#',
      '#.........#..o..G...o..#.........#',
      '#.........#..o..=...o..#.........#',
      '#mm.......#..o..=...o..#....mmm..#',
      '#.........#..o..=...o..#.........#',
      '#.........#..o..=...o..##3##t#####',
      '#.........#..o..=...o..#*.......*#',
      '#####1t####..o..=...o..#.........#',
      '#*.......*#..o..=...o..#.........#',
      '#.........#..o..=...o..#.........#',
      '#.........#..o..=...o..#.........#',
      '#.........#.....=mmm...#.........#',
      '#...a.....###S##T##t####.........#',
      '#.........#.....=......4.........#',
      '#.........#.....=....m.#.........#',
      '#......n........=......#.........#',
      '#...............=..P...#.........#',
      '#*........#*....=.....*#....mmmm*#',
      '################E#################',
    ],
  },
  // Fortaleza de las Tablas: terrazas que suben en zigzag, unidas por escalas; la alfombra va por donde se sube. Cuadra (rescate), mirador (cuadro), sala de los escalones (sala), torreón del vigía y el trono arriba. Macizos de flores en filas.
  'fortaleza-tablas': {
    reading: 'up',
    opener: 'ladder',
    motif: 'rows',
    counts: [[4, 2], [6, 3], [12, 4], [9, 3], [15, 5]],
    locks: [3, 6, 9, 12],
    locksLine: { es: '¡Cuatro filas de tres! ¡Doce!', ca: 'Quatre files de tres! Dotze!' },
    rows: [
      '########################',
      '##########w###w#########',
      '######*.....G....*######',
      '######......=.....######',
      '######......=.mm..######',
      '######......=.....######',
      '########t###T###t#######',
      '########^^^^=^^^^#######',
      '########^^^^=^^^^#######',
      '#####t#w####4####w#t####',
      '#...........=.........*#',
      '#..d........=.......m..#',
      '#...........=..........#',
      '#..==========..........#',
      '###3######t###w###t#####',
      '#*.=..................*#',
      '#..=....mm.......c.....#',
      '#..=...................#',
      '#..==================..#',
      '########t#b##w#t####2###',
      '#*..................=.*#',
      '#...................=m.#',
      '#...................=..#',
      '#..==================..#',
      '###1##w#t#######S###t###',
      '#..=..................*#',
      '#..=...................#',
      '#..=a..............n.m.#',
      '#..=..........P........#',
      '#..==========..........#',
      '############E###########',
    ],
  },
  // Palacio del Reparto: islas entre canales, con el trono en la del medio; las compuertas dejan bajar el agua. Acuario (rescate), isla de las conchas (cuadro), cocina (sala) y la puerta de nácar, que da junto al trono. Canales con las mismas gotas cada uno.
  'palacio-reparto': {
    reading: 'clockwise',
    opener: 'sluice',
    motif: 'channels',
    counts: [[6, 3], [8, 4], [12, 3], [10, 5], [12, 4]],
    locks: [3, 6, 9, 12],
    locksLine: { es: '¡Doce gotas en cuatro canales: tres en cada uno!', ca: 'Dotze gotes en quatre canals: tres a cada un!' },
    rows: [
      '################################',
      '###t#b##t##w#t####t#####t#w#t###',
      '#~*.......~.........c........*~#',
      '#~........2...................~#',
      '#~........~~~~~~~~~~~~........~#',
      '#~........~~~~~~~~~~~~........~#',
      '#~........~~*...G...*~........~#',
      '#~........~~....=....~........~#',
      '#~........~~.mm.=....~.....mm.~#',
      '#~......m.~~....=....~........~#',
      '#~........~~....=....~........~#',
      '#~........~~....=....~~~~3~~~~~#',
      '#~~~~1~~~~~~....=....~.......*~#',
      '#~*.......~~#StwT##t#~........~#',
      '#~........~~....=....4........~#',
      '#~........~~....=....~........~#',
      '#~...a..........=..m.~........~#',
      '#~........~~....=....~........~#',
      '#~..n.....~~....=.P..~......m.~#',
      '#~.......*~~*...=...*~........~#',
      '################E###############',
    ],
  },
  // Molino de los Trozos: un molino que se sube piso a piso por trampillas, como los sacos de harina. Sala de la muela (rescate), galería del tapiz (cuadro), piso de las aspas (vigía) y la trampilla de la harina, que habla y da al trono. Panes partidos en trozos iguales.
  'molino-trozos': {
    reading: 'up',
    opener: 'hatch',
    motif: 'loaves',
    counts: [[2, 2], [4, 4], [6, 3], [8, 8], [8, 4]],
    locks: [1, 2, 3, 4],
    locksLine: { es: '¡Uno, dos, tres y cuatro cuartos: un pan entero!', ca: 'Un, dos, tres i quatre quarts: un pa sencer!' },
    rows: [
      '####################',
      '#####*...G...m*#####',
      '#####....=.....#####',
      '#####....=.....#####',
      '######t##T##t#######',
      '###*.....=......*###',
      '###......=.....m.###',
      '###......=.......###',
      '###......=.......###',
      '####t####3####4#t###',
      '##*......=.......*##',
      '##.......=..c.....##',
      '##..m....=........##',
      '##.......=........##',
      '####t#w#b2##w##t####',
      '#*.......=........*#',
      '#........=.....m...#',
      '#........=.........#',
      '#........=.........#',
      '###t#####1##S###t###',
      '#*.......=........*#',
      '#...a....=.........#',
      '#........=....n....#',
      '#.m......=..P......#',
      '#*.......=........*#',
      '#########E##########',
    ],
  },
  // Castillo del Mercado (15 dic): una balanza. Dos torres que suben desde el vestíbulo con montacargas de contrapeso,
  // unidas arriba por el brazo, y el trono en el fiel, en medio. La primera llave, en el vestíbulo a la izquierda;
  // la torre de la izquierda, la de la derecha, el brazo y el trono, cada vez más arriba. Las pesas se cuentan de una en una.
  'castillo-mercado': {
    reading: 'up',
    opener: 'lift',
    motif: 'weights',
    counts: [[1, 1], [2, 1], [3, 1], [4, 1], [8, 1]],
    locks: [1, 2, 3, 4],
    locksLine: { es: '¡Una, dos, tres y cuatro pesas: la balanza en equilibrio!', ca: 'Una, dues, tres i quatre peses: la balança en equilibri!' },
    rows: [
      '################',
      '####*..G.mm*####',
      '####...=....####',
      '####...=....####',
      '#####t#T#t######',
      '#*.....=....m.*#',
      '#....===.......#',
      '#....=.........#',
      '#t###4##w##3##t#',
      '#*...=.##.....*#',
      '#....=.##......#',
      '#.m..=.##......#',
      '#....=.##c...m.#',
      '#....=.##......#',
      '#....=b##......#',
      '#....=.##......#',
      '#....=.##......#',
      '#t###1#S##2###t#',
      '#*...===......*#',
      '#......=..n....#',
      '#.a....=.......#',
      '#......=...P...#',
      '#*..m..=......*#',
      '#######E########',
    ],
  },
  // Castillo de los Espejos (15 dic, debate de cuatro): dos alas iguales con la alfombra como eje; los muros
  // de una mitad son el reflejo de la otra. Espejos que giran un cuarto de vuelta y baldosas de mosaico.
  'castillo-espejos': {
    reading: 'up',
    opener: 'mirror',
    motif: 'mosaic',
    counts: [[2, 1], [4, 1], [4, 1], [4, 1], [8, 1]],
    locks: [3, 4, 5, 6],
    locksLine: { es: '¡Tres, cuatro, cinco y seis lados: triángulo, cuadrado, pentágono y hexágono!', ca: 'Tres, quatre, cinc i sis costats: triangle, quadrat, pentàgon i hexàgon!' },
    rows: [
      '#################',
      '####*...G.mm*####',
      '####....=....####',
      '####....=....####',
      '#####t##T##t#####',
      '#*......=....m.*#',
      '#....====.......#',
      '#....=..........#',
      '#t###4##w##3###t#',
      '#*...=.###.....*#',
      '#....=.###......#',
      '#.m..=.###....m.#',
      '#....=.w#wc.....#',
      '#....=.###......#',
      '#....=b###......#',
      '#....=.###......#',
      '#....=.###......#',
      '#t###1##S##2###t#',
      '#*...====......*#',
      '#.......=..n....#',
      '#.a.....=.......#',
      '#.......=...P...#',
      '#*..m...=......*#',
      '########E########',
    ],
  },
  // Observatorio de las Nubes (15 dic, debate de cuatro): un gráfico de barras visto de frente. Tres torres de
  // alturas distintas: la del trono, la más alta, en medio; la de la izquierda, mediana, con la sala de arriba;
  // la de la derecha, la más baja. Telones de nube que se apartan y banderines que se cuentan de uno en uno.
  'observatorio-nubes': {
    reading: 'up',
    opener: 'cloud',
    motif: 'pennants',
    counts: [[2, 1], [3, 1], [4, 1], [2, 1], [6, 1]],
    locks: [1, 2, 3, 4],
    locksLine: { es: '¡Una, dos, tres y cuatro: las barras suben como una escalera!', ca: 'Una, dues, tres i quatre: les barres pugen com una escala!' },
    rows: [
      '###################',
      '#####*..G.mm*######',
      '#####...=....######',
      '#####...=....######',
      '#######tT#t########',
      '#*......=..m.######',
      '#....====....######',
      '#....=.......######',
      '#t###4##w##3#t#####',
      '#*...=.###.......*#',
      '#....=.###........#',
      '#.m..=.###.....m..#',
      '#....=.w#wc.......#',
      '#....=.###........#',
      '#....=b###........#',
      '#....=.###........#',
      '#....=.###........#',
      '#t###1##S##2#####t#',
      '#*...====........*#',
      '#.......=..n......#',
      '#.a.....=.........#',
      '#.......=...P.....#',
      '#*..m...=........*#',
      '########E##########',
    ],
  },

  // Torre del Reloj (el final, debate del 15 dic): se sube. El Piso de los Números abajo, el del Reparto a la
  // izquierda, el rellano del péndulo a la derecha y la puerta del Piso del Mundo junto al trono. Ruedas de
  // engranaje que giran para abrir y campanitas que se cuentan.
  'torre-reloj': {
    reading: 'up',
    opener: 'gears',
    motif: 'bells',
    counts: [[2, 1], [3, 1], [4, 1], [2, 1], [6, 1]],
    locks: [1, 2, 3, 4],
    locksLine: { es: '¡Una, dos, tres y cuatro: tic, tac, el reloj ya casi da la hora!', ca: 'Una, dues, tres i quatre: tic, tac, el rellotge ja gairebé dona l’hora!' },
    rows: [
      '###################',
      '#####*..G.mm*######',
      '#####...=....######',
      '#####...=....######',
      '#######tT#t########',
      '#*......=..m.######',
      '#....====....######',
      '#....=.......######',
      '#t###4##w##3#t#####',
      '#*...=.###.......*#',
      '#....=.###........#',
      '#.m..=.###.....m..#',
      '#....=.w#wc.......#',
      '#....=.###........#',
      '#....=b###........#',
      '#....=.###........#',
      '#....=.###........#',
      '#t###1##S##2#####t#',
      '#*...====........*#',
      '#.......=..n......#',
      '#.a.....=.........#',
      '#.......=...P.....#',
      '#.......=.........#',
      '#*..m...=........*#',
      '########E##########',
    ],
  },
};
