import { BORDER_TILES, corridorFrom, paintBorder, sideOf } from './border.js';
import { applyDistrictMix, assignDistricts, shortestWalks } from './districts.js';
import { addStairs, hillLevels, paintCliffs, stairsDown } from './heights.js';
import { HIDDEN_GAP, placeHidden } from './hidden.js';
import { addLoops } from './loops.js';
import { placeNook } from './nooks.js';
import { isWalkable, parsePiece, pieceSize } from './pieces.js';
import { mowFarGrass, placePosts, walkFrom } from './posts.js';
import { riverCrossings, traceRiver, type Crossing, type TracedRiver } from './rivers.js';
import { cheapestRoute } from './route.js';
import { measureShortcut, placeShortcut, SHORTCUT_GAP, SHORTCUT_MIN_SAVED, SHORTCUT_SAVING } from './shortcuts.js';
import { generateTerrain, neighbors } from './terrain.js';
import type { ExitSpec, KeepSpot, MapExit, MapPost, PlacedHidden, PlacedNook, PlacedPiece, PlacedShortcut, PlacedStairs, Point, Rect, RegionMap, RegionSpec, Side, TileKind, WorldMap } from './types.js';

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
  // Cruzar el barranco abre una escalera (#234): solo si ahorra un buen rodeo.
  cliff: 40,
  stairs: 1,
  ford: 2,
};

/** Lo que cuesta al camino cruzar una casilla del río (#233): abre un puente solo si ahorra un buen rodeo. */
const RIVER_CROSS = 25;

/** Casillas a cada lado del río sin charcas (#233). */
const RIVER_BANK = 2;

/** Distancia mínima, en casillas del río, entre dos cruces (puentes o vado) puestos a propósito. */
const CROSSING_GAP = 8;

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

  // Sitios de la historia que no se tapan (`keep`): ni el río ni el barranco caen encima.
  const keepSoFar = (region.keep ?? []).flatMap((spot) => findKeepPoint(spot, { entrance, places }) ?? []);

  // Alturas (#234): lo alto y su barranco, que no se pisa salvo por las escaleras.
  let levels: Uint8Array | undefined;
  let hillOf: Int8Array | undefined;
  const hills = region.hills ?? [];
  if (hills.length > 0) {
    ({ levels, hillOf } = hillLevels(
      hills,
      hills.map((h) => shift(h.center)),
      {
        width,
        height,
        interior,
        pieces: places.map((p) => ({ x: p.x, y: p.y, width: p.width, height: p.height, link: p.link })),
        low: [entrance, ...exitStarts.map((e) => e.from)],
        lowRadius: CLEARING_RADIUS,
        spots: keepSoFar,
      },
      seed,
    ));
    const keepFree = new Uint8Array(width * height);
    for (const p of [entrance, ...places.flatMap((q) => [q.link, ...(q.door ? [q.door] : [])]), ...exitStarts.map((e) => e.from), ...keepSoFar]) keepFree[index(p)] = 1;
    paintCliffs(tiles, levels, locked, width, height, keepFree);
  }

  // Río (#233): agua que el camino solo cruza por un puente (o por el vado).
  const riverMask = new Uint8Array(width * height);
  let river: TracedRiver | null = null;
  if (region.river) {
    river = traceRiver(
      tiles,
      region.river,
      shift(region.river.from),
      shift(region.river.to),
      {
        width,
        height,
        interior,
        locked,
        ...(levels ? { levels } : {}),
        avoid: [entrance, ...places.flatMap((p) => [p.link, ...(p.door ? [p.door] : [])]), ...exitStarts.map((e) => e.from), ...keepSoFar],
        avoidRadius: 2,
      },
      seed,
    );
    if (river === null) throw new RangeError(`El río de ${region.id} no tiene por dónde ir`);
    const outside = new Set(river.outside);
    for (const i of [...river.cells, ...river.outside]) {
      riverMask[i] = 1;
      if (!locked[i] || outside.has(i)) tiles[i] = 'water';
    }
    // El río se lleva las charcas de su orilla: así se ve como un río y se puede cruzar con un puente corto.
    for (const i of river.cells) {
      const x = i % width;
      const y = (i - x) / width;
      for (let dy = -RIVER_BANK; dy <= RIVER_BANK; dy++) {
        for (let dx = -RIVER_BANK; dx <= RIVER_BANK; dx++) {
          const n = (y + dy) * width + x + dx;
          if (x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= height || locked[n] || riverMask[n]) continue;
          if (tiles[n] === 'water') tiles[n] = 'grass';
        }
      }
    }
  }
  /** Casillas del río que se pueden cruzar con un puente (las del foso de una pieza o del borde, no). */
  const riverFixed = Uint8Array.from(locked);
  const crossable = (i: number): boolean => riverMask[i] === 1 && !riverFixed[i];

  tiles[index(entrance)] = 'path';
  // Lo que cuesta pisar cada casilla, en un array (más rápido que mirar la tabla cada vez); se cambia al abrir camino.
  const stepCost = Float64Array.from(tiles, (kind, i) => (crossable(i) ? RIVER_CROSS : STEP_COST[kind]));
  if (levels) {
    // La cara de abajo tiene dos casillas (el borde y el pie): cada una cuesta la mitad, para que cruzarla cueste lo mismo.
    for (let i = width; i < tiles.length; i++) {
      if (tiles[i] === 'cliff' && (levels[i - width] ?? 0) > (levels[i] ?? 0)) {
        stepCost[i] = STEP_COST.cliff / 2;
        stepCost[i - width] = STEP_COST.cliff / 2;
      }
    }
  }
  const stairs: PlacedStairs[] = [];
  const carve = (i: number): void => {
    tiles[i] = 'path';
    stepCost[i] = STEP_COST.path;
  };
  /** Abre el camino de una ruta: al cruzar el barranco pone una escalera y al cruzar el río, un puente. */
  const openRoute = (route: readonly number[]): void => {
    route.forEach((i, k) => {
      if (locked[i]) return;
      if (tiles[i] === 'cliff' && levels && hillOf) {
        const before = route[k - 1];
        const after = route[k + 1];
        const lower = before !== undefined && (levels[before] ?? 0) < (levels[i] ?? 0) ? before : after;
        tiles[i] = 'stairs';
        stepCost[i] = STEP_COST.stairs;
        // El pie del barranco es de lo bajo: su altura es la de la casilla de encima.
        const hill = (hillOf[i] ?? -1) >= 0 ? (hillOf[i] ?? 0) : (hillOf[i - width] ?? 0);
        stairs.push({ hill: hills[hill]?.id ?? '', at: { x: i % width, y: Math.floor(i / width) }, down: stairsDown(levels, i, width, height, lower) });
        return;
      }
      if (tiles[i] === 'stairs' || tiles[i] === 'ford') return;
      carve(i);
    });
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
    openRoute(route);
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
      openRoute(route);
    }
    exits.push({ side: start.side, entrance: start.entrance, start: start.from, corridor, ...(start.to === undefined ? {} : { to: start.to }) });
  }

  /**
   * Une la casilla `from` con el camino más cercano (sin pasar por `own`, el río ni el barranco).
   * Primero sin pisar agua, para no poner un puente sin querer; si no hay otra forma, con agua.
   */
  const joinRoute = (from: number, own: ReadonlySet<number>, wet: boolean): number[] | null => {
    const isRoad = (i: number): boolean => tiles[i] === 'path' || tiles[i] === 'stairs' || tiles[i] === 'ford';
    return cheapestRoute(
      width,
      height,
      from,
      (i) => isRoad(i) && !own.has(i),
      (i) => {
        if (own.has(i)) return Number.POSITIVE_INFINITY;
        if (isRoad(i)) return 1;
        if (locked[i] || riverMask[i] || tiles[i] === 'cliff' || (!wet && tiles[i] === 'water')) return Number.POSITIVE_INFINITY;
        return stepCost[i] ?? Number.POSITIVE_INFINITY;
      },
    );
  };
  const joinPath = (from: number, own: ReadonlySet<number>): void => {
    const route = joinRoute(from, own, false) ?? joinRoute(from, own, true);
    if (route !== null) openRoute(route.slice(0, -1));
  };

  // Puentes que faltan y el vado (#233), puestos lejos de los otros cruces del río.
  const fordCells: number[] = [];
  if (river && region.river) {
    const land = (i: number): boolean =>
      !locked[i] && !riverMask[i] && tiles[i] !== 'cliff' && tiles[i] !== 'stairs' && tiles[i] !== 'water' && (levels?.[i] ?? 0) === 0;
    const all = riverCrossings(river, width, height, crossable, land);
    const used = (): number[] => {
      const orders: number[] = [];
      for (const i of river?.cells ?? []) if ((tiles[i] === 'path' || tiles[i] === 'ford') && crossable(i)) orders.push(river?.order[i] ?? 0);
      return orders;
    };
    /** Cruces cuyas orillas no se unen a un camino sin pisar agua (serían otro puente sin querer). */
    const wet = new Set<Crossing>();
    const farthest = (): Crossing | undefined => {
      const taken = used();
      let best: Crossing | undefined;
      let bestGap = -1;
      for (const c of all) {
        if (wet.has(c) || c.cells.some((i) => tiles[i] !== 'water')) continue;
        const gap = taken.length === 0 ? c.order + 1000 : Math.min(...taken.map((o) => Math.abs(o - c.order)));
        if (gap >= CROSSING_GAP && gap > bestGap) {
          bestGap = gap;
          best = c;
        }
      }
      return best;
    };
    const bridgeCount = (): number => riverBridges(tiles, river?.cells ?? [], width, crossable).length;
    /** El cruce más lejos de los demás cuyas dos orillas se unen al camino por tierra. */
    const nextCrossing = (): Crossing | undefined => {
      for (;;) {
        const c = farthest();
        if (!c) return undefined;
        const own = new Set([...c.cells, ...c.ends]);
        if (c.ends.every((end) => joinRoute(end, own, false) !== null)) return c;
        wet.add(c);
      }
    };
    for (let k = 0; k < 4 && bridgeCount() < region.river.bridges; k++) {
      const c = nextCrossing();
      if (!c) break;
      for (const i of c.cells) carve(i);
      const own = new Set([...c.cells, ...c.ends]);
      for (const end of c.ends) {
        carve(end);
        joinPath(end, own);
      }
    }
    const ford = nextCrossing();
    if (ford) {
      for (const i of ford.cells) {
        tiles[i] = 'ford';
        stepCost[i] = STEP_COST.ford;
        fordCells.push(i);
      }
      const own = new Set([...ford.cells, ...ford.ends]);
      for (const end of ford.ends) {
        carve(end);
        joinPath(end, own);
      }
    }
  }

  // Escaleras que faltan (#234): dos por altura como poco, y una a la vista desde lo alto.
  if (levels && hillOf) {
    const fixed = Uint8Array.from(locked, (v, i) => (v || riverMask[i] ? 1 : 0));
    const accept = (s: { readonly cells: readonly number[]; readonly low: number; readonly high: number }): boolean => {
      const own = new Set([...s.cells, s.low, s.high]);
      // Vale si cada extremo se une por tierra, o si no hay ningún camino al que unirlo (lo alto sin caminos).
      return [s.low, s.high].every((end) => joinRoute(end, own, false) !== null || joinRoute(end, own, true) === null);
    };
    for (const s of addStairs(tiles, stairs, { width, height, levels, hillOf, fixed, hills, accept })) {
      for (const c of s.cells) stepCost[c] = STEP_COST.stairs;
      const own = new Set([...s.cells, s.low, s.high]);
      for (const end of [s.low, s.high]) {
        carve(end);
        joinPath(end, own);
      }
    }
  }

  // Dos cruces muy juntos pueden dejar una casilla de río sola entre caminos: se vuelve parte del cruce.
  if (river) {
    for (let changed = true; changed; ) {
      changed = false;
      for (const i of river.cells) {
        if (tiles[i] !== 'water' || !crossable(i)) continue;
        const around = neighbors(i, width, height).map((n) => tiles[n]);
        if (around.includes('water')) continue;
        tiles[i] = around.includes('ford') ? 'ford' : 'path';
        if (tiles[i] === 'ford') fordCells.push(i);
        changed = true;
      }
    }
  }

  // Lo puesto a propósito (río, barranco, escaleras, puentes y vado) ya no se toca.
  const pieces = Uint8Array.from(locked);
  for (let i = 0; i < tiles.length; i++) {
    if (riverMask[i] || tiles[i] === 'cliff' || tiles[i] === 'stairs' || tiles[i] === 'ford') locked[i] = 1;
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
    openTrails(tiles, locked, width, height, index(entrance), keep.map(index));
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
    applyDistrictMix(tiles, districtOf, districtSpecs, { width, height, interior, locked, pieces, entrance, keep, protect }, seed);
    cleanUp(tiles, locked, width, height);
    openTrails(tiles, locked, width, height, index(entrance), keep.map(index));
  }
  fillUnreachable(tiles, locked, width, height, index(entrance));
  // Abrir sendas y rellenar lo que no se alcanza puede dejar otra vez algo suelto: se repite hasta que no cambia nada.
  for (let round = 0; round < SETTLE_ROUNDS; round++) {
    const before = tiles.join();
    cleanUp(tiles, locked, width, height);
    fillUnreachable(tiles, locked, width, height, index(entrance));
    if (tiles.join() === before) break;
  }

  const placedDistricts = districtSpecs.map((d) => ({ id: d.id, landscape: d.landscape, center: shift(d.center) }));
  const toPoint = (i: number): Point => ({ x: i % width, y: Math.floor(i / width) });
  const posts =
    districtOf
      ? placePosts(tiles, {
          width,
          height,
          districts: placedDistricts,
          districtOf,
          important: places.flatMap((p) => [p.link, ...(p.door ? [p.door] : [])]),
          heal: places[0] ? [places[0].link] : [entrance],
          skip: Uint8Array.from(locked),
        })
      : [];
  // La hierba alta lejos de curarse se siega (#242): siempre hay una posta o la casa del corazón cerca.
  if (posts.length > 0) mowFarGrass(tiles, width, height, [index(places[0]?.link ?? entrance), ...posts.map((p) => index(p.at))]);

  // Atajos con sello (#237) y secretos escondidos (#238), sobre el mapa ya hecho y lejos de todo lo demás.
  const extras = placeExtras(region, tiles, { width, height, pieces, entrance, places, keep: (region.keep ?? []).flatMap((spot) => findKeepPoint(spot, { entrance, places }) ?? []), exits: exitStarts.filter((e) => !e.entrance).map((e) => ({ id: `exit:${e.to ?? e.side}`, at: e.from })), posts, shift, ...(levels ? { levels } : {}) });
  const extra: Pick<RegionMap, 'interior' | 'exits' | 'districts' | 'districtOf' | 'river' | 'levels' | 'stairs' | 'posts' | 'shortcuts' | 'hidden' | 'nooks'> = {
    ...(region.border ? { interior, exits } : {}),
    ...(districtOf ? { districtOf, districts: placedDistricts } : {}),
    ...(river
      ? {
          river: {
            cells: [...river.cells, ...river.outside].map(toPoint),
            bridges: riverBridges(tiles, river.cells, width, crossable).map((b) => b.map(toPoint)),
            ford: fordCells.map(toPoint),
          },
        }
      : {}),
    ...(levels ? { levels: Array.from(levels), stairs: stairs.filter((s) => tiles[index(s.at)] === 'stairs') } : {}),
    ...(posts.length > 0 ? { posts } : {}),
    ...(extras.shortcuts.length > 0 ? { shortcuts: extras.shortcuts } : {}),
    ...(extras.hidden.length > 0 ? { hidden: extras.hidden } : {}),
    ...(extras.nooks.length > 0 ? { nooks: extras.nooks } : {}),
  };
  return { width, height, tiles, entrance, places, ...extra };
}

/** Lo que necesita `placeExtras` del mapa ya hecho. */
interface ExtrasGuard {
  readonly width: number;
  readonly height: number;
  /** Piezas, borde y caminos de salida (lo que no se toca nunca). */
  readonly pieces: Uint8Array;
  readonly entrance: Point;
  readonly places: readonly PlacedPiece[];
  /** Sitios de la historia (medallas, secretos a la vista, piedras): ahí no va nada. */
  readonly keep: readonly Point[];
  readonly posts: readonly MapPost[];
  /** Salidas hacia otras regiones (sin la entrada). */
  readonly exits: readonly { readonly id: string; readonly at: Point }[];
  /** De casillas de la parte de dentro a casillas del mapa. */
  readonly shift: (p: Point) => Point;
  readonly levels?: Uint8Array;
}

/**
 * Atajos con sello (#237) y secretos escondidos (#238). Los atajos no cambian
 * el mapa (sus casillas siguen cerradas); los secretos tallan su claro y su
 * paso. Cada uno lejos de los lugares, de los sitios de la historia, de las
 * postas y de los demás. Un atajo o un secreto que no cabe no sale (los tests
 * comprueban que en los mapas de verdad salen todos).
 */
function placeExtras(region: RegionSpec, tiles: TileKind[], guard: ExtrasGuard): { shortcuts: PlacedShortcut[]; hidden: PlacedHidden[]; nooks: PlacedNook[] } {
  const { width, height, places, entrance } = guard;
  const index = (p: Point): number => p.y * width + p.x;
  const fixed = Uint8Array.from(guard.pieces);
  const block = (p: Point, r: number): void => {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = p.x + dx;
        const y = p.y + dy;
        if (x >= 0 && y >= 0 && x < width && y < height) fixed[y * width + x] = 1;
      }
    }
  };
  // Los sitios que puede unir un atajo: la entrada, los lugares y las postas.
  const sites = [{ id: 'entrance', at: entrance }, ...places.map((p) => ({ id: p.id, at: p.door ?? p.link })), ...guard.posts.map((p) => ({ id: `post:${p.district}`, at: p.at })), ...guard.keep.map((p, k) => ({ id: `spot:${k}`, at: p })), ...guard.exits];
  const shortcuts: PlacedShortcut[] = [];
  for (const spec of region.shortcuts ?? []) {
    for (const id of [spec.from, spec.to]) if (id !== undefined && !sites.some((s) => s.id === id)) throw new RangeError(`El atajo ${spec.id} une un sitio que no existe: ${id}`);
    const placed = placeShortcut(tiles, spec, sites, { width, height, fixed, ...(guard.levels ? { levels: guard.levels } : {}) });
    if (!placed) continue;
    for (const p of placed.landing) tiles[index(p)] = 'grass';
    shortcuts.push(placed);
    for (const p of [...placed.cells, ...placed.ends]) block(p, SHORTCUT_GAP);
  }
  // Los secretos escondidos, lejos de los lugares, de los sitios de la historia y de las postas.
  for (const p of places) {
    for (let y = p.y - 2; y < p.y + p.height + 2; y++) for (let x = p.x - 2; x < p.x + p.width + 2; x++) block({ x, y }, 0);
  }
  for (const p of [...guard.keep, ...guard.posts.map((q) => q.at)]) block(p, HIDDEN_GAP);
  block(entrance, HIDDEN_GAP);
  const hidden: PlacedHidden[] = [];
  for (const spec of region.hidden ?? []) {
    const placed = placeHidden(tiles, spec, guard.shift(spec.near), { width, height, fixed, start: index(entrance), ...(guard.levels ? { levels: guard.levels } : {}) });
    if (!placed) continue;
    hidden.push(placed);
    for (const p of [...placed.passage, ...placed.pocket, ...placed.exits]) block(p, HIDDEN_GAP);
  }
  // Quitar los rellanos y abrir las bocas de los túneles puede dejar algún árbol suelto al lado: vuelve a hierba.
  const carved = [...shortcuts.flatMap((s) => s.landing), ...hidden.flatMap((h) => [...h.passage, ...h.pocket])].map(index);
  for (const c of carved) {
    for (const n of neighbors(c, width, height)) {
      const kind = tiles[n];
      if (guard.pieces[n] || (kind !== 'tree' && kind !== 'rock' && kind !== 'water')) continue;
      if (!neighbors(n, width, height).some((m) => tiles[m] === kind)) tiles[n] = 'grass';
    }
  }
  // Rincones (#254): un claro al final de un sendero corto, lejos de los atajos, de los secretos y de los sitios de la historia.
  const nooks = placeNooks(region, tiles, guard, shortcuts, hidden);
  // Lo que ahorra cada atajo, medido en el mapa ya terminado (los secretos, los rellanos y los rincones de después pueden cambiarlo).
  const measured = shortcuts.map((s) => ({ ...s, ...measureShortcut(tiles, width, height, s) }));
  return { shortcuts: measured.filter((s) => s.walkOpen <= s.walk * (1 - SHORTCUT_SAVING) && s.walk - s.walkOpen >= SHORTCUT_MIN_SAVED), hidden, nooks };
}

/**
 * Los rincones de la región (#254), uno detrás de otro. No se tocan las piezas
 * ni lo de alrededor de un lugar, de un atajo, de un secreto escondido (para no
 * delatarlo), de la entrada, de una posta ni de un sitio de la historia.
 */
function placeNooks(region: RegionSpec, tiles: TileKind[], guard: ExtrasGuard, shortcuts: readonly PlacedShortcut[], hidden: readonly PlacedHidden[]): PlacedNook[] {
  const { width, height, places, entrance } = guard;
  const fixed = Uint8Array.from(guard.pieces);
  const block = (p: Point, r: number): void => {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = p.x + dx;
        const y = p.y + dy;
        if (x >= 0 && y >= 0 && x < width && y < height) fixed[y * width + x] = 1;
      }
    }
  };
  for (const p of places) {
    for (let y = p.y - 2; y < p.y + p.height + 2; y++) for (let x = p.x - 2; x < p.x + p.width + 2; x++) block({ x, y }, 0);
  }
  for (const s of shortcuts) for (const p of [...s.cells, ...s.ends, ...s.landing]) block(p, SHORTCUT_GAP);
  for (const h of hidden) for (const p of [...h.passage, ...h.pocket, ...h.exits]) block(p, HIDDEN_GAP);
  for (const p of [...guard.keep, ...guard.posts.map((q) => q.at)]) block(p, 1);
  block(entrance, HIDDEN_GAP);
  const nooks: PlacedNook[] = [];
  for (const spec of region.nooks ?? []) {
    const placed = placeNook(tiles, spec, guard.shift(spec.near), { width, height, fixed, locked: guard.pieces, ...(guard.levels ? { levels: guard.levels } : {}) });
    if (!placed) continue;
    nooks.push(placed);
    for (const p of [...placed.cells, ...placed.trail]) block(p, 2);
  }
  return nooks;
}

/** Puentes del río: grupos de casillas de camino sobre el río, unidas en cruz. */
function riverBridges(tiles: readonly TileKind[], cells: readonly number[], width: number, crossable: (i: number) => boolean): number[][] {
  const on = new Set(cells.filter((i) => tiles[i] === 'path' && crossable(i)));
  const seen = new Set<number>();
  const groups: number[][] = [];
  for (const start of on) {
    if (seen.has(start)) continue;
    seen.add(start);
    const group = [start];
    for (let head = 0; head < group.length; head++) {
      const i = group[head] as number;
      const x = i % width;
      for (const n of [i - width, i + width, x > 0 ? i - 1 : -1, i + 1]) {
        if (n < 0 || seen.has(n) || !on.has(n) || (n === i + 1 && (i + 1) % width === 0)) continue;
        seen.add(n);
        group.push(n);
      }
    }
    groups.push(group.sort((a, b) => a - b));
  }
  return groups;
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
    if (reached[i] || !isWalkable(tiles[i])) continue;
    // Una escalera que no lleva a ningún sitio al que se llegue (lo bajo encerrado) vuelve a ser barranco.
    if (locked[i]) {
      if (tiles[i] === 'stairs') tiles[i] = 'cliff';
      continue;
    }
    // Se funde con lo que lo encierra, para no dejar un árbol suelto en mitad del agua (ni entre barrancos).
    const around = neighbors(i, width, height).map((n) => tiles[n]);
    const stony = around.includes('rock') || around.includes('cliff');
    tiles[i] = stony && !around.includes('tree') ? 'rock' : around.includes('tree') || !around.includes('water') ? 'tree' : 'water';
  }
}

/** Casilla (del mapa) de un sitio que no se tapa, como las anclas de `@kalku/content`. */
export function keepPoint(spot: KeepSpot, map: { readonly entrance: Point; readonly places: readonly PlacedPiece[] }): Point {
  const p = findKeepPoint(spot, map);
  if (!p) throw new RangeError(`Sitio que no se tapa sin lugar: ${JSON.stringify(spot)}`);
  return p;
}

/** Como `keepPoint`, pero undefined si el lugar no existe. */
function findKeepPoint(spot: KeepSpot, map: { readonly entrance: Point; readonly places: readonly PlacedPiece[] }): Point | undefined {
  const { entrance, places } = map;
  const base = spot.entrance
    ? entrance
    : spot.place !== undefined
      ? places.find((p) => p.id === spot.place)
      : spot.zone !== undefined
        ? places.find((p) => p.zone === spot.zone)
        : places.find((p) => p.zone === spot.gate)?.gate;
  return base ? { x: base.x + spot.dx, y: base.y + spot.dy } : undefined;
}

/**
 * Deja pisable cada sitio de la historia y, si el espesado lo ha dejado
 * encerrado, abre una senda de hierba hasta donde se llega desde la entrada.
 * Lo que se alcanza desde la entrada solo se vuelve a medir si algo ha
 * cambiado (así un mapa grande no hace una búsqueda entera por sitio).
 */
function openTrails(tiles: TileKind[], locked: Uint8Array, width: number, height: number, start: number, spots: readonly number[]): void {
  let reached: Uint8Array | undefined;
  for (const spot of spots) {
    if (locked[spot]) continue;
    if (!isWalkable(tiles[spot])) {
      tiles[spot] = 'grass';
      reached = undefined;
    }
    reached ??= Uint8Array.from(walkFrom(tiles, width, height, [start]), (d) => (d >= 0 ? 1 : 0));
    if (reached[spot]) continue;
    const seen = reached;
    const route = cheapestRoute(width, height, spot, (i) => seen[i] === 1, (i) => {
      if (locked[i]) return Number.POSITIVE_INFINITY;
      const kind = tiles[i];
      return isWalkable(kind) ? 1 : kind === 'tree' || kind === 'rock' ? 4 : Number.POSITIVE_INFINITY;
    });
    for (const i of route ?? []) {
      if (isWalkable(tiles[i])) continue;
      tiles[i] = 'grass';
      reached = undefined;
    }
  }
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
