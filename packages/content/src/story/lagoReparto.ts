import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Lago del Reparto, la cuarta región (dividir, #166). Se abre al terminar los
 * Montes de las Tablas, por el cartel del refugio, y se baja hasta la orilla.
 * El Gran Remolino da vueltas en mitad del lago y lo revuelve todo.
 * Desde el hito 11, la cesta del reparto es el poder del Sello del Reparto:
 * se gana en el Palacio (Remo es el portero) y los acertijos de Nácar ya no están.
 * Desde el 10 dic (docs/MISIONES-3.md): las criaturas usan los mimbres de Remo
 * para sus nidos, y los farolillos de la cala son para Nácar, que salió a
 * buscar conchas y se ha perdido en el lago a oscuras.
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'El Palacio del Reparto', ca: 'El Palau del Repartiment' } },
  { chapter: 2, title: { es: 'Perdida en la cala', ca: 'Perduda a la cala' } },
  { chapter: 3, title: { es: 'El Molino de los Trozos', ca: 'El Molí dels Trossos' } },
  { chapter: 4, title: { es: 'La gruta de Nácar', ca: 'La gruta de la Nàcar' } },
  { chapter: 5, title: { es: 'El Gran Remolino', ca: 'El Gran Remolí' } },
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
    beats: [
      { at: 1, scene: 'reeds-one' },
      { at: 2, scene: 'reeds-two' },
    ],
    outro: 'remo-palace',
    helps: 'remo',
    why: 'remo-hello',
    objective: { es: 'Recupera los mimbres de Remo', ca: 'Recupera els vims d’en Remo' },
  },
  {
    id: 'castle-reparto',
    chapter: 1,
    kind: 'castle',
    castle: 'palacio-reparto',
    outro: 'mitad-bell',
    objective: { es: 'Gana las llaves del Palacio', ca: 'Guanya les claus del Palau' },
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
    helps: 'remo',
    why: 'remo-sluices',
    objective: { es: 'Abre las compuertas repartiendo los peces', ca: 'Obre les comportes repartint els peixos' },
  },
  {
    id: 'cove-lanterns',
    chapter: 2,
    kind: 'crystals',
    count: 3,
    item: 'lantern',
    beats: [
      { at: 1, scene: 'lake-one' },
      { at: 2, scene: 'lake-two' },
    ],
    outro: 'lake-lit',
    helps: 'nacar',
    why: 'sluices-open',
    objective: { es: 'Enciende los farolillos de la cala', ca: 'Encén els fanalets de la cala' },
  },
  {
    // El trigo del molino: lo llevan las criaturas de la hierba (15 dic).
    id: 'mill-grain',
    chapter: 3,
    kind: 'collect',
    count: 3,
    item: 'grain',
    intro: 'nacar-mill',
    outro: 'grain-back',
    helps: 'nacar',
    why: 'nacar-mill',
    objective: { es: 'Recupera el trigo del molino', ca: 'Recupera el blat del molí' },
  },
  {
    // Molino de los Trozos (15 dic): fracciones. Nácar es la portera; Molán, el Guardián.
    id: 'castle-trozos',
    chapter: 3,
    helps: 'nacar',
    why: 'grain-back',
    kind: 'castle',
    castle: 'molino-trozos',
    outro: 'molan-bell',
    objective: { es: 'Arregla el Molino de los Trozos', ca: 'Arregla el Molí dels Trossos' },
  },
  {
    id: 'meet-nacar',
    chapter: 4,
    kind: 'talk',
    npc: 'nacar',
    outro: 'nacar-opens',
    opensZone: 'gruta-nacar',
    objective: { es: 'Acompaña a Nácar a su gruta', ca: 'Acompanya la Nàcar a la seva gruta' },
  },
  {
    id: 'boss',
    chapter: 5,
    kind: 'boss',
    intro: 'remolino-appears',
    outro: 'lake-finale',
    objective: { es: 'Calma al Gran Remolino', ca: 'Calma el Gran Remolí' },
  },
];
