import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Costa de los Espejos, la sexta región (geometría, 15 dic 2026). Se abre al
 * terminar el Valle del Mercado, por el camino del este. El Borrón ha roto el
 * mapa del farero Albert y ha borrado la mitad de las cosas de la costa: el
 * Cangrejo Ermitaño lleva medio escudo y se queda con lo que brilla. Debate
 * de cuatro: /mnt/project-files/castillo-espejos/debate/conclusiones.md.
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'El mapa del farero', ca: 'El mapa del farer' } },
  { chapter: 2, title: { es: 'El Castillo de los Espejos', ca: 'El Castell dels Miralls' } },
  { chapter: 3, title: { es: 'Las charcas de Lía', ca: 'Les basses de la Lia' } },
  { chapter: 4, title: { es: 'El Cangrejo Ermitaño', ca: 'El Cranc Ermità' } },
];

export const STORY: readonly StoryStep[] = [
  {
    id: 'meet-albert',
    chapter: 1,
    kind: 'talk',
    npc: 'albert',
    outro: 'albert-hello',
    objective: { es: 'Busca al farero en el puerto', ca: 'Busca el farer al port' },
  },
  {
    // Los trozos del mapa: al tenerlos todos, el castillo se refleja en el agua y aparece (Carme).
    id: 'map-pieces',
    chapter: 1,
    kind: 'collect',
    count: 3,
    item: 'map-piece',
    beats: [
      { at: 1, scene: 'map-one' },
      { at: 2, scene: 'map-two' },
    ],
    outro: 'albert-castle',
    helps: 'albert',
    why: 'albert-hello',
    objective: { es: 'Junta los trozos del mapa', ca: 'Ajunta els trossos del mapa' },
  },
  {
    // Castillo de los Espejos: geometría. Albert es el portero; Prisma, el Guardián.
    id: 'castle-espejos',
    chapter: 2,
    kind: 'castle',
    castle: 'castillo-espejos',
    helps: 'albert',
    why: 'albert-castle',
    outro: 'prisma-bell',
    objective: { es: 'Gana las llaves del Castillo', ca: 'Guanya les claus del Castell' },
  },
  {
    id: 'meet-nerea',
    chapter: 3,
    kind: 'talk',
    npc: 'nerea',
    outro: 'nerea-nets',
    objective: { es: 'Busca a Nerea junto al faro', ca: 'Busca la Nerea vora el far' },
  },
  {
    // Con el Sello de las Formas se completan las losas rotas del camino a las charcas.
    id: 'broken-tiles',
    chapter: 3,
    kind: 'stones',
    count: 2,
    item: 'broken-tile',
    outro: 'tiles-done',
    opensZone: 'charcas-espejo',
    helps: 'nerea',
    why: 'nerea-nets',
    objective: { es: 'Arregla las losas rotas', ca: 'Arregla les lloses trencades' },
  },
  {
    id: 'pool-shells',
    chapter: 3,
    kind: 'crystals',
    count: 3,
    item: 'shell',
    beats: [
      { at: 1, scene: 'pools-one' },
      { at: 2, scene: 'pools-two' },
    ],
    outro: 'pools-lit',
    helps: 'lia',
    why: 'tiles-done',
    objective: { es: 'Enciende las caracolas de las charcas', ca: 'Encén les cargoles de les basses' },
  },
  {
    id: 'boss',
    chapter: 4,
    kind: 'boss',
    intro: 'cangrejo-appears',
    outro: 'coast-finale',
    objective: { es: 'Completa al Cangrejo Ermitaño', ca: 'Completa el Cranc Ermità' },
  },
];
