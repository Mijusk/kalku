import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Cumbres del Viento, la séptima región (datos, 15 dic 2026). Se abre al
 * terminar la Costa de los Espejos, por el camino del norte. El Borrón ha
 * puesto ceros en la tabla de Estela, la astrónoma: sin sus cuentas, las
 * criaturas del cielo no bajan, y el Nubarrón tapa las cumbres con niebla.
 * Debate de cuatro: /mnt/project-files/observatorio-nubes/debate/conclusiones.md.
 * El capítulo 5 es el final del curso: la Torre del Reloj, de vuelta en el pueblo.
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'La tabla de ceros', ca: 'La taula de zeros' } },
  { chapter: 2, title: { es: 'El Observatorio de las Nubes', ca: 'L’Observatori dels Núvols' } },
  { chapter: 3, title: { es: 'Las cometas de Bolita', ca: 'Els estels de la Boleta' } },
  { chapter: 4, title: { es: 'El Nubarrón', ca: 'El Nuvolot' } },
  { chapter: 5, title: { es: 'La Torre del Reloj', ca: 'La Torre del Rellotge' } },
];

export const STORY: readonly StoryStep[] = [
  {
    id: 'meet-estela',
    chapter: 1,
    kind: 'talk',
    npc: 'estela',
    outro: 'estela-hello',
    objective: { es: 'Busca a Estela en el refugio', ca: 'Busca l’Estela al refugi' },
  },
  {
    // Las tres noches (lo memorable del debate): contar uno mismo las criaturas del cielo, posadas
    // quietas en sus nubes. Al tenerlas, la tabla de ceros se rellena y el observatorio se abre.
    id: 'three-nights',
    chapter: 1,
    kind: 'crystals',
    count: 3,
    item: 'sky-count',
    beats: [
      { at: 1, scene: 'night-one' },
      { at: 2, scene: 'night-two' },
    ],
    outro: 'estela-castle',
    helps: 'estela',
    why: 'estela-hello',
    objective: { es: 'Cuenta las criaturas del cielo', ca: 'Compta les criatures del cel' },
  },
  {
    // Observatorio de las Nubes: los datos. Estela es la portera; Moda, la Guardiana.
    id: 'castle-nubes',
    chapter: 2,
    kind: 'castle',
    castle: 'observatorio-nubes',
    helps: 'estela',
    why: 'estela-castle',
    outro: 'moda-bell',
    objective: { es: 'Gana las llaves del Observatorio', ca: 'Guanya les claus de l’Observatori' },
  },
  {
    id: 'meet-bernat',
    chapter: 3,
    kind: 'talk',
    npc: 'bernat',
    outro: 'bernat-fog',
    objective: { es: 'Busca al pastor Bernat', ca: 'Busca el pastor Bernat' },
  },
  {
    // Con el viento del Sello de los Datos se apartan los bancos de niebla del camino al collado.
    id: 'fog-banks',
    chapter: 3,
    kind: 'stones',
    count: 2,
    item: 'fog-bank',
    outro: 'fog-done',
    opensZone: 'collado-cometas',
    helps: 'bernat',
    why: 'bernat-fog',
    objective: { es: 'Sopla los bancos de niebla', ca: 'Bufa els bancs de boira' },
  },
  {
    // Las criaturas del collado se llevaron las cometas de Bolita: al ganarles, vuelven.
    id: 'kites',
    chapter: 3,
    kind: 'collect',
    count: 3,
    item: 'kite',
    beats: [
      { at: 1, scene: 'kites-one' },
      { at: 2, scene: 'kites-two' },
    ],
    outro: 'kites-up',
    helps: 'bolita',
    why: 'fog-done',
    objective: { es: 'Sube las cometas del collado', ca: 'Puja els estels del coll' },
  },
  {
    id: 'boss',
    chapter: 4,
    kind: 'boss',
    intro: 'nubarron-appears',
    outro: 'peaks-finale',
    objective: { es: 'Despeja al Nubarrón', ca: 'Esvaeix el Nuvolot' },
  },
  {
    // El final del curso (debate de cuatro del 15 dic, /mnt/project-files/torre-reloj/debate/): con las
    // nueve campanas el reloj del pueblo anda, pero va mal. La Torre del Reloj está en Pradera Uno (`site`
    // del castillo): tres pisos con llave, la revancha con el Gran Borrón, el Cero y la décima campana.
    id: 'torre-reloj',
    chapter: 5,
    kind: 'castle',
    castle: 'torre-reloj',
    helps: 'tecla',
    why: 'clock-call',
    outro: 'tower-shrinks',
    objective: { es: 'Sube a la Torre del Reloj', ca: 'Puja a la Torre del Rellotge' },
  },
];
