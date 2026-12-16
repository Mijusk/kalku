import { describe, expect, it } from 'vitest';
import {
  BORDER_SOLID,
  borderRing,
  generateRegion,
  isReachable,
  isWalkable,
  keepPoint,
  mapReport,
  neighbors,
  REGIONS,
  type Point,
  type RegionMap,
  type RegionSpec,
} from '../src/index.js';

/**
 * Un mundo más grande (hito 13, #227–#232): borde natural, barrios, vueltas
 * en los caminos y la mezcla de cada barrio. Todo con semilla: se prueba con
 * la semilla de verdad de cada región y con muchas al azar.
 */
const SEEDS = Array.from({ length: 120 }, (_, i) => i * 104_729 + 3);

const maps = REGIONS.map((spec) => ({ spec, real: generateRegion(spec, spec.seed), random: SEEDS.map((seed) => generateRegion(spec, seed)) }));

/** Pasos andando desde `from` hasta cada casilla (-1 si no se llega). */
function walkDistances(map: RegionMap, from: Point): Int32Array {
  const dist = new Int32Array(map.tiles.length).fill(-1);
  const start = from.y * map.width + from.x;
  dist[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] as number;
    for (const n of neighbors(i, map.width, map.height)) {
      if (dist[n] !== -1 || !isWalkable(map.tiles[n])) continue;
      dist[n] = (dist[i] as number) + 1;
      queue.push(n);
    }
  }
  return dist;
}

describe('el mismo mapa para todos', () => {
  it('con la misma región y semilla sale siempre el mismo mapa, con sus barrios', () => {
    for (const { spec, real } of maps) {
      const again = generateRegion(spec, spec.seed);
      expect(again.tiles).toEqual(real.tiles);
      expect(again.districtOf).toEqual(real.districtOf);
      expect(again.exits).toEqual(real.exits);
    }
  });

  it('la parte de dentro mide lo mismo que antes y el borde añade 4 casillas por lado', () => {
    for (const { spec, real } of maps) {
      expect(real.interior).toEqual({ x: 4, y: 4, width: spec.width, height: spec.height });
      expect(real.width).toBe(spec.width + 8);
      expect(real.height).toBe(spec.height + 8);
    }
  });
});

describe('borde natural (#229)', () => {
  it('los anillos de fuera no se pisan, salvo los caminos de salida', () => {
    for (const { real, random } of maps) {
      for (const map of [real, ...random]) {
        const corridors = new Set((map.exits ?? []).flatMap((e) => e.corridor.map((p) => p.y * map.width + p.x)));
        map.tiles.forEach((t, i) => {
          const x = i % map.width;
          const y = Math.floor(i / map.width);
          if (borderRing(x, y, map.width, map.height) < BORDER_SOLID && !corridors.has(i)) expect(isWalkable(t)).toBe(false);
        });
        expect(mapReport(map).borderWalkable).toBe(0);
      }
    }
  });

  it('cada salida cruza el borde hasta el final del mapa y se llega andando desde la entrada', () => {
    for (const { spec, real, random } of maps) {
      const exits = spec.border?.exits.length ?? 0;
      for (const map of [real, ...random]) {
        expect(map.exits?.length, spec.id).toBe(exits + 1);
        expect(map.exits?.filter((e) => e.entrance).length).toBe(1);
        for (const exit of map.exits ?? []) {
          const last = exit.corridor[exit.corridor.length - 1];
          if (!last) throw new Error('salida sin casillas');
          expect(borderRing(last.x, last.y, map.width, map.height)).toBe(0);
          for (const p of exit.corridor) expect(map.tiles[p.y * map.width + p.x]).toBe('path');
          expect(isReachable(map, map.entrance, last)).toBe(true);
          if (!exit.entrance) expect(exit.to).toBeDefined();
        }
      }
    }
  });
});

describe('barrios (#232)', () => {
  it('cada casilla es de un barrio, cada barrio tiene casillas y su centro es suyo', () => {
    for (const { spec, real } of maps) {
      const count = spec.districts?.length ?? 0;
      expect(count, spec.id).toBeGreaterThanOrEqual(3);
      expect(count).toBeLessThanOrEqual(4);
      const of = real.districtOf ?? [];
      expect(of.length).toBe(real.tiles.length);
      for (let d = 0; d < count; d++) expect(of.filter((k) => k === d).length).toBeGreaterThan(100);
      real.districts?.forEach((d, k) => expect(of[d.center.y * real.width + d.center.x]).toBe(k));
    }
  });

  it('cada barrio tiene al menos una vuelta en el mapa de verdad (#231)', () => {
    for (const { spec, real } of maps) {
      const report = mapReport(real);
      for (const d of spec.districts ?? []) expect(report.loopsByDistrict[d.id] ?? 0, `${spec.id}/${d.id}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('con semillas al azar, casi todos los barrios tienen vuelta', () => {
    let districts = 0;
    let withoutLoop = 0;
    for (const { spec, random } of maps) {
      for (const map of random) {
        const report = mapReport(map);
        for (const d of spec.districts ?? []) {
          districts++;
          if (!report.loopsByDistrict[d.id]) withoutLoop++;
        }
      }
    }
    // Medido: 7 de 2600 barrios sin vuelta con 200 semillas por región.
    expect(withoutLoop).toBeLessThanOrEqual(districts * 0.01);
  });
});

describe('caminos y lo que se pisa (#231)', () => {
  it('en el mapa de verdad ninguna punta del camino acaba en nada y se pisa entre el 50 y el 60 % de dentro', () => {
    for (const { spec, real } of maps) {
      const report = mapReport(real);
      expect(report.emptyDeadEnds, spec.id).toEqual([]);
      expect(report.walkable, spec.id).toBeGreaterThanOrEqual(0.5);
      expect(report.walkable, spec.id).toBeLessThanOrEqual(0.6);
    }
  });

  it('con semillas al azar las puntas a nada son rarísimas y lo que se pisa no se va lejos', () => {
    let withEmpty = 0;
    let total = 0;
    for (const { spec, random } of maps) {
      for (const map of random) {
        total++;
        const report = mapReport(map);
        if (report.emptyDeadEnds.length > 0) withEmpty++;
        expect(report.walkable, spec.id).toBeGreaterThanOrEqual(0.45);
        expect(report.walkable, spec.id).toBeLessThanOrEqual(0.7);
      }
    }
    expect(withEmpty).toBeLessThanOrEqual(total * 0.02);
  });

  it('los sitios de la historia (`keep`) se pisan y se llega a ellos en el mapa de verdad', () => {
    for (const { spec, real } of maps) {
      expect(spec.keep?.length ?? 0, spec.id).toBeGreaterThan(0);
      for (const spot of spec.keep ?? []) {
        const p = keepPoint(spot, real);
        expect(isWalkable(real.tiles[p.y * real.width + p.x]), `${spec.id} ${JSON.stringify(spot)}`).toBe(true);
        expect(isReachable(real, real.entrance, p), `${spec.id} ${JSON.stringify(spot)}`).toBe(true);
      }
    }
  });

  it('espesar los barrios nunca alarga lo que se anda de la entrada a cada lugar ni a los sitios de la historia (#205)', () => {
    for (const { spec } of maps) {
      // Sin espesar (blocked 0) las vueltas y el resto salen igual: solo cambia lo que se tapa.
      const open: RegionSpec = { ...spec, districts: (spec.districts ?? []).map((d) => ({ ...d, blocked: 0 })) };
      for (const seed of [spec.seed, ...SEEDS.slice(0, 40)]) {
        const dense = generateRegion(spec, seed);
        const light = generateRegion(open, seed);
        const a = walkDistances(dense, dense.entrance);
        const b = walkDistances(light, light.entrance);
        for (const place of dense.places) {
          const i = place.link.y * dense.width + place.link.x;
          expect(a[i], `${spec.id} ${seed} ${place.id}`).toBeGreaterThan(0);
          expect(a[i] as number, `${spec.id} ${seed} ${place.id}`).toBeLessThanOrEqual(b[i] as number);
        }
        // Con otras semillas un sitio de la historia puede caer en el agua del terreno; lo que se
        // alcanzaba sin espesar se sigue alcanzando, y sin andar más.
        for (const spot of spec.keep ?? []) {
          const p = keepPoint(spot, dense);
          const i = p.y * dense.width + p.x;
          if ((b[i] as number) < 0) continue;
          expect(a[i], `${spec.id} ${seed} ${JSON.stringify(spot)}`).toBeGreaterThanOrEqual(0);
          expect(a[i] as number, `${spec.id} ${seed} ${JSON.stringify(spot)}`).toBeLessThanOrEqual(b[i] as number);
        }
      }
    }
  }, 120_000); // genera cada región dos veces (con y sin espesar) con todas las semillas: con seis regiones pasa de los 20 s
});

describe('rapidez (#228)', () => {
  it('un mapa de 96 × 64 se genera en menos de 50 ms', () => {
    const base = REGIONS[0];
    if (!base) throw new Error('falta Pradera Uno');
    // 88 × 56 por dentro y 4 casillas de borde por cada lado: 96 × 64 en total.
    const big: RegionSpec = { ...base, width: 88, height: 56 };
    expect(generateRegion(big, 1).width).toBe(96);
    for (let k = 0; k < 3; k++) generateRegion(big, k + 2);
    const times: number[] = [];
    for (let k = 0; k < 9; k++) {
      const start = performance.now();
      generateRegion(big, 1_000 + k);
      times.push(performance.now() - start);
    }
    times.sort((x, y) => x - y);
    // La más rápida de nueve: mide lo que cuesta generar, no lo ocupado que esté el runner
    // (en CI los tests de los paquetes corren a la vez y la mediana pasaba de 50 ms sin cambiar nada).
    expect(times[0]).toBeLessThan(50);
  });
});
