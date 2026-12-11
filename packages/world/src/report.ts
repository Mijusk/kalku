import { BORDER_SOLID, borderRing } from './border.js';
import { areaDistricts } from './loops.js';
import { isWalkable } from './pieces.js';
import type { Point, RegionMap, TileKind } from './types.js';

/** Una pantalla del juego, en casillas (480 × 270 píxeles con casillas de 16). */
export const SCREEN_TILES = { width: 30, height: 17 } as const;

/**
 * Área mínima (en casillas) de lo que encierra un camino para contar como
 * vuelta: menos es un recodo o un camino doble, no una vuelta que se pueda dar.
 */
export const MIN_LOOP_AREA = 12;

/** Casillas del camino: el camino (y sus puentes), las escaleras y el vado (#233, #234). */
export function isRoad(kind: TileKind | undefined): boolean {
  return kind === 'path' || kind === 'stairs' || kind === 'ford';
}

/** Lo que se mide de un mapa (acta del debate del mapa del 10 dic, apartado 1). */
export interface MapReport {
  readonly width: number;
  readonly height: number;
  /** Pantallas que ocupa el mapa entero, con el borde. */
  readonly screens: number;
  /** Pantallas que ocupa la parte de dentro (sin el borde). */
  readonly interiorScreens: number;
  /** Parte de la parte de dentro que ocupa cada tipo de casilla (0–1). */
  readonly shares: Readonly<Partial<Record<TileKind, number>>>;
  /** Parte de la parte de dentro que se puede pisar (0–1). */
  readonly walkable: number;
  /** Parte del mapa entero que se puede pisar (0–1). */
  readonly walkableAll: number;
  /** Puntas del camino: casillas de camino con una sola vecina de camino. */
  readonly deadEnds: number;
  /** Puntas que no llevan a nada: ni a un lugar, ni a la entrada, ni a una salida. */
  readonly emptyDeadEnds: readonly Point[];
  /** Vueltas: trozos que el camino rodea del todo (de `MIN_LOOP_AREA` casillas o más). */
  readonly loops: number;
  /** Vueltas de cada barrio (una vuelta cuenta para cada barrio con un tercio o más de lo que rodea). */
  readonly loopsByDistrict: Readonly<Record<string, number>>;
  /** Lo más lejos que se puede ir andando desde la entrada, en casillas. */
  readonly farthest: number;
  /** Casillas de los anillos de fuera del borde (`BORDER_SOLID`) que se pisan sin ser de una salida: debería ser 0. */
  readonly borderWalkable: number;
}

/** Mide un mapa ya generado: pantallas, lo que ocupa cada cosa, puntas del camino, vueltas y distancias. */
export function mapReport(map: RegionMap): MapReport {
  const { width, height, tiles } = map;
  const inner = interiorOf(map);
  const counts: Partial<Record<TileKind, number>> = {};
  let walkInside = 0;
  let walkAll = 0;
  let borderWalkable = 0;
  const exitCells = new Set((map.exits ?? []).flatMap((e) => e.corridor.map((p) => p.y * width + p.x)));
  for (let i = 0; i < tiles.length; i++) {
    const kind = tiles[i] ?? 'grass';
    const walk = isWalkable(kind);
    if (walk) walkAll++;
    const x = i % width;
    const y = Math.floor(i / width);
    if (insideRect(inner, x, y)) {
      counts[kind] = (counts[kind] ?? 0) + 1;
      if (walk) walkInside++;
    } else if (walk && !exitCells.has(i) && borderRing(x, y, width, height) < BORDER_SOLID) {
      borderWalkable++;
    }
  }
  const innerArea = inner.width * inner.height;
  const shares: Partial<Record<TileKind, number>> = {};
  for (const [kind, n] of Object.entries(counts) as [TileKind, number][]) shares[kind] = n / innerArea;

  const isPath = (i: number): boolean => isRoad(tiles[i]);
  const pathNeighbors = (i: number): number => {
    const x = i % width;
    const y = Math.floor(i / width);
    let n = 0;
    if (x > 0 && isPath(i - 1)) n++;
    if (x < width - 1 && isPath(i + 1)) n++;
    if (y > 0 && isPath(i - width)) n++;
    if (y < height - 1 && isPath(i + width)) n++;
    return n;
  };
  const stops = stopCells(map);
  let deadEnds = 0;
  const emptyDeadEnds: Point[] = [];
  for (let i = 0; i < tiles.length; i++) {
    if (!isPath(i) || pathNeighbors(i) > 1) continue;
    deadEnds++;
    if (!stops.has(i)) emptyDeadEnds.push({ x: i % width, y: Math.floor(i / width) });
  }

  const loopAreas = enclosedAreas(map);
  const loopsByDistrict: Record<string, number> = {};
  if (map.districts && map.districtOf) {
    for (const area of loopAreas) {
      for (const d of areaDistricts(area, map.districtOf)) {
        const id = map.districts[d]?.id;
        if (id !== undefined) loopsByDistrict[id] = (loopsByDistrict[id] ?? 0) + 1;
      }
    }
  }

  return {
    width,
    height,
    screens: (width * height) / (SCREEN_TILES.width * SCREEN_TILES.height),
    interiorScreens: innerArea / (SCREEN_TILES.width * SCREEN_TILES.height),
    shares,
    walkable: walkInside / innerArea,
    walkableAll: walkAll / tiles.length,
    deadEnds,
    emptyDeadEnds,
    loops: loopAreas.length,
    loopsByDistrict,
    farthest: farthestFrom(map, map.entrance),
    borderWalkable,
  };
}

/** La parte de dentro del mapa (sin el borde natural); si no hay borde, el mapa entero. */
export function interiorOf(map: Pick<RegionMap, 'width' | 'height' | 'interior'>): { x: number; y: number; width: number; height: number } {
  return map.interior ?? { x: 0, y: 0, width: map.width, height: map.height };
}

function insideRect(r: { x: number; y: number; width: number; height: number }, x: number, y: number): boolean {
  return x >= r.x && y >= r.y && x < r.x + r.width && y < r.y + r.height;
}

/**
 * Casillas donde una punta del camino sí lleva a algo: dentro de un lugar
 * (o pegada a él), la entrada y las salidas del borde.
 */
function stopCells(map: RegionMap): Set<number> {
  const { width, height } = map;
  const cells = new Set<number>();
  const add = (x: number, y: number): void => {
    if (x >= 0 && y >= 0 && x < width && y < height) cells.add(y * width + x);
  };
  for (const p of map.places) {
    for (let y = p.y - 1; y <= p.y + p.height; y++) for (let x = p.x - 1; x <= p.x + p.width; x++) add(x, y);
  }
  add(map.entrance.x, map.entrance.y);
  // Una escalera lleva a lo alto (#234): un camino que acaba en ella, o en su rellano, lleva a algún sitio.
  for (const s of map.stairs ?? []) {
    add(s.at.x, s.at.y);
    add(s.at.x + 1, s.at.y);
    add(s.at.x - 1, s.at.y);
    add(s.at.x, s.at.y + 1);
    add(s.at.x, s.at.y - 1);
  }
  for (const exit of map.exits ?? []) for (const c of exit.corridor) add(c.x, c.y);
  // Un sendero que acaba en un rincón (#254) lleva a su claro.
  for (const nook of map.nooks ?? []) {
    for (const c of nook.cells) {
      add(c.x, c.y);
      add(c.x + 1, c.y);
      add(c.x - 1, c.y);
      add(c.x, c.y + 1);
      add(c.x, c.y - 1);
    }
  }
  return cells;
}

/**
 * Trozos que el camino encierra del todo: grupos de casillas que no son
 * camino (unidas también en diagonal, porque el camino va en cruz) y que no
 * tocan el borde del mapa. Solo cuentan los de `MIN_LOOP_AREA` casillas o más.
 */
export function enclosedAreas(map: Pick<RegionMap, 'width' | 'height' | 'tiles'>): number[][] {
  const { width, height, tiles } = map;
  const seen = new Uint8Array(tiles.length);
  const areas: number[][] = [];
  for (let start = 0; start < tiles.length; start++) {
    if (seen[start] || isRoad(tiles[start])) continue;
    seen[start] = 1;
    const group = [start];
    let touchesEdge = false;
    for (let head = 0; head < group.length; head++) {
      const i = group[head] as number;
      const x = i % width;
      const y = Math.floor(i / width);
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesEdge = true;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const n = ny * width + nx;
          if (seen[n] || isRoad(tiles[n])) continue;
          seen[n] = 1;
          group.push(n);
        }
      }
    }
    if (!touchesEdge && group.length >= MIN_LOOP_AREA) areas.push(group);
  }
  return areas;
}

/** Distancia andando (en casillas) a la casilla más lejana que se alcanza desde `from`. */
export function farthestFrom(map: Pick<RegionMap, 'width' | 'height' | 'tiles'>, from: Point): number {
  const { width, height, tiles } = map;
  const dist = new Int32Array(tiles.length).fill(-1);
  const start = from.y * width + from.x;
  dist[start] = 0;
  const queue = [start];
  let far = 0;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    const d = dist[i] as number;
    if (d > far) far = d;
    const x = i % width;
    const y = Math.floor(i / width);
    const next = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
    for (const n of next) {
      if (n < 0 || dist[n] !== -1 || !isWalkable(tiles[n])) continue;
      dist[n] = d + 1;
      queue.push(n);
    }
  }
  return far;
}
