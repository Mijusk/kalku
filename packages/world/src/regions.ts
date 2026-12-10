import {
  ARBOL_GIGANTE,
  ARENA_BOSQUE,
  ARENA_MONTES,
  ARENA_LAGO,
  ARENA_PRADERA,
  CAMPAMENTO_BOSQUE,
  FARO_LAGO,
  MUELLE_LAGO,
  PIEDRA_TABLAS,
  PUEBLO_PRADERA,
  REFUGIO_MONTES,
  roomPiece,
  TORRE_RELOJ,
  castlePiece,
  ZONA_ARBOL,
  ZONA_CALA,
  ZONA_CLARO,
  ZONA_CUEVA,
  ZONA_ECO,
  ZONA_GRUTA,
  ZONA_PASO,
  ZONA_PUENTE,
  ZONA_ZARZAS,
} from './pieces.js';
import type { RegionSpec } from './types.js';

/**
 * Pradera Uno: la primera región (1.º: contar, sumas y restas hasta 20).
 * Se entra por la izquierda; el pueblo está arriba en el centro, la arena
 * del jefe abajo a la derecha y tres zonas cerradas repartidas por el mapa.
 */
export const PRADERA_UNO: RegionSpec = {
  id: 'pradera-uno',
  seed: 42,
  // Hito 13 (#236): 72 × 48 por dentro (6,8 pantallas), no 84 × 56: acta del Guardián, tema 4 a.
  width: 72,
  height: 48,
  proportions: {
    water: 0.06,
    tree: 0.15,
    tallGrass: 0.2,
    flowers: 0.05,
  },
  entrance: { x: 0, y: 24 },
  places: [
    { piece: PUEBLO_PRADERA, x: 25, y: 8 },
    { piece: ARENA_PRADERA, x: 55, y: 32 },
    // Zonas cerradas: las abre la historia (`opensZone`, @kalku/content). Dos llevan castillo (hito 11):
    // la isla del Castillo de las Sumas, en el río y detrás del puente roto, y la Torre de las Restas,
    // detrás de las zarzas, en lo alto de la colina.
    { piece: ZONA_PUENTE, x: 10, y: 30, zone: 'puente-roto', castle: 'castillo-sumas' },
    { piece: ZONA_CUEVA, x: 49, y: 15, zone: 'cueva' },
    { piece: ZONA_ZARZAS, x: 58, y: 18, zone: 'muralla-zarzas', castle: 'torre-restas' },
    // Salas de una idea (#118): ids en `ROOMS`, @kalku/content. Una en cada rincón del mapa.
    { piece: roomPiece('sala-tablones'), x: 7, y: 4, room: 'sala-tablones' },
    { piece: roomPiece('sala-balanza'), x: 63, y: 4, room: 'sala-balanza' },
    { piece: roomPiece('sala-rana'), x: 2, y: 34, room: 'sala-rana' },
    { piece: roomPiece('sala-tres-pruebas'), x: 38, y: 38, room: 'sala-tres-pruebas' },
    // Gran hito (#120): la torre del reloj, en el centro, se ve desde casi todo el mapa.
    { piece: TORRE_RELOJ, x: 31, y: 20, landmark: 'torre-reloj' },
  ],
  // Barrios (#232): el prado con el pueblo y la torre en el centro, los huertos abajo a la
  // izquierda (con el río y el castillo de la isla) y la colina a la derecha (cueva, zarzas y jefe).
  districts: [
    { id: 'prado', landscape: 'prado', center: { x: 31, y: 16 }, size: 1.25, tallGrass: 0.32, flowers: 0.1, blocked: 0.5, dense: 'tree' },
    { id: 'huertos', landscape: 'huerto', center: { x: 13, y: 36 }, tallGrass: 0.26, flowers: 0.04, blocked: 0.5, dense: 'tree', pattern: 'rows' },
    { id: 'colina', landscape: 'colina', center: { x: 58, y: 27 }, tallGrass: 0.34, flowers: 0.04, blocked: 0.52, dense: 'tree' },
  ],
  // Río (#233): baja de las montañas del norte, rodea la isla del castillo y sale al mar.
  river: { from: { x: 17, y: 0 }, to: { x: 6, y: 47 }, bridges: 2 },
  // Una sola colina (#234; acta del Guardián, tema 4 b): la cueva, la Torre de las Restas y el jefe, arriba.
  hills: [{ id: 'colina', center: { x: 57, y: 28 }, radius: { x: 11, y: 11 } }],
  keep: [
    { place: 'torre-reloj', dx: 5, dy: 4 },
    { place: 'pueblo-pradera', dx: -16, dy: -3 },
    { entrance: true, dx: 3, dy: 16 },
    { place: 'arena-pradera', dx: 5, dy: 7 },
    { place: 'arena-pradera', dx: 7, dy: -2 },
    { entrance: true, dx: 20, dy: 17 },
    { place: 'pueblo-pradera', dx: 16, dy: -2 },
    { place: 'pueblo-pradera', dx: 25, dy: -4 },
  ],
  // Borde (#229): montañas al norte, el mar al sur y bosque espeso a los lados. Se entra por el
  // camino de casa (oeste) y por el este se va al Bosque de las Decenas.
  border: {
    north: 'mountain',
    south: 'sea',
    west: 'forest',
    east: 'forest',
    exits: [{ side: 'east', at: 8, to: 'bosque-decenas' }],
  },
  wildlife: {
    max: 3,
    moveEveryMs: 700,
    respawnMs: 6000,
    graceMs: 2000,
    minSpawnDistance: 8,
  },
};

/**
 * Bosque de las Decenas: la segunda región (2.º: números hasta 100). Más
 * árboles y menos agua; el campamento de Olma, dos zonas cerradas y el
 * corazón del bosque, donde espera el Gran Enredo.
 */
export const BOSQUE_DECENAS: RegionSpec = {
  id: 'bosque-decenas',
  seed: 1010,
  width: 60,
  height: 40,
  proportions: {
    water: 0.04,
    tree: 0.3,
    tallGrass: 0.22,
    flowers: 0.03,
  },
  entrance: { x: 0, y: 20 },
  places: [
    { piece: CAMPAMENTO_BOSQUE, x: 14, y: 14 },
    { piece: ARENA_BOSQUE, x: 48, y: 24 },
    { piece: ZONA_CLARO, x: 30, y: 6, zone: 'claro-farolillos' },
    { piece: ZONA_ARBOL, x: 34, y: 30, zone: 'arbol-hueco' },
    { piece: roomPiece('sala-vagoneta'), x: 2, y: 4, room: 'sala-vagoneta' },
    { piece: roomPiece('sala-puente-largo'), x: 44, y: 1, room: 'sala-puente-largo' },
    { piece: roomPiece('sala-gran-balanza'), x: 52, y: 14, room: 'sala-gran-balanza' },
    { piece: roomPiece('sala-tres-retos'), x: 4, y: 32, room: 'sala-tres-retos' },
    // Gran hito (#120): el árbol gigante, en mitad del bosque.
    { piece: ARBOL_GIGANTE, x: 24, y: 20, landmark: 'arbol-gigante' },
    // Castillo de las Decenas (hito 11), junto al Árbol Hueco de Cuco, su portero.
    { piece: castlePiece('castillo-decenas', '.'), x: 43, y: 32, castle: 'castillo-decenas' },
  ],
  // Barrios (#232): el bosque claro de la entrada y el campamento, el bosque espeso del
  // corazón (arriba a la derecha) y el arroyo de abajo.
  districts: [
    { id: 'claro', landscape: 'bosqueClaro', center: { x: 14, y: 17 }, size: 1.1, tallGrass: 0.34, flowers: 0.05, blocked: 0.42, dense: 'tree' },
    { id: 'espeso', landscape: 'bosqueEspeso', center: { x: 44, y: 14 }, tallGrass: 0.4, flowers: 0.02, blocked: 0.5, dense: 'tree' },
    { id: 'arroyo', landscape: 'arroyo', center: { x: 29, y: 33 }, tallGrass: 0.32, flowers: 0.06, blocked: 0.44, dense: 'tree' },
  ],
  // Río (#233): baja del bosque del norte, cruza por en medio y se pierde en el bosque del sur, junto al arroyo.
  river: { from: { x: 40, y: 0 }, to: { x: 26, y: 39 }, bridges: 2 },
  // Sitios de la historia lejos de los lugares que el espesado de los barrios no tapa (las anclas de @kalku/content):
  // medallas partidas (#146), secretos.
  keep: [
    { place: 'arena-bosque', dx: 2, dy: -14 },
    { place: 'campamento-bosque', dx: 8, dy: -11 },
    { entrance: true, dx: 5, dy: 8 },
    { entrance: true, dx: 12, dy: 17 },
    { place: 'arena-bosque', dx: 9, dy: -4 },
    { place: 'arena-bosque', dx: -3, dy: -16 },
    { place: 'campamento-bosque', dx: 2, dy: -12 },
    { place: 'campamento-bosque', dx: -4, dy: 3 },
    { place: 'campamento-bosque', dx: 3, dy: -3 },
  ],
  // Borde (#229): bosque espeso alrededor y montaña al este. Se vuelve a Pradera Uno por
  // la entrada (oeste) y a los Montes se va por el este.
  border: {
    north: 'forest',
    south: 'forest',
    west: 'forest',
    east: 'mountain',
    entranceTo: 'pradera-uno',
    exits: [{ side: 'east', at: 8, to: 'montes-tablas' }],
  },
  wildlife: PRADERA_UNO.wildlife,
};

/**
 * Montes de las Tablas: la tercera región (2.º–3.º: multiplicar). Más alta
 * que ancha: se entra por abajo y se sube hasta la cima, donde espera el
 * Gran Alud. Rocas grandes que no se pisan, pinos y poca agua.
 */
export const MONTES_TABLAS: RegionSpec = {
  id: 'montes-tablas',
  seed: 3030,
  width: 30,
  height: 64,
  proportions: {
    water: 0.03,
    tree: 0.1,
    rock: 0.14,
    tallGrass: 0.2,
    flowers: 0.03,
  },
  entrance: { x: 15, y: 63 },
  places: [
    { piece: REFUGIO_MONTES, x: 11, y: 48 },
    // Del refugio salen el paso de los cristales, la Piedra de las Tablas y dos salas.
    { piece: ZONA_PASO, x: 3, y: 30, zone: 'paso-cristales' },
    { piece: PIEDRA_TABLAS, x: 19, y: 33, landmark: 'piedra-tablas' },
    { piece: roomPiece('sala-saltos'), x: 2, y: 56, room: 'sala-saltos' },
    { piece: roomPiece('sala-filas'), x: 24, y: 44, room: 'sala-filas' },
    { piece: ARENA_MONTES, x: 11, y: 1 },
    // Cerca de la cima, la cueva del Eco y otras dos salas.
    { piece: ZONA_ECO, x: 20, y: 14, zone: 'cueva-eco' },
    { piece: roomPiece('sala-pesas'), x: 2, y: 18, room: 'sala-pesas' },
    { piece: roomPiece('sala-tres-cimas'), x: 23, y: 3, room: 'sala-tres-cimas' },
    // Fortaleza de las Tablas (hito 11), entre la Piedra de las Tablas y la cueva del Eco.
    { piece: castlePiece('fortaleza-tablas', 'O'), x: 21, y: 21, castle: 'fortaleza-tablas' },
  ],
  // Barrios (#232): la falda (abajo, con el refugio), el roquedal del medio y la cima nevada.
  districts: [
    { id: 'falda', landscape: 'falda', center: { x: 15, y: 54 }, tallGrass: 0.34, flowers: 0.05, blocked: 0.42, dense: 'tree' },
    { id: 'roquedal', landscape: 'roquedal', center: { x: 15, y: 32 }, tallGrass: 0.28, flowers: 0.02, blocked: 0.46, dense: 'rock' },
    { id: 'cima', landscape: 'cima', center: { x: 15, y: 9 }, tallGrass: 0.26, flowers: 0.0, blocked: 0.46, dense: 'rock' },
  ],
  // Arroyo (#233): baja de la montaña del oeste y cruza la falda hacia el este.
  river: { from: { x: 0, y: 40 }, to: { x: 29, y: 36 }, bridges: 2, width: 1 },
  // Sitios de la historia lejos de los lugares que el espesado de los barrios no tapa (las anclas de @kalku/content):
  // medallas partidas (#146), secretos y saltos de piedra (#140).
  keep: [
    { place: 'refugio-montes', dx: 16, dy: -8 },
    { entrance: true, dx: -14, dy: -5 },
    { zone: 'paso-cristales', dx: -1, dy: -7 },
    { place: 'piedra-tablas', dx: 7, dy: -4 },
    { place: 'arena-montes', dx: 17, dy: 8 },
    { place: 'arena-montes', dx: -6, dy: 6 },
    { place: 'refugio-montes', dx: -2, dy: 10 },
    { place: 'refugio-montes', dx: -3, dy: 4 },
    { place: 'refugio-montes', dx: 3, dy: -2 },
    { place: 'refugio-montes', dx: -9, dy: -8 },
  ],
  // Borde (#229): montaña alrededor y bosque abajo, por donde se sube desde el Bosque. Al Lago
  // se baja por el este, a la altura del refugio.
  border: {
    north: 'mountain',
    south: 'forest',
    west: 'mountain',
    east: 'mountain',
    entranceTo: 'bosque-decenas',
    exits: [{ side: 'east', at: 51, to: 'lago-reparto' }],
  },
  wildlife: PRADERA_UNO.wildlife,
};

/**
 * Lago del Reparto: la cuarta región (3.º–4.º: dividir). Se baja desde los
 * Montes y se entra por arriba. Mucha agua, con islas y pasarelas; el muelle
 * de Remo en la orilla y el Gran Remolino abajo, en mitad del lago.
 */
export const LAGO_REPARTO: RegionSpec = {
  id: 'lago-reparto',
  seed: 4040,
  width: 60,
  height: 40,
  proportions: {
    water: 0.3,
    tree: 0.08,
    tallGrass: 0.2,
    flowers: 0.04,
  },
  entrance: { x: 30, y: 0 },
  places: [
    { piece: MUELLE_LAGO, x: 26, y: 8 },
    // Del muelle salen la cala, el faro y dos salas.
    { piece: ZONA_CALA, x: 6, y: 6, zone: 'cala-compuertas' },
    { piece: FARO_LAGO, x: 46, y: 4, landmark: 'faro-lago' },
    { piece: roomPiece('sala-cestas'), x: 2, y: 18, room: 'sala-cestas' },
    { piece: roomPiece('sala-muelle'), x: 52, y: 16, room: 'sala-muelle' },
    { piece: ARENA_LAGO, x: 34, y: 31 },
    // Cerca del remolino, la gruta de Nácar y otras dos salas.
    { piece: ZONA_GRUTA, x: 14, y: 30, zone: 'gruta-nacar' },
    { piece: roomPiece('sala-redes'), x: 4, y: 34, room: 'sala-redes' },
    { piece: roomPiece('sala-tres-orillas'), x: 52, y: 34, room: 'sala-tres-orillas' },
    // Palacio del Reparto (hito 11), en el agua junto al muelle de Remo, su portero.
    { piece: castlePiece('palacio-reparto', 'A'), x: 38, y: 16, castle: 'palacio-reparto' },
  ],
  // Barrios (#232): la orilla de arriba (muelle y faro), las islas del medio (palacio y
  // remolino), el juncal de la izquierda y la gruta de abajo a la izquierda.
  districts: [
    { id: 'orilla', bridges: true, landscape: 'orilla', center: { x: 32, y: 6 }, size: 1.1, tallGrass: 0.3, flowers: 0.06, blocked: 0.46, dense: 'tree' },
    { id: 'islas', bridges: true, landscape: 'islas', center: { x: 44, y: 27 }, tallGrass: 0.34, flowers: 0.05, blocked: 0.48, dense: 'tree' },
    { id: 'juncal', bridges: true, landscape: 'juncal', center: { x: 9, y: 17 }, tallGrass: 0.4, flowers: 0.02, blocked: 0.48, dense: 'tree' },
    { id: 'gruta', bridges: true, landscape: 'gruta', center: { x: 15, y: 33 }, tallGrass: 0.3, flowers: 0.02, blocked: 0.48, dense: 'rock' },
  ],
  // Río (#233): baja de las montañas del norte junto a la entrada, cruza entre el juncal y las islas y llega al mar del sur.
  river: { from: { x: 24, y: 0 }, to: { x: 22, y: 39 }, bridges: 2 },
  // Sitios de la historia lejos de los lugares que el espesado de los barrios no tapa (las anclas de @kalku/content):
  // medallas partidas (#146), secretos y compuertas.
  keep: [
    { place: 'muelle-lago', dx: -17, dy: 6 },
    { entrance: true, dx: 3, dy: 4 },
    { zone: 'cala-compuertas', dx: 3, dy: 6 },
    { place: 'faro-lago', dx: -4, dy: 8 },
    { place: 'arena-lago', dx: -6, dy: -4 },
    { place: 'arena-lago', dx: 13, dy: -6 },
    { place: 'arena-lago', dx: -2, dy: -4 },
    // Las dos compuertas (piedras del Lago).
    { place: 'muelle-lago', dx: -1, dy: 6 },
    { place: 'muelle-lago', dx: 18, dy: 4 },
  ],
  // Borde (#229): las montañas por donde se baja de los Montes (norte), el mar al sur y al este
  // y bosque al oeste. Por el este sale el camino al Valle del Mercado, que aún no existe.
  border: {
    north: 'mountain',
    south: 'sea',
    west: 'forest',
    east: 'sea',
    entranceTo: 'montes-tablas',
    exits: [{ side: 'east', at: 26, to: 'valle-mercado' }],
  },
  wildlife: PRADERA_UNO.wildlife,
};

/** Todas las regiones, en orden de currículo. */
export const REGIONS: readonly RegionSpec[] = [PRADERA_UNO, BOSQUE_DECENAS, MONTES_TABLAS, LAGO_REPARTO];

/** El mapa de una región por su id; si no existe, Pradera Uno. */
export function regionSpec(id: string | undefined): RegionSpec {
  return REGIONS.find((r) => r.id === id) ?? PRADERA_UNO;
}
