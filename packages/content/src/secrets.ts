import type { Localized } from '@kalku/exercises';
import type { Anchor } from './story/regions.js';
import type { ToolId } from './story/story.js';
import { FAVORS_SOURCE, FAVORS_TREASURE } from './favors.js';
import { parseKnownIds, ZONES, type ZoneTreasure } from './zones.js';

/**
 * Secretos de las regiones (#140, #167, #201): unas piedras que suben muy
 * alto y solo se suben con las botas de saltos de los Montes, una compuerta
 * escondida que solo se abre repartiendo con la cesta del Lago, o un sitio
 * que se arregla con el poder del sello de un castillo (tablones, zarzas que
 * come Trufa, bloques, cuerda de nudos). Dentro hay un premio de ropa (solo
 * estética, nunca da ventaja). Así volver a una región ya terminada tiene
 * premio. Las herramientas se ganan jugando: nunca se compran. Ninguno hace
 * falta para terminar la historia (#205).
 */
export interface SecretDefinition {
  id: string;
  /** Región del mapa (`RegionStory.id`). */
  region: string;
  name: Localized;
  /** Dónde están las piedras, en casillas (como cualquier punto de la historia). */
  anchor: Anchor;
  treasure: ZoneTreasure;
  /** Con qué se abre: las botas (si no se dice), la cesta del reparto o el poder de un sello. */
  tool?: ToolId;
}

export const SECRETS: readonly SecretDefinition[] = [
  {
    id: 'secreto-pradera',
    region: 'pradera-uno',
    name: { es: 'Saliente del lago', ca: "Sortint de l'estany" },
    // A la orilla del lago, entre los árboles, a la derecha del pueblo.
    anchor: { place: 'pueblo-pradera', dx: 16, dy: -2 },
    treasure: { id: 'tesoro-lago', name: { es: 'Corona de margaritas', ca: 'Corona de margarides' } },
  },
  {
    id: 'secreto-bosque',
    region: 'bosque-decenas',
    name: { es: 'Copa del bosque', ca: 'Capçada del bosc' },
    // Arriba del todo, junto a los árboles más altos.
    anchor: { place: 'campamento-bosque', dx: 2, dy: -12 },
    treasure: { id: 'tesoro-copa', name: { es: 'Corona de hojas', ca: 'Corona de fulles' } },
  },
  {
    id: 'secreto-arroyo',
    region: 'bosque-decenas',
    name: { es: 'Compuerta del arroyo', ca: 'Comporta del rierol' },
    // A la izquierda del campamento, junto al agua del bosque.
    anchor: { place: 'campamento-bosque', dx: -4, dy: 3 },
    treasure: { id: 'tesoro-arroyo', name: { es: 'Pez de la suerte', ca: 'Peix de la sort' } },
    tool: 'basket',
  },
  {
    id: 'secreto-ibon',
    region: 'montes-tablas',
    name: { es: 'Compuerta del ibón', ca: "Comporta de l'estany de muntanya" },
    // Abajo a la izquierda del refugio, junto al ibón (el laguito de montaña).
    anchor: { place: 'refugio-montes', dx: -2, dy: 10 },
    treasure: { id: 'tesoro-ibon', name: { es: 'Gorro de pescador', ca: 'Barret de pescador' } },
    tool: 'basket',
  },
  // Poderes de los sellos de los castillos (#201, #203, #204): puzles de elegir piezas (#197).
  {
    id: 'secreto-embarcadero',
    region: 'pradera-uno',
    name: { es: 'Embarcadero roto', ca: 'Embarcador trencat' },
    // En la otra orilla del río del norte, frente al saliente del lago: se arregla con los tablones del Sello de la Suma.
    anchor: { place: 'pueblo-pradera', dx: 25, dy: -4 },
    treasure: { id: 'tesoro-embarcadero', name: { es: 'Gorra de marinero', ca: 'Gorra de mariner' } },
    tool: 'plank',
  },
  {
    id: 'secreto-zarzal',
    region: 'bosque-decenas',
    name: { es: 'Zarzal del campamento', ca: 'Esbarzerar del campament' },
    // En la hierba alta de encima del campamento: Trufa se come las zarzas justas.
    anchor: { place: 'campamento-bosque', dx: 3, dy: -3 },
    treasure: { id: 'tesoro-zarzal', name: { es: 'Corona de moras', ca: 'Corona de mores' } },
    tool: 'trufa',
  },
  {
    id: 'secreto-derrumbe',
    region: 'montes-tablas',
    name: { es: 'Derrumbe del refugio', ca: 'Esllavissada del refugi' },
    // Junto a las rocas de la izquierda del refugio: se apartan con el poder de quitar bloques del Sello de la Resta.
    anchor: { place: 'refugio-montes', dx: -3, dy: 4 },
    treasure: { id: 'tesoro-derrumbe', name: { es: 'Casco de minero', ca: 'Casc de miner' } },
    tool: 'block',
  },
  {
    id: 'secreto-cuerdas',
    region: 'lago-reparto',
    name: { es: 'Claro de las cuerdas', ca: 'Clariana de les cordes' },
    // Un claro entre los árboles, arriba de la arena del Lago: se cruza con la cuerda de nudos del Sello de las Decenas.
    anchor: { place: 'arena-lago', dx: -2, dy: -4 },
    treasure: { id: 'tesoro-cuerdas', name: { es: 'Sombrero de explorador', ca: "Barret d'explorador" } },
    tool: 'rope',
  },
  {
    id: 'secreto-faro',
    region: 'lago-reparto',
    name: { es: 'Rocas del faro', ca: 'Roques del far' },
    // Unas rocas altas junto al faro (#241: el Lago grande tiene sus dos secretos a la vista): se suben con las botas de saltos.
    anchor: { place: 'faro-lago', dx: -3, dy: 6 },
    treasure: { id: 'tesoro-faro', name: { es: 'Gorra de farero', ca: 'Gorra de farer' } },
  },
  {
    id: 'secreto-roca',
    region: 'montes-tablas',
    name: { es: 'Roca del camino viejo', ca: 'Roca del camí vell' },
    // Una roca grande junto al refugio: se parte en trozos iguales con la muela partidora del Sello de los Trozos.
    anchor: { place: 'refugio-montes', dx: 4, dy: 5 },
    treasure: { id: 'tesoro-roca', name: { es: 'Gorro de molinero', ca: 'Barret de moliner' } },
    tool: 'split',
  },
  {
    id: 'secreto-pesas',
    region: 'valle-mercado',
    name: { es: 'Puesto de las pesas', ca: 'Parada de les peses' },
    // Un puesto con la balanza descompensada junto al patio de la tortuga: se equilibra con la balanza de bolsillo.
    anchor: { place: 'arena-mercado', dx: -6, dy: 8 },
    treasure: { id: 'tesoro-pesas', name: { es: 'Pañuelo de tendera', ca: 'Mocador de botiguera' } },
    tool: 'scale',
  },
  {
    id: 'secreto-espejo',
    region: 'costa-espejos',
    name: { es: 'El espejo partido', ca: 'El mirall partit' },
    // Un espejo de roca partido por la mitad junto a la poza del cangrejo: se completa con el Sello de las Formas.
    anchor: { place: 'arena-costa', dx: -4, dy: 6 },
    treasure: { id: 'tesoro-espejo', name: { es: 'Gorra de los espejos', ca: 'Gorra dels miralls' } },
    tool: 'shapes',
  },
  {
    id: 'secreto-veleta',
    region: 'cumbres-viento',
    name: { es: 'La veleta atascada', ca: 'El penell encallat' },
    // Una veleta pequeña atascada en la niebla junto al observatorio: el viento del Sello la hace girar.
    anchor: { place: 'observatorio-nubes', dx: -3, dy: 3 },
    treasure: { id: 'tesoro-veleta', name: { es: 'Gorro de las nubes', ca: 'Barret dels núvols' } },
    tool: 'wind',
  },
];

/** Los secretos de una región. */
export function secretsIn(region: string): SecretDefinition[] {
  return SECRETS.filter((s) => s.region === region);
}

/** De dónde sale un tesoro: el cofre de una zona o un secreto. Para el candado del armario y la colección. */
export interface TreasureSource {
  /** Id de la zona o del secreto. */
  id: string;
  name: Localized;
  treasure: ZoneTreasure;
}

/** Todos los tesoros que se pueden ganar, con su sitio: primero los de las zonas, luego los secretos y el de la cadena de favores (#148). */
export const TREASURE_SOURCES: readonly TreasureSource[] = [
  ...ZONES.map((z) => ({ id: z.id, name: z.name, treasure: z.treasure })),
  ...SECRETS.map((s) => ({ id: s.id, name: s.name, treasure: s.treasure })),
  { id: FAVORS_SOURCE.id, name: FAVORS_SOURCE.name, treasure: FAVORS_TREASURE },
];

/** El sitio de un tesoro (por su id). */
export function treasureSource(treasureId: string): TreasureSource | undefined {
  return TREASURE_SOURCES.find((t) => t.treasure.id === treasureId);
}

/** Tesoros ya recogidos (ids), de zonas y de secretos. Descarta lo desconocido. */
export function parseTreasures(raw: unknown): string[] {
  return parseKnownIds(raw, new Set(TREASURE_SOURCES.map((t) => t.treasure.id)));
}

/** Comprueba los secretos: ids únicos, región conocida, tesoros sin repetir (tampoco con las zonas) y textos en es y ca. */
export function validateSecrets(regions: readonly string[], secrets: readonly SecretDefinition[] = SECRETS): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const treasures = new Set(ZONES.map((z) => z.treasure.id));
  for (const s of secrets) {
    if (ids.has(s.id)) errors.push(`Secreto repetido: ${s.id}`);
    ids.add(s.id);
    if (!regions.includes(s.region)) errors.push(`${s.id}: la región ${s.region} no existe`);
    if (treasures.has(s.treasure.id)) errors.push(`${s.id}: el tesoro ${s.treasure.id} ya es de otro sitio`);
    treasures.add(s.treasure.id);
    for (const text of [s.name, s.treasure.name]) {
      if (text.es.trim() === '' || text.ca.trim() === '') errors.push(`${s.id}: falta un texto en es o ca`);
    }
  }
  return errors;
}
