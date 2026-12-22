import type { MapSpriteId } from '@kalku/art';
import type { Localized } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import * as bosque from './bosqueDecenas.js';
import * as lago from './lagoReparto.js';
import * as montes from './montesTablas.js';
import * as pradera from './praderaUno.js';
import * as valle from './valleMercado.js';
import * as costa from './costaEspejos.js';
import * as cumbres from './cumbresViento.js';
import type { CharacterId, SceneId } from './scenes.js';
import type { ChapterInfo, StepId, StoryStep, ToolId } from './story.js';

/**
 * Dónde se pone algo de la historia en el mapa de la región, en casillas:
 * relativo a la esquina de un lugar (`place`, por id), a la esquina de una
 * zona (`zone`), a la puerta de una zona (`gate`) o a la entrada del mapa
 * (`entrance`). Solo uno de ellos.
 */
export interface Anchor {
  place?: string;
  zone?: string;
  gate?: string;
  entrance?: boolean;
  dx: number;
  dy: number;
}

/** El jefe de la región: quién es, cómo se dibuja y en qué se convierte al final. */
export interface BossInfo {
  character: CharacterId;
  sprite: MapSpriteId;
  /** Dibujo tras vencerle (Borroncito, Ovillo). */
  becomes: MapSpriteId;
  /** Diálogo al acercarse. */
  appears: SceneId;
  /** Diálogo al pasar a la segunda fase. */
  shrinks: SceneId;
  /**
   * Escudo antes del combate (#141, #168): hay que hacer `parts` veces el
   * puzle de la herramienta de la región (piedras de saltos en los Montes,
   * compuertas en el Lago). Va aparte del combate y lo hecho se guarda.
   */
  shield?: { parts: number; intro: SceneId; crack: SceneId };
}

/** Cartel del camino a otra región. Solo se ve cuando esa región está abierta. */
export interface RegionPath extends Anchor {
  to: string;
}

/**
 * La historia de una región como datos (docs/JUEGO-SIN-FIN.md §2): sus
 * capítulos, pasos y dónde viven personajes y objetivos en su mapa.
 * Añadir una región es escribir otro objeto así y añadirlo a `REGION_STORIES`.
 */
export interface RegionStory {
  /** Mismo id que la región del mapa en `@kalku/world`. */
  id: string;
  name: Localized;
  chapters: readonly ChapterInfo[];
  steps: readonly StoryStep[];
  /**
   * Personajes del mapa. `afterEnd`: solo aparece al terminar la historia
   * (Borroncito); `from`: aparece desde ese paso (Trufa, al liberarla);
   * `later`: se cambia de sitio desde ese paso (Lina va a la puerta de la torre).
   */
  npcs: Partial<Record<CharacterId, Anchor & { afterEnd?: boolean; from?: StepId; later?: Anchor & { from: StepId } }>>;
  /**
   * Los Tachones de la banda del Borrón (#202): se ven junto al obstáculo
   * mientras la historia está en ese paso y huyen al resolverlo.
   */
  tachones?: readonly (Anchor & { step: StepId; sprite: MapSpriteId })[];
  /** Lo que hay que encender en los pasos `crystals` (en orden). */
  lights: readonly Anchor[];
  /** Dibujo de las luces apagadas y encendidas (cristales, farolillos). */
  lightSprites: { off: MapSpriteId; on: MapSpriteId };
  /** Sitios del paso `stones`, en orden: saltos de piedra que se suben con las botas (#140) o compuertas que se abren con la cesta (#167). */
  stoneSpots?: readonly Anchor[];
  /** Herramienta de `stoneSpots` y del escudo del jefe: las botas (si no se dice) o la cesta del reparto. */
  tool?: ToolId;
  /** Zona oscura que se ilumina al encender `lights` (en casillas). */
  shade?: Anchor & { width: number; height: number };
  /** Guardián de los acertijos (pasos `riddles` y encargos de acertijos) y su presentación. */
  riddler?: { npc: CharacterId; intro: SceneId };
  /** Criatura del primer rescate guiado (solo si la región tiene ese paso). */
  firstCreature?: string;
  boss: BossInfo;
  /** Diálogo al llegar por primera vez. */
  arrival?: SceneId;
  /** Lo que dice Uni al terminar la historia de la región. */
  afterEnding: SceneId;
  /** Caminos a otras regiones. */
  paths: readonly RegionPath[];
  /** Región que se abre al terminar esta. */
  next?: string;
}

export const PRADERA_UNO_STORY: RegionStory = {
  id: 'pradera-uno',
  name: { es: 'Pradera Uno', ca: 'Prada de l’U' },
  chapters: pradera.CHAPTERS,
  steps: pradera.STORY,
  npcs: {
    // Al principio, a 5 pasos por el camino de donde aparece el niño (un giro, sin hierba alta): se anda hasta ella antes de entrenar (paquete 2,
    // 22 dic 2026). Desde el primer rescate, en su sitio del pueblo.
    tecla: { entrance: true, dx: 1, dy: 5, later: { place: 'pueblo-pradera', dx: 6, dy: 4, from: 'first-rescue' } },
    bruno: { gate: 'puente-roto', dx: 1, dy: 1 },
    // Lina espera en su cueva y, tras las zarzas, en la puerta de la Torre de las Restas.
    lina: { gate: 'cueva', dx: 1, dy: 1, later: { zone: 'muralla-zarzas', dx: 5, dy: 6, from: 'lina-tower' } },
    // Pedrolo, portero del Castillo de las Sumas, en la isla junto a la puerta.
    pedrolo: { zone: 'puente-roto', dx: 6, dy: 6 },
    // Trufa aparece al liberarla, junto a la muralla de zarzas.
    trufa: { gate: 'muralla-zarzas', dx: 1, dy: 1, from: 'brambles' },
    borroncito: { place: 'pueblo-pradera', dx: 4, dy: 4, afterEnd: true },
  },
  // Los Tachones, junto a cada obstáculo mientras toca (#202): huyen al resolverlo.
  tachones: [
    { gate: 'puente-roto', dx: 0, dy: -1, step: 'bridge', sprite: 'tachon' },
    { zone: 'cueva', dx: 3, dy: 2, step: 'crystals', sprite: 'capitan-tachon' },
    { gate: 'muralla-zarzas', dx: -1, dy: -1, step: 'brambles', sprite: 'tachon' },
  ],
  lights: [
    { zone: 'cueva', dx: 1, dy: 1 },
    { zone: 'cueva', dx: 3, dy: 1 },
    { zone: 'cueva', dx: 5, dy: 1 },
  ],
  lightSprites: { off: 'crystal-off', on: 'crystal-on' },
  shade: { zone: 'cueva', dx: 1, dy: 1, width: 5, height: 2 },
  riddler: { npc: 'pedrolo', intro: 'pedrolo-riddles' },
  firstCreature: 'sumus-brote',
  boss: { character: 'borron', sprite: 'borron', becomes: 'borroncito', appears: 'borron-appears', shrinks: 'borron-shrinks' },
  afterEnding: 'after-ending',
  // El camino al bosque sale de la plaza del pueblo, por la derecha.
  paths: [{ to: 'bosque-decenas', place: 'pueblo-pradera', dx: 10, dy: 6 }],
  next: 'bosque-decenas',
};

export const BOSQUE_DECENAS_STORY: RegionStory = {
  id: 'bosque-decenas',
  name: { es: 'Bosque de las Decenas', ca: 'Bosc de les Desenes' },
  chapters: bosque.CHAPTERS,
  steps: bosque.STORY,
  npcs: {
    olma: { gate: 'claro-farolillos', dx: 1, dy: 1 },
    cuco: { gate: 'arbol-hueco', dx: 1, dy: 1 },
    ovillo: { place: 'campamento-bosque', dx: 3, dy: 4, afterEnd: true },
  },
  lights: [
    { zone: 'claro-farolillos', dx: 1, dy: 1 },
    { zone: 'claro-farolillos', dx: 3, dy: 1 },
    { zone: 'claro-farolillos', dx: 5, dy: 1 },
  ],
  lightSprites: { off: 'lantern-off', on: 'lantern-on' },
  shade: { zone: 'claro-farolillos', dx: 1, dy: 1, width: 5, height: 2 },
  riddler: { npc: 'cuco', intro: 'cuco-riddles' },
  boss: { character: 'enredo', sprite: 'enredo', becomes: 'ovillo', appears: 'enredo-appears', shrinks: 'enredo-shrinks' },
  arrival: 'forest-arrive',
  afterEnding: 'forest-after-ending',
  // De vuelta a Pradera Uno, junto a la entrada; a los Montes, desde el campamento, por la derecha.
  paths: [
    { to: 'pradera-uno', entrance: true, dx: 1, dy: 1 },
    { to: 'montes-tablas', place: 'campamento-bosque', dx: 8, dy: 3 },
  ],
  next: 'montes-tablas',
};

export const MONTES_TABLAS_STORY: RegionStory = {
  id: 'montes-tablas',
  name: { es: 'Montes de las Tablas', ca: 'Muntanyes de les Taules' },
  chapters: montes.CHAPTERS,
  steps: montes.STORY,
  npcs: {
    cima: { place: 'refugio-montes', dx: 3, dy: 3 },
    eco: { gate: 'cueva-eco', dx: 1, dy: 1 },
    bolita: { place: 'refugio-montes', dx: 5, dy: 3, afterEnd: true },
  },
  lights: [
    { zone: 'paso-cristales', dx: 1, dy: 1 },
    { zone: 'paso-cristales', dx: 3, dy: 1 },
    { zone: 'paso-cristales', dx: 5, dy: 1 },
  ],
  lightSprites: { off: 'crystal-off', on: 'crystal-on' },
  shade: { zone: 'paso-cristales', dx: 1, dy: 1, width: 5, height: 2 },
  // Junto a las rocas, de camino del refugio al paso de los cristales.
  stoneSpots: [
    { place: 'refugio-montes', dx: 3, dy: -2 },
    { place: 'refugio-montes', dx: -9, dy: -8 },
  ],
  riddler: { npc: 'eco', intro: 'eco-riddles' },
  boss: {
    character: 'alud',
    sprite: 'alud',
    becomes: 'bolita',
    appears: 'alud-appears',
    shrinks: 'alud-shrinks',
    shield: { parts: 2, intro: 'alud-shield', crack: 'alud-shield-crack' },
  },
  arrival: 'mountain-arrive',
  afterEnding: 'mountain-after-ending',
  // De vuelta al Bosque, junto a la entrada (abajo); al Lago, desde el refugio, por la derecha.
  paths: [
    { to: 'bosque-decenas', entrance: true, dx: 1, dy: -1 },
    { to: 'lago-reparto', place: 'refugio-montes', dx: 8, dy: 3 },
  ],
  next: 'lago-reparto',
};

export const LAGO_REPARTO_STORY: RegionStory = {
  id: 'lago-reparto',
  name: { es: 'Lago del Reparto', ca: 'Estany del Repartiment' },
  chapters: lago.CHAPTERS,
  steps: lago.STORY,
  npcs: {
    remo: { place: 'muelle-lago', dx: 3, dy: 3 },
    nacar: { gate: 'gruta-nacar', dx: 1, dy: 1 },
    // Rizo, al este del muelle (#241): junto al agua del muelle grande no caben las conchas de contar.
    rizo: { place: 'muelle-lago', dx: 12, dy: 6, afterEnd: true },
  },
  lights: [
    { zone: 'cala-compuertas', dx: 1, dy: 1 },
    { zone: 'cala-compuertas', dx: 3, dy: 1 },
    { zone: 'cala-compuertas', dx: 5, dy: 1 },
  ],
  lightSprites: { off: 'lantern-off', on: 'lantern-on' },
  shade: { zone: 'cala-compuertas', dx: 1, dy: 1, width: 5, height: 2 },
  // Las dos compuertas, en la orilla: una junto al embarcadero y otra al este, junto al agua.
  stoneSpots: [
    { place: 'muelle-lago', dx: -1, dy: 6 },
    { place: 'muelle-lago', dx: 18, dy: 4 },
  ],
  tool: 'basket',
  riddler: { npc: 'nacar', intro: 'nacar-riddles' },
  boss: {
    character: 'remolino',
    sprite: 'remolino',
    becomes: 'rizo',
    appears: 'remolino-appears',
    shrinks: 'remolino-shrinks',
    shield: { parts: 2, intro: 'remolino-shield', crack: 'remolino-shield-crack' },
  },
  arrival: 'lake-arrive',
  afterEnding: 'lake-after-ending',
  // De vuelta a los Montes, junto a la entrada (arriba); al Valle del Mercado, desde el muelle, por la derecha.
  paths: [
    { to: 'montes-tablas', entrance: true, dx: 1, dy: 1 },
    { to: 'valle-mercado', place: 'muelle-lago', dx: 8, dy: 3 },
  ],
  next: 'valle-mercado',
};

export const VALLE_MERCADO_STORY: RegionStory = {
  id: 'valle-mercado',
  name: { es: 'Valle del Mercado', ca: 'Vall del Mercat' },
  chapters: valle.CHAPTERS,
  steps: valle.STORY,
  npcs: {
    merce: { place: 'plaza-mercado', dx: 3, dy: 3 },
    teo: { place: 'balanza-mercado', dx: 6, dy: 6 },
    ona: { gate: 'fuente-cantaros', dx: 1, dy: 1 },
    platillo: { place: 'plaza-mercado', dx: 7, dy: 4, afterEnd: true },
  },
  lights: [
    { zone: 'fuente-cantaros', dx: 1, dy: 1 },
    { zone: 'fuente-cantaros', dx: 3, dy: 1 },
    { zone: 'fuente-cantaros', dx: 5, dy: 1 },
  ],
  lightSprites: { off: 'lantern-off', on: 'lantern-on' },
  shade: { zone: 'fuente-cantaros', dx: 1, dy: 1, width: 5, height: 2 },
  // Las dos cajas de tela: una junto a la balanza grande (al lado de Teo) y otra en el camino de la fuente.
  stoneSpots: [
    { place: 'balanza-mercado', dx: 9, dy: 6 },
    { zone: 'fuente-cantaros', dx: 3, dy: 6 },
  ],
  tool: 'scale',
  boss: {
    character: 'tortuga',
    sprite: 'tortuga',
    becomes: 'platillo',
    appears: 'tortuga-appears',
    shrinks: 'tortuga-shrinks',
    shield: { parts: 2, intro: 'tortuga-shield', crack: 'tortuga-shield-crack' },
  },
  arrival: 'market-arrive',
  afterEnding: 'market-after-ending',
  // De vuelta al Lago, junto a la entrada (izquierda); a la Costa de los Espejos, desde la plaza, por la derecha.
  paths: [
    { to: 'lago-reparto', entrance: true, dx: 1, dy: -1 },
    { to: 'costa-espejos', place: 'plaza-mercado', dx: 9, dy: 2 },
  ],
  next: 'costa-espejos',
};

export const COSTA_ESPEJOS_STORY: RegionStory = {
  id: 'costa-espejos',
  name: { es: 'Costa de los Espejos', ca: 'Costa dels Miralls' },
  chapters: costa.CHAPTERS,
  steps: costa.STORY,
  npcs: {
    albert: { place: 'puerto-faro', dx: 3, dy: 3 },
    nerea: { place: 'castillo-espejos', dx: 9, dy: 4 },
    lia: { gate: 'charcas-espejo', dx: -1, dy: 1 },
    pinza: { place: 'puerto-faro', dx: 7, dy: 3, afterEnd: true },
  },
  lights: [
    { zone: 'charcas-espejo', dx: 1, dy: 1 },
    { zone: 'charcas-espejo', dx: 3, dy: 1 },
    { zone: 'charcas-espejo', dx: 5, dy: 1 },
  ],
  lightSprites: { off: 'shell-off', on: 'shell-on' },
  shade: { zone: 'charcas-espejo', dx: 1, dy: 1, width: 5, height: 2 },
  // Las dos losas rotas: una junto al castillo, de camino, y otra a la entrada de las charcas.
  stoneSpots: [
    { place: 'castillo-espejos', dx: 10, dy: -1 },
    { zone: 'charcas-espejo', dx: 3, dy: 6 },
  ],
  tool: 'shapes',
  boss: {
    character: 'cangrejo',
    sprite: 'cangrejo',
    becomes: 'pinza',
    appears: 'cangrejo-appears',
    shrinks: 'cangrejo-shrinks',
    shield: { parts: 2, intro: 'cangrejo-shield', crack: 'cangrejo-shield-crack' },
  },
  arrival: 'coast-arrive',
  afterEnding: 'coast-after-ending',
  // De vuelta al Valle, junto a la entrada (izquierda).
  paths: [
    { to: 'valle-mercado', entrance: true, dx: 1, dy: -1 },
    { to: 'cumbres-viento', zone: 'charcas-espejo', dx: 13, dy: -4 },
  ],
  next: 'cumbres-viento',
};

export const CUMBRES_VIENTO_STORY: RegionStory = {
  id: 'cumbres-viento',
  name: { es: 'Cumbres del Viento', ca: 'Cims del Vent' },
  chapters: cumbres.CHAPTERS,
  steps: cumbres.STORY,
  npcs: {
    estela: { place: 'refugio-cumbres', dx: 3, dy: 3 },
    bernat: { place: 'observatorio-nubes', dx: 9, dy: 4 },
    bolita: { gate: 'collado-cometas', dx: -1, dy: 1 },
    nubecilla: { place: 'refugio-cumbres', dx: 7, dy: 3, afterEnd: true },
  },
  // Las tres nubes donde se posan las criaturas del cielo, en el prado bajo el refugio (cerca: Brote).
  lights: [
    { place: 'refugio-cumbres', dx: -10, dy: 7 },
    { place: 'refugio-cumbres', dx: -7, dy: 7 },
    { place: 'refugio-cumbres', dx: -5, dy: 6 },
  ],
  lightSprites: { off: 'sky-off', on: 'sky-on' },
  // Los dos bancos de niebla: uno junto al observatorio y otro a la entrada del collado.
  stoneSpots: [
    { place: 'observatorio-nubes', dx: 13, dy: 6 },
    { zone: 'collado-cometas', dx: 3, dy: 6 },
  ],
  tool: 'wind',
  boss: {
    character: 'nubarron',
    sprite: 'nubarron',
    becomes: 'nubecilla',
    appears: 'nubarron-appears',
    shrinks: 'nubarron-shrinks',
    shield: { parts: 2, intro: 'nubarron-shield', crack: 'nubarron-shield-crack' },
  },
  arrival: 'peaks-arrive',
  afterEnding: 'peaks-after-ending',
  // De vuelta a la Costa, junto a la entrada.
  paths: [{ to: 'costa-espejos', entrance: true, dx: 1, dy: -1 }],
};

/** Todas las regiones, en el orden en que se juegan. */
export const REGION_STORIES: readonly RegionStory[] = [PRADERA_UNO_STORY, BOSQUE_DECENAS_STORY, MONTES_TABLAS_STORY, LAGO_REPARTO_STORY, VALLE_MERCADO_STORY, COSTA_ESPEJOS_STORY, CUMBRES_VIENTO_STORY];

export const FIRST_REGION = PRADERA_UNO_STORY.id;

/** La historia de una región; si el id no existe, la primera. */
export function regionStory(id: string | undefined): RegionStory {
  return REGION_STORIES.find((r) => r.id === id) ?? PRADERA_UNO_STORY;
}

/** Posición de la región en el orden de juego (-1 si no existe). */
/** Casilla de un punto de los datos: la entrada, la esquina de un lugar o de una zona o la puerta de una zona, más el desplazamiento. */
export function anchorPoint(map: Pick<RegionMap, 'entrance' | 'places'>, anchor: Anchor): Point | undefined {
  const base = anchor.entrance
    ? map.entrance
    : anchor.place
      ? map.places.find((p) => p.id === anchor.place)
      : anchor.zone
        ? map.places.find((p) => p.zone === anchor.zone)
        : anchor.gate
          ? map.places.find((p) => p.zone === anchor.gate)?.gate
          : undefined;
  return base ? { x: base.x + anchor.dx, y: base.y + anchor.dy } : undefined;
}

export function regionIndex(id: string | undefined): number {
  return REGION_STORIES.findIndex((r) => r.id === id);
}
