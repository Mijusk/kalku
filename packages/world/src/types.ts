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
  | 'landmark'
  /** Cara de un barranco (#234): el borde de lo alto. No se pisa. */
  | 'cliff'
  /** Escalera de un barranco (#234): se pisa y une lo bajo con lo alto. */
  | 'stairs'
  /** Vado del río (#233): piedras planas para cruzar el agua. Se pisa. */
  | 'ford';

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
 * Paisaje de un barrio (#232): decide su mezcla de casillas y, en
 * `@kalku/art`, la forma de sus árboles, sus adornos y sus colores.
 */
export type Landscape =
  | 'prado'
  | 'huerto'
  | 'colina'
  | 'bosqueClaro'
  | 'bosqueEspeso'
  | 'arroyo'
  | 'falda'
  | 'roquedal'
  | 'cima'
  | 'orilla'
  | 'islas'
  | 'juncal'
  | 'gruta';

/**
 * Un barrio de la región (#232), como datos: dónde está su centro y qué
 * paisaje tiene. Cada casilla es del barrio con el centro más cercano (con
 * un borde irregular hecho con ruido). El terreno de la región se genera
 * igual que siempre y luego cada barrio cambia su mezcla: cuánta hierba alta
 * y cuántas flores hay en lo que se pisa y cuánto ocupa lo que no se pisa.
 */
export interface DistrictSpec {
  /** Id del barrio dentro de la región (su nombre en es/ca está en `@kalku/content`). */
  readonly id: string;
  readonly landscape: Landscape;
  /** Centro del barrio, en casillas de la parte de dentro (como los lugares). */
  readonly center: Point;
  /** Lo grande que sale frente a los demás (1 = igual; 1,3 = algo más grande). */
  readonly size?: number;
  /** Parte de lo que se pisa (sin camino) que es hierba alta (0–1). */
  readonly tallGrass: number;
  /** Parte de lo que se pisa (sin camino) que son flores (0–1). */
  readonly flowers: number;
  /**
   * Parte del barrio que no se pisa al final (árboles, rocas, agua…), 0–1.
   * Si el terreno deja menos, se espesa con `dense` lejos de caminos y lugares;
   * si deja más, se queda como está.
   */
  readonly blocked: number;
  /** Con qué se espesa: bosque o rocas. */
  readonly dense: 'tree' | 'rock';
  /** `rows`: lo espeso va en filas con pasillos entre ellas (los huertos). Sin él, en manchas. */
  readonly pattern?: 'rows';
  /** true si las vueltas del camino pueden cruzar el agua con pasarelas (el Lago, #166). */
  readonly bridges?: boolean;
}

/**
 * El río de una región (#233), como datos: dónde nace y dónde desemboca, en
 * casillas de la parte de dentro (en su borde). El código lo traza con ruido
 * para que serpentee, sin pasar por los lugares ni por lo alto, y lo alarga
 * por el borde natural hasta el final del mapa. Los puentes salen donde los
 * caminos lo cruzan (y, si faltan, donde más lejos quedan de los otros); el
 * vado, en el trozo más largo sin puente.
 */
export interface RiverSpec {
  readonly from: Point;
  readonly to: Point;
  /** Puentes que tiene que haber como mínimo (2 o 3). */
  readonly bridges: number;
  /** Ancho en casillas: 2 un río, 1 un arroyo (los Montes). Por defecto, 2. */
  readonly width?: 1 | 2;
}

/**
 * Una altura de la región (#234): un trozo más alto que lo de alrededor, con
 * el borde (el barranco) que no se pisa y escaleras para subir. Es una mancha
 * redondeada con ruido alrededor de `center`, en casillas de la parte de dentro.
 * Una altura dentro de otra sube otro nivel (los Montes, más adelante).
 */
export interface HillSpec {
  readonly id: string;
  readonly center: Point;
  /** Medio ancho y medio alto de la mancha, en casillas. */
  readonly radius: Point;
}

/** Lo que cruza un atajo con sello (#237): el río o un lago, un barranco, una fila de árboles o de rocas. */
export type ShortcutBarrier = 'water' | 'cliff' | 'trees' | 'rocks';

/**
 * Un atajo con sello (#237), como datos: qué cruza y entre qué dos lugares
 * (por su id: se va a su puerta si tiene, como una sala o un castillo, o a su
 * enlace). El código busca el paso corto que más acorta ese viaje. Lo que lo
 * abre (el poder de qué sello) está en `@kalku/content`.
 */
export interface ShortcutSpec {
  readonly id: string;
  readonly barrier: ShortcutBarrier;
  /** Sobre el agua, piedras de saltar (las botas) en vez de un puente. */
  readonly ford?: boolean;
  /** El sitio de un lado (id de un lugar, `post:<barrio>` o `entrance`). Sin él, la pareja de sitios a la que más acorta el viaje. */
  readonly from?: string;
  /** El sitio del otro lado. */
  readonly to?: string;
}

/** Un atajo ya colocado: sus casillas (cerradas hasta que se abre) y las dos casillas de sus puntas. */
export interface PlacedShortcut {
  readonly id: string;
  readonly barrier: ShortcutBarrier;
  /** En qué se convierten sus casillas al abrirlo. */
  readonly opensTo: 'path' | 'ford' | 'stairs';
  readonly cells: readonly Point[];
  /** Las dos casillas que se pisan a un lado y a otro (allí se usa el poder del sello). */
  readonly ends: readonly [Point, Point];
  /** Árboles o rocas que se quitaron al generar el mapa para llegar a sus puntas (ya son hierba). */
  readonly landing: readonly Point[];
  /** Los dos sitios que une: su id (lugar, `post:<barrio>` o `entrance`) y su casilla (en coordenadas del mapa). */
  readonly fromPlace: string;
  readonly toPlace: string;
  readonly from: Point;
  readonly to: Point;
  /** Casillas andando entre los dos sitios: sin el atajo y con él abierto. */
  readonly walk: number;
  readonly walkOpen: number;
}

/** Clase de secreto escondido (#238). */
export type HiddenKind = 'tunnel' | 'lookout' | 'waterfall' | 'hollowTree';

/** Un secreto escondido (#238), como datos: su clase y cerca de dónde se busca (en casillas de la parte de dentro). */
export interface HiddenSpec {
  readonly id: string;
  readonly kind: HiddenKind;
  readonly near: Point;
}

/** Un secreto escondido ya colocado (ya tallado en el mapa). */
export interface PlacedHidden {
  readonly id: string;
  readonly kind: HiddenKind;
  /** Por dónde se entra: la casilla disfrazada (árbol hueco, matorral, cascada) o las dos bocas del túnel. */
  readonly passage: readonly Point[];
  /** Lo que parece el paso antes de encontrarlo (para dibujarlo en la pantalla de mapa). */
  readonly disguise: TileKind;
  /** Las casillas del claro escondido (vacío en un túnel). */
  readonly pocket: readonly Point[];
  /** El cofre del claro (no en un túnel). */
  readonly chest?: Point;
  /** La casilla que se pisa delante de cada paso (en el túnel, donde se sale por la otra boca). */
  readonly exits: readonly Point[];
}

/**
 * Cómo es un rincón (#254): un claro con una charca (`pond`), lleno de flores
 * (`meadow`) o con un corro de piedras (`stones`, para la hierba abierta, donde
 * un claro no se notaría). Siempre con una chispita dentro (la pone `@kalku/content`).
 */
export type NookKind = 'pond' | 'meadow' | 'stones';

/** Un rincón que pide la región: lo más cerca posible de `near` (casillas de la parte de dentro). */
export interface NookSpec {
  readonly id: string;
  readonly kind: NookKind;
  readonly near: Point;
}

/** Un rincón ya colocado: su claro y el sendero que lo une al camino. */
export interface PlacedNook {
  readonly id: string;
  readonly kind: NookKind;
  /** Centro del claro. */
  readonly center: Point;
  /** Casillas del claro que se pisan (sin la charca ni las piedras). */
  readonly cells: readonly Point[];
  /** El sendero nuevo, del camino al claro (casillas de camino). */
  readonly trail: readonly Point[];
}

/** Un sitio que no se tapa (ver `RegionSpec.keep`): un lugar, una zona, la puerta de una zona o la entrada, más el desplazamiento. */
export interface KeepSpot {
  readonly place?: string;
  readonly zone?: string;
  readonly gate?: string;
  readonly entrance?: boolean;
  readonly dx: number;
  readonly dy: number;
}

/** Lado del mapa. */
export type Side = 'north' | 'south' | 'east' | 'west';

/** De qué está hecho el borde natural de un lado (#229): no se pisa. */
export type BorderKind = 'forest' | 'sea' | 'mountain';

/** Una salida por el borde hacia otra región (#229). */
export interface ExitSpec {
  readonly side: Side;
  /** Casilla del lado (columna en norte y sur, fila en este y oeste), en la parte de dentro. */
  readonly at: number;
  /** Id de la región a la que se va. */
  readonly to: string;
}

/**
 * Borde natural del mapa (#229): un marco de `BORDER_TILES` casillas
 * alrededor de la parte de dentro, con mar, bosque espeso o montaña. Solo se
 * cruza por la entrada y por las salidas, como caminos que se van del mapa.
 */
export interface BorderSpec {
  readonly north: BorderKind;
  readonly south: BorderKind;
  readonly east: BorderKind;
  readonly west: BorderKind;
  /** Región a la que lleva el camino de la entrada (la de antes), si lleva a alguna. */
  readonly entranceTo?: string;
  readonly exits: readonly ExitSpec[];
}

/** Un camino que se va del mapa por el borde, ya trazado. */
export interface MapExit {
  readonly side: Side;
  /** Región a la que lleva (sin ella, no lleva a ninguna: el camino de casa en Pradera Uno). */
  readonly to?: string;
  /** true si es el camino de la entrada. */
  readonly entrance: boolean;
  /** Casilla de la parte de dentro donde empieza (en la entrada, la entrada). */
  readonly start: Point;
  /** Casillas del camino por el borde, de dentro hacia fuera; la última toca el borde del mapa. */
  readonly corridor: readonly Point[];
}

/** Un barrio ya colocado en el mapa. */
export interface PlacedDistrict {
  readonly id: string;
  readonly landscape: Landscape;
  /** Centro, en coordenadas del mapa. */
  readonly center: Point;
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
  /** Barrios (#232). Sin barrios, la región es un solo paisaje: la pradera. */
  readonly districts?: readonly DistrictSpec[];
  /**
   * Sitios de la historia lejos de los lugares (medallas, secretos…) que el
   * espesado de los barrios no puede tapar: se quedan pisables y se llega a
   * ellos. Se escriben como las anclas de `@kalku/content`: respecto a la
   * esquina de un lugar, de una zona, a la puerta de una zona o a la entrada.
   */
  readonly keep?: readonly KeepSpot[];
  /**
   * Borde natural (#229). Con borde, el mapa mide `BORDER_TILES` casillas más
   * por cada lado y la entrada, los lugares y los barrios se escriben en
   * casillas de la parte de dentro (sin contar el borde).
   */
  readonly border?: BorderSpec;
  /** Río con puentes y vado (#233). */
  readonly river?: RiverSpec;
  /** Alturas con barrancos y escaleras (#234). */
  readonly hills?: readonly HillSpec[];
  /** Atajos con sello (#237): dos por región. */
  readonly shortcuts?: readonly ShortcutSpec[];
  /** Secretos escondidos (#238): tres por región. */
  readonly hidden?: readonly HiddenSpec[];
  /** Rincones (#254): un claro al final de un sendero corto donde el mapa se quedaba vacío. */
  readonly nooks?: readonly NookSpec[];
}

/**
 * Criaturas visibles de una región (en la hierba alta). Todos los tiempos
 * son en milisegundos.
 */
export interface WildlifeSpec {
  /** Máximo de criaturas a la vez en el mapa. */
  readonly max: number;
  /** Máximo de criaturas a la vez en un mismo barrio (#242). Sin él, sin tope por barrio. */
  readonly perDistrict?: number;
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

/** Un rectángulo de casillas: esquina de arriba a la izquierda y tamaño. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Mapa de una región con su entrada y sus lugares. */
export interface RegionMap extends WorldMap {
  readonly entrance: Point;
  readonly places: readonly PlacedPiece[];
  /** La parte de dentro (sin el borde natural), en coordenadas del mapa. Sin borde, no está. */
  readonly interior?: Rect;
  /** Caminos que salen del mapa por el borde: la entrada y las salidas a otras regiones. */
  readonly exits?: readonly MapExit[];
  /** Barrios de la región, en el orden de los datos. */
  readonly districts?: readonly PlacedDistrict[];
  /** Barrio de cada casilla (índice en `districts`), por filas. El borde va con el barrio más cercano. */
  readonly districtOf?: readonly number[];
  /** El río ya trazado (#233). */
  readonly river?: PlacedRiver;
  /** Altura de cada casilla (0 = lo bajo), por filas (#234). Sin alturas, no está. */
  readonly levels?: readonly number[];
  /** Escaleras de los barrancos (#234). */
  readonly stairs?: readonly PlacedStairs[];
  /** Postas de Uni (#235): una por barrio. */
  readonly posts?: readonly MapPost[];
  /** Atajos con sello (#237), cerrados: se abren con `openShortcut`. */
  readonly shortcuts?: readonly PlacedShortcut[];
  /** Secretos escondidos (#238). */
  readonly hidden?: readonly PlacedHidden[];
  /** Rincones (#254). */
  readonly nooks?: readonly PlacedNook[];
}

/** El río ya trazado (#233). */
export interface PlacedRiver {
  /** Casillas del río (agua, puentes y vado), de la fuente a la desembocadura. */
  readonly cells: readonly Point[];
  /** Cada puente: sus casillas de camino sobre el agua, de una orilla a la otra. */
  readonly bridges: readonly (readonly Point[])[];
  /** Casillas del vado (piedras), de una orilla a la otra. */
  readonly ford: readonly Point[];
}

/** Una escalera de un barranco (#234). */
export interface PlacedStairs {
  /** Id de la altura (`HillSpec.id`). */
  readonly hill: string;
  readonly at: Point;
  /** Hacia dónde se baja: allí está lo bajo. */
  readonly down: Side;
}

/** Una posta de Uni (#235): se enciende al pisarla y desde la pantalla de mapa se viaja a ella. */
export interface MapPost {
  /** Id del barrio en el que está (una por barrio). */
  readonly district: string;
  readonly at: Point;
}
