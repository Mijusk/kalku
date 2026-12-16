import {
  ARBOL_GIGANTE,
  ARENA_BOSQUE,
  ARENA_MONTES,
  ARENA_LAGO,
  ARENA_MERCADO,
  BALANZA_MERCADO,
  ARENA_PRADERA,
  CAMPAMENTO_BOSQUE,
  FARO_LAGO,
  MUELLE_LAGO,
  PIEDRA_TABLAS,
  PLAZA_MERCADO,
  PUERTO_FARO,
  REFUGIO_CUMBRES,
  ARENA_CUMBRES,
  ZONA_COLLADO,
  VELETA_CUMBRES,
  ARENA_COSTA,
  ZONA_CHARCAS,
  FARO_COSTA,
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
  ZONA_FUENTE,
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
  // Atajos con sello (#237): los tablones del Sello de la Suma cruzan el río (de la región) y las piedras de
  // saltar de las botas de los Montes lo cruzan por otro sitio (de más adelante). El generador elige dónde:
  // la fila de agua que más acorta entre dos sitios (al menos un 30 %). Ninguno hace falta para acabar.
  // La colina no tiene atajo de cuerda: sus escaleras ya están tan cerca que ninguno acortaba un 30 %.
  shortcuts: [
    { id: 'atajo-pradera-tablones', barrier: 'water' },
    { id: 'atajo-pradera-piedras', barrier: 'water', ford: true },
  ],
  // Secretos escondidos (#238), en las afueras: el árbol hueco en el bosque de abajo a la derecha, la
  // cascada junto al río del norte y la madriguera (un túnel entre los árboles) del bosque de abajo.
  hidden: [
    { id: 'escondido-pradera-arbol', kind: 'hollowTree', near: { x: 60, y: 44 } },
    { id: 'escondido-pradera-cascada', kind: 'waterfall', near: { x: 38, y: 4 } },
    { id: 'escondido-pradera-tunel', kind: 'tunnel', near: { x: 30, y: 40 } },
  ],
  // Rincones (#254): el bloque de bosque de abajo a la derecha (debajo de la colina) se veía vacío.
  nooks: [{ id: 'rincon-pradera-prado', kind: 'meadow', near: { x: 68, y: 43 } }],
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
  // Criaturas (#242; acta del debate del mapa): como mucho 6 a la vez en el mapa y 3 en un mismo barrio.
  wildlife: {
    max: 6,
    perDistrict: 3,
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
  // Hito 13 (#239): 96 × 60 por dentro (11,3 pantallas), como dice el acta del mapa.
  width: 96,
  height: 60,
  proportions: {
    water: 0.04,
    tree: 0.3,
    tallGrass: 0.22,
    flowers: 0.03,
  },
  entrance: { x: 0, y: 30 },
  places: [
    { piece: CAMPAMENTO_BOSQUE, x: 16, y: 25 },
    { piece: ARENA_BOSQUE, x: 78, y: 22 },
    { piece: ZONA_CLARO, x: 40, y: 12, zone: 'claro-farolillos' },
    { piece: ZONA_ARBOL, x: 52, y: 40, zone: 'arbol-hueco' },
    { piece: roomPiece('sala-vagoneta'), x: 4, y: 6, room: 'sala-vagoneta' },
    { piece: roomPiece('sala-puente-largo'), x: 62, y: 3, room: 'sala-puente-largo' },
    { piece: roomPiece('sala-gran-balanza'), x: 88, y: 10, room: 'sala-gran-balanza' },
    { piece: roomPiece('sala-tres-retos'), x: 8, y: 52, room: 'sala-tres-retos' },
    // Gran hito (#120): el árbol gigante, en mitad del bosque.
    { piece: ARBOL_GIGANTE, x: 30, y: 36, landmark: 'arbol-gigante' },
    // Castillo de las Decenas (hito 11), junto al Árbol Hueco de Cuco, su portero.
    { piece: castlePiece('castillo-decenas', '.'), x: 66, y: 44, castle: 'castillo-decenas' },
  ],
  // Barrios (#232): el bosque claro de la entrada y el campamento, el bosque espeso del
  // corazón (arriba a la derecha, en lo alto) y el arroyo de abajo.
  districts: [
    { id: 'claro', landscape: 'bosqueClaro', center: { x: 22, y: 26 }, size: 1.1, tallGrass: 0.34, flowers: 0.05, blocked: 0.42, dense: 'tree' },
    { id: 'espeso', landscape: 'bosqueEspeso', center: { x: 74, y: 18 }, tallGrass: 0.4, flowers: 0.02, blocked: 0.5, dense: 'tree' },
    { id: 'arroyo', landscape: 'arroyo', center: { x: 50, y: 48 }, tallGrass: 0.32, flowers: 0.06, blocked: 0.44, dense: 'tree' },
  ],
  // Río (#233): baja del bosque del norte, cruza por en medio y se pierde en el bosque del sur, junto al arroyo.
  river: { from: { x: 60, y: 0 }, to: { x: 38, y: 59 }, bridges: 2 },
  // Una altura (#239): el corazón del bosque espeso, con el claro del Gran Enredo arriba.
  hills: [{ id: 'corazon', center: { x: 80, y: 20 }, radius: { x: 13, y: 11 } }],
  // Atajos con sello (#237): la cuerda de nudos del Sello de las Decenas sube al corazón del bosque (de la
  // región) y las piedras de saltar de las botas de los Montes cruzan el río (de más adelante).
  shortcuts: [
    { id: 'atajo-bosque-cuerda', barrier: 'cliff' },
    { id: 'atajo-bosque-piedras', barrier: 'water', ford: true },
  ],
  // Secretos escondidos (#238): el árbol hueco del bosque del oeste, el mirador del norte y el túnel del corazón.
  hidden: [
    { id: 'escondido-bosque-arbol', kind: 'hollowTree', near: { x: 10, y: 44 } },
    { id: 'escondido-bosque-mirador', kind: 'lookout', near: { x: 30, y: 3 } },
    { id: 'escondido-bosque-tunel', kind: 'tunnel', near: { x: 66, y: 22 } },
  ],
  // Rincones (#254): el bosque macizo de abajo a la derecha, junto a los Montes, con una charca.
  nooks: [{ id: 'rincon-bosque-charca', kind: 'pond', near: { x: 84, y: 46 } }],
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
  // Hito 13 (#240): 48 × 96 por dentro (9 pantallas), como dice el acta del mapa.
  width: 48,
  height: 96,
  proportions: {
    water: 0.03,
    tree: 0.1,
    rock: 0.14,
    tallGrass: 0.2,
    flowers: 0.03,
  },
  entrance: { x: 24, y: 95 },
  places: [
    { piece: REFUGIO_MONTES, x: 19, y: 74 },
    // Del refugio salen el paso de los cristales, la Piedra de las Tablas y dos salas.
    { piece: ZONA_PASO, x: 6, y: 38, zone: 'paso-cristales' },
    { piece: PIEDRA_TABLAS, x: 6, y: 52, landmark: 'piedra-tablas' },
    { piece: roomPiece('sala-saltos'), x: 4, y: 86, room: 'sala-saltos' },
    { piece: roomPiece('sala-filas'), x: 40, y: 64, room: 'sala-filas' },
    { piece: ARENA_MONTES, x: 19, y: 2 },
    // Cerca de la cima, la cueva del Eco y otras dos salas.
    { piece: ZONA_ECO, x: 30, y: 20, zone: 'cueva-eco' },
    { piece: roomPiece('sala-pesas'), x: 3, y: 22, room: 'sala-pesas' },
    { piece: roomPiece('sala-tres-cimas'), x: 40, y: 4, room: 'sala-tres-cimas' },
    // Fortaleza de las Tablas (hito 11), entre la Piedra de las Tablas y la cueva del Eco.
    { piece: castlePiece('fortaleza-tablas', 'O'), x: 30, y: 44, castle: 'fortaleza-tablas' },
  ],
  // Barrios (#232): la falda (abajo, con el refugio), el roquedal del medio y la cima nevada.
  districts: [
    { id: 'falda', landscape: 'falda', center: { x: 24, y: 80 }, tallGrass: 0.34, flowers: 0.05, blocked: 0.42, dense: 'tree' },
    { id: 'roquedal', landscape: 'roquedal', center: { x: 24, y: 48 }, tallGrass: 0.28, flowers: 0.02, blocked: 0.46, dense: 'rock' },
    { id: 'cima', landscape: 'cima', center: { x: 24, y: 15 }, tallGrass: 0.26, flowers: 0.0, blocked: 0.46, dense: 'rock' },
  ],
  // Arroyo (#233): baja de la montaña del oeste y cruza la falda hacia el este, por encima del refugio.
  river: { from: { x: 0, y: 70 }, to: { x: 47, y: 68 }, bridges: 2, width: 1 },
  // Tres alturas (#240): la falda abajo, el roquedal encima y la cima, una altura dentro de la otra.
  hills: [
    { id: 'roquedal', center: { x: 24, y: 34 }, radius: { x: 20, y: 25 } },
    { id: 'cima', center: { x: 24, y: 13 }, radius: { x: 16, y: 11 } },
  ],
  // Atajos con sello (#237): las botas de saltos de la Fortaleza de las Tablas cruzan el arroyo por unas
  // piedras (de la región) y la cesta del Palacio del Reparto abre una compuerta en él (de más adelante).
  shortcuts: [
    { id: 'atajo-montes-saltos', barrier: 'water', ford: true },
    { id: 'atajo-montes-compuerta', barrier: 'water' },
  ],
  // Secretos escondidos (#238): el mirador de la cima, el pino hueco de la falda y el túnel del roquedal
  // (en los Montes no hay bosque ni roquedal macizo junto al agua para una cascada).
  hidden: [
    { id: 'escondido-montes-mirador', kind: 'lookout', near: { x: 6, y: 8 } },
    { id: 'escondido-montes-pino', kind: 'hollowTree', near: { x: 38, y: 90 } },
    { id: 'escondido-montes-tunel', kind: 'tunnel', near: { x: 40, y: 40 } },
  ],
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
    { place: 'refugio-montes', dx: 4, dy: 5 },
  ],
  // Borde (#229): montaña alrededor y bosque abajo, por donde se sube desde el Bosque. Al Lago
  // se baja por el este, a la altura del refugio.
  border: {
    north: 'mountain',
    south: 'forest',
    west: 'mountain',
    east: 'mountain',
    entranceTo: 'bosque-decenas',
    exits: [{ side: 'east', at: 79, to: 'lago-reparto' }],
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
  // Hito 13 (#241): 96 × 64 por dentro (12 pantallas), como dice el acta del mapa.
  width: 96,
  height: 64,
  proportions: {
    water: 0.3,
    tree: 0.08,
    tallGrass: 0.2,
    flowers: 0.04,
  },
  entrance: { x: 48, y: 0 },
  places: [
    { piece: MUELLE_LAGO, x: 42, y: 8 },
    // Del muelle salen la cala, el faro y dos salas.
    { piece: ZONA_CALA, x: 12, y: 10, zone: 'cala-compuertas' },
    { piece: FARO_LAGO, x: 74, y: 5, landmark: 'faro-lago' },
    { piece: roomPiece('sala-cestas'), x: 3, y: 30, room: 'sala-cestas' },
    { piece: roomPiece('sala-muelle'), x: 86, y: 26, room: 'sala-muelle' },
    { piece: ARENA_LAGO, x: 48, y: 47 },
    // Cerca del remolino, la gruta de Nácar y otras dos salas.
    { piece: ZONA_GRUTA, x: 26, y: 42, zone: 'gruta-nacar' },
    { piece: roomPiece('sala-redes'), x: 6, y: 57, room: 'sala-redes' },
    { piece: roomPiece('sala-tres-orillas'), x: 84, y: 56, room: 'sala-tres-orillas' },
    // Palacio del Reparto (hito 11), en el agua junto al muelle de Remo, su portero.
    { piece: castlePiece('palacio-reparto', 'A'), x: 60, y: 22, castle: 'palacio-reparto' },
    // Molino de los Trozos (15 dic), en el juncal: un molino de agua junto a la cala de Nácar, su portera.
    { piece: castlePiece('molino-trozos', 'A'), x: 30, y: 16, castle: 'molino-trozos' },
  ],
  // Barrios (#232): la orilla de arriba (muelle y faro), las islas del medio (palacio y
  // remolino), el juncal de la izquierda y la gruta de abajo a la izquierda.
  districts: [
    { id: 'orilla', bridges: true, landscape: 'orilla', center: { x: 52, y: 9 }, size: 1.1, tallGrass: 0.3, flowers: 0.06, blocked: 0.44, dense: 'tree' },
    { id: 'islas', bridges: true, landscape: 'islas', center: { x: 70, y: 42 }, tallGrass: 0.34, flowers: 0.05, blocked: 0.46, dense: 'tree' },
    { id: 'juncal', bridges: true, landscape: 'juncal', center: { x: 15, y: 25 }, tallGrass: 0.4, flowers: 0.02, blocked: 0.46, dense: 'tree' },
    { id: 'gruta', bridges: true, landscape: 'gruta', center: { x: 24, y: 52 }, tallGrass: 0.3, flowers: 0.02, blocked: 0.46, dense: 'rock' },
  ],
  // Río (#233): baja de las montañas del norte junto a la entrada, cruza entre el juncal y las islas y llega al mar del sur.
  river: { from: { x: 38, y: 0 }, to: { x: 36, y: 63 }, bridges: 2 },
  // Atajos con sello (#237): la cesta del Palacio del Reparto abre una compuerta en el lago (de la región).
  // Aún no hay sellos de más adelante: el otro es de antes, los tablones del Sello de la Suma (debate de la parte 3).
  shortcuts: [
    { id: 'atajo-lago-compuerta', barrier: 'water' },
    { id: 'atajo-lago-tablones', barrier: 'water' },
  ],
  // Secretos escondidos (#238): la cascada de las islas, el árbol hueco de la orilla y el túnel de la gruta.
  hidden: [
    { id: 'escondido-lago-cascada', kind: 'waterfall', near: { x: 59, y: 33 } },
    { id: 'escondido-lago-arbol', kind: 'hollowTree', near: { x: 86, y: 12 } },
    { id: 'escondido-lago-tunel', kind: 'tunnel', near: { x: 14, y: 50 } },
  ],
  // Rincones (#254): la hierba sin caminos de abajo en el centro, al sur del remolino, con un corro de piedras.
  nooks: [{ id: 'rincon-lago-piedras', kind: 'stones', near: { x: 58, y: 58 } }],
  // Sitios de la historia lejos de los lugares que el espesado de los barrios no tapa (las anclas de @kalku/content):
  // medallas partidas (#146), secretos y compuertas.
  keep: [
    { place: 'muelle-lago', dx: -17, dy: 6 },
    { entrance: true, dx: 3, dy: 4 },
    { zone: 'cala-compuertas', dx: 3, dy: 6 },
    { place: 'faro-lago', dx: -4, dy: 8 },
    // Las rocas del faro (secreto a la vista, #241).
    { place: 'faro-lago', dx: -3, dy: 6 },
    { place: 'arena-lago', dx: -6, dy: -4 },
    { place: 'arena-lago', dx: 13, dy: -6 },
    { place: 'arena-lago', dx: -2, dy: -4 },
    // Las dos compuertas (piedras del Lago).
    { place: 'muelle-lago', dx: -1, dy: 6 },
    { place: 'muelle-lago', dx: 18, dy: 4 },
  ],
  // Borde (#229): las montañas por donde se baja de los Montes (norte), el mar al sur y al este
  // y bosque al oeste. Por el este sale el camino al Valle del Mercado.
  border: {
    north: 'mountain',
    south: 'sea',
    west: 'forest',
    east: 'sea',
    entranceTo: 'montes-tablas',
    exits: [{ side: 'east', at: 40, to: 'valle-mercado' }],
  },
  wildlife: PRADERA_UNO.wildlife,
};

/**
 * Valle del Mercado: la quinta región (3.º: medida y dinero, 15 dic). Se
 * llega desde el Lago por el oeste. La Plaza de los Toldos con la tienda de
 * Mercè junto a la entrada, la balanza grande en el centro, la Fuente de los
 * Cántaros arriba (cerrada por las cajas de tela), el Castillo del Mercado
 * abajo y el patio de la Tortuga Báscula a la derecha.
 */
export const VALLE_MERCADO: RegionSpec = {
  id: 'valle-mercado',
  seed: 5062,
  width: 96,
  height: 64,
  proportions: {
    water: 0.05,
    tree: 0.12,
    tallGrass: 0.2,
    flowers: 0.06,
  },
  entrance: { x: 0, y: 40 },
  places: [
    { piece: PLAZA_MERCADO, x: 14, y: 30 },
    // De la plaza salen la fuente, la balanza grande y dos salas.
    { piece: ZONA_FUENTE, x: 30, y: 8, zone: 'fuente-cantaros' },
    { piece: BALANZA_MERCADO, x: 34, y: 30, landmark: 'balanza-mercado' },
    { piece: roomPiece('sala-cintas'), x: 4, y: 6, room: 'sala-cintas' },
    { piece: roomPiece('sala-cambio'), x: 4, y: 56, room: 'sala-cambio' },
    { piece: ARENA_MERCADO, x: 78, y: 26 },
    // Cerca del patio de la tortuga, otras dos salas.
    { piece: roomPiece('sala-cantaros'), x: 86, y: 6, room: 'sala-cantaros' },
    { piece: roomPiece('sala-tres-puestos'), x: 86, y: 56, room: 'sala-tres-puestos' },
    // Castillo del Mercado (15 dic): una balanza de dos torres, abajo, entre los bancales y los telares.
    { piece: castlePiece('castillo-mercado', '.'), x: 56, y: 44, castle: 'castillo-mercado' },
  ],
  // Barrios (debate del 15 dic): la Plaza de los Toldos, los bancales de las huertas abajo, la
  // Calle de los Telares a la derecha y la Fuente de los Cántaros arriba.
  districts: [
    { id: 'toldos', landscape: 'prado', center: { x: 24, y: 34 }, size: 1.15, tallGrass: 0.22, flowers: 0.1, blocked: 0.44, dense: 'tree' },
    { id: 'bancales', landscape: 'huerto', center: { x: 26, y: 56 }, tallGrass: 0.24, flowers: 0.04, blocked: 0.46, dense: 'tree', pattern: 'rows' },
    { id: 'telares', landscape: 'bosqueClaro', center: { x: 74, y: 40 }, tallGrass: 0.3, flowers: 0.05, blocked: 0.46, dense: 'tree' },
    { id: 'fuente', landscape: 'arroyo', center: { x: 40, y: 10 }, tallGrass: 0.3, flowers: 0.08, blocked: 0.44, dense: 'tree' },
  ],
  // Río: baja de las montañas del norte, pasa entre la plaza y los telares y sale al mar.
  river: { from: { x: 54, y: 0 }, to: { x: 48, y: 63 }, bridges: 2 },
  // Atajos con sello: la balanza del Castillo del Mercado (de la región) y los tablones (de antes).
  shortcuts: [
    { id: 'atajo-valle-balanza', barrier: 'water' },
    { id: 'atajo-valle-tablones', barrier: 'water' },
  ],
  // Secretos escondidos: el árbol hueco de los telares, la cascada del norte y el túnel de los bancales.
  hidden: [
    { id: 'escondido-valle-arbol', kind: 'hollowTree', near: { x: 70, y: 12 } },
    { id: 'escondido-valle-cascada', kind: 'waterfall', near: { x: 56, y: 4 } },
    { id: 'escondido-valle-tunel', kind: 'tunnel', near: { x: 20, y: 60 } },
  ],
  // Sitios de la historia lejos de los lugares que el espesado de los barrios no tapa (las anclas de @kalku/content).
  keep: [
    { place: 'plaza-mercado', dx: 12, dy: 4 },
    { entrance: true, dx: 3, dy: -4 },
    { place: 'arena-mercado', dx: -6, dy: 8 },
    { place: 'castillo-mercado', dx: 1, dy: 5 },
    // Las dos cajas de tela (balanzas del Valle) y Teo, junto a la balanza grande.
    { zone: 'fuente-cantaros', dx: 3, dy: 6 },
    { place: 'balanza-mercado', dx: 9, dy: 6 },
    { place: 'balanza-mercado', dx: 6, dy: 6 },
    // Medallas partidas.
    { place: 'castillo-mercado', dx: 7, dy: 5 },
    { zone: 'fuente-cantaros', dx: 3, dy: 4 },
    { place: 'plaza-mercado', dx: -1, dy: -3 },
  ],
  // Borde: montañas al norte, el mar al sur, bosque al este; al oeste, el bosque por donde se llega del Lago.
  // Por el este sale el camino a la Costa de los Espejos.
  border: {
    north: 'mountain',
    south: 'sea',
    west: 'forest',
    east: 'forest',
    entranceTo: 'lago-reparto',
    exits: [{ side: 'east', at: 16, to: 'costa-espejos' }],
  },
  wildlife: PRADERA_UNO.wildlife,
};

/**
 * Costa de los Espejos: la sexta región (3.º: geometría, 15 dic). Se llega
 * desde el Valle del Mercado por el oeste. El Puerto del Faro junto a la
 * entrada, el faro grande abajo junto al mar, Las Charcas arriba (cerradas
 * por las rocas), el Castillo de los Espejos en medio y la poza del Cangrejo
 * Ermitaño a la derecha, en el acantilado.
 */
export const COSTA_ESPEJOS: RegionSpec = {
  id: 'costa-espejos',
  seed: 6019,
  width: 96,
  height: 64,
  proportions: {
    water: 0.1,
    tree: 0.08,
    tallGrass: 0.2,
    flowers: 0.04,
  },
  entrance: { x: 0, y: 30 },
  places: [
    { piece: PUERTO_FARO, x: 12, y: 24 },
    // Del puerto salen el faro, Las Charcas y dos salas.
    { piece: FARO_COSTA, x: 28, y: 46, landmark: 'faro-costa' },
    { piece: ZONA_CHARCAS, x: 60, y: 8, zone: 'charcas-espejo' },
    { piece: roomPiece('sala-baldosas'), x: 4, y: 6, room: 'sala-baldosas' },
    { piece: roomPiece('sala-velas'), x: 4, y: 56, room: 'sala-velas' },
    { piece: ARENA_COSTA, x: 78, y: 32 },
    // Cerca de la poza del cangrejo, otras dos salas.
    { piece: roomPiece('sala-caracolas'), x: 86, y: 6, room: 'sala-caracolas' },
    { piece: roomPiece('sala-mareas'), x: 86, y: 56, room: 'sala-mareas' },
    // Castillo de los Espejos (15 dic): dos alas iguales, en medio de la costa.
    { piece: castlePiece('castillo-espejos', '.'), x: 48, y: 36, castle: 'castillo-espejos' },
  ],
  // Barrios (debate del 15 dic): el Puerto del Faro, las Dunas de Baldosas arriba, Las Charcas
  // arriba a la derecha y el Acantilado de los Prismas abajo a la derecha.
  districts: [
    { id: 'puerto', landscape: 'orilla', center: { x: 22, y: 34 }, size: 1.15, tallGrass: 0.24, flowers: 0.06, blocked: 0.44, dense: 'tree' },
    { id: 'dunas', landscape: 'prado', center: { x: 34, y: 12 }, tallGrass: 0.24, flowers: 0.04, blocked: 0.44, dense: 'tree' },
    { id: 'charcas', landscape: 'islas', center: { x: 66, y: 14 }, tallGrass: 0.3, flowers: 0.04, blocked: 0.46, dense: 'tree' },
    { id: 'acantilado', landscape: 'roquedal', center: { x: 72, y: 48 }, tallGrass: 0.28, flowers: 0.02, blocked: 0.46, dense: 'rock' },
  ],
  // Río: baja del bosque del norte, pasa entre las dunas y Las Charcas y llega al mar.
  river: { from: { x: 46, y: 0 }, to: { x: 42, y: 63 }, bridges: 2 },
  // Atajos con sello: las formas del Castillo de los Espejos (de la región) y la balanza (de antes).
  shortcuts: [
    { id: 'atajo-costa-formas', barrier: 'water' },
    { id: 'atajo-costa-balanza', barrier: 'water' },
  ],
  // Secretos escondidos: el árbol hueco de las dunas, la cascada del norte y el túnel del acantilado.
  hidden: [
    { id: 'escondido-costa-arbol', kind: 'hollowTree', near: { x: 24, y: 8 } },
    { id: 'escondido-costa-cascada', kind: 'waterfall', near: { x: 48, y: 4 } },
    { id: 'escondido-costa-tunel', kind: 'tunnel', near: { x: 66, y: 58 } },
  ],
  // Sitios de la historia lejos de los lugares que el espesado de los barrios no tapa (las anclas de @kalku/content).
  keep: [
    { place: 'puerto-faro', dx: 12, dy: 4 },
    { entrance: true, dx: 3, dy: -4 },
    { place: 'arena-costa', dx: -4, dy: 6 },
    { place: 'castillo-espejos', dx: 1, dy: 5 },
    // Las dos losas rotas (Sello de las Formas) y Nerea, entre el castillo y las charcas.
    { zone: 'charcas-espejo', dx: 3, dy: 6 },
    { place: 'castillo-espejos', dx: 10, dy: -1 },
    { place: 'castillo-espejos', dx: 9, dy: 4 },
    // Medallas partidas.
    { place: 'castillo-espejos', dx: 7, dy: 5 },
    { zone: 'charcas-espejo', dx: 4, dy: 4 },
    { place: 'puerto-faro', dx: -1, dy: -3 },
  ],
  // Borde: bosque al norte y al oeste (por donde se llega del Valle), el mar al sur y al este.
  border: {
    north: 'forest',
    south: 'sea',
    west: 'forest',
    east: 'sea',
    entranceTo: 'valle-mercado',
    exits: [{ side: 'north', at: 72, to: 'cumbres-viento' }],
  },
  wildlife: PRADERA_UNO.wildlife,
};

/** Todas las regiones, en orden de currículo. */
/**
 * Cumbres del Viento (Observatorio de las Nubes, 15 dic): la séptima región, los datos. Se sube
 * desde la Costa de los Espejos, por el norte del Acantilado de los Prismas. Mediana y barata:
 * reutiliza la cima de los Montes con una sola altura. Debate de cuatro:
 * /mnt/project-files/observatorio-nubes/debate/conclusiones.md.
 */
export const CUMBRES_VIENTO: RegionSpec = {
  id: 'cumbres-viento',
  seed: 7009,
  width: 64,
  height: 64,
  proportions: {
    water: 0.04,
    tree: 0.08,
    rock: 0.12,
    tallGrass: 0.2,
    flowers: 0.03,
  },
  entrance: { x: 32, y: 63 },
  places: [
    { piece: REFUGIO_CUMBRES, x: 26, y: 46 },
    // Del refugio salen la veleta, el Collado de las Cometas y dos salas.
    { piece: VELETA_CUMBRES, x: 8, y: 36, landmark: 'veleta-cumbres' },
    { piece: ZONA_COLLADO, x: 46, y: 30, zone: 'collado-cometas' },
    { piece: roomPiece('sala-recuento'), x: 6, y: 55, room: 'sala-recuento' },
    { piece: roomPiece('sala-encuesta'), x: 56, y: 54, room: 'sala-encuesta' },
    { piece: ARENA_CUMBRES, x: 27, y: 2 },
    // Arriba, junto a la cima, otras dos salas.
    { piece: roomPiece('sala-veleta'), x: 4, y: 6, room: 'sala-veleta' },
    { piece: roomPiece('sala-suerte'), x: 54, y: 7, room: 'sala-suerte' },
    // Observatorio de las Nubes (15 dic): torres como las barras de un gráfico, en medio de las cumbres.
    { piece: castlePiece('observatorio-nubes', '.'), x: 24, y: 22, castle: 'observatorio-nubes' },
  ],
  // Barrios (debate del 15 dic): los Pastos Altos abajo, el Refugio de Bolita, el Collado de las
  // Cometas a la derecha y la Cima del Observatorio arriba.
  districts: [
    { id: 'pastos', landscape: 'prado', center: { x: 14, y: 52 }, tallGrass: 0.3, flowers: 0.05, blocked: 0.42, dense: 'tree' },
    { id: 'refugio', landscape: 'falda', center: { x: 34, y: 44 }, tallGrass: 0.26, flowers: 0.04, blocked: 0.42, dense: 'tree' },
    { id: 'collado', landscape: 'roquedal', center: { x: 52, y: 30 }, tallGrass: 0.26, flowers: 0.02, blocked: 0.46, dense: 'rock' },
    { id: 'cima', landscape: 'cima', center: { x: 30, y: 12 }, tallGrass: 0.24, flowers: 0.0, blocked: 0.46, dense: 'rock' },
  ],
  // Arroyo: baja de la montaña del oeste y cruza los pastos hacia el este.
  river: { from: { x: 0, y: 40 }, to: { x: 63, y: 42 }, bridges: 2, width: 1 },
  // Una sola altura: la cima, con el observatorio y la poza del Nubarrón.
  hills: [{ id: 'cima', center: { x: 32, y: 16 }, radius: { x: 22, y: 14 } }],
  // Atajos con sello: el viento del Observatorio (de la región) y las baldosas del espejo (de antes).
  shortcuts: [
    { id: 'atajo-cumbres-viento', barrier: 'water' },
    { id: 'atajo-cumbres-baldosas', barrier: 'water' },
  ],
  // Secretos escondidos: el mirador de la cima, el pino hueco de los pastos y el túnel del collado.
  hidden: [
    { id: 'escondido-cumbres-mirador', kind: 'lookout', near: { x: 46, y: 6 } },
    { id: 'escondido-cumbres-pino', kind: 'hollowTree', near: { x: 6, y: 46 } },
    { id: 'escondido-cumbres-tunel', kind: 'tunnel', near: { x: 58, y: 20 } },
  ],
  // Sitios de la historia lejos de los lugares que el espesado de los barrios no tapa (las anclas de @kalku/content).
  keep: [
    // Medallas partidas.
    { place: 'refugio-cumbres', dx: -2, dy: -3 },
    { entrance: true, dx: -6, dy: -2 },
    { place: 'observatorio-nubes', dx: 1, dy: 5 },
    { place: 'observatorio-nubes', dx: 7, dy: 5 },
    { place: 'veleta-cumbres', dx: -2, dy: 2 },
    { place: 'arena-cumbres', dx: 12, dy: 4 },
    // El secreto de la veleta y los dos bancos de niebla (Sello de los Datos).
    { place: 'observatorio-nubes', dx: -3, dy: 3 },
    { place: 'observatorio-nubes', dx: 13, dy: 6 },
    { zone: 'collado-cometas', dx: 3, dy: 6 },
  ],
  // Borde: montaña alrededor y bosque abajo, por donde se sube desde la Costa.
  border: {
    north: 'mountain',
    south: 'forest',
    west: 'mountain',
    east: 'mountain',
    entranceTo: 'costa-espejos',
    exits: [],
  },
  wildlife: PRADERA_UNO.wildlife,
};

export const REGIONS: readonly RegionSpec[] = [PRADERA_UNO, BOSQUE_DECENAS, MONTES_TABLAS, LAGO_REPARTO, VALLE_MERCADO, COSTA_ESPEJOS, CUMBRES_VIENTO];

/** El mapa de una región por su id; si no existe, Pradera Uno. */
export function regionSpec(id: string | undefined): RegionSpec {
  return REGIONS.find((r) => r.id === id) ?? PRADERA_UNO;
}
