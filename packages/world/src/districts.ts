import { createRng } from '@kalku/exercises';
import { clampInto } from './border.js';
import { valueNoise } from './noise.js';
import { sortByNoiseDesc } from './terrain.js';
import { isWalkable } from './pieces.js';
import type { DistrictSpec, Point, Rect, TileKind } from './types.js';

/** Cuánto se tuercen los bordes entre barrios, en casillas. */
const WARP = 7;

/**
 * Barrio de cada casilla (#232): el del centro más cercano, mirando desde un
 * punto movido con ruido para que la raya entre barrios no salga recta. Las
 * casillas del borde van con el barrio de la casilla de dentro más cercana.
 * `centers` va en coordenadas del mapa.
 */
export function assignDistricts(
  width: number,
  height: number,
  interior: Rect,
  districts: readonly DistrictSpec[],
  centers: readonly Point[],
  seed: number,
): number[] {
  const rng = createRng(seed ^ 0x5bd1e995);
  const warpX = valueNoise(width, height, 9, 2, createRng(rng.int(0, 0xffffffff)));
  const warpY = valueNoise(width, height, 9, 2, createRng(rng.int(0, 0xffffffff)));
  const out = new Array<number>(width * height).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = clampInto(interior, { x, y });
      const j = p.y * width + p.x;
      const wx = p.x + ((warpX[j] ?? 0.5) - 0.5) * 2 * WARP;
      const wy = p.y + ((warpY[j] ?? 0.5) - 0.5) * 2 * WARP;
      let best = 0;
      let bestD = Number.POSITIVE_INFINITY;
      districts.forEach((d, k) => {
        const c = centers[k] ?? p;
        const dist = Math.hypot(wx - c.x, wy - c.y) / (d.size ?? 1);
        if (dist < bestD) {
          bestD = dist;
          best = k;
        }
      });
      out[y * width + x] = best;
    }
  }
  return out;
}

/** Lo que necesita la mezcla de cada barrio para no estropear el mapa. */
export interface MixGuard {
  readonly width: number;
  readonly height: number;
  readonly interior: Rect;
  /** Casillas fijas (piezas, borde, salidas, río, barranco): no se tocan. */
  readonly locked: Uint8Array;
  /** Las piezas (y el borde): a su lado no se espesa. Sin él, todo lo de `locked`. */
  readonly pieces?: Uint8Array;
  /** La entrada: a su alrededor no se espesa. */
  readonly entrance: Point;
  /** Sitios de la historia (`RegionSpec.keep`): ni ellos ni sus vecinas se espesan. */
  readonly keep: readonly Point[];
  /** Casillas que no se espesan por otra razón (el camino más corto entre lugares, ver `shortestWalks`). */
  readonly protect?: Uint8Array;
}

/** Distancia (en casillas, contando diagonales) a la que el bosque o las rocas nuevos se quedan del camino. */
export const DENSE_PATH_MARGIN = 2;

/**
 * Mezcla de cada barrio (#232): cambia lo que se pisa entre hierba, hierba
 * alta y flores según el barrio, y espesa con árboles o rocas hasta la parte
 * que no se pisa que pide el barrio, siempre lejos del camino, de los lugares
 * y de la entrada (así no se tapa nada de la historia). Cambia `tiles`.
 */
export function applyDistrictMix(
  tiles: TileKind[],
  districtOf: readonly number[],
  districts: readonly DistrictSpec[],
  guard: MixGuard,
  seed: number,
): void {
  const { width, height, interior, locked, entrance, keep } = guard;
  const rng = createRng(seed ^ 0x1b873593);
  const tallNoise = valueNoise(width, height, 5, 2, createRng(rng.int(0, 0xffffffff)));
  const flowerNoise = valueNoise(width, height, 3, 2, createRng(rng.int(0, 0xffffffff)));
  const denseNoise = valueNoise(width, height, 5, 3, createRng(rng.int(0, 0xffffffff)));
  const inside = (i: number): boolean => {
    const x = i % width;
    const y = (i - x) / width;
    return x >= interior.x && y >= interior.y && x < interior.x + interior.width && y < interior.y + interior.height;
  };
  const nearPath = pathDistanceAtMost(tiles, width, height, DENSE_PATH_MARGIN);
  const nearPiece = new Uint8Array(tiles.length);
  // Al lado de una pieza (y de los sitios de la historia) no se espesa: ahí viven personajes, carteles y luces.
  const pieces = guard.pieces ?? locked;
  for (let i = 0; i < tiles.length; i++) {
    if (!pieces[i] || !inside(i)) continue;
    const x = i % width;
    const y = (i - x) / width;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) nearPiece[ny * width + nx] = 1;
      }
    }
  }

  for (const p of keep) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = p.x + dx;
        const ny = p.y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) nearPiece[ny * width + nx] = 1;
      }
    }
  }

  districts.forEach((district, k) => {
    const cells: number[] = [];
    for (let i = 0; i < tiles.length; i++) if (districtOf[i] === k && inside(i)) cells.push(i);
    if (cells.length === 0) return;

    // 1. Espesar: árboles o rocas en la hierba lejos del camino, por orden de ruido (salen manchas).
    const blocked = cells.filter((i) => !isWalkable(tiles[i])).length;
    let need = Math.round(district.blocked * cells.length) - blocked;
    if (need > 0) {
      const candidates = cells.filter((i) => {
        if (locked[i] || nearPath[i] || nearPiece[i] || guard.protect?.[i] || !isWalkable(tiles[i]) || tiles[i] === 'path') return false;
        const x = i % width;
        const y = (i - x) / width;
        if (Math.abs(x - entrance.x) + Math.abs(y - entrance.y) <= 5) return false;
        // Huertos: filas de árboles con pasillos entre ellas.
        if (district.pattern === 'rows' && (x - interior.x) % 3 !== 1) return false;
        return true;
      });
      for (const i of sortByNoiseDesc(candidates, denseNoise)) {
        if (need <= 0) break;
        tiles[i] = district.dense;
        need--;
      }
    }

    // 2. Lo que se pisa (sin el camino ni las piezas): hierba alta y flores en su parte, por orden de ruido.
    const ground = cells.filter((i) => !locked[i] && (tiles[i] === 'grass' || tiles[i] === 'tallGrass' || tiles[i] === 'flowers'));
    // Junto al camino queda un borde de hierba baja: ahí no salen criaturas y se ve lo que hay en el suelo.
    const verge = (i: number): boolean => {
      const x = i % width;
      return tiles[i - width] === 'path' || tiles[i + width] === 'path' || (x > 0 && tiles[i - 1] === 'path') || (x < width - 1 && tiles[i + 1] === 'path');
    };
    const byTall = sortByNoiseDesc(ground.filter((i) => !verge(i)), tallNoise);
    const tall = Math.min(byTall.length, Math.round(district.tallGrass * ground.length));
    const tallSet = new Set(byTall.subarray(0, tall));
    const rest = sortByNoiseDesc(ground.filter((i) => !tallSet.has(i)), flowerNoise);
    const flowers = Math.round(district.flowers * ground.length);
    for (const i of ground) tiles[i] = tallSet.has(i) ? 'tallGrass' : 'grass';
    for (const i of rest.subarray(0, flowers)) tiles[i] = 'flowers';
  });
}

/** 1 en las casillas a `margin` o menos (contando diagonales) de una casilla de camino. */
function pathDistanceAtMost(tiles: readonly TileKind[], width: number, height: number, margin: number): Uint8Array {
  const near = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] !== 'path') continue;
    const x = i % width;
    const y = (i - x) / width;
    for (let dy = -margin; dy <= margin; dy++) {
      for (let dx = -margin; dx <= margin; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) near[ny * width + nx] = 1;
      }
    }
  }
  return near;
}

/**
 * Casillas de un camino más corto andando (en cruz, por lo que se pisa y por
 * las puertas) entre cada pareja de `stops`. Si no se espesan, lo que se anda
 * entre dos lugares no crece al espesar los barrios (la regla de #205).
 */
export function shortestWalks(tiles: readonly TileKind[], width: number, height: number, stops: readonly Point[]): Uint8Array {
  const marked = new Uint8Array(tiles.length);
  const parent = new Int32Array(tiles.length);
  const queue = new Int32Array(tiles.length);
  const passable = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) passable[i] = isWalkable(tiles[i]) || tiles[i] === 'gate' ? 1 : 0;
  const ids = stops.map((p) => p.y * width + p.x);
  ids.forEach((from, k) => {
    parent.fill(-1);
    parent[from] = from;
    queue[0] = from;
    let tail = 1;
    // Sin listas por casilla: esto se repite una vez por parada en cada mapa.
    const visit = (n: number, i: number): void => {
      if (parent[n] !== -1 || passable[n] !== 1) return;
      parent[n] = i;
      queue[tail++] = n;
    };
    for (let head = 0; head < tail; head++) {
      const i = queue[head] ?? 0;
      const x = i % width;
      if (i >= width) visit(i - width, i);
      if (i < (height - 1) * width) visit(i + width, i);
      if (x > 0) visit(i - 1, i);
      if (x < width - 1) visit(i + 1, i);
    }
    for (const to of ids.slice(k + 1)) {
      if (parent[to] === -1) continue;
      for (let i = to; i !== from; i = parent[i] ?? from) marked[i] = 1;
      marked[from] = 1;
    }
  });
  return marked;
}
