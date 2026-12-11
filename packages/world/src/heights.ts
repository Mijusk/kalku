import { createRng } from '@kalku/exercises';
import { valueNoise } from './noise.js';
import type { HillSpec, PlacedStairs, Point, Rect, Side, TileKind } from './types.js';

/**
 * Alturas (#234): lo alto de cada altura, el barranco que la rodea y las
 * escaleras. Todo con la semilla de la región.
 *
 * Acta del debate del mapa (apartados 3 y 4) y del Guardián (tema 4 b): en
 * Pradera, una sola colina; cada altura con dos escaleras o más, y desde
 * cualquier casilla de lo alto se ve una escalera en la misma media pantalla
 * (`STAIRS_VIEW`).
 */

/** Cuánto se tuerce el borde de una altura con el ruido, en partes de su radio. */
const HILL_WARP = 0.32;

/** Casillas alrededor de una pieza que tienen la misma altura que ella (así el barranco no la corta). */
const PIECE_MARGIN = 2;

/**
 * Una escalera «se ve» desde una casilla si está a esta distancia o menos en
 * cada eje: media pantalla del juego (la pantalla es de 30 × 17 casillas y la
 * cámara sigue al personaje, así que lo que está a 15 × 8 sale en pantalla).
 */
export const STAIRS_VIEW = { x: 15, y: 8 } as const;

/** Casillas que quedan, como poco, de la altura de abajo entre dos barrancos (una altura dentro de otra). */
const TERRACE = 3;

/** Escaleras que tiene que tener cada altura como mínimo. */
export const MIN_STAIRS = 2;

/** Distancia mínima (en cruz) entre dos escaleras de la misma altura que se ponen a propósito. */
const STAIRS_GAP = 8;

/** La distancia mínima cuando una escalera más es la única forma de dejar algo a la vista. */
const STAIRS_NEAR_GAP = 3;

/** Hacia dónde está cada lado, en casillas. */
export const SIDE_DELTA: Readonly<Record<Side, Point>> = {
  north: { x: 0, y: -1 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
  east: { x: 1, y: 0 },
};

/** Orden en que se prefiere bajar por una escalera: hacia abajo de la pantalla se ve mejor (la cara del barranco). */
const DOWN_ORDER: readonly Side[] = ['south', 'east', 'west', 'north'];

/** Lo que necesita `hillLevels` del mapa. */
export interface HillGuard {
  readonly width: number;
  readonly height: number;
  readonly interior: Rect;
  /** Piezas colocadas (rectángulos y enlace), en coordenadas del mapa. */
  readonly pieces: readonly (Rect & { readonly link: Point })[];
  /** Casillas que se quedan en lo bajo con su claro (la entrada, las salidas). */
  readonly low: readonly Point[];
  /** Radio del claro de `low`. */
  readonly lowRadius: number;
  /** Sitios de la historia: ni ellos ni sus vecinas cambian de altura (así no caen en el barranco). */
  readonly spots?: readonly Point[];
}

/**
 * Altura de cada casilla y a qué altura pertenece (`hillOf`, -1 en lo bajo).
 * Cada altura es una mancha alrededor de su centro (en coordenadas del mapa),
 * con el borde torcido por ruido. Las piezas y su alrededor se quedan enteras
 * a la altura de su enlace; la entrada y las salidas, en lo bajo. Luego se
 * alisa para que no queden picos de una casilla.
 */
export function hillLevels(
  hills: readonly HillSpec[],
  centers: readonly Point[],
  guard: HillGuard,
  seed: number,
): { levels: Uint8Array; hillOf: Int8Array } {
  const { width, height, interior } = guard;
  const levels = new Uint8Array(width * height);
  const hillOf = new Int8Array(width * height).fill(-1);
  /** La altura de debajo de cada casilla (para bajar un escalón si la de encima queda demasiado justa). */
  const below = new Int8Array(width * height).fill(-1);
  const rng = createRng(seed ^ 0x68f1d3a7);
  hills.forEach((hill, k) => {
    const noise = valueNoise(width, height, 6, 2, createRng(rng.int(0, 0xffffffff)));
    const c = centers[k] ?? hill.center;
    const x0 = Math.max(interior.x + 1, Math.floor(c.x - hill.radius.x * (1 + HILL_WARP)));
    const x1 = Math.min(interior.x + interior.width - 2, Math.ceil(c.x + hill.radius.x * (1 + HILL_WARP)));
    const y0 = Math.max(interior.y + 1, Math.floor(c.y - hill.radius.y * (1 + HILL_WARP)));
    const y1 = Math.min(interior.y + interior.height - 2, Math.ceil(c.y + hill.radius.y * (1 + HILL_WARP)));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * width + x;
        const d = ((x - c.x) / hill.radius.x) ** 2 + ((y - c.y) / hill.radius.y) ** 2;
        const limit = 1 + ((noise[i] ?? 0.5) - 0.5) * 2 * HILL_WARP;
        if (d < limit) {
          levels[i] = (levels[i] ?? 0) + 1;
          below[i] = hillOf[i] ?? -1;
          hillOf[i] = k;
        }
      }
    }
  });

  // Una altura dentro de otra (los Montes, #240): entre los dos barrancos quedan al menos
  // `TERRACE` casillas de la de abajo, para que no salgan pasillos de una casilla entre barrancos.
  if (hills.length > 1) {
    const before = Uint8Array.from(levels);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const l = before[i] ?? 0;
        if (l < 2) continue;
        let tight = false;
        for (let dy = -TERRACE; dy <= TERRACE && !tight; dy++) {
          for (let dx = -TERRACE; dx <= TERRACE; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height || (before[ny * width + nx] ?? 0) < l - 1) {
              tight = true;
              break;
            }
          }
        }
        if (tight) {
          levels[i] = l - 1;
          hillOf[i] = below[i] ?? -1;
        }
      }
    }
  }

  // Se alisa: sin picos de una casilla ni entrantes de una casilla.
  for (let round = 0; round < 2; round++) {
    const before = Uint8Array.from(levels);
    for (let y = interior.y + 1; y < interior.y + interior.height - 1; y++) {
      for (let x = interior.x + 1; x < interior.x + interior.width - 1; x++) {
        const i = y * width + x;
        const l = before[i] ?? 0;
        const around = [before[i - width], before[i + width], before[i - 1], before[i + 1]];
        const higher = around.filter((v) => (v ?? 0) > l).length;
        const same = around.filter((v) => v === l).length;
        if (l > 0 && same <= 1) {
          levels[i] = l - 1;
          if (levels[i] === 0) hillOf[i] = -1;
        } else if (higher >= 3) {
          levels[i] = l + 1;
          hillOf[i] = neighborHill(hillOf, i, width);
        }
      }
    }
  }

  // Las piezas, enteras a la altura de su enlace; la entrada y las salidas, abajo.
  const pin = (r: Rect, level: number, hill: number): void => {
    for (let y = Math.max(0, r.y); y < Math.min(height, r.y + r.height); y++) {
      for (let x = Math.max(0, r.x); x < Math.min(width, r.x + r.width); x++) {
        levels[y * width + x] = level;
        hillOf[y * width + x] = level > 0 ? hill : -1;
      }
    }
  };
  const pieceLevels = guard.pieces.map((p) => {
    const i = p.link.y * width + p.link.x;
    return { level: levels[i] ?? 0, hill: hillOf[i] ?? -1 };
  });
  guard.pieces.forEach((p, k) => {
    const { level, hill } = pieceLevels[k] ?? { level: 0, hill: -1 };
    pin({ x: p.x - PIECE_MARGIN, y: p.y - PIECE_MARGIN, width: p.width + 2 * PIECE_MARGIN, height: p.height + 2 * PIECE_MARGIN }, level, hill);
  });
  guard.pieces.forEach((p, k) => {
    const { level, hill } = pieceLevels[k] ?? { level: 0, hill: -1 };
    pin(p, level, hill);
  });
  for (const p of guard.spots ?? []) {
    const i = p.y * width + p.x;
    pin({ x: p.x - 1, y: p.y - 1, width: 3, height: 3 }, levels[i] ?? 0, hillOf[i] ?? -1);
  }
  for (const p of guard.low) {
    const r = guard.lowRadius + 1;
    pin({ x: p.x - r, y: p.y - r, width: 2 * r + 1, height: 2 * r + 1 }, 0, -1);
  }
  return { levels, hillOf };
}

/** La altura de alguna vecina en cruz (para una casilla que sube al alisar). */
function neighborHill(hillOf: Int8Array, i: number, width: number): number {
  for (const n of [i - width, i + width, i - 1, i + 1]) if ((hillOf[n] ?? -1) >= 0) return hillOf[n] ?? -1;
  return -1;
}

/** true si alguna vecina en cruz de `i` está más baja. */
export function hasLowerNeighbor(levels: ArrayLike<number>, i: number, width: number, height: number): boolean {
  const x = i % width;
  const y = (i - x) / width;
  const l = levels[i] ?? 0;
  return (
    (y > 0 && (levels[i - width] ?? 0) < l) ||
    (y < height - 1 && (levels[i + width] ?? 0) < l) ||
    (x > 0 && (levels[i - 1] ?? 0) < l) ||
    (x < width - 1 && (levels[i + 1] ?? 0) < l)
  );
}

/**
 * Pone el barranco: cada casilla alta con una vecina más baja (en cruz) es
 * barranco y no se pisa (salvo las de las piezas, que no se tocan). Donde lo
 * bajo queda hacia abajo de la pantalla, la cara se ve entera: también es
 * barranco la casilla de debajo (el pie), así la pared mide dos casillas y se
 * lee «esto está más alto» (acta del Guardián, tema 4 b). En lo alto no queda
 * agua suelta: se vuelve hierba. `keepFree` son casillas que se tienen que
 * poder pisar (sitios de la historia, enlaces): ahí no se pone el pie.
 * Cambia `tiles`; devuelve las casillas del barranco (1).
 */
export function paintCliffs(tiles: TileKind[], levels: Uint8Array, locked: Uint8Array, width: number, height: number, keepFree?: Uint8Array): Uint8Array {
  const cliff = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) {
    if (locked[i] || (levels[i] ?? 0) === 0) continue;
    if (hasLowerNeighbor(levels, i, width, height)) {
      tiles[i] = 'cliff';
      cliff[i] = 1;
    } else if (tiles[i] === 'water') tiles[i] = 'grass';
  }
  for (let i = 0; i < tiles.length - width; i++) {
    const foot = i + width;
    if (!cliff[i] || cliff[foot] || locked[foot] || keepFree?.[foot] || (levels[foot] ?? 0) >= (levels[i] ?? 0)) continue;
    tiles[foot] = 'cliff';
    cliff[foot] = 2;
  }
  return cliff;
}

/** true si `i` es el pie de un barranco: barranco con lo alto justo encima. */
export function isCliffFoot(tiles: readonly TileKind[], levels: ArrayLike<number>, i: number, width: number): boolean {
  const above = i - width;
  return above >= 0 && (tiles[i] === 'cliff' || tiles[i] === 'stairs') && (levels[above] ?? 0) > (levels[i] ?? 0);
}

/** Hacia dónde se baja por una escalera en `i`: el lado más bajo (en el orden preferido). */
export function stairsDown(levels: ArrayLike<number>, i: number, width: number, height: number, from?: number): Side {
  const x = i % width;
  const y = (i - x) / width;
  const l = levels[i] ?? 0;
  const lowerAt = (side: Side): boolean => {
    const d = SIDE_DELTA[side];
    const nx = x + d.x;
    const ny = y + d.y;
    return nx >= 0 && ny >= 0 && nx < width && ny < height && (levels[ny * width + nx] ?? 0) < l;
  };
  if (from !== undefined) {
    const fx = from % width;
    const fy = (from - fx) / width;
    const side = DOWN_ORDER.find((s) => SIDE_DELTA[s].x === fx - x && SIDE_DELTA[s].y === fy - y);
    if (side && lowerAt(side)) return side;
  }
  return DOWN_ORDER.find(lowerAt) ?? 'south';
}

/** Lo que necesita `addStairs` del mapa. */
export interface StairsGuard {
  readonly width: number;
  readonly height: number;
  readonly levels: Uint8Array;
  readonly hillOf: Int8Array;
  /** Casillas que no se tocan (piezas, borde, río…). */
  readonly fixed: Uint8Array;
  readonly hills: readonly HillSpec[];
  /** Si una escalera vale: sus dos extremos se pueden unir al camino (sin poner un puente sin querer). */
  readonly accept?: (stairs: { readonly cells: readonly number[]; readonly low: number; readonly high: number }) => boolean;
}

/**
 * Escaleras que faltan (#234): en cada altura, hasta que tenga `MIN_STAIRS`
 * y desde cualquier casilla de lo alto se vea una (`STAIRS_VIEW`). Las que ya
 * hay son las que han abierto los caminos al cruzar el barranco (en `stairs`).
 * Una escalera nueva va recta: lo bajo a un lado y lo alto al otro, y deja
 * pisables las dos casillas de sus puntas. Cambia `tiles` y `stairs`;
 * devuelve las escaleras nuevas, con sus dos puntas (para unirlas al camino).
 */
export function addStairs(tiles: TileKind[], stairs: PlacedStairs[], guard: StairsGuard): { cells: number[]; low: number; high: number }[] {
  const { width, height, levels, hillOf, fixed } = guard;
  const added: { cells: number[]; low: number; high: number }[] = [];
  guard.hills.forEach((hill, k) => {
    const top: number[] = [];
    const candidates: { cells: number[]; low: number; high: number; down: Side; score: number }[] = [];
    for (let i = 0; i < tiles.length; i++) {
      if (hillOf[i] !== k) continue;
      if (tiles[i] !== 'cliff') {
        if (tiles[i] !== 'stairs') top.push(i);
        continue;
      }
      if (fixed[i] || !hasLowerNeighbor(levels, i, width, height)) continue;
      const x = i % width;
      const y = (i - x) / width;
      DOWN_ORDER.forEach((side, rank) => {
        const d = SIDE_DELTA[side];
        const hx = x - d.x;
        const hy = y - d.y;
        if (hx < 0 || hy < 0 || hx >= width || hy >= height) return;
        const high = hy * width + hx;
        // Bajando: el borde de arriba y, si lo hay, su pie; luego, lo bajo.
        const cells = [i];
        let lx = x + d.x;
        let ly = y + d.y;
        while (side === 'south' && lx >= 0 && ly >= 0 && lx < width && ly < height && tiles[ly * width + lx] === 'cliff' && cells.length < 2) {
          cells.push(ly * width + lx);
          lx += d.x;
          ly += d.y;
        }
        if (lx < 0 || ly < 0 || lx >= width || ly >= height) return;
        const low = ly * width + lx;
        if (cells.some((c) => fixed[c]) || fixed[low] || fixed[high]) return;
        if (tiles[low] === 'cliff' || tiles[high] === 'cliff' || tiles[high] === 'stairs' || tiles[low] === 'stairs') return;
        // Una escalera que acaba en el agua sería un puente sin querer.
        if (tiles[low] === 'water' || tiles[high] === 'water') return;
        if ((levels[low] ?? 0) >= (levels[i] ?? 0) || levels[high] !== levels[i] || hillOf[high] !== k) return;
        candidates.push({ cells, low, high, down: side, score: rank });
      });
    }
    // Solo cuenta lo alto desde lo que se ve el borde (un barranco de esta altura por el que se baja):
    // en el medio de una altura grande (los Montes) no se ve ningún barranco, como en lo llano.
    const isEdge = (i: number): boolean => hillOf[i] === k && tiles[i] === 'cliff' && hasLowerNeighbor(levels, i, width, height);
    const sees = edgeInView(top, isEdge, width, height, tiles.length);
    // Y desde el propio borde (asomado al barranco) también se ve una escalera.
    const edges: number[] = [];
    for (let i = 0; i < tiles.length; i++) if (isEdge(i)) edges.push(i);
    top.splice(0, top.length, ...top.filter((t) => sees[t] === 1), ...edges);
    const own = (): Point[] => stairs.filter((s) => s.hill === hill.id).map((s) => s.at);
    const covered = (t: number, list: readonly Point[]): boolean => {
      const tx = t % width;
      const ty = (t - tx) / width;
      return list.some((s) => Math.abs(s.x - tx) <= STAIRS_VIEW.x && Math.abs(s.y - ty) <= STAIRS_VIEW.y);
    };
    const refused = new Set<(typeof candidates)[number]>();
    for (let guardRounds = 0; guardRounds < 200; guardRounds++) {
      const placed = own();
      const uncovered = top.filter((t) => !covered(t, placed));
      if (uncovered.length === 0 && placed.length >= MIN_STAIRS) break;
      const pick = (minGap: number): { best: (typeof candidates)[number] | undefined; bestScore: number } => {
        let best: (typeof candidates)[number] | undefined;
        let bestScore = Number.NEGATIVE_INFINITY;
        for (const c of candidates) {
          if (refused.has(c) || c.cells.some((cell) => tiles[cell] !== 'cliff')) continue;
          const at = c.cells[0] ?? 0;
          const cx = at % width;
          const cy = (at - cx) / width;
          const gap = placed.length === 0 ? 99 : Math.min(...placed.map((s) => Math.abs(s.x - cx) + Math.abs(s.y - cy)));
          if (gap < minGap) continue;
          const gain = uncovered.filter((t) => Math.abs((t % width) - cx) <= STAIRS_VIEW.x && Math.abs(Math.floor(t / width) - cy) <= STAIRS_VIEW.y).length;
          // Primero lo que más casillas de lo alto deja a la vista; luego, lo más lejos de las otras; mejor hacia abajo.
          const score = gain * 100 + Math.min(gap, 60) - c.score * 3;
          if (score > bestScore) {
            bestScore = score;
            best = c;
          }
        }
        return { best, bestScore };
      };
      let { best, bestScore } = pick(STAIRS_GAP);
      // Si lo que queda sin ver solo se cubre con una escalera más cerca de otra, se pone igual (sin pegarla).
      if (uncovered.length > 0 && bestScore < 100) {
        const near = pick(STAIRS_NEAR_GAP);
        if (near.bestScore >= 100) ({ best, bestScore } = near);
      }
      // Si ya tiene las que pide y ninguna escalera más deja algo nuevo a la vista, no se ponen más.
      if (!best || (bestScore < 100 && placed.length >= MIN_STAIRS)) break;
      if (guard.accept && !guard.accept(best)) {
        refused.add(best);
        continue;
      }
      for (const cell of best.cells) {
        tiles[cell] = 'stairs';
        stairs.push({ hill: hill.id, at: { x: cell % width, y: Math.floor(cell / width) }, down: best.down });
      }
      for (const end of [best.low, best.high]) {
        const kind = tiles[end];
        if (kind !== 'path' && kind !== 'grass' && kind !== 'tallGrass' && kind !== 'flowers') tiles[end] = 'grass';
      }
      added.push({ cells: best.cells, low: best.low, high: best.high });
    }
  });
  return added;
}

/**
 * Casillas de `cells` desde las que se ve (en `STAIRS_VIEW`) alguna casilla
 * que cumple `isEdge`: 1 si se ve. Con sumas por rectángulos, sin recorrer
 * todo el barranco por cada casilla.
 */
export function edgeInView(cells: readonly number[], isEdge: (i: number) => boolean, width: number, height: number, size: number): Uint8Array {
  const sum = new Int32Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += isEdge(y * width + x) ? 1 : 0;
      sum[(y + 1) * (width + 1) + x + 1] = (sum[y * (width + 1) + x + 1] ?? 0) + row;
    }
  }
  const out = new Uint8Array(size);
  for (const i of cells) {
    const x = i % width;
    const y = (i - x) / width;
    const x0 = Math.max(0, x - STAIRS_VIEW.x);
    const x1 = Math.min(width, x + STAIRS_VIEW.x + 1);
    const y0 = Math.max(0, y - STAIRS_VIEW.y);
    const y1 = Math.min(height, y + STAIRS_VIEW.y + 1);
    const n = (sum[y1 * (width + 1) + x1] ?? 0) - (sum[y0 * (width + 1) + x1] ?? 0) - (sum[y1 * (width + 1) + x0] ?? 0) + (sum[y0 * (width + 1) + x0] ?? 0);
    if (n > 0) out[i] = 1;
  }
  return out;
}
