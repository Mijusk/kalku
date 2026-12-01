import type { Rng } from './rng.js';
import { getSkill, MULT_TABLES, skillDifficulty } from './skills.js';
import type { Exercise, ExerciseFormat, Locale, Localized, Operator, SkillId } from './types.js';

/** Operandos de una operación a (op) b = c, antes de elegir el formato. */
interface Operation {
  a: number;
  b: number;
  c: number;
  /** Solo si la habilidad mezcla operaciones (`mixed`). */
  operator?: Operator;
  story?: Localized;
}

const NAMES = ['Ana', 'Leo', 'Marta', 'Pau'] as const;

/** Todos femeninos en las dos lenguas, para que «cuántas» concuerde siempre. */
const THINGS: readonly Localized[] = [
  { es: 'manzanas', ca: 'pomes' },
  { es: 'canicas', ca: 'bales' },
  { es: 'galletas', ca: 'galetes' },
  { es: 'piedras', ca: 'pedres' },
  { es: 'flores', ca: 'flors' },
  { es: 'pegatinas', ca: 'enganxines' },
];

type Template = (name: string, a: number, b: number, thing: Localized) => Localized;

const ADD_STORIES: readonly Template[] = [
  (n, a, b, o) => ({
    es: `${n} tiene ${a} ${o.es} y recibe ${b} más. ¿Cuántas tiene ahora?`,
    ca: `${n} té ${a} ${o.ca} i rep ${b} més. Quantes en té ara?`,
  }),
  (n, a, b, o) => ({
    es: `${n} tiene ${a} ${o.es}. Su abuela le da ${b} más. ¿Cuántas tiene en total?`,
    ca: `${n} té ${a} ${o.ca}. La seva àvia li'n dona ${b} més. Quantes en té en total?`,
  }),
  (_n, a, b, o) => ({
    es: `En una cesta hay ${a} ${o.es} y en otra hay ${b}. ¿Cuántas hay juntas?`,
    ca: `En una cistella hi ha ${a} ${o.ca} i en una altra n'hi ha ${b}. Quantes n'hi ha juntes?`,
  }),
];

const SUB_STORIES: readonly Template[] = [
  (n, a, b, o) => ({
    es: `${n} tiene ${a} ${o.es} y regala ${b}. ¿Cuántas le quedan?`,
    ca: `${n} té ${a} ${o.ca} i en regala ${b}. Quantes li'n queden?`,
  }),
  (n, a, b, o) => ({
    es: `Había ${a} ${o.es} en la mesa y ${n} se lleva ${b}. ¿Cuántas quedan?`,
    ca: `Hi havia ${a} ${o.ca} a la taula i ${n} se n'endú ${b}. Quantes en queden?`,
  }),
  (n, a, b, o) => ({
    es: `${n} tenía ${a} ${o.es} y pierde ${b}. ¿Cuántas le quedan?`,
    ca: `${n} tenia ${a} ${o.ca} i en perd ${b}. Quantes li'n queden?`,
  }),
];

/** Recipientes de los problemas de multiplicar: «4 bolsas con 6 galletas en cada una». */
const GROUPS: readonly Localized[] = [
  { es: 'bolsas', ca: 'bosses' },
  { es: 'cajas', ca: 'capses' },
  { es: 'cestas', ca: 'cistelles' },
];

/** Grupos iguales: `a` grupos de `b`. El niño tiene que ver que es una multiplicación. */
type GroupTemplate = (name: string, a: number, b: number, thing: Localized, group: Localized) => Localized;

const MULT_STORIES: readonly GroupTemplate[] = [
  (n, a, b, o, g) => ({
    es: `${n} tiene ${a} ${g.es} con ${b} ${o.es} en cada una. ¿Cuántas ${o.es} tiene en total?`,
    ca: `${n} té ${a} ${g.ca} amb ${b} ${o.ca} a cada una. Quantes ${o.ca} té en total?`,
  }),
  (_n, a, b, o) => ({
    es: `En la mesa hay ${a} platos y en cada plato hay ${b} ${o.es}. ¿Cuántas ${o.es} hay?`,
    ca: `A la taula hi ha ${a} plats i a cada plat hi ha ${b} ${o.ca}. Quantes ${o.ca} hi ha?`,
  }),
  (n, a, b, o) => ({
    es: `${n} pone ${b} ${o.es} en cada fila y hace ${a} filas. ¿Cuántas ${o.es} ha puesto?`,
    ca: `${n} posa ${b} ${o.ca} a cada fila i fa ${a} files. Quantes ${o.ca} ha posat?`,
  }),
];

type OperationGenerator = (rng: Rng) => Operation;

/**
 * Una cuenta de una tabla: un factor de la tabla y el otro de 2 a 10 (el 0 y
 * el 1 no enseñan nada). La tabla va a veces delante y a veces detrás:
 * 3 × 7 y 7 × 3 dan lo mismo y hay que reconocer las dos.
 */
function tableOperation(rng: Rng, skill: SkillId): Operation {
  const tables = MULT_TABLES[skill];
  if (!tables) throw new Error(`La habilidad ${skill} no es de tablas`);
  const table = rng.pick(tables);
  const other = rng.int(2, 10);
  return rng.chance(0.5) ? { a: table, b: other, c: table * other } : { a: other, b: table, c: table * other };
}

/**
 * Un generador por habilidad. Cada uno garantiza las reglas de su
 * habilidad (por ejemplo, «sin llevar» nunca pasa de la decena).
 * Evitamos el 0 como operando: no enseña nada y aburre.
 */
const GENERATORS: Record<SkillId, OperationGenerator> = {
  'add-within-10': (rng) => {
    const c = rng.int(2, 10);
    const a = rng.int(1, c - 1);
    return { a, b: c - a, c };
  },

  'sub-within-10': (rng) => {
    const a = rng.int(2, 10);
    const b = rng.int(1, a - 1);
    return { a, b, c: a - b };
  },

  // 13 + 4 = 17: las unidades suman 9 como mucho.
  'add-within-20-no-carry': (rng) => {
    const unitsA = rng.int(0, 8);
    const b = rng.int(1, 9 - unitsA);
    const a = 10 + unitsA;
    // A veces el número pequeño va primero: 4 + 13.
    return rng.chance(0.3) ? { a: b, b: a, c: a + b } : { a, b, c: a + b };
  },

  // 17 - 4 = 13: se quita de las unidades sin cruzar la decena.
  'sub-within-20-no-borrow': (rng) => {
    const unitsA = rng.int(1, 9);
    const a = 10 + unitsA;
    const b = rng.int(1, unitsA);
    return { a, b, c: a - b };
  },

  // 8 + 5 = 13: dos números de una cifra que pasan de 10.
  'add-within-20-carry': (rng) => {
    const a = rng.int(2, 9);
    const b = rng.int(11 - a, 9);
    return { a, b, c: a + b };
  },

  // 13 - 5 = 8: hay que cruzar la decena.
  'sub-within-20-borrow': (rng) => {
    const a = rng.int(11, 18);
    const unitsA = a - 10;
    const b = rng.int(unitsA + 1, 9);
    return { a, b, c: a - b };
  },

  // Problemas con enunciado: suma o resta según el texto. Operandos de 2 en
  // adelante para que el texto siempre diga «2 manzanas», nunca «1 manzanas».
  'word-problems-within-10': (rng) => {
    const name = rng.pick(NAMES);
    const thing = rng.pick(THINGS);
    if (rng.chance(0.5)) {
      const c = rng.int(4, 10);
      const a = rng.int(2, c - 2);
      const b = c - a;
      return { a, b, c, operator: '+', story: rng.pick(ADD_STORIES)(name, a, b, thing) };
    }
    const a = rng.int(3, 10);
    const b = rng.int(2, a - 1);
    return { a, b, c: a - b, operator: '-', story: rng.pick(SUB_STORIES)(name, a, b, thing) };
  },

  // 40 + 7 = 47: juntar decenas y unidades para formar el número.
  'tens-units': (rng) => {
    const a = 10 * rng.int(2, 9);
    const b = rng.int(1, 9);
    return { a, b, c: a + b };
  },

  // 34 + 25 = 59: ni las unidades ni las decenas pasan de 9; el resultado pasa de 20.
  'add-within-100-no-carry': (rng) => {
    for (;;) {
      const aT = rng.int(1, 8);
      const aU = rng.int(0, 9);
      const bT = rng.int(0, 9 - aT);
      const bU = rng.int(0, 9 - aU);
      const a = 10 * aT + aU;
      const b = 10 * bT + bU;
      // Sin números redondos los dos: 30 + 40 enseña poco de unidades.
      if (b < 2 || a + b <= 20 || (aU === 0 && bU === 0)) continue;
      return rng.chance(0.3) && b >= 10 ? { a: b, b: a, c: a + b } : { a, b, c: a + b };
    }
  },

  // 58 − 23 = 35: se quita a las decenas y a las unidades sin pedir prestado.
  'sub-within-100-no-borrow': (rng) => {
    for (;;) {
      const aT = rng.int(2, 9);
      const aU = rng.int(1, 9);
      const bT = rng.int(0, aT - 1);
      const bU = rng.int(0, aU);
      const b = 10 * bT + bU;
      if (b < 2 || bU === 0) continue;
      const a = 10 * aT + aU;
      return { a, b, c: a - b };
    }
  },

  // 38 + 27 = 65: las unidades pasan de 9 y se lleva una decena (el resultado no pasa de 99).
  'add-within-100-carry': (rng) => {
    const aU = rng.int(2, 9);
    const bU = rng.int(10 - aU, 9);
    const aT = rng.int(1, 7);
    const bT = rng.int(0, 8 - aT);
    const a = 10 * aT + aU;
    const b = 10 * bT + bU;
    return rng.chance(0.3) && b >= 10 ? { a: b, b: a, c: a + b } : { a, b, c: a + b };
  },

  // 52 − 27 = 25: faltan unidades y hay que deshacer una decena.
  'sub-within-100-borrow': (rng) => {
    const aT = rng.int(2, 9);
    const aU = rng.int(0, 8);
    const bU = rng.int(aU + 1, 9);
    const bT = rng.int(0, aT - 1);
    const a = 10 * aT + aU;
    const b = 10 * bT + bU;
    return { a, b, c: a - b };
  },

  // Problemas con números hasta 100: con y sin llevar, el niño decide la operación.
  'word-problems-within-100': (rng) => {
    const name = rng.pick(NAMES);
    const thing = rng.pick(THINGS);
    if (rng.chance(0.5)) {
      const c = rng.int(25, 99);
      const a = rng.int(10, c - 10);
      const b = c - a;
      return { a, b, c, operator: '+', story: rng.pick(ADD_STORIES)(name, a, b, thing) };
    }
    const a = rng.int(25, 99);
    const b = rng.int(10, a - 5);
    return { a, b, c: a - b, operator: '-', story: rng.pick(SUB_STORIES)(name, a, b, thing) };
  },

  // Tablas (Montes de las Tablas).
  'mult-2-5-10': (rng) => tableOperation(rng, 'mult-2-5-10'),
  'mult-3-4': (rng) => tableOperation(rng, 'mult-3-4'),
  'mult-6-7': (rng) => tableOperation(rng, 'mult-6-7'),
  'mult-8-9': (rng) => tableOperation(rng, 'mult-8-9'),

  // Problemas de multiplicar: casi siempre grupos iguales (a grupos de b), y a veces
  // una suma o una resta, para que el niño decida si son grupos iguales o no.
  'word-problems-mult': (rng) => {
    const name = rng.pick(NAMES);
    const thing = rng.pick(THINGS);
    const roll = rng.next();
    if (roll < 0.6) {
      const a = rng.int(2, 9);
      const b = rng.int(2, 10);
      return { a, b, c: a * b, operator: '*', story: rng.pick(MULT_STORIES)(name, a, b, thing, rng.pick(GROUPS)) };
    }
    if (roll < 0.8) {
      const c = rng.int(25, 99);
      const a = rng.int(10, c - 10);
      const b = c - a;
      return { a, b, c, operator: '+', story: rng.pick(ADD_STORIES)(name, a, b, thing) };
    }
    const a = rng.int(25, 99);
    const b = rng.int(10, a - 5);
    return { a, b, c: a - b, operator: '-', story: rng.pick(SUB_STORIES)(name, a, b, thing) };
  },
};

export function hasGenerator(skill: SkillId): boolean {
  return skill in GENERATORS;
}

export interface GenerateOptions {
  /** Si no se indica, 70 % `result` y 30 % `missing`. */
  format?: ExerciseFormat;
}

let counter = 0;

export function generateExercise(skill: SkillId, rng: Rng, options: GenerateOptions = {}): Exercise {
  const skillOperator = getSkill(skill).operator;
  const op = GENERATORS[skill](rng);
  const { a, b, c, story } = op;
  const operator: Operator = skillOperator === 'mixed' ? (op.operator ?? '+') : skillOperator;
  // Los problemas siempre preguntan por el resultado: el niño decide la operación.
  const format: ExerciseFormat = story ? 'result' : (options.format ?? (rng.chance(0.3) ? 'missing' : 'result'));

  let hidden: Exercise['hidden'] = 'c';
  if (format === 'missing') hidden = rng.chance(0.5) ? 'b' : 'a';

  const answer = hidden === 'a' ? a : hidden === 'b' ? b : c;
  // Completar el hueco cuesta un poco más que calcular el resultado.
  const difficulty = skillDifficulty(skill) + (format === 'missing' ? 0.5 : 0);

  counter += 1;
  return {
    id: `${skill}:${a}${operator}${b}:${hidden}:${counter}`,
    skill,
    format,
    operator,
    a,
    b,
    c,
    hidden,
    answer,
    ...(story ? { story } : {}),
    difficulty,
  };
}

/** Cómo se escribe cada operación: la resta con el signo menos de verdad y la multiplicación con «×». */
const OPERATOR_SIGNS: Readonly<Record<Operator, string>> = { '+': '+', '-': '−', '*': '×' };

/** El signo que se ve de una operación: «+», «−» o «×». Único sitio donde se decide. */
export function operatorSign(operator: Operator): string {
  return OPERATOR_SIGNS[operator];
}

/** Texto del ejercicio con el hueco marcado, por ejemplo «7 + _ = 12». */
export function formatExercise(exercise: Exercise, blank = '_', locale: Locale = 'es'): string {
  if (exercise.story) return exercise.story[locale];
  const show = (key: 'a' | 'b' | 'c') => (exercise.hidden === key ? blank : String(exercise[key]));
  return `${show('a')} ${operatorSign(exercise.operator)} ${show('b')} = ${show('c')}`;
}
