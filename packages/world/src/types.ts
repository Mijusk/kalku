/**
 * Tipos de casilla del mapa.
 * `house`, `shop`, `boss`, `gate` (puerta de una zona cerrada), `chest` (cofre)
 * y `landmark` (el gran hito de la región: torre, árbol gigante…) solo salen
 * de piezas escritas a mano (pueblo, arena).
 */
export type TileKind =
  | 'grass'
  | 'tallGrass'
  | 'tree'
  /** Roca grande de los Montes: no se pisa, como un árbol. */
  | 'rock'
  | 'water'
  | 'path'
  | 'flowers'
  | 'house'
  | 'shop'
  | 'boss'
  | 'gate'
  | 'chest'
  | 'landmark';

/** Casillas que una región reparte por proporción. La hierba es lo que sobra. */
export type FeatureKind = 'water' | 'tree' | 'rock' | 'tallGrass' | 'flowers';

/** Qué parte del mapa ocupa cada tipo (0–1). Las rocas solo las piden algunas regiones (los Montes). */
export type Proportions = Readonly<Record<Exclude<FeatureKind, 'rock'>, number>> & { readonly rock?: number };

/** Una casilla del mapa: columna x, fila y, empezando en 0 arriba a la izquierda. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Un mapa ya generado. Las casillas van por filas: índice = y * width + x. */
export interface WorldMap {
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly TileKind[];
}

/**
 * Terreno de una región como datos: tamaño y qué parte del mapa ocupa
 * cada tipo de casilla (0–1). Lo que no se reparte queda como hierba.
 */
export interface TerrainSpec {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly proportions: Proportions;
}

/**
 * Un lugar hecho a mano, escrito como texto: una fila por string y una
 * letra por casilla (ver `PIECE_LEGEND`). `link` es la casilla de la pieza
 * por la que entra y sale el camino: tiene que estar en el borde y ser
 * transitable.
 */
export interface PieceSpec {
  readonly id: string;
  readonly rows: readonly string[];
  readonly link: Point;
}

/** Una pieza colocada en la región, con su esquina de arriba a la izquierda en (x, y). */
export interface PlaceSpec {
  readonly piece: PieceSpec;
  /**
   * Id de la zona (ver `ZONES` en `@kalku/content`) si el lugar es una zona
   * cerrada. Una zona no está en el camino principal: se llega a ella con
   * un ramal desde el lugar anterior que no sea zona (o desde la entrada).
   */
  readonly zone?: string;
  /**
   * Id de la sala de una idea (ver `ROOMS` en `@kalku/content`) si el lugar
   * es una sala. Como las zonas, sale en ramal y no está en el camino principal.
   */
  readonly room?: string;
  /**
   * Id del gran hito de la región (`torre-reloj`, `arbol-gigante`): se ve de
   * lejos y no se pisa. Sale en ramal, como las zonas y las salas.
   */
  readonly landmark?: string;
  /**
   * Id del castillo (ver `CASTLES` en `@kalku/content`, hito 11) si el lugar
   * lleva uno: su fachada son las casillas `M` y su puerta, la `R`. Puede ser
   * también una zona (el castillo de la isla, detrás del puente). Sale en ramal.
   */
  readonly castle?: string;
  readonly x: number;
  readonly y: number;
}

/**
 * Región completa: terreno, entrada (en el borde del mapa) y lugares.
 * El camino va de la entrada al primer lugar, del primero al segundo… en
 * el orden de `places`. En Pradera Uno: entrada → pueblo → jefe.
 */
export interface RegionSpec extends TerrainSpec {
  /** Semilla fija del mapa: todos los niños ven el mismo. */
  readonly seed: number;
  readonly entrance: Point;
  readonly places: readonly PlaceSpec[];
  readonly wildlife: WildlifeSpec;
}

/**
 * Criaturas visibles de una región (en la hierba alta). Todos los tiempos
 * son en milisegundos.
 */
export interface WildlifeSpec {
  /** Máximo de criaturas a la vez en el mapa. */
  readonly max: number;
  /** Cada cuánto da un paso una criatura (andan despacio). */
  readonly moveEveryMs: number;
  /** Lo que tarda en salir otra después de un combate. */
  readonly respawnMs: number;
  /** Margen tras volver de un combate en el que no empieza otro. */
  readonly graceMs: number;
  /** Distancia mínima (en casillas, en cruz) al personaje para aparecer. */
  readonly minSpawnDistance: number;
}

/** Un lugar ya colocado en el mapa, con su enlace en coordenadas del mapa. */
export interface PlacedPiece {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly link: Point;
  /** Id de la zona, si el lugar es una zona cerrada. */
  readonly zone?: string;
  /** Casilla de la puerta (`G`) de la pieza, en coordenadas del mapa. */
  readonly gate?: Point;
  /** Casilla del cofre (`K`) de la pieza, en coordenadas del mapa. */
  readonly chest?: Point;
  /** Id de la sala, si el lugar es una sala de una idea. */
  readonly room?: string;
  /** Casilla de la entrada de la sala (`R`), en coordenadas del mapa. */
  readonly door?: Point;
  /** Id del gran hito, si el lugar lo es. */
  readonly landmark?: string;
  /** Id del castillo, si el lugar lleva uno (su puerta es `door`). */
  readonly castle?: string;
}

/** Mapa de una región con su entrada y sus lugares. */
export interface RegionMap extends WorldMap {
  readonly entrance: Point;
  readonly places: readonly PlacedPiece[];
}
