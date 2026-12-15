import type { Localized } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import { REGION_STORIES } from './story/regions.js';

/**
 * Nombres de los barrios de cada región (#232), como salen en la pantalla de
 * mapa. Los barrios (centro, paisaje, mezcla) están en `@kalku/world`
 * (`RegionSpec.districts`); aquí solo su nombre, por región y por id.
 */
export const DISTRICT_NAMES: Readonly<Record<string, Readonly<Record<string, Localized>>>> = {
  'pradera-uno': {
    prado: { es: 'El Prado', ca: 'El Prat' },
    huertos: { es: 'Los Huertos', ca: 'Els Horts' },
    colina: { es: 'La Colina', ca: 'El Turó' },
  },
  'bosque-decenas': {
    claro: { es: 'El Claro', ca: 'La Clariana' },
    espeso: { es: 'El Bosque Espeso', ca: 'El Bosc Espès' },
    arroyo: { es: 'El Arroyo', ca: 'El Rierol' },
  },
  'montes-tablas': {
    falda: { es: 'La Falda', ca: 'La Falda' },
    roquedal: { es: 'El Roquedal', ca: 'El Rocam' },
    cima: { es: 'La Cima', ca: 'El Cim' },
  },
  'lago-reparto': {
    orilla: { es: 'La Orilla', ca: 'La Riba' },
    islas: { es: 'Las Islas', ca: 'Les Illes' },
    juncal: { es: 'El Juncal', ca: 'El Jonquar' },
    gruta: { es: 'La Gruta', ca: 'La Gruta' },
  },
  'valle-mercado': {
    toldos: { es: 'Plaza de los Toldos', ca: 'Plaça dels Tendals' },
    bancales: { es: 'Los Bancales', ca: 'Els Bancals' },
    telares: { es: 'Calle de los Telares', ca: 'Carrer dels Telers' },
    fuente: { es: 'La Fuente', ca: 'La Font' },
  },
  'costa-espejos': {
    puerto: { es: 'Puerto del Faro', ca: 'Port del Far' },
    dunas: { es: 'Dunas de Baldosas', ca: 'Dunes de Rajoles' },
    charcas: { es: 'Las Charcas', ca: 'Les Basses' },
    acantilado: { es: 'Acantilado de los Prismas', ca: 'Penya-segat dels Prismes' },
  },
  'cumbres-viento': {
    pastos: { es: 'Pastos Altos', ca: 'Pastures Altes' },
    refugio: { es: 'Refugio de Bolita', ca: 'Refugi de la Boleta' },
    collado: { es: 'Collado de las Cometas', ca: 'Coll dels Estels' },
    cima: { es: 'Cima del Observatorio', ca: 'Cim de l’Observatori' },
  },
};

/** Id con el que se guarda una posta de Uni encendida (#235): `región:barrio` (una posta por barrio). */
export function postId(region: string, district: string): string {
  return `${region}:${district}`;
}

/** Las postas encendidas tras pisar una (sin repetir y sin cambiar la lista que se pasa). Solo se suman. */
export function lightPost(lit: readonly string[], id: string): string[] {
  return lit.includes(id) ? [...lit] : [...lit, id];
}

/** Nombre de un barrio, o undefined si no tiene. */
export function districtName(region: string, district: string): Localized | undefined {
  return DISTRICT_NAMES[region]?.[district];
}

/**
 * Regiones del guion que aún no se pueden jugar pero a las que ya lleva un
 * camino del borde (#229): «por ahí se va al Valle del Mercado».
 */
export const UPCOMING_REGION_NAMES: Readonly<Record<string, Localized>> = {};

/** Nombre de la región a la que lleva un camino del borde: una de las que se juegan o una de las que vienen. */
export function exitRegionName(id: string): Localized | undefined {
  return REGION_STORIES.find((r) => r.id === id)?.name ?? UPCOMING_REGION_NAMES[id];
}

/** Casillas de hueco que pide el nombre de un barrio hasta los lugares y hasta el borde del barrio. */
const LABEL_ROOM = 3;

/**
 * Dónde poner el nombre de un barrio en la pantalla de mapa: la casilla del
 * barrio más cercana a su centro que deja `LABEL_ROOM` casillas hasta los
 * lugares (el doble de lado, para no tapar sus nombres) y hasta el borde del barrio; si no hay
 * ninguna, la más apartada. Con el mismo mapa sale siempre la misma.
 */
export function districtLabelSpot(map: Pick<RegionMap, 'width' | 'height' | 'places' | 'interior' | 'districtOf' | 'districts'>, district: number): Point | undefined {
  const { width, height, districtOf } = map;
  const center = map.districts?.[district]?.center;
  if (!districtOf || !center) return undefined;
  const inner = map.interior ?? { x: 0, y: 0, width, height };
  // Distancia (en cruz) de cada casilla a lo que no es del barrio o está fuera de la parte de dentro.
  const edge = new Int32Array(width * height).fill(-1);
  const queue: number[] = [];
  for (let i = 0; i < width * height; i++) {
    const x = i % width;
    const y = Math.floor(i / width);
    const inside = x >= inner.x && y >= inner.y && x < inner.x + inner.width && y < inner.y + inner.height;
    if (!inside || districtOf[i] !== district) {
      edge[i] = 0;
      queue.push(i);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (edge[n] !== -1) continue;
      edge[n] = (edge[i] as number) + 1;
      queue.push(n);
    }
  }
  let best: Point | undefined;
  let bestRoom = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < width * height; i++) {
    const fromEdge = edge[i] as number;
    if (fromEdge <= 0) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    let fromPlaces = Number.POSITIVE_INFINITY;
    for (const p of map.places) {
      const dx = Math.max(p.x - x, 0, x - (p.x + p.width - 1));
      const dy = Math.max(p.y - y, 0, y - (p.y + p.height - 1));
      // Los nombres son más anchos que altos: de lado hace falta el doble de hueco.
      fromPlaces = Math.min(fromPlaces, Math.max(dx / 2, dy));
    }
    const room = Math.min(fromPlaces, fromEdge, LABEL_ROOM);
    const distance = Math.abs(x - center.x) + Math.abs(y - center.y);
    if (room > bestRoom || (room === bestRoom && distance < bestDistance)) {
      bestRoom = room;
      bestDistance = distance;
      best = { x, y };
    }
  }
  return best;
}
