import { beforeAll, describe, expect, it } from 'vitest';
import {
  ARENA_PRADERA,
  CLEARING_RADIUS,
  generateRegion,
  generateTerrain,
  isReachable,
  isWalkable,
  neighbors,
  parsePiece,
  PIECE_LEGEND,
  PRADERA_UNO,
  PUEBLO_PRADERA,
  REGIONS,
  type PieceSpec,
  type Point,
  type RegionMap,
  type RegionSpec,
  type TileKind,
  type WorldMap,
} from '../src/index.js';

const SEEDS = Array.from({ length: 1_000 }, (_, i) => i * 104_729 + 3);

/**
 * Los mapas de cada región con las 200 primeras semillas, hechos una sola vez
 * para las pruebas que los recorren todos (con las regiones grandes, hacerlos
 * dos veces pasaba del tiempo de una prueba).
 */
let regionMaps: { spec: RegionSpec; maps: RegionMap[] }[] | undefined;
function mapsOfEveryRegion(): { spec: RegionSpec; maps: RegionMap[] }[] {
  regionMaps ??= REGIONS.map((spec) => ({ spec, maps: SEEDS.slice(0, 200).map((seed) => generateRegion(spec, seed)) }));
  return regionMaps;
}
/** Tiempo para hacer los 800 mapas la primera vez. */
const MAKE_MAPS_TIMEOUT = 120_000;
/** Las pruebas que hacen 101 mapas de cada región: con seis regiones grandes pasan de los 20 s por defecto. */
const REGION_LOOP_TIMEOUT = 120_000;

/**
 * Lo que había en el terreno de la parte de dentro bajo la casilla `i` del mapa
 * (el mapa lleva el borde natural alrededor, #229). Fuera de la parte de dentro, nada.
 */
function terrainUnder(map: RegionMap, terrain: readonly TileKind[], i: number): TileKind | undefined {
  const inner = map.interior ?? { x: 0, y: 0, width: map.width, height: map.height };
  const x = (i % map.width) - inner.x;
  const y = Math.floor(i / map.width) - inner.y;
  if (x < 0 || y < 0 || x >= inner.width || y >= inner.height) return undefined;
  return terrain[y * inner.width + x];
}

/** Donde empieza y acaba cada camino: entrada, enlaces y salidas por el borde (con su claro). */
function clearingStops(map: RegionMap): Point[] {
  return [map.entrance, ...map.places.map((p) => p.link), ...(map.exits ?? []).filter((e) => !e.entrance).map((e) => e.start)];
}

function bossTile(map: RegionMap): Point {
  const i = map.tiles.indexOf('boss');
  expect(i).toBeGreaterThanOrEqual(0);
  return { x: i % map.width, y: Math.floor(i / map.width) };
}

/**
 * Casillas donde el agua del terreno se quita a propósito: el río (#233), que
 * se cruza con puentes puestos adrede y se lleva las charcas de su orilla, y
 * lo alto de las colinas (#234), que no tiene charcas. Ahí el agua del terreno
 * no cuenta para los puentes que se ponen sin querer.
 */
function riverBanks(map: RegionMap): Set<number> {
  const near = new Set<number>();
  for (const p of map.river?.cells ?? []) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) near.add((p.y + dy) * map.width + p.x + dx);
    }
  }
  map.levels?.forEach((level, i) => {
    if (level > 0) near.add(i);
  });
  return near;
}

/** Casillas de cada pieza colocada, en coordenadas del mapa. */
function pieceCells(map: RegionMap): Set<number> {
  const cells = new Set<number>();
  for (const p of map.places) {
    for (let dy = 0; dy < p.height; dy++) {
      for (let dx = 0; dx < p.width; dx++) cells.add((p.y + dy) * map.width + p.x + dx);
    }
  }
  return cells;
}

describe('salas de una idea (#118)', () => {
  beforeAll(() => void mapsOfEveryRegion(), MAKE_MAPS_TIMEOUT);

  it('cada sala tiene su entrada (R) en el borde de los árboles y se llega andando, con cualquier semilla', () => {
    for (const { spec, maps } of mapsOfEveryRegion()) {
      const rooms = spec.places.filter((p) => p.room !== undefined);
      expect(rooms.length, spec.id).toBe(4);
      for (const map of maps) {
        for (const place of map.places.filter((p) => p.room !== undefined)) {
          expect(place.door, place.id).toBeDefined();
          if (!place.door) continue;
          expect(map.tiles[place.door.y * map.width + place.door.x]).toBe('path');
          expect(isReachable(map, map.entrance, place.door)).toBe(true);
        }
      }
    }
  });

  /** Casillas de camino que eran agua (pasarelas), fuera de las piezas y de los claros. */
  function bridgesOf(spec: (typeof REGIONS)[number]): number {
    const map = generateRegion(spec, spec.seed);
    const terrain = generateTerrain(spec, spec.seed);
    const cells = pieceCells(map);
    const banks = riverBanks(map);
    const stops = clearingStops(map);
    const inClearing = (i: number): boolean =>
      stops.some((p) => Math.abs((i % map.width) - p.x) + Math.abs(Math.floor(i / map.width) - p.y) <= CLEARING_RADIUS);
    return map.tiles.filter((t, i) => t === 'path' && !cells.has(i) && !banks.has(i) && !inClearing(i) && terrainUnder(map, terrain.tiles, i) === 'water').length;
  }

  it('el mapa de verdad (semilla fija) no necesita ningún puente para llegar a todo (salvo el Lago y los del río)', () => {
    for (const spec of REGIONS) {
      if (spec.id === 'lago-reparto') continue;
      expect(bridgesOf(spec), spec.id).toBe(0);
    }
  });

  it('el Lago del Reparto sí tiene pasarelas sobre el agua (#166)', () => {
    const lago = REGIONS.find((r) => r.id === 'lago-reparto');
    if (!lago) throw new Error('falta el Lago');
    expect(bridgesOf(lago)).toBeGreaterThan(3);
  });
});

describe('gran hito de cada región (#120)', () => {
  beforeAll(() => void mapsOfEveryRegion(), MAKE_MAPS_TIMEOUT);

  it('hay uno por región, no se pisa y se llega andando hasta él, con cualquier semilla', () => {
    for (const { spec, maps } of mapsOfEveryRegion()) {
      expect(spec.places.filter((p) => p.landmark !== undefined).length, spec.id).toBe(1);
      for (const map of maps) {
        const place = map.places.find((p) => p.landmark !== undefined);
        if (!place) throw new Error('falta el gran hito');
        let tiles = 0;
        for (let y = place.y; y < place.y + place.height; y++) {
          for (let x = place.x; x < place.x + place.width; x++) {
            if (map.tiles[y * map.width + x] !== 'landmark') continue;
            tiles++;
            expect(isWalkable('landmark')).toBe(false);
          }
        }
        expect(tiles).toBeGreaterThanOrEqual(15);
        expect(isReachable(map, map.entrance, place.link)).toBe(true);
      }
    }
  });
});

describe('generateRegion: Pradera Uno', () => {
  const maps = SEEDS.map((seed) => ({ seed, map: generateRegion(PRADERA_UNO, seed) }));

  it('con la misma semilla sale exactamente el mismo mapa', () => {
    for (const seed of [0, 42, 4_294_967_295]) {
      expect(generateRegion(PRADERA_UNO, seed)).toEqual(generateRegion(PRADERA_UNO, seed));
    }
  });

  it('con 1.000 semillas siempre se puede ir andando de la entrada al pueblo y al jefe', () => {
    for (const { map } of maps) {
      expect(map.tiles[map.entrance.y * map.width + map.entrance.x]).toBe('path');
      for (const place of map.places) expect(isReachable(map, map.entrance, place.link)).toBe(true);
      expect(isReachable(map, map.entrance, bossTile(map))).toBe(true);
    }
  });

  it('las piezas aparecen exactamente como están escritas', () => {
    for (const { map } of maps) {
      for (const [k, place] of map.places.entries()) {
        const spec = PRADERA_UNO.places[k];
        expect(spec).toBeDefined();
        if (spec === undefined) continue;
        spec.piece.rows.forEach((row, dy) => {
          const written = Array.from(row, (char) => PIECE_LEGEND[char]);
          const actual = map.tiles.slice((place.y + dy) * map.width + place.x, (place.y + dy) * map.width + place.x + place.width);
          expect(actual).toEqual(written);
        });
      }
    }
  });

  it('ninguna pieza se sale del mapa ni se pisa con otra', () => {
    const map = generateRegion(PRADERA_UNO, 42);
    expect(map.places.map((p) => p.id)).toEqual([
      'pueblo-pradera',
      'arena-pradera',
      'zona-puente',
      'zona-cueva',
      'zona-zarzas',
      'sala-tablones',
      'sala-balanza',
      'sala-rana',
      'sala-tres-pruebas',
      'torre-reloj',
    ]);
    let cellsInPieces = 0;
    for (const p of map.places) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x + p.width).toBeLessThanOrEqual(map.width);
      expect(p.y + p.height).toBeLessThanOrEqual(map.height);
      cellsInPieces += p.width * p.height;
    }
    // Si dos piezas se pisaran, habría menos casillas distintas que la suma de sus áreas.
    expect(pieceCells(map).size).toBe(cellsInPieces);
  });

  it('el camino esquiva el agua: solo pone un puente si no hay otra forma de llegar, y es raro', () => {
    let seedsWithBridge = 0;
    for (const { seed, map } of maps) {
      const terrain = generateTerrain(PRADERA_UNO, seed);
      const pieces = pieceCells(map);
      const banks = riverBanks(map);
      const stops = clearingStops(map);
      // El agua de los claros alrededor de la entrada y los enlaces se quita a propósito: no es puente.
      // Los puentes del río (#233) tampoco: se ponen a propósito.
      const inClearing = (i: number): boolean =>
        stops.some((p) => Math.abs((i % map.width) - p.x) + Math.abs(Math.floor(i / map.width) - p.y) <= CLEARING_RADIUS);
      // El sendero de un rincón (#254) solo se talla en tierra (la que quedó al quitar charcas): tampoco es puente.
      const trails = new Set((map.nooks ?? []).flatMap((n) => n.trail.map((p) => p.y * map.width + p.x)));
      const isBridge = (t: TileKind, i: number): boolean =>
        t === 'path' && !pieces.has(i) && !banks.has(i) && !inClearing(i) && !trails.has(i) && terrainUnder(map, terrain.tiles, i) === 'water';
      if (!map.tiles.some(isBridge)) continue;
      seedsWithBridge++;

      // Con el agua que había al trazar el camino (la del terreno, menos los claros) y todos los
      // árboles talados, no debe haber otra forma de llegar. La limpieza final puede quitar agua
      // suelta junto al puente, por eso se mira el agua del terreno y no la del mapa final.
      // El camino no atraviesa piezas, así que por dentro de ellas solo cuenta el enlace.
      const links = new Set(stops.map((p) => p.y * map.width + p.x));
      const corridors = new Set((map.exits ?? []).flatMap((e) => e.corridor.map((p) => p.y * map.width + p.x)));
      const withoutBridge: WorldMap = {
        ...map,
        tiles: map.tiles.map((t, i): TileKind => {
          if (pieces.has(i)) return links.has(i) ? t : 'house';
          // El borde natural (#229) también se limpia al final: de él solo cuentan sus caminos de salida.
          if (terrainUnder(map, terrain.tiles, i) === undefined) return corridors.has(i) ? t : 'water';
          if (terrainUnder(map, terrain.tiles, i) === 'water' && !inClearing(i)) return 'water';
          return t === 'tree' ? 'grass' : t;
        }),
      };
      // Las salidas por el borde (#229) también tienen que llegar a los caminos.
      const reachesAll = stops.every((p) => isReachable(withoutBridge, map.entrance, p));
      expect(reachesAll, `semilla ${seed}: el puente se podía evitar`).toBe(false);
    }
    // Con las 4 salas (#118) hay más ramales que pueden quedar rodeados de agua en un terreno al azar:
    // antes salía en un 2,4 % de las semillas y luego en un 4,2 %. Con el Castillo de las Sumas y la
    // Torre de las Restas (hito 11) las zonas son más grandes y sale en un 5,9 %. El mapa de verdad
    // (semilla fija) no tiene puente: lo comprueba «el mapa de verdad (semilla fija) no necesita ningún puente».
    expect(seedsWithBridge).toBeLessThanOrEqual(SEEDS.length * 0.065);
  });

  it('fuera de las piezas no quedan árboles ni agua sueltos', () => {
    for (const { map } of maps.slice(0, 200)) {
      const pieces = pieceCells(map);
      map.tiles.forEach((t, i) => {
        if (pieces.has(i) || (t !== 'tree' && t !== 'water')) return;
        expect(neighbors(i, map.width, map.height).some((n) => map.tiles[n] === t)).toBe(true);
      });
    }
  });

  it('las piezas de casas, tienda y jefe solo salen de las piezas', () => {
    for (const { map } of maps.slice(0, 200)) {
      const pieces = pieceCells(map);
      map.tiles.forEach((t, i) => {
        if (t === 'house' || t === 'shop' || t === 'boss') expect(pieces.has(i)).toBe(true);
      });
    }
  });
});

describe('generateRegion: regiones no válidas', () => {
  const base: RegionSpec = PRADERA_UNO;

  it('rechaza piezas que se salen del mapa', () => {
    expect(() => generateRegion({ ...base, places: [{ piece: ARENA_PRADERA, x: 55, y: 0 }] }, 1)).toThrow(RangeError);
    expect(() => generateRegion({ ...base, places: [{ piece: ARENA_PRADERA, x: 0, y: 36 }] }, 1)).toThrow(RangeError);
    expect(() => generateRegion({ ...base, places: [{ piece: ARENA_PRADERA, x: -1, y: 5 }] }, 1)).toThrow(RangeError);
  });

  it('rechaza piezas que se pisan o tapan la entrada', () => {
    expect(() =>
      generateRegion(
        {
          ...base,
          places: [
            { piece: PUEBLO_PRADERA, x: 10, y: 10 },
            { piece: ARENA_PRADERA, x: 20, y: 16 },
          ],
        },
        1,
      ),
    ).toThrow(/se pisa/);
    expect(() => generateRegion({ ...base, places: [{ piece: PUEBLO_PRADERA, x: 0, y: base.entrance.y - 2 }] }, 1)).toThrow(/entrada/);
  });

  it('rechaza una entrada que no está en el borde', () => {
    expect(() => generateRegion({ ...base, entrance: { x: 5, y: 5 } }, 1)).toThrow(RangeError);
    expect(() => generateRegion({ ...base, entrance: { x: 60, y: 5 } }, 1)).toThrow(RangeError);
  });

  it('avisa si no hay forma de llegar a un lugar', () => {
    // El enlace del pueblo da justo contra la pared de la arena.
    const blocked: RegionSpec = {
      ...base,
      places: [
        { piece: PUEBLO_PRADERA, x: 20, y: 5 },
        { piece: ARENA_PRADERA, x: 21, y: 12 },
      ],
    };
    expect(() => generateRegion(blocked, 1)).toThrow(/No hay forma de llegar/);
  });
});

describe('parsePiece', () => {
  it('traduce cada letra con la leyenda', () => {
    const grid = parsePiece(ARENA_PRADERA);
    expect(grid).toHaveLength(7);
    expect(grid[3]).toEqual(['path', 'path', 'path', 'grass', 'boss', 'grass', 'grass', 'tree']);
  });

  it('rechaza piezas mal escritas', () => {
    const ok: PieceSpec = { id: 'prueba', rows: ['#.', '..'], link: { x: 0, y: 0 } };
    expect(() => parsePiece(ok)).not.toThrow();
    expect(() => parsePiece({ ...ok, rows: [] })).toThrow(/vacía/);
    expect(() => parsePiece({ ...ok, rows: ['#.', '...'] })).toThrow(/mide/);
    expect(() => parsePiece({ ...ok, rows: ['#X', '..'] })).toThrow(/desconocida/);
    expect(() => parsePiece({ ...ok, rows: ['#.', '.C'], link: { x: 1, y: 1 } })).toThrow(/pisar/);
    expect(() => parsePiece({ ...ok, rows: ['...', '...', '...'], link: { x: 1, y: 1 } })).toThrow(/borde/);
  });
});

describe('isReachable', () => {
  const kinds: Record<string, TileKind> = { '.': 'grass', T: 'tree', A: 'water' };
  const map = (rows: string[]): WorldMap => ({
    width: rows[0]?.length ?? 0,
    height: rows.length,
    tiles: rows.flatMap((r) => Array.from(r, (c) => kinds[c] ?? 'grass')),
  });

  it('busca por casillas transitables en cruz, sin diagonales', () => {
    const open = map(['..A', 'A.A', 'A..']);
    expect(isReachable(open, { x: 0, y: 0 }, { x: 2, y: 2 })).toBe(true);
    const diagonal = map(['.A', 'A.']);
    expect(isReachable(diagonal, { x: 0, y: 0 }, { x: 1, y: 1 })).toBe(false);
    const wall = map(['.T.', '.T.', '.T.']);
    expect(isReachable(wall, { x: 0, y: 0 }, { x: 2, y: 0 })).toBe(false);
    expect(isReachable(wall, { x: 0, y: 0 }, { x: 5, y: 0 })).toBe(false);
  });
});

describe('generateRegion: todas las regiones', () => {
  it('cada casilla transitable se alcanza andando desde la entrada (las puertas cuentan como paso)', () => {
    for (const region of REGIONS) {
      for (const seed of [region.seed, ...SEEDS.slice(0, 100)]) {
        const map = generateRegion(region, seed);
        const passable = map.tiles.map((t) => (t === 'gate' ? 'grass' : t));
        const open: WorldMap = { ...map, tiles: passable };
        const start = map.entrance.y * map.width + map.entrance.x;
        const seen = new Set([start]);
        const queue = [start];
        for (let h = 0; h < queue.length; h++) {
          for (const n of neighbors(queue[h] as number, map.width, map.height)) {
            if (!seen.has(n) && isWalkable(open.tiles[n])) {
              seen.add(n);
              queue.push(n);
            }
          }
        }
        const pieces = pieceCells(map);
        map.tiles.forEach((t, i) => {
          if (pieces.has(i) || !isWalkable(t)) return;
          expect(seen.has(i), `${region.id} semilla ${seed}: casilla ${i % map.width},${Math.floor(i / map.width)} aislada`).toBe(true);
        });
      }
    }
  }, REGION_LOOP_TIMEOUT);

  it('fuera de las piezas no quedan árboles ni agua sueltos', () => {
    for (const region of REGIONS) {
      for (const seed of [region.seed, ...SEEDS.slice(0, 100)]) {
        const map = generateRegion(region, seed);
        const pieces = pieceCells(map);
        map.tiles.forEach((t, i) => {
          if (pieces.has(i) || (t !== 'tree' && t !== 'water')) return;
          expect(neighbors(i, map.width, map.height).some((n) => map.tiles[n] === t)).toBe(true);
        });
      }
    }
  }, REGION_LOOP_TIMEOUT);
});
