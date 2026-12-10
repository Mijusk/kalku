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

function heightsOk(map: RegionMap, spec: RegionSpec, label: string): void {
  const reach = fromEntrance(map);
  const levels = map.levels ?? [];
  for (const hill of spec.hills ?? []) {
    const groups = stairGroups(map, hill.id);
    expect(groups.length, `${label}: escaleras de ${hill.id}`).toBeGreaterThanOrEqual(MIN_STAIRS);
    for (const g of groups) for (const p of g) expect(reach[at(map, p)], `${label}: escalera en (${p.x}, ${p.y})`).toBeGreaterThanOrEqual(0);
  }
  const m = opened(map);
  levels.forEach((level, i) => {
    if (level === 0 || !isWalkable(m.tiles[i])) return;
    const x = i % map.width;
    const y = Math.floor(i / map.width);
    // Ninguna casilla de lo alto queda sin llegar, y desde todas se ve una escalera (media pantalla).
    expect(reach[i], `${label}: (${x}, ${y}) arriba sin llegar`).toBeGreaterThanOrEqual(0);
    const seen = (map.stairs ?? []).some((s) => Math.abs(s.at.x - x) <= STAIRS_VIEW.x && Math.abs(s.at.y - y) <= STAIRS_VIEW.y);
    expect(seen, `${label}: desde (${x}, ${y}) no se ve ninguna escalera`).toBe(true);
  });
}

describe('alturas, barrancos y escaleras (#234)', () => {
  it('por ahora solo la Pradera tiene una colina, y solo una', () => {
    for (const spec of REGIONS) expect(spec.hills?.length ?? 0, spec.id).toBe(spec.id === PRADERA_UNO.id ? 1 : 0);
    const map = generateRegion(PRADERA_UNO, PRADERA_UNO.seed);
    expect(new Set(map.levels).size).toBe(2);
  });

  it('en el mapa de verdad y con cualquier semilla: dos escaleras o más, se llega a todo lo alto y siempre hay una escalera a la vista', () => {
    heightsOk(generateRegion(PRADERA_UNO, PRADERA_UNO.seed), PRADERA_UNO, 'semilla de verdad');
    for (const seed of SEEDS) heightsOk(generateRegion(PRADERA_UNO, seed), PRADERA_UNO, `semilla ${seed}`);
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

  it(`en la Pradera, cada posta a ${POST_MIN}–${POST_MAX} casillas andando del lugar más cercano, con cualquier semilla`, () => {
    for (const seed of [PRADERA_UNO.seed, ...SEEDS]) {
      for (const d of postsOf(generateRegion(PRADERA_UNO, seed)).toPlace) {
        expect(d, `semilla ${seed}`).toBeGreaterThanOrEqual(POST_MIN);
        expect(d, `semilla ${seed}`).toBeLessThanOrEqual(POST_MAX);
      }
    }
  });

  it(`en las regiones que aún no han crecido, ninguna posta a más de ${POST_MAX} casillas de un lugar`, () => {
    for (const spec of REGIONS) {
      for (const seed of [spec.seed, ...SEEDS.slice(0, 10)]) {
        for (const d of postsOf(generateRegion(spec, seed)).toPlace) expect(d, `${spec.id} ${seed}`).toBeLessThanOrEqual(POST_MAX);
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
