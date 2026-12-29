import { createRng, type Rng } from '@kalku/exercises';
import type { GhostTwist } from './attic.js';

/**
 * El Número Fantasma / El Nombre Fantasma: se ve un número, el fantasma se
 * esconde cuando el niño dice «¡Ya lo tengo!» (nunca por tiempo) y se escribe
 * de memoria. Cinco fantasmas por intento. Si acierta, el siguiente es una
 * cifra más largo; si no, vuelve a salir el mismo partido en trozos, y si
 * tampoco, el siguiente es más corto. La marca es el más largo recordado.
 */
export const GHOST = {
  rounds: 5,
  min: 2,
  max: 10,
  /** Cifras con las que empieza cada curso (Infantil a 6.º) la primera vez. */
  start: [2, 2, 3, 3, 4, 4, 5] as readonly number[],
  /** Las veces siguientes, empieza estas cifras por debajo de su marca. */
  belowMark: 2,
} as const;

export interface GhostRound {
  /** Lo que se ve: uno o dos números (con sus cifras tal como salen). */
  readonly shown: readonly string[];
  /** Con dos fantasmas, por cuál se pregunta. */
  readonly ask: 0 | 1;
  /** Lo que hay que escribir. */
  readonly answer: string;
  /** Cifras que había que recordar. */
  readonly length: number;
}

export interface GhostRun {
  readonly twist: GhostTwist;
  readonly seed: number;
  /** Fantasma actual, de 0 a 4; 5 es que ha terminado. */
  readonly round: number;
  readonly length: number;
  /** Ya ha fallado una vez con este fantasma. */
  readonly again: boolean;
  /** El más largo recordado en este intento. */
  readonly best: number;
}

function digits(rng: Rng, length: number, twist: GhostTwist): string {
  for (let attempt = 0; attempt < 200; attempt++) {
    let out = '';
    for (let i = 0; i < length; i++) {
      const before = out.at(-1);
      // Ordenadas, sin ceros (el 0 iría delante) y sin repetir mientras quepa; si no, basta con que no haya dos iguales seguidas.
      const distinct = twist === 'sorted' && length <= 4;
      const options = '0123456789'.split('').filter((d) => (i > 0 || d !== '0') && (twist !== 'sorted' || d !== '0') && (distinct ? !out.includes(d) : d !== before));
      out += rng.pick(options);
    }
    const reversed = [...out].reverse().join('');
    const sorted = [...out].sort().join('');
    // Fuera los que hacen el juego por su cuenta: 1234, 4321, los capicúas al revés y los que ya salen ordenados.
    if (length > 2 && (isRun(out) || isRun(reversed))) continue;
    if (twist === 'back' && (reversed === out || reversed.startsWith('0'))) continue;
    if (twist === 'sorted' && sorted === out) continue;
    return out;
  }
  return twist === 'back' || twist === 'sorted' ? '9876543217'.slice(0, length) : '2749163850'.slice(0, length);
}

function isRun(text: string): boolean {
  return [...text].every((d, i) => i === 0 || Number(d) === Number(text[i - 1]) + 1);
}

/**
 * El fantasma número `round` de un intento: con la misma semilla y el mismo
 * largo, siempre el mismo. Con dos fantasmas, en la segunda vez se vuelve a
 * sortear por cuál se pregunta: si no, bastaría con mirar uno.
 */
export function ghostRound(run: Pick<GhostRun, 'twist' | 'seed' | 'round' | 'length'> & { readonly again?: boolean }): GhostRound {
  const { twist, length } = run;
  const rng = createRng((run.seed ^ Math.imul(run.round + 1, 0x9e3779b1) ^ Math.imul(length, 0x85ebca6b)) >>> 0);
  if (twist === 'pair') {
    const first = digits(rng, Math.ceil(length / 2), twist);
    let second = digits(rng, Math.floor(length / 2), twist);
    for (let i = 0; i < 20 && second === first; i++) second = digits(rng, Math.floor(length / 2), twist);
    if (run.again) rng.next();
    const ask = rng.chance(0.5) ? 1 : 0;
    return { shown: [first, second], ask, answer: ask === 0 ? first : second, length };
  }
  const shown = digits(rng, length, twist);
  const answer = twist === 'back' ? [...shown].reverse().join('') : twist === 'sorted' ? [...shown].sort().join('') : shown;
  return { shown: [shown], ask: 0, answer, length };
}

/** Un intento nuevo: empieza algo por debajo de su marca (o, sin marca, por lo de su curso), para que el primero salga bien. */
export function newGhostRun(twist: GhostTwist, seed: number, grade: number, mark: number | undefined): GhostRun {
  const base = (GHOST.start[Math.max(0, Math.min(6, grade))] ?? GHOST.min) - (twist === 'same' ? 0 : 1);
  const length = Math.max(GHOST.min, Math.min(GHOST.max, mark === undefined ? base : mark - GHOST.belowMark));
  return { twist, seed, round: 0, length, again: false, best: 0 };
}

export function ghostDone(run: GhostRun): boolean {
  return run.round >= GHOST.rounds;
}

/** Tras escribir: qué pasa con el intento. No muta. */
export function ghostAnswer(run: GhostRun, right: boolean): GhostRun {
  if (ghostDone(run)) return run;
  if (!right && !run.again) return { ...run, again: true };
  const length = right ? (run.again ? run.length : Math.min(GHOST.max, run.length + 1)) : Math.max(GHOST.min, run.length - 1);
  return { ...run, round: run.round + 1, length, again: false, best: right ? Math.max(run.best, run.length) : run.best };
}

/** El número partido en trozos de dos o tres cifras: la pista de la segunda vez («47 · 82»). */
export function ghostChunks(text: string): string[] {
  if (text.length <= 3) return [...text];
  const size = text.length % 3 === 0 ? 3 : 2;
  const out: string[] = [];
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
  // Una cifra suelta al final se une al trozo de antes.
  const last = out.at(-1);
  if (last && last.length === 1) out.splice(-2, 2, `${out.at(-2) ?? ''}${last}`);
  return out;
}
