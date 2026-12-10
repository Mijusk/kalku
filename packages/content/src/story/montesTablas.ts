import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Montes de las Tablas, la tercera región (multiplicar): capítulos y pasos.
 * Se abre al terminar el Bosque de las Decenas, por el cartel del camino.
 * Se entra por abajo y se sube hasta la cima, donde espera el Gran Alud.
 * Desde el hito 11, las botas de saltos son el poder del Sello de las Tablas:
 * se ganan en la Fortaleza (Cima es la portera) y los acertijos de Eco ya no están.
 * Desde el 10 dic (docs/MISIONES-3.md): los muelles son los de la puerta de la
 * Fortaleza, que salieron volando con el alud, y los cristales del paso
 * despiertan a las marmotas, que duermen hasta que brillan; con el tercero se
 * despierta Eco.
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'La Fortaleza de las Tablas', ca: 'La Fortalesa de les Taules' } },
  { chapter: 2, title: { es: 'Las marmotas dormidas', ca: 'Les marmotes adormides' } },
  { chapter: 3, title: { es: 'La cueva del Eco', ca: "La cova de l'Eco" } },
  { chapter: 4, title: { es: 'El Gran Alud', ca: 'La Gran Allau' } },
];

export const STORY: readonly StoryStep[] = [
  {
    id: 'meet-cima',
    chapter: 1,
    kind: 'talk',
    npc: 'cima',
    outro: 'cima-hello',
    objective: { es: 'Busca a Cima en el refugio', ca: 'Busca la Cima al refugi' },
  },
  {
    id: 'springs',
    chapter: 1,
    kind: 'collect',
    count: 3,
    item: 'spring',
    beats: [
      { at: 1, scene: 'springs-one' },
      { at: 2, scene: 'springs-two' },
    ],
    outro: 'cima-fortress',
    helps: 'cima',
    why: 'cima-hello',
    objective: { es: 'Ayuda a las criaturas saltarinas y recupera los muelles de la puerta', ca: 'Ajuda les criatures saltadores i recupera les molles de la porta' },
  },
  {
    id: 'castle-tablas',
    chapter: 1,
    kind: 'castle',
    castle: 'fortaleza-tablas',
    outro: 'multina-bell',
    objective: { es: 'Gana las llaves de la Fortaleza de las Tablas', ca: 'Guanya les claus de la Fortalesa de les Taules' },
  },
  {
    // Con las botas se sube de n en n escribiendo el número de cada piedra (#140).
    id: 'stone-steps',
    chapter: 1,
    kind: 'stones',
    count: 2,
    item: 'ledge',
    outro: 'stones-climbed',
    opensZone: 'paso-cristales',
    helps: 'cima',
    why: 'cima-stones',
    objective: { es: 'Sube los saltos de piedra con las botas', ca: 'Puja els salts de pedra amb les botes' },
  },
  {
    id: 'ice-crystals',
    chapter: 2,
    kind: 'crystals',
    count: 3,
    item: 'crystal',
    beats: [
      { at: 1, scene: 'ice-one' },
      { at: 2, scene: 'ice-two' },
    ],
    outro: 'ice-lit',
    helps: 'eco',
    why: 'stones-climbed',
    objective: { es: 'Enciende los cristales para despertar a las marmotas', ca: 'Encén els cristalls per despertar les marmotes' },
  },
  {
    id: 'meet-eco',
    chapter: 3,
    kind: 'talk',
    npc: 'eco',
    outro: 'eco-opens',
    opensZone: 'cueva-eco',
    objective: { es: 'Saluda a Eco, que se acaba de despertar', ca: "Saluda l'Eco, que s'acaba de despertar" },
  },
  {
    id: 'boss',
    chapter: 4,
    kind: 'boss',
    intro: 'alud-appears',
    outro: 'mountain-finale',
    objective: { es: 'Sube a la cima y calma al Gran Alud', ca: 'Puja al cim i calma la Gran Allau' },
  },
];
