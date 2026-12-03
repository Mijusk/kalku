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
  width: 60,
  height: 40,
  proportions: {
    water: 0.08,
    tree: 0.15,
    tallGrass: 0.2,
    flowers: 0.05,
  },
  entrance: { x: 0, y: 20 },
  places: [
    { piece: PUEBLO_PRADERA, x: 22, y: 6 },
    { piece: ARENA_PRADERA, x: 50, y: 26 },
    // Zonas cerradas: las abre la historia (`opensZone`, @kalku/content). Dos llevan castillo (hito 11):
    // la isla del Castillo de las Sumas, detrás del puente, y la Torre de las Restas, detrás de las zarzas.
    { piece: ZONA_PUENTE, x: 6, y: 28, zone: 'puente-roto', castle: 'castillo-sumas' },
    { piece: ZONA_CUEVA, x: 42, y: 8, zone: 'cueva' },
    { piece: ZONA_ZARZAS, x: 50, y: 13, zone: 'muralla-zarzas', castle: 'torre-restas' },
    // Salas de una idea (#118): ids en `ROOMS`, @kalku/content. Una en cada rincón del mapa.
    { piece: roomPiece('sala-tablones'), x: 15, y: 2, room: 'sala-tablones' },
    { piece: roomPiece('sala-balanza'), x: 52, y: 2, room: 'sala-balanza' },
    { piece: roomPiece('sala-rana'), x: 12, y: 22, room: 'sala-rana' },
    { piece: roomPiece('sala-tres-pruebas'), x: 38, y: 22, room: 'sala-tres-pruebas' },
    // Gran hito (#120): la torre del reloj, en el centro, se ve desde casi todo el mapa.
    { piece: TORRE_RELOJ, x: 26, y: 15, landmark: 'torre-reloj' },
  ],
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
  wildlife: PRADERA_UNO.wildlife,
};

/** Todas las regiones, en orden de currículo. */
export const REGIONS: readonly RegionSpec[] = [PRADERA_UNO, BOSQUE_DECENAS, MONTES_TABLAS, LAGO_REPARTO];

/** El mapa de una región por su id; si no existe, Pradera Uno. */
export function regionSpec(id: string | undefined): RegionSpec {
  return REGIONS.find((r) => r.id === id) ?? PRADERA_UNO;
}
