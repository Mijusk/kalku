import { validateLook, type CreatureLook } from '@kalku/art';
import type { ManiaId } from './manias.js';
import { getSkill, SKILL_IDS, type Localized, type SkillId, type SkillOperator } from '@kalku/exercises';

/**
 * Familias de criaturas (kalkus). La familia decide la operación: a un
 * sumus se le gana sumando, a un restus restando, a un multiplus
 * multiplicando y a un repartus dividiendo. Los problemus (problemas con enunciado) mezclan
 * operaciones y el niño decide cuál toca.
 */
export type CreatureFamily = 'sumus' | 'restus' | 'multiplus' | 'repartus' | 'problemus';

export interface FamilyDefinition {
  id: CreatureFamily;
  operator: SkillOperator;
  /** Invariable: «un sumus», «dos sumus». */
  name: Localized;
}

export const FAMILIES: readonly FamilyDefinition[] = [
  { id: 'sumus', operator: '+', name: { es: 'sumus', ca: 'sumus' } },
  { id: 'restus', operator: '-', name: { es: 'restus', ca: 'restus' } },
  { id: 'multiplus', operator: '*', name: { es: 'multiplus', ca: 'multiplus' } },
  { id: 'repartus', operator: '/', name: { es: 'repartus', ca: 'repartus' } },
  { id: 'problemus', operator: 'mixed', name: { es: 'problemus', ca: 'problemus' } },
];

/** El símbolo que lleva en la tripa una criatura de cada operación. */
export function familySign(operator: SkillOperator): CreatureLook['sign'] {
  if (operator === 'mixed') return '±';
  if (operator === '/') return '÷';
  return operator === '*' ? '×' : operator;
}

export type CreatureId =
  | 'sumus-brote'
  | 'sumus-trebol'
  | 'sumus-roble'
  | 'restus-gota'
  | 'restus-bruma'
  | 'restus-sombra'
  | 'problemus-cuentin'
  | 'sumus-pina'
  | 'sumus-helecho'
  | 'restus-musgo'
  | 'sumus-bellota'
  | 'restus-seta'
  | 'problemus-corteza'
  | 'problemus-hormiga'
  | 'problemus-ardilla'
  | 'problemus-hucha'
  | 'problemus-castana'
  | 'problemus-copito'
  | 'problemus-roseta'
  | 'problemus-solete'
  | 'multiplus-roca'
  | 'multiplus-nieve'
  | 'multiplus-carambano'
  | 'multiplus-cumbre'
  | 'problemus-mochila'
  | 'repartus-concha'
  | 'repartus-nenufar'
  | 'repartus-ola'
  | 'problemus-barca'
  | 'repartus-harina'
  | 'repartus-espiga'
  | 'repartus-aspa'
  | 'problemus-moneda'
  | 'problemus-cinta'
  | 'problemus-pesa'
  | 'problemus-cantaro'
  | 'problemus-vertice'
  | 'problemus-baldosa'
  | 'problemus-gemelo'
  | 'problemus-brujula'
  | 'problemus-palito'
  | 'problemus-tabla'
  | 'problemus-barra'
  | 'problemus-veleta'
  | 'problemus-tarro'
  | 'problemus-campanita'
  | 'problemus-cuarto'
  | 'problemus-minutero'
  | 'problemus-reloj-arena'
  | 'problemus-almanaque'
  | 'problemus-brinco';

export interface CreatureDefinition {
  id: CreatureId;
  family: CreatureFamily;
  /** Los ejercicios que hay que resolver para ganarle. */
  skill: SkillId;
  name: Localized;
  /** Una frase corta para el niño. */
  description: Localized;
  hp: number;
  /** Clave de la textura que el juego genera a partir de `look`. */
  sprite: string;
  /** Sus piezas: cuerpo, cabeza, ojos y colores. El dibujo sale de aquí (`@kalku/art`). */
  look: CreatureLook;
  /** Nombre pendiente de aprobar por Luis. */
  provisional: boolean;
  /** Los jefes nunca se pueden rescatar. Ausente cuenta como false. */
  boss?: boolean;
  /** Página del álbum: la región donde vive (id de su historia) o `eventos`. */
  album: string;
  /**
   * Criatura invitada de un evento de temporada (id del evento, `events.ts`).
   * Solo sale en el mapa durante sus fechas y sus ejercicios son los que le
   * tocan al niño (su `skill` es solo nominal). Nunca sale por su habilidad.
   */
  guest?: string;
  /** Su manía en el duelo (#216), si no es la de su familia (`FAMILY_MANIA`). */
  mania?: ManiaId;
  /**
   * Visitante del mapa (#180, Brinco): no sale en la hierba ni se combate con
   * ella; se alcanza siguiéndole las huellas. Va en la página de invitados,
   * nunca sale brillante y no tiene ficha de estudio.
   */
  visitor?: boolean;
}

/** Página del álbum de las criaturas invitadas de los eventos. */
export const EVENTS_ALBUM = 'eventos';

/**
 * Criaturas, una por habilidad y en orden de currículo (Pradera Uno, Bosque de las Decenas, Montes de las Tablas y Lago del Reparto).
 * Añadir una criatura es añadir una entrada aquí, con sus piezas en `look`; no toca lógica.
 */
export const CREATURES: readonly CreatureDefinition[] = [
  {
    id: 'sumus-brote',
    family: 'sumus',
    skill: 'add-within-10',
    name: { es: 'Sumus Brote', ca: 'Sumus Brot' },
    description: { es: 'Cada vez que suma, le sale una hoja.', ca: 'Cada cop que suma, li surt una fulla.' },
    hp: 20,
    sprite: 'creature-sumus-brote',
    look: { ramp: 'verde', body: 'round', top: 'sprout', eyes: 'big', cheeks: true, sign: '+' },
    provisional: false,
    album: 'pradera-uno',
  },
  {
    id: 'restus-gota',
    family: 'restus',
    skill: 'sub-within-10',
    name: { es: 'Restus Gota', ca: 'Restus Gota' },
    description: { es: 'Gotea y se hace pequeñito.', ca: 'Degota i es fa petitet.' },
    hp: 20,
    sprite: 'creature-restus-gota',
    look: { ramp: 'azul', body: 'drop', top: 'droplet', eyes: 'big', sign: '-' },
    provisional: false,
    album: 'pradera-uno',
  },
  {
    id: 'sumus-trebol',
    family: 'sumus',
    skill: 'add-within-20-no-carry',
    name: { es: 'Sumus Trébol', ca: 'Sumus Trèvol' },
    description: { es: 'Junta hojas hasta llegar a veinte.', ca: 'Ajunta fulles fins a arribar a vint.' },
    hp: 30,
    sprite: 'creature-sumus-trebol',
    look: { ramp: 'verde', body: 'pear', top: 'ears', eyes: 'small', spots: true, sign: '+' },
    provisional: false,
    album: 'pradera-uno',
  },
  {
    id: 'restus-bruma',
    family: 'restus',
    skill: 'sub-within-20-no-borrow',
    name: { es: 'Restus Bruma', ca: 'Restus Boira' },
    description: { es: 'Esconde números entre la niebla.', ca: 'Amaga nombres dins la boira.' },
    hp: 30,
    sprite: 'creature-restus-bruma',
    look: { ramp: 'gris', body: 'bean', top: 'puff', eyes: 'sleepy', cheeks: true, sign: '-' },
    provisional: false,
    album: 'pradera-uno',
  },
  {
    id: 'sumus-roble',
    family: 'sumus',
    skill: 'add-within-20-carry',
    name: { es: 'Sumus Roble', ca: 'Sumus Roure' },
    description: { es: 'Fuerte y viejo: siempre se lleva una.', ca: 'Fort i vell: sempre en porta una.' },
    hp: 40,
    sprite: 'creature-sumus-roble',
    look: { ramp: 'marron', body: 'bean', top: 'sprout', eyes: 'small', spots: true, sign: '+' },
    provisional: false,
    album: 'pradera-uno',
  },
  {
    id: 'restus-sombra',
    family: 'restus',
    skill: 'sub-within-20-borrow',
    name: { es: 'Restus Sombra', ca: 'Restus Ombra' },
    description: { es: 'Pide prestado a la decena de al lado.', ca: 'Demana prestat a la desena del costat.' },
    hp: 40,
    sprite: 'creature-restus-sombra',
    look: { ramp: 'morado', body: 'pear', top: 'horns', eyes: 'small', sign: '-' },
    provisional: false,
    album: 'pradera-uno',
  },
  {
    id: 'problemus-cuentin',
    family: 'problemus',
    skill: 'word-problems-within-10',
    name: { es: 'Problemus Cuentín', ca: 'Problemus Contin' },
    description: { es: 'Siempre tiene una historia que contar.', ca: 'Sempre té una història per explicar.' },
    hp: 25,
    sprite: 'creature-problemus-cuentin',
    look: { ramp: 'naranja', body: 'round', top: 'antenna', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'pradera-uno',
  },
  // Bosque de las Decenas (números hasta 100).
  {
    id: 'sumus-pina',
    family: 'sumus',
    skill: 'tens-units',
    name: { es: 'Sumus Piña', ca: 'Sumus Pinya' },
    description: { es: 'Guarda los piñones de diez en diez.', ca: 'Guarda els pinyons de deu en deu.' },
    hp: 30,
    sprite: 'creature-sumus-pina',
    look: { ramp: 'marron', body: 'pear', top: 'sprout', eyes: 'big', spots: true, sign: '+' },
    provisional: false,
    album: 'bosque-decenas',
  },
  {
    id: 'sumus-helecho',
    family: 'sumus',
    skill: 'add-within-100-no-carry',
    name: { es: 'Sumus Helecho', ca: 'Sumus Falguera' },
    description: { es: 'Le crecen las hojas por decenas.', ca: 'Li creixen les fulles per desenes.' },
    hp: 40,
    sprite: 'creature-sumus-helecho',
    look: { ramp: 'verde', body: 'round', top: 'ears', eyes: 'big', cheeks: true, sign: '+' },
    provisional: false,
    album: 'bosque-decenas',
  },
  {
    id: 'restus-musgo',
    family: 'restus',
    skill: 'sub-within-100-no-borrow',
    name: { es: 'Restus Musgo', ca: 'Restus Molsa' },
    description: { es: 'Blandito y callado: borra sin hacer ruido.', ca: 'Tou i callat: esborra sense fer soroll.' },
    hp: 40,
    sprite: 'creature-restus-musgo',
    look: { ramp: 'verde', body: 'bean', top: 'puff', eyes: 'sleepy', sign: '-' },
    provisional: false,
    album: 'bosque-decenas',
  },
  {
    id: 'sumus-bellota',
    family: 'sumus',
    skill: 'add-within-100-carry',
    name: { es: 'Sumus Bellota', ca: 'Sumus Gla' },
    description: { es: 'Cuando junta diez bellotas, hace una decena.', ca: 'Quan ajunta deu glans, fa una desena.' },
    hp: 50,
    sprite: 'creature-sumus-bellota',
    look: { ramp: 'naranja', body: 'bean', top: 'antenna', eyes: 'small', spots: true, sign: '+' },
    provisional: false,
    album: 'bosque-decenas',
  },
  {
    id: 'restus-seta',
    family: 'restus',
    skill: 'sub-within-100-borrow',
    name: { es: 'Restus Seta', ca: 'Restus Bolet' },
    description: { es: 'Rompe una decena para poder quitar.', ca: 'Trenca una desena per poder treure.' },
    hp: 50,
    sprite: 'creature-restus-seta',
    look: { ramp: 'rosa', body: 'round', top: 'horns', eyes: 'small', spots: true, sign: '-' },
    provisional: false,
    album: 'bosque-decenas',
  },
  {
    id: 'problemus-corteza',
    family: 'problemus',
    skill: 'word-problems-within-100',
    name: { es: 'Problemus Corteza', ca: 'Problemus Escorça' },
    description: { es: 'Lleva historias escritas en la corteza.', ca: "Porta històries escrites a l'escorça." },
    hp: 35,
    sprite: 'creature-problemus-corteza',
    look: { ramp: 'marron', body: 'drop', top: 'antenna', eyes: 'big', cheeks: true, sign: '±' },
    provisional: false,
    album: 'bosque-decenas',
  },
  // También en el Bosque: contar y comparar hasta 199 y los euros (currículo del ciclo inicial).
  // Nombres pendientes de aprobar por Luis.
  {
    id: 'problemus-hormiga',
    family: 'problemus',
    skill: 'count-within-199',
    name: { es: 'Problemus Hormiga', ca: 'Problemus Formiga' },
    description: { es: 'Camina en fila y nunca se salta un número.', ca: 'Camina en fila i mai no se salta cap nombre.' },
    hp: 35,
    sprite: 'creature-problemus-hormiga',
    look: { ramp: 'rosa', body: 'bean', top: 'antenna', eyes: 'small', sign: '±' },
    provisional: true,
    album: 'bosque-decenas',
  },
  {
    id: 'problemus-ardilla',
    family: 'problemus',
    skill: 'compare-within-199',
    name: { es: 'Problemus Ardilla', ca: 'Problemus Esquirol' },
    description: { es: 'Siempre sabe qué montón de piñones es más grande.', ca: 'Sempre sap quin munt de pinyons és més gran.' },
    hp: 35,
    sprite: 'creature-problemus-ardilla',
    look: { ramp: 'naranja', body: 'pear', top: 'ears', eyes: 'big', spots: true, sign: '±' },
    provisional: true,
    album: 'bosque-decenas',
  },
  {
    id: 'problemus-hucha',
    family: 'problemus',
    skill: 'money-within-50',
    name: { es: 'Problemus Hucha', ca: 'Problemus Guardiola' },
    description: { es: 'Guarda monedas y billetes, y cuenta el cambio sin equivocarse.', ca: 'Guarda monedes i bitllets, i compta el canvi sense equivocar-se.' },
    hp: 35,
    sprite: 'creature-problemus-hucha',
    look: { ramp: 'amarillo', body: 'bean', top: 'none', eyes: 'sleepy', cheeks: true, sign: '±' },
    provisional: true,
    album: 'bosque-decenas',
  },
  // Montes de las Tablas (multiplicar). Nombres pendientes de aprobar por Luis.
  {
    id: 'multiplus-roca',
    family: 'multiplus',
    skill: 'mult-2-5-10',
    name: { es: 'Multiplus Roca', ca: 'Multiplus Roca' },
    description: { es: 'Salta de 2 en 2, de 5 en 5 y de 10 en 10.', ca: 'Salta de 2 en 2, de 5 en 5 i de 10 en 10.' },
    hp: 40,
    sprite: 'creature-multiplus-roca',
    look: { ramp: 'gris', body: 'bean', top: 'none', eyes: 'big', cheeks: true, sign: '×' },
    provisional: true,
    album: 'montes-tablas',
  },
  {
    id: 'multiplus-nieve',
    family: 'multiplus',
    skill: 'mult-3-4',
    name: { es: 'Multiplus Nieve', ca: 'Multiplus Neu' },
    description: { es: 'Hace bolas de nieve de 3 en 3 y de 4 en 4.', ca: 'Fa boles de neu de 3 en 3 i de 4 en 4.' },
    hp: 45,
    sprite: 'creature-multiplus-nieve',
    look: { ramp: 'azul', body: 'round', top: 'puff', eyes: 'big', cheeks: true, sign: '×' },
    provisional: true,
    album: 'montes-tablas',
  },
  {
    id: 'multiplus-carambano',
    family: 'multiplus',
    skill: 'mult-6-7',
    name: { es: 'Multiplus Carámbano', ca: 'Multiplus Caramell' },
    description: { es: 'Cuelga del tejado en filas iguales.', ca: 'Penja de la teulada en files iguals.' },
    hp: 50,
    sprite: 'creature-multiplus-carambano',
    look: { ramp: 'azul', body: 'drop', top: 'horns', eyes: 'small', spots: true, sign: '×' },
    provisional: true,
    album: 'montes-tablas',
  },
  {
    id: 'multiplus-cumbre',
    family: 'multiplus',
    skill: 'mult-8-9',
    name: { es: 'Multiplus Cumbre', ca: 'Multiplus Cim' },
    description: { es: 'Desde arriba lo ve todo en filas y columnas.', ca: 'Des de dalt ho veu tot en files i columnes.' },
    hp: 50,
    sprite: 'creature-multiplus-cumbre',
    look: { ramp: 'morado', body: 'pear', top: 'ears', eyes: 'sleepy', sign: '×' },
    provisional: true,
    album: 'montes-tablas',
  },
  {
    id: 'problemus-mochila',
    family: 'problemus',
    skill: 'word-problems-mult',
    name: { es: 'Problemus Mochila', ca: 'Problemus Motxilla' },
    description: { es: 'Lleva grupos de cosas en cada bolsillo.', ca: 'Porta grups de coses a cada butxaca.' },
    hp: 40,
    sprite: 'creature-problemus-mochila',
    look: { ramp: 'naranja', body: 'bean', top: 'antenna', eyes: 'big', cheeks: true, spots: true, sign: '±' },
    provisional: true,
    album: 'montes-tablas',
  },
  // Lago del Reparto: dividir (nombres pendientes de aprobar por Luis).
  {
    id: 'repartus-concha',
    family: 'repartus',
    skill: 'div-share',
    name: { es: 'Repartus Concha', ca: 'Repartus Petxina' },
    description: { es: 'Guarda perlas y las reparte a partes iguales.', ca: 'Guarda perles i les reparteix a parts iguals.' },
    hp: 45,
    sprite: 'creature-repartus-concha',
    look: { ramp: 'rosa', body: 'round', top: 'none', eyes: 'big', cheeks: true, sign: '÷' },
    provisional: true,
    album: 'lago-reparto',
  },
  {
    id: 'repartus-nenufar',
    family: 'repartus',
    skill: 'div-tables',
    name: { es: 'Repartus Nenúfar', ca: 'Repartus Nenúfar' },
    description: { es: 'En cada hoja pone las mismas ranas.', ca: 'A cada fulla hi posa les mateixes granotes.' },
    hp: 50,
    sprite: 'creature-repartus-nenufar',
    look: { ramp: 'verde', body: 'bean', top: 'sprout', eyes: 'small', spots: true, sign: '÷' },
    provisional: true,
    album: 'lago-reparto',
  },
  {
    id: 'repartus-ola',
    family: 'repartus',
    skill: 'div-remainder',
    name: { es: 'Repartus Ola', ca: 'Repartus Onada' },
    description: { es: 'Lo que no cabe, lo deja en la orilla.', ca: 'El que no hi cap, ho deixa a la vora.' },
    hp: 55,
    sprite: 'creature-repartus-ola',
    look: { ramp: 'azul', body: 'drop', top: 'droplet', eyes: 'sleepy', cheeks: true, sign: '÷' },
    provisional: true,
    album: 'lago-reparto',
  },
  {
    id: 'problemus-barca',
    family: 'problemus',
    skill: 'word-problems-div',
    name: { es: 'Problemus Barca', ca: 'Problemus Barca' },
    description: { es: 'Lleva cosas de isla en isla y nunca deja a nadie sin su parte.', ca: "Porta coses d'illa en illa i mai no deixa ningú sense la seva part." },
    hp: 45,
    sprite: 'creature-problemus-barca',
    look: { ramp: 'marron', body: 'pear', top: 'antenna', eyes: 'big', spots: true, sign: '±' },
    provisional: true,
    album: 'lago-reparto',
  },
  // Molino de los Trozos (15 dic): fracciones. Repartus, porque partir en trozos iguales es repartir. Nombres provisionales.
  {
    id: 'repartus-harina',
    family: 'repartus',
    skill: 'frac-read',
    name: { es: 'Repartus Harina', ca: 'Repartus Farina' },
    description: { es: 'Se pinta a trozos de harina: nunca todos a la vez.', ca: 'Es pinta a trossos de farina: mai tots alhora.' },
    hp: 45,
    sprite: 'creature-repartus-harina',
    look: { ramp: 'gris', body: 'bean', top: 'ears', eyes: 'big', cheeks: true, sign: '÷' },
    provisional: true,
    album: 'lago-reparto',
  },
  {
    id: 'repartus-espiga',
    family: 'repartus',
    skill: 'frac-of',
    name: { es: 'Repartus Espiga', ca: 'Repartus Espiga' },
    description: { es: 'Cuenta los granos de su espiga en grupos iguales.', ca: 'Compta els grans de la seva espiga en grups iguals.' },
    hp: 50,
    sprite: 'creature-repartus-espiga',
    look: { ramp: 'amarillo', body: 'pear', top: 'sprout', eyes: 'small', spots: true, sign: '÷' },
    provisional: true,
    album: 'lago-reparto',
  },
  {
    id: 'repartus-aspa',
    family: 'repartus',
    skill: 'frac-compare',
    name: { es: 'Repartus Aspa', ca: 'Repartus Aspa' },
    description: { es: 'Gira con el viento y sabe qué trozo es más grande.', ca: 'Gira amb el vent i sap quin tros és més gran.' },
    hp: 50,
    sprite: 'creature-repartus-aspa',
    look: { ramp: 'marron', body: 'round', top: 'antenna', eyes: 'sleepy', cheeks: true, sign: '÷' },
    provisional: true,
    album: 'lago-reparto',
  },
  // Castillo del Mercado (15 dic): el cambio y la medida. Nombres provisionales; viven en el Valle del Mercado.
  {
    id: 'problemus-moneda',
    family: 'problemus',
    skill: 'money-change-100',
    name: { es: 'Problemus Moneda', ca: 'Problemus Moneda' },
    description: { es: 'Siempre devuelve el cambio justo, ni un euro más.', ca: 'Sempre torna el canvi just, ni un euro més.' },
    hp: 50,
    sprite: 'creature-problemus-moneda',
    look: { ramp: 'amarillo', body: 'round', top: 'antenna', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'valle-mercado',
  },
  {
    id: 'problemus-cinta',
    family: 'problemus',
    skill: 'measure-length',
    name: { es: 'Problemus Cinta', ca: 'Problemus Cinta' },
    description: { es: 'Se estira de 100 en 100 centímetros: un metro cada vez.', ca: 'S’estira de 100 en 100 centímetres: un metre cada vegada.' },
    hp: 50,
    sprite: 'creature-problemus-cinta',
    look: { ramp: 'morado', body: 'bean', top: 'ears', eyes: 'small', spots: true, sign: '±' },
    provisional: true,
    album: 'valle-mercado',
  },
  {
    id: 'problemus-pesa',
    family: 'problemus',
    skill: 'measure-mass',
    name: { es: 'Problemus Pesa', ca: 'Problemus Pes' },
    description: { es: 'Pesada y tranquila: junta sus pesitas hasta llegar al kilo.', ca: 'Pesada i tranquil·la: ajunta els seus pesets fins a arribar al quilo.' },
    hp: 55,
    sprite: 'creature-problemus-pesa',
    look: { ramp: 'gris', body: 'pear', top: 'sprout', eyes: 'sleepy', spots: true, sign: '±' },
    provisional: true,
    album: 'valle-mercado',
  },
  {
    id: 'problemus-cantaro',
    family: 'problemus',
    skill: 'measure-capacity',
    name: { es: 'Problemus Cántaro', ca: 'Problemus Càntir' },
    description: { es: 'Lleva agua en la cabeza y sabe cuánto le falta para el litro.', ca: 'Porta aigua al cap i sap quant li falta per al litre.' },
    hp: 55,
    sprite: 'creature-problemus-cantaro',
    look: { ramp: 'azul', body: 'pear', top: 'antenna', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'valle-mercado',
  },
  // Castillo de los Espejos (15 dic): la geometría. Nombres provisionales; viven en la Costa de los Espejos.
  {
    id: 'problemus-vertice',
    family: 'problemus',
    skill: 'geo-sides',
    name: { es: 'Problemus Vértice', ca: 'Problemus Vèrtex' },
    description: { es: 'Tiene una punta por cada esquina y presume de todas.', ca: 'Té una punxa per cada cantonada i presumeix de totes.' },
    hp: 45,
    sprite: 'creature-problemus-vertice',
    look: { ramp: 'naranja', body: 'drop', top: 'horns', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'costa-espejos',
  },
  {
    id: 'problemus-baldosa',
    family: 'problemus',
    skill: 'geo-perimeter',
    name: { es: 'Problemus Baldosa', ca: 'Problemus Rajola' },
    description: { es: 'Pasea por el borde de las baldosas, nunca por el medio.', ca: 'Passeja per la vora de les rajoles, mai pel mig.' },
    hp: 45,
    sprite: 'creature-problemus-baldosa',
    look: { ramp: 'gris', body: 'round', top: 'none', eyes: 'small', spots: true, sign: '±' },
    provisional: true,
    album: 'costa-espejos',
  },
  {
    id: 'problemus-gemelo',
    family: 'problemus',
    skill: 'geo-symmetry',
    name: { es: 'Problemus Gemelo', ca: 'Problemus Bessó' },
    description: { es: 'Cuando se mira en el agua, saluda a su gemelo.', ca: 'Quan es mira a l’aigua, saluda el seu bessó.' },
    hp: 45,
    sprite: 'creature-problemus-gemelo',
    look: { ramp: 'azul', body: 'bean', top: 'ears', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'costa-espejos',
  },
  {
    id: 'problemus-brujula',
    family: 'problemus',
    skill: 'geo-path',
    name: { es: 'Problemus Brújula', ca: 'Problemus Brúixola' },
    description: { es: 'Cuenta sus pasos de casilla en casilla para no perderse.', ca: 'Compta els passos de casella en casella per no perdre’s.' },
    hp: 45,
    sprite: 'creature-problemus-brujula',
    look: { ramp: 'rosa', body: 'pear', top: 'antenna', eyes: 'sleepy', sign: '±' },
    provisional: true,
    album: 'costa-espejos',
  },
  // Observatorio de las Nubes (15 dic): los datos. Nombres provisionales; viven en las Cumbres del Viento.
  {
    id: 'problemus-palito',
    family: 'problemus',
    skill: 'data-tally',
    name: { es: 'Problemus Palito', ca: 'Problemus Bastonet' },
    description: { es: 'Apunta un palito por cada cosa que ve, y al quinto los cruza.', ca: 'Apunta un bastonet per cada cosa que veu, i al cinquè els travessa.' },
    hp: 45,
    sprite: 'creature-problemus-palito',
    look: { ramp: 'gris', body: 'bean', top: 'antenna', eyes: 'small', sign: '±' },
    provisional: true,
    album: 'cumbres-viento',
  },
  {
    id: 'problemus-tabla',
    family: 'problemus',
    skill: 'data-read',
    name: { es: 'Problemus Tablita', ca: 'Problemus Tauleta' },
    description: { es: 'Lleva una libreta con filas y no se salta ninguna.', ca: 'Porta una llibreta amb fileres i no se’n salta cap.' },
    hp: 45,
    sprite: 'creature-problemus-tabla',
    look: { ramp: 'azul', body: 'round', top: 'ears', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'cumbres-viento',
  },
  {
    id: 'problemus-barra',
    family: 'problemus',
    skill: 'data-compare',
    name: { es: 'Problemus Barrita', ca: 'Problemus Barreta' },
    description: { es: 'Se estira como una barra para ver quién es más alto.', ca: 'S’estira com una barra per veure qui és més alt.' },
    hp: 45,
    sprite: 'creature-problemus-barra',
    look: { ramp: 'naranja', body: 'pear', top: 'none', eyes: 'sleepy', spots: true, sign: '±' },
    provisional: true,
    album: 'cumbres-viento',
  },
  {
    id: 'problemus-veleta',
    family: 'problemus',
    skill: 'data-mode',
    name: { es: 'Problemus Veleta', ca: 'Problemus Penell' },
    description: { es: 'Siempre mira hacia donde sopla más veces el viento.', ca: 'Sempre mira cap on bufa més vegades el vent.' },
    hp: 45,
    sprite: 'creature-problemus-veleta',
    look: { ramp: 'rosa', body: 'drop', top: 'horns', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'cumbres-viento',
  },
  {
    id: 'problemus-tarro',
    family: 'problemus',
    skill: 'data-chance',
    name: { es: 'Problemus Tarro', ca: 'Problemus Pot' },
    description: { es: 'Lleva un tarro abierto y deja mirar dentro antes de pensar qué saldrá.', ca: 'Porta un pot obert i deixa mirar-hi a dins abans de pensar què sortirà.' },
    hp: 45,
    sprite: 'creature-problemus-tarro',
    look: { ramp: 'morado', body: 'round', top: 'puff', eyes: 'small', cheeks: true, sign: '±' },
    provisional: true,
    album: 'cumbres-viento',
  },
  // Torre del Reloj (el final de 3.º, 15 dic): la hora y el calendario. Viven en el pueblo de Pradera Uno.
  {
    id: 'problemus-campanita',
    family: 'problemus',
    skill: 'time-hour',
    name: { es: 'Problemus Campanita', ca: 'Problemus Campaneta' },
    description: { es: 'Suena una vez en cada hora en punto y otra a la media.', ca: 'Sona una vegada a cada hora en punt i una altra a dos quarts.' },
    hp: 45,
    sprite: 'creature-problemus-campanita',
    look: { ramp: 'amarillo', body: 'round', top: 'puff', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: 'pradera-uno',
  },
  {
    id: 'problemus-cuarto',
    family: 'problemus',
    skill: 'time-quarter',
    name: { es: 'Problemus Cuarto', ca: 'Problemus Quart' },
    description: { es: 'Se come el reloj a trocitos: un cuarto, dos cuartos, tres cuartos.', ca: 'Es menja el rellotge a trossets: un quart, dos quarts, tres quarts.' },
    hp: 45,
    sprite: 'creature-problemus-cuarto',
    look: { ramp: 'naranja', body: 'drop', top: 'horns', eyes: 'small', cheeks: true, sign: '±' },
    provisional: true,
    album: 'pradera-uno',
  },
  {
    id: 'problemus-minutero',
    family: 'problemus',
    skill: 'time-minutes',
    name: { es: 'Problemus Minutero', ca: 'Problemus Minutera' },
    description: { es: 'Da saltitos de cinco en cinco alrededor del reloj.', ca: 'Fa saltirons de cinc en cinc al voltant del rellotge.' },
    hp: 45,
    sprite: 'creature-problemus-minutero',
    look: { ramp: 'azul', body: 'round', top: 'sprout', eyes: 'big', spots: true, sign: '±' },
    provisional: true,
    album: 'pradera-uno',
  },
  {
    id: 'problemus-reloj-arena',
    family: 'problemus',
    skill: 'time-duration',
    name: { es: 'Problemus Arena', ca: 'Problemus Sorra' },
    description: { es: 'Lleva un reloj de arena y siempre sabe cuánto falta.', ca: 'Porta un rellotge de sorra i sempre sap quant falta.' },
    hp: 45,
    sprite: 'creature-problemus-reloj-arena',
    look: { ramp: 'marron', body: 'drop', top: 'none', eyes: 'small', cheeks: true, sign: '±' },
    provisional: true,
    album: 'pradera-uno',
  },
  {
    id: 'problemus-almanaque',
    family: 'problemus',
    skill: 'time-calendar',
    name: { es: 'Problemus Almanaque', ca: 'Problemus Calendari' },
    description: { es: 'Arranca una hoja cada mañana y la guarda en el bolsillo.', ca: 'Arrenca un full cada matí i el guarda a la butxaca.' },
    hp: 45,
    sprite: 'creature-problemus-almanaque',
    look: { ramp: 'rosa', body: 'round', top: 'horns', eyes: 'big', spots: true, sign: '±' },
    provisional: true,
    album: 'pradera-uno',
  },
  // Invitadas de los eventos de temporada (events.ts). Nombres pendientes de aprobar por Luis.
  {
    id: 'problemus-castana',
    family: 'problemus',
    skill: 'word-problems-within-10',
    name: { es: 'Problemus Castaña', ca: 'Problemus Castanya' },
    description: { es: 'Llega con el otoño, calentita y con pinchos suaves.', ca: 'Arriba amb la tardor, calentona i amb punxes suaus.' },
    hp: 30,
    sprite: 'creature-problemus-castana',
    look: { ramp: 'marron', body: 'round', top: 'horns', eyes: 'big', cheeks: true, spots: true, sign: '±' },
    provisional: true,
    album: EVENTS_ALBUM,
    guest: 'castanyada',
  },
  {
    id: 'problemus-copito',
    family: 'problemus',
    skill: 'word-problems-within-10',
    name: { es: 'Problemus Copito', ca: 'Problemus Floquet' },
    description: { es: 'Cae con la primera nieve y nunca tiene frío.', ca: 'Cau amb la primera neu i mai no té fred.' },
    hp: 30,
    sprite: 'creature-problemus-copito',
    look: { ramp: 'gris', body: 'round', top: 'puff', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: EVENTS_ALBUM,
    guest: 'navidad',
  },
  {
    id: 'problemus-roseta',
    family: 'problemus',
    skill: 'word-problems-within-10',
    name: { es: 'Problemus Roseta', ca: 'Problemus Roseta' },
    description: { es: 'Huele a rosa y siempre lleva un cuento.', ca: 'Fa olor de rosa i sempre porta un conte.' },
    hp: 30,
    sprite: 'creature-problemus-roseta',
    look: { ramp: 'rosa', body: 'pear', top: 'sprout', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: EVENTS_ALBUM,
    guest: 'sant-jordi',
  },
  {
    id: 'problemus-solete',
    family: 'problemus',
    skill: 'word-problems-within-10',
    name: { es: 'Problemus Solete', ca: 'Problemus Solet' },
    description: { es: 'Sale cuando acaba el curso y se va de vacaciones contigo.', ca: 'Surt quan acaba el curs i se\'n va de vacances amb tu.' },
    hp: 30,
    sprite: 'creature-problemus-solete',
    look: { ramp: 'amarillo', body: 'round', top: 'antenna', eyes: 'big', sign: '±' },
    provisional: true,
    album: EVENTS_ALBUM,
    guest: 'fin-de-curso',
  },
  // Visitante del mapa (#180): salta y espera; se le alcanza siguiendo sus huellas.
  {
    id: 'problemus-brinco',
    family: 'problemus',
    skill: 'word-problems-within-10',
    name: { es: 'Brinco', ca: 'Saltiró' },
    description: { es: 'Nunca huye: salta, se para y te espera. Le encanta que le sigan las huellas.', ca: 'Mai no fuig: salta, s’atura i t’espera. Li encanta que li segueixin les petjades.' },
    hp: 30,
    sprite: 'creature-problemus-brinco',
    look: { ramp: 'naranja', body: 'bean', top: 'ears', eyes: 'big', cheeks: true, sign: '±' },
    provisional: true,
    album: EVENTS_ALBUM,
    visitor: true,
  },
];

export function getCreature(id: CreatureId): CreatureDefinition {
  const creature = CREATURES.find((c) => c.id === id);
  if (!creature) throw new Error(`Criatura desconocida: ${id}`);
  return creature;
}

export function getFamily(id: CreatureFamily): FamilyDefinition {
  const family = FAMILIES.find((f) => f.id === id);
  if (!family) throw new Error(`Familia desconocida: ${id}`);
  return family;
}

const LOCALES = ['es', 'ca'] as const;

/**
 * Comprueba los datos de criaturas y devuelve los errores (vacío si están bien).
 */
export function validateCreatures(creatures: readonly CreatureDefinition[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const seenSprites = new Set<string>();
  for (const c of creatures) {
    if (seen.has(c.id)) errors.push(`${c.id}: id repetido`);
    seen.add(c.id);
    if (seenSprites.has(c.sprite)) errors.push(`${c.id}: sprite repetido (${c.sprite})`);
    seenSprites.add(c.sprite);
    for (const locale of LOCALES) {
      if (!c.name[locale]?.trim()) errors.push(`${c.id}: falta el nombre en «${locale}»`);
      if (!c.description[locale]?.trim()) errors.push(`${c.id}: falta la descripción en «${locale}»`);
    }
    if (!SKILL_IDS.includes(c.skill)) {
      errors.push(`${c.id}: la habilidad «${c.skill}» no existe`);
    } else {
      const family = FAMILIES.find((f) => f.id === c.family);
      if (!family) errors.push(`${c.id}: la familia «${c.family}» no existe`);
      else if (family.operator !== getSkill(c.skill).operator) {
        errors.push(`${c.id}: un ${c.family} no puede ir con la habilidad «${c.skill}»`);
      }
    }
    for (const problem of validateLook(c.look)) errors.push(`${c.id}: ${problem}`);
    const familyOperator = FAMILIES.find((f) => f.id === c.family)?.operator;
    if (familyOperator === undefined || c.look.sign !== familySign(familyOperator)) {
      errors.push(`${c.id}: el símbolo «${c.look.sign}» no es el de la familia ${c.family}`);
    }
    if (!Number.isInteger(c.hp) || c.hp <= 0) errors.push(`${c.id}: la vida tiene que ser un entero positivo`);
    if ((c.guest !== undefined || c.visitor === true) !== (c.album === EVENTS_ALBUM)) errors.push(`${c.id}: solo las invitadas y los visitantes van en la página de eventos`);
    if (c.guest !== undefined && c.visitor === true) errors.push(`${c.id}: no puede ser invitada y visitante a la vez`);
  }
  return errors;
}

/** Las criaturas con las que se practica una habilidad (puede haber varias). Las invitadas y los visitantes nunca. */
export function creaturesForSkill(skill: SkillId): CreatureDefinition[] {
  return CREATURES.filter((c) => c.skill === skill && c.guest === undefined && c.visitor !== true);
}
