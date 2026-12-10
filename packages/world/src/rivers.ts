import { createRng } from '@kalku/exercises';
import { SIDE_DELTA } from './heights.js';
import { valueNoise } from './noise.js';
import { cheapestRoute } from './route.js';
import type { Point, Rect, RiverSpec, Side, TileKind } from './types.js';

/**
 * El río de una región (#233): se traza de la fuente a la desembocadura con
 * ruido (serpentea), sin pasar por los lugares, lo alto ni los sitios de la
 * historia, y se alarga por el borde natural hasta el final del mapa. Los
 * puentes y el vado se ponen después (`crossings`), cuando ya están los caminos.
 */

/** Lo que necesita `traceRiver` del mapa. */
export interface RiverGuard {
  readonly width: number;
  readonly height: number;
  readonly interior: Rect;
  /** Casillas fijas (piezas, borde): el río no pasa salvo por el agua que ya tienen. */
  readonly locked: Uint8Array;
  /** Altura de cada casilla (sin alturas, todo 0): el río va por lo bajo y lejos del barranco. */
  readonly levels?: Uint8Array;
  /** Sitios con su claro que el río no puede tapar (entrada, enlaces, salidas, sitios de la historia). */
  readonly avoid: readonly Point[];
  readonly avoidRadius: number;
}

/** El río trazado: sus casillas (con su orden de la fuente a la desembocadura) y las del borde. */
export interface TracedRiver {
  /** Casillas del río en la parte de dentro, por orden (el segundo carril va con el mismo número). */
  readonly cells: readonly number[];
  /** Número de orden de cada casilla del río (-1 fuera del río), para medir lo lejos que están dos cruces. */
  readonly order: Int32Array;
  /** Casillas del río en el borde natural (de la fuente y de la desembocadura hacia fuera). */
  readonly outside: readonly number[];
}

/**
 * Traza el río (sin pintarlo). `from` y `to` van en coordenadas del mapa. El
 * segundo carril (río de 2) va al lado de cada casilla, siempre hacia el
 * mismo lado. Devuelve null si no hay por dónde (no debería pasar con datos
 * bien escritos).
 */
export function traceRiver(tiles: readonly TileKind[], spec: RiverSpec, from: Point, to: Point, guard: RiverGuard, seed: number): TracedRiver | null {
  const { width, height, interior, locked, levels } = guard;
  const noise = valueNoise(width, height, 8, 2, createRng(seed ^ 0x3c6ef372));
  const blocked = new Uint8Array(tiles.length);
  const inside = (x: number, y: number): boolean => x >= interior.x && y >= interior.y && x < interior.x + interior.width && y < interior.y + interior.height;
  for (let i = 0; i < tiles.length; i++) {
    const x = i % width;
    const y = (i - x) / width;
    if (!inside(x, y)) blocked[i] = 1;
    else if (locked[i] && tiles[i] !== 'water') blocked[i] = 1;
    else if (levels && (levels[i] ?? 0) > 0) {
      // Lo alto y una casilla alrededor: el río no toca el barranco.
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height) blocked[ny * width + nx] = 1;
        }
      }
    }
  }
  for (const p of guard.avoid) {
    for (let dy = -guard.avoidRadius; dy <= guard.avoidRadius; dy++) {
      for (let dx = -guard.avoidRadius; dx <= guard.avoidRadius; dx++) {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (Math.abs(dx) + Math.abs(dy) <= guard.avoidRadius && nx >= 0 && ny >= 0 && nx < width && ny < height) blocked[ny * width + nx] = 1;
      }
    }
  }
  const start = from.y * width + from.x;
  const goal = to.y * width + to.x;
  blocked[start] = 0;
  blocked[goal] = 0;
  const cost = (i: number): number => {
    if (blocked[i]) return Number.POSITIVE_INFINITY;
    // El foso de una pieza atrae al río (la isla del castillo queda en mitad del río); el ruido lo hace serpentear.
    if (locked[i]) return 0.6;
    return 1 + (noise[i] ?? 0) * 9;
  };
  // Dos puntos de paso, apartados a un lado y al otro de la recta: así el río hace curvas.
  const rng = createRng(seed ^ 0x1f83d9ab);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const bend = Math.max(4, Math.round(length * 0.14));
  const side = rng.chance(0.5) ? 1 : -1;
  const via = [1 / 3, 2 / 3].map((t, k) => {
    const nx = -(to.y - from.y) / (length || 1);
    const ny = (to.x - from.x) / (length || 1);
    const off = (k === 0 ? side : -side) * rng.int(Math.ceil(bend / 2), bend);
    return nearestOpen(Math.round(from.x + (to.x - from.x) * t + nx * off), Math.round(from.y + (to.y - from.y) * t + ny * off), blocked, width, height);
  });
  const stops = [start, ...via.filter((v): v is number => v !== undefined), goal];
  const route: number[] = [];
  for (let k = 0; k + 1 < stops.length; k++) {
    const a = stops[k] as number;
    const b = stops[k + 1] as number;
    const part = cheapestRoute(width, height, a, (i) => i === b, cost);
    if (part === null) return null;
    route.push(...(route.length > 0 ? part.slice(1) : part));
  }
  // Si el río pasa dos veces por la misma casilla (un punto de paso en un rincón), se quita el lazo.
  for (let k = 0; k < route.length; k++) {
    const again = route.lastIndexOf(route[k] as number);
    if (again > k) route.splice(k + 1, again - k);
  }

  const order = new Int32Array(tiles.length).fill(-1);
  const cells: number[] = [];
  const add = (i: number, k: number): void => {
    if (order[i] !== -1) return;
    order[i] = k;
    cells.push(i);
  };
  route.forEach((i, k) => add(i, k));
  if ((spec.width ?? 2) === 2) {
    // El segundo carril, al lado de cada casilla: al este si por ahí baja y al sur si va de lado.
    route.forEach((i, k) => {
      const next = route[k + 1] ?? route[k - 1] ?? i;
      const vertical = Math.abs(next - i) === width;
      const n = vertical ? i + 1 : i + width;
      const x = n % width;
      const y = (n - x) / width;
      if (n < tiles.length && !blocked[n] && inside(x, y) && (!vertical || x > 0)) add(n, k);
    });
  }
  const outside = [...outward(from, interior, width, height), ...outward(to, interior, width, height)];
  return { cells, order, outside };
}

/** La casilla libre más cercana a (x, y), buscando en anillos de hasta 8 casillas. */
function nearestOpen(x: number, y: number, blocked: Uint8Array, width: number, height: number): number | undefined {
  for (let r = 0; r <= 8; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height && !blocked[ny * width + nx]) return ny * width + nx;
      }
    }
  }
  return undefined;
}

/** De una casilla en el borde de la parte de dentro hacia fuera, hasta el final del mapa. */
function outward(p: Point, interior: Rect, width: number, height: number): number[] {
  const side: Side =
    p.y === interior.y ? 'north' : p.y === interior.y + interior.height - 1 ? 'south' : p.x === interior.x ? 'west' : 'east';
  const d = SIDE_DELTA[side];
  const out: number[] = [];
  for (let x = p.x + d.x, y = p.y + d.y; x >= 0 && y >= 0 && x < width && y < height; x += d.x, y += d.y) out.push(y * width + x);
  return out;
}

/** Un cruce posible del río: casillas de agua en línea recta de una orilla a la otra. */
export interface Crossing {
  /** Casillas del río que se cruzan, de una orilla a la otra. */
  readonly cells: readonly number[];
  /** Las dos orillas (casillas de tierra en cada punta). */
  readonly ends: readonly [number, number];
  /** Número de orden en el río (el del medio del cruce). */
  readonly order: number;
}

/**
 * Cruces posibles del río: desde una casilla de tierra que se puede pisar o
 * abrir, en línea recta por el río (1 a 3 casillas) hasta tierra al otro lado.
 * `land(i)` dice si una orilla vale.
 */
export function riverCrossings(river: TracedRiver, width: number, height: number, isRiver: (i: number) => boolean, land: (i: number) => boolean): Crossing[] {
  const out: Crossing[] = [];
  const seen = new Set<string>();
  for (const cell of river.cells) {
    const x = cell % width;
    const y = (cell - x) / width;
    for (const d of [SIDE_DELTA.east, SIDE_DELTA.south]) {
      // Hacia atrás hasta la orilla.
      let bx = x;
      let by = y;
      while (bx - d.x >= 0 && by - d.y >= 0 && isRiver((by - d.y) * width + bx - d.x)) {
        bx -= d.x;
        by -= d.y;
      }
      const a = (by - d.y) * width + bx - d.x;
      if (bx - d.x < 0 || by - d.y < 0 || !land(a)) continue;
      const cells: number[] = [];
      let cx = bx;
      let cy = by;
      while (cx < width && cy < height && isRiver(cy * width + cx) && cells.length <= 3) {
        cells.push(cy * width + cx);
        cx += d.x;
        cy += d.y;
      }
      if (cells.length === 0 || cells.length > 3 || cx >= width || cy >= height) continue;
      const b = cy * width + cx;
      if (!land(b)) continue;
      const key = `${a}:${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const mid = cells[Math.floor(cells.length / 2)] ?? cell;
      out.push({ cells, ends: [a, b], order: river.order[mid] ?? 0 });
    }
  }
  return out.sort((p, q) => p.order - q.order || (p.ends[0] ?? 0) - (q.ends[0] ?? 0));
}
