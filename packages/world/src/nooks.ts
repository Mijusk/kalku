import { BORDER_SOLID, borderRing } from './border.js';
import { neighbors } from './terrain.js';
import type { NookKind, NookSpec, PlacedNook, Point, TileKind } from './types.js';

/**
 * Rincones (#254; debate del pulido del mapa): donde el mapa grande se quedaba
 * en un bloque de bosque macizo o en hierba sin caminos, un claro pequeño al
 * final de un sendero corto. En el claro hay algo que mirar (una charca o un
 * prado de flores) y `@kalku/content` pone siempre una chispita (algo que
 * hacer). El sendero sale del camino más cercano y no lleva a ningún otro
 * sitio: no acorta nada ni alarga ningún tramo de la historia.
 */

/** Radio del claro: 5 × 5 sin las cuatro esquinas (que se quedan como estaban, para que se vea redondo). */
const NOOK_RADIUS = 2;

/** Lo lejos que puede quedar el claro del sitio que piden los datos (en cruz). */
const NOOK_NEAR = 12;

/** Casillas de sendero como mucho: con el claro, menos de 4 s andando desde el camino. */
export const NOOK_TRAIL_MAX = 24;

/** Lo que cuesta al sendero cruzar un árbol o una roca (prefiere la hierba, pero abre paso si hace falta). */
const THICKET_COST = 2;

/** Lo que necesita `placeNook` del mapa ya hecho. */
export interface NookGuard {
  readonly width: number;
  readonly height: number;
  /** Casillas que no se tocan (piezas, borde, río, barrancos, atajos, secretos escondidos y sitios de la historia). */
  readonly fixed: Uint8Array;
  /** Las piezas y el borde: lo único que no se limpia aunque quede un árbol suelto al lado. */
  readonly locked: Uint8Array;
  readonly levels?: ArrayLike<number>;
}

/** De qué puede estar hecho lo que se talla (claro y sendero). */
function carvable(kind: TileKind | undefined): boolean {
  return kind === 'tree' || kind === 'rock' || kind === 'grass' || kind === 'tallGrass' || kind === 'flowers';
}

/**
 * Coloca un rincón lo más cerca posible de `near` (casillas del mapa) y lo
 * talla en `tiles`: el claro, su charca o sus flores y el sendero hasta el
 * camino. Devuelve undefined si no cabe en ningún sitio.
 */
export function placeNook(tiles: TileKind[], spec: NookSpec, near: Point, guard: NookGuard): PlacedNook | undefined {
  const { width, height, fixed, levels } = guard;
  const level = (i: number): number => levels?.[i] ?? 0;
  const field = trailField(tiles, guard);
  const inBox = (dx: number, dy: number): boolean => !(Math.abs(dx) === NOOK_RADIUS && Math.abs(dy) === NOOK_RADIUS);

  // Sitios donde cabe el claro, del más cercano a `near` al más lejano (en empate, el primero en el mapa).
  const candidates: { center: number; score: number }[] = [];
  for (let y = near.y - NOOK_NEAR; y <= near.y + NOOK_NEAR; y++) {
    for (let x = near.x - NOOK_NEAR; x <= near.x + NOOK_NEAR; x++) {
      const score = Math.abs(x - near.x) + Math.abs(y - near.y);
      if (score > NOOK_NEAR) continue;
      if (x - NOOK_RADIUS < 0 || y - NOOK_RADIUS < 0 || x + NOOK_RADIUS >= width || y + NOOK_RADIUS >= height) continue;
      if (borderRing(x - NOOK_RADIUS, y - NOOK_RADIUS, width, height) < BORDER_SOLID || borderRing(x + NOOK_RADIUS, y + NOOK_RADIUS, width, height) < BORDER_SOLID) continue;
      const center = y * width + x;
      if ((field.dist[center] ?? -1) < 0) continue;
      let ok = true;
      for (let dy = -NOOK_RADIUS; dy <= NOOK_RADIUS && ok; dy++) {
        for (let dx = -NOOK_RADIUS; dx <= NOOK_RADIUS; dx++) {
          if (!inBox(dx, dy)) continue;
          const i = (y + dy) * width + x + dx;
          if (fixed[i] || !carvable(tiles[i]) || level(i) !== level(center)) {
            ok = false;
            break;
          }
        }
      }
      if (ok) candidates.push({ center, score });
    }
  }
  candidates.sort((a, b) => a.score - b.score || a.center - b.center);

  for (const { center } of candidates) {
    const cx = center % width;
    const cy = (center - cx) / width;
    const box = new Set<number>();
    for (let dy = -NOOK_RADIUS; dy <= NOOK_RADIUS; dy++) {
      for (let dx = -NOOK_RADIUS; dx <= NOOK_RADIUS; dx++) if (inBox(dx, dy)) box.add((cy + dy) * width + cx + dx);
    }
    // El sendero: del claro al camino más cercano, siguiendo el campo de distancias.
    const trail: number[] = [];
    for (let i = field.next[center] ?? -1; i >= 0 && tiles[i] !== 'path'; i = field.next[i] ?? -1) {
      if (!box.has(i)) trail.push(i);
    }
    if (trail.length > NOOK_TRAIL_MAX) continue;
    return carve(tiles, spec, center, box, trail, guard);
  }
  return undefined;
}

/** Talla el claro (con su charca o sus flores) y el sendero, y devuelve el rincón colocado. */
function carve(tiles: TileKind[], spec: NookSpec, center: number, box: ReadonlySet<number>, trail: number[], guard: NookGuard): PlacedNook {
  const { width, height, locked } = guard;
  const cx = center % width;
  const cy = (center - cx) / width;
  // Por dónde entra el sendero al claro: la charca va al otro lado, para que se vea al llegar.
  const entry = trail[0] ?? center;
  const sx = Math.sign((entry % width) - cx) || 1;
  const sy = Math.sign(Math.floor(entry / width) - cy) || 1;
  const pond = new Set<number>();
  if (spec.kind === 'pond') {
    for (const dy of [0, -sy]) for (const dx of [0, -sx]) pond.add((cy + dy) * width + cx + dx);
  }
  // El corro: cuatro piedras alrededor del centro (donde va la chispita), con un paso entre cada dos.
  const stones = new Set<number>(spec.kind === 'stones' ? STONE_RING.map(([dx, dy]) => (cy + dy) * width + cx + dx) : []);
  for (const i of box) tiles[i] = pond.has(i) ? 'water' : stones.has(i) ? 'rock' : flowerAt(spec.kind, i, center, width) ? 'flowers' : 'grass';
  for (const i of trail) tiles[i] = 'path';
  // Abrir el claro puede dejar algún árbol o roca suelto al lado: vuelve a hierba (como en los secretos).
  for (const c of [...box, ...trail]) {
    for (const n of neighbors(c, width, height)) {
      const kind = tiles[n];
      if (locked[n] || box.has(n) || (kind !== 'tree' && kind !== 'rock')) continue;
      if (!neighbors(n, width, height).some((m) => tiles[m] === kind)) tiles[n] = 'grass';
    }
  }
  const toPoint = (i: number): Point => ({ x: i % width, y: Math.floor(i / width) });
  return {
    id: spec.id,
    kind: spec.kind,
    center: toPoint(center),
    cells: [...box].filter((i) => !pond.has(i) && !stones.has(i)).sort((a, b) => a - b).map(toPoint),
    trail: trail.reverse().map(toPoint),
  };
}

/** Las piedras del corro (`stones`): en las cuatro esquinas del centro; todo el claro sigue unido por la cruz del medio. */
const STONE_RING: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

/** Flores: en el prado, todo menos el centro (donde va la chispita); junto a la charca, el anillo de fuera. */
function flowerAt(kind: NookKind, i: number, center: number, width: number): boolean {
  const dx = Math.abs((i % width) - (center % width));
  const dy = Math.abs(Math.floor(i / width) - Math.floor(center / width));
  if (kind === 'meadow') return dx + dy >= 1 && (dx + dy) % 2 === 1;
  // En el corro, flores en el anillo de fuera; la cruz del medio, de hierba.
  if (kind === 'stones') return dx === NOOK_RADIUS || dy === NOOK_RADIUS;
  return dx === NOOK_RADIUS || dy === NOOK_RADIUS;
}

/**
 * Distancia de cada casilla al camino (por lo que se puede tallar, sin cambiar
 * de altura) y, para cada una, el paso siguiente hacia él. Solo hasta
 * `NOOK_TRAIL_MAX` casillas (más el claro): lo de más lejos queda en -1.
 */
function trailField(tiles: readonly TileKind[], guard: NookGuard): { dist: Int32Array; next: Int32Array } {
  const { width, height, fixed, levels } = guard;
  const total = width * height;
  const dist = new Int32Array(total).fill(-1);
  const next = new Int32Array(total).fill(-1);
  const limit = (NOOK_TRAIL_MAX + NOOK_RADIUS + 1) * THICKET_COST;
  // Cola por cubos (los pasos cuestan 1 o 2): cada casilla sale en orden de coste.
  const buckets: number[][] = Array.from({ length: limit + 1 }, () => []);
  for (let i = 0; i < total; i++) {
    if (tiles[i] === 'path' && !fixed[i]) {
      dist[i] = 0;
      buckets[0]?.push(i);
    }
  }
  for (let cost = 0; cost <= limit; cost++) {
    const bucket = buckets[cost] ?? [];
    for (let k = 0; k < bucket.length; k++) {
      const i = bucket[k] as number;
      if (dist[i] !== cost) continue;
      for (const n of neighbors(i, width, height)) {
        if (fixed[n] || !carvable(tiles[n]) || (levels?.[n] ?? 0) !== (levels?.[i] ?? 0)) continue;
        // Nunca por los anillos de fuera del borde, que no se pisan (#229).
        if (borderRing(n % width, Math.floor(n / width), width, height) < BORDER_SOLID) continue;
        const step = tiles[n] === 'tree' || tiles[n] === 'rock' ? THICKET_COST : 1;
        const d = cost + step;
        const known = dist[n] ?? -1;
        if (d > limit || (known >= 0 && known <= d)) continue;
        dist[n] = d;
        next[n] = i;
        buckets[d]?.push(n);
      }
    }
  }
  return { dist, next };
}
