import { BORDER_TILES, corridorFrom, paintBorder, sideOf } from './border.js';
import { applyDistrictMix, assignDistricts, shortestWalks } from './districts.js';
import { addLoops } from './loops.js';
import { isWalkable, parsePiece, pieceSize } from './pieces.js';
import { cheapestRoute } from './route.js';
import { generateTerrain, neighbors } from './terrain.js';
import type { ExitSpec, KeepSpot, MapExit, PlacedPiece, Point, Rect, RegionMap, RegionSpec, Side, TileKind, WorldMap } from './types.js';

/**
 * Coste de que el camino pase por cada casilla. El camino prefiere ir por
 * hierba (y reaprovechar camino ya hecho), abre paso entre árboles si
 * hace falta y solo cruza agua, como puente, si no queda otra.
 */
const STEP_COST: Readonly<Record<TileKind, number>> = {
  path: 1,
  grass: 2,
  tallGrass: 2,
  flowers: 2,
  boss: 2,
  tree: 8,
  rock: 8,
  // Mucho más caro que cualquier rodeo por tierra: solo se cruza si no hay otra forma de llegar.
  water: 1_000_000,
  gate: Number.POSITIVE_INFINITY,
  chest: 2,
  house: Number.POSITIVE_INFINITY,
  shop: Number.POSITIVE_INFINITY,
  landmark: Number.POSITIVE_INFINITY,
};

/** Radio (en pasos en cruz) del claro que se deja alrededor de la entrada y de los enlaces. */
export const CLEARING_RADIUS = 3;

/** Vueltas de limpieza final como mucho (casi siempre basta con una). */
const SETTLE_ROUNDS = 4;

/**
 * Genera el mapa completo de una región, por capas y con la semilla:
 *
 * 1. Terreno de la parte de dentro (`generateTerrain`), igual que siempre.
 * 2. Borde natural alrededor (#229), si la región lo pide.
 * 3. Lugares hechos a mano en su sitio, exactamente como están escritos.
 * 4. Camino de la entrada a cada lugar, en orden.
 * 5. Caminos de salida por el borde (la entrada y las salidas a otras regiones).
 * 6. Barrios (#232): vueltas en los caminos (#231) y la mezcla de cada barrio.
 * 7. Limpieza: nada suelto y nada a lo que no se llegue.
 *
 * Con la misma región y semilla sale siempre el mismo mapa.
 */
export function generateRegion(region: RegionSpec, seed: number): RegionMap {
  const terrain = generateTerrain(region, seed);
  const border = region.border ? BORDER_TILES : 0;
  const width = region.width + 2 * border;
  const height = region.height + 2 * border;
  const interior: Rect = { x: border, y: border, width: region.width, height: region.height };
  const tiles: TileKind[] = new Array<TileKind>(width * height).fill('grass');
  for (let y = 0; y < region.height; y++) {
    for (let x = 0; x < region.width; x++) tiles[(y + border) * width + x + border] = terrain.tiles[y * region.width + x] ?? 'grass';
  }
  const locked = new Uint8Array(width * height);
  const index = (p: Point): number => p.y * width + p.x;
  /** De casillas de la parte de dentro (las de los datos) a casillas del mapa. */
  const shift = (p: Point): Point => ({ x: p.x + border, y: p.y + border });
  if (region.border) paintBorder(tiles, locked, width, height, interior, region.border, seed);

  if (!insideMap(region.entrance, region.width, region.height) || !onMapBorder(region.entrance, region.width, region.height)) {
    throw new RangeError(`La entrada (${region.entrance.x}, ${region.entrance.y}) tiene que estar en el borde del mapa`);
  }
  const entrance = shift(region.entrance);

  const places: PlacedPiece[] = region.places.map((place) => {
    const grid = parsePiece(place.piece);
    const size = pieceSize(place.piece);
    const id = place.piece.id;
    if (!Number.isInteger(place.x) || !Number.isInteger(place.y)) {
      throw new RangeError(`La posición de ${id} tiene que ser entera`);
    }
    if (place.x < 0 || place.y < 0 || place.x + size.width > region.width || place.y + size.height > region.height) {
      throw new RangeError(`La pieza ${id} se sale del mapa`);
    }
    const at = shift(place);
    for (let dy = 0; dy < size.height; dy++) {
      for (let dx = 0; dx < size.width; dx++) {
        const i = index({ x: at.x + dx, y: at.y + dy });
        if (locked[i]) throw new RangeError(`La pieza ${id} se pisa con otra pieza`);
        if (i === index(entrance)) throw new RangeError(`La pieza ${id} tapa la entrada`);
        locked[i] = 1;
        tiles[i] = grid[dy]?.[dx] ?? 'grass';
      }
    }
    const link = { x: at.x + place.piece.link.x, y: at.y + place.piece.link.y };
    const found: { gate?: Point; chest?: Point; door?: Point } = {};
    grid.forEach((row, dy) =>
      row.forEach((kind, dx) => {
        if (kind === 'gate') found.gate = { x: at.x + dx, y: at.y + dy };
        if (kind === 'chest') found.chest = { x: at.x + dx, y: at.y + dy };
        // La entrada de una sala es camino: se reconoce por su letra.
        if (place.piece.rows[dy]?.[dx] === 'R') found.door = { x: at.x + dx, y: at.y + dy };
      }),
    );
    const zone = place.zone === undefined ? {} : { zone: place.zone };
    const room = place.room === undefined ? {} : { room: place.room };
    const landmark = place.landmark === undefined ? {} : { landmark: place.landmark };
    const castle = place.castle === undefined ? {} : { castle: place.castle };
    return { id, x: at.x, y: at.y, width: size.width, height: size.height, link, ...found, ...zone, ...room, ...landmark, ...castle };
  });

  // Salidas por el borde: la casilla de dentro de cada una (la de la entrada es la entrada).
  const exitStarts: { side: Side; from: Point; to?: string; entrance: boolean }[] = [];
  if (region.border) {
    const entranceTo = region.border.entranceTo === undefined ? {} : { to: region.border.entranceTo };
    exitStarts.push({ side: sideOf(region.entrance, region.width, region.height), from: entrance, entrance: true, ...entranceTo });
    for (const exit of region.border.exits) {
      const inner = exitInner(exit, region.width, region.height);
      const from = shift(inner);
      if (locked[index(from)]) throw new RangeError(`La salida hacia ${exit.to} da contra una pieza`);
      exitStarts.push({ side: exit.side, from, to: exit.to, entrance: false });
    }
  }

  // Claro de hierba alrededor de la entrada, de cada enlace y de cada salida, para que el
  // camino no empiece ni acabe contra el agua o el bosque.
  const stops = [entrance, ...places.map((p) => p.link), ...exitStarts.filter((e) => !e.entrance).map((e) => e.from)];
  for (const stop of stops) {
    for (let dy = -CLEARING_RADIUS; dy <= CLEARING_RADIUS; dy++) {
      for (let dx = -CLEARING_RADIUS; dx <= CLEARING_RADIUS; dx++) {
        const p = { x: stop.x + dx, y: stop.y + dy };
        if (Math.abs(dx) + Math.abs(dy) > CLEARING_RADIUS || !insideMap(p, width, height)) continue;
        const i = index(p);
        if (!locked[i] && (tiles[i] === 'water' || tiles[i] === 'tree' || tiles[i] === 'rock')) tiles[i] = 'grass';
      }
    }
  }

  tiles[index(entrance)] = 'path';
  // Lo que cuesta pisar cada casilla, en un array (más rápido que mirar la tabla cada vez); se cambia al abrir camino.
  const stepCost = Float64Array.from(tiles, (kind) => STEP_COST[kind]);
  const carve = (i: number): void => {
    tiles[i] = 'path';
    stepCost[i] = STEP_COST.path;
  };
  // Camino principal: entrada → lugar → lugar… Una zona, una sala, el gran hito o un castillo sale en ramal del último lugar del camino principal.
  let anchor: Point = entrance;
  for (const [k, place] of places.entries()) {
    const from = anchor;
    const to = place.link;
    const spec = region.places[k];
    if (spec?.zone === undefined && spec?.room === undefined && spec?.landmark === undefined && spec?.castle === undefined) anchor = to;
    const goal = index(to);
    const route = cheapestRoute(width, height, index(from), (i) => i === goal, (i) => (locked[i] && i !== goal ? Number.POSITIVE_INFINITY : (stepCost[i] ?? 0)));
    if (route === null) {
      throw new RangeError(`No hay forma de llegar de (${from.x - border}, ${from.y - border}) a (${to.x - border}, ${to.y - border}): revisa las piezas`);
    }
    for (const i of route) if (!locked[i]) carve(i);
  }

  // Los caminos de salida cruzan el borde y se unen al camino más cercano.
  const exits: MapExit[] = [];
  for (const start of exitStarts) {
    const corridor = corridorFrom(start.from, start.side, border);
    for (const p of corridor) {
      carve(index(p));
      locked[index(p)] = 1;
    }
    if (!start.entrance) {
      const own = new Set(corridor.map(index));
      const route = cheapestRoute(
        width,
        height,
        index(start.from),
        (i) => tiles[i] === 'path' && !own.has(i),
        (i) => (locked[i] && tiles[i] !== 'path' ? Number.POSITIVE_INFINITY : (stepCost[i] ?? 0)),
      );
      if (route === null) throw new RangeError(`La salida hacia ${start.to ?? '?'} no se une a ningún camino`);
      for (const i of route) if (!locked[i]) carve(i);
    }
    exits.push({ side: start.side, entrance: start.entrance, start: start.from, corridor, ...(start.to === undefined ? {} : { to: start.to }) });
  }

  // Barrios: de quién es cada casilla, vueltas en los caminos y la mezcla de cada uno.
  const districtSpecs = region.districts ?? [];
  const districtOf = districtSpecs.length > 0 ? assignDistricts(width, height, interior, districtSpecs, districtSpecs.map((d) => shift(d.center)), seed) : undefined;
  if (districtOf) {
    addLoops(tiles, { width, height, locked, districtOf, districtCount: districtSpecs.length, bridges: districtSpecs.map((d) => d.bridges === true) });
  }

  cleanUp(tiles, locked, width, height);
  if (districtOf) {
    const keep = (region.keep ?? []).map((spot) => keepPoint(spot, { entrance, places }));
    // Primero se abre paso a cada sitio de la historia, para que su camino más corto también se respete al espesar.
    for (const p of keep) openTrail(tiles, locked, width, height, index(entrance), index(p));
    // Lo que se anda entre la entrada, los lugares, las salidas y los sitios de la historia no crece al espesar.
    const bossAt = tiles.indexOf('boss');
    const stops = [
      entrance,
      ...places.flatMap((p) => [p.link, ...(p.door ? [p.door] : [])]),
      ...exits.filter((e) => !e.entrance).map((e) => e.start),
      ...keep,
      ...(bossAt >= 0 ? [{ x: bossAt % width, y: Math.floor(bossAt / width) }] : []),
    ];
    const protect = shortestWalks(tiles, width, height, stops);
    applyDistrictMix(tiles, districtOf, districtSpecs, { width, height, interior, locked, entrance, keep, protect }, seed);
    cleanUp(tiles, locked, width, height);
    for (const p of keep) openTrail(tiles, locked, width, height, index(entrance), index(p));
  }
  fillUnreachable(tiles, locked, width, height, index(entrance));
  // Abrir sendas y rellenar lo que no se alcanza puede dejar otra vez algo suelto: se repite hasta que no cambia nada.
  for (let round = 0; round < SETTLE_ROUNDS; round++) {
    const before = tiles.join();
    cleanUp(tiles, locked, width, height);
    fillUnreachable(tiles, locked, width, height, index(entrance));
    if (tiles.join() === before) break;
  }

  const extra: Pick<RegionMap, 'interior' | 'exits' | 'districts' | 'districtOf'> = {
    ...(region.border ? { interior, exits } : {}),
    ...(districtOf ? { districtOf, districts: districtSpecs.map((d) => ({ id: d.id, landscape: d.landscape, center: shift(d.center) })) } : {}),
  };
  return { width, height, tiles, entrance, places, ...extra };
}

/** Abrir camino puede dejar árboles, rocas o agua sueltos: vuelven a hierba (fuera de lo fijo). */
function cleanUp(tiles: TileKind[], locked: Uint8Array, width: number, height: number): void {
  for (const kind of ['tree', 'rock', 'water'] as const) {
    for (let i = 0; i < tiles.length; i++) {
      if (locked[i] || tiles[i] !== kind) continue;
      if (!neighbors(i, width, height).some((n) => tiles[n] === kind)) tiles[i] = 'grass';
    }
  }
}

/**
 * Lo que no se alcanza andando desde la entrada (contando las puertas como
 * pasables) se vuelve bosque: así ninguna criatura aparece donde no se llega.
 */
function fillUnreachable(tiles: TileKind[], locked: Uint8Array, width: number, height: number, start: number): void {
  const reached = new Uint8Array(tiles.length);
  const queue = [start];
  reached[start] = 1;
  for (let head = 0; head < queue.length; head++) {
    for (const n of neighbors(queue[head] as number, width, height)) {
      if (!reached[n] && (isWalkable(tiles[n]) || tiles[n] === 'gate')) {
        reached[n] = 1;
        queue.push(n);
      }
    }
  }
  for (let i = 0; i < tiles.length; i++) {
    if (locked[i] || reached[i] || !isWalkable(tiles[i])) continue;
    // Se funde con lo que lo encierra, para no dejar un árbol suelto en mitad del agua.
    const around = neighbors(i, width, height).map((n) => tiles[n]);
    tiles[i] = around.includes('rock') && !around.includes('tree') ? 'rock' : around.includes('tree') || !around.includes('water') ? 'tree' : 'water';
  }
}

/** Casilla (del mapa) de un sitio que no se tapa, como las anclas de `@kalku/content`. */
export function keepPoint(spot: KeepSpot, map: { readonly entrance: Point; readonly places: readonly PlacedPiece[] }): Point {
  const { entrance, places } = map;
  const base = spot.entrance
    ? entrance
    : spot.place !== undefined
      ? places.find((p) => p.id === spot.place)
      : spot.zone !== undefined
        ? places.find((p) => p.zone === spot.zone)
        : places.find((p) => p.zone === spot.gate)?.gate;
  if (!base) throw new RangeError(`Sitio que no se tapa sin lugar: ${JSON.stringify(spot)}`);
  return { x: base.x + spot.dx, y: base.y + spot.dy };
}

/**
 * Deja pisable un sitio de la historia y, si el espesado lo ha dejado
 * encerrado, abre una senda de hierba hasta donde se llega desde la entrada.
 */
function openTrail(tiles: TileKind[], locked: Uint8Array, width: number, height: number, start: number, spot: number): void {
  if (locked[spot]) return;
  if (!isWalkable(tiles[spot])) tiles[spot] = 'grass';
  const reached = new Uint8Array(tiles.length);
  const queue = [start];
  reached[start] = 1;
  for (let head = 0; head < queue.length; head++) {
    for (const n of neighbors(queue[head] as number, width, height)) {
      if (!reached[n] && isWalkable(tiles[n])) {
        reached[n] = 1;
        queue.push(n);
      }
    }
  }
  if (reached[spot]) return;
  const route = cheapestRoute(width, height, spot, (i) => reached[i] === 1, (i) => {
    if (locked[i]) return Number.POSITIVE_INFINITY;
    const kind = tiles[i];
    return isWalkable(kind) ? 1 : kind === 'tree' || kind === 'rock' ? 4 : Number.POSITIVE_INFINITY;
  });
  for (const i of route ?? []) if (!isWalkable(tiles[i])) tiles[i] = 'grass';
}

/** Casilla de dentro (en el borde de la parte de dentro) de una salida. */
function exitInner(exit: ExitSpec, width: number, height: number): Point {
  const along = exit.side === 'north' || exit.side === 'south' ? width : height;
  if (!Number.isInteger(exit.at) || exit.at < 0 || exit.at >= along) throw new RangeError(`La salida hacia ${exit.to} se sale del lado`);
  switch (exit.side) {
    case 'north':
      return { x: exit.at, y: 0 };
    case 'south':
      return { x: exit.at, y: height - 1 };
    case 'west':
      return { x: 0, y: exit.at };
    case 'east':
      return { x: width - 1, y: exit.at };
  }
}

/**
 * true si se puede ir andando de `from` a `to` (búsqueda en anchura por
 * casillas transitables, en cruz).
 */
export function isReachable(map: WorldMap, from: Point, to: Point): boolean {
  const { width, height, tiles } = map;
  if (!insideMap(from, width, height) || !insideMap(to, width, height)) return false;
  const start = from.y * width + from.x;
  const goal = to.y * width + to.x;
  if (!isWalkable(tiles[start]) || !isWalkable(tiles[goal])) return false;

  const seen = new Uint8Array(tiles.length);
  const queue = [start];
  seen[start] = 1;
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head] as number;
    if (current === goal) return true;
    for (const n of neighbors(current, width, height)) {
      if (!seen[n] && isWalkable(tiles[n])) {
        seen[n] = 1;
        queue.push(n);
      }
    }
  }
  return false;
}

function insideMap(p: Point, width: number, height: number): boolean {
  return Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < width && p.y < height;
}

function onMapBorder(p: Point, width: number, height: number): boolean {
  return p.x === 0 || p.y === 0 || p.x === width - 1 || p.y === height - 1;
}
