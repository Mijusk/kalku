import { createRng, type Rng } from '@kalku/exercises';
import { closeShortcuts, isWalkable, type Point, type RegionMap } from '@kalku/world';
import { distanceToPlace, halfScreenCells, inCell, isTransitable, placeInCell, reachableFromEntrance } from './mapSpots.js';
import { textSeed } from './missions.js';
import { getPiece, OUTFIT_PIECES, type OutfitPiece } from './outfit.js';
import { medalsIn } from './medals.js';
import { secretsIn } from './secrets.js';
import { anchorPoint, REGION_STORIES, regionStory } from './story/regions.js';
import type { Band } from './story/scenes.js';
import { ownsPiece, type WardrobeState } from './wardrobe.js';

/**
 * Chispitas perdidas (hito 5, #119): secretos de 30 segundos repartidos por el
 * mapa. Las dejó el Gran Borrón al huir y brillan para que se vean. Cada una es
 * un acertijo corto (contar, la piedra distinta, la serie, ordenar o igualar
 * platos) que se resuelve una vez. La abuela Tecla las cambia por objetos.
 *
 * - Mismo mapa → mismas chispitas en el mismo sitio para todos (semilla de la región).
 * - Son de explorar, no de practicar: no cuentan para el dominio.
 * - Fallar no quita nada: se vuelve a intentar (la opción mala se apaga).
 * - Nada se compra con dinero ni con Cifras: solo con chispitas (regla 1).
 */
export const SPARKS = {
  /** Una chispita por cada tantas casillas que se pisan (#242; acta del debate del mapa). */
  tilesPerSpark: 200,
  /** Por la regla de las 200 casillas, nunca menos que antes de crecer los mapas (12) ni más de 20 (las de las medias pantallas vacías van aparte). */
  min: 12,
  max: 20,
  /** Distancia mínima (en cruz) a la entrada del mapa. */
  minFromEntrance: 5,
  /** Casillas libres entre una chispita y un lugar hecho a mano (pueblo, salas, zonas…). */
  placeMargin: 2,
} as const;

/**
 * Cuántas chispitas tiene cada región en su mapa de verdad (`sparkSpots`): una
 * por cada `SPARKS.tilesPerSpark` casillas que se pisan (entre `SPARKS.min` y
 * `SPARKS.max`) y una más en cada media pantalla que si no quedaría vacía. Se
 * escriben como datos (el panel de la abuela Tecla y el guardado las cuentan
 * sin hacer el mapa); una prueba comprueba que cuadran con el mapa.
 */
export const SPARKS_BY_REGION: Readonly<Record<string, number>> = {
  'pradera-uno': 12,
  'bosque-decenas': 22,
  'montes-tablas': 15,
  'lago-reparto': 23,
  'valle-mercado': 29,
  'costa-espejos': 24,
  'cumbres-viento': 12,
};

/** La regla: cuántas chispitas tocan a un mapa con `walkable` casillas que se pisan. */
export function sparkCountFor(walkable: number): number {
  return Math.min(SPARKS.max, Math.max(SPARKS.min, Math.round(walkable / SPARKS.tilesPerSpark)));
}

/** Cuántas chispitas tiene una región (las de `SPARKS_BY_REGION`; `SPARKS.min` si no está). */
export function sparksIn(regionId: string): number {
  return SPARKS_BY_REGION[regionId] ?? SPARKS.min;
}

export type SparkTemplate = 'count' | 'odd' | 'series' | 'order' | 'plates';
export const SPARK_TEMPLATES: readonly SparkTemplate[] = ['count', 'odd', 'series', 'order', 'plates'];

export interface SparkSpot {
  /** `región:número`: lo que se guarda al recogerla. */
  readonly id: string;
  readonly region: string;
  readonly index: number;
  readonly tile: Point;
  readonly template: SparkTemplate;
}

const FREE: ReadonlySet<string> = new Set(['grass', 'flowers']);

/**
 * Dónde están las chispitas de una región: una por cada
 * `SPARKS.tilesPerSpark` casillas que se pisan (`sparkCountFor`), o más si
 * hacen falta para la regla de «algo cada media pantalla» (#120). Primero va
 * una en cada media pantalla transitable que no tiene nada (ni un lugar, ni
 * una posta, ni nada de `mapThings`); las demás se reparten lo más lejos
 * posible unas de otras, de la entrada y de los lugares hechos a mano. Siempre en hierba o flores a
 * las que se llega andando desde la entrada sin abrir zonas (en hierba alta
 * solo si una media pantalla no tiene otro sitio, y en el camino si tampoco).
 */
export function sparkSpots(opened: RegionMap, regionId: string): SparkSpot[] {
  // Con los atajos cerrados (#237): abrir uno no mueve ninguna chispita de sitio.
  const map = closeShortcuts(opened);
  const { width, tiles } = map;
  const reach = reachableFromEntrance(map);
  const rng = createRng(textSeed(`chispitas:${regionId}`));
  const story = storyTiles(map, regionId);
  const things = mapThings(map, regionId);
  // Una por cada 200 casillas que se pisan (#242); y además, las que hagan falta para que ninguna media pantalla quede vacía.
  const count = sparkCountFor(tiles.filter((t) => isWalkable(t)).length);
  // Dónde puede ir: en hierba o flores (0); si en una media pantalla no hay, en hierba alta (1) y si tampoco, en el camino (2).
  const candidates: { p: Point; d: number; jitter: number; tier: 0 | 1 | 2 }[] = [];
  for (let i = 0; i < tiles.length; i++) {
    const tall = tiles[i] === 'tallGrass';
    const road = tiles[i] === 'path';
    if (!reach[i] || (!FREE.has(tiles[i] ?? '') && !tall && !road) || story.has(i)) continue;
    const p = { x: i % width, y: Math.floor(i / width) };
    const toPlace = distanceToPlace(map, p);
    const toEntrance = manhattan(p, map.entrance);
    if (toPlace < SPARKS.placeMargin || toEntrance < SPARKS.minFromEntrance) continue;
    // La hierba alta solo vale si en una media pantalla no hay otra cosa (mapas grandes, #236);
    // no gasta números de la semilla, así las demás chispitas siguen en su sitio.
    if (tall || road) candidates.push({ p, d: Math.min(toPlace, toEntrance), jitter: 0, tier: tall ? 1 : 2 });
    else candidates.push({ p, d: Math.min(toPlace, toEntrance), jitter: rng.next(), tier: 0 });
  }
  const picked: Point[] = [];
  const take = (i: number): void => {
    const [chosen] = candidates.splice(i, 1);
    if (!chosen) return;
    picked.push(chosen.p);
    for (const c of candidates) c.d = Math.min(c.d, manhattan(c.p, chosen.p));
  };
  /** La candidata más apartada de todo (de las que cumplen `ok`), o -1. */
  const best = (ok: (p: Point) => boolean, tier: 0 | 1 | 2 = 0): number => {
    let found = -1;
    candidates.forEach((c, i) => {
      const b = candidates[found];
      if (c.tier === tier && ok(c.p) && (!b || c.d + c.jitter > b.d + b.jitter)) found = i;
    });
    return found;
  };
  // Cada rincón (#254) tiene siempre su chispita en el claro: es lo que hay que hacer allí.
  for (const nook of map.nooks ?? []) {
    const cells = new Set(nook.cells.map((p) => p.y * width + p.x));
    const here = (p: Point): boolean => cells.has(p.y * width + p.x);
    const i = best(here);
    if (i >= 0) take(i);
  }
  // Regla del generador (#120): algo que hacer o descubrir cada media pantalla.
  // Después, una chispita en cada media pantalla por la que se anda y que no tiene nada.
  for (const cell of halfScreenCells(map)) {
    if (!isTransitable(map, reach, cell) || placeInCell(map, cell) || things.some((p) => inCell(cell, p)) || picked.some((p) => inCell(cell, p))) continue;
    const here = (p: Point): boolean => inCell(cell, p);
    const i = best(here);
    const j = i >= 0 ? i : best(here, 1);
    const k = j >= 0 ? j : best(here, 2);
    if (k >= 0) take(k);
  }
  // El resto, lo más repartidas posible (en hierba o flores).
  for (let i = best(() => true); picked.length < count && i >= 0; i = best(() => true)) take(i);
  // Las plantillas, repartidas: cada una sale al menos dos veces.
  const templates = shuffle(
    picked.map((_, i) => SPARK_TEMPLATES[i % SPARK_TEMPLATES.length] as SparkTemplate),
    rng,
  );
  return picked.map((tile, index) => ({ id: `${regionId}:${index}`, region: regionId, index, tile, template: templates[index] as SparkTemplate }));
}

/**
 * Las cosas de la región que ya se hacen o se descubren en el mapa, además de
 * las chispitas: personajes, carteles, piedras, secretos a la vista, medallas,
 * secretos escondidos (su paso y su cofre) y las puntas de los atajos con sello.
 * Cuentan para la regla de «algo cada media pantalla» (#120).
 */
export function mapThings(map: RegionMap, regionId: string): Point[] {
  const story = regionStory(regionId);
  const anchors = [
    ...Object.values(story.npcs).flatMap((a) => (a ? [a] : [])),
    ...story.lights,
    ...story.paths,
    ...(story.stoneSpots ?? []),
    ...secretsIn(regionId).map((s) => s.anchor),
    ...medalsIn(regionId).flatMap((m) => [m.half, m.reward.at]),
  ];
  return [
    ...anchors.flatMap((a) => anchorPoint(map, a) ?? []),
    ...(map.hidden ?? []).flatMap((h) => [...h.passage, ...(h.chest ? [h.chest] : [])]),
    ...(map.shortcuts ?? []).flatMap((s) => s.ends),
  ];
}

/** Casillas donde no va una chispita: las de `mapThings`, y todo el claro y las salidas de los secretos escondidos y los rellanos de los atajos. */
function storyTiles(map: RegionMap, regionId: string): Set<number> {
  const out = new Set(mapThings(map, regionId).map((p) => p.y * map.width + p.x));
  for (const h of map.hidden ?? []) for (const p of [...h.pocket, ...h.exits]) out.add(p.y * map.width + p.x);
  for (const s of map.shortcuts ?? []) for (const p of s.landing) out.add(p.y * map.width + p.x);
  return out;
}

/** Dificultad según el curso: 0 Infantil, 1 1.º, 2 2.º, 3 3.º–4.º y 4 5.º–6.º. */
export type SparkTier = 0 | 1 | 2 | 3 | 4;

/** El tramo de dificultad de un niño. Sin curso, el de su historia (1.º o 3.º). */
export function sparkTier(grade: number | null, band: Band): SparkTier {
  if (grade === null) return band === 'older' ? 3 : 1;
  if (grade <= 0) return 0;
  if (grade === 1) return 1;
  if (grade === 2) return 2;
  return grade <= 4 ? 3 : 4;
}

/** El número más grande que puede salir en cada tramo. */
export const SPARK_MAX: Readonly<Record<SparkTier, number>> = { 0: 10, 1: 20, 2: 100, 3: 1000, 4: 1000 };

/** Una piedra del acertijo «la piedra distinta»: un número o una cuenta («3 + 4», «2 × 6»). */
export interface SparkStone {
  readonly a: number;
  readonly op?: '+' | '−' | '×';
  readonly b?: number;
  readonly value: number;
}

export type SeriesRule = { readonly kind: 'add'; readonly step: number } | { readonly kind: 'double' };

export type SparkPuzzle =
  /** ¿Cuántos hay? Puntos (hasta 20) o bloques de centenas, decenas y unidades. */
  | { readonly template: 'count'; readonly tier: SparkTier; readonly value: number; readonly choices: readonly number[]; readonly answer: number }
  /** ¿Qué piedra es distinta? `answer` es el índice de la piedra. */
  | { readonly template: 'odd'; readonly tier: SparkTier; readonly stones: readonly SparkStone[]; readonly answer: number }
  /** ¿Qué número falta en la serie? `hole` es la posición del hueco. */
  | { readonly template: 'series'; readonly tier: SparkTier; readonly numbers: readonly number[]; readonly hole: number; readonly rule: SeriesRule; readonly choices: readonly number[]; readonly answer: number }
  /** Toca los números de menos a más. `answer` es el orden bueno. */
  | { readonly template: 'order'; readonly tier: SparkTier; readonly numbers: readonly number[]; readonly answer: readonly number[] }
  /** ¿Cuántas galletas faltan en el plato con menos para que haya las mismas? */
  | { readonly template: 'plates'; readonly tier: SparkTier; readonly left: number; readonly right: number; readonly choices: readonly number[]; readonly answer: number };

/** El acertijo de una chispita para un tramo. Misma chispita y tramo → mismo acertijo. */
export function sparkPuzzle(spot: Pick<SparkSpot, 'id' | 'template'>, tier: SparkTier): SparkPuzzle {
  const rng = createRng(textSeed(`chispita:${spot.id}:${tier}`));
  switch (spot.template) {
    case 'count':
      return countPuzzle(tier, rng);
    case 'odd':
      return oddPuzzle(tier, rng);
    case 'series':
      return seriesPuzzle(tier, rng);
    case 'order':
      return orderPuzzle(tier, rng);
    case 'plates':
      return platesPuzzle(tier, rng);
  }
}

/** ¿Es buena esta respuesta? En «la piedra distinta», el índice de la piedra. No vale para «ordenar» (ver `orderNext`). */
export function sparkAnswerOk(puzzle: SparkPuzzle, given: number): boolean {
  return puzzle.template !== 'order' && puzzle.answer === given;
}

/** En «ordenar»: el siguiente número que hay que tocar después de los ya tocados (o `undefined` si ya está). */
export function orderNext(puzzle: Extract<SparkPuzzle, { template: 'order' }>, tapped: readonly number[]): number | undefined {
  return puzzle.answer[tapped.length];
}

const COUNT_RANGE: Readonly<Record<SparkTier, readonly [number, number]>> = { 0: [3, 10], 1: [8, 20], 2: [21, 99], 3: [101, 999], 4: [101, 999] };

function countPuzzle(tier: SparkTier, rng: Rng): SparkPuzzle {
  const [lo, hi] = COUNT_RANGE[tier];
  let value = rng.int(lo, hi);
  // En 5.º–6.º, con un cero en medio o al final (405, 760): el valor de posición.
  if (tier === 4) value = rng.int(1, 9) * 100 + (rng.chance(0.5) ? rng.int(1, 9) : rng.int(1, 9) * 10);
  const near = tier <= 1 ? [value + 1, value - 1, value + 2, value - 2] : tier === 2 ? [swapDigits(value), value + 10, value - 10, value + 1] : [swapTensOnes(value), value + 100, value - 100, value + 10, value - 10];
  return { template: 'count', tier, value, answer: value, choices: choicesFor(value, near, tier, rng) };
}

/** Cuentas de tablas (hasta 10 × 10) con dos parejas de factores: 12 = 2 × 6 = 3 × 4. */
const PRODUCTS: readonly (readonly [number, readonly (readonly [number, number])[]])[] = [
  [12, [[2, 6], [3, 4]]],
  [16, [[2, 8], [4, 4]]],
  [18, [[2, 9], [3, 6]]],
  [20, [[2, 10], [4, 5]]],
  [24, [[3, 8], [4, 6]]],
  [30, [[3, 10], [5, 6]]],
  [36, [[4, 9], [6, 6]]],
  [40, [[4, 10], [5, 8]]],
];

function oddPuzzle(tier: SparkTier, rng: Rng): SparkPuzzle {
  let same: SparkStone[];
  let odd: SparkStone;
  if (tier <= 2) {
    const [lo, hi] = tier === 0 ? [3, 7] : tier === 1 ? [6, 10] : [11, 20];
    const v = rng.int(lo, hi);
    const w = v + (tier === 2 ? rng.pick([-2, -1, 1, 2]) : rng.pick([-1, 1]));
    const max = SPARK_MAX[tier];
    const forms = (n: number): SparkStone[] => {
      const out: SparkStone[] = [];
      const minPart = tier === 2 ? 2 : 1;
      for (let a = minPart; a <= n - minPart; a++) out.push({ a, op: '+', b: n - a, value: n });
      if (tier >= 1) for (let k = 1; k <= 9 && n + k <= max; k++) out.push({ a: n + k, op: '−', b: k, value: n });
      return out;
    };
    // Una piedra con el número solo y dos cuentas distintas que dan lo mismo.
    same = [{ a: v, value: v }, ...pickDistinct(forms(v), 2, rng)];
    odd = rng.pick(forms(w));
  } else if (tier === 3) {
    const [v, pairs] = rng.pick(PRODUCTS);
    const [p, q] = [pairs[0] as readonly [number, number], pairs[1] as readonly [number, number]];
    same = [{ a: p[0], op: '×', b: p[1], value: v }, { a: q[0], op: '×', b: q[1], value: v }, { a: v, value: v }];
    // La distinta se parece: un factor cambiado en uno.
    const [a, b] = rng.pick([p, q]);
    const b2 = b + (b >= 10 ? -1 : rng.pick([-1, 1]));
    odd = { a, op: '×', b: b2, value: a * b2 };
  } else {
    const a = rng.int(3, 9);
    const b = rng.int(3, 9);
    const v = a * b;
    const k = rng.int(2, 9);
    const k2 = rng.int(2, 9);
    same = [{ a, op: '×', b, value: v }, { a: v - k, op: '+', b: k, value: v }, { a: v + k2, op: '−', b: k2, value: v }];
    const w = v + rng.pick([-1, 1]);
    odd = rng.chance(0.5) ? { a: w - k2, op: '+', b: k2, value: w } : { a: w + k, op: '−', b: k, value: w };
  }
  const stones = shuffle([...same, odd], rng);
  return { template: 'odd', tier, stones, answer: stones.indexOf(odd) };
}

const SERIES_STEPS: Readonly<Record<SparkTier, readonly number[]>> = {
  0: [1],
  1: [1, 2, 5, -1, -2],
  2: [2, 3, 5, 10, -2, -5, -10],
  3: [4, 6, 25, 50, 100, -10, -25, -100],
  4: [7, 8, 9, 125, 250, -50, -125],
};

function seriesPuzzle(tier: SparkTier, rng: Rng): SparkPuzzle {
  const max = SPARK_MAX[tier];
  const length = 5;
  let numbers: number[];
  let rule: SeriesRule;
  if (tier === 4 && rng.chance(0.3)) {
    rule = { kind: 'double' };
    const start = rng.int(2, 15);
    numbers = Array.from({ length }, (_, i) => start * 2 ** i);
  } else {
    const step = rng.pick(SERIES_STEPS[tier]);
    rule = { kind: 'add', step };
    const span = Math.abs(step) * (length - 1);
    // En los primeros tramos y con saltos de 10 o más, se empieza en un múltiplo del salto (5, 10, 15…).
    const round = tier <= 3 && Math.abs(step) >= 5;
    const unit = round ? Math.abs(step) : 1;
    const lo = step > 0 ? 0 : span;
    const hi = step > 0 ? max - span : max;
    const start = unit * rng.int(Math.ceil(lo / unit), Math.floor(hi / unit));
    numbers = Array.from({ length }, (_, i) => start + step * i);
  }
  // Los pequeños buscan siempre el siguiente; desde 2.º, el hueco puede estar en medio.
  const hole = tier <= 1 ? length - 1 : rng.int(1, length - 1);
  const answer = numbers[hole] as number;
  const step = rule.kind === 'add' ? Math.abs(rule.step) : answer / 2;
  return { template: 'series', tier, numbers, hole, rule, answer, choices: choicesFor(answer, [answer + 1, answer - 1, answer + step, answer - step, answer + 10], tier, rng) };
}

function orderPuzzle(tier: SparkTier, rng: Rng): SparkPuzzle {
  const set = new Set<number>();
  if (tier === 2) {
    // Trampas de posición: 27, 72, 25…
    const a = rng.int(1, 9);
    let b = rng.int(1, 9);
    if (b === a) b = (a % 9) + 1;
    for (const n of [10 * a + b, 10 * b + a, 10 * a + rng.int(0, 9), 10 * rng.int(1, 9) + b]) set.add(n);
  } else if (tier >= 3) {
    // Trampas de posición: 350, 305, 530…
    const a = rng.int(1, 9);
    let b = rng.int(0, 9);
    if (b === a) b = (a + 1) % 10;
    const c = b === 0 ? (a % 9) + 1 : b;
    for (const n of [100 * a + 10 * b, 100 * a + b, 100 * c + 10 * a, 100 * a + 10 * rng.int(0, 9) + rng.int(0, 9)]) set.add(n);
  }
  const [lo, hi] = tier === 0 ? [0, 10] : tier === 1 ? [0, 20] : tier === 2 ? [10, 99] : [100, 999];
  for (const n of [...set]) if (n < lo || n > hi) set.delete(n);
  while (set.size < 4) set.add(rng.int(lo, hi));
  const numbers = shuffle([...set].slice(0, 4), rng);
  return { template: 'order', tier, numbers, answer: [...numbers].sort((x, y) => x - y) };
}

/** Platos por tramo: diferencia mínima y máxima, el plato pequeño como poco y el grande como mucho. Hasta 10, se ven las galletas. */
const PLATES: Readonly<Record<SparkTier, readonly [number, number, number, number]>> = {
  0: [1, 3, 1, 7],
  1: [1, 5, 2, 10],
  2: [3, 30, 10, 90],
  3: [11, 99, 20, 400],
  4: [101, 299, 100, 900],
};

function platesPuzzle(tier: SparkTier, rng: Rng): SparkPuzzle {
  const [diffLo, diffHi, smallLo, bigMax] = PLATES[tier];
  const diff = rng.int(diffLo, diffHi);
  const small = rng.int(smallLo, bigMax - diff);
  const big = small + diff;
  const [left, right] = rng.chance(0.5) ? [big, small] : [small, big];
  return { template: 'plates', tier, left, right, answer: diff, choices: choicesFor(diff, [diff + 1, diff - 1, diff + 10, diff - 10, big], tier, rng) };
}

/** La respuesta y dos opciones cercanas, sin repetir y dentro del tramo, en orden al azar. */
function choicesFor(answer: number, near: readonly number[], tier: SparkTier, rng: Rng): number[] {
  const max = SPARK_MAX[tier];
  const ok = (n: number, out: number[]): boolean => Number.isInteger(n) && n >= 0 && n <= max && !out.includes(n);
  const out = [answer];
  for (const n of near) if (out.length < 3 && ok(n, out)) out.push(n);
  for (let d = 1; out.length < 3; d++) for (const n of [answer + d, answer - d]) if (out.length < 3 && ok(n, out)) out.push(n);
  return shuffle(out, rng);
}

function swapDigits(n: number): number {
  return (n % 10) * 10 + Math.floor(n / 10);
}

/** 345 → 354: cambia decenas y unidades. */
function swapTensOnes(n: number): number {
  const h = Math.floor(n / 100);
  const t = Math.floor(n / 10) % 10;
  const o = n % 10;
  return h * 100 + o * 10 + t;
}

function pickDistinct<T>(items: readonly T[], n: number, rng: Rng): T[] {
  return shuffle([...items], rng).slice(0, n);
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items;
}

function manhattan(a: Point, b: Point): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

// --- Cambio con la abuela Tecla ---

/** Precios en chispitas de los objetos de la abuela Tecla (Fibonacci: 1, 2, 3, 5 y 8). */
export const SPARK_PRICES: readonly number[] = [1, 2, 3, 5, 8];

/** Los objetos que cambia la abuela Tecla, de más barato a más caro. */
export function sparkPieces(): OutfitPiece[] {
  return OUTFIT_PIECES.filter((p) => p.get?.kind === 'sparks').sort((a, b) => sparkPrice(a) - sparkPrice(b));
}

function sparkPrice(piece: OutfitPiece | undefined): number {
  return piece?.get?.kind === 'sparks' ? piece.get.price : 0;
}

/** Chispitas que le quedan: las recogidas menos lo que ya ha cambiado. Nunca menos de 0. */
export function sparkBalance(found: readonly string[], owned: readonly string[]): number {
  const spent = owned.reduce((sum, id) => sum + sparkPrice(getPiece(id)), 0);
  return Math.max(0, found.length - spent);
}

export type ExchangeResult =
  | { readonly ok: true; readonly owned: string[]; readonly left: number }
  | { readonly ok: false; readonly reason: 'not-for-sparks' | 'owned' | 'sparks' };

/** Cambia chispitas por un objeto. No muta nada. Solo los de la abuela Tecla, una vez y con chispitas suficientes. */
export function exchangeSparks(state: WardrobeState, found: readonly string[], id: string): ExchangeResult {
  const piece = getPiece(id);
  if (piece?.get?.kind !== 'sparks') return { ok: false, reason: 'not-for-sparks' };
  if (ownsPiece(piece, state)) return { ok: false, reason: 'owned' };
  const balance = sparkBalance(found, state.owned);
  if (balance < piece.get.price) return { ok: false, reason: 'sparks' };
  return { ok: true, owned: [...state.owned, id], left: balance - piece.get.price };
}

/** Cuántas ha recogido en una región. */
export function sparksFoundIn(found: readonly string[], regionId: string): number {
  return found.filter((id) => id.startsWith(`${regionId}:`)).length;
}

/** Lee la lista guardada de chispitas recogidas: `región:número` de regiones que existen, sin repetir. */
export function parseSparkIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const regions = new Set(REGION_STORIES.map((r) => r.id));
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string' || out.includes(id)) continue;
    const m = /^([a-z0-9-]+):(\d+)$/.exec(id);
    if (!m || !regions.has(m[1] as string) || Number(m[2]) >= sparksIn(m[1] as string)) continue;
    out.push(id);
  }
  return out;
}
