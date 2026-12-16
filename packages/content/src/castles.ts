import { createRng, getSkill, liftSkills, masteredSkills, pickSkill, SKILL_IDS, type Localized, type MasteryProfile, type PuzzleFamily, type Rng, type SkillId, type SkillPick } from '@kalku/exercises';
import type { CastleStyle, MapSpriteId } from '@kalku/art';
import { EXAM_QUESTIONS, queueOf, skillsAtLevel, type ExamBest } from './bossExam.js';
import { CURRICULUM_BLOCKS } from './curriculum.js';
import { startHearts, type HeartsState } from './hearts.js';
import { extraHearts, ROOM_STEPS, ROOMS } from './rooms.js';
import { REGION_STORIES, regionIndex, regionStory } from './story/regions.js';
import type { Band, CharacterId, SceneId } from './story/scenes.js';
import type { StepId, StoryState, ToolId } from './story/story.js';

/**
 * Castillos (hito 11, «castillos por fuera, campanas por dentro», docs/HISTORIA.md).
 *
 * Un castillo por bloque del currículo. Por fuera es una fachada en el mapa;
 * por dentro, un plano pequeño con un patio, salas con llave y el salón del
 * trono. Cada sala da una llave de una forma distinta (#199) y con todas se
 * abre el trono: duelo con el Guardián y la prueba del castillo con estrellas
 * (#200). Lo que te llevas es un sello con nota, un poder en el mapa y una
 * campana para la torre del reloj (#201).
 *
 * Reglas (con test):
 * - Salir a mitad no quita llaves ni nada ganado. Fallar no quita la llave.
 * - Cada castillo usa al menos cuatro tipos de llave distintos.
 * - Cada llave tiene un dibujo y una frase de alguien: nada de «aprendices» que son solo un ejercicio.
 * - Las cuentas salen del motor (`pickSkill`) y mezclan con repaso si el niño ya sabe algo de antes.
 * - La prueba sigue las reglas de la del jefe (#136) y repetirla nunca baja nada.
 * - La revancha nunca baja nada: ni estrellas, ni llaves, ni el sello.
 */

/**
 * Cómo se gana una llave:
 * - `rescue`: una criatura lleva la llave colgada; se le devuelve la chispa (combate).
 * - `painting`: un cuadro que pregunta un problema con texto (del temario del centro si lo hay).
 * - `room`: una sala de una idea dentro del castillo (tres puzles).
 * - `choice`: puerta-pregunta (tres cuentas seguidas) o duelo con su guardia: elige el niño.
 * - `lookout`: el vigía de la torre, un duelo corto.
 */
export type KeyKind = 'rescue' | 'painting' | 'room' | 'choice' | 'lookout';

export const KEY_KINDS: readonly KeyKind[] = ['rescue', 'painting', 'room', 'choice', 'lookout'];

/**
 * Cuántas cuentas pide cada llave que no es un combate: el cuadro, una
 * pregunta; la puerta que habla, tres; la sala, sus tres puzles. Con los
 * combates (rescate, vigía o el duelo de la puerta), cada llave cabe en una
 * sesión de clase (acta del debate del 10 dic, punto 9; test en
 * `castleInside.test.ts`).
 */
export const KEY_EXERCISES = { painting: 1, choice: 3, room: 3 } as const;

/** Como mucho, cuentas por llave: unos 15 minutos de clase. */
export const KEY_SESSION_MAX = 12;

/** Una sala del castillo con su llave. */
export interface CastleRoom {
  id: string;
  name: Localized;
  key: KeyKind;
  /** Quién da la llave: su dibujo del mapa y lo que dice al entrar. */
  who: { sprite: MapSpriteId; line: Localized };
  /** Solo en `room`: las tres familias de puzle (con ayuda, normal y con giro) y la idea de la sala. */
  puzzle?: { steps: readonly [PuzzleFamily, PuzzleFamily, PuzzleFamily]; idea: Localized };
}

export interface CastleSeal {
  name: Localized;
  /** Poder en el mapa que da el sello (una herramienta de la historia). El final no da ninguno: da la décima campana. */
  power?: ToolId;
  powerName: Localized;
  /** Lo que hace el poder, en una frase corta para el libro de sellos. */
  powerLine: Localized;
  /** Bloque del currículo (`CURRICULUM_BLOCKS`): el docente ve la nota del sello junto a él. */
  block: string;
}

export interface CastleDefinition {
  /** Id único; también es la «región» de su prueba en el servidor (`exam_region`). */
  id: string;
  /** Región de la historia de su paso (`RegionStory.id`); su puerta está en ese mapa salvo que diga `site`. */
  region: string;
  /**
   * Mapa donde está la puerta, si no es el de su región: la Torre del Reloj es el último paso de las Cumbres,
   * pero está en el pueblo de Pradera Uno (debate del 15 dic).
   */
  site?: string;
  /**
   * El final del curso (la Torre del Reloj): su prueba es la revancha con el Gran Borrón, con todo el curso
   * mezclado (`FINAL_EXAM`), y al ganarla sale el Cero y suena la décima campana.
   */
  final?: boolean;
  name: Localized;
  /** Paso de la historia del castillo (de tipo `castle`). Antes de llegar a él, la puerta está cerrada. */
  step: StepId;
  /** Quien está en la puerta: explica el castillo y cuenta el punto débil del Guardián. */
  doorman: CharacterId;
  guardian: CharacterId;
  /**
   * El punto débil del Guardián, como lo cuenta el portero: qué hacer cuando
   * carga (el Escudo para su golpe fuerte). Se repite en el plano, junto al trono.
   */
  weakness: Localized;
  /** Diálogos del Guardián: al entrar en el salón del trono y al pasar a la segunda fase del duelo. */
  scenes: { throne: SceneId; phase: SceneId };
  /** Las habilidades del castillo, en orden de currículo (su bloque). Las de la prueba. */
  skills: readonly SkillId[];
  rooms: readonly CastleRoom[];
  /** Llaves que abren el salón del trono. */
  keysForThrone: number;
  seal: CastleSeal;
  /** Número de campana en la torre del reloj (1, 2, 3…). */
  bell: number;
  /** Cómo se dibuja la fachada en el mapa (`drawCastle` de `@kalku/art`): piedra, tejado y bandera. */
  style: CastleStyle;
}

const room = (
  id: string,
  key: KeyKind,
  name: [string, string],
  sprite: MapSpriteId,
  line: [string, string],
  puzzle?: CastleRoom['puzzle'],
): CastleRoom => ({ id, key, name: { es: name[0], ca: name[1] }, who: { sprite, line: { es: line[0], ca: line[1] } }, ...(puzzle ? { puzzle } : {}) });

export const CASTLES: readonly CastleDefinition[] = [
  {
    id: 'castillo-sumas',
    region: 'pradera-uno',
    name: { es: 'Castillo de las Sumas', ca: 'Castell de les Sumes' },
    step: 'castle-sumas',
    doorman: 'pedrolo',
    guardian: 'aina',
    weakness: { es: 'Cuando Aina coge carrerilla, ponte el escudo y para su golpe fuerte.', ca: 'Quan l’Aina agafa embranzida, posa’t l’escut i atura el seu cop fort.' },
    scenes: { throne: 'aina-throne', phase: 'aina-phase' },
    skills: ['add-within-10', 'add-within-20-no-carry', 'add-within-20-carry'],
    rooms: [
      room('patio', 'rescue', ['Patio de las flores', 'Pati de les flors'], 'key-creature', [
        'Un Sumus asustado lleva la llave del patio colgada. Si le devuelves la chispa, te la da.',
        "Un Sumus espantat porta la clau del pati penjada. Si li tornes l'espurna, te la dona.",
      ]),
      room('galeria', 'painting', ['Galería de retratos', 'Galeria de retrats'], 'painting', [
        'Soy el retrato del primer Calculista. Resuelve mi problema y la llave es tuya.',
        'Soc el retrat del primer Calculista. Resol el meu problema i la clau és teva.',
      ]),
      room(
        'biblioteca',
        'room',
        ['Biblioteca de las balanzas', 'Biblioteca de les balances'],
        'book',
        ['Los libros de esta sala se han caído. Ponlos en su sitio y la llave aparecerá.', "Els llibres d'aquesta sala han caigut. Posa'ls al seu lloc i la clau apareixerà."],
        { steps: ['scale', 'bridge', 'scale'], idea: { es: 'Juntar dos números es sumar: el total pesa lo mismo que las partes.', ca: 'Ajuntar dos números és sumar: el total pesa el mateix que les parts.' } },
      ),
      room('puerta-que-habla', 'choice', ['Puerta que habla', 'Porta que parla'], 'talking-door', [
        '¡Alto! Puedo hacerte tres preguntas… o puedes enfrentarte a mi guardia. Tú eliges.',
        'Alto! Et puc fer tres preguntes… o pots enfrontar-te a la meva guàrdia. Tu tries.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de la Suma', ca: 'Segell de la Suma' },
      power: 'plank',
      powerName: { es: 'El tablón', ca: 'El tauló' },
      powerLine: { es: 'Tiende un tablón sobre los huecos pequeños del río.', ca: 'Estén un tauló sobre els forats petits del riu.' },
      block: 'calc-20',
    },
    bell: 1,
    style: 'sumas',
  },
  {
    id: 'torre-restas',
    region: 'pradera-uno',
    name: { es: 'Torre de las Restas', ca: 'Torre de les Restes' },
    step: 'castle-restas',
    doorman: 'lina',
    guardian: 'quito',
    weakness: { es: 'Cuando Quito cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan en Quito carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'quito-throne', phase: 'quito-phase' },
    skills: ['sub-within-10', 'sub-within-20-no-borrow', 'sub-within-20-borrow'],
    rooms: [
      room('mazmorra', 'rescue', ['Mazmorra de los ecos', 'Masmorra dels ecos'], 'key-creature', [
        'Un Restus se ha encerrado con la llave porque le da miedo la oscuridad. Devuélvele la chispa.',
        "Un Restus s'ha tancat amb la clau perquè li fa por la foscor. Torna-li l'espurna.",
      ]),
      room('salon-espejos', 'painting', ['Salón de los espejos', 'Saló dels miralls'], 'painting', [
        'Soy un espejo que pregunta al revés. Si contestas bien, te doy la llave.',
        "Soc un mirall que pregunta al revés. Si contestes bé, et dono la clau.",
      ]),
      room('escalera', 'choice', ['Escalera de caracol', 'Escala de cargol'], 'talking-door', [
        'Para subir, tres preguntas… o un duelo con el guardia de la escalera. Tú eliges.',
        "Per pujar, tres preguntes… o un duel amb el guàrdia de l'escala. Tu tries.",
      ]),
      room('almenas', 'lookout', ['Almenas del vigía', 'Merlets del vigia'], 'key-creature', [
        'El vigía no deja pasar a nadie sin un duelo rápido. ¡No es malo, solo muy serio!',
        'El vigia no deixa passar ningú sense un duel ràpid. No és dolent, només molt seriós!',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de la Resta', ca: 'Segell de la Resta' },
      power: 'block',
      powerName: { es: 'Quitar bloques', ca: 'Treure blocs' },
      powerLine: { es: 'Aparta los bloques de piedra que tapan un camino.', ca: 'Aparta els blocs de pedra que tapen un camí.' },
      block: 'calc-20',
    },
    bell: 2,
    style: 'restas',
  },
  {
    id: 'castillo-decenas',
    region: 'bosque-decenas',
    name: { es: 'Castillo de las Decenas', ca: 'Castell de les Desenes' },
    step: 'castle-decenas',
    doorman: 'cuco',
    guardian: 'decimon',
    weakness: { es: 'Cuando Decimón cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan en Decimó carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'decimon-throne', phase: 'decimon-phase' },
    skills: ['tens-units', 'add-within-100-no-carry', 'sub-within-100-no-borrow', 'add-within-100-carry', 'sub-within-100-borrow'],
    rooms: [
      room('establo', 'rescue', ['Establo de las bellotas', 'Estable de les glans'], 'key-creature', [
        'Una criatura del bosque se ha comido la llave junto con diez bellotas. ¡Devuélvele la chispa!',
        "Una criatura del bosc s'ha menjat la clau amb deu glans. Torna-li l'espurna!",
      ]),
      room('archivo', 'painting', ['Archivo del búho', 'Arxiu del mussol'], 'painting', [
        'Soy el cuadro del primer guardabosques. Mi problema es de los gordos: piensa con calma.',
        'Soc el quadre del primer guardaboscos. El meu problema és dels grossos: pensa amb calma.',
      ]),
      room(
        'despensa',
        'room',
        ['Despensa de las carretillas', 'Rebost de les carretilles'],
        'book',
        ['La despensa está patas arriba. Llena cada carretilla con lo justo.', 'El rebost està potes enlaire. Omple cada carretilla amb el just.'],
        { steps: ['cart', 'cart', 'bridge'], idea: { es: 'Diez unidades hacen una decena: carga barras y cubos.', ca: 'Deu unitats fan una desena: carrega barres i cubs.' } },
      ),
      room('puerta-de-roble', 'choice', ['Puerta de roble', 'Porta de roure'], 'talking-door', [
        'Soy una puerta de roble de cien años. ¿Tres preguntas o un duelo con mi guardia?',
        "Soc una porta de roure de cent anys. Tres preguntes o un duel amb la meva guàrdia?",
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de las Decenas', ca: 'Segell de les Desenes' },
      power: 'rope',
      powerName: { es: 'La cuerda de nudos', ca: 'La corda de nusos' },
      powerLine: { es: 'Una cuerda con nudos de diez en diez para cruzar entre los árboles.', ca: 'Una corda amb nusos de deu en deu per creuar entre els arbres.' },
      block: 'add-sub-100',
    },
    bell: 3,
    style: 'decenas',
  },
  {
    id: 'fortaleza-tablas',
    region: 'montes-tablas',
    name: { es: 'Fortaleza de las Tablas', ca: 'Fortalesa de les Taules' },
    step: 'castle-tablas',
    doorman: 'cima',
    guardian: 'multina',
    weakness: { es: 'Cuando Multina cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan la Multina carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'multina-throne', phase: 'multina-phase' },
    skills: ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9'],
    rooms: [
      room('cuadra', 'rescue', ['Cuadra de las cabras', 'Quadra de les cabres'], 'key-creature', [
        'Un Multus ha subido la llave a lo alto de la cuadra y no sabe bajar. ¡Ayúdale!',
        'Un Multus ha pujat la clau a dalt de la quadra i no sap baixar. Ajuda’l!',
      ]),
      room('mirador', 'painting', ['Mirador de los picos', 'Mirador dels cims'], 'painting', [
        'Desde este cuadro se ven todos los picos. Cuéntalos bien y la llave es tuya.',
        "Des d'aquest quadre es veuen tots els cims. Compta'ls bé i la clau és teva.",
      ]),
      room(
        'escalones',
        'room',
        ['Sala de los escalones', 'Sala dels esglaons'],
        'book',
        ['Los escalones de esta sala suben de tantos en tantos. Súbelos y llegarás a la llave.', "Els esglaons d'aquesta sala pugen de tants en tants. Puja'ls i arribaràs a la clau."],
        { steps: ['stones', 'stones', 'stones'], idea: { es: 'Multiplicar es saltar siempre lo mismo: de 3 en 3, de 4 en 4…', ca: 'Multiplicar és saltar sempre el mateix: de 3 en 3, de 4 en 4…' } },
      ),
      room('torreon', 'lookout', ['Torreón del vigía', 'Torre del vigia'], 'key-creature', [
        'El vigía del torreón ve venir las avalanchas. Gánale un duelo corto y te deja pasar.',
        'El vigia de la torre veu venir les allaus. Guanya-li un duel curt i et deixa passar.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de las Tablas', ca: 'Segell de les Taules' },
      power: 'boots',
      powerName: { es: 'Las botas de saltos', ca: 'Les botes de salts' },
      powerLine: { es: 'Sube por las piedras altas saltando de tantos en tantos.', ca: 'Puja per les pedres altes saltant de tants en tants.' },
      block: 'mult',
    },
    bell: 4,
    style: 'tablas',
  },
  {
    id: 'palacio-reparto',
    region: 'lago-reparto',
    name: { es: 'Palacio del Reparto', ca: 'Palau del Repartiment' },
    step: 'castle-reparto',
    doorman: 'remo',
    guardian: 'mitad',
    weakness: { es: 'Cuando Mitad cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan la Meitat carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'mitad-throne', phase: 'mitad-phase' },
    skills: ['div-share', 'div-tables', 'div-remainder'],
    rooms: [
      room('acuario', 'rescue', ['Acuario del palacio', 'Aquari del palau'], 'key-creature', [
        'Un Repartus se ha escondido con la llave entre las algas. Devuélvele la chispa.',
        "Un Repartus s'ha amagat amb la clau entre les algues. Torna-li l'espurna.",
      ]),
      room('salon-conchas', 'painting', ['Salón de las conchas', 'Saló de les petxines'], 'painting', [
        'Soy el cuadro de la primera barquera. Mi problema va de repartir: piensa en partes iguales.',
        'Soc el quadre de la primera barquera. El meu problema va de repartir: pensa en parts iguals.',
      ]),
      room(
        'cocina',
        'room',
        ['Cocina de las cestas', 'Cuina de les cistelles'],
        'book',
        ['En la cocina hay que repartir la comida en cestas iguales. ¡Que nadie se quede sin!', 'A la cuina cal repartir el menjar en cistelles iguals. Que ningú no se’n quedi sense!'],
        { steps: ['share', 'share', 'share'], idea: { es: 'Repartir es dar a cada uno lo mismo: de uno en uno, o pensando con la tabla.', ca: 'Repartir és donar a cadascú el mateix: d’un en un, o pensant amb la taula.' } },
      ),
      room('puerta-de-nacar', 'choice', ['Puerta de nácar', 'Porta de nacre'], 'talking-door', [
        '¿Tres preguntas de repartir, o un duelo con mi guardia de las olas? Tú eliges.',
        'Tres preguntes de repartir, o un duel amb la meva guàrdia de les ones? Tu tries.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello del Reparto', ca: 'Segell del Repartiment' },
      power: 'basket',
      powerName: { es: 'La cesta del reparto', ca: 'La cistella del repartiment' },
      powerLine: { es: 'Abre las compuertas repartiendo peces a partes iguales.', ca: 'Obre les comportes repartint peixos a parts iguals.' },
      block: 'div',
    },
    bell: 5,
    style: 'reparto',
  },
  {
    // Molino de los Trozos (15 dic, debate en /mnt/project-files/molino-trozos/debate): fracciones con dibujo.
    // Nácar es la portera; Molán, el Guardián panadero que cree que un octavo es más que un cuarto.
    id: 'molino-trozos',
    region: 'lago-reparto',
    name: { es: 'Molino de los Trozos', ca: 'Molí dels Trossos' },
    step: 'castle-trozos',
    doorman: 'nacar',
    guardian: 'molan',
    weakness: { es: 'Cuando Molán cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan en Molan carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'molan-throne', phase: 'molan-phase' },
    skills: ['frac-read', 'frac-of', 'frac-compare'],
    rooms: [
      room('muela', 'rescue', ['Sala de la muela', 'Sala de la mola'], 'key-creature', [
        'Un Repartus se ha quedado con la llave bajo la muela agrietada. Devuélvele la chispa.',
        "Un Repartus s'ha quedat amb la clau sota la mola esquerdada. Torna-li l'espurna.",
      ]),
      room('tapiz', 'painting', ['Galería del tapiz', 'Galeria del tapís'], 'painting', [
        'Soy el tapiz de los panes. Mi problema va de trozos: cuenta todos, no solo los pintados.',
        'Soc el tapís dels pans. El meu problema va de trossos: compta’ls tots, no només els pintats.',
      ]),
      room('aspas', 'lookout', ['Azotea de las aspas', 'Terrat de les aspes'], 'key-creature', [
        'El vigía de las aspas no deja pasar sin un duelo corto. Mira bien qué trozo es más grande.',
        'El vigia de les aspes no deixa passar sense un duel curt. Mira bé quin tros és més gran.',
      ]),
      room('puerta-harina', 'choice', ['Puerta de la harina', 'Porta de la farina'], 'talking-door', [
        '¿Tres preguntas de trozos, o un duelo con mi guardia de harina? Tú eliges.',
        'Tres preguntes de trossos, o un duel amb la meva guàrdia de farina? Tu tries.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de los Trozos', ca: 'Segell dels Trossos' },
      power: 'split',
      powerName: { es: 'La muela partidora', ca: 'La mola partidora' },
      powerLine: { es: 'Parte en trozos iguales las rocas grandes del camino.', ca: 'Parteix en trossos iguals les roques grans del camí.' },
      block: 'frac',
    },
    bell: 6,
    style: 'molino',
  },
  {
    // Castillo del Mercado (15 dic, debate de 4): una balanza de dos torres. Medida y cambio; la Romana pesa a ojo.
    id: 'castillo-mercado',
    region: 'valle-mercado',
    name: { es: 'Castillo del Mercado', ca: 'Castell del Mercat' },
    step: 'castle-mercado',
    doorman: 'merce',
    guardian: 'romana',
    weakness: { es: 'Cuando la Romana cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan la Romana carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'romana-throne', phase: 'romana-phase' },
    skills: ['money-change-100', 'measure-length', 'measure-mass', 'measure-capacity'],
    rooms: [
      room('cantaro', 'rescue', ['Sala del cántaro', 'Sala del càntir'], 'key-creature', [
        'Un Problemus se ha metido en un cántaro con la llave. Devuélvele la chispa y saldrá.',
        "Un Problemus s'ha ficat dins d'un càntir amb la clau. Torna-li l'espurna i sortirà.",
      ]),
      room('bodegon', 'painting', ['Galería del bodegón', 'Galeria del bodegó'], 'painting', [
        'Soy el bodegón de la balanza. Mi problema va de pesos: mira bien si son kilos o gramos.',
        'Soc el bodegó de la balança. El meu problema va de pesos: mira bé si són quilos o grams.',
      ]),
      room('torre-vigia', 'lookout', ['Torre del vigía', 'Torre del vigia'], 'key-creature', [
        'El vigía de la torre no deja pasar sin un duelo corto. Un metro son cien centímetros.',
        'El vigia de la torre no deixa passar sense un duel curt. Un metre són cent centímetres.',
      ]),
      room('puerta-cambio', 'choice', ['Puerta del cambio', 'Porta del canvi'], 'talking-door', [
        '¿Tres cuentas de dar el cambio, o un duelo con mi guardia de las pesas? Tú eliges.',
        'Tres comptes de tornar el canvi, o un duel amb la meva guàrdia de les peses? Tu tries.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de la Medida', ca: 'Segell de la Mesura' },
      power: 'scale',
      powerName: { es: 'La balanza de bolsillo', ca: 'La balança de butxaca' },
      powerLine: { es: 'Pesa lo que estorba y baja los puentes de contrapeso.', ca: 'Pesa el que fa nosa i abaixa els ponts de contrapès.' },
      block: 'measure',
    },
    bell: 7,
    style: 'mercado',
  },
  {
    // Castillo de los Espejos (15 dic, debate de cuatro): dos alas iguales, espejos que giran y baldosas de mosaico.
    id: 'castillo-espejos',
    region: 'costa-espejos',
    name: { es: 'Castillo de los Espejos', ca: 'Castell dels Miralls' },
    step: 'castle-espejos',
    doorman: 'albert',
    guardian: 'prisma',
    weakness: { es: 'Cuando Prisma cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan en Prisma carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'prisma-throne', phase: 'prisma-phase' },
    skills: ['geo-sides', 'geo-perimeter', 'geo-symmetry', 'geo-path'],
    rooms: [
      room('espejo-atrapado', 'rescue', ['Sala del espejo', 'Sala del mirall'], 'key-creature', [
        'Un Problemus se ha quedado dentro de un espejo con la llave: solo se ve su mitad. Devuélvele la chispa.',
        "Un Problemus s'ha quedat dins d'un mirall amb la clau: només se'n veu la meitat. Torna-li l'espurna.",
      ]),
      room('mosaico', 'painting', ['Galería del mosaico', 'Galeria del mosaic'], 'painting', [
        'Soy el mosaico del salón. Mi problema va del borde: cuenta los palitos de fuera, no las baldosas.',
        'Soc el mosaic del saló. El meu problema va de la vora: compta els bastonets de fora, no les rajoles.',
      ]),
      room('linterna', 'lookout', ['Linterna del faro', 'Llanterna del far'], 'key-creature', [
        'El vigía de la linterna no deja pasar sin un duelo corto. Del faro a la barca, cuenta los pasos.',
        'El vigia de la llanterna no deixa passar sense un duel curt. Del far a la barca, compta els passos.',
      ]),
      room('puerta-vertices', 'choice', ['Puerta de los vértices', 'Porta dels vèrtexs'], 'talking-door', [
        '¿Tres cuentas de lados y vértices, o un duelo con mi guardia de cristal? Tú eliges.',
        'Tres comptes de costats i vèrtexs, o un duel amb la meva guàrdia de vidre? Tu tries.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de las Formas', ca: 'Segell de les Formes' },
      power: 'shapes',
      powerName: { es: 'Las baldosas del espejo', ca: 'Les rajoles del mirall' },
      powerLine: { es: 'Completa las figuras rotas: losas, puentes y escudos de espejo.', ca: 'Completa les figures trencades: lloses, ponts i escuts de mirall.' },
      block: 'spatial',
    },
    bell: 8,
    style: 'espejos',
  },
  {
    // Observatorio de las Nubes (15 dic 2026): los datos. Debate de cuatro en
    // /mnt/project-files/observatorio-nubes/debate/conclusiones.md.
    id: 'observatorio-nubes',
    region: 'cumbres-viento',
    name: { es: 'Observatorio de las Nubes', ca: 'Observatori dels Núvols' },
    step: 'castle-nubes',
    doorman: 'estela',
    guardian: 'moda',
    weakness: { es: 'Cuando Moda cargue, ponte el escudo y para el golpe fuerte.', ca: 'Quan la Moda carregui, posa’t l’escut i atura el cop fort.' },
    scenes: { throne: 'moda-throne', phase: 'moda-phase' },
    skills: ['data-tally', 'data-read', 'data-compare', 'data-mode'],
    rooms: [
      room('recuento', 'rescue', ['Sala del recuento', 'Sala del recompte'], 'key-creature', [
        'Un Problemus se ha perdido entre las ovejas con la llave. Cuenta los palitos y devuélvele la chispa.',
        "Un Problemus s'ha perdut entre les ovelles amb la clau. Compta els pals i torna-li l'espurna.",
      ]),
      room('grafico', 'painting', ['Galería del gráfico', 'Galeria del gràfic'], 'painting', [
        'Soy el gráfico del salón. Mi problema va de leer barras: sube por la barra y mira el número.',
        'Soc el gràfic del saló. El meu problema va de llegir barres: puja per la barra i mira el número.',
      ]),
      room('mirador', 'lookout', ['Mirador de las nubes', 'Mirador dels núvols'], 'key-creature', [
        'La vigía del mirador no deja pasar sin un duelo corto. Tira los dados: ¿qué cara sale más?',
        'La vigia del mirador no deixa passar sense un duel curt. Tira els daus: quina cara surt més?',
      ]),
      room('puerta-tabla', 'choice', ['Puerta de la tabla', 'Porta de la taula'], 'talking-door', [
        '¿Tres cuentas de cuántos más y cuántos en total, o un duelo con mi guardia de niebla? Tú eliges.',
        'Tres comptes de quants més i quants en total, o un duel amb la meva guàrdia de boira? Tu tries.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello de los Datos', ca: 'Segell de les Dades' },
      power: 'wind',
      powerName: { es: 'Ráfagas de viento', ca: 'Ràfegues de vent' },
      powerLine: { es: 'Sopla la niebla: bancos, caminos y escudos de nube.', ca: 'Bufa la boira: bancs, camins i escuts de núvol.' },
      block: 'data',
    },
    bell: 9,
    style: 'nubes',
  },
  {
    // El final del curso (debate de cuatro del 15 dic, /mnt/project-files/torre-reloj/debate/conclusiones.md):
    // la torre del pueblo con tres pisos y el rellano del péndulo. Arriba, la revancha con el Gran Borrón.
    id: 'torre-reloj',
    region: 'cumbres-viento',
    site: 'pradera-uno',
    final: true,
    name: { es: 'Torre del Reloj', ca: 'Torre del Rellotge' },
    step: 'torre-reloj',
    doorman: 'tecla',
    guardian: 'borron',
    weakness: { es: 'Cuando el Borrón se hinche, ponte el escudo y para su golpe fuerte.', ca: 'Quan el Borrón s’infli, posa’t l’escut i atura el seu cop fort.' },
    scenes: { throne: 'borron-revenge', phase: 'borron-revenge-phase' },
    skills: ['time-hour', 'time-quarter', 'time-minutes', 'time-duration', 'time-calendar'],
    rooms: [
      room('piso-numeros', 'rescue', ['Piso de los Números', 'Pis dels Nombres'], 'key-creature', [
        'Un Problemus se ha subido a los engranajes con la llave del primer piso. Devuélvele la chispa.',
        "Un Problemus s'ha enfilat als engranatges amb la clau del primer pis. Torna-li l'espurna.",
      ]),
      room('piso-reparto', 'painting', ['Piso del Reparto', 'Pis del Repartiment'], 'painting', [
        'Soy el cuadro del reparto. Mi problema mezcla la hora con repartir y multiplicar.',
        'Soc el quadre del repartiment. El meu problema barreja l’hora amb repartir i multiplicar.',
      ]),
      room('rellano-pendulo', 'lookout', ['Rellano del péndulo', 'Replà del pèndol'], 'key-creature', [
        'El vigía del péndulo no deja subir sin un duelo corto. Tic, tac: ¿cuánto falta?',
        'El vigia del pèndol no deixa pujar sense un duel curt. Tic, tac: quant falta?',
      ]),
      room('piso-mundo', 'choice', ['Piso del Mundo', 'Pis del Món'], 'talking-door', [
        '¿Tres cuentas de la hora y de lo que has medido por el mundo, o un duelo con mi guardia de engranajes? Tú eliges.',
        'Tres comptes de l’hora i del que has mesurat pel món, o un duel amb la meva guàrdia d’engranatges? Tu tries.',
      ]),
    ],
    keysForThrone: 4,
    seal: {
      name: { es: 'Sello del Tiempo', ca: 'Segell del Temps' },
      powerName: { es: 'Las diez campanadas', ca: 'Les deu campanades' },
      powerLine: { es: 'El reloj del pueblo vuelve a andar.', ca: 'El rellotge del poble torna a caminar.' },
      block: 'time',
    },
    bell: 10,
    style: 'reloj',
  },
];

/** Un castillo por su id. */
export function getCastle(id: string | undefined): CastleDefinition | undefined {
  return CASTLES.find((c) => c.id === id);
}

/** Los castillos de una región, en orden. */
export function castlesIn(region: string): CastleDefinition[] {
  return CASTLES.filter((c) => c.region === region);
}

/** El mapa donde está la puerta del castillo. */
export function castleSite(castle: CastleDefinition): string {
  return castle.site ?? castle.region;
}

/** El castillo del final (la Torre del Reloj). */
export function finalCastle(): CastleDefinition | undefined {
  return CASTLES.find((c) => c.final);
}

/** Preguntas de la revancha del final (debate del 15 dic): una por castillo y seis de la hora. */
export const FINAL_EXAM_QUESTIONS = 15;

/**
 * La revancha con nota del final: lo último de cada castillo (9) y la hora (6, los cuartos dos veces), fijas y
 * mezcladas con la semilla como en la prueba de cualquier castillo. Nunca decide si se acaba la historia.
 */
export function finalExamSkills(): SkillId[] {
  const before = CASTLES.filter((c) => !c.final).map((c) => c.skills.at(-1) as SkillId);
  const time = finalCastle()?.skills ?? [];
  return [...before, ...time, 'time-quarter'];
}

/** Las habilidades de la prueba de un castillo y cuántas preguntas tiene. */
function examOf(castle: CastleDefinition): { skills: readonly SkillId[]; length: number } {
  return castle.final ? { skills: finalExamSkills(), length: FINAL_EXAM_QUESTIONS } : { skills: castle.skills, length: EXAM_QUESTIONS };
}

/** El castillo de un paso de la historia (de tipo `castle`). */
export function castleOfStep(region: string, step: StepId): CastleDefinition | undefined {
  return CASTLES.find((c) => c.region === region && c.step === step);
}

/**
 * El duelo con el Guardián (#200): el duelo de operaciones del jefe, en dos
 * fases y sin amigo que ayude, con las preguntas de la prueba del castillo.
 * Acertando el 75 % se gana casi siempre (con corazones llenos); acertando
 * poco, el Guardián gana más a menudo, sobre todo de 8 a 12 años (lo comprueba
 * el test con el jugador simulado). Único sitio donde viven estos números.
 */
export const GUARDIAN = {
  phases: 2,
  /**
   * Vida de cada fase. Con el Guardián que pregunta (#217) se le pega en los
   * turnos libres y con las paradas perfectas (6 cada una), así que sube de 36
   * a 48 para que el niño del 40 % no lo gane casi siempre (debate del remate).
   */
  phaseHp: 48,
  /** Preguntas de la revancha (sin nota): todo lo de los castillos ganados, mezclado. */
  rematchQuestions: 8,
  /**
   * Golpe fuerte del Guardián (acta del Guardián, 10 dic, tema 1): `smashBase`
   * (el de las criaturas, `DUEL.hits.smash`) más los corazones de más que se
   * esperan en ese castillo (`expectedExtraHearts`). Baja `smashDropPerLoss`
   * por cada derrota con un Guardián aún sin ganar, nunca por debajo de
   * `smashBase`. Ver `guardianSmash`.
   */
  smashBase: 2,
  smashDropPerLoss: 1,
} as const;

/**
 * Corazones de más que se esperan al llegar a un castillo: los de los
 * trocitos de todas las salas de las regiones hasta la suya (incluida), con
 * la regla de los trocitos (`extraHearts`: 4 trocitos, 1 corazón; como mucho
 * 2). Sale de los datos: hoy 1 en Pradera Uno (4 salas) y 2 desde el Bosque.
 * Un castillo nuevo en una región con salas nuevas se ajusta solo.
 */
export function expectedExtraHearts(castle: CastleDefinition): number {
  const at = regionIndex(castle.region);
  if (at < 0) return 0;
  const pieces = ROOMS.filter((r) => {
    const i = regionIndex(r.region);
    return i >= 0 && i <= at;
  }).length;
  return extraHearts(pieces);
}

/**
 * Lo que quita el golpe fuerte de un Guardián si no se para: 2 más los
 * corazones de más que se esperan en ese castillo (3 en el Castillo de las
 * Sumas y la Torre de las Restas, 4 desde el Castillo de las Decenas). **Es
 * el mismo para todos**, lleve el niño los corazones que lleve: así hacer
 * salas sirve (los corazones de más aguantan justo el golpe más duro) y no se
 * castiga mejorar (guion de 3.º: «los Guardianes se ajustan al equipo que se
 * espera, no al que lleva puesto»).
 *
 * `losses`: derrotas con el Guardián aún sin ganar (`guardianLosses`; con el
 * castillo ganado, 0). Cada una lo baja 1, hasta `GUARDIAN.smashBase`. El
 * Escudo lo para entero.
 */
export function guardianSmash(castle: CastleDefinition, losses = 0): number {
  const full = GUARDIAN.smashBase + expectedExtraHearts(castle);
  const n = Number.isFinite(losses) ? Math.max(0, Math.floor(losses)) : 0;
  return Math.max(GUARDIAN.smashBase, full - n * GUARDIAN.smashDropPerLoss);
}

/**
 * Corazones al entrar al trono después del portero (acta del Guardián, tema
 * 2): todos, también los de más de los trocitos (`extra`). Nunca menos de los
 * que había. Lo que se ha calibrado del Guardián supone que se entra así.
 */
export function throneHearts(band: Band, saved: number | undefined, extra = 0): HeartsState {
  const now = startHearts(band, saved, extra);
  return { ...now, hearts: Math.max(now.hearts, now.max) };
}

// ---------------------------------------------------------------- lo que se guarda

/** Lo hecho en un castillo: llaves ganadas (ids de sala) y si ya se ganó al Guardián. */
export interface CastleProgress {
  keys: string[];
  /** Ya se ganó al Guardián una vez: hay sello, poder y campana. Nunca vuelve a false. */
  won: boolean;
  /**
   * Veces que el Guardián ha ganado antes de ganarle (#220): cada una da un
   * comodín más en la revancha, hasta 3 (`rematchExtra` en `duel.ts`). Solo
   * se guarda si hay alguna.
   */
  losses?: number;
  /**
   * Ya se ganó la revancha del Guardián (sin nota) una vez: da su artilugio
   * pequeño (`gadgets.ts`). Nunca vuelve a false. Solo se guarda si es true.
   */
  rematchWon?: boolean;
}

export type CastlesState = Record<string, CastleProgress>;

export const NEW_CASTLES: CastlesState = {};

/** Lo hecho en un castillo (vacío si no ha entrado). */
export function castleProgress(state: CastlesState, id: string): CastleProgress {
  const saved = state[id];
  if (!saved) return { keys: [], won: false };
  return { keys: [...saved.keys], won: saved.won, ...(saved.losses ? { losses: saved.losses } : {}), ...(saved.rematchWon ? { rematchWon: true } : {}) };
}

/** Derrotas que se guardan como mucho: más no cambian los comodines (tope de +3) y así el número no crece sin fin. */
const MAX_LOSSES = 99;

/** Lee lo guardado sin fiarse: castillos y salas que no existen se descartan. */
export function parseCastles(raw: unknown): CastlesState {
  const out: CastlesState = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const castle = getCastle(id);
    if (!castle || typeof value !== 'object' || value === null) continue;
    const v = value as Record<string, unknown>;
    const rooms = new Set(castle.rooms.map((r) => r.id));
    const keys = Array.isArray(v.keys) ? [...new Set(v.keys.filter((k): k is string => typeof k === 'string' && rooms.has(k)))] : [];
    const losses = typeof v.losses === 'number' && Number.isInteger(v.losses) && v.losses > 0 ? Math.min(v.losses, MAX_LOSSES) : 0;
    // La revancha solo se puede ganar con el castillo ganado.
    const rematchWon = v.won === true && v.rematchWon === true;
    out[id] = { keys, won: v.won === true, ...(losses > 0 ? { losses } : {}), ...(rematchWon ? { rematchWon: true } : {}) };
  }
  return out;
}

/**
 * Castillos que la historia ya ha dejado atrás: los de las regiones de antes y
 * los de esta cuyo paso ya ha pasado. Al leer un guardado se dan por ganados
 * (con todas sus llaves): así quien jugaba antes del hito 11 y ya había pasado
 * ese punto tiene su sello, su poder y su campana (#196, #201).
 */
export function castlesSoFar(story: StoryState): string[] {
  const region = regionStory(story.region);
  const here = regionIndex(region.id);
  return CASTLES.filter((c) => {
    const at = regionIndex(c.region);
    if (at < 0) return false;
    if (at !== here) return at < here;
    const index = REGION_STORIES[at]?.steps.findIndex((s) => s.id === c.step) ?? -1;
    return index >= 0 && story.step > index;
  }).map((c) => c.id);
}

/** Suma a lo guardado los castillos que la historia ya ha dejado atrás (ganados y con todas las llaves). Sin mutar. */
export function withCastlesSoFar(state: CastlesState, story: StoryState): CastlesState {
  let out = state;
  for (const id of castlesSoFar(story)) {
    const castle = getCastle(id);
    if (!castle || castleProgress(out, id).won) continue;
    out = { ...out, [id]: { keys: castle.rooms.map((r) => r.id), won: true } };
  }
  return out;
}

/** Gana la llave de una sala (sin mutar). Ganarla otra vez no cambia nada. */
export function winKey(state: CastlesState, castleId: string, roomId: string): CastlesState {
  const castle = getCastle(castleId);
  if (!castle || !castle.rooms.some((r) => r.id === roomId)) return state;
  const now = castleProgress(state, castleId);
  if (now.keys.includes(roomId)) return state;
  return { ...state, [castleId]: { ...now, keys: [...now.keys, roomId] } };
}

/** Apunta que se ha ganado al Guardián (sin mutar). Se queda así para siempre. */
export function winCastle(state: CastlesState, castleId: string): CastlesState {
  if (!getCastle(castleId)) return state;
  const now = castleProgress(state, castleId);
  if (now.won) return state;
  return { ...state, [castleId]: { ...now, won: true } };
}

/** Apunta que se ha ganado la revancha (sin mutar). Solo con el castillo ya ganado; se queda así para siempre. */
export function winRematch(state: CastlesState, castleId: string): CastlesState {
  if (!getCastle(castleId)) return state;
  const now = castleProgress(state, castleId);
  if (!now.won || now.rematchWon) return state;
  return { ...state, [castleId]: { ...now, rematchWon: true } };
}

/**
 * Apunta que el Guardián ha ganado (sin mutar): la revancha tendrá un comodín
 * más. Perder nunca quita llaves ni nada ganado; con el castillo ya ganado no
 * se apunta nada.
 */
export function loseGuardian(state: CastlesState, castleId: string): CastlesState {
  if (!getCastle(castleId)) return state;
  const now = castleProgress(state, castleId);
  if (now.won) return state;
  return { ...state, [castleId]: { ...now, losses: Math.min(MAX_LOSSES, (now.losses ?? 0) + 1) } };
}

/** Derrotas que cuentan para los comodines de la revancha: las de un Guardián aún sin ganar (ganado, ninguna). */
export function guardianLosses(state: CastlesState, castleId: string): number {
  const now = castleProgress(state, castleId);
  return now.won ? 0 : (now.losses ?? 0);
}

/** ¿Está abierto el salón del trono? Con las llaves que pide (o si ya se ganó). */
export function throneOpen(state: CastlesState, castle: CastleDefinition): boolean {
  const now = castleProgress(state, castle.id);
  return now.won || now.keys.length >= castle.keysForThrone;
}

/**
 * La sala que toca (para la flecha y para que brille en el plano): la primera
 * sin llave, en orden. Con todas, el trono. Con el castillo ganado, ninguna.
 */
export function nextRoom(state: CastlesState, castle: CastleDefinition): CastleRoom | 'throne' | undefined {
  const now = castleProgress(state, castle.id);
  if (now.won) return undefined;
  const missing = castle.rooms.find((r) => !now.keys.includes(r.id));
  if (missing && now.keys.length < castle.keysForThrone) return missing;
  return 'throne';
}

// ---------------------------------------------------------------- cuentas de las llaves

/**
 * La habilidad del castillo que mejor le va al niño: la que está aprendiendo si
 * es del castillo; si ya las ha pasado todas, la más alta del castillo (repaso);
 * si aún no le tocan, la suya (cada niño juega a su nivel).
 */
export function castleSkill(castle: CastleDefinition, current: SkillId): SkillId {
  if (castle.skills.includes(current)) return current;
  const order = (s: SkillId): number => SKILL_IDS.indexOf(s);
  const last = castle.skills[castle.skills.length - 1];
  if (last && order(current) > order(last)) return last;
  return current;
}

/**
 * Las cuentas de una llave (#199): salen del motor (`pickSkill`, que ya mezcla
 * lo de ahora, repaso y reto) y, si el niño sabe algo de antes, al menos una es
 * de repaso: mezclar enseña más que practicar todo junto, pero solo se mezcla
 * lo que ya se sabe. Así no se sale de su 70–85 %.
 */
export function keyPicks(profile: MasteryProfile, rng: Rng, count: number): SkillPick[] {
  const picks = Array.from({ length: Math.max(1, count) }, () => pickSkill(profile, rng));
  const review = masteredSkills(profile);
  // Con una sola cuenta manda la mezcla 60/25/15 de siempre: si el repaso fuera
  // obligado, quien ya domina lo de antes (5.º, 6.º) solo vería sumas de repaso.
  if (count >= 2 && review.length > 0 && !picks.some((p) => p.slot === 'review')) {
    picks[picks.length - 1] = { skill: rng.pick(review), slot: 'review' };
  }
  return picks;
}

// ---------------------------------------------------------------- prueba, sello y campanas

/** Las preguntas de la prueba del castillo: sus habilidades por turnos, mezcladas con la semilla (como la del jefe). */
export function castleExamQueue(castleId: string, seed: number): SkillId[] {
  const castle = getCastle(castleId);
  if (!castle || castle.skills.length === 0) return [];
  const { skills, length } = examOf(castle);
  const queue = Array.from({ length }, (_, i) => skills[i % skills.length] as SkillId);
  const rng = createRng(seed);
  for (let i = queue.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [queue[i], queue[j]] = [queue[j] as SkillId, queue[i] as SkillId];
  }
  return queue;
}

/** La prueba del castillo con los números de su nivel (`liftSkills`): el mismo castillo para todos. */
export function castleExamQueueForChild(castleId: string, profile: MasteryProfile, seed: number): SkillId[] {
  const castle = getCastle(castleId);
  if (!castle) return [];
  const { skills, length } = examOf(castle);
  return queueOf(liftSkills(skills, profile), seed, length);
}

/** La prueba del castillo a su nivel («a mi ritmo», #262): de sus habilidades, las que ya practica. */
export function castleExamQueueAtLevel(castleId: string, profile: MasteryProfile, seed: number): SkillId[] {
  const castle = getCastle(castleId);
  if (!castle) return [];
  const { skills, length } = examOf(castle);
  return queueOf(skillsAtLevel(skills, profile), seed, length);
}

/**
 * La revancha (#200): todo lo de los castillos ganados hasta este, mezclado
 * (repaso espaciado sin que lo parezca). No da nota ni puede bajar nada.
 */
export function rematchQueue(state: CastlesState, castleId: string, seed: number): SkillId[] {
  const until = CASTLES.findIndex((c) => c.id === castleId);
  if (until < 0) return [];
  const skills = CASTLES.slice(0, until + 1)
    .filter((c) => c.id === castleId || castleProgress(state, c.id).won)
    .flatMap((c) => c.skills);
  const rng = createRng(seed);
  return Array.from({ length: GUARDIAN.rematchQuestions }, () => rng.pick(skills));
}

/** Un sello ganado: el castillo, sus estrellas (de la mejor prueba) y su poder. */
export interface SealView {
  castle: CastleDefinition;
  /** Mejor marca de la prueba del castillo (1 si se ganó sin prueba guardada). */
  stars: 1 | 2 | 3;
  best: ExamBest | undefined;
}

/** Los sellos ganados, en el orden de los castillos (para el libro de sellos de la Colección). */
export function sealsWon(state: CastlesState, exams: Readonly<Record<string, ExamBest>>): SealView[] {
  return CASTLES.filter((c) => castleProgress(state, c.id).won).map((castle) => {
    const best = exams[castle.id];
    return { castle, stars: best?.stars ?? 1, best };
  });
}

/** Campanas que ya han vuelto a la torre del reloj (números de campana), en orden. */
export function bellsBack(state: CastlesState): number[] {
  return CASTLES.filter((c) => castleProgress(state, c.id).won).map((c) => c.bell).sort((a, b) => a - b);
}

/** Cuántas campanas tiene la torre del reloj en total (una por castillo). */
export const BELLS_TOTAL = CASTLES.length;

// ---------------------------------------------------------------- validación

/**
 * Comprueba los castillos: ids únicos, salas que existen y llaves suficientes
 * para el trono, al menos cuatro tipos de llave distintos, frases y textos en
 * es y ca, habilidades del castillo en su bloque, campanas sin repetir y puzles
 * de tres pasos en las salas de una idea.
 */
export function validateCastles(castles: readonly CastleDefinition[] = CASTLES): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const bells = new Set<number>();
  for (const c of castles) {
    const where = (msg: string): string => `${c.id}: ${msg}`;
    if (ids.has(c.id)) errors.push(where('castillo repetido'));
    ids.add(c.id);
    if (!/^[a-z0-9-]{1,40}$/.test(c.id)) errors.push(where('el id no vale como región de la prueba'));
    if (bells.has(c.bell)) errors.push(where(`la campana ${c.bell} ya es de otro castillo`));
    bells.add(c.bell);
    const roomIds = new Set<string>();
    for (const r of c.rooms) {
      if (roomIds.has(r.id)) errors.push(where(`sala repetida: ${r.id}`));
      roomIds.add(r.id);
      for (const text of [r.name, r.who.line]) if (!text.es.trim() || !text.ca.trim()) errors.push(where(`${r.id}: falta un texto en es o ca`));
      if (r.key === 'room' && r.puzzle?.steps.length !== ROOM_STEPS) errors.push(where(`${r.id}: una sala de una idea necesita ${ROOM_STEPS} puzles`));
      if (r.key !== 'room' && r.puzzle) errors.push(where(`${r.id}: solo las salas de una idea llevan puzles`));
    }
    if (c.rooms.length < c.keysForThrone || c.keysForThrone < 1) errors.push(where('no hay salas suficientes para abrir el trono'));
    if (new Set(c.rooms.map((r) => r.key)).size < 4) errors.push(where('necesita al menos cuatro tipos de llave distintos'));
    for (const text of [c.name, c.weakness, c.seal.name, c.seal.powerName, c.seal.powerLine]) if (!text.es.trim() || !text.ca.trim()) errors.push(where('falta un texto en es o ca'));
    const block = CURRICULUM_BLOCKS.find((b) => b.id === c.seal.block);
    if (!block) errors.push(where(`el bloque ${c.seal.block} no existe`));
    if (c.skills.length === 0) errors.push(where('no tiene habilidades'));
    for (const s of c.skills) if (!SKILL_IDS.includes(s)) errors.push(where(`la habilidad ${s} no existe`));
    const blockSkills = CURRICULUM_BLOCKS.filter((b) => b.id === c.seal.block || b.id === 'base-ten').flatMap((b) => b.skills);
    for (const s of c.skills) if (block && !blockSkills.includes(s)) errors.push(where(`${s} no es del bloque ${c.seal.block}`));
    // Las habilidades, en orden de currículo.
    const order = c.skills.map((s) => SKILL_IDS.indexOf(s));
    if (order.some((v, i) => i > 0 && v < (order[i - 1] ?? 0))) errors.push(where('las habilidades no van en orden de currículo'));
  }
  return errors;
}

/** El nombre de una habilidad del castillo (para el libro de sellos). */
export function castleSkillNames(castle: CastleDefinition, locale: 'es' | 'ca'): string[] {
  return castle.skills.map((s) => getSkill(s).name[locale]);
}
