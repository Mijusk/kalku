import { operatorSign } from './generators.js';
import { fractionHint, fractionSteps } from './fractions.js';
import { answerText } from './choice.js';
import { dataHint, dataSteps } from './data.js';
import { timeHint, timeSteps } from './time.js';
import { geoHint, geoSteps } from './geometry.js';
import { measureHint, measureSteps } from './measures.js';
import type { Exercise, Hint, Locale } from './types.js';

/**
 * Pistas en tres niveles, de menos a más ayuda:
 * 1. Una estrategia («cuenta hacia delante desde el mayor»).
 * 2. La descomposición del cálculo («8 + 5 = 8 + 2 + 3»).
 * 3. Casi la solución, dejando el último paso al niño.
 *
 * En el combate solo son gratis la 1 y la 2: la ayuda grande es el comodín
 * «Uni la hace contigo» (`uniGuide`, más abajo). Los acertijos, los puzles y
 * la prueba de nivel siguen usando las tres.
 *
 * Fallar nunca quita monedas: da una pista y otra oportunidad.
 */
export function getHint(exercise: Exercise, level: Hint['level'], locale: Locale): Hint {
  if (exercise.skill === 'count-within-199') return { level, text: countHint(exercise, level, locale) };
  if (exercise.skill === 'compare-within-199') return { level, text: compareHint(exercise, level, locale) };
  if (exercise.skill === 'money-within-50' && level === 1) return { level, text: moneyHint(exercise, locale) };
  if (exercise.skill === 'div-remainder') return { level, text: remainderHint(exercise, level, locale) };
  if (exercise.skill.startsWith('frac-')) return { level, text: fractionHint(exercise, level, locale) };
  if (exercise.skill.startsWith('measure-') || exercise.skill === 'money-change-100') return { level, text: measureHint(exercise, level, locale) };
  if (exercise.skill.startsWith('geo-')) return { level, text: geoHint(exercise, level, locale) };
  if (exercise.skill.startsWith('data-')) return { level, text: dataHint(exercise, level, locale) };
  if (exercise.skill.startsWith('time-')) return { level, text: timeHint(exercise, level, locale) };
  if (exercise.story) return { level, text: storyHint(exercise, level, locale) };
  if (exercise.operator === '/') {
    const text = exercise.format === 'missing' ? divMissingHint(exercise, level, locale) : divHint(exercise, level, locale);
    return { level, text };
  }
  if (exercise.operator === '*') {
    const text = exercise.format === 'missing' ? multMissingHint(exercise, level, locale) : multHint(exercise, level, locale);
    return { level, text };
  }
  const text =
    exercise.format === 'missing' ? missingHint(exercise, level, locale) : resultHint(exercise, level, locale);
  return { level, text };
}

const t = (locale: Locale, es: string, ca: string): string => (locale === 'ca' ? ca : es);

/**
 * Contar hasta 199 (n + 1, n − 1 o la serie de 10 en 10): primero cómo se cuenta y luego qué cifra
 * cambia. Las dos primeras pistas no dicen el número.
 */
function countHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const tens = ex.b === 10;
  if (tens) {
    if (level === 1) return t(locale, 'De 10 en 10, sube una decena cada vez y las unidades no cambian.', 'De 10 en 10, puja una desena cada vegada i les unitats no canvien.');
    if (level === 2) return t(locale, `Suma 10 al último: ${ex.a} + 10`, `Suma 10 a l'últim: ${ex.a} + 10`);
    return t(locale, `Las unidades siguen siendo ${ex.a % 10}. ¿Qué decena va después de la de ${ex.a}?`, `Les unitats continuen sent ${ex.a % 10}. Quina desena ve després de la de ${ex.a}?`);
  }
  const after = ex.operator === '+';
  if (level === 1) {
    return after
      ? t(locale, 'Es el número que dices justo después al contar.', 'És el nombre que dius just després en comptar.')
      : t(locale, 'Es el número que dices justo antes al contar.', 'És el nombre que dius just abans en comptar.');
  }
  if (level === 2) return after ? t(locale, `Uno más: ${ex.a} + 1`, `Un més: ${ex.a} + 1`) : t(locale, `Uno menos: ${ex.a} − 1`, `Un menys: ${ex.a} − 1`);
  const u = ex.a % 10;
  if (after && u === 9) return t(locale, 'Después del 9 las unidades vuelven a 0 y sube una decena.', 'Després del 9 les unitats tornen a 0 i puja una desena.');
  if (!after && u === 0) return t(locale, 'Antes del 0 las unidades pasan a 9 y baja una decena.', 'Abans del 0 les unitats passen a 9 i baixa una desena.');
  return after
    ? t(locale, `Las unidades pasan de ${u} a ${u + 1}; lo demás no cambia.`, `Les unitats passen de ${u} a ${u + 1}; la resta no canvia.`)
    : t(locale, `Las unidades pasan de ${u} a ${u - 1}; lo demás no cambia.`, `Les unitats passen de ${u} a ${u - 1}; la resta no canvia.`);
}

/** Centenas, decenas y unidades de un número hasta 199. */
function places(n: number): [number, number, number] {
  return [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
}

/**
 * Comparar hasta 199: se mira de izquierda a derecha y decide la primera cifra distinta.
 * El ejercicio guarda los dos números como menor + diferencia (o mayor − diferencia).
 */
function compareHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const bigger = ex.operator === '+';
  const big = bigger ? ex.c : ex.a;
  const small = bigger ? ex.a : ex.c;
  if (level === 1) {
    return t(
      locale,
      'Mira primero las centenas; si son iguales, las decenas; y si también, las unidades.',
      'Mira primer les centenes; si són iguals, les desenes; i si també, les unitats.',
    );
  }
  const [bh, bt, bu] = places(big);
  const [sh, st, su] = places(small);
  const describe = (n: number, [h, d, u]: [number, number, number]): string =>
    t(locale, `${n}: ${h} centenas, ${d} decenas y ${u} unidades`, `${n}: ${h} centenes, ${d} desenes i ${u} unitats`);
  // El orden de la pista no dice cuál gana (va por las unidades, no por el tamaño).
  if (level === 2) {
    const first = bu <= su ? ([big, [bh, bt, bu]] as const) : ([small, [sh, st, su]] as const);
    const second = first[0] === big ? ([small, [sh, st, su]] as const) : ([big, [bh, bt, bu]] as const);
    return `${describe(first[0], [...first[1]])}. ${describe(second[0], [...second[1]])}.`;
  }
  const place = bh !== sh ? t(locale, 'las centenas', 'les centenes') : bt !== st ? t(locale, 'las decenas', 'les desenes') : t(locale, 'las unidades', 'les unitats');
  return bigger
    ? t(locale, `Deciden ${place}: gana el que tiene más.`, `Decideixen ${place}: guanya el que en té més.`)
    : t(locale, `Deciden ${place}: gana el que tiene menos.`, `Decideixen ${place}: guanya el que en té menys.`);
}

/** Euros: primero, si se junta dinero o se paga. Luego, como cualquier problema. */
function moneyHint(ex: Exercise, locale: Locale): string {
  return ex.operator === '+'
    ? t(locale, 'Junta lo que vale cada moneda y cada billete: es una suma.', 'Ajunta el que val cada moneda i cada bitllet: és una suma.')
    : t(locale, 'Al pagar, el dinero que tienes baja: es una resta.', 'En pagar, els diners que tens baixen: és una resta.');
}

/**
 * Problemas con enunciado: primero ayudan a decidir la operación y solo
 * después a calcularla.
 */
function storyHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  if (level === 1) {
    // Los de dividir: repartir o hacer grupos es dividir; grupos iguales y el total, multiplicar.
    if (ex.skill === 'word-problems-div') {
      return t(
        locale,
        'Si repartes por igual o haces grupos, divide. Si sabes los grupos y buscas el total, multiplica.',
        'Si reparteixes a parts iguals o fas grups, divideix. Si saps els grups i busques el total, multiplica.',
      );
    }
    // Solo los problemas de multiplicar hablan de grupos: a los de 1.º no se les mezcla.
    if (ex.skill === 'word-problems-mult') {
      return t(
        locale,
        'Si hay grupos iguales, multiplica. Si te dan más, suma. Si se quitan, resta.',
        "Si hi ha grups iguals, multiplica. Si te'n donen més, suma. Si se'n treuen, resta.",
      );
    }
    return t(
      locale,
      'Si te dan o juntas más, suma. Si se van o se quitan, resta.',
      "Si te'n donen o n'ajuntes més, suma. Si se'n van o se'n treuen, resta.",
    );
  }
  if (level === 2) {
    const sign = operatorSign(ex.operator);
    const names = { '+': ['una suma', 'una suma'], '-': ['una resta', 'una resta'], '*': ['una multiplicación', 'una multiplicació'], '/': ['una división', 'una divisió'] } as const;
    const [es, ca] = names[ex.operator];
    return t(locale, `Es ${es}: ${ex.a} ${sign} ${ex.b}`, `És ${ca}: ${ex.a} ${sign} ${ex.b}`);
  }
  if (ex.operator === '/') return divHint(ex, 3, locale);
  return ex.operator === '*' ? multHint(ex, 3, locale) : resultHint(ex, 3, locale);
}

/**
 * Dividir (a ÷ b = ?), de menos a más ayuda: 1, qué es dividir (repartir de
 * uno en uno o la tabla al revés); 2, la multiplicación que hay que buscar;
 * 3, los saltos de b en b hasta a, para contarlos. Nunca se dice el resultado.
 */
function divHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b } = ex;
  if (level === 1) {
    return ex.skill === 'div-share'
      ? t(locale, `Reparte los ${a} de uno en uno en ${b} montones, hasta que no quede ninguno.`, `Reparteix els ${a} d'un en un en ${b} piles, fins que no en quedi cap.`)
      : t(locale, `Dividir es la tabla al revés: ¿qué número por ${b} da ${a}?`, `Dividir és la taula al revés: quin nombre per ${b} fa ${a}?`);
  }
  if (level === 2) return t(locale, `Busca en la tabla del ${b}: ? × ${b} = ${a}`, `Busca a la taula del ${b}: ? × ${b} = ${a}`);
  return t(locale, `${skipCount(b, ex.c)}: ¿cuántos saltos de ${b} hasta ${a}?`, `${skipCount(b, ex.c)}: quants salts de ${b} fins a ${a}?`);
}

/**
 * Dividir con hueco. `_ ÷ b = c` es una multiplicación (c × b); `a ÷ _ = c`
 * es buscar entre cuántos se reparte (c × ? = a).
 */
function divMissingHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b, c } = ex;
  if (ex.hidden === 'a') {
    if (level === 1) return t(locale, `Si repartes entre ${b} y tocan a ${c}, ¿cuántos había?`, `Si reparteixes entre ${b} i en toquen ${c} a cadascun, quants n'hi havia?`);
    if (level === 2) return t(locale, `Es una multiplicación: ${c} × ${b}`, `És una multiplicació: ${c} × ${b}`);
    return multHint({ ...ex, operator: '*', a: c, b, c: a, hidden: 'c', format: 'result' }, 3, locale);
  }
  if (level === 1) return t(locale, `¿Entre cuántos hay que repartir ${a} para que toquen a ${c}?`, `Entre quants cal repartir ${a} perquè en toquin ${c} a cadascun?`);
  if (level === 2) return t(locale, `Busca en la tabla del ${c}: ${c} × ? = ${a}`, `Busca a la taula del ${c}: ${c} × ? = ${a}`);
  return t(locale, `${skipCount(c, b)}: ¿cuántos saltos de ${c} hasta ${a}?`, `${skipCount(c, b)}: quants salts de ${c} fins a ${a}?`);
}

/**
 * Dividir con resto (a ÷ b = c y sobran r). Si se pregunta cuánto toca: cuántas
 * veces cabe el divisor sin pasarse. Si se pregunta cuánto sobra: lo que queda
 * después de repartir b × c.
 */
function remainderHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b } = ex;
  const q = ex.c;
  const shared = b * q;
  if (ex.hidden !== 'r') {
    if (level === 1) {
      return t(
        locale,
        `¿Cuántas veces cabe el ${b} en el ${a}? Busca en la tabla del ${b} el más cercano que no pase de ${a}.`,
        `Quantes vegades hi cap el ${b} en el ${a}? Busca a la taula del ${b} el més proper que no passi de ${a}.`,
      );
    }
    if (level === 2) return t(locale, `Quita lo que sobra: ${a} − ${a - shared} = ${shared}. ¿Qué número por ${b} da ${shared}?`, `Treu el que sobra: ${a} − ${a - shared} = ${shared}. Quin nombre per ${b} fa ${shared}?`);
    return t(locale, `${skipCount(b, q)}: ¿cuántos saltos de ${b}?`, `${skipCount(b, q)}: quants salts de ${b}?`);
  }
  if (level === 1) return t(locale, `Ya has repartido ${b} × ${q}. Lo que sobra es lo que falta hasta ${a}.`, `Ja has repartit ${b} × ${q}. El que sobra és el que falta fins a ${a}.`);
  if (level === 2) return t(locale, `${b} × ${q} = ${shared}. ¿Cuánto va de ${shared} a ${a}?`, `${b} × ${q} = ${shared}. Quant va de ${shared} a ${a}?`);
  return `${a} − ${shared} = ?`;
}

/**
 * Estrategia de cada tabla, de la más fácil a la más difícil. La pista usa el
 * factor más fácil de los dos: en 9 × 2 se piensa en el doble de 9.
 */
const TABLE_EASE: readonly number[] = [10, 2, 5, 3, 4, 9, 6, 8, 7];

/** El factor con el que se piensa la cuenta (`by`) y el otro (`n`): n × by. */
function multFactors(ex: Pick<Exercise, 'a' | 'b'>): { by: number; n: number } {
  const rank = (x: number): number => {
    const i = TABLE_EASE.indexOf(x);
    return i === -1 ? TABLE_EASE.length : i;
  };
  return rank(ex.a) <= rank(ex.b) ? { by: ex.a, n: ex.b } : { by: ex.b, n: ex.a };
}

/** «5, 10, 15» : los primeros `steps` múltiplos de `by`. */
function skipCount(by: number, steps: number): string {
  return Array.from({ length: Math.max(1, steps) }, (_, i) => by * (i + 1)).join(', ');
}

/**
 * Tablas, de menos a más ayuda: 1, la estrategia de la tabla (el doble, de 5
 * en 5, ×9 = ×10 menos uno…); 2, la cuenta partida; 3, la última suma o resta.
 * Nunca se dice el resultado.
 */
function multHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { by, n } = multFactors(ex);
  const head = `${ex.a} × ${ex.b}`;
  switch (by) {
    case 10:
      if (level === 1) return t(locale, 'Multiplicar por 10 es poner un 0 detrás.', 'Multiplicar per 10 és posar un 0 al darrere.');
      if (level === 2) return t(locale, `${head} son ${n} decenas.`, `${head} són ${n} desenes.`);
      return t(locale, `${n} decenas: escribe el ${n} y un 0 detrás.`, `${n} desenes: escriu el ${n} i un 0 al darrere.`);
    case 2:
      if (level === 1) return t(locale, `Por 2 es el doble: ${n} y otra vez ${n}.`, `Per 2 és el doble: ${n} i un altre cop ${n}.`);
      if (level === 2) return `${head} = ${n} + ${n}`;
      return n > 5 && n < 10
        ? t(locale, `${n} + ${10 - n} = 10. Ahora, 10 + ${2 * n - 10} = ?`, `${n} + ${10 - n} = 10. Ara, 10 + ${2 * n - 10} = ?`)
        : t(locale, `Empieza en ${n} y cuenta ${n} hacia delante.`, `Comença a ${n} i compta ${n} endavant.`);
    case 5:
      if (level === 1) return t(locale, `Cuenta de 5 en 5, ${n} veces.`, `Compta de 5 en 5, ${n} vegades.`);
      if (level === 2) return t(locale, `Cuenta: ${skipCount(5, Math.floor((n - 1) / 2) + 1)}…`, `Compta: ${skipCount(5, Math.floor((n - 1) / 2) + 1)}…`);
      return t(locale, `${skipCount(5, n - 1)}… ¿y el siguiente?`, `${skipCount(5, n - 1)}… i el següent?`);
    case 3:
      if (level === 1) return t(locale, `Por 3 es sumar el ${n} tres veces.`, `Per 3 és sumar el ${n} tres vegades.`);
      if (level === 2) return `${head} = ${n} + ${n} + ${n}`;
      return t(locale, `${n} + ${n} = ${2 * n}. Ahora, ${2 * n} + ${n} = ?`, `${n} + ${n} = ${2 * n}. Ara, ${2 * n} + ${n} = ?`);
    case 4:
      if (level === 1) return t(locale, 'Por 4 es el doble del doble.', 'Per 4 és el doble del doble.');
      if (level === 2) return `${head} = ${n} × 2 × 2`;
      return t(locale, `El doble de ${n} es ${2 * n}. Ahora, ${2 * n} + ${2 * n} = ?`, `El doble de ${n} és ${2 * n}. Ara, ${2 * n} + ${2 * n} = ?`);
    case 9:
      if (level === 1) return t(locale, `9 veces es 10 veces menos una: ${n} × 10 − ${n}.`, `9 vegades és 10 vegades menys una: ${n} × 10 − ${n}.`);
      if (level === 2) return `${head} = ${n} × 10 − ${n}`;
      return t(locale, `${n} × 10 = ${10 * n}. Ahora, ${10 * n} − ${n} = ?`, `${n} × 10 = ${10 * n}. Ara, ${10 * n} − ${n} = ?`);
    case 6:
      if (level === 1) return t(locale, '6 veces es 5 veces y una más.', '6 vegades és 5 vegades i una més.');
      if (level === 2) return `${head} = ${n} × 5 + ${n}`;
      return t(locale, `${n} × 5 = ${5 * n}. Ahora, ${5 * n} + ${n} = ?`, `${n} × 5 = ${5 * n}. Ara, ${5 * n} + ${n} = ?`);
    case 8:
      if (level === 1) return t(locale, '8 veces es 10 veces menos 2 veces.', '8 vegades és 10 vegades menys 2 vegades.');
      if (level === 2) return `${head} = ${n} × 10 − ${n} × 2`;
      return t(locale, `${n} × 10 = ${10 * n} y ${n} × 2 = ${2 * n}. Ahora, ${10 * n} − ${2 * n} = ?`, `${n} × 10 = ${10 * n} i ${n} × 2 = ${2 * n}. Ara, ${10 * n} − ${2 * n} = ?`);
    default:
      // 7 (y cualquier otra): 5 veces y 2 veces más.
      if (level === 1) return t(locale, `${by} veces es 5 veces y ${by - 5} veces más.`, `${by} vegades és 5 vegades i ${by - 5} vegades més.`);
      if (level === 2) return `${head} = ${n} × 5 + ${n} × ${by - 5}`;
      return t(
        locale,
        `${n} × 5 = ${5 * n} y ${n} × ${by - 5} = ${(by - 5) * n}. Ahora, ${5 * n} + ${(by - 5) * n} = ?`,
        `${n} × 5 = ${5 * n} i ${n} × ${by - 5} = ${(by - 5) * n}. Ara, ${5 * n} + ${(by - 5) * n} = ?`,
      );
  }
}

/**
 * Tablas con hueco (4 × _ = 20): son saltos. ¿Cuántos saltos de 4 hacen falta
 * para llegar a 20? El nivel 2 dice cómo contarlos con los dedos y el 3 enseña
 * todos los saltos y deja contarlos.
 */
function multMissingHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const known = ex.hidden === 'a' ? ex.b : ex.a;
  const jumps = ex.answer;
  if (level === 1) return t(locale, `¿Cuántos saltos de ${known} hay que dar para llegar a ${ex.c}?`, `Quants salts de ${known} cal fer per arribar a ${ex.c}?`);
  // Sin la lista de saltos: en 2 × _ = 8, «2, 4…» enseñaría un 4, que es la respuesta.
  if (level === 2) {
    return t(
      locale,
      `Cuenta de ${known} en ${known} hasta ${ex.c} y levanta un dedo en cada salto.`,
      `Compta de ${known} en ${known} fins a ${ex.c} i aixeca un dit a cada salt.`,
    );
  }
  return t(locale, `${skipCount(known, jumps)}: ¿cuántos números has dicho?`, `${skipCount(known, jumps)}: quants números has dit?`);
}

function resultHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b } = ex;
  if (ex.skill === 'tens-units') return tensUnitsHint(ex, level, locale);
  // Números hasta 100: por decenas y unidades, no contando de uno en uno.
  if (Math.max(a, b, ex.c) > 20) return bigHint(ex, level, locale);

  if (ex.operator === '+') {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    const toTen = 10 - big;
    const crossesTen = big < 10 && big + small > 10;

    if (level === 1) {
      return crossesTen
        ? t(locale, `Primero llega hasta 10 y luego suma lo que falta.`, `Primer arriba fins a 10 i després suma el que falta.`)
        : t(locale, `Empieza en ${big} y cuenta ${small} hacia delante.`, `Comença a ${big} i compta ${small} endavant.`);
    }
    if (level === 2) {
      return crossesTen
        ? t(
            locale,
            `${big} + ${small} = ${big} + ${toTen} + ${small - toTen}`,
            `${big} + ${small} = ${big} + ${toTen} + ${small - toTen}`,
          )
        : t(locale, `Cuenta: ${countSteps(big, halfway(small), 1)}…`, `Compta: ${countSteps(big, halfway(small), 1)}…`);
    }
    return crossesTen
      ? t(locale, `${big} + ${toTen} = 10. Ahora, 10 + ${small - toTen} = ?`, `${big} + ${toTen} = 10. Ara, 10 + ${small - toTen} = ?`)
      : t(locale, `${countSteps(big, small - 1, 1)}… ¿y el siguiente?`, `${countSteps(big, small - 1, 1)}… i el següent?`);
  }

  // Resta
  const unitsA = a % 10;
  const crossesTen = a > 10 && b > unitsA;

  if (level === 1) {
    return crossesTen
      ? t(locale, `Primero baja hasta 10 y luego quita lo que falta.`, `Primer baixa fins a 10 i després treu el que falta.`)
      : t(locale, `Empieza en ${a} y cuenta ${b} hacia atrás.`, `Comença a ${a} i compta ${b} enrere.`);
  }
  if (level === 2) {
    return crossesTen
      ? `${a} − ${b} = ${a} − ${unitsA} − ${b - unitsA}`
      : t(locale, `Cuenta hacia atrás: ${countSteps(a, halfway(b), -1)}…`, `Compta enrere: ${countSteps(a, halfway(b), -1)}…`);
  }
  return crossesTen
    ? t(locale, `${a} − ${unitsA} = 10. Ahora, 10 − ${b - unitsA} = ?`, `${a} − ${unitsA} = 10. Ara, 10 − ${b - unitsA} = ?`)
    : t(locale, `${countSteps(a, b - 1, -1)}… ¿y el siguiente?`, `${countSteps(a, b - 1, -1)}… i el següent?`);
}

/** 40 + 7: el número se forma con sus decenas delante y sus unidades detrás. */
function tensUnitsHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const tens = Math.floor(ex.a / 10);
  if (level === 1) return t(locale, `${ex.a} son ${tens} decenas. Añade ${ex.b} unidades.`, `${ex.a} són ${tens} desenes. Afegeix-hi ${ex.b} unitats.`);
  if (level === 2) return t(locale, `${tens} decenas y ${ex.b} unidades.`, `${tens} desenes i ${ex.b} unitats.`);
  return t(locale, `Las decenas van delante: primero el ${tens} y luego el ${ex.b}.`, `Les desenes van davant: primer el ${tens} i després el ${ex.b}.`);
}

/** _ + 7 = 47 o 40 + _ = 47: separar el número en decenas y unidades. */
function tensUnitsMissingHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const tens = Math.floor(ex.c / 10);
  const units = ex.c % 10;
  if (level === 1) return t(locale, `Separa ${ex.c} en decenas y unidades.`, `Separa ${ex.c} en desenes i unitats.`);
  if (ex.hidden === 'a') {
    if (level === 2) return t(locale, `${ex.c} son ${tens} decenas y ${units} unidades.`, `${ex.c} són ${tens} desenes i ${units} unitats.`);
    return t(locale, `Es el ${tens} con un 0 detrás.`, `És el ${tens} amb un 0 darrere.`);
  }
  if (level === 2) return `${ex.c} = ${ex.c - units} + ?`;
  return t(locale, `Mira la última cifra de ${ex.c}.`, `Mira l'última xifra de ${ex.c}.`);
}

/**
 * Sumas y restas hasta 100: primero las decenas, luego las unidades.
 * 34 + 25 = 34 + 20 + 5; 52 − 27 = 52 − 20 − 7.
 */
function bigHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b } = ex;
  const bTens = b - (b % 10);
  const bUnits = b % 10;
  const plus = ex.operator === '+';
  const sign = plus ? '+' : '−';
  if (level === 1) {
    if (plus) {
      return (a % 10) + bUnits > 9
        ? t(locale, 'Suma las decenas y luego las unidades. Si las unidades pasan de 9, llevas una decena.', 'Suma les desenes i després les unitats. Si les unitats passen de 9, portes una desena.')
        : t(locale, 'Suma primero las decenas y luego las unidades.', 'Suma primer les desenes i després les unitats.');
    }
    return bUnits > a % 10
      ? t(locale, 'Quita primero las decenas. Luego quita las unidades bajando hasta la decena de antes.', 'Treu primer les desenes. Després treu les unitats baixant fins a la desena anterior.')
      : t(locale, 'Resta primero las decenas y luego las unidades.', 'Resta primer les desenes i després les unitats.');
  }
  // Un número de una cifra (o redondo): no hay nada que partir.
  if (bTens === 0 || bUnits === 0) {
    const toTen = plus ? 10 - (a % 10) : a % 10;
    if (level === 2) return t(locale, `Piensa en decenas: ${a} ${sign} ${b}. ¿Hasta qué decena llegas?`, `Pensa en desenes: ${a} ${sign} ${b}. Fins a quina desena arribes?`);
    if (bUnits === 0) return t(locale, `${a} ${sign} ${bTens}: cambia solo la cifra de las decenas.`, `${a} ${sign} ${bTens}: canvia només la xifra de les desenes.`);
    if (!plus && a % 10 === 0) return t(locale, `Piensa en 10 − ${b} y súmalo a ${a - 10}.`, `Pensa en 10 − ${b} i suma-ho a ${a - 10}.`);
    const ten = plus ? a + toTen : a - toTen;
    return toTen > 0 && toTen < b
      ? t(locale, `${a} ${sign} ${toTen} = ${ten}. Ahora, ${ten} ${sign} ${b - toTen} = ?`, `${a} ${sign} ${toTen} = ${ten}. Ara, ${ten} ${sign} ${b - toTen} = ?`)
      : t(locale, `Cambia solo las unidades: ${a % 10} ${sign} ${b}.`, `Canvia només les unitats: ${a % 10} ${sign} ${b}.`);
  }
  if (level === 2) return `${a} ${sign} ${b} = ${a} ${sign} ${bTens} ${sign} ${bUnits}`;
  const step = plus ? a + bTens : a - bTens;
  return t(locale, `${a} ${sign} ${bTens} = ${step}. Ahora, ${step} ${sign} ${bUnits} = ?`, `${a} ${sign} ${bTens} = ${step}. Ara, ${step} ${sign} ${bUnits} = ?`);
}

function missingHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b, c } = ex;
  const big = Math.max(a, b, c) > 20;
  if (ex.skill === 'tens-units') return tensUnitsMissingHint(ex, level, locale);

  if (ex.operator === '+') {
    const known = ex.hidden === 'a' ? b : a;
    if (level === 1) {
      return t(locale, `¿Cuánto le falta a ${known} para llegar a ${c}?`, `Quant li falta a ${known} per arribar a ${c}?`);
    }
    if (level === 2) {
      return big
        ? t(locale, `Ve de 10 en 10 desde ${known} sin pasarte de ${c}, y luego de 1 en 1.`, `Ves de 10 en 10 des de ${known} sense passar-te de ${c}, i després d'1 en 1.`)
        : t(locale, `Cuenta desde ${known} hasta ${c}.`, `Compta des de ${known} fins a ${c}.`);
    }
    return t(locale, `Es lo mismo que ${c} − ${known}.`, `És el mateix que ${c} − ${known}.`);
  }

  // Resta con hueco
  if (ex.hidden === 'b') {
    if (level === 1) return t(locale, `¿Cuánto hay que quitar a ${a} para que quede ${c}?`, `Quant cal treure a ${a} perquè quedi ${c}?`);
    if (level === 2) {
      return big
        ? t(locale, `Ve de 10 en 10 desde ${c} sin pasarte de ${a}, y luego de 1 en 1.`, `Ves de 10 en 10 des de ${c} sense passar-te de ${a}, i després d'1 en 1.`)
        : t(locale, `Cuenta desde ${c} hasta ${a}.`, `Compta des de ${c} fins a ${a}.`);
    }
    return t(locale, `Es lo mismo que ${a} − ${c}.`, `És el mateix que ${a} − ${c}.`);
  }
  // hidden === 'a': _ − b = c
  if (level === 1) return t(locale, `¿De qué número quitas ${b} y te quedan ${c}?`, `De quin número treus ${b} i te'n queden ${c}?`);
  if (level === 2) return t(locale, `Piensa al revés: ${c} + ${b}.`, `Pensa-ho al revés: ${c} + ${b}.`);
  return t(locale, `${c} + ${b} = ?`, `${c} + ${b} = ?`);
}

/**
 * Pasos que enseña la pista de nivel 2: la mitad de los que faltan, sin
 * llegar nunca a la respuesta. El nivel 3 enseña todos menos el último.
 */
function halfway(steps: number): number {
  return Math.floor((steps - 1) / 2);
}

/** «8, 9, 10» para mostrar el conteo paso a paso. */
function countSteps(start: number, steps: number, direction: number): string {
  const values = [start];
  for (let i = 1; i <= steps; i++) values.push(start + i * direction);
  return values.join(', ');
}

// ---------------------------------------------------------------- Uni la hace contigo

/**
 * Dibujo de un paso de Uni. Lo pinta el juego en HTML; aquí solo van los datos.
 * - `line`: recta numérica. `stops` son las paradas; `null` es la que escribe
 *   el niño (nunca se pinta su número). `jumps` es lo que se salta en cada tramo.
 * - `blocks`: bloques de base 10 de cada número (centenas, barras y cubitos).
 * - `groups`: `groups` grupos iguales de `each` puntos.
 */
export type UniPicture =
  | { kind: 'line'; stops: (number | null)[]; jumps: string[] }
  | { kind: 'blocks'; numbers: number[] }
  | { kind: 'groups'; groups: number; each: number };

/**
 * «Uni la hace contigo» (comodín del duelo, debate del 10 dic 2026): Uni hace
 * la cuenta paso a paso y deja el último número para el niño.
 */
export interface UniGuide {
  /** Lo que hace Uni, en pasos cortos y en orden. */
  steps: string[];
  /** El último paso, con «?»: ese número lo escribe el niño (es la respuesta). Nunca lo dice. */
  ask: string;
  /** El último paso resuelto, para «Ver cómo se hace». */
  done: string;
  /** Un dibujo, cuando se puede (bloques, recta o grupos). */
  picture?: UniPicture;
}

/** Paradas de una recta como mucho: más no caben en el panel del móvil. */
const LINE_MAX_STOPS = 11;
/** Puntos de un dibujo de grupos como mucho. */
const GROUPS_MAX = 50;

/** El último paso, con el hueco y resuelto. `head` acaba justo antes del número. */
function lastStep(head: string, answer: number): Pick<UniGuide, 'ask' | 'done'> {
  return { ask: `${head}?`, done: `${head}${answer}` };
}

/** Recta: desde `start`, saltos con signo; la última parada es la del niño. */
function linePicture(start: number, jumps: number[]): UniPicture | undefined {
  if (jumps.length === 0 || jumps.length + 1 > LINE_MAX_STOPS) return undefined;
  const stops: (number | null)[] = [start];
  let at = start;
  for (const j of jumps.slice(0, -1)) {
    at += j;
    stops.push(at);
  }
  stops.push(null);
  return { kind: 'line', stops, jumps: jumps.map((j) => (j < 0 ? `−${-j}` : `+${j}`)) };
}

/** Recta de saltos iguales de `by` desde 0 hasta `to` (todas las paradas se ven: lo que se cuenta son los saltos). */
function hopsPicture(by: number, to: number): UniPicture | undefined {
  const count = by > 0 ? Math.round(to / by) : 0;
  if (count < 1 || count + 1 > LINE_MAX_STOPS) return undefined;
  return { kind: 'line', stops: Array.from({ length: count + 1 }, (_, i) => i * by), jumps: Array.from({ length: count }, () => `+${by}`) };
}

function groupsPicture(groups: number, each: number): UniPicture | undefined {
  return groups >= 1 && each >= 1 && groups * each <= GROUPS_MAX && groups <= 10 ? { kind: 'groups', groups, each } : undefined;
}

function withPicture(guide: Omit<UniGuide, 'picture'>, picture: UniPicture | undefined): UniGuide {
  return picture ? { ...guide, picture } : guide;
}

/** Pone un paso delante (por ejemplo, «Es lo mismo que 13 − 8.»). */
function lead(step: string, guide: UniGuide): UniGuide {
  return { ...guide, steps: [step, ...guide.steps] };
}

/**
 * Los pasos de Uni para un ejercicio, en castellano o catalán. El último paso
 * (`ask`) deja el número para el niño y nunca lo enseña; `done` lo resuelve.
 * Cada familia de habilidades tiene su forma de hacerlo: llegar a la decena,
 * decenas y unidades, la estrategia de cada tabla, saltos para dividir…
 */
export function uniGuide(exercise: Exercise, locale: Locale): UniGuide {
  const ex = exercise;
  if (ex.skill === 'count-within-199') return countGuide(ex, locale);
  if (ex.skill === 'compare-within-199') return compareGuide(ex, locale);
  if (ex.skill === 'div-remainder') return remainderGuide(ex, locale);
  if (ex.skill === 'tens-units') return tensUnitsGuide(ex, locale);
  if (ex.skill.startsWith('frac-')) {
    const { steps, head } = fractionSteps(ex, locale);
    return { steps, ...lastStep(head, ex.answer) };
  }
  if (ex.skill.startsWith('measure-') || ex.skill === 'money-change-100') {
    const { steps, head } = measureSteps(ex, locale);
    return { steps, ...lastStep(head, ex.answer) };
  }
  if (ex.skill.startsWith('geo-')) {
    const { steps, head } = geoSteps(ex, locale);
    return { steps, ...lastStep(head, ex.answer) };
  }
  if (ex.skill === 'data-chance') {
    // El azar se contesta con una palabra: el último paso la dice resuelta, nunca un número.
    const { steps, head } = dataSteps(ex, locale);
    return { steps, ask: `${head}?`, done: `${head}${answerText(ex, locale)}` };
  }
  if (ex.skill.startsWith('data-')) {
    const { steps, head } = dataSteps(ex, locale);
    return { steps, ...lastStep(head, ex.answer) };
  }
  if (ex.skill === 'time-quarter') {
    // Los cuartos se contestan con una frase: el último paso la dice resuelta.
    const { steps, head } = timeSteps(ex, locale);
    return { steps, ask: `${head}?`, done: `${head}${answerText(ex, locale)}` };
  }
  if (ex.skill.startsWith('time-')) {
    const { steps, head } = timeSteps(ex, locale);
    return { steps, ...lastStep(head, ex.answer) };
  }
  if (ex.story) return storyGuide(ex, locale);
  if (ex.operator === '*') return ex.format === 'missing' ? hopsGuide(ex.hidden === 'a' ? ex.b : ex.a, ex.c, ex.answer, locale) : multGuide(ex.a, ex.b, ex.answer, locale);
  if (ex.operator === '/') {
    if (ex.hidden === 'a') return lead(t(locale, `Es una multiplicación: ${ex.c} × ${ex.b}.`, `És una multiplicació: ${ex.c} × ${ex.b}.`), multGuide(ex.c, ex.b, ex.answer, locale));
    if (ex.hidden === 'b') return divGuide(ex.a, ex.c, ex.answer, false, locale);
    return divGuide(ex.a, ex.b, ex.answer, ex.skill === 'div-share', locale);
  }
  return addSubOrMissing(ex, locale);
}

/** Sumas y restas, también con hueco: el hueco se convierte en la cuenta que lo resuelve. */
function addSubOrMissing(ex: Exercise, locale: Locale): UniGuide {
  const { a, b, c } = ex;
  if (ex.format !== 'missing') return addSubGuide(a, b, ex.operator === '+', ex.answer, locale);
  if (ex.operator === '+') {
    const known = ex.hidden === 'a' ? b : a;
    return lead(t(locale, `Es lo mismo que ${c} − ${known}.`, `És el mateix que ${c} − ${known}.`), addSubGuide(c, known, false, ex.answer, locale));
  }
  if (ex.hidden === 'b') return lead(t(locale, `Es lo mismo que ${a} − ${c}.`, `És el mateix que ${a} − ${c}.`), addSubGuide(a, c, false, ex.answer, locale));
  return lead(t(locale, `Piensa al revés: ${c} + ${b}.`, `Pensa-ho al revés: ${c} + ${b}.`), addSubGuide(c, b, true, ex.answer, locale));
}

/**
 * a + b o a − b, como se haría con una recta: las decenas de golpe, luego
 * hasta la decena y lo que falta; si no se cruza la decena, de 1 en 1.
 */
function addSubGuide(a: number, b: number, plus: boolean, answer: number, locale: Locale): UniGuide {
  const sign = plus ? '+' : '−';
  const dir = plus ? 1 : -1;
  // Al sumar números pequeños se empieza por el mayor (8 + 5, no 5 + 8).
  const start = plus && Math.max(a, b) <= 20 ? Math.max(a, b) : a;
  const other = plus && Math.max(a, b) <= 20 ? Math.min(a, b) : b;
  if (other === 0) return { steps: [], ...lastStep(`${start} ${sign} 0 = `, answer) };
  const steps: string[] = [];
  const jumps: number[] = [];
  const tens = other - (other % 10);
  const units = other % 10;
  let at = start;
  if (tens > 0) {
    if (units > 0) steps.push(t(locale, `Partimos el ${other} en ${tens} y ${units}.`, `Partim el ${other} en ${tens} i ${units}.`));
    if (units === 0) {
      // Solo decenas: de 10 en 10.
      const hops = tens / 10;
      for (let i = 0; i < hops; i += 1) jumps.push(10 * dir);
      if (hops === 1) {
        steps.push(t(locale, `Un salto de 10: cambia la decena y las unidades no.`, `Un salt de 10: canvia la desena i les unitats no.`));
        return withPicture({ steps, ...lastStep(`${start} ${sign} 10 = `, answer) }, linePicture(start, jumps));
      }
      steps.push(t(locale, `Son ${hops} saltos de 10.`, `Són ${hops} salts de 10.`));
      return withPicture({ steps, ...lastStep(`${countSteps(start, hops - 1, 10 * dir)}, `, answer) }, linePicture(start, jumps));
    }
    const mid = at + tens * dir;
    steps.push(`${at} ${sign} ${tens} = ${mid}`);
    jumps.push(tens * dir);
    at = mid;
  }
  // Las unidades: hasta la decena y lo que falta, o de 1 en 1.
  const unitsHere = at % 10;
  const toTen = plus ? 10 - unitsHere : unitsHere;
  const crosses = plus ? unitsHere > 0 && unitsHere + units > 10 : unitsHere > 0 && units > unitsHere;
  if (crosses) {
    const ten = at + toTen * dir;
    steps.push(
      tens > 0
        ? t(locale, `Partimos el ${units} en ${toTen} y ${units - toTen}: ${at} ${sign} ${toTen} = ${ten}`, `Partim el ${units} en ${toTen} i ${units - toTen}: ${at} ${sign} ${toTen} = ${ten}`)
        : t(locale, `Partimos el ${units} en ${toTen} y ${units - toTen}.`, `Partim el ${units} en ${toTen} i ${units - toTen}.`),
    );
    if (tens === 0) steps.push(`${at} ${sign} ${toTen} = ${ten}`);
    jumps.push(toTen * dir, (units - toTen) * dir);
    return withPicture({ steps, ...lastStep(`${ten} ${sign} ${units - toTen} = `, answer) }, linePicture(start, jumps));
  }
  if (tens > 0) {
    jumps.push(units * dir);
    return withPicture({ steps, ...lastStep(`${at} ${sign} ${units} = `, answer) }, linePicture(start, jumps));
  }
  // Sin cruzar la decena: de 1 en 1 desde el primero.
  for (let i = 0; i < units; i += 1) jumps.push(dir);
  steps.push(
    plus
      ? t(locale, `Empezamos en ${at} y damos ${units} ${units === 1 ? 'salto' : 'saltos'} de 1 hacia delante.`, `Comencem a ${at} i fem ${units} ${units === 1 ? 'salt' : 'salts'} d'1 endavant.`)
      : t(locale, `Empezamos en ${at} y damos ${units} ${units === 1 ? 'salto' : 'saltos'} de 1 hacia atrás.`, `Comencem a ${at} i fem ${units} ${units === 1 ? 'salt' : 'salts'} d'1 enrere.`),
  );
  return withPicture({ steps, ...lastStep(`${countSteps(at, units - 1, dir)}, `, answer) }, linePicture(start, jumps));
}

/** Tablas: la estrategia de la tabla más fácil de los dos factores, hecha paso a paso. */
function multGuide(a: number, b: number, answer: number, locale: Locale): UniGuide {
  const { by, n } = multFactors({ a, b });
  const picture = groupsPicture(by, n);
  const make = (steps: string[], head: string): UniGuide => withPicture({ steps, ...lastStep(head, answer) }, picture);
  switch (by) {
    case 10:
      return make([t(locale, `${n} × 10 son ${n} decenas.`, `${n} × 10 són ${n} desenes.`)], t(locale, `${n} decenas = `, `${n} desenes = `));
    case 2:
      if (n > 5 && n < 10) return make([t(locale, `Por 2 es el doble: ${n} + ${n}.`, `Per 2 és el doble: ${n} + ${n}.`), `${n} + ${10 - n} = 10`], `10 + ${2 * n - 10} = `);
      return make([t(locale, 'Por 2 es el doble.', 'Per 2 és el doble.')], `${n} + ${n} = `);
    case 5:
      return make([t(locale, `Contamos de 5 en 5, ${n} veces.`, `Comptem de 5 en 5, ${n} vegades.`)], `${skipCount(5, n - 1)}, `);
    case 3:
      return make([t(locale, `Por 3 es sumar el ${n} tres veces.`, `Per 3 és sumar el ${n} tres vegades.`), `${n} + ${n} = ${2 * n}`], `${2 * n} + ${n} = `);
    case 4:
      return make([t(locale, 'Por 4 es el doble del doble.', 'Per 4 és el doble del doble.'), t(locale, `El doble de ${n} es ${2 * n}.`, `El doble de ${n} és ${2 * n}.`)], `${2 * n} + ${2 * n} = `);
    case 9:
      return make([t(locale, '9 veces es 10 veces menos una.', '9 vegades és 10 vegades menys una.'), `${n} × 10 = ${10 * n}`], `${10 * n} − ${n} = `);
    case 6:
      return make([t(locale, '6 veces es 5 veces y una más.', '6 vegades és 5 vegades i una més.'), `${n} × 5 = ${5 * n}`], `${5 * n} + ${n} = `);
    case 8:
      return make([t(locale, '8 veces es 10 veces menos 2 veces.', '8 vegades és 10 vegades menys 2 vegades.'), `${n} × 10 = ${10 * n}`, `${n} × 2 = ${2 * n}`], `${10 * n} − ${2 * n} = `);
    default: {
      // 7 (y cualquier otra de más de 5): 5 veces y las que faltan.
      const more = Math.max(1, by - 5);
      return make(
        [t(locale, `${by} veces es 5 veces y ${more} más.`, `${by} vegades és 5 vegades i ${more} més.`), `${n} × 5 = ${5 * n}`, `${n} × ${more} = ${more * n}`],
        `${5 * n} + ${more * n} = `,
      );
    }
  }
}

/** Cuántos saltos de `by` hasta `to` (tablas con hueco y dividir): la recta enseña los saltos y el niño los cuenta. */
function hopsGuide(by: number, to: number, answer: number, locale: Locale): UniGuide {
  return withPicture(
    { steps: [t(locale, `Saltamos de ${by} en ${by} hasta llegar a ${to}.`, `Saltem de ${by} en ${by} fins a arribar a ${to}.`)], ...lastStep(t(locale, `Saltos de ${by} hasta ${to}: `, `Salts de ${by} fins a ${to}: `), answer) },
    hopsPicture(by, to),
  );
}

/** a ÷ b: repartir en montones (con dibujo) o la tabla al revés, con saltos. */
function divGuide(a: number, b: number, answer: number, share: boolean, locale: Locale): UniGuide {
  if (share) {
    return withPicture(
      { steps: [t(locale, `Repartimos ${a} en ${b} montones, de uno en uno.`, `Repartim ${a} en ${b} piles, d'un en un.`)], ...lastStep(t(locale, 'En cada montón hay ', "A cada pila n'hi ha "), answer) },
      groupsPicture(b, answer),
    );
  }
  return lead(t(locale, `Dividir es la tabla al revés: ? × ${b} = ${a}.`, `Dividir és la taula al revés: ? × ${b} = ${a}.`), hopsGuide(b, a, answer, locale));
}

/** Dividir con resto: cuántas veces cabe (quitando lo que sobra) o lo que sobra. */
function remainderGuide(ex: Exercise, locale: Locale): UniGuide {
  const { a, b } = ex;
  const q = ex.c;
  const shared = b * q;
  if (ex.hidden === 'r') return { steps: [t(locale, `Ya has repartido ${b} × ${q} = ${shared}.`, `Ja has repartit ${b} × ${q} = ${shared}.`)], ...lastStep(`${a} − ${shared} = `, ex.answer) };
  return lead(t(locale, `Quitamos lo que sobra: ${a} − ${a - shared} = ${shared}.`, `Traiem el que sobra: ${a} − ${a - shared} = ${shared}.`), hopsGuide(b, shared, ex.answer, locale));
}

/** 40 + 7: decenas delante y unidades detrás, con bloques. */
function tensUnitsGuide(ex: Exercise, locale: Locale): UniGuide {
  const { a, b, c } = ex;
  if (ex.format !== 'missing') {
    const tens = Math.floor(a / 10);
    return withPicture(
      {
        steps: [t(locale, `${a} son ${tens} decenas.`, `${a} són ${tens} desenes.`), t(locale, `${b} son ${b} unidades.`, `${b} són ${b} unitats.`)],
        ...lastStep(t(locale, `${tens} decenas y ${b} unidades: `, `${tens} desenes i ${b} unitats: `), ex.answer),
      },
      { kind: 'blocks', numbers: [a, b] },
    );
  }
  const tens = Math.floor(c / 10);
  if (ex.hidden === 'a') {
    return withPicture(
      { steps: [t(locale, `${c} son ${tens} decenas y ${c % 10} unidades.`, `${c} són ${tens} desenes i ${c % 10} unitats.`)], ...lastStep(t(locale, `${tens} decenas: `, `${tens} desenes: `), ex.answer) },
      { kind: 'blocks', numbers: [c] },
    );
  }
  return withPicture(
    { steps: [t(locale, `${a} son ${Math.floor(a / 10)} decenas. Faltan las unidades.`, `${a} són ${Math.floor(a / 10)} desenes. Falten les unitats.`)], ...lastStep(`${c} − ${a} = `, ex.answer) },
    { kind: 'blocks', numbers: [a] },
  );
}

/** Contar hasta 199: uno más, uno menos o diez más, en la recta. */
function countGuide(ex: Exercise, locale: Locale): UniGuide {
  const { a } = ex;
  if (ex.b === 10) {
    return withPicture(
      { steps: [t(locale, 'De 10 en 10: sube una decena y las unidades no cambian.', 'De 10 en 10: puja una desena i les unitats no canvien.')], ...lastStep(`${a} + 10 = `, ex.answer) },
      linePicture(a, [10]),
    );
  }
  const after = ex.operator === '+';
  const u = a % 10;
  const step = after
    ? u === 9
      ? t(locale, 'Después del 9, las unidades vuelven a 0 y sube una decena.', 'Després del 9, les unitats tornen a 0 i puja una desena.')
      : t(locale, `Uno más que ${a}: solo cambian las unidades.`, `Un més que ${a}: només canvien les unitats.`)
    : u === 0
      ? t(locale, 'Antes del 0, las unidades pasan a 9 y baja una decena.', 'Abans del 0, les unitats passen a 9 i baixa una desena.')
      : t(locale, `Uno menos que ${a}: solo cambian las unidades.`, `Un menys que ${a}: només canvien les unitats.`);
  return withPicture({ steps: [step], ...lastStep(`${a} ${after ? '+' : '−'} 1 = `, ex.answer) }, linePicture(a, [after ? 1 : -1]));
}

/** Comparar: cifra a cifra, de izquierda a derecha. Los dos números ya se ven en la pregunta. */
function compareGuide(ex: Exercise, locale: Locale): UniGuide {
  const bigger = ex.operator === '+';
  const big = bigger ? ex.c : ex.a;
  const small = bigger ? ex.a : ex.c;
  const [bh, bt, bu] = places(big);
  const [sh, st, su] = places(small);
  // «1 centena», «2 centenas»: en singular cuando es una.
  const count = (k: number, es: string, esMany: string, ca: string, caMany: string): string => `${k} ${k === 1 ? t(locale, es, ca) : t(locale, esMany, caMany)}`;
  const describe = (n: number, [h, d, u]: [number, number, number]): string =>
    `${n}: ${count(h, 'centena', 'centenas', 'centena', 'centenes')}, ${count(d, 'decena', 'decenas', 'desena', 'desenes')} ${t(locale, 'y', 'i')} ${count(u, 'unidad', 'unidades', 'unitat', 'unitats')}.`;
  // El orden no dice cuál gana (va por las unidades, no por el tamaño).
  const pair: [number, [number, number, number]][] = bu <= su ? [[big, [bh, bt, bu]], [small, [sh, st, su]]] : [[small, [sh, st, su]], [big, [bh, bt, bu]]];
  const place = bh !== sh ? t(locale, 'las centenas', 'les centenes') : bt !== st ? t(locale, 'las decenas', 'les desenes') : t(locale, 'las unidades', 'les unitats');
  return withPicture(
    {
      steps: [...pair.map(([n, p]) => describe(n, p)), t(locale, `Deciden ${place}.`, `Decideixen ${place}.`)],
      ...lastStep(bigger ? t(locale, 'El mayor es el ', 'El més gran és el ') : t(locale, 'El menor es el ', 'El més petit és el '), ex.answer),
    },
    { kind: 'blocks', numbers: pair.map(([n]) => n) },
  );
}

/** Problemas (y euros): primero qué cuenta es; luego, la cuenta con Uni. */
function storyGuide(ex: Exercise, locale: Locale): UniGuide {
  const { a, b } = ex;
  const sign = operatorSign(ex.operator);
  if (ex.skill === 'money-within-50') {
    const first =
      ex.operator === '+'
        ? t(locale, `Juntamos el dinero: es una suma, ${a} + ${b}.`, `Ajuntem els diners: és una suma, ${a} + ${b}.`)
        : t(locale, `Al pagar, el dinero baja: es una resta, ${a} − ${b}.`, `En pagar, els diners baixen: és una resta, ${a} − ${b}.`);
    return lead(first, addSubGuide(a, b, ex.operator === '+', ex.answer, locale));
  }
  const names = { '+': ['una suma', 'una suma'], '-': ['una resta', 'una resta'], '*': ['una multiplicación', 'una multiplicació'], '/': ['una división', 'una divisió'] } as const;
  const [es, ca] = names[ex.operator];
  const first = t(locale, `Es ${es}: ${a} ${sign} ${b}.`, `És ${ca}: ${a} ${sign} ${b}.`);
  if (ex.operator === '*') return lead(first, multGuide(a, b, ex.answer, locale));
  if (ex.operator === '/') return lead(first, divGuide(a, b, ex.answer, false, locale));
  return lead(first, addSubGuide(a, b, ex.operator === '+', ex.answer, locale));
}
