import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Valle del Mercado, la quinta región (medida y dinero, 15 dic 2026). Se abre
 * al terminar el Lago del Reparto, por el camino del este. El Borrón ha
 * borrado las etiquetas del mercado y la altura de los gigantes de la fiesta;
 * la Tortuga Báscula se lo queda todo en su caparazón. El niño AYUDA a la
 * tendera (pesa, mide, da el cambio): nunca compra (debate del Castillo del
 * Mercado, /mnt/project-files/castillo-mercado/debate/conclusiones.md).
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'La tienda de Mercè', ca: 'La botiga de la Mercè' } },
  { chapter: 2, title: { es: 'El Castillo del Mercado', ca: 'El Castell del Mercat' } },
  { chapter: 3, title: { es: 'Los gigantes de la fiesta', ca: 'Els gegants de la festa' } },
  { chapter: 4, title: { es: 'La Tortuga Báscula', ca: 'La Tortuga Bàscula' } },
];

export const STORY: readonly StoryStep[] = [
  {
    id: 'meet-merce',
    chapter: 1,
    kind: 'talk',
    npc: 'merce',
    outro: 'merce-hello',
    objective: { es: 'Busca a Mercè en la plaza', ca: 'Busca la Mercè a la plaça' },
  },
  {
    id: 'labels',
    chapter: 1,
    kind: 'collect',
    count: 3,
    item: 'label',
    beats: [
      { at: 1, scene: 'labels-one' },
      { at: 2, scene: 'labels-two' },
    ],
    outro: 'merce-castle',
    helps: 'merce',
    why: 'merce-hello',
    objective: { es: 'Recupera las etiquetas de Mercè', ca: 'Recupera les etiquetes de la Mercè' },
  },
  {
    // Castillo del Mercado: medida y cambio. Mercè es la portera; la Romana, la Guardiana.
    id: 'castle-mercado',
    chapter: 2,
    kind: 'castle',
    castle: 'castillo-mercado',
    helps: 'merce',
    why: 'merce-castle',
    outro: 'romana-bell',
    objective: { es: 'Gana las llaves del Castillo', ca: 'Guanya les claus del Castell' },
  },
  {
    id: 'meet-teo',
    chapter: 3,
    kind: 'talk',
    npc: 'teo',
    outro: 'teo-giants',
    objective: { es: 'Busca a Teo junto a la balanza', ca: 'Busca en Teo vora la balança' },
  },
  {
    // Con la balanza de bolsillo se pesan las cajas de tela y se apartan del camino.
    id: 'crates',
    chapter: 3,
    kind: 'stones',
    count: 2,
    item: 'crate',
    outro: 'crates-done',
    opensZone: 'fuente-cantaros',
    helps: 'teo',
    why: 'teo-giants',
    objective: { es: 'Pesa las cajas de Teo', ca: 'Pesa les caixes d’en Teo' },
  },
  {
    id: 'fountain-lanterns',
    chapter: 3,
    kind: 'crystals',
    count: 3,
    item: 'lantern',
    beats: [
      { at: 1, scene: 'fountain-one' },
      { at: 2, scene: 'fountain-two' },
    ],
    outro: 'fountain-lit',
    helps: 'ona',
    why: 'crates-done',
    objective: { es: 'Enciende los farolillos de la fuente', ca: 'Encén els fanalets de la font' },
  },
  {
    id: 'boss',
    chapter: 4,
    kind: 'boss',
    intro: 'tortuga-appears',
    outro: 'market-finale',
    objective: { es: 'Aligera a la Tortuga Báscula', ca: 'Alleugereix la Tortuga Bàscula' },
  },
];
