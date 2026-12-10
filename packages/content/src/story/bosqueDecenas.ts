import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Bosque de las Decenas, la segunda región (números hasta 100): capítulos y
 * pasos. Se abre al terminar Pradera Uno, por el cartel del camino. Desde el
 * hito 11: los sacos de Olma (puzle de varias soluciones) y el Castillo de las
 * Decenas, con Cuco de portero, en lugar de los acertijos.
 * Desde el 10 dic (docs/MISIONES-3.md), los farolillos son para las crías del
 * bosque, que no encuentran su madriguera, y ya no hay que volver a contárselo
 * a Olma: los farolillos enseñan el camino al Árbol Hueco.
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'Las bellotas', ca: 'Els glans' } },
  { chapter: 2, title: { es: 'Las crías del bosque', ca: 'Les cries del bosc' } },
  { chapter: 3, title: { es: 'El Castillo de las Decenas', ca: 'El Castell de les Desenes' } },
  { chapter: 4, title: { es: 'El Gran Enredo', ca: 'El Gran Embolic' } },
];

export const STORY: readonly StoryStep[] = [
  {
    id: 'meet-olma',
    chapter: 1,
    kind: 'talk',
    npc: 'olma',
    outro: 'olma-hello',
    objective: { es: 'Busca a Olma, la guardabosques', ca: "Busca l'Olma, la guardaboscos" },
  },
  {
    // Los sacos de bellotas de Olma (#197): cada familia del bosque necesita justo su número.
    id: 'acorns',
    chapter: 1,
    kind: 'pick',
    npc: 'olma',
    look: 'sacks',
    count: 3,
    item: 'acorn',
    outro: 'olma-path',
    opensZone: 'claro-farolillos',
    helps: 'olma',
    why: 'olma-hello',
    objective: { es: 'Ayuda a Olma a llenar los sacos de bellotas', ca: "Ajuda l'Olma a omplir els sacs de glans" },
  },
  {
    // Cada farolillo encendido, una cría vuelve a su madriguera; con luz se ve el camino al Árbol Hueco.
    id: 'lanterns',
    chapter: 2,
    kind: 'crystals',
    count: 3,
    item: 'lantern',
    beats: [
      { at: 1, scene: 'lantern-one' },
      { at: 2, scene: 'lantern-two' },
    ],
    outro: 'olma-lanterns',
    helps: 'olma',
    why: 'olma-path',
    objective: { es: 'Enciende los farolillos para que las crías vuelvan a casa', ca: 'Encén els fanalets perquè les cries tornin a casa' },
  },
  {
    id: 'meet-cuco',
    chapter: 3,
    kind: 'talk',
    npc: 'cuco',
    outro: 'cuco-castle',
    opensZone: 'arbol-hueco',
    objective: { es: 'Busca a Cuco en el Árbol Hueco', ca: "Busca en Cuco a l'Arbre Buit" },
  },
  {
    id: 'castle-decenas',
    chapter: 3,
    kind: 'castle',
    castle: 'castillo-decenas',
    outro: 'decimon-bell',
    objective: { es: 'Gana las llaves del Castillo de las Decenas', ca: 'Guanya les claus del Castell de les Desenes' },
  },
  {
    id: 'boss',
    chapter: 4,
    kind: 'boss',
    intro: 'enredo-appears',
    outro: 'forest-finale',
    objective: { es: 'Encuentra al Gran Enredo en el corazón del bosque', ca: 'Troba el Gran Embolic al cor del bosc' },
  },
];
