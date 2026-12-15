import type { Rng } from './rng.js';
import type { DataFigure, DataItem, DataRow, Exercise, Hint, Locale, Localized, Operator } from './types.js';

/**
 * Datos de 3.º a nivel de inicio (Observatorio de las Nubes, debate de cuatro
 * del 15 dic: /mnt/project-files/observatorio-nubes/debate/conclusiones.md).
 *
 * - `data-tally`: leer un recuento con palitos en grupos de cinco (3 a 20).
 * - `data-read`: cuántas de una cosa en una tabla, un pictograma o un gráfico de barras (1 a 10).
 * - `data-compare`: cuántas más tiene una que otra, o cuántas hay entre las dos (hasta 20).
 * - `data-mode`: la moda como valor: qué número sale más veces en un dado, o qué noche se vio más.
 *
 * Reglas del debate: escala de 1 en 1 (la de 2 en 2, para 4.º), sin el número
 * encima de la barra, 3 o 4 cosas como mucho, nunca empates en la moda y la
 * pregunta de la moda pide el valor, no las veces (el error de 3.º).
 *
 * - `data-chance`: el azar con tres palabras (seguro, puede salir, imposible), con
 *   el tarro abierto y entero a la vista. La respuesta es la posición de la
 *   palabra en `CHANCE_WORDS` contando desde 1 (siempre en el mismo orden) y se contesta tocando. La cuenta real
 * va en «a op b = c» con la respuesta en `c`; el enunciado dice los números
 * (papel y pizarra) y en el juego sale el dibujo con su pregunta corta.
 */

const L = (es: string, ca: string): Localized => ({ es, ca });
const t = (locale: Locale, es: string, ca: string): string => (locale === 'es' ? es : ca);

/** Lo que devuelve un generador de datos, antes de ser `Exercise`. */
export interface DataOperation {
  a: number;
  b: number;
  c: number;
  operator: Operator;
  story: Localized;
  ask: Localized;
  figure: DataFigure;
}

/** Las criaturas del cielo de Estela. En castellano, todas femeninas; en catalán, `caMale` dice si va con «quants». */
export const DATA_ITEMS: Readonly<Record<DataItem, { name: Localized; caMale: boolean }>> = {
  cloud: { name: L('nubecillas', 'nuvolets'), caMale: true },
  star: { name: L('estrellitas', 'estrelletes'), caMale: false },
  kite: { name: L('cometas', 'estels'), caMale: true },
  moon: { name: L('lunitas', 'llunetes'), caMale: false },
  'night-1': { name: L('la noche 1', 'la nit 1'), caMale: false },
  'night-2': { name: L('la noche 2', 'la nit 2'), caMale: false },
  'night-3': { name: L('la noche 3', 'la nit 3'), caMale: false },
};

const SKY: readonly DataItem[] = ['cloud', 'star', 'kite', 'moon'];

/** Baraja con semilla (Fisher-Yates). */
function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

const name = (item: DataItem, locale: Locale): string => DATA_ITEMS[item].name[locale];
const howMany = (item: DataItem): Localized => L('¿Cuántas', DATA_ITEMS[item].caMale ? 'Quants' : 'Quantes');

/** «4 nubecillas, 7 estrellitas y 2 cometas». */
function listRows(rows: readonly DataRow[], locale: Locale): string {
  const parts = rows.map((r) => `${r.value} ${name(r.item, locale)}`);
  const last = parts.pop() ?? '';
  return parts.length === 0 ? last : `${parts.join(', ')} ${locale === 'es' ? 'y' : 'i'} ${last}`;
}

/** De 3 a 4 criaturas del cielo con cuántas vio Estela de cada una (1 a 10), en un orden al azar. */
function skyRows(rng: Rng, count: number, max = 10): DataRow[] {
  return shuffle(rng, SKY)
    .slice(0, count)
    .map((item) => ({ item, value: rng.int(1, max) }));
}

// ------------------------------------------------------------------ palitos

/** Un recuento con palitos: «¿Cuántas ovejas ha contado Bernat?». */
export function dataTally(rng: Rng): DataOperation {
  const count = rng.int(3, 20);
  const groups = Math.floor(count / 5);
  const loose = count % 5;
  const said = L(
    groups === 0
      ? `Bernat hace un palito por cada oveja y lleva ${loose} palitos sueltos.`
      : loose === 0
        ? `Bernat hace un palito por cada oveja: lleva ${groups} ${groups === 1 ? 'grupo' : 'grupos'} de cinco.`
        : `Bernat hace un palito por cada oveja: lleva ${groups} ${groups === 1 ? 'grupo' : 'grupos'} de cinco y ${loose} ${loose === 1 ? 'palito suelto' : 'palitos sueltos'}.`,
    groups === 0
      ? `En Bernat fa un bastonet per cada ovella i en porta ${loose} de solts.`
      : loose === 0
        ? `En Bernat fa un bastonet per cada ovella: en porta ${groups} ${groups === 1 ? 'grup' : 'grups'} de cinc.`
        : `En Bernat fa un bastonet per cada ovella: en porta ${groups} ${groups === 1 ? 'grup' : 'grups'} de cinc i ${loose} ${loose === 1 ? 'bastonet solt' : 'bastonets solts'}.`,
  );
  const ask = L('¿Cuántas ovejas ha contado?', 'Quantes ovelles ha comptat?');
  // Grupos y sueltos: 10 + 3; solo grupos: 2 × 5; solo sueltos: 4 × 1 (los operandos nunca son 0).
  const [a, b, operator]: [number, number, Operator] = groups === 0 ? [loose, 1, '*'] : loose === 0 ? [groups, 5, '*'] : [groups * 5, loose, '+'];
  return { a, b, c: count, operator, figure: { kind: 'tally', count }, ask, story: L(`${said.es} ${ask.es}`, `${said.ca} ${ask.ca}`) };
}

// ------------------------------------------------------------------ leer

/** Cuántas de una criatura en una tabla, un pictograma o un gráfico de barras. */
export function dataRead(rng: Rng): DataOperation {
  const rows = skyRows(rng, rng.int(3, 4));
  const asked = rng.pick(rows);
  // El pictograma, solo con pocas por fila (un dibujo vale 1 y tienen que caber).
  const kind = rng.pick(rows.every((r) => r.value <= 8) ? (['table', 'pictogram', 'chart'] as const) : (['table', 'chart'] as const));
  const q = howMany(asked.item);
  const ask = L(`${q.es} ${name(asked.item, 'es')} vio Estela?`, `${q.ca} ${name(asked.item, 'ca')} va veure l’Estela?`);
  return {
    a: asked.value,
    b: 1,
    c: asked.value,
    operator: '*',
    figure: { kind, rows, mark: [asked.item] },
    ask,
    story: L(`Estela apunta lo que ve en el cielo: ${listRows(rows, 'es')}. ${ask.es}`, `L’Estela apunta el que veu al cel: ${listRows(rows, 'ca')}. ${ask.ca}`),
  };
}

// ------------------------------------------------------------------ comparar

/** Cuántas más tiene una que otra (a − b) o cuántas entre las dos (a + b ≤ 20). */
export function dataCompare(rng: Rng): DataOperation {
  for (;;) {
    const rows = skyRows(rng, rng.int(3, 4));
    const [first, second] = shuffle(rng, rows) as [DataRow, DataRow];
    const total = rng.chance(0.35);
    if (!total && first.value === second.value) continue;
    const kind = rng.pick(['table', 'chart'] as const);
    const figure: DataFigure = { kind, rows, mark: [first.item, second.item] };
    const told = L(`Estela apunta: ${listRows(rows, 'es')}.`, `L’Estela apunta: ${listRows(rows, 'ca')}.`);
    if (total) {
      const caMale = DATA_ITEMS[first.item].caMale || DATA_ITEMS[second.item].caMale;
      const ask = L(
        `¿Cuántas ${name(first.item, 'es')} y ${name(second.item, 'es')} hay en total?`,
        `${caMale ? 'Quants' : 'Quantes'} ${name(first.item, 'ca')} i ${name(second.item, 'ca')} hi ha en total?`,
      );
      return { a: first.value, b: second.value, c: first.value + second.value, operator: '+', figure, ask, story: L(`${told.es} ${ask.es}`, `${told.ca} ${ask.ca}`) };
    }
    const [big, small] = first.value > second.value ? [first, second] : [second, first];
    const q = howMany(big.item);
    const ask = L(`${q.es} ${name(big.item, 'es')} más que ${name(small.item, 'es')}?`, `${q.ca} ${name(big.item, 'ca')} més que ${name(small.item, 'ca')}?`);
    return { a: big.value, b: small.value, c: big.value - small.value, operator: '-', figure: { kind, rows, mark: [big.item, small.item] }, ask, story: L(`${told.es} ${ask.es}`, `${told.ca} ${ask.ca}`) };
  }
}

// ------------------------------------------------------------------ la moda

/** Tiradas de un dado con una sola cara que sale más veces que ninguna (de 9 a 14 tiradas). */
function diceRolls(rng: Rng): { rolls: number[]; mode: number; times: number } {
  const mode = rng.int(1, 6);
  const times = rng.int(3, 5);
  const rolls: number[] = Array.from({ length: times }, () => mode);
  for (const face of shuffle(rng, [1, 2, 3, 4, 5, 6].filter((f) => f !== mode))) {
    const n = rng.int(0, times - 1);
    for (let i = 0; i < n && rolls.length < 14; i++) rolls.push(face);
  }
  // Pocas tiradas: se completa con caras que no alcanzan a la moda.
  for (let face = 1; rolls.length < 9; face = (face % 6) + 1) {
    if (face !== mode && rolls.filter((r) => r === face).length < times - 1) rolls.push(face);
  }
  return { rolls: shuffle(rng, rolls), mode, times };
}

/** La moda como valor: «¿Qué número ha salido más veces?» o «¿Qué noche vio más?». */
export function dataMode(rng: Rng): DataOperation {
  if (rng.chance(0.55)) {
    const { rolls, mode } = diceRolls(rng);
    const ask = L('¿Qué número ha salido más veces?', 'Quin número ha sortit més vegades?');
    return {
      a: mode,
      b: 1,
      c: mode,
      operator: '*',
      figure: { kind: 'dice', rolls },
      ask,
      story: L(`Moda tira un dado ${rolls.length} veces y sale: ${rolls.join(', ')}. ${ask.es}`, `La Moda tira un dau ${rolls.length} vegades i surt: ${rolls.join(', ')}. ${ask.ca}`),
    };
  }
  // Las tres noches de Estela, con una que gana claramente.
  const best = rng.int(1, 3);
  const top = rng.int(5, 10);
  const nights: DataItem[] = ['night-1', 'night-2', 'night-3'];
  const rows: DataRow[] = nights.map((item, i) => ({ item, value: i + 1 === best ? top : rng.int(1, top - 1) }));
  const ask = L('¿Qué noche vio más criaturas?', 'Quina nit va veure més criatures?');
  const told = rows.map((r, i) => L(`${r.value} la noche ${i + 1}`, `${r.value} la nit ${i + 1}`));
  return {
    a: best,
    b: 1,
    c: best,
    operator: '*',
    figure: { kind: 'chart', rows },
    ask,
    story: L(`Estela cuenta criaturas del cielo: ${told.map((x) => x.es).join(', ')}. ${ask.es}`, `L’Estela compta criatures del cel: ${told.map((x) => x.ca).join(', ')}. ${ask.ca}`),
  };
}

// ------------------------------------------------------------------ azar

/**
 * Las tres palabras del azar, siempre en este orden (debate del 15 dic): la
 * respuesta de `data-chance` es su posición, contando desde 1. En papel: «Rodea: seguro · puede salir · imposible».
 */
export const CHANCE_WORDS: readonly Localized[] = [L('seguro', 'segur'), L('puede salir', 'pot sortir'), L('imposible', 'impossible')];

/** Una de cada criatura del cielo, para la pregunta («que sea una estrellita»). */
const ONE: Readonly<Record<DataItem, Localized>> = {
  cloud: L('una nubecilla', 'un nuvolet'),
  star: L('una estrellita', 'una estrelleta'),
  kite: L('una cometa', 'un estel'),
  moon: L('una lunita', 'una lluneta'),
  'night-1': L('la noche 1', 'la nit 1'),
  'night-2': L('la noche 2', 'la nit 2'),
  'night-3': L('la noche 3', 'la nit 3'),
};

/** ¿Se contesta con las tres palabras del azar (y no con el teclado)? */
export function isChanceExercise(ex: Pick<Exercise, 'skill'>): boolean {
  return ex.skill === 'data-chance';
}

/** La respuesta tal como se enseña: la palabra en el azar y el número en todo lo demás. */
export function answerText(ex: Pick<Exercise, 'skill' | 'answer'>, locale: Locale): string {
  return isChanceExercise(ex) ? (CHANCE_WORDS[ex.answer - 1]?.[locale] ?? String(ex.answer)) : String(ex.answer);
}

/**
 * El azar: un tarro abierto con criaturas del cielo y la pregunta de si, sin
 * mirar, saldrá una de ellas. Solo casos claros: todas (seguro), algunas
 * (puede salir) o ninguna (imposible). Nunca se saca nada después de responder
 * y la pregunta nunca lleva negación. Las tres respuestas salen igual de a menudo.
 */
export function dataChance(rng: Rng): DataOperation {
  const kinds = shuffle(rng, SKY);
  const asked = kinds[0] as DataItem;
  const others = kinds.slice(1);
  // 1 seguro, 2 puede salir, 3 imposible (la posición de la palabra en `CHANCE_WORDS`, desde 1).
  const answer = rng.int(1, 3);
  const jar: DataRow[] =
    answer === 1
      ? [{ item: asked, value: rng.int(3, 6) }]
      : answer === 2
        ? shuffle(rng, [{ item: asked, value: rng.int(2, 4) }, { item: others[0] as DataItem, value: rng.int(2, 4) }])
        : [{ item: others[0] as DataItem, value: rng.int(2, 4) }, { item: others[1] as DataItem, value: rng.int(2, 4) }];
  const ask = L(`Sin mirar, sacas una del tarro. Que sea ${ONE[asked].es} es…`, `Sense mirar, en treus una del pot. Que sigui ${ONE[asked].ca} és…`);
  const inside = (locale: Locale): string => listRows(jar, locale);
  return {
    a: answer,
    b: 1,
    c: answer,
    operator: '*',
    figure: { kind: 'jar', jar, ask: asked },
    ask,
    story: L(
      `En el tarro de Estela hay ${inside('es')}. Sin mirar, sacas una. Que sea ${ONE[asked].es}, ¿es seguro, puede salir o imposible?`,
      `Al pot de l’Estela hi ha ${inside('ca')}. Sense mirar, en treus una. Que sigui ${ONE[asked].ca}, és segur, pot sortir o impossible?`,
    ),
  };
}

// ------------------------------------------------------------------ pistas

/**
 * Pistas en 3 niveles, según el error típico del debate: el quinto palito
 * como sexto, leer la barra desde el 1 o contando rayas, sumar cuando se
 * pregunta «cuántas más» y dar las veces en vez del valor en la moda. Nunca
 * dicen la respuesta.
 */
export function dataHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const figure = ex.figure as DataFigure | undefined;
  if (ex.skill === 'data-tally') {
    if (level === 1) return t(locale, 'Cada grupo tiene cuatro palitos de pie y uno que los cruza: son cinco.', 'Cada grup té quatre bastonets drets i un que els travessa: són cinc.');
    if (level === 2) return t(locale, 'Cuenta de cinco en cinco por los grupos y luego sigue de uno en uno con los sueltos.', 'Compta de cinc en cinc pels grups i després continua d’un en un amb els solts.');
    if (ex.operator === '+') return t(locale, `Los grupos hacen ${ex.a}. Súmale los sueltos.`, `Els grups fan ${ex.a}. Suma-hi els solts.`);
    if (ex.b === 5) return t(locale, `Son ${ex.a} grupos de cinco: cuenta 5, 10, 15…`, `Són ${ex.a} grups de cinc: compta 5, 10, 15…`);
    return t(locale, 'No hay grupos completos: cuenta los palitos uno a uno.', 'No hi ha grups sencers: compta els bastonets un a un.');
  }
  if (ex.skill === 'data-read') {
    if (figure?.kind === 'chart') {
      if (level === 1) return t(locale, 'Pon el dedo arriba de la barra y ve recto hasta los números.', 'Posa el dit a dalt de la barra i ves recte fins als números.');
      if (level === 2) return t(locale, 'La barra empieza en el 0. Lee el número de la raya donde acaba.', 'La barra comença al 0. Llegeix el número de la ratlla on s’acaba.');
    } else if (figure?.kind === 'pictogram') {
      if (level === 1) return t(locale, 'Busca su fila: cada dibujo vale 1.', 'Busca la seva filera: cada dibuix val 1.');
      if (level === 2) return t(locale, 'Cuenta los dibujos de esa fila uno a uno, con el dedo.', 'Compta els dibuixos d’aquella filera un a un, amb el dit.');
    } else {
      if (level === 1) return t(locale, 'Busca su fila en la tabla.', 'Busca la seva filera a la taula.');
      if (level === 2) return t(locale, 'En la misma fila, al lado del nombre, está cuántas vio.', 'A la mateixa filera, al costat del nom, hi ha quantes en va veure.');
    }
    return t(locale, 'Solo hay que leer: no hace falta sumar nada.', 'Només cal llegir: no cal sumar res.');
  }
  if (ex.skill === 'data-compare') {
    if (level === 1) return t(locale, 'Busca las dos que se preguntan y mira cuántas tiene cada una.', 'Busca les dues que es pregunten i mira quantes en té cadascuna.');
    if (ex.operator === '+') {
      if (level === 2) return t(locale, 'En total: junta las dos.', 'En total: ajunta-les totes dues.');
      return t(locale, `Una tiene ${ex.a} y la otra ${ex.b}.`, `Una en té ${ex.a} i l’altra ${ex.b}.`);
    }
    if (level === 2) return t(locale, '«Cuántas más» es lo que le sobra a la grande: no las sumes.', '«Quantes més» és el que li sobra a la gran: no les sumis.');
    return t(locale, `La grande tiene ${ex.a} y la pequeña ${ex.b}. ¿Cuánto le falta a la pequeña para llegar?`, `La gran en té ${ex.a} i la petita ${ex.b}. Quant li falta a la petita per arribar-hi?`);
  }
  if (ex.skill === 'data-chance' && figure?.kind === 'jar') {
    const one = ONE[figure.ask][locale];
    if (level === 1) return t(locale, `Mira dentro del tarro: ¿hay alguna? Busca ${one}.`, `Mira dins del pot: n’hi ha cap? Busca ${one}.`);
    if (level === 2) return t(locale, 'Si todas son de esas, es seguro. Si hay algunas, puede salir. Si no hay ninguna, es imposible.', 'Si totes són d’aquestes, és segur. Si n’hi ha algunes, pot sortir. Si no n’hi ha cap, és impossible.');
    const have = figure.jar.find((r) => r.item === figure.ask)?.value ?? 0;
    const total = figure.jar.reduce((n, r) => n + r.value, 0);
    return t(locale, `De ${total} que hay en el tarro, ${have} son de esas.`, `De ${total} que n’hi ha al pot, ${have} són d’aquestes.`);
  }
  // data-mode
  if (level === 1) return t(locale, 'La moda es lo que más se repite. Se contesta qué es, no cuántas veces sale.', 'La moda és el que més es repeteix. Es contesta què és, no quantes vegades surt.');
  if (figure?.kind === 'dice') {
    if (level === 2) return t(locale, 'Haz un palito por cada vez que sale cada número.', 'Fes un bastonet per cada vegada que surt cada número.');
    return t(locale, 'Mira qué número tiene más palitos: ese número es la respuesta.', 'Mira quin número té més bastonets: aquell número és la resposta.');
  }
  if (level === 2) return t(locale, 'Busca la barra más alta.', 'Busca la barra més alta.');
  return t(locale, 'Contesta el número de la noche de esa barra, no lo alta que es.', 'Contesta el número de la nit d’aquella barra, no com n’és d’alta.');
}

/** «Uni la hace contigo»: los pasos sin la respuesta. */
export function dataSteps(ex: Exercise, locale: Locale): { steps: string[]; head: string } {
  const head = t(locale, 'Lo hacemos juntos:', 'Ho fem junts:');
  return { head, steps: [dataHint(ex, 1, locale), dataHint(ex, 2, locale)] };
}
