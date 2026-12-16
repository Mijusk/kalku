import { describe, expect, it } from 'vitest';
import {
  generateRegion,
  HEAL_REACH,
  isWalkable,
  MIN_STAIRS,
  openGate,
  POST_MAX,
  POST_MIN,
  PRADERA_UNO,
  REGIONS,
  STAIRS_VIEW,
  walkFrom,
  type Point,
  type RegionMap,
  type RegionSpec,
} from '../src/index.js';

/**
 * Hito 13, parte 2: el río con puentes y vado (#233), la colina con sus
 * escaleras (#234) y las postas de Uni (#235). El mapa de verdad (semilla de
 * la región) cumple todo siempre; con otras semillas se comprueba que la regla
 * aguanta (lo que se sabe que no siempre se puede, con un margen).
 */

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 104_729 + 3);
const at = (map: RegionMap, p: Point): number => p.y * map.width + p.x;

/** El mapa con todas las zonas abiertas: lo que se puede pisar al final de la historia. */
function opened(map: RegionMap): RegionMap {
  let m = map;
  for (const p of map.places) if (p.gate) m = openGate(m, p.gate);
  return m;
}

/** Pasos andando desde la entrada (con las zonas abiertas); -1 si no se llega. */
function fromEntrance(map: RegionMap): Int32Array {
  const m = opened(map);
  return walkFrom(m.tiles, m.width, m.height, [at(m, map.entrance)]);
}

function crossingsOk(map: RegionMap, spec: RegionSpec): void {
  const reach = fromEntrance(map);
  const river = map.river;
  expect(river, spec.id).toBeDefined();
  if (!river) return;
  const onRiver = new Set(river.cells.map((p) => at(map, p)));
  for (const bridge of river.bridges) {
    expect(bridge.length, spec.id).toBeGreaterThan(0);
    expect(bridge.length, spec.id).toBeLessThanOrEqual(3);
    for (const p of bridge) {
      expect(onRiver.has(at(map, p)), `${spec.id} puente en (${p.x}, ${p.y})`).toBe(true);
      expect(map.tiles[at(map, p)]).toBe('path');
      expect(reach[at(map, p)], `${spec.id} puente en (${p.x}, ${p.y})`).toBeGreaterThanOrEqual(0);
    }
  }
  for (const p of river.ford) {
    expect(map.tiles[at(map, p)]).toBe('ford');
    expect(reach[at(map, p)], `${spec.id} vado en (${p.x}, ${p.y})`).toBeGreaterThanOrEqual(0);
  }
  // Cada cruce une dos orillas: de cada lado sale tierra que se pisa y a la que se llega.
  for (const cells of [...river.bridges, ...(river.ford.length > 0 ? [river.ford] : [])]) {
    const set = new Set(cells.map((p) => at(map, p)));
    const banks = new Set<number>();
    for (const p of cells) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = (p.y + dy) * map.width + p.x + dx;
        if (!set.has(n) && !onRiver.has(n) && isWalkable(map.tiles[n]) && (reach[n] ?? -1) >= 0) banks.add(n);
      }
    }
    expect(banks.size, `${spec.id} cruce en (${cells[0]?.x}, ${cells[0]?.y})`).toBeGreaterThanOrEqual(2);
  }
}

describe('río con puentes y vado (#233)', () => {
  it('cada región tiene un río, y en el mapa de verdad los puentes que pide, 3 como mucho, y un vado', () => {
    for (const spec of REGIONS) {
      expect(spec.river, spec.id).toBeDefined();
      const map = generateRegion(spec, spec.seed);
      crossingsOk(map, spec);
      expect(map.river?.bridges.length ?? 0, spec.id).toBeGreaterThanOrEqual(spec.river?.bridges ?? 0);
      expect(map.river?.bridges.length ?? 0, spec.id).toBeLessThanOrEqual(3);
      expect(map.river?.ford.length ?? 0, spec.id).toBeGreaterThan(0);
    }
  });

  it('con cualquier semilla, cada puente y cada vado une dos orillas a las que se llega andando', () => {
    for (const spec of REGIONS) for (const seed of SEEDS.slice(0, 20)) crossingsOk(generateRegion(spec, seed), spec);
  });

  it('en tierra firme (Pradera, Bosque y Montes) siempre salen los puentes que pide y casi siempre el vado', () => {
    for (const spec of REGIONS.filter((r) => r.id !== 'lago-reparto')) {
      let withoutFord = 0;
      for (const seed of SEEDS) {
        const map = generateRegion(spec, seed);
        expect(map.river?.bridges.length ?? 0, `${spec.id} ${seed}`).toBeGreaterThanOrEqual(spec.river?.bridges ?? 0);
        if ((map.river?.ford.length ?? 0) === 0) withoutFord++;
      }
      // En el Lago el río acaba en el agua grande y no siempre hay dónde; en el resto, casi siempre.
      expect(withoutFord, spec.id).toBeLessThanOrEqual(SEEDS.length * 0.05);
    }
  });

  it('con la misma semilla, el mismo río, los mismos puentes y el mismo vado', () => {
    for (const spec of REGIONS) {
      const a = generateRegion(spec, 7);
      const b = generateRegion(spec, 7);
      expect(a.river).toEqual(b.river);
      expect(a.stairs).toEqual(b.stairs);
      expect(a.posts).toEqual(b.posts);
    }
  });
});

/** Escaleras de una altura, juntando las casillas que se tocan (la de la cara sur ocupa dos). */
function stairGroups(map: RegionMap, hill: string): Point[][] {
  const cells = (map.stairs ?? []).filter((s) => s.hill === hill).map((s) => s.at);
  const groups: Point[][] = [];
  for (const p of cells) {
    const g = groups.find((list) => list.some((q) => Math.abs(q.x - p.x) + Math.abs(q.y - p.y) === 1));
    if (g) g.push(p);
    else groups.push([p]);
  }
  return groups;
}

/**
 * Lo alto se alcanza, cada altura tiene sus escaleras y siempre hay una a la
 * vista (media pantalla, `STAIRS_VIEW`). En la Pradera, desde cualquier casilla
 * de lo alto. En las alturas grandes de las regiones que han crecido, desde
 * cualquier casilla del borde de lo alto (debate de la parte 3: en medio de una
 * meseta de 40 casillas no se ve ningún borde, y no hace falta una escalera ahí).
 */
function heightsOk(map: RegionMap, spec: RegionSpec, label: string): void {
  const reach = fromEntrance(map);
  const levels = map.levels ?? [];
  for (const hill of spec.hills ?? []) {
    const groups = stairGroups(map, hill.id);
    expect(groups.length, `${label}: escaleras de ${hill.id}`).toBeGreaterThanOrEqual(MIN_STAIRS);
    for (const g of groups) for (const p of g) expect(reach[at(map, p)], `${label}: escalera en (${p.x}, ${p.y})`).toBeGreaterThanOrEqual(0);
  }
  const m = opened(map);
  const strict = spec.id === PRADERA_UNO.id;
  const level = (x: number, y: number): number => (x < 0 || y < 0 || x >= map.width || y >= map.height ? 0 : (levels[y * map.width + x] ?? 0));
  // Dentro de las piezas (un castillo en lo alto) se entra por su puerta: eso lo prueban las piezas.
  const inPiece = (x: number, y: number): boolean => map.places.some((p) => x >= p.x && y >= p.y && x < p.x + p.width && y < p.y + p.height);
  levels.forEach((l, i) => {
    if (l === 0) return;
    const x = i % map.width;
    const y = Math.floor(i / map.width);
    if (isWalkable(m.tiles[i]) && !inPiece(x, y)) expect(reach[i], `${label}: (${x}, ${y}) arriba sin llegar`).toBeGreaterThanOrEqual(0);
    const edge = m.tiles[i] === 'cliff' && (level(x - 1, y) < l || level(x + 1, y) < l || level(x, y - 1) < l || level(x, y + 1) < l);
    if (strict ? !isWalkable(m.tiles[i]) : !edge) return;
    const seen = (map.stairs ?? []).some((s) => Math.abs(s.at.x - x) <= STAIRS_VIEW.x && Math.abs(s.at.y - y) <= STAIRS_VIEW.y);
    expect(seen, `${label}: desde (${x}, ${y}) no se ve ninguna escalera`).toBe(true);
  });
}

/** Cuántas semillas no cumplen `heightsOk`. */
function heightsFailing(spec: RegionSpec, seeds: readonly number[]): number {
  let bad = 0;
  for (const seed of seeds) {
    try {
      heightsOk(generateRegion(spec, seed), spec, `semilla ${seed}`);
    } catch {
      bad++;
    }
  }
  return bad;
}

describe('alturas, barrancos y escaleras (#234)', () => {
  it('la Pradera y el Bosque tienen una altura, los Montes dos (una dentro de otra: tres niveles) y el Lago ninguna', () => {
    const expected: Record<string, { hills: number; levels: number }> = {
      'pradera-uno': { hills: 1, levels: 2 },
      'bosque-decenas': { hills: 1, levels: 2 },
      'montes-tablas': { hills: 2, levels: 3 },
      'lago-reparto': { hills: 0, levels: 1 },
      'valle-mercado': { hills: 0, levels: 1 },
      'costa-espejos': { hills: 0, levels: 1 },
      'cumbres-viento': { hills: 1, levels: 2 },
    };
    for (const spec of REGIONS) {
      const want = expected[spec.id];
      expect(want, spec.id).toBeDefined();
      expect(spec.hills?.length ?? 0, spec.id).toBe(want?.hills);
      expect(new Set(generateRegion(spec, spec.seed).levels ?? [0]).size, spec.id).toBe(want?.levels);
    }
  });

  it('en el mapa de verdad de cada región: dos escaleras o más por altura, se llega a todo lo alto y siempre hay una escalera a la vista', () => {
    for (const spec of REGIONS) heightsOk(generateRegion(spec, spec.seed), spec, `${spec.id}, semilla de verdad`);
  });

  it('con otras semillas: en la Pradera y el Bosque, siempre; en los Montes, casi siempre (9 de cada 10)', () => {
    for (const seed of SEEDS) heightsOk(generateRegion(PRADERA_UNO, seed), PRADERA_UNO, `semilla ${seed}`);
    const bosque = REGIONS.find((r) => r.id === 'bosque-decenas');
    const montes = REGIONS.find((r) => r.id === 'montes-tablas');
    if (!bosque || !montes) throw new Error('faltan regiones');
    for (const seed of SEEDS) heightsOk(generateRegion(bosque, seed), bosque, `bosque, semilla ${seed}`);
    expect(heightsFailing(montes, SEEDS)).toBeLessThanOrEqual(SEEDS.length * 0.1);
  });

  it('el barranco no se pisa y las escaleras sí', () => {
    expect(isWalkable('cliff')).toBe(false);
    expect(isWalkable('stairs')).toBe(true);
    expect(isWalkable('ford')).toBe(true);
  });
});

/** Distancia andando de cada posta al lugar más cercano (enlace o entrada de sala) y la peor hierba alta. */
function postsOf(map: RegionMap): { toPlace: number[]; worstGrass: number } {
  const m = opened(map);
  const important = map.places.flatMap((p) => [p.link, ...(p.door ? [p.door] : [])]).map((p) => at(m, p));
  const toPlace = walkFrom(m.tiles, m.width, m.height, important);
  const heal = walkFrom(m.tiles, m.width, m.height, [at(m, map.places[0]?.link ?? map.entrance), ...(map.posts ?? []).map((p) => at(m, p.at))]);
  const reach = fromEntrance(map);
  let worstGrass = 0;
  m.tiles.forEach((t, i) => {
    if (t === 'tallGrass' && (reach[i] ?? -1) >= 0) worstGrass = Math.max(worstGrass, heal[i] ?? Number.POSITIVE_INFINITY);
  });
  return { toPlace: (map.posts ?? []).map((p) => toPlace[at(m, p.at)] ?? -1), worstGrass };
}

describe('postas de Uni (#235)', () => {
  it('una por barrio, en el camino y se llega andando', () => {
    for (const spec of REGIONS) {
      for (const seed of [spec.seed, ...SEEDS.slice(0, 10)]) {
        const map = generateRegion(spec, seed);
        const reach = fromEntrance(map);
        expect((map.posts ?? []).map((p) => p.district).sort(), spec.id).toEqual((spec.districts ?? []).map((d) => d.id).sort());
        for (const post of map.posts ?? []) {
          expect(map.tiles[at(map, post.at)], `${spec.id} ${post.district}`).toBe('path');
          expect(reach[at(map, post.at)], `${spec.id} ${post.district}`).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it(`en todas las regiones, cada posta a ${POST_MIN}–${POST_MAX} casillas andando del lugar más cercano, con cualquier semilla`, () => {
    for (const spec of REGIONS) {
      for (const seed of [spec.seed, ...SEEDS]) {
        for (const d of postsOf(generateRegion(spec, seed)).toPlace) {
          expect(d, `${spec.id}, semilla ${seed}`).toBeGreaterThanOrEqual(POST_MIN);
          expect(d, `${spec.id}, semilla ${seed}`).toBeLessThanOrEqual(POST_MAX);
        }
      }
    }
  });

  it(`desde cualquier hierba alta, una posta o la casa del corazón a ${HEAL_REACH} casillas o menos (casi siempre con otras semillas)`, () => {
    for (const spec of REGIONS) {
      expect(postsOf(generateRegion(spec, spec.seed)).worstGrass, spec.id).toBeLessThanOrEqual(HEAL_REACH);
      let far = 0;
      for (const seed of SEEDS) if (postsOf(generateRegion(spec, seed)).worstGrass > HEAL_REACH) far++;
      expect(far, spec.id).toBeLessThanOrEqual(SEEDS.length * 0.1);
    }
  });
});
