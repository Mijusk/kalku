import type { Rng } from './rng.js';
import type { Exercise, Hint, Locale, Localized, MeasureFigure, Operator } from './types.js';

/**
 * Medida y cambio de 3.º a nivel de inicio (Castillo del Mercado, debate de
 * cuatro del 15 dic: /mnt/project-files/castillo-mercado/debate/conclusiones.md).
 *
 * - `money-change-100`: el cambio de la tendera, euros enteros hasta 100 (sin céntimos).
 * - `measure-length`: metros y centímetros (1 m = 100 cm) y medir con regla desde el 0.
 * - `measure-mass`: kilos y gramos (1 kg = 1.000 g) con pesas en la balanza.
 * - `measure-capacity`: litros y mililitros (1 L = 1.000 ml) con jarras.
 *
 * Reglas del debate: una magnitud por ejercicio, la unidad siempre escrita
 * junto a la pregunta, solo equivalencias redondas, «medio» en el nivel alto
 * (y el cuarto solo de kilo), sin decimales. El niño ayuda a la tendera: nunca
 * compra. El motor es numérico: la cuenta real va en «a op b = c» con la
 * respuesta en `c`; lo que ve es el enunciado (que se entiende sin dibujo) o,
 * en el juego, el dibujo con su pregunta corta.
 */

const L = (es: string, ca: string): Localized => ({ es, ca });
const t = (locale: Locale, es: string, ca: string): string => (locale === 'es' ? es : ca);

/** Mil con su punto de miles («1.000», «2.500»): Carme y Elena. */
export function thousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Lo que devuelve un generador de medida, antes de ser `Exercise`. */
export interface MeasureOperation {
  a: number;
  b: number;
  c: number;
  operator: Operator;
  /** La unidad que va junto a la casilla («▢ cm»): siempre escrita (debate). */
  unit: string;
  story: Localized;
  ask?: Localized;
  figure?: MeasureFigure;
}

// ------------------------------------------------------------------ el cambio

/** Billetes con los que se paga (siempre más que el precio). */
const PAY = [10, 20, 50, 100] as const;

/** Lo que vende la tendera: producto de mercado, nunca juguetes ni golosinas. */
const GOODS: readonly { one: Localized }[] = [
  { one: L('un saco de patatas', 'un sac de patates') },
  { one: L('una caja de manzanas', 'una caixa de pomes') },
  { one: L('una tela', 'una tela') },
  { one: L('un queso', 'un formatge') },
  { one: L('una cesta de tomates', 'un cistell de tomàquets') },
  { one: L('un cántaro', 'un càntir') },
];

/** Cómo se paga una cantidad con billetes (de mayor a menor), para el dibujo. */
function notesFor(amount: number): number[] {
  const out: number[] = [];
  let left = amount;
  for (const v of [100, 50, 20, 10, 5]) {
    while (left >= v) {
      out.push(v);
      left -= v;
    }
  }
  return out;
}

/** El cambio: «Cuesta 37 €, pagan con 50 €». Primero completar hasta 10 y 20; después 50 y 100. */
export function moneyChange(rng: Rng): MeasureOperation {
  const paid = rng.pick(PAY);
  const price = paid === 10 ? rng.int(1, 9) : paid === 20 ? rng.int(5, 19) : rng.int(Math.floor(paid / 4), paid - 1);
  const good = rng.pick(GOODS).one;
  return {
    a: paid,
    b: price,
    c: paid - price,
    unit: '€',
    operator: '-',
    figure: { kind: 'change', price, paid: notesFor(paid) },
    ask: L('¿Cuánto cambio devuelve Mercè?', 'Quant canvi torna la Mercè?'),
    story: L(
      `Mercè vende ${good.es} por ${price} €. Le pagan con un billete de ${paid} €. ¿Cuántos euros de cambio devuelve?`,
      `La Mercè ven ${good.ca} per ${price} €. Li paguen amb un bitllet de ${paid} €. Quants euros de canvi torna?`,
    ),
  };
}

// ------------------------------------------------------------------ longitud

const RULER_THINGS: readonly Localized[] = [
  L('Un lápiz', 'Un llapis'),
  L('Una cinta', 'Una cinta'),
  L('Una hoja', 'Una fulla'),
  L('Una zanahoria', 'Una pastanaga'),
  L('Un pincel', 'Un pinzell'),
];

/** Metros y centímetros: leer la regla (desde el 0), metros a centímetros, medio metro y, arriba, «2 m y 30 cm». */
export function measureLength(rng: Rng): MeasureOperation {
  const roll = rng.next();
  if (roll < 0.35) {
    const length = rng.int(3, 15);
    const thing = rng.pick(RULER_THINGS);
    return {
      a: length,
      b: 1,
      c: length,
      unit: 'cm',
      operator: '*',
      figure: { kind: 'ruler', length, max: 16 },
      ask: L('¿Cuántos centímetros mide?', 'Quants centímetres fa?'),
      story: L(
        `${thing.es} empieza en el 0 de la regla y acaba en el ${length}. ¿Cuántos centímetros mide?`,
        `${thing.ca} comença al 0 del regle i acaba al ${length}. Quants centímetres fa?`,
      ),
    };
  }
  if (roll < 0.75) {
    const m = rng.int(1, 9);
    return {
      a: m,
      b: 100,
      c: m * 100,
      unit: 'cm',
      operator: '*',
      ask: L(`${m} ${m === 1 ? 'metro son' : 'metros son'}`, `${m} ${m === 1 ? 'metre són' : 'metres són'}`),
      story: L(
        `Teo corta una tela de ${m} ${m === 1 ? 'metro' : 'metros'}. ¿Cuántos centímetros son?`,
        `En Teo talla una tela de ${m} ${m === 1 ? 'metre' : 'metres'}. Quants centímetres són?`,
      ),
    };
  }
  if (roll < 0.9) {
    return {
      a: 100,
      b: 2,
      c: 50,
      unit: 'cm',
      operator: '/',
      ask: L('Medio metro son', 'Mig metre són'),
      story: L('Teo necesita medio metro de cinta. ¿Cuántos centímetros son?', 'En Teo necessita mig metre de cinta. Quants centímetres són?'),
    };
  }
  const m = rng.int(1, 4);
  const cm = 10 * rng.int(1, 9);
  return {
    a: m * 100,
    b: cm,
    c: m * 100 + cm,
    unit: 'cm',
    operator: '+',
    ask: L(`${m} m y ${cm} cm son`, `${m} m i ${cm} cm són`),
    story: L(
      `Un gigante de la fiesta mide ${m} ${m === 1 ? 'metro' : 'metros'} y ${cm} centímetros. ¿Cuántos centímetros mide en total?`,
      `Un gegant de la festa fa ${m} ${m === 1 ? 'metre' : 'metres'} i ${cm} centímetres. Quants centímetres fa en total?`,
    ),
  };
}

// ------------------------------------------------------------------ masa

/** Pesas de la balanza en gramos (las de kilo, grandes y de hierro). */
const WEIGHTS = [100, 200, 500] as const;

/** Kilos y gramos: kilos a gramos (con referentes), sumar pesas, lo que falta para 1 kg, medio y cuarto de kilo. */
export function measureMass(rng: Rng): MeasureOperation {
  const roll = rng.next();
  if (roll < 0.3) {
    const kg = rng.int(1, 5);
    return {
      a: kg,
      b: 1000,
      c: kg * 1000,
      unit: 'g',
      operator: '*',
      ask: L(`${kg} ${kg === 1 ? 'kilo son' : 'kilos son'}`, `${kg} ${kg === 1 ? 'quilo són' : 'quilos són'}`),
      story:
        kg === 1
          ? L('Un paquete de arroz pesa 1 kilo. ¿Cuántos gramos son?', "Un paquet d'arròs pesa 1 quilo. Quants grams són?")
          : L(`Un paquete de arroz pesa 1 kilo. ¿Cuántos gramos pesan ${kg} paquetes?`, `Un paquet d'arròs pesa 1 quilo. Quants grams pesen ${kg} paquets?`),
    };
  }
  if (roll < 0.6) {
    // Dos pesas en el plato y la fruta en equilibrio en el otro.
    const x = rng.pick(WEIGHTS);
    const y = rng.pick(WEIGHTS.filter((w) => w !== x));
    return {
      a: x,
      b: y,
      c: x + y,
      unit: 'g',
      operator: '+',
      figure: { kind: 'scale', weights: [x, y] },
      ask: L('La balanza está en equilibrio. ¿Cuánto pesa la fruta?', 'La balança està en equilibri. Quant pesa la fruita?'),
      story: L(
        `La balanza está en equilibrio: en un plato, la fruta; en el otro, una pesa de ${x} g y otra de ${y} g. ¿Cuántos gramos pesa la fruta?`,
        `La balança està en equilibri: en un plat, la fruita; a l'altre, un pes de ${x} g i un altre de ${y} g. Quants grams pesa la fruita?`,
      ),
    };
  }
  if (roll < 0.85) {
    const has = 100 * rng.int(1, 9);
    return {
      a: 1000,
      b: has,
      c: 1000 - has,
      unit: 'g',
      operator: '-',
      ask: L(`Hay ${has} g. Para 1 kilo faltan`, `Hi ha ${has} g. Per a 1 quilo falten`),
      story: L(
        `Mercè ha puesto ${has} gramos de cerezas en la bolsa. ¿Cuántos gramos faltan para llegar a 1 kilo?`,
        `La Mercè ha posat ${has} grams de cireres a la bossa. Quants grams falten per arribar a 1 quilo?`,
      ),
    };
  }
  const quarter = rng.chance(0.3);
  return {
    a: 1000,
    b: quarter ? 4 : 2,
    c: quarter ? 250 : 500,
    unit: 'g',
    operator: '/',
    ask: quarter ? L('Un cuarto de kilo son', "Un quart de quilo són") : L('Medio kilo son', 'Mig quilo són'),
    story: quarter
      ? L('Mercè pesa un cuarto de kilo de queso. ¿Cuántos gramos son?', 'La Mercè pesa un quart de quilo de formatge. Quants grams són?')
      : L('Mercè pesa medio kilo de harina. ¿Cuántos gramos son?', 'La Mercè pesa mig quilo de farina. Quants grams són?'),
  };
}

// ------------------------------------------------------------------ capacidad

/** Litros y mililitros: leer la jarra, litros a mililitros, juntar dos jarras, lo que falta para 1 L, medio litro. */
export function measureCapacity(rng: Rng): MeasureOperation {
  const roll = rng.next();
  if (roll < 0.25) {
    const ml = 100 * rng.int(1, 9);
    return {
      a: ml / 100,
      b: 100,
      c: ml,
      unit: 'ml',
      operator: '*',
      figure: { kind: 'jug', ml, max: 1000 },
      ask: L('¿Cuánta agua hay en la jarra?', "Quanta aigua hi ha a la gerra?"),
      story: L(
        `Ona llena una jarra de 1 litro hasta la raya de los ${ml} mililitros. ¿Cuántos mililitros de agua hay?`,
        `L'Ona omple una gerra d'1 litre fins a la ratlla dels ${ml} mil·lilitres. Quants mil·lilitres d'aigua hi ha?`,
      ),
    };
  }
  if (roll < 0.5) {
    const l = rng.int(1, 5);
    return {
      a: l,
      b: 1000,
      c: l * 1000,
      unit: 'ml',
      operator: '*',
      ask: L(`${l} ${l === 1 ? 'litro son' : 'litros son'}`, `${l} ${l === 1 ? 'litre són' : 'litres són'}`),
      story:
        l === 1
          ? L('Un brik de leche tiene 1 litro. ¿Cuántos mililitros son?', 'Un brik de llet té 1 litre. Quants mil·lilitres són?')
          : L(`Un brik de leche tiene 1 litro. ¿Cuántos mililitros hay en ${l} briks?`, `Un brik de llet té 1 litre. Quants mil·lilitres hi ha en ${l} briks?`),
    };
  }
  if (roll < 0.7) {
    const x = 100 * rng.int(1, 5);
    const y = 100 * rng.int(1, 4);
    return {
      a: x,
      b: y,
      c: x + y,
      unit: 'ml',
      operator: '+',
      ask: L(`${x} ml y ${y} ml son`, `${x} ml i ${y} ml són`),
      story: L(
        `Ona echa en el cántaro una jarra de ${x} ml y otra de ${y} ml. ¿Cuántos mililitros hay en el cántaro?`,
        `L'Ona aboca al càntir una gerra de ${x} ml i una altra de ${y} ml. Quants mil·lilitres hi ha al càntir?`,
      ),
    };
  }
  if (roll < 0.88) {
    const has = 100 * rng.int(1, 9);
    return {
      a: 1000,
      b: has,
      c: 1000 - has,
      unit: 'ml',
      operator: '-',
      figure: { kind: 'jug', ml: has, max: 1000 },
      ask: L('¿Cuánto falta para llenar 1 litro?', "Quant falta per omplir 1 litre?"),
      story: L(
        `En la jarra de 1 litro hay ${has} mililitros. ¿Cuántos mililitros faltan para llenarla?`,
        `A la gerra d'1 litre hi ha ${has} mil·lilitres. Quants mil·lilitres falten per omplir-la?`,
      ),
    };
  }
  return {
    a: 1000,
    b: 2,
    c: 500,
    unit: 'ml',
    operator: '/',
    ask: L('Medio litro son', 'Mig litre són'),
    story: L('Ona llena medio litro de agua. ¿Cuántos mililitros son?', "L'Ona omple mig litre d'aigua. Quants mil·lilitres són?"),
  };
}

// ------------------------------------------------------------------ pistas

/**
 * Pistas en 3 niveles, según el error típico (debate): 1 kg no son 100 g,
 * medio kilo no son 50 g, la regla desde el 0, el número grande no siempre
 * pesa más. Nunca dicen la respuesta.
 */
export function measureHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b } = ex;
  if (ex.skill === 'money-change-100') {
    if (level === 1) return t(locale, `El cambio es lo que va del precio hasta lo pagado: de ${b} € hasta ${a} €.`, `El canvi és el que va del preu fins al que han pagat: de ${b} € fins a ${a} €.`);
    if (level === 2) {
      const next = Math.min(a, Math.ceil((b + 1) / 10) * 10);
      return t(locale, `Primero sube de ${b} hasta ${next}. Después, hasta ${a}.`, `Primer puja de ${b} fins a ${next}. Després, fins a ${a}.`);
    }
    return t(locale, `Es una resta: ${a} − ${b}.`, `És una resta: ${a} − ${b}.`);
  }
  if (ex.skill === 'measure-length') {
    if (ex.figure?.kind === 'ruler') {
      if (level === 1) return t(locale, 'Empieza en el 0: el número donde acaba es lo que mide.', 'Comença al 0: el nombre on acaba és el que fa.');
      if (level === 2) return t(locale, 'Mira el número que hay justo donde acaba.', 'Mira el nombre que hi ha just on acaba.');
      return t(locale, 'Pon el dedo en el 0 y ve contando los centímetros hasta donde acaba.', 'Posa el dit al 0 i ves comptant els centímetres fins on acaba.');
    }
    if (ex.operator === '/') {
      if (level === 1) return t(locale, 'Un metro son 100 centímetros. Medio metro es la mitad.', 'Un metre són 100 centímetres. Mig metre és la meitat.');
      if (level === 2) return t(locale, 'La mitad de 100.', 'La meitat de 100.');
      return t(locale, 'Es 100 ÷ 2.', 'És 100 ÷ 2.');
    }
    if (ex.operator === '+') {
      if (level === 1) return t(locale, 'Pasa los metros a centímetros y suma los centímetros que quedan.', 'Passa els metres a centímetres i suma-hi els centímetres que queden.');
      if (level === 2) return t(locale, `Los metros son ${a} cm.`, `Els metres són ${a} cm.`);
      return t(locale, `Es ${a} + ${b}.`, `És ${a} + ${b}.`);
    }
    if (level === 1) return t(locale, 'Un metro son 100 centímetros.', 'Un metre són 100 centímetres.');
    if (level === 2) return t(locale, `${a} veces 100.`, `${a} vegades 100.`);
    return t(locale, `Es ${a} × 100.`, `És ${a} × 100.`);
  }
  if (ex.skill === 'measure-mass') {
    if (ex.operator === '*') {
      if (level === 1) return t(locale, 'Cuidado: 100 es para los metros. Un kilo son 1.000 gramos.', 'Compte: 100 és per als metres. Un quilo són 1.000 grams.');
      if (level === 2) return t(locale, `${a} veces 1.000.`, `${a} vegades 1.000.`);
      return t(locale, `Es ${a} × 1.000.`, `És ${a} × 1.000.`);
    }
    if (ex.operator === '+') {
      if (level === 1) return t(locale, 'En equilibrio, la fruta pesa lo mismo que todas las pesas juntas.', 'En equilibri, la fruita pesa el mateix que tots els pesos junts.');
      if (level === 2) return t(locale, `Junta las pesas: ${a} g y ${b} g.`, `Ajunta els pesos: ${a} g i ${b} g.`);
      return t(locale, `Es ${a} + ${b}.`, `És ${a} + ${b}.`);
    }
    if (ex.operator === '/') {
      if (level === 1) return t(locale, 'Un kilo son 1.000 gramos, no 100.', 'Un quilo són 1.000 grams, no 100.');
      if (level === 2) return t(locale, b === 4 ? 'Parte 1.000 en 4 partes iguales.' : 'La mitad de 1.000.', b === 4 ? 'Parteix 1.000 en 4 parts iguals.' : 'La meitat de 1.000.');
      return t(locale, `Es 1.000 ÷ ${b}.`, `És 1.000 ÷ ${b}.`);
    }
    if (level === 1) return t(locale, 'Un kilo son 1.000 gramos. ¿Cuánto falta desde lo que hay?', 'Un quilo són 1.000 grams. Quant falta des del que hi ha?');
    if (level === 2) return t(locale, `Sube de ${b} hasta 1.000 de 100 en 100.`, `Puja de ${b} fins a 1.000 de 100 en 100.`);
    return t(locale, `Es 1.000 − ${b}.`, `És 1.000 − ${b}.`);
  }
  // measure-capacity
  if (ex.figure?.kind === 'jug' && ex.operator === '*') {
    if (level === 1) return t(locale, 'Mira a qué raya llega el agua.', 'Mira a quina ratlla arriba l’aigua.');
    if (level === 2) return t(locale, 'Cada raya son cien mililitros. Cuenta las rayas hasta el agua.', 'Cada ratlla són cent mil·lilitres. Compta les ratlles fins a l’aigua.');
    return t(locale, 'Cuenta de cien en cien, raya a raya, hasta el agua.', 'Compta de cent en cent, ratlla a ratlla, fins a l’aigua.');
  }
  if (ex.operator === '*') {
    if (level === 1) return t(locale, 'Un litro son 1.000 mililitros, como un kilo son 1.000 gramos.', 'Un litre són 1.000 mil·lilitres, com un quilo són 1.000 grams.');
    if (level === 2) return t(locale, `${a} veces 1.000.`, `${a} vegades 1.000.`);
    return t(locale, `Es ${a} × 1.000.`, `És ${a} × 1.000.`);
  }
  if (ex.operator === '+') {
    if (level === 1) return t(locale, 'Junta lo de las dos jarras.', 'Ajunta el de les dues gerres.');
    if (level === 2) return t(locale, `Cuenta de 100 en 100 desde ${a}.`, `Compta de 100 en 100 des de ${a}.`);
    return t(locale, `Es ${a} + ${b}.`, `És ${a} + ${b}.`);
  }
  if (ex.operator === '/') {
    if (level === 1) return t(locale, 'Un litro son 1.000 mililitros. Medio litro es la mitad.', 'Un litre són 1.000 mil·lilitres. Mig litre és la meitat.');
    if (level === 2) return t(locale, 'La mitad de 1.000.', 'La meitat de 1.000.');
    return t(locale, 'Es 1.000 ÷ 2.', 'És 1.000 ÷ 2.');
  }
  if (level === 1) return t(locale, 'Un litro son 1.000 mililitros. ¿Cuánto falta desde lo que hay?', 'Un litre són 1.000 mil·lilitres. Quant falta des del que hi ha?');
  if (level === 2) return t(locale, `Sube de ${b} hasta 1.000 de 100 en 100.`, `Puja de ${b} fins a 1.000 de 100 en 100.`);
  return t(locale, `Es 1.000 − ${b}.`, `És 1.000 − ${b}.`);
}

/** «Uni la hace contigo»: los pasos sin la respuesta, con la cuenta que hay detrás. */
export function measureSteps(ex: Exercise, locale: Locale): { steps: string[]; head: string } {
  const head = t(locale, 'Lo hacemos juntos:', 'Ho fem junts:');
  return { head, steps: [measureHint(ex, 1, locale), measureHint(ex, 2, locale)] };
}
