import type { ChapterInfo, StoryStep } from './story.js';

/**
 * Pradera Uno, la primera región (docs/HISTORIA.md): capítulos y pasos.
 * Desde el hito 11, seis capítulos con dos castillos («castillos por fuera,
 * campanas por dentro»): el puente de Bruno lleva al Castillo de las Sumas y
 * las zarzas de Trufa, a la Torre de las Restas. Los guardados de antes se
 * traducen con `LEGACY_STEPS` (stepIds.ts).
 * Una región nueva es otro fichero como este (docs/JUEGO-SIN-FIN.md).
 */
export const CHAPTERS: readonly ChapterInfo[] = [
  { chapter: 1, title: { es: 'La chispa', ca: "L'espurna" } },
  { chapter: 2, title: { es: 'El puente de Bruno', ca: "El pont d'en Bruno" } },
  { chapter: 3, title: { es: 'El Castillo de las Sumas', ca: 'El Castell de les Sumes' } },
  { chapter: 4, title: { es: 'La muralla de zarzas', ca: "La muralla d'esbarzers" } },
  { chapter: 5, title: { es: 'La Torre de las Restas', ca: 'La Torre de les Restes' } },
  { chapter: 6, title: { es: 'El Gran Borrón', ca: 'El Gran Borrón' } },
];

export const STORY: readonly StoryStep[] = [
  { id: 'prologue', chapter: 1, kind: 'prologue', intro: 'prologue', objective: { es: 'Despierta', ca: 'Desperta’t' } },
  { id: 'create', chapter: 1, kind: 'create', intro: 'uni-hello', objective: { es: 'Crea tu personaje', ca: 'Crea el teu personatge' } },
  {
    id: 'training',
    chapter: 1,
    kind: 'training',
    npc: 'tecla',
    intro: 'tecla-training',
    outro: 'tecla-training-done',
    objective: { es: 'Entrena con la abuela Tecla', ca: "Entrena amb l'àvia Tecla" },
  },
  {
    id: 'first-rescue',
    chapter: 1,
    kind: 'firstRescue',
    outro: 'first-rescue-done',
    objective: { es: 'Ayuda al Sumus Brote asustado', ca: 'Ajuda el Sumus Brot espantat' },
  },
  {
    id: 'meet-bruno',
    chapter: 2,
    kind: 'talk',
    npc: 'bruno',
    outro: 'bruno-bridge',
    objective: { es: 'Habla con Bruno junto al río', ca: 'Parla amb en Bruno vora el riu' },
  },
  {
    // Cinco huecos del puzle de varias soluciones (#197): en el tercero hay un Tachón; el quinto, con giro.
    id: 'bridge',
    chapter: 2,
    kind: 'pick',
    npc: 'bruno',
    look: 'planks',
    count: 5,
    item: 'plank',
    beats: [
      { at: 3, scene: 'bridge-tachon' },
      { at: 4, scene: 'bridge-twist' },
    ],
    outro: 'bruno-fixes',
    opensZone: 'puente-roto',
    helps: 'bruno',
    why: 'bruno-bridge',
    objective: { es: 'Cierra los huecos del puente con los tablones de Bruno', ca: "Tanca els forats del pont amb els taulons d'en Bruno" },
  },
  {
    id: 'meet-pedrolo',
    chapter: 3,
    kind: 'talk',
    npc: 'pedrolo',
    outro: 'pedrolo-castle',
    objective: { es: 'Habla con Pedrolo en la puerta del castillo', ca: 'Parla amb en Pedrolo a la porta del castell' },
  },
  {
    id: 'castle-sumas',
    chapter: 3,
    kind: 'castle',
    castle: 'castillo-sumas',
    outro: 'aina-bell',
    objective: { es: 'Gana las llaves del Castillo de las Sumas', ca: 'Guanya les claus del Castell de les Sumes' },
  },
  {
    id: 'tecla-trufa',
    chapter: 4,
    kind: 'talk',
    npc: 'tecla',
    outro: 'tecla-trufa',
    objective: { es: 'Escucha la campana con la abuela Tecla', ca: "Escolta la campana amb l'àvia Tecla" },
  },
  {
    id: 'meet-lina',
    chapter: 4,
    kind: 'talk',
    npc: 'lina',
    outro: 'lina-cave',
    opensZone: 'cueva',
    objective: { es: 'Busca a Lina en la cueva', ca: 'Busca la Lina a la cova' },
  },
  {
    id: 'crystals',
    chapter: 4,
    kind: 'crystals',
    count: 3,
    item: 'crystal',
    helps: 'lina',
    why: 'lina-cave',
    objective: { es: 'Enciende los cristales de la cueva', ca: 'Encén els cristalls de la cova' },
  },
  {
    id: 'lina-light',
    chapter: 4,
    kind: 'talk',
    npc: 'lina',
    outro: 'trufa-freed',
    objective: { es: 'Libera a Trufa con Lina', ca: 'Allibera la Trufa amb la Lina' },
  },
  {
    // Tres capas de la muralla: Trufa come justo lo que dice su barriga; la última, con giro.
    id: 'brambles',
    chapter: 4,
    kind: 'pick',
    npc: 'trufa',
    look: 'brambles',
    count: 3,
    item: 'bramble',
    beats: [{ at: 2, scene: 'brambles-twist' }],
    outro: 'brambles-gone',
    opensZone: 'muralla-zarzas',
    helps: 'trufa',
    why: 'trufa-freed',
    objective: { es: 'Dale a Trufa las zarzas justas para su hambre', ca: 'Dona a la Trufa els esbarzers justos per a la seva gana' },
  },
  {
    id: 'lina-tower',
    chapter: 5,
    kind: 'talk',
    npc: 'lina',
    outro: 'lina-tower',
    objective: { es: 'Habla con Lina en la puerta de la torre', ca: 'Parla amb la Lina a la porta de la torre' },
  },
  {
    id: 'castle-restas',
    chapter: 5,
    kind: 'castle',
    castle: 'torre-restas',
    outro: 'quito-bell',
    objective: { es: 'Gana las llaves de la Torre de las Restas', ca: 'Guanya les claus de la Torre de les Restes' },
  },
  {
    id: 'boss',
    chapter: 6,
    kind: 'boss',
    intro: 'borron-appears',
    outro: 'finale',
    objective: { es: 'Encuentra al Gran Borrón en el claro del este', ca: "Troba el Gran Borrón a la clariana de l'est" },
  },
];
