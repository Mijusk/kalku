import type { Localized, PuzzleFamily } from '@kalku/exercises';

/**
 * Salas de una idea (hito 5, #118): santuarios pequeños escondidos en el mapa.
 * Dentro hay tres puzles seguidos de la misma idea: el primero con ayuda, el
 * segundo normal y el tercero con un giro (`PuzzleOptions.twist`). Al terminar
 * una sala se gana un trocito de corazón; con 4 trocitos, los combates
 * empiezan con un corazón más (como mucho 2 de más). Se ganan solo
 * resolviendo: nunca se compran (regla 1).
 *
 * Dónde está cada sala se escribe en `regions.ts` de `@kalku/world`
 * (`PlaceSpec.room` = `id` de aquí). Las cuentas de dentro son las que le
 * tocan a cada niño (`pickSkill`); si una no encaja con la familia de la sala,
 * sale la que le va (`createPuzzle`).
 */
export interface RoomDefinition {
  id: string;
  /** Región del mapa donde está. */
  region: string;
  name: Localized;
  /** La idea de la sala en una frase corta: la dice Uni al entrar. */
  idea: Localized;
  /** Familia de cada puzle: con ayuda, normal y con giro. */
  steps: readonly [PuzzleFamily, PuzzleFamily, PuzzleFamily];
}

/** Trocitos de corazón: cuántos hacen un corazón y cuántos corazones de más como mucho. */
export const HEART_PIECES = { perHeart: 4, maxExtra: 2 } as const;

/** Puzles por sala. */
export const ROOM_STEPS = 3;

export const ROOMS: readonly RoomDefinition[] = [
  // Pradera Uno (hasta 20).
  {
    id: 'sala-tablones',
    region: 'pradera-uno',
    name: { es: 'Sala de los tablones', ca: 'Sala dels taulons' },
    idea: { es: 'Mira lo que falta para llegar.', ca: 'Mira el que falta per arribar-hi.' },
    steps: ['bridge', 'bridge', 'bridge'],
  },
  {
    id: 'sala-balanza',
    region: 'pradera-uno',
    name: { es: 'Sala de la balanza', ca: 'Sala de la balança' },
    idea: { es: 'Las dos partes pesan lo mismo que el total.', ca: 'Les dues parts pesen el mateix que el total.' },
    steps: ['scale', 'scale', 'scale'],
  },
  {
    id: 'sala-rana',
    region: 'pradera-uno',
    name: { es: 'Sala de la rana', ca: 'Sala de la granota' },
    idea: { es: 'Hacia delante para sumar, hacia atrás para restar.', ca: 'Endavant per sumar, enrere per restar.' },
    steps: ['river', 'river', 'river'],
  },
  {
    id: 'sala-tres-pruebas',
    region: 'pradera-uno',
    name: { es: 'Sala de las tres pruebas', ca: 'Sala de les tres proves' },
    idea: { es: 'Todo lo que has aprendido, junto.', ca: 'Tot el que has après, junt.' },
    steps: ['bridge', 'scale', 'river'],
  },
  // Bosque de las Decenas (hasta 100).
  {
    id: 'sala-vagoneta',
    region: 'bosque-decenas',
    name: { es: 'Sala de la vagoneta', ca: 'Sala de la vagoneta' },
    idea: { es: 'Diez cubos hacen una barra.', ca: 'Deu cubs fan una barra.' },
    steps: ['cart', 'cart', 'cart'],
  },
  {
    id: 'sala-puente-largo',
    region: 'bosque-decenas',
    name: { es: 'Sala del puente largo', ca: 'Sala del pont llarg' },
    idea: { es: 'Lo que falta, con números grandes.', ca: 'El que falta, amb números grans.' },
    steps: ['bridge', 'bridge', 'bridge'],
  },
  {
    id: 'sala-gran-balanza',
    region: 'bosque-decenas',
    name: { es: 'Sala de la gran balanza', ca: 'Sala de la gran balança' },
    idea: { es: 'Equilibra con decenas y unidades.', ca: 'Equilibra amb desenes i unitats.' },
    steps: ['scale', 'scale', 'scale'],
  },
  {
    id: 'sala-tres-retos',
    region: 'bosque-decenas',
    name: { es: 'Sala de los tres retos', ca: 'Sala dels tres reptes' },
    idea: { es: 'Barras, tablones y pesas: ¡tú puedes!', ca: 'Barres, taulons i peses: tu pots!' },
    steps: ['cart', 'bridge', 'scale'],
  },
  // Montes de las Tablas (multiplicar). Las piedras de saltos son las tablas; filas y pesas, sumas y restas hasta 100.
  {
    id: 'sala-saltos',
    region: 'montes-tablas',
    name: { es: 'Sala de los saltos', ca: 'Sala dels salts' },
    idea: { es: 'Salta siempre lo mismo hasta llegar.', ca: 'Salta sempre el mateix fins a arribar-hi.' },
    steps: ['stones', 'stones', 'stones'],
  },
  {
    id: 'sala-filas',
    region: 'montes-tablas',
    name: { es: 'Sala de las filas', ca: 'Sala de les files' },
    idea: { es: 'Filas iguales: mira cuántas hay y cuánto vale cada una.', ca: "Files iguals: mira quantes n'hi ha i quant val cadascuna." },
    steps: ['cart', 'cart', 'cart'],
  },
  {
    id: 'sala-pesas',
    region: 'montes-tablas',
    name: { es: 'Sala de las pesas', ca: 'Sala de les peses' },
    idea: { es: 'Las dos partes pesan lo mismo que el total.', ca: 'Les dues parts pesen el mateix que el total.' },
    steps: ['scale', 'scale', 'scale'],
  },
  {
    id: 'sala-tres-cimas',
    region: 'montes-tablas',
    name: { es: 'Sala de las tres cimas', ca: 'Sala dels tres cims' },
    idea: { es: 'Saltos, filas y más saltos: ¡hasta la cima!', ca: 'Salts, files i més salts: fins al cim!' },
    steps: ['stones', 'cart', 'stones'],
  },
  // Lago del Reparto (dividir). La cesta reparte; las piedras son la tabla que se usa para dividir.
  {
    id: 'sala-cestas',
    region: 'lago-reparto',
    name: { es: 'Sala de las cestas', ca: 'Sala de les cistelles' },
    idea: { es: 'Uno a cada cesta, hasta que no quede ninguno.', ca: 'Un a cada cistella, fins que no en quedi cap.' },
    steps: ['share', 'share', 'share'],
  },
  {
    id: 'sala-muelle',
    region: 'lago-reparto',
    name: { es: 'Sala del muelle', ca: 'Sala del moll' },
    idea: { es: 'Lo que no cabe en las cestas se queda en el muelle.', ca: 'El que no cap a les cistelles es queda al moll.' },
    steps: ['share', 'share', 'share'],
  },
  {
    id: 'sala-redes',
    region: 'lago-reparto',
    name: { es: 'Sala de las redes', ca: 'Sala de les xarxes' },
    idea: { es: 'Saltar y repartir: la tabla sirve para las dos cosas.', ca: 'Saltar i repartir: la taula serveix per a les dues coses.' },
    steps: ['stones', 'share', 'stones'],
  },
  {
    id: 'sala-tres-orillas',
    region: 'lago-reparto',
    name: { es: 'Sala de las tres orillas', ca: 'Sala de les tres vores' },
    idea: { es: 'A cada orilla, lo mismo: ¡reparte bien!', ca: 'A cada vora, el mateix: reparteix bé!' },
    steps: ['share', 'scale', 'share'],
  },
  // Valle del Mercado (medida y cambio). La balanza pesa; el puente y la vagoneta juntan tramos y litros.
  {
    id: 'sala-cintas',
    region: 'valle-mercado',
    name: { es: 'Sala de las cintas', ca: 'Sala de les cintes' },
    idea: { es: 'Tramo a tramo, la cinta llega justa.', ca: 'Tram a tram, la cinta arriba justa.' },
    steps: ['bridge', 'bridge', 'scale'],
  },
  {
    id: 'sala-cambio',
    region: 'valle-mercado',
    name: { es: 'Sala del cambio', ca: 'Sala del canvi' },
    idea: { es: 'Lo que falta hasta el billete es el cambio.', ca: 'El que falta fins al bitllet és el canvi.' },
    steps: ['scale', 'river', 'scale'],
  },
  {
    id: 'sala-cantaros',
    region: 'valle-mercado',
    name: { es: 'Sala de los cántaros', ca: 'Sala dels càntirs' },
    idea: { es: 'Llena de cien en cien hasta el litro.', ca: 'Omple de cent en cent fins al litre.' },
    steps: ['cart', 'scale', 'cart'],
  },
  {
    id: 'sala-tres-puestos',
    region: 'valle-mercado',
    name: { es: 'Sala de los tres puestos', ca: 'Sala de les tres parades' },
    idea: { es: 'Pesa, mide y cobra: mira siempre la unidad.', ca: 'Pesa, mesura i cobra: mira sempre la unitat.' },
    steps: ['scale', 'bridge', 'scale'],
  },
  // Costa de los Espejos (geometría). El puente junta los lados del borde; las piedras, los pasos de un recorrido.
  {
    id: 'sala-baldosas',
    region: 'costa-espejos',
    name: { es: 'Sala de las baldosas', ca: 'Sala de les rajoles' },
    idea: { es: 'El borde se cuenta lado a lado, por fuera.', ca: 'La vora es compta costat a costat, per fora.' },
    steps: ['bridge', 'bridge', 'bridge'],
  },
  {
    id: 'sala-velas',
    region: 'costa-espejos',
    name: { es: 'Sala de las velas', ca: 'Sala de les veles' },
    idea: { es: 'Cada vela tiene tantos lados como esquinas.', ca: 'Cada vela té tants costats com cantonades.' },
    steps: ['bridge', 'scale', 'bridge'],
  },
  {
    id: 'sala-caracolas',
    region: 'costa-espejos',
    name: { es: 'Sala de las caracolas', ca: 'Sala de les cargoles' },
    idea: { es: 'Cada caracola tiene su gemela al otro lado del espejo.', ca: 'Cada cargola té la seva bessona a l’altre costat del mirall.' },
    steps: ['scale', 'scale', 'scale'],
  },
  {
    id: 'sala-mareas',
    region: 'costa-espejos',
    name: { es: 'Sala de las mareas', ca: 'Sala de les marees' },
    idea: { es: 'Del faro a la barca, cuenta los pasos, no la salida.', ca: 'Del far a la barca, compta els passos, no la sortida.' },
    steps: ['stones', 'stones', 'stones'],
  },
  // Cumbres del Viento (datos). Los palitos se cuentan de cinco en cinco; el gráfico se lee subiendo por la barra.
  {
    id: 'sala-recuento',
    region: 'cumbres-viento',
    name: { es: 'Sala del recuento', ca: 'Sala del recompte' },
    idea: { es: 'Cuatro palitos y el quinto cruzado: un grupo de cinco.', ca: 'Quatre pals i el cinquè creuat: un grup de cinc.' },
    steps: ['bridge', 'bridge', 'bridge'],
  },
  {
    id: 'sala-encuesta',
    region: 'cumbres-viento',
    name: { es: 'Sala de la encuesta', ca: 'Sala de l’enquesta' },
    idea: { es: 'Sube por la barra y mira el número de al lado.', ca: 'Puja per la barra i mira el número del costat.' },
    steps: ['scale', 'bridge', 'scale'],
  },
  {
    id: 'sala-veleta',
    region: 'cumbres-viento',
    name: { es: 'Sala de la veleta', ca: 'Sala del penell' },
    idea: { es: 'Para saber cuántos más, quita el pequeño al grande.', ca: 'Per saber quants més, treu el petit al gran.' },
    steps: ['scale', 'scale', 'scale'],
  },
  {
    id: 'sala-suerte',
    region: 'cumbres-viento',
    name: { es: 'Sala de los dados', ca: 'Sala dels daus' },
    idea: { es: 'La moda es el dato que más sale, no cuántas veces sale.', ca: 'La moda és la dada que surt més, no quantes vegades surt.' },
    steps: ['stones', 'stones', 'stones'],
  },
];

export function getRoom(id: string): RoomDefinition | undefined {
  return ROOMS.find((r) => r.id === id);
}

/** Las salas de una región, en orden. */
export function roomsIn(region: string): RoomDefinition[] {
  return ROOMS.filter((r) => r.region === region);
}

/** Ids de salas guardados (vistas o terminadas). Descarta lo desconocido y lo repetido. */
export function parseRoomIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const known = new Set(ROOMS.map((r) => r.id));
  return [...new Set(raw.filter((id): id is string => typeof id === 'string' && known.has(id)))];
}

/** Trocitos de corazón: uno por sala terminada. */
export function heartPieces(roomsDone: readonly string[]): number {
  return parseRoomIds(roomsDone).length;
}

/** Corazones de más en cada combate por los trocitos ganados (como mucho `HEART_PIECES.maxExtra`). */
export function extraHearts(pieces: number): number {
  return Math.min(HEART_PIECES.maxExtra, Math.floor(Math.max(0, pieces) / HEART_PIECES.perHeart));
}

/**
 * Cuántos trocitos lleva hacia el siguiente corazón (0–3 de 4). `null` si ya
 * tiene todos los corazones de más.
 */
export function piecesTowardNext(pieces: number): { have: number; need: number } | null {
  if (extraHearts(pieces) >= HEART_PIECES.maxExtra) return null;
  return { have: Math.max(0, pieces) % HEART_PIECES.perHeart, need: HEART_PIECES.perHeart };
}
