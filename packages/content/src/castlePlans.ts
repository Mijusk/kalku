/**
 * Planos de los castillos por dentro, escritos como texto (debate del 10 dic,
 * `docs/CASTILLOS.md`): una fila por string y una letra por casilla. Se
 * pueden cambiar sin tocar código; el test de `castleInside.test.ts`
 * comprueba las reglas (cada llave abre la sección siguiente, topes de andar,
 * cada sección cabe en una pantalla…).
 *
 * | Letra | Qué es |
 * | ----- | ------ |
 * | `#` | muro |
 * | `t` | muro con antorcha |
 * | `w` | muro con ventana |
 * | `.` | suelo |
 * | `=` | alfombra (se pisa) |
 * | `^` | escalones (se pisan) |
 * | `~` | agua (no se pisa) |
 * | `o` | columna (no se pisa) |
 * | `*` | maceta con planta (no se pisa) |
 * | `E` | entrada: en el borde de abajo; al pisarla se sale al mapa |
 * | `P` | el portero |
 * | `S` | el cuadro de la sabia o el sabio, en un muro |
 * | `T` | la puerta del salón del trono (se abre con todas las llaves) |
 * | `G` | el Guardián en su trono |
 * | `1`–`4` | la puerta que abre la llave de la sala 1–4 (en el orden de `rooms`) |
 * | `a`–`d` | quien da la llave de la sala 1–4 (la puerta que habla no lleva letra: es su propia puerta) |
 * | `n` | la nota de Nora en el suelo (solo en Aventura) |
 */
export const CASTLE_PLANS: Readonly<Record<string, readonly string[]>> = {
  // Castillo de las Sumas: un anillo alrededor del trono. Patio de flores (rescate), galería (cuadro), biblioteca (sala) y la puerta que habla, que devuelve al vestíbulo.
  'castillo-sumas': [
    '##############################',
    '##t#w#b######t#w#t#####w#t#w##',
    '#........2...................#',
    '#........#..............c....#',
    '#.o....o.###t#####t###.......#',
    '#........#.*...G...*.#.......#',
    '#........#.....=.....#.......#',
    '#.o....o.#..o..=..o..#.......#',
    '#........#.....=.....#.......#',
    '#........#.....=.....#.......#',
    '####1#######S##T##t######3####',
    '#*......*#.....=.....#*.....*#',
    '#........#.....=.....#.......#',
    '#..a.....#.....=.....#.......#',
    '#..............=.....4.......#',
    '#..............=.....#.......#',
    '#.....n..#.....=.....#.......#',
    '#*......*#...P.=.....#......*#',
    '###############E##############',
  ],
  // Torre de las Restas: tres pisos. Mazmorra (rescate), salón de los espejos (cuadro), escalera de caracol con la puerta que habla, almenas (vigía) y la escalera que baja al vestíbulo.
  'torre-restas': [
    '######################',
    '####t##w##t###w##t####',
    '#^^................^^#',
    '#^^................^^#',
    '#^^................^^#',
    '#^^................^^#',
    '#^^................^^#',
    '####3####t##t###b#2###',
    '#*.....#*.G..*#......#',
    '#......#..=...#......#',
    '#......#..=...#......#',
    '#......#..=...#......#',
    '#....d.#..=...#......#',
    '#......#..=...#......#',
    '###t#^^###T#S####1t###',
    '#^^^^^^#..=...#......#',
    '#^^^^^^#..=...#......#',
    '#^^^^^^#..=..........#',
    '#^^^^^^4..=........a.#',
    '#^^^^^^#..=...#......#',
    '#^^^^^^#..=...#..n...#',
    '#^^^^^^#.P=...#*....*#',
    '##########E###########',
  ],
  // Castillo de las Decenas: de madera, el anillo hacia la derecha. Establo (rescate), archivo con dos filas de cinco columnas (cuadro), despensa (sala) y la puerta de roble, que devuelve al vestíbulo.
  'castillo-decenas': [
    '##################################',
    '###t##w##w######t##t####wb##tw#t##',
    '#.....................2..........#',
    '#........c............#..........#',
    '#...........###t###t###.o.o.o.o.o#',
    '#.o.......o.#....G....#..........#',
    '#...........#.o..=..o.#..........#',
    '#...........#....=....#.o.o.o.o.o#',
    '#.o.......o.#.o..=..o.#..........#',
    '#...........#....=....#..........#',
    '######3#######S##T##t#######1#####',
    '#*..........#....=....#*........*#',
    '#...........#....=....#..........#',
    '#...........#....=....#......a...#',
    '#...........4....=...............#',
    '#...........#....=...............#',
    '#...........#....=....#...n......#',
    '#*.........*#....=.P..#*........*#',
    '#################E################',
  ],
  // Fortaleza de las Tablas: terrazas con escalones. Cuadra (rescate), mirador (cuadro), sala de los escalones (sala) y el torreón del vigía, cuya puerta devuelve al vestíbulo.
  'fortaleza-tablas': [
    '##############################',
    '##t#w#b######t#w#t#####w#t#w##',
    '#........2...................#',
    '#........#..............c....#',
    '#........###t#####t###.......#',
    '#^^^^^^^^#.*...G...*.#.......#',
    '#........#.....=.....#^^^^^^^#',
    '#........#^^^^^=^^^^^#.......#',
    '#.o....o.#.....=.....#.......#',
    '#........#.....=.....#.......#',
    '####1#######S##T##t######3####',
    '#*.......#.....=.....#......*#',
    '#..a.....#.....=.....#.......#',
    '#........#^^^^^=^^^^^#.......#',
    '#..............=.....4^^^^^^^#',
    '#..............=.....#.......#',
    '#.....n..#.....=.....#..d....#',
    '#*......*#...P.=.....#......*#',
    '###############E##############',
  ],
  // Palacio del Reparto: canales y estanques que no se pisan, y el trono rodeado de agua. Acuario (rescate), salón de las conchas (cuadro), cocina (sala) y la puerta de nácar, que devuelve al vestíbulo.
  'palacio-reparto': [
    '################################',
    '###t##w#####w#t##t#w###t#b#w#t##',
    '#....................2.........#',
    '#.......c....~~~~~~..#.........#',
    '#.o.....o.###t####t###.........#',
    '#.........#.*..G...*.#.........#',
    '#.........#~...=....~#.........#',
    '#.o.....o.#~...=....~#.........#',
    '#.........#~~~~=.~~~~#.........#',
    '#.........#....=.....#.........#',
    '#####3#######S#T##t#######1#####',
    '#*........#....=.....#*.......*#',
    '#.........#....=.....#..~~.....#',
    '#.........#.~~.=.....#..~~.a...#',
    '#.........4.~~.=...............#',
    '#.........#....=............~~.#',
    '#.........#....=.....#..n...~~.#',
    '#*.......*#....=.P...#*.......*#',
    '###############E################',
  ],
};
