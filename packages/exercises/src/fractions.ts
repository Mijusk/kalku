import type { Rng } from './rng.js';
import type { Exercise, FractionFigure, Hint, Locale, Localized } from './types.js';

/**
 * Fracciones de 3.º a nivel de inicio (Molino de los Trozos, debate del 15 dic:
 * /mnt/project-files/molino-trozos/debate/conclusiones.md).
 *
 * El motor es numérico: cada ejercicio se guarda como «a ÷ b = c» con la
 * respuesta en `c`, aunque el niño nunca ve esa división. Lo que ve es el
 * enunciado (`story`, que se entiende sin dibujo: papel y pizarra) o, en el
 * juego, el dibujo (`figure`) con una pregunta corta (`ask`).
 *
 * - `frac-read`: una barra de trozos iguales con algunos pintados: ¿cuántos
 *   cuartos están pintados?, o ¿en cuántos trozos iguales está partida?
 * - `frac-of`: parte de una colección (la mitad de 12, un tercio de 15, dos
 *   cuartos de 8) y, al revés, «la mitad de un número es 8».
 * - `frac-compare`: qué trozo es más grande (repartir entre 3 o entre 4),
 *   cuántos trozos pequeños caben en uno grande y cuántos hacen un entero.
 *
 * Denominadores 2, 3, 4, 5, 6, 8 y 10: el 7 y el 9 no se dibujan limpios en
 * una barra de 120 px y no aportan en 3.º.
 */
export const FRACTION_PARTS = [2, 3, 4, 5, 6, 8, 10] as const;

interface FractionName {
  one: Localized;
  many: Localized;
  /** «la mitad» es femenino; el resto, masculino. */
  feminine: boolean;
}

/** Un solo nombre por idioma, siempre el mismo (Lucía y Carme: no cambiarlo nunca). */
const NAMES: Readonly<Record<number, FractionName>> = {
  2: { one: { es: 'mitad', ca: 'meitat' }, many: { es: 'mitades', ca: 'meitats' }, feminine: true },
  3: { one: { es: 'tercio', ca: 'terç' }, many: { es: 'tercios', ca: 'terços' }, feminine: false },
  4: { one: { es: 'cuarto', ca: 'quart' }, many: { es: 'cuartos', ca: 'quarts' }, feminine: false },
  5: { one: { es: 'quinto', ca: 'cinquè' }, many: { es: 'quintos', ca: 'cinquens' }, feminine: false },
  6: { one: { es: 'sexto', ca: 'sisè' }, many: { es: 'sextos', ca: 'sisens' }, feminine: false },
  8: { one: { es: 'octavo', ca: 'vuitè' }, many: { es: 'octavos', ca: 'vuitens' }, feminine: false },
  10: { one: { es: 'décimo', ca: 'desè' }, many: { es: 'décimos', ca: 'desens' }, feminine: false },
};

function nameOf(parts: number): FractionName {
  const name = NAMES[parts];
  if (!name) throw new RangeError(`Fracción sin nombre: ${parts}`);
  return name;
}

const SMALL: Readonly<Record<Locale, readonly string[]>> = {
  es: ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'],
  ca: ['', 'un', 'dos', 'tres', 'quatre', 'cinc', 'sis', 'set', 'vuit', 'nou'],
};

/**
 * Cómo se dice una fracción: «un tercio», «tres cuartos», «una mitad»,
 * «dues meitats». Nunca «3 entre 4» (Carme).
 */
export function fractionWords(top: number, parts: number, locale: Locale): string {
  const name = nameOf(parts);
  const word = top === 1 ? name.one[locale] : name.many[locale];
  let count = SMALL[locale][top] ?? String(top);
  if (top === 1 && name.feminine) count = locale === 'es' ? 'una' : 'una';
  if (top === 2 && name.feminine && locale === 'ca') count = 'dues';
  return `${count} ${word}`;
}

/** «la mitad», «un tercio»: con artículo para «la mitad de 12». */
function unitWithArticle(parts: number, locale: Locale): string {
  if (parts === 2) return locale === 'es' ? 'la mitad' : 'la meitat';
  return fractionWords(1, parts, locale);
}

const L = (es: string, ca: string): Localized => ({ es, ca });
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Lo que devuelve un generador de fracciones, antes de ser `Exercise`. */
export interface FractionOperation {
  a: number;
  b: number;
  c: number;
  story: Localized;
  ask?: Localized;
  figure?: FractionFigure;
}

/** Qué trozos se pintan: casi siempre seguidos desde la izquierda, a veces salteados. */
function shadedParts(rng: Rng, parts: number, k: number): number[] {
  if (rng.chance(0.65)) return Array.from({ length: k }, (_, i) => i);
  const all = Array.from({ length: parts }, (_, i) => i);
  for (let i = all.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [all[i], all[j]] = [all[j] as number, all[i] as number];
  }
  return all.slice(0, k).sort((x, y) => x - y);
}

/** ¿Qué parte está pintada? Al principio se pregunta más el número de abajo, que es el que más se falla. */
export function fractionRead(rng: Rng): FractionOperation {
  const parts = rng.pick(FRACTION_PARTS);
  const k = rng.int(1, parts - 1);
  const figure: FractionFigure = { kind: 'bar', parts, shaded: shadedParts(rng, parts, k) };
  const name = nameOf(parts);
  const painted = (locale: Locale) => (k === 1 ? (locale === 'es' ? '1 está pintado' : "1 n'està pintat") : locale === 'es' ? `${k} están pintados` : `${k} estan pintats`);
  if (rng.chance(0.5)) {
    // El número de abajo: todos los trozos, pintados o no.
    return {
      a: parts * k,
      b: k,
      c: parts,
      figure,
      ask: L('¿En cuántos trozos iguales está partida la barra?', 'En quants trossos iguals està partida la barra?'),
      story: L(
        `Una barra tiene ${k === 1 ? '1 trozo pintado' : `${k} trozos pintados`} y ${parts - k} sin pintar, todos iguales. ¿En cuántos trozos iguales está partida?`,
        `Una barra té ${k === 1 ? '1 tros pintat' : `${k} trossos pintats`} i ${parts - k} sense pintar, tots iguals. En quants trossos iguals està partida?`,
      ),
    };
  }
  const askEs = name.feminine ? `¿Cuántas ${name.many.es} están pintadas?` : `¿Cuántos ${name.many.es} están pintados?`;
  const askCa = name.feminine ? `Quantes ${name.many.ca} estan pintades?` : `Quants ${name.many.ca} estan pintats?`;
  return {
    a: parts * k,
    b: parts,
    c: k,
    figure,
    ask: L(askEs, askCa),
    story: L(
      `Una barra está partida en ${parts} trozos iguales y ${painted('es')}. ${askEs}`,
      `Una barra està partida en ${parts} trossos iguals i ${painted('ca')}. ${askCa}`,
    ),
  };
}

/** Parte de una colección: la mitad de 12, un tercio de 15, dos cuartos de 8; y al revés, «la mitad es 8». */
export function fractionOf(rng: Rng): FractionOperation {
  const roll = rng.next();
  if (roll < 0.15) {
    // Al revés (la Sala de la Balanza): solo con la mitad y el cuarto, a nivel de inicio (Carme).
    const parts = rng.pick([2, 2, 4] as const);
    const part = rng.int(2, parts === 2 ? 10 : 5);
    const whole = part * parts;
    const es = `${capital(unitWithArticle(parts, 'es'))} de un número es ${part}. ¿Qué número es?`;
    const ca = `${capital(unitWithArticle(parts, 'ca'))} d’un nombre és ${part}. Quin nombre és?`;
    return { a: whole * parts, b: parts, c: whole, story: L(es, ca) };
  }
  if (roll < 0.35) {
    // Más de un trozo: solo tercios y cuartos («dos tercios», «tres cuartos»).
    const parts = rng.pick([3, 4] as const);
    const top = rng.int(2, parts - 1);
    const each = rng.int(2, 6);
    const whole = each * parts;
    const story = L(`¿Cuánto son ${fractionWords(top, parts, 'es')} de ${whole}?`, `Quant són ${fractionWords(top, parts, 'ca')} de ${whole}?`);
    return { a: whole * top, b: parts, c: each * top, story, figure: { kind: 'groups', groups: parts, each, taken: top } };
  }
  const parts = rng.pick([2, 2, 3, 4, 5, 10] as const);
  let each = rng.int(2, parts === 10 ? 5 : parts === 2 ? 10 : 8);
  // Que lo que se pregunta no coincida con un número de la pista («4 ÷ 2»: el 2 sería la respuesta).
  while (each === parts) each = rng.int(2, parts === 10 ? 5 : parts === 2 ? 10 : 8);
  const whole = each * parts;
  const story = L(`¿Cuánto es ${unitWithArticle(parts, 'es')} de ${whole}?`, `Quant és ${unitWithArticle(parts, 'ca')} de ${whole}?`);
  return { a: whole, b: parts, c: each, story, figure: { kind: 'groups', groups: parts, each, taken: 1 } };
}

/** Las familias que encajan a la vista (Lucía): medios y cuartos, cuartos y octavos, tercios y sextos, quintos y décimos. */
const FITS: readonly (readonly [number, number])[] = [
  [2, 4],
  [4, 8],
  [3, 6],
  [5, 10],
  [2, 8],
];

/** ¿Qué trozo es más grande?, ¿cuántos pequeños caben en uno grande? y ¿cuántos hacen un entero? */
export function fractionCompare(rng: Rng): FractionOperation {
  const roll = rng.next();
  if (roll < 0.5) {
    // El error de siempre: «un octavo es más porque 8 es más que 4». Se pregunta con un reparto (Carme).
    const x = rng.pick(FRACTION_PARTS);
    let y = rng.pick(FRACTION_PARTS);
    while (y === x) y = rng.pick(FRACTION_PARTS);
    const bigger = Math.min(x, y);
    return {
      a: bigger,
      b: 1,
      c: bigger,
      figure: { kind: 'bars', parts: [x, y] },
      story: L(
        `Una tarta se reparte a partes iguales entre ${x} amigos y otra igual, entre ${y}. ¿Entre cuántos amigos toca el trozo más grande?`,
        `Un pastís es reparteix a parts iguals entre ${x} amics i un altre d’igual, entre ${y}. Entre quants amics toca el tros més gran?`,
      ),
    };
  }
  if (roll < 0.85) {
    const [small, big] = rng.pick(FITS);
    const fit = big / small;
    const smallName = nameOf(small);
    const bigName = nameOf(big);
    const es = `¿Cuántos ${bigName.many.es} hacen ${smallName.feminine ? 'una' : 'un'} ${smallName.one.es}?`;
    const ca = `Quants ${bigName.many.ca} fan ${smallName.feminine ? 'una' : 'un'} ${smallName.one.ca}?`;
    return { a: big, b: small, c: fit, figure: { kind: 'bars', parts: [small, big] }, story: L(es, ca) };
  }
  const parts = rng.pick([2, 3, 4, 5, 6] as const);
  const name = nameOf(parts);
  const es = `¿${name.feminine ? 'Cuántas' : 'Cuántos'} ${name.many.es} hacen la barra entera?`;
  const ca = `Quant${name.feminine ? 'es' : 's'} ${name.many.ca} fan la barra sencera?`;
  return { a: parts, b: 1, c: parts, figure: { kind: 'bar', parts, shaded: [] }, story: L(es, ca) };
}

const t = (locale: Locale, es: string, ca: string): string => (locale === 'es' ? es : ca);

/** Pistas de las fracciones: atacan los errores típicos (3/1 en vez de 3/4, «8 es más que 4», «un tercio de 15 es 3»). */
export function fractionHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const { a, b, c } = ex;
  if (ex.skill === 'frac-read') {
    const askedParts = ex.figure?.kind === 'bar' && ex.figure.parts === c;
    if (level === 1) return t(locale, 'Cuenta TODOS los trozos: es el número de abajo. Los pintados son el de arriba.', 'Compta TOTS els trossos: és el nombre de baix. Els pintats són el de dalt.');
    if (askedParts) {
      if (level === 2) return t(locale, 'Cuenta los trozos pintados y los blancos, todos juntos.', 'Compta els trossos pintats i els blancs, tots junts.');
      return t(locale, `Pintados hay ${b}. Súmale los blancos.`, `Pintats n’hi ha ${b}. Suma-hi els blancs.`);
    }
    if (level === 2) return t(locale, 'Cuenta solo los trozos pintados, de uno en uno.', 'Compta només els trossos pintats, d’un en un.');
    return t(locale, `La barra tiene ${b} trozos. Quita los blancos.`, `La barra té ${b} trossos. Treu-ne els blancs.`);
  }
  if (ex.skill === 'frac-of') {
    const parts = b;
    if (ex.figure === undefined) {
      // Al revés: «la mitad de un número es 8».
      if (level === 1) return t(locale, `Si es ${unitWithArticle(parts, 'es')}, el número entero tiene ${parts} trozos iguales.`, `Si és ${unitWithArticle(parts, 'ca')}, el nombre sencer té ${parts} trossos iguals.`);
      if (level === 2) return t(locale, `Junta ${parts} veces ese trozo.`, `Ajunta ${parts} vegades aquest tros.`);
      return t(locale, `Es una multiplicación: ${c / parts} × ${parts}.`, `És una multiplicació: ${c / parts} × ${parts}.`);
    }
    const whole = ex.figure.kind === 'groups' ? ex.figure.groups * ex.figure.each : a;
    const unit = capital(unitWithArticle(parts, locale));
    if (level === 1) return t(locale, `${unit} es partir en ${parts} grupos iguales, no quitar ${parts}.`, `${unit} és partir en ${parts} grups iguals, no treure’n ${parts}.`);
    if (level === 2) return t(locale, `Reparte ${whole} en ${parts} grupos iguales.`, `Reparteix ${whole} en ${parts} grups iguals.`);
    const taken = ex.figure.kind === 'groups' ? ex.figure.taken : 1;
    if (taken > 1) return t(locale, `En cada grupo hay ${whole} ÷ ${parts}. Coge ${taken} grupos.`, `A cada grup n’hi ha ${whole} ÷ ${parts}. Agafa’n ${taken} grups.`);
    return t(locale, `Es ${whole} ÷ ${parts}.`, `És ${whole} ÷ ${parts}.`);
  }
  // frac-compare
  if (ex.figure?.kind === 'bars' && b === 1) {
    if (level === 1) return t(locale, 'Cuanta más gente se reparte la tarta, más pequeño es cada trozo.', 'Com més gent es reparteix el pastís, més petit és cada tros.');
    if (level === 2) return t(locale, 'Mira las dos barras: ¿cuál tiene los trozos más anchos?', 'Mira les dues barres: quina té els trossos més amples?');
    return t(locale, 'Los trozos más anchos son los de la barra con menos trozos.', 'Els trossos més amples són els de la barra amb menys trossos.');
  }
  if (b > 1) {
    if (level === 1) return t(locale, 'Las dos barras son iguales: mira cuántos trozos pequeños caben en uno grande.', 'Les dues barres són iguals: mira quants trossos petits caben en un de gran.');
    if (level === 2) return t(locale, `Una barra tiene ${b} trozos y la otra ${a}.`, `Una barra té ${b} trossos i l’altra ${a}.`);
    return t(locale, `Es ${a} ÷ ${b}.`, `És ${a} ÷ ${b}.`);
  }
  if (level === 1) return t(locale, 'Un entero es la barra entera, con todos sus trozos.', 'Un sencer és la barra sencera, amb tots els trossos.');
  if (level === 2) return t(locale, 'Cuenta los trozos de la barra.', 'Compta els trossos de la barra.');
  return t(locale, 'Cuenta los trozos de uno en uno, de izquierda a derecha.', 'Compta els trossos d’un en un, d’esquerra a dreta.');
}

/** Los pasos de Uni: cortos, y el último deja el número para el niño. */
export function fractionSteps(ex: Exercise, locale: Locale): { steps: string[]; head: string } {
  const { a, b, c } = ex;
  if (ex.skill === 'frac-read') {
    const askedParts = ex.figure?.kind === 'bar' && ex.figure.parts === c;
    if (askedParts) return { steps: [t(locale, 'El número de abajo cuenta TODOS los trozos, también los blancos.', 'El nombre de baix compta TOTS els trossos, també els blancs.')], head: t(locale, 'Trozos en total: ', 'Trossos en total: ') };
    return { steps: [t(locale, 'El número de arriba cuenta los trozos pintados.', 'El nombre de dalt compta els trossos pintats.')], head: t(locale, 'Trozos pintados: ', 'Trossos pintats: ') };
  }
  if (ex.skill === 'frac-of') {
    if (ex.figure === undefined) {
      const part = c / b;
      return { steps: [t(locale, `El número entero tiene ${b} trozos iguales de ${part}.`, `El nombre sencer té ${b} trossos iguals de ${part}.`)], head: `${part} × ${b} = ` };
    }
    const groups = ex.figure.kind === 'groups' ? ex.figure : undefined;
    const whole = groups ? groups.groups * groups.each : a;
    const taken = groups?.taken ?? 1;
    if (taken > 1) return { steps: [t(locale, `En cada grupo: ${whole} ÷ ${b} = ${whole / b}.`, `A cada grup: ${whole} ÷ ${b} = ${whole / b}.`), t(locale, `Cogemos ${taken} grupos.`, `N’agafem ${taken} grups.`)], head: `${taken} × ${whole / b} = ` };
    return { steps: [t(locale, `Hacemos ${b} grupos iguales con ${whole}.`, `Fem ${b} grups iguals amb ${whole}.`)], head: `${whole} ÷ ${b} = ` };
  }
  if (ex.figure?.kind === 'bars' && b === 1) {
    const [x, y] = ex.figure.parts;
    return { steps: [t(locale, `Entre ${x} o entre ${y}: más gente, trozo más pequeño.`, `Entre ${x} o entre ${y}: més gent, tros més petit.`)], head: t(locale, 'El trozo grande toca entre ', 'El tros gran toca entre ') };
  }
  if (b > 1) return { steps: [t(locale, `Una barra tiene ${b} trozos y la otra, ${a}.`, `Una barra té ${b} trossos i l’altra, ${a}.`)], head: t(locale, 'Trozos pequeños en uno grande: ', 'Trossos petits en un de gran: ') };
  return { steps: [t(locale, 'Contamos los trozos de la barra entera.', 'Comptem els trossos de la barra sencera.')], head: t(locale, 'Trozos: ', 'Trossos: ') };
}
