import { clockPhrase } from './clock.js';
import type { Rng } from './rng.js';
import type { Exercise, Hint, Locale, Localized, Operator, TimeFigure } from './types.js';

/**
 * La hora y el calendario (Torre del Reloj, el final de 3.º; debate de cuatro
 * del 15 dic en /mnt/project-files/torre-reloj/debate/). Reloj de 12 horas, sin
 * mover las agujas: se lee y se teclea o se toca.
 * - `time-hour`: en punto y y media; se teclea la hora («▢:30»).
 * - `time-quarter`: y cuarto, y media, menos cuarto; se toca una de tres frases hechas con
 *   `clockPhrase` (en catalán, con *quarts*). Los distractores salen del error típico: la hora
 *   de al lado. A veces el reloj es digital («8:45») y se toca cómo se dice.
 * - `time-minutes`: de 5 en 5; se teclean los minutos («8:▢»).
 * - `time-duration`: cuánto falta o cuánto dura, en minutos, 60 como mucho; cruza como mucho
 *   una hora en punto.
 * - `time-calendar`: días que faltan dentro de la misma semana, meses que faltan dentro del mismo
 *   año y días de 1, 2 o 3 semanas.
 *
 * Como en los datos, la cuenta real va en «a op b = c» con la respuesta en `c`; el enunciado se
 * entiende sin dibujo (papel y pizarra) y en el juego sale el dibujo con su pregunta corta.
 */

const L = (es: string, ca: string): Localized => ({ es, ca });
const t = (locale: Locale, es: string, ca: string): string => (locale === 'es' ? es : ca);

/** Lo que devuelve un generador de la hora, antes de ser `Exercise`. */
export interface TimeOperation {
  a: number;
  b: number;
  c: number;
  operator: Operator;
  story: Localized;
  ask: Localized;
  figure: TimeFigure;
  unit?: string;
  lead?: string;
}

export const WEEKDAYS: readonly Localized[] = [
  L('lunes', 'dilluns'),
  L('martes', 'dimarts'),
  L('miércoles', 'dimecres'),
  L('jueves', 'dijous'),
  L('viernes', 'divendres'),
  L('sábado', 'dissabte'),
  L('domingo', 'diumenge'),
];

export const MONTHS: readonly Localized[] = [
  L('enero', 'gener'),
  L('febrero', 'febrer'),
  L('marzo', 'març'),
  L('abril', 'abril'),
  L('mayo', 'maig'),
  L('junio', 'juny'),
  L('julio', 'juliol'),
  L('agosto', 'agost'),
  L('septiembre', 'setembre'),
  L('octubre', 'octubre'),
  L('noviembre', 'novembre'),
  L('diciembre', 'desembre'),
];

/** Hora del reloj de agujas (1–12) a partir de cualquier hora. */
function dial(hour: number): number {
  const h = ((hour % 12) + 12) % 12;
  return h === 0 ? 12 : h;
}

/** «8:05», «12:30»: como lo escribe un reloj digital de 12 horas. */
export function digitalTime(hour: number, minute: number): string {
  return `${dial(hour)}:${String(minute).padStart(2, '0')}`;
}

/** La frase de la hora con mayúscula: «Las nueve menos cuarto», «Tres quarts de deu». */
export function timeSentence(hour: number, minute: number, locale: Locale): string {
  const said = clockPhrase(dial(hour), minute, locale);
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/** «a las 5:30» / «a les 5:30» (con la una, «a la 1:30»). */
function atTime(hour: number, minute: number, locale: Locale): string {
  const h = dial(hour);
  return `${h === 1 ? 'a la' : locale === 'es' ? 'a las' : 'a les'} ${digitalTime(h, minute)}`;
}

/** «son las 5:00» / «és la 1:00». */
function itIs(hour: number, minute: number, locale: Locale): string {
  const h = dial(hour);
  if (locale === 'es') return `${h === 1 ? 'es la' : 'son las'} ${digitalTime(h, minute)}`;
  return `${h === 1 ? 'és la' : 'són les'} ${digitalTime(h, minute)}`;
}

/** Dónde está la aguja corta, dicho con palabras (para el papel, que no lleva dibujo). */
function shortHand(hour: number, minute: number, locale: Locale): string {
  const h = dial(hour);
  const next = dial(hour + 1);
  if (minute === 0) return t(locale, `en el ${h}`, `al ${h}`);
  if (minute <= 20) return t(locale, `un poco pasado el ${h}`, `una mica passat del ${h}`);
  if (minute <= 40) return t(locale, `entre el ${h} y el ${next}`, `entre el ${h} i el ${next}`);
  return t(locale, `casi en el ${next}`, `gairebé al ${next}`);
}

/** «la aguja larga está en el 6»: el número del reloj al que apunta la aguja larga. */
function longHandAt(minute: number): number {
  return minute === 0 ? 12 : minute / 5;
}

function handsStory(hour: number, minute: number, question: Localized): Localized {
  const at = longHandAt(minute);
  return L(
    `La aguja corta del reloj está ${shortHand(hour, minute, 'es')} y la larga, en el ${at}. ${question.es}`,
    `L’agulla curta del rellotge és ${shortHand(hour, minute, 'ca')} i la llarga, al ${at}. ${question.ca}`,
  );
}

/** En punto o y media: se teclea la hora. */
export function timeHour(rng: Rng): TimeOperation {
  const hour = rng.int(1, 12);
  const minute = rng.chance(0.5) ? 0 : 30;
  const question = L('¿Qué hora es?', 'Quina hora és?');
  return {
    a: hour,
    b: 1,
    c: hour,
    operator: '*',
    figure: { kind: 'clock', hour, minute },
    ask: L('¿Qué hora marca el reloj?', 'Quina hora marca el rellotge?'),
    story: handsStory(hour, minute, question),
    unit: minute === 0 ? ':00' : ':30',
  };
}

/**
 * Las tres horas que se ofrecen al leer un cuarto: la buena y dos del error típico
 * (la hora de al lado y el cuarto del otro lado). Siempre tres frases distintas.
 */
function quarterOptions(hour: number, minute: number): [number, number][] {
  if (minute === 15) return [[hour, 15], [hour, 45], [hour - 1, 15]];
  if (minute === 30) return [[hour, 30], [hour - 1, 30], [hour, 0]];
  return [[hour, 45], [hour - 1, 45], [hour, 15]];
}

/** Baraja con semilla (Fisher-Yates). */
function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** Cuartos: se toca la frase buena entre tres. La respuesta es su posición, desde 1. */
export function timeQuarter(rng: Rng): TimeOperation {
  const hour = rng.int(1, 12);
  const minute = rng.pick([15, 30, 45] as const);
  const digital = rng.chance(0.3);
  const options = shuffle(rng, quarterOptions(hour, minute)).map(([h, m]) => [dial(h), m] as const);
  const answer = options.findIndex(([h, m]) => h === hour && m === minute) + 1;
  const list = (locale: Locale): string => {
    const said = options.map(([h, m]) => clockPhrase(h, m, locale));
    return `${said.slice(0, -1).join(', ')} ${t(locale, 'o', 'o')} ${said.at(-1) ?? ''}`;
  };
  const story = digital
    ? L(
        `Un reloj digital marca ${digitalTime(hour, minute)}. ¿Cómo se dice: ${list('es')}?`,
        `Un rellotge digital marca ${digitalTime(hour, minute)}. Com es diu: ${list('ca')}?`,
      )
    : handsStory(hour, minute, L(`¿Qué hora es: ${list('es')}?`, `Quina hora és: ${list('ca')}?`));
  return {
    a: answer,
    b: 1,
    c: answer,
    operator: '*',
    figure: { kind: 'clock', hour, minute, ...(digital ? { digital: true } : {}), choices: options },
    ask: digital ? L('¿Cómo se dice esta hora?', 'Com es diu aquesta hora?') : L('¿Qué hora es?', 'Quina hora és?'),
    story,
  };
}

/** De 5 en 5: se teclean los minutos («8:▢»). */
export function timeMinutes(rng: Rng): TimeOperation {
  const hour = rng.int(1, 12);
  const minute = 5 * rng.int(1, 11);
  return {
    a: minute / 5,
    b: 5,
    c: minute,
    operator: '*',
    figure: { kind: 'clock', hour, minute },
    ask: L('¿Qué hora es? Escribe los minutos.', 'Quina hora és? Escriu els minuts.'),
    story: handsStory(hour, minute, L(`¿Cuántos minutos han pasado de las ${hour}?`, `Quants minuts han passat de les ${hour}?`)),
    lead: `${hour}:`,
  };
}

/** Cosas del pueblo que empiezan a una hora (cuánto falta). */
const STARTS: readonly ((at: string, now: string, l: Locale) => string)[] = [
  (at, now, l) => t(l, `El recreo empieza ${at}. Ahora ${now}.`, `L’esbarjo comença ${at}. Ara ${now}.`),
  (at, now, l) => t(l, `La merienda es ${at}. Ahora ${now}.`, `El berenar és ${at}. Ara ${now}.`),
  (at, now, l) => t(l, `La panadería abre ${at}. Ahora ${now}.`, `El forn obre ${at}. Ara ${now}.`),
  (at, now, l) => t(l, `El autobús pasa ${at}. Ahora ${now}.`, `L’autobús passa ${at}. Ara ${now}.`),
];

/** Cosas que duran (cuánto dura). */
const LASTS: readonly ((from: string, to: string, l: Locale) => string)[] = [
  (from, to, l) => t(l, `La película empieza ${from} y acaba ${to}.`, `La pel·lícula comença ${from} i acaba ${to}.`),
  (from, to, l) => t(l, `El partido empieza ${from} y acaba ${to}.`, `El partit comença ${from} i acaba ${to}.`),
  (from, to, l) => t(l, `La clase de música empieza ${from} y acaba ${to}.`, `La classe de música comença ${from} i acaba ${to}.`),
];

/**
 * Cuánto falta o cuánto dura: la mitad de las veces de cuarto en cuarto (15, 30, 45) y la otra
 * mitad de 5 en 5. Nunca más de 60 minutos ni más de una hora en punto por medio; todo entre la 1
 * y las 12.
 */
export function timeDuration(rng: Rng): TimeOperation {
  const quarters = rng.chance(0.5);
  const step = quarters ? 15 : 5;
  const minutes = quarters ? 15 * rng.int(1, 3) : 5 * rng.int(2, 11);
  // La salida, de 5 en 5 (o de 15 en 15), sin pasar de las 12 al llegar.
  const fromHour = rng.int(1, 10);
  const fromMinute = step * rng.int(0, 60 / step - 1);
  const end = fromHour * 60 + fromMinute + minutes;
  const toHour = Math.floor(end / 60);
  const toMinute = end % 60;
  const lasts = rng.chance(0.4);
  const pick = rng.int(0, (lasts ? LASTS : STARTS).length - 1);
  const say = (l: Locale): string =>
    lasts
      ? (LASTS[pick] as (typeof LASTS)[number])(atTime(fromHour, fromMinute, l), atTime(toHour, toMinute, l), l)
      : (STARTS[pick] as (typeof STARTS)[number])(atTime(toHour, toMinute, l), itIs(fromHour, fromMinute, l), l);
  const question = lasts ? L('¿Cuántos minutos dura?', 'Quants minuts dura?') : L('¿Cuántos minutos faltan?', 'Quants minuts falten?');
  return {
    a: minutes / step,
    b: step,
    c: minutes,
    operator: '*',
    figure: { kind: 'clocks', from: [fromHour, fromMinute], to: [toHour, toMinute] },
    ask: L(`${say('es')} ${question.es}`, `${say('ca')} ${question.ca}`),
    story: L(`${say('es')} ${question.es}`, `${say('ca')} ${question.ca}`),
    unit: 'min',
  };
}

/** «el viernes» / «divendres» (en catalán, los días van sin artículo al decir «fins a divendres»). */
function dayName(day: number, locale: Locale): string {
  return (WEEKDAYS[day] as Localized)[locale];
}

/**
 * El calendario: días que faltan en la misma semana (sin dar la vuelta), meses que faltan en el mismo
 * año y días de 1 a 3 semanas. La tira de días o de meses va dibujada, con hoy rodeado: sin dibujo, la
 * mitad cuenta también el día de hoy (el error de la valla).
 */
export function timeCalendar(rng: Rng): TimeOperation {
  const roll = rng.next();
  if (roll < 0.45) {
    const today = rng.int(0, 4);
    const mark = rng.int(today + 1, Math.min(6, today + 5));
    const story = L(
      `Hoy es ${dayName(today, 'es')}. ¿Cuántos días faltan para el ${dayName(mark, 'es')}?`,
      `Avui és ${dayName(today, 'ca')}. Quants dies falten per a ${dayName(mark, 'ca')}?`,
    );
    return { a: mark - today, b: 1, c: mark - today, operator: '*', figure: { kind: 'week', today, mark }, ask: story, story };
  }
  if (roll < 0.75) {
    const today = rng.int(0, 9);
    const mark = rng.int(today + 1, Math.min(11, today + 6));
    const name = (m: number, l: Locale): string => (MONTHS[m] as Localized)[l];
    const of = (m: number): string => (/^[aeiou]/.test(name(m, 'ca')) ? `d’${name(m, 'ca')}` : `de ${name(m, 'ca')}`);
    const story = L(
      `Estamos en ${name(today, 'es')}. ¿Cuántos meses faltan para ${name(mark, 'es')}?`,
      `Som al mes ${of(today)}. Quants mesos falten per al mes ${of(mark)}?`,
    );
    return { a: mark - today, b: 1, c: mark - today, operator: '*', figure: { kind: 'months', today, mark }, ask: story, story };
  }
  const weeks = rng.pick([1, 2, 2, 3, 3] as const);
  const story =
    weeks === 1
      ? L('¿Cuántos días tiene una semana?', 'Quants dies té una setmana?')
      : L(`¿Cuántos días hay en ${weeks} semanas?`, `Quants dies hi ha en ${weeks} setmanes?`);
  return { a: weeks, b: 7, c: 7 * weeks, operator: '*', figure: { kind: 'week', today: -1, weeks }, ask: story, story };
}

// ------------------------------------------------------------------ elegir una frase

/** ¿Se contesta tocando una de tres frases de la hora? */
export function isTimeChoice(ex: Pick<Exercise, 'skill'>): boolean {
  return ex.skill === 'time-quarter';
}

/** Las tres frases de un ejercicio de cuartos, en el orden de los botones. */
export function timeChoices(ex: Pick<Exercise, 'figure'>): Localized[] | undefined {
  const figure = ex.figure;
  if (!figure || figure.kind !== 'clock' || !figure.choices) return undefined;
  return figure.choices.map(([h, m]) => L(timeSentence(h, m, 'es'), timeSentence(h, m, 'ca')));
}

// ------------------------------------------------------------------ pistas

/**
 * Pistas en 3 niveles, según el error típico del debate: confundir las agujas, leer la corta
 * cuando ya casi llega a la siguiente («menos cuarto» mira a la hora que viene), teclear el número
 * de la aguja larga en vez de los minutos y contar también el día de hoy. Nunca dicen la respuesta.
 */
export function timeHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  const figure = ex.figure as TimeFigure | undefined;
  if (ex.skill === 'time-hour') {
    if (level === 1) return t(locale, 'La aguja corta dice la hora y la larga, los minutos.', 'L’agulla curta diu l’hora i la llarga, els minuts.');
    if (figure?.kind === 'clock' && figure.minute === 30) {
      if (level === 2) return t(locale, 'La larga en el 6 es «y media». La corta está entre dos números.', 'La llarga al 6 vol dir mitja hora. La curta és entre dos números.');
      return t(locale, 'De los dos números de la corta, vale el que ya ha pasado: el más pequeño.', 'Dels dos números de la curta, val el que ja ha passat: el més petit.');
    }
    if (level === 2) return t(locale, 'La larga está arriba, en el 12: es en punto.', 'La llarga és a dalt, al 12: és en punt.');
    return t(locale, 'Mira a qué número apunta la aguja corta.', 'Mira a quin número apunta l’agulla curta.');
  }
  if (ex.skill === 'time-minutes') {
    if (level === 1) return t(locale, 'Los minutos los dice la aguja larga.', 'Els minuts els diu l’agulla llarga.');
    if (level === 2) return t(locale, 'Cada número del reloj son 5 minutos más: salta de 5 en 5 desde el 12.', 'Cada número del rellotge són 5 minuts més: salta de 5 en 5 des del 12.');
    return t(locale, `La larga está en el ${ex.a}: son ${ex.a} saltos de 5.`, `La llarga és al ${ex.a}: són ${ex.a} salts de 5.`);
  }
  if (ex.skill === 'time-quarter') {
    const digital = figure?.kind === 'clock' && figure.digital;
    if (level === 1)
      return digital
        ? t(locale, 'Mira los minutos, después de los dos puntos: 15 es cuarto, 30 es media y 45 es menos cuarto.', 'Mira els minuts, després dels dos punts: 15 és un quart, 30 són dos quarts i 45 són tres quarts.')
        : t(locale, 'La larga en el 3 es «y cuarto»; en el 6, «y media»; en el 9, «menos cuarto».', 'La llarga al 3 és un quart; al 6, dos quarts; al 9, tres quarts.');
    if (level === 2)
      return t(locale, '«Menos cuarto» mira a la hora que viene: a la que casi llega la corta.', 'En català els quarts miren l’hora que ve: «un quart de deu» vol dir que anem cap a les deu.');
    return figure?.kind === 'clock'
      ? t(locale, `La corta va del ${dial(figure.hour)} al ${dial(figure.hour + 1)}.`, `La curta va del ${dial(figure.hour)} al ${dial(figure.hour + 1)}.`)
      : t(locale, 'Lee primero los minutos y luego la hora.', 'Llegeix primer els minuts i després l’hora.');
  }
  if (ex.skill === 'time-duration') {
    if (level === 1) return t(locale, 'Mira cuánto tiene que andar la aguja larga de un reloj al otro.', 'Mira quant ha de caminar l’agulla llarga d’un rellotge a l’altre.');
    if (level === 2)
      return ex.b === 15
        ? t(locale, 'Cuenta de cuarto en cuarto: un cuarto de hora, dos cuartos… y di cuántos minutos son.', 'Compta de quart en quart: un quart d’hora, dos quarts… i digues quants minuts són.')
        : t(locale, 'Cuenta de 5 en 5 desde la primera hora hasta la segunda.', 'Compta de 5 en 5 des de la primera hora fins a la segona.');
    if (ex.b === 15) return t(locale, 'Un cuarto de hora son 15 minutos; media hora, 30.', 'Un quart d’hora són 15 minuts; dos quarts, 30.');
    return t(locale, 'Si pasas por la hora en punto, cuenta hasta ahí y luego suma lo que queda.', 'Si passes per l’hora en punt, compta fins allà i després suma el que queda.');
  }
  // time-calendar
  if (figure?.kind === 'week' && figure.today < 0) {
    if (level === 1) return t(locale, 'Una semana va de lunes a domingo: cuenta los días.', 'Una setmana va de dilluns a diumenge: compta els dies.');
    if (level === 2 && ex.a === 1) return t(locale, 'Di los días con los dedos: lunes, martes, miércoles…', 'Digues els dies amb els dits: dilluns, dimarts, dimecres…');
    if (level === 2) return t(locale, 'Cada semana tiene 7 días.', 'Cada setmana té 7 dies.');
    return t(locale, `Son ${ex.a} veces 7.`, `Són ${ex.a} vegades 7.`);
  }
  if (level === 1) return t(locale, 'Hoy no se cuenta: empieza a contar por el siguiente.', 'Avui no es compta: comença a comptar pel següent.');
  if (level === 2) return t(locale, 'Pon el dedo en hoy y salta de uno en uno hasta el marcado, contando los saltos.', 'Posa el dit a avui i salta d’un en un fins al marcat, comptant els salts.');
  return t(locale, 'Cada salto es uno más. ¿Cuántos saltos has dado?', 'Cada salt és un més. Quants salts has fet?');
}

/** «Uni la hace contigo»: los pasos sin la respuesta. */
export function timeSteps(ex: Exercise, locale: Locale): { steps: string[]; head: string } {
  const head = t(locale, 'Lo hacemos juntos:', 'Ho fem junts:');
  return { head, steps: [timeHint(ex, 1, locale), timeHint(ex, 2, locale)] };
}
