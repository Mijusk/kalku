import { createRng, type Rng } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import type { Band } from './story/scenes.js';
import { gridCellOf } from './hiddenSecrets.js';
import { distanceToPlace, reachableFromEntrance } from './mapSpots.js';
import { textSeed } from './missions.js';
import { sparkSpots, type SparkTier } from './sparks.js';
import { surpriseSpot } from './surprise.js';
import { towerSpot } from './tower.js';

/**
 * El cofre del día viene con mapa (#180; acta del debate de las sorpresas,
 * tema 3). El cofre es un montoncito de tierra discreto y la pantalla de mapa
 * da una pista. La pista ayuda pero nunca hace falta: el montón bueno se abre
 * igual si se encuentra andando, y la pista no cuenta para el dominio (la
 * cuenta de abrir el cofre sí, como siempre).
 *
 * - De 5 a 8 años: tres montones cerca uno de otro, cada uno con un cartel con
 *   un número; la pista dice «el montón de 2 + 3». Pisar uno que no es solo
 *   dice cuántas piedras tiene.
 * - De 8 a 12: la casilla de la cuadrícula de la pantalla de mapa, con la fila
 *   escrita como una cuenta de su tramo («columna D, fila 3 × 4 − 7»).
 */
export const TREASURE = {
  /** Montones en Brote (el bueno y dos más). */
  mounds: 3,
  /** Casillas mínimas entre dos montones. */
  minApart: 2,
  /** Los montones de más, como mucho a esta distancia del bueno. */
  maxApart: 6,
} as const;

const FREE: ReadonlySet<string> = new Set(['grass', 'flowers']);

export interface TreasureMound {
  readonly tile: Point;
  /** El número del cartel (Brote). */
  readonly number: number;
  /** ¿Es el del cofre? */
  readonly right: boolean;
}

export type TreasureClue =
  | { readonly kind: 'mounds'; readonly a: number; readonly b: number }
  | { readonly kind: 'cell'; readonly column: string; readonly row: number; readonly rowText: string };

export interface TreasureToday {
  readonly mounds: readonly TreasureMound[];
  readonly clue: TreasureClue;
}

/**
 * Una cuenta de su tramo que da justo `answer` (de 1 a 12): para escribir la
 * fila de la pista. Siempre con números positivos y sin decimales.
 */
export function treasureCount(tier: SparkTier, answer: number, rng: Rng): string {
  if (tier <= 1) {
    const a = rng.int(0, answer);
    return `${a} + ${answer - a}`;
  }
  if (tier === 2) {
    if (rng.chance(0.5)) {
      const a = rng.int(0, answer);
      return `${a} + ${answer - a}`;
    }
    const b = rng.int(1, 9);
    return `${answer + b} − ${b}`;
  }
  if (tier === 3 || rng.chance(0.4)) {
    // a × b − c o a × b + c, con tablas de hasta 10.
    for (let tries = 0; tries < 40; tries++) {
      const a = rng.int(2, 9);
      const b = rng.int(2, 9);
      const c = a * b - answer;
      if (c > 0 && c <= 20) return `${a} × ${b} − ${c}`;
      if (c < 0 && -c <= 20) return `${a} × ${b} + ${-c}`;
    }
    const b = rng.int(1, 9);
    return `${answer + b} − ${b}`;
  }
  // 5.º–6.º: un reparto y una suma o una resta.
  const d = rng.int(2, 9);
  const q = rng.int(2, 12);
  const c = answer - q;
  return c >= 0 ? `${q * d} ÷ ${d} + ${c}` : `${q * d} ÷ ${d} − ${-c}`;
}

/** Evalúa las cuentas de `treasureCount` (para los tests). */
export function evalTreasureCount(text: string): number {
  const [a, op1, b, op2, c] = text.split(' ');
  const x = Number(a);
  const y = Number(b);
  const first = op1 === '+' ? x + y : op1 === '−' ? x - y : op1 === '×' ? x * y : x / y;
  if (op2 === undefined) return first;
  return op2 === '+' ? first + Number(c) : first - Number(c);
}

/**
 * El tesoro de hoy en esta región: los montones (en Aventura, solo el bueno)
 * y la pista. El bueno es siempre la casilla del cofre del día
 * (`surpriseSpot`). Misma región, día y tramo → lo mismo para todos.
 */
export function treasureToday(map: RegionMap, regionId: string, day: string, band: Band, tier: SparkTier): TreasureToday | undefined {
  const right = surpriseSpot(map, regionId, day);
  if (!right) return undefined;
  const rng = createRng(textSeed(`tesoro:${regionId}:${day}:${band}:${tier}`));
  if (band === 'older') {
    const cell = gridCellOf(map, right);
    if (!cell) return undefined;
    return { mounds: [{ tile: right, number: 0, right: true }], clue: { kind: 'cell', column: cell.column, row: cell.row, rowText: treasureCount(tier, cell.row, rng) } };
  }
  // Brote: dos montones más, cerca del bueno, en casillas libres.
  const { width, tiles } = map;
  const reach = reachableFromEntrance(map);
  const busy = new Set(sparkSpots(map, regionId).map((s) => s.tile.y * width + s.tile.x));
  for (const t of towerSpot(map, regionId)?.tiles ?? []) busy.add(t.y * width + t.x);
  const picked: Point[] = [right];
  const near: Point[] = [];
  for (let y = right.y - TREASURE.maxApart; y <= right.y + TREASURE.maxApart; y++) {
    for (let x = right.x - TREASURE.maxApart; x <= right.x + TREASURE.maxApart; x++) {
      if (x < 0 || y < 0 || x >= width || y >= map.height) continue;
      const i = y * width + x;
      const d = Math.abs(x - right.x) + Math.abs(y - right.y);
      if (d < TREASURE.minApart || d > TREASURE.maxApart || !reach[i] || !FREE.has(tiles[i] ?? '') || busy.has(i)) continue;
      if (distanceToPlace(map, { x, y }) === 0) continue;
      near.push({ x, y });
    }
  }
  while (picked.length < TREASURE.mounds) {
    const options = near.filter((p) => picked.every((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) >= TREASURE.minApart));
    if (options.length === 0) break;
    picked.push(rng.pick(options));
  }
  // Los números: el bueno es a + b (hasta 10); los otros, distintos.
  const total = rng.int(3, 10);
  const a = rng.int(1, total - 1);
  const numbers = [total];
  while (numbers.length < picked.length) {
    const n = rng.int(2, 10);
    if (!numbers.includes(n)) numbers.push(n);
  }
  return {
    mounds: picked.map((tile, i) => ({ tile, number: numbers[i] as number, right: i === 0 })),
    clue: { kind: 'mounds', a, b: total - a },
  };
}
