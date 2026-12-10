import { generateRegion, keepPoint, mapReport, REGIONS } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import { anchorPoint, medalsIn, REGION_STORIES, regionStory, secretsIn } from '../src/index.js';
import { playRegion, SECONDS_PER_TILE } from './storyWalk.js';

/**
 * Informe del mapa de cada región (#227, acta del debate del mapa del 10 dic,
 * apartado 1): pantallas, lo que se pisa, vueltas, puntas del camino, lo más
 * lejos y los tramos con la flecha. Se escribe en la salida de la prueba para
 * comparar antes y después de cambiar el generador.
 */
const rows = REGIONS.map((spec) => {
  const map = generateRegion(spec, spec.seed);
  const report = mapReport(map);
  const story = REGION_STORIES.find((s) => s.id === spec.id);
  const missions = story ? playRegion(story) : [];
  const total = missions.reduce((sum, m) => sum + m.tiles, 0);
  const longest = Math.max(0, ...missions.map((m) => m.tiles));
  return { spec, report, total, longest };
});

const pct = (x: number | undefined): string => `${Math.round((x ?? 0) * 100)} %`;

describe('informe del mapa (#227)', () => {
  it('se mide cada región', () => {
    console.table(
      rows.map(({ spec, report: r, total, longest }) => ({
        región: spec.id,
        tamaño: `${r.width} × ${r.height}`,
        pantallas: Number(r.screens.toFixed(1)),
        'dentro (pantallas)': Number(r.interiorScreens.toFixed(1)),
        'se pisa (dentro)': pct(r.walkable),
        árboles: pct(r.shares.tree),
        rocas: pct(r.shares.rock),
        agua: pct(r.shares.water),
        camino: pct(r.shares.path),
        'hierba alta': pct(r.shares.tallGrass),
        puntas: r.deadEnds,
        'puntas a nada': r.emptyDeadEnds.length,
        vueltas: r.loops,
        'lo más lejos': r.farthest,
        'historia (s)': Math.round(total * SECONDS_PER_TILE),
        'tramo más largo (s)': Number((longest * SECONDS_PER_TILE).toFixed(1)),
      })),
    );
    for (const { report } of rows) expect(report.screens).toBeGreaterThan(0);
  });

  it('cumple las reglas del mapa grande: borde cerrado, una vuelta por barrio, ninguna punta a nada y 50–60 % se pisa (#229, #231, #232)', () => {
    for (const { spec, report } of rows) {
      expect(report.borderWalkable, spec.id).toBe(0);
      expect(report.emptyDeadEnds, spec.id).toEqual([]);
      expect(report.walkable, spec.id).toBeGreaterThanOrEqual(0.5);
      expect(report.walkable, spec.id).toBeLessThanOrEqual(0.6);
      for (const d of spec.districts ?? []) expect(report.loopsByDistrict[d.id] ?? 0, `${spec.id}/${d.id}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('cada sitio fijo de la historia (medallas, secretos, piedras) está en la lista `keep` de su región, para que espesar no lo tape', () => {
    for (const spec of REGIONS) {
      const map = generateRegion(spec, spec.seed);
      const kept = new Set((spec.keep ?? []).map((k) => {
        const p = keepPoint(k, map);
        return p.y * map.width + p.x;
      }));
      const anchors = [
        ...(regionStory(spec.id).stoneSpots ?? []),
        ...secretsIn(spec.id).map((s) => s.anchor),
        ...medalsIn(spec.id).flatMap((m) => [m.half, m.reward.at]),
      ];
      for (const a of anchors) {
        const p = anchorPoint(map, a);
        expect(p, `${spec.id} ${JSON.stringify(a)}`).toBeDefined();
        if (p) expect(kept.has(p.y * map.width + p.x), `${spec.id} ${JSON.stringify(a)} falta en keep (packages/world/src/regions.ts)`).toBe(true);
      }
    }
  });
});
