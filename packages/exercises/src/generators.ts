import { fractionCompare, fractionOf, fractionRead } from './fractions.js';
import { dataChance, dataCompare, dataMode, dataRead, dataTally } from './data.js';
import { geoPath, geoPerimeter, geoSides, geoSymmetry } from './geometry.js';
import { measureCapacity, measureLength, measureMass, moneyChange } from './measures.js';
import { timeCalendar, timeDuration, timeHour, timeMinutes, timeQuarter } from './time.js';
import type { Rng } from './rng.js';
import { getSkill, MULT_TABLES } from './skills.js';
import type { Exercise, ExerciseFigure, ExerciseFormat, Locale, Localized, Operator, SkillId } from './types.js';

/** Operandos de una operación a (op) b = c, antes de elegir el formato. */
interface Operation {
  a: number;
  b: number;
  c: number;
  /** Solo si la habilidad mezcla operaciones (`mixed`). */
  operator?: Operator;
  story?: Localized;
  /** Resto (solo al dividir con resto): a = b × c + r. */
  r?: number;
  /** Fracciones: el dibujo y la pregunta corta que va con él. */
  figure?: ExerciseFigure;
  ask?: Localized;
  /** Medida: la unidad junto a la casilla. */
  unit?: string;
  /** La hora: lo que va delante de la casilla («8:▢»). */
  lead?: string;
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

/** Repartir: «Ana reparte 12 manzanas entre 3 amigos». `a` ÷ `b` = lo que toca a cada uno. */
const SHARE_STORIES: readonly Template[] = [
  (n, a, b, o) => ({
    es: `${n} reparte ${a} ${o.es} entre ${b} amigos, las mismas a cada uno. ¿Cuántas le tocan a cada uno?`,
    ca: `${n} reparteix ${a} ${o.ca} entre ${b} amics, les mateixes a cadascun. Quantes en toquen a cadascun?`,
  }),
  (_n, a, b, o) => ({
    es: `Hay ${a} ${o.es} y ${b} platos. Si en cada plato van las mismas, ¿cuántas van en cada plato?`,
    ca: `Hi ha ${a} ${o.ca} i ${b} plats. Si a cada plat hi van les mateixes, quantes van a cada plat?`,
  }),
];

/** Agrupar: «Leo pone 24 galletas en bolsas de 6». `a` ÷ `b` = cuántos grupos salen. */
const GROUP_STORIES: readonly GroupTemplate[] = [
  (n, a, b, o, g) => ({
    es: `${n} pone ${a} ${o.es} en ${g.es} de ${b}. ¿Cuántas ${g.es} llena?`,
    ca: `${n} posa ${a} ${o.ca} en ${g.ca} de ${b}. Quantes ${g.ca} omple?`,
  }),
  (n, a, b, o) => ({
    es: `${n} tiene ${a} ${o.es} y hace filas de ${b}. ¿Cuántas filas le salen?`,
    ca: `${n} té ${a} ${o.ca} i fa files de ${b}. Quantes files li surten?`,
  }),
];

type OperationGenerator = (rng: Rng) => Operation;

/** Una división exacta: el divisor de `divisors` y el cociente de `min` a `max` (a = b × c). */
function divOperation(rng: Rng, divisors: readonly number[], min: number, max: number): Operation {
  const b = rng.pick(divisors);
  const c = rng.int(min, max);
  return { a: b * c, b, c };
}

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

  // Contar hasta 199: el número que va después o antes (más a menudo al cruzar una decena o el 100)
  // y seguir una serie de 10 en 10. Es una cuenta de verdad: n + 1, n − 1 o el último + 10.
  'count-within-199': (rng) => {
    const roll = rng.next();
    if (roll < 0.4) {
      // Después: 129 → 130, 99 → 100. Las decenas que se cruzan, a menudo.
      const n = rng.chance(0.4) ? 10 * rng.int(9, 18) + 9 : rng.int(95, 198);
      return { a: n, b: 1, c: n + 1, operator: '+', story: countStory('after', n) };
    }
    if (roll < 0.7) {
      // Antes: 130 → 129, 100 → 99.
      const n = rng.chance(0.4) ? 10 * rng.int(10, 19) : rng.int(96, 199);
      return { a: n, b: 1, c: n - 1, operator: '-', story: countStory('before', n) };
    }
    // De 10 en 10: 104, 114, 124… ¿cuál sigue? (el último que se ve + 10, sin pasar de 199).
    const first = rng.int(80, 159);
    const last = first + 20;
    return { a: last, b: 10, c: last + 10, operator: '+', story: countStory('tens', first) };
  },

  // Comparar hasta 199: «¿qué número es mayor (o menor): 147 o 174?». No es una cuenta, pero se guarda
  // como una para que la respuesta cuadre siempre: mayor = menor + diferencia; menor = mayor − diferencia.
  // A menudo con las mismas cifras cambiadas o la misma centena, que es donde se equivocan.
  'compare-within-199': (rng) => {
    const [x, y] = comparePair(rng);
    const big = Math.max(x, y);
    const small = Math.min(x, y);
    if (rng.chance(0.5)) return { a: small, b: big - small, c: big, operator: '+', story: compareStory('bigger', x, y) };
    return { a: big, b: big - small, c: small, operator: '-', story: compareStory('smaller', x, y) };
  },

  // Euros hasta 50 (monedas de 1 y 2 € y billetes de 5, 10, 20 y 50 €): juntar dos y pagar.
  'money-within-50': (rng) => {
    if (rng.chance(0.5)) {
      for (;;) {
        const a = rng.pick(MONEY);
        const b = rng.pick(MONEY);
        if (a === b || a + b > 70) continue;
        return { a, b, c: a + b, operator: '+', story: moneyJoinStory(rng.pick(NAMES), a, b) };
      }
    }
    const have = rng.pick([5, 10, 20, 50] as const);
    const price = rng.int(have <= 10 ? 1 : 3, have - 1);
    return { a: have, b: price, c: have - price, operator: '-', story: moneySpendStory(rng.pick(NAMES), have, price, rng.pick(BUYS)) };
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

  // Lago del Reparto. Repartir por igual: hasta 30, entre 2, 3, 4 o 5 (siempre exacta).
  'div-share': (rng) => divOperation(rng, [2, 3, 4, 5], 2, 6),
  // La división como la tabla al revés: divisor y cociente de 2 a 10 (exacta, hasta 100).
  'div-tables': (rng) => divOperation(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10], 2, 10),
  // Con resto (4.º): hasta 99, divisor de 2 a 9 y el resto de 1 hasta uno menos que el divisor.
  // «23 ÷ 5 = _ y sobran 3» pregunta cuánto toca; con hueco, «23 ÷ 5 = 4 y sobran _», cuánto sobra.
  'div-remainder': (rng) => {
    for (;;) {
      const b = rng.int(2, 9);
      const c = rng.int(2, 9);
      const r = rng.int(1, b - 1);
      const a = b * c + r;
      if (a <= 99) return { a, b, c, r };
    }
  },

  // Problemas de dividir: repartir o agrupar (exactos), y a veces grupos iguales de multiplicar o una
  // resta, para que el niño decida si divide, multiplica o resta.
  'word-problems-div': (rng) => {
    const name = rng.pick(NAMES);
    const thing = rng.pick(THINGS);
    const roll = rng.next();
    if (roll < 0.55) {
      const { a, b, c } = divOperation(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10], 2, 10);
      const story = rng.chance(0.5) ? rng.pick(SHARE_STORIES)(name, a, b, thing) : rng.pick(GROUP_STORIES)(name, a, b, thing, rng.pick(GROUPS));
      return { a, b, c, operator: '/', story };
    }
    if (roll < 0.85) {
      const a = rng.int(2, 9);
      const b = rng.int(2, 10);
      return { a, b, c: a * b, operator: '*', story: rng.pick(MULT_STORIES)(name, a, b, thing, rng.pick(GROUPS)) };
    }
    const a = rng.int(25, 99);
    const b = rng.int(10, a - 5);
    return { a, b, c: a - b, operator: '-', story: rng.pick(SUB_STORIES)(name, a, b, thing) };
  },

  // Molino de los Trozos: fracciones (fractions.ts).
  'frac-read': (rng) => fractionRead(rng),
  'frac-of': (rng) => fractionOf(rng),
  'frac-compare': (rng) => fractionCompare(rng),

  // Castillo del Mercado: el cambio y la medida (measures.ts).
  'money-change-100': (rng) => moneyChange(rng),
  'measure-length': (rng) => measureLength(rng),
  'measure-mass': (rng) => measureMass(rng),
  'measure-capacity': (rng) => measureCapacity(rng),

  // Castillo de los Espejos: geometría con dibujo (geometry.ts).
  'geo-sides': (rng) => geoSides(rng),
  'geo-perimeter': (rng) => geoPerimeter(rng),
  'geo-symmetry': (rng) => geoSymmetry(rng),
  'geo-path': (rng) => geoPath(rng),

  // Observatorio de las Nubes: datos con dibujo (data.ts).
  'data-tally': (rng) => dataTally(rng),
  'data-read': (rng) => dataRead(rng),
  'data-compare': (rng) => dataCompare(rng),
  'data-mode': (rng) => dataMode(rng),
  'data-chance': (rng) => dataChance(rng),

  // Torre del Reloj: la hora y el calendario con dibujo (time.ts).
  'time-hour': (rng) => timeHour(rng),
  'time-quarter': (rng) => timeQuarter(rng),
  'time-minutes': (rng) => timeMinutes(rng),
  'time-duration': (rng) => timeDuration(rng),
  'time-calendar': (rng) => timeCalendar(rng),
};

function countStory(kind: 'after' | 'before' | 'tens', n: number): Localized {
  if (kind === 'after') return { es: `¿Qué número va justo después del ${n}?`, ca: `Quin nombre va just després del ${n}?` };
  if (kind === 'before') return { es: `¿Qué número va justo antes del ${n}?`, ca: `Quin nombre va just abans del ${n}?` };
  const seq = `${n}, ${n + 10}, ${n + 20}`;
  return { es: `Cuenta de 10 en 10: ${seq}… ¿Qué número sigue?`, ca: `Compta de 10 en 10: ${seq}… Quin nombre ve ara?` };
}

/** Dos números distintos hasta 199: cifras cambiadas (147 y 174), misma centena y decena, o al azar. */
function comparePair(rng: Rng): [number, number] {
  for (;;) {
    const roll = rng.next();
    let x: number;
    let y: number;
    if (roll < 0.35) {
      const h = rng.int(0, 1);
      const t = rng.int(1, 9);
      const u = rng.int(1, 9);
      x = 100 * h + 10 * t + u;
      y = 100 * h + 10 * u + t;
    } else if (roll < 0.6) {
      const base = 10 * rng.int(2, 19);
      x = base + rng.int(0, 9);
      y = base + rng.int(0, 9);
    } else {
      x = rng.int(10, 199);
      y = rng.int(10, 199);
    }
    if (x !== y && x <= 199 && y <= 199 && x >= 10 && y >= 10) return [x, y];
  }
}

function compareStory(kind: 'bigger' | 'smaller', x: number, y: number): Localized {
  return kind === 'bigger'
    ? { es: `¿Qué número es mayor: ${x} o ${y}?`, ca: `Quin nombre és més gran: ${x} o ${y}?` }
    : { es: `¿Qué número es menor: ${x} o ${y}?`, ca: `Quin nombre és més petit: ${x} o ${y}?` };
}

/** Monedas y billetes de euro del ciclo inicial. */
const MONEY = [1, 2, 5, 10, 20, 50] as const;

/** En catalán «de» se apostrofa delante de 1 y 11: «d'1 euro», «d'11 euros». */
function deCa(n: number): string {
  return n === 1 || n === 11 ? `d'${n}` : `de ${n}`;
}

/** «una moneda de 2 euros», «un billete de 10 euros». */
function piece(value: number): Localized {
  const unit = value === 1 ? { es: 'euro', ca: 'euro' } : { es: 'euros', ca: 'euros' };
  return value <= 2
    ? { es: `una moneda de ${value} ${unit.es}`, ca: `una moneda ${deCa(value)} ${unit.ca}` }
    : { es: `un billete de ${value} ${unit.es}`, ca: `un bitllet ${deCa(value)} ${unit.ca}` };
}

function moneyJoinStory(name: string, a: number, b: number): Localized {
  const pa = piece(a);
  const pb = piece(b);
  return {
    es: `${name} tiene ${pa.es} y ${pb.es}. ¿Cuántos euros tiene?`,
    ca: `${name} té ${pa.ca} i ${pb.ca}. Quants euros té?`,
  };
}

/** Cosas que se compran (en las dos lenguas con el mismo género, para «un»/«una»). */
const BUYS: readonly Localized[] = [
  { es: 'un cuento', ca: 'un conte' },
  { es: 'una pelota', ca: 'una pilota' },
  { es: 'un helado', ca: 'un gelat' },
  { es: 'una libreta', ca: 'una llibreta' },
  { es: 'un puzle', ca: 'un trencaclosques' },
];

function moneySpendStory(name: string, have: number, price: number, thing: Localized): Localized {
  const unit = (n: number): string => (n === 1 ? 'euro' : 'euros');
  return {
    es: `${name} tiene ${have} euros y compra ${thing.es} de ${price} ${unit(price)}. ¿Cuántos euros le quedan?`,
    ca: `${name} té ${have} euros i compra ${thing.ca} ${deCa(price)} ${unit(price)}. Quants euros li queden?`,
  };
}

export function hasGenerator(skill: SkillId): boolean {
  return skill in GENERATORS;
}

export interface GenerateOptions {
  /** Si no se indica, 70 % `result` y 30 % `missing`. */
  format?: ExerciseFormat;
}

let counter = 0;

/**
 * Dificultad del premio de un ejercicio: igual en todos los cursos (debate del 15 dic). Completar el hueco y
 * los problemas con enunciado cuestan más de verdad (leer, decidir la operación), así que dan un poco más.
 */
export function rewardDifficulty(skill: SkillId, format: ExerciseFormat): number {
  return 1 + (format === 'missing' ? 0.5 : 0) + (skill.startsWith('word-problems') ? 0.5 : 0);
}

export function generateExercise(skill: SkillId, rng: Rng, options: GenerateOptions = {}): Exercise {
  const skillOperator = getSkill(skill).operator;
  const op = GENERATORS[skill](rng);
  const { a, b, c, story, r, figure, ask, unit, lead } = op;
  const operator: Operator = skillOperator === 'mixed' ? (op.operator ?? '+') : skillOperator;
  // Los problemas siempre preguntan por el resultado: el niño decide la operación. Al dividir con resto,
  // la mitad de las veces se pregunta cuánto sobra (el hueco es el resto).
  const missingShare = r !== undefined ? 0.5 : 0.3;
  const format: ExerciseFormat = story ? 'result' : (options.format ?? (rng.chance(missingShare) ? 'missing' : 'result'));

  let hidden: Exercise['hidden'] = 'c';
  if (format === 'missing') hidden = r !== undefined ? 'r' : rng.chance(0.5) ? 'b' : 'a';

  const answer = hidden === 'a' ? a : hidden === 'b' ? b : hidden === 'r' ? (r ?? 0) : c;
  const difficulty = rewardDifficulty(skill, format);

  counter += 1;
  return {
    id: `${skill}:${a}${operator}${b}:${hidden}:${counter}`,
    skill,
    format,
    operator,
    a,
    b,
    c,
    ...(r !== undefined ? { r } : {}),
    hidden,
    answer,
    ...(story ? { story } : {}),
    ...(figure ? { figure } : {}),
    ...(ask ? { ask } : {}),
    ...(unit ? { unit } : {}),
    ...(lead ? { lead } : {}),
    difficulty,
  };
}

/** Cómo se escribe cada operación: la resta con el signo menos de verdad, la multiplicación con «×» y la división con «÷». */
const OPERATOR_SIGNS: Readonly<Record<Operator, string>> = { '+': '+', '-': '−', '*': '×', '/': '÷' };

/** El signo que se ve de una operación: «+», «−», «×» o «÷». Único sitio donde se decide. */
export function operatorSign(operator: Operator): string {
  return OPERATOR_SIGNS[operator];
}

/** Texto del ejercicio con el hueco marcado, por ejemplo «7 + _ = 12» o «23 ÷ 5 = 4 y sobran _». */
export function formatExercise(exercise: Exercise, blank = '_', locale: Locale = 'es'): string {
  if (exercise.story) return exercise.story[locale];
  const show = (key: 'a' | 'b' | 'c') => (exercise.hidden === key ? blank : String(exercise[key]));
  const sum = `${show('a')} ${operatorSign(exercise.operator)} ${show('b')} = ${show('c')}`;
  if (exercise.r === undefined) return sum;
  return `${sum} ${remainderWords(exercise, locale)} ${exercise.hidden === 'r' ? blank : String(exercise.r)}`;
}

/** «y sobran» / «i en sobren» (en singular si sobra 1 y se ve). */
export function remainderWords(exercise: Exercise, locale: Locale): string {
  const one = exercise.r === 1 && exercise.hidden !== 'r';
  if (locale === 'ca') return one ? 'i en sobra' : 'i en sobren';
  return one ? 'y sobra' : 'y sobran';
}
