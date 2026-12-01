import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Lago del Reparto, la cuarta región (dividir, #166). Se abre al terminar los
 * Montes de las Tablas, por el cartel del refugio, y se baja hasta la orilla.
 * El Gran Remolino da vueltas en mitad del lago y lo revuelve todo.
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'La cesta del reparto', ca: 'La cistella del repartiment' } },
  { chapter: 2, title: { es: 'Los farolillos de la cala', ca: 'Els fanalets de la cala' } },
  { chapter: 3, title: { es: 'La gruta de Nácar', ca: 'La gruta de la Nàcar' } },
  { chapter: 4, title: { es: 'El Gran Remolino', ca: 'El Gran Remolí' } },
];

export const STORY: readonly StoryStep[] = [
  {
    id: 'meet-remo',
    chapter: 1,
    kind: 'talk',
    npc: 'remo',
    outro: 'remo-hello',
    objective: { es: 'Busca a Remo en el muelle', ca: 'Busca en Remo al moll' },
  },
  {
    id: 'reeds',
    chapter: 1,
    kind: 'collect',
    count: 3,
    item: 'reed',
    objective: { es: 'Devuelve la chispa a las criaturas del lago y recupera los mimbres', ca: "Torna l'espurna a les criatures de l'estany i recupera els vims" },
  },
  {
    id: 'remo-basket',
    chapter: 1,
    kind: 'talk',
    npc: 'remo',
    outro: 'remo-basket',
    objective: { es: 'Lleva los mimbres a Remo', ca: 'Porta els vims a en Remo' },
  },
  {
    // Con la cesta se reparten los peces en partes iguales y la compuerta se abre (#167).
    id: 'sluices',
    chapter: 1,
    kind: 'stones',
    count: 2,
    item: 'sluice',
    outro: 'sluices-open',
    opensZone: 'cala-compuertas',
    objective: { es: 'Abre las compuertas repartiendo los peces', ca: 'Obre les comportes repartint els peixos' },
  },
  {
    id: 'cove-lanterns',
    chapter: 2,
    kind: 'crystals',
    count: 3,
    item: 'lantern',
    outro: 'lake-lit',
    objective: { es: 'Enciende los farolillos de la cala', ca: 'Encén els fanalets de la cala' },
  },
  {
    id: 'meet-nacar',
    chapter: 3,
    kind: 'talk',
    npc: 'nacar',
    outro: 'nacar-riddles',
    objective: { es: 'Busca a Nácar junto a su gruta', ca: 'Busca la Nàcar al costat de la seva gruta' },
  },
  {
    id: 'riddles',
    chapter: 3,
    kind: 'riddles',
    npc: 'nacar',
    count: 3,
    item: 'rune',
    outro: 'nacar-opens',
    opensZone: 'gruta-nacar',
    objective: { es: 'Resuelve los acertijos de Nácar', ca: 'Resol les endevinalles de la Nàcar' },
  },
  {
    id: 'boss',
    chapter: 4,
    kind: 'boss',
    intro: 'remolino-appears',
    outro: 'lake-finale',
    objective: { es: 'Cruza la pasarela hasta el remolino y calma al Gran Remolino', ca: 'Creua la passarel·la fins al remolí i calma el Gran Remolí' },
  },
];
