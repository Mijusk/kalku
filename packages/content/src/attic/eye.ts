import { createRng, type Rng } from '@kalku/exercises';
import type { EyeTwist } from './attic.js';

/**
 * A Ojo / A Ull: colocar un número en una recta que solo tiene los extremos.
 * No hay que clavarlo: cuanto más cerca, más anillas (de 1 a 5, nunca 0). Cinco
 * tiros por intento. Si queda lejos, Uni pone tres marcas en la recta y se
 * puede tirar otra vez. La marca son las anillas de los cinco tiros.
 */
export const EYE = {
  shots: 5,
  /** Distancia máxima (en parte de la recta) para 5, 4, 3 y 2 anillas. */
  rings: [0.04, 0.08, 0.13, 0.2] as readonly number[],
  /** Con esta o menos anillas, Uni ayuda y se tira otra vez. */
  helpAt: 2,
  /** Lo más que se puede sacar en el segundo tiro: lo mismo que quedándose cerca a la primera, para que fallar aposta no compense. */
  secondMax: 3,
  /** Anillas con las que se sube o se baja de escalón al día siguiente. */
  up: 22,
  down: 16,
} as const;

/** Un número de la recta: entero, con decimales (`unit` 10 o 100) o fracción (`den`). */
export interface EyeNumber {
  readonly n: number;
  readonly unit?: 10 | 100;
  readonly den?: number;
}

export const eyeValue = (x: EyeNumber): number => x.n / (x.den ?? x.unit ?? 1);

export interface EyeShot {
  readonly from: EyeNumber;
  readonly to: EyeNumber;
  /** Lo que hay que colocar: un número o las dos partes de una cuenta. En «leer», no se enseña hasta el final. */
  readonly ask: { readonly kind: 'number'; readonly value: EyeNumber } | { readonly kind: 'sum'; readonly a: EyeNumber; readonly op: '+' | '−' | '×'; readonly b: EyeNumber } | { readonly kind: 'read' };
  readonly answer: EyeNumber;
}

const int = (n: number): EyeNumber => ({ n });
const cents = (n: number): EyeNumber => ({ n, unit: 100 });
const tenths = (n: number): EyeNumber => ({ n, unit: 10 });

/** Dónde cae un valor en la recta, de 0 a 1. */
export function eyePlace(shot: Pick<EyeShot, 'from' | 'to'>, value: number): number {
  const from = eyeValue(shot.from);
  return (value - from) / (eyeValue(shot.to) - from);
}

/** Anillas de un tiro: `at` es dónde ha caído, de 0 a 1 (o, al leer una marca, dónde caería lo que ha escrito). */
export function eyeRings(shot: EyeShot, at: number): number {
  const off = Math.abs(at - eyePlace(shot, eyeValue(shot.answer)));
  const i = EYE.rings.findIndex((max) => off <= max + 1e-9);
  return i < 0 ? 1 : 5 - i;
}

/** Las tres marcas que pone Uni: un cuarto, la mitad y tres cuartos. Solo las que son números redondos. */
export function eyeGuides(shot: EyeShot): { at: number; value: EyeNumber }[] {
  const out: { at: number; value: EyeNumber }[] = [];
  const unit = shot.from.unit ?? shot.to.unit;
  const from = eyeValue(shot.from);
  const span = eyeValue(shot.to) - from;
  const fraction = shot.answer.den !== undefined;
  for (const [at, num, den] of [[0.25, 1, 4], [0.5, 1, 2], [0.75, 3, 4]] as const) {
    if (fraction) out.push({ at, value: { n: num, den } });
    else {
      const n = (from + span * at) * (unit ?? 1);
      if (Math.abs(n - Math.round(n)) < 1e-6) out.push({ at, value: unit ? { n: Math.round(n), unit } : int(Math.round(n)) });
    }
  }
  return out;
}

const FRACTIONS: readonly (readonly [number, number])[] = [[1, 10], [1, 8], [1, 5], [1, 4], [1, 3], [3, 8], [2, 5], [1, 2], [3, 5], [5, 8], [2, 3], [3, 4], [4, 5], [7, 8], [9, 10]];

function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** Cinco números repartidos por la recta (uno en cada quinto, en desorden) y nunca pegados a los extremos. */
function spread(rng: Rng, from: number, to: number, by: number): number[] {
  const slots = shuffled(rng, [0, 1, 2, 3, 4]);
  const span = to - from;
  const used = new Set<number>();
  return slots.map((slot) => {
    const lo = from + span * (0.05 + slot * 0.18);
    const hi = from + span * (0.05 + (slot + 1) * 0.18);
    const options: number[] = [];
    for (let v = Math.ceil(lo / by) * by; v <= hi; v += by) if (!used.has(v)) options.push(v);
    // En rectas muy cortas (0–10) puede no quedar ninguno en su quinto: el más cercano libre.
    const value = options.length > 0 ? rng.pick(options) : nearestFree(from + by, to - by, by, (lo + hi) / 2, used);
    used.add(value);
    return value;
  });
}

function nearestFree(from: number, to: number, by: number, around: number, used: ReadonlySet<number>): number {
  let best = from;
  let off = Infinity;
  for (let v = from; v <= to; v += by) {
    if (used.has(v) || Math.abs(v - around) >= off) continue;
    best = v;
    off = Math.abs(v - around);
  }
  return best;
}

/** Recta de cada escalón cuando se coloca un número: 0–10, 0–20, 0–100, 0–1.000, 0–10.000, 0–1 con centésimas y 0–1 con fracciones. */
const PLACE: readonly { to: EyeNumber; by: number }[] = [
  { to: int(10), by: 1 },
  { to: int(20), by: 1 },
  { to: int(100), by: 1 },
  { to: int(1000), by: 10 },
  { to: int(10_000), by: 100 },
  { to: cents(100), by: 1 },
];

/** Leer una marca: se escribe con el teclado, así que solo enteros. */
const READ: readonly { to: number; by: number }[] = [
  { to: 10, by: 1 },
  { to: 20, by: 1 },
  { to: 100, by: 1 },
  { to: 1000, by: 10 },
  { to: 10_000, by: 100 },
  { to: 5000, by: 50 },
  { to: 50_000, by: 500 },
];

const numbers = (from: EyeNumber, to: EyeNumber, values: readonly EyeNumber[]): EyeShot[] => values.map((value) => ({ from, to, ask: { kind: 'number', value }, answer: value }));

/** Los cinco tiros de un intento. */
export function eyeShots(twist: EyeTwist, step: number, seed: number): EyeShot[] {
  const rng = createRng(seed);
  const s = Math.max(0, Math.min(6, step));
  if (twist === 'read') {
    const { to, by } = READ[s] as { to: number; by: number };
    return spread(rng, 0, to, by).map((n) => ({ from: int(0), to: int(to), ask: { kind: 'read' }, answer: int(n) }));
  }
  if (twist === 'far') return farShots(rng, s);
  if (twist === 'sum') return sumShots(rng, s);
  if (s === 6) return numbers(int(0), int(1), pickFractions(rng));
  const { to, by } = PLACE[s] as { to: EyeNumber; by: number };
  const from = to.unit ? cents(0) : int(0);
  return numbers(from, to, spread(rng, 0, to.n, by).map((n) => (to.unit ? cents(n) : int(n))));
}

/** Cinco fracciones, una de cada zona de la recta. */
function pickFractions(rng: Rng): EyeNumber[] {
  const groups = [FRACTIONS.slice(0, 3), FRACTIONS.slice(3, 6), FRACTIONS.slice(6, 9), FRACTIONS.slice(9, 12), FRACTIONS.slice(12, 15)];
  return shuffled(
    rng,
    groups.map((g) => {
      const [n, den] = rng.pick(g);
      return { n, den };
    }),
  );
}

/** Una recta que no empieza en 0. En 6.º, con números negativos. */
function farShots(rng: Rng, s: number): EyeShot[] {
  const line = (from: number, to: number, by: number, make: (n: number) => EyeNumber = int): EyeShot[] => numbers(make(from), make(to), spread(rng, from, to, by).map(make));
  switch (s) {
    case 0:
      return line(10, 20, 1);
    case 1:
      return line(20, 40, 1);
    case 2: {
      const from = rng.int(2, 6) * 10;
      return line(from, from + 40, 1);
    }
    case 3: {
      const from = rng.int(2, 6) * 100;
      return line(from, from + 400, 10);
    }
    case 4: {
      const from = rng.int(2, 6) * 1000;
      return line(from, from + 4000, 100);
    }
    case 5: {
      const from = rng.int(2, 7) * 10;
      return line(from, from + 20, 1, tenths);
    }
    default:
      return line(-10, 10, 1).map((shot) => (shot.answer.n === 0 ? { ...shot, ask: { kind: 'number', value: int(-1) }, answer: int(-1) } : shot));
  }
}

/** Colocar el resultado de una cuenta sin hacerla exacta: basta con saber por dónde cae. */
function sumShots(rng: Rng, s: number): EyeShot[] {
  if (s === 6) {
    // Una de cada zona de la recta, de menos a más, y luego en desorden.
    type Sum = readonly [EyeNumber, '+' | '−', EyeNumber, EyeNumber];
    const sums: readonly (readonly Sum[])[] = [
      [[{ n: 1, den: 2 }, '−', { n: 1, den: 4 }, { n: 1, den: 4 }], [{ n: 1, den: 2 }, '−', { n: 2, den: 5 }, { n: 1, den: 10 }], [{ n: 1, den: 4 }, '−', { n: 1, den: 8 }, { n: 1, den: 8 }]],
      [[{ n: 1, den: 8 }, '+', { n: 1, den: 4 }, { n: 3, den: 8 }], [{ n: 1, den: 5 }, '+', { n: 1, den: 5 }, { n: 2, den: 5 }], [{ n: 5, den: 6 }, '−', { n: 1, den: 2 }, { n: 1, den: 3 }]],
      [[{ n: 1, den: 5 }, '+', { n: 2, den: 5 }, { n: 3, den: 5 }], [{ n: 3, den: 4 }, '−', { n: 1, den: 8 }, { n: 5, den: 8 }], [{ n: 1, den: 4 }, '+', { n: 1, den: 4 }, { n: 1, den: 2 }]],
      [[{ n: 1, den: 3 }, '+', { n: 1, den: 3 }, { n: 2, den: 3 }], [{ n: 1, den: 4 }, '+', { n: 1, den: 2 }, { n: 3, den: 4 }], [{ n: 1, den: 2 }, '+', { n: 1, den: 5 }, { n: 7, den: 10 }]],
      [[{ n: 1, den: 2 }, '+', { n: 3, den: 8 }, { n: 7, den: 8 }], [{ n: 3, den: 10 }, '+', { n: 1, den: 2 }, { n: 4, den: 5 }], [{ n: 1, den: 2 }, '+', { n: 1, den: 3 }, { n: 5, den: 6 }]],
    ];
    return shuffled(rng, sums.map((zone) => rng.pick(zone))).map(([a, op, b, answer]) => ({ from: int(0), to: int(1), ask: { kind: 'sum', a, op, b }, answer }));
  }
  const { to, by } = PLACE[s] as { to: EyeNumber; by: number };
  const make = to.unit ? cents : int;
  if (s === 4) {
    // 4.º: productos de números redondos (6 × 800).
    const products: { a: number; b: number }[] = [];
    for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) for (const zeros of [100, 1000]) if (a * b * zeros <= 9500 && a * b * zeros >= 600) products.push({ a, b: b * zeros });
    const goals = spread(rng, 0, to.n, by);
    const used = new Set<number>();
    return goals.map((goal) => {
      const free = products.filter((p) => !used.has(p.a * p.b));
      const near = free.filter((p) => Math.abs(p.a * p.b - goal) <= 900);
      const { a, b } = rng.pick(near.length > 0 ? near : free);
      used.add(a * b);
      return { from: int(0), to, ask: { kind: 'sum', a: int(a), op: '×', b: int(b) }, answer: int(a * b) };
    });
  }
  return spread(rng, 0, to.n, by).map((answer) => {
    // Con los más pequeños, solo sumas; desde 1.º, una de cada tres es una resta.
    const minus = s > 0 && answer < to.n * 0.7 && rng.chance(1 / 3);
    if (minus) {
      const b = rng.int(1, Math.max(1, Math.floor((to.n - answer) / by) - 1)) * by;
      return { from: make(0), to, ask: { kind: 'sum', a: make(answer + b), op: '−', b: make(b) }, answer: make(answer) };
    }
    const a = answer <= by ? answer : rng.int(1, Math.floor(answer / by) - 1) * by;
    return { from: make(0), to, ask: { kind: 'sum', a: make(a), op: '+', b: make(answer - a) }, answer: make(answer) };
  });
}

/** Un número como se escribe en clase: 10.000, 0,37, −4 o 3/4 (la fracción se dibuja en vertical en la pantalla). */
export function eyeText(x: EyeNumber): string {
  if (x.den) return `${x.n}/${x.den}`;
  const sign = x.n < 0 ? '−' : '';
  const n = Math.abs(x.n);
  if (x.unit) {
    if (n % x.unit === 0) return `${sign}${n / x.unit}`;
    const text = String(n).padStart(x.unit === 100 ? 3 : 2, '0');
    const cut = text.length - (x.unit === 100 ? 2 : 1);
    return `${sign}${text.slice(0, cut)},${text.slice(cut).replace(/0+$/, '')}`;
  }
  return `${sign}${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** Al terminar: con muchas anillas, un escalón más mañana; con pocas, uno menos. */
export function eyeDrift(total: number): -1 | 0 | 1 {
  return total >= EYE.up ? 1 : total <= EYE.down ? -1 : 0;
}
