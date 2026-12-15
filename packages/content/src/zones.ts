import { SKILL_IDS, type Localized, type SkillId } from '@kalku/exercises';

/**
 * Zonas cerradas del mapa, como datos. Cada zona se abre con gemas de
 * dominio y/o un nivel mínimo del personaje: nunca con monedas (regla 1) y
 * nunca con la prueba de nivel inicial, que no da gemas ni experiencia.
 * Dónde está cada zona en el mapa se escribe en `regions.ts` de `@kalku/world`
 * (`PlaceSpec.zone` = `id` de aquí). Añadir una zona = una entrada aquí y
 * un lugar allí.
 */
export interface ZoneRequirement {
  /** Gemas (por habilidad) que hay que tener todas. */
  gems?: readonly SkillId[];
  /** Nivel mínimo del personaje. */
  minLevel?: number;
}

/** Premio cosmético del cofre de la zona. No da ventaja en el combate. */
export interface ZoneTreasure {
  id: string;
  name: Localized;
}

export interface ZoneDefinition {
  id: string;
  name: Localized;
  /** Cartel de la zona cerrada en la historia: qué hay que hacer para abrirla. */
  locked: Localized;
  requirement: ZoneRequirement;
  treasure: ZoneTreasure;
}

export const ZONES: readonly ZoneDefinition[] = [
  {
    id: 'puente-roto',
    name: { es: 'Puente roto', ca: 'Pont trencat' },
    locked: { es: 'Al puente le faltan tablones. Bruno sabe arreglarlo.', ca: 'Al pont li falten taulons. En Bruno el sap arreglar.' },
    requirement: { gems: ['sub-within-20-borrow'] },
    treasure: { id: 'tesoro-puente', name: { es: 'Farol del puente', ca: 'Fanal del pont' } },
  },
  {
    id: 'cueva',
    name: { es: 'Cueva', ca: 'Cova' },
    locked: { es: 'Está muy oscuro. Lina sabe cómo entrar.', ca: 'Està molt fosc. La Lina sap com entrar-hi.' },
    requirement: { minLevel: 3 },
    treasure: { id: 'tesoro-cueva', name: { es: 'Cristal de la cueva', ca: 'Cristall de la cova' } },
  },
  {
    // Hasta el hito 11 era la Puerta de Piedra de Pedrolo: el tesoro sigue siendo el mismo (quien lo tenía no lo pierde).
    id: 'muralla-zarzas',
    name: { es: 'Muralla de zarzas', ca: "Muralla d'esbarzers" },
    locked: { es: 'Las zarzas no dejan pasar. ¡Alguien con hambre podría comérselas!', ca: 'Els esbarzers no deixen passar. Algú amb gana se’ls podria menjar!' },
    requirement: { gems: ['add-within-20-carry'], minLevel: 5 },
    treasure: { id: 'tesoro-puerta', name: { es: 'Corona de piedra', ca: 'Corona de pedra' } },
  },
  // Bosque de las Decenas.
  {
    id: 'claro-farolillos',
    name: { es: 'Claro de los farolillos', ca: 'Clariana dels fanalets' },
    locked: { es: 'Olma abre el camino a quien le trae 3 bellotas.', ca: "L'Olma obre el camí a qui li porta 3 glans." },
    requirement: { gems: ['tens-units'] },
    treasure: { id: 'tesoro-farolillos', name: { es: 'Farolillo de bolsillo', ca: 'Fanalet de butxaca' } },
  },
  {
    id: 'arbol-hueco',
    name: { es: 'Árbol Hueco', ca: 'Arbre Buit' },
    locked: { es: 'Cuco solo deja pasar a quien resuelve sus acertijos.', ca: 'En Cuco només deixa passar qui resol les seves endevinalles.' },
    requirement: { gems: ['add-within-100-carry'], minLevel: 8 },
    treasure: { id: 'tesoro-arbol', name: { es: 'Pluma de búho', ca: 'Ploma de mussol' } },
  },
  // Montes de las Tablas.
  {
    id: 'paso-cristales',
    name: { es: 'Paso de los cristales', ca: 'Pas dels cristalls' },
    locked: { es: 'Cima abre el paso a quien le trae 3 muelles.', ca: 'La Cima obre el pas a qui li porta 3 molles.' },
    requirement: { gems: ['mult-2-5-10'] },
    treasure: { id: 'tesoro-cristales', name: { es: 'Bufanda de la cima', ca: 'Bufanda del cim' } },
  },
  {
    id: 'cueva-eco',
    name: { es: 'Cueva del Eco', ca: "Cova de l'Eco" },
    locked: { es: 'Eco solo deja pasar a quien resuelve sus acertijos.', ca: "L'Eco només deixa passar qui resol les seves endevinalles." },
    requirement: { gems: ['mult-3-4'], minLevel: 10 },
    treasure: { id: 'tesoro-eco', name: { es: 'Cuerno del eco', ca: "Corn de l'eco" } },
  },
  // Lago del Reparto.
  {
    id: 'cala-compuertas',
    name: { es: 'Cala de las compuertas', ca: 'Cala de les comportes' },
    locked: { es: 'Las compuertas se abren repartiendo los peces con la cesta de Remo.', ca: 'Les comportes s’obren repartint els peixos amb la cistella d’en Remo.' },
    requirement: { gems: ['div-share'] },
    treasure: { id: 'tesoro-cala', name: { es: 'Sombrero de barquero', ca: 'Barret de barquer' } },
  },
  {
    id: 'gruta-nacar',
    name: { es: 'Gruta de Nácar', ca: 'Gruta de la Nàcar' },
    locked: { es: 'Nácar solo deja pasar a quien resuelve sus acertijos.', ca: 'La Nàcar només deixa passar qui resol les seves endevinalles.' },
    requirement: { gems: ['div-tables'], minLevel: 12 },
    treasure: { id: 'tesoro-gruta', name: { es: 'Collar de nácar', ca: 'Collaret de nacre' } },
  },
  // Valle del Mercado.
  {
    id: 'fuente-cantaros',
    name: { es: 'Fuente de los Cántaros', ca: 'Font dels Càntirs' },
    locked: { es: 'Las cajas de tela de Teo tapan el camino: pésalas con la balanza.', ca: 'Les caixes de tela d’en Teo tapen el camí: pesa-les amb la balança.' },
    requirement: { gems: ['measure-mass'] },
    treasure: { id: 'tesoro-fuente', name: { es: 'Cantarito', ca: 'Cantiret' } },
  },
  // Costa de los Espejos.
  {
    id: 'charcas-espejo',
    name: { es: 'Las Charcas del Espejo', ca: 'Les Basses del Mirall' },
    locked: { es: 'Las losas del camino están rotas: complétalas con el Sello de las Formas.', ca: 'Les lloses del camí estan trencades: completa-les amb el Segell de les Formes.' },
    requirement: { gems: ['geo-symmetry'] },
    treasure: { id: 'tesoro-charcas', name: { es: 'Caracola de la suerte', ca: 'Cargola de la sort' } },
  },
  // Cumbres del Viento.
  {
    id: 'collado-cometas',
    name: { es: 'El Collado de las Cometas', ca: 'El Coll dels Estels' },
    locked: { es: 'Dos bancos de niebla tapan el camino: sóplalos con el Sello de los Datos.', ca: 'Dos bancs de boira tapen el camí: bufa’ls amb el Segell de les Dades.' },
    requirement: { gems: ['data-read'] },
    treasure: { id: 'tesoro-collado', name: { es: 'Cometa de bolsillo', ca: 'Estel de butxaca' } },
  },
];

export function getZone(id: string): ZoneDefinition | undefined {
  return ZONES.find((z) => z.id === id);
}

/** Lo que cuenta para abrir una zona: gemas y nivel. Adrede no hay monedas. */
export interface ZonePlayer {
  gems: readonly string[];
  level: number;
}

/** Lo que falta para abrir una zona: las gemas que no se tienen y, si no llega, el nivel pedido. */
export interface ZoneMissing {
  gems: SkillId[];
  level?: number;
}

export function missingForZone(requirement: ZoneRequirement, player: ZonePlayer): ZoneMissing {
  const gems = (requirement.gems ?? []).filter((g) => !player.gems.includes(g));
  const missing: ZoneMissing = { gems };
  if (requirement.minLevel !== undefined && player.level < requirement.minLevel) missing.level = requirement.minLevel;
  return missing;
}

/** Una zona se abre si y solo si se cumplen todas las gemas y el nivel mínimo que pide. */
export function isZoneOpen(requirement: ZoneRequirement, player: ZonePlayer): boolean {
  const missing = missingForZone(requirement, player);
  return missing.gems.length === 0 && missing.level === undefined;
}

/** Comprueba los datos: ids únicos, gemas que existen, requisito no vacío y textos en es y ca. */
export function validateZones(zones: readonly ZoneDefinition[] = ZONES): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const treasures = new Set<string>();
  for (const zone of zones) {
    if (ids.has(zone.id)) errors.push(`Zona repetida: ${zone.id}`);
    ids.add(zone.id);
    if (treasures.has(zone.treasure.id)) errors.push(`Tesoro repetido: ${zone.treasure.id}`);
    treasures.add(zone.treasure.id);
    const { gems = [], minLevel } = zone.requirement;
    if (gems.length === 0 && minLevel === undefined) errors.push(`${zone.id}: no pide nada`);
    if (minLevel !== undefined && (!Number.isInteger(minLevel) || minLevel < 2)) errors.push(`${zone.id}: nivel mínimo no válido`);
    for (const g of gems) {
      if (!(SKILL_IDS as readonly string[]).includes(g)) errors.push(`${zone.id}: la gema ${g} no existe`);
    }
    for (const text of [zone.name, zone.treasure.name, zone.locked]) {
      if (text.es.trim() === '' || text.ca.trim() === '') errors.push(`${zone.id}: falta un texto en es o ca`);
    }
  }
  return errors;
}

/** Lee un guardado de ids: se queda solo con los que `known` reconoce y quita repetidos. */
export function parseKnownIds(raw: unknown, known: ReadonlySet<string>): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((id): id is string => typeof id === 'string' && known.has(id)))];
}

/** Zonas ya abiertas (ids). Descarta lo desconocido. */
export function parseZonesOpened(raw: unknown): string[] {
  return parseKnownIds(raw, new Set(ZONES.map((z) => z.id)));
}
