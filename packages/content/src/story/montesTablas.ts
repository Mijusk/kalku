import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Montes de las Tablas, la tercera región (multiplicar): capítulos y pasos.
 * Se abre al terminar el Bosque de las Decenas, por el cartel del camino.
 * Se entra por abajo y se sube hasta la cima, donde espera el Gran Alud.
 * Desde el hito 11, las botas de saltos son el poder del Sello de las Tablas:
 * se ganan en la Fortaleza (Cima es la portera) y los acertijos de Eco ya no están.
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'La Fortaleza de las Tablas', ca: 'La Fortalesa de les Taules' } },
  { chapter: 2, title: { es: 'Los cristales de hielo', ca: 'Els cristalls de gel' } },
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
    outro: 'cima-fortress',
    objective: { es: 'Devuelve la chispa a las criaturas de los Montes y recupera los muelles', ca: "Torna l'espurna a les criatures de les Muntanyes i recupera les molles" },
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
    objective: { es: 'Prueba las botas en los saltos de piedra', ca: 'Prova les botes als salts de pedra' },
  },
  {
    id: 'ice-crystals',
    chapter: 2,
    kind: 'crystals',
    count: 3,
    item: 'crystal',
    outro: 'ice-lit',
    objective: { es: 'Enciende los cristales de hielo del paso', ca: 'Encén els cristalls de gel del pas' },
  },
  {
    id: 'meet-eco',
    chapter: 3,
    kind: 'talk',
    npc: 'eco',
    outro: 'eco-opens',
    opensZone: 'cueva-eco',
    objective: { es: 'Sube a buscar a Eco, junto a su cueva', ca: "Puja a buscar l'Eco, al costat de la seva cova" },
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
