import { generateRegion, REGIONS } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import { districtLabelSpot, districtName, exitRegionName, UPCOMING_REGION_NAMES } from '../src/index.js';

describe('nombres de los barrios (#232) y de los caminos del borde (#229)', () => {
  it('cada barrio de cada región tiene nombre en castellano y en catalán', () => {
    for (const region of REGIONS) {
      for (const d of region.districts ?? []) {
        const name = districtName(region.id, d.id);
        expect(name, `${region.id}/${d.id}`).toBeDefined();
        expect(name?.es.trim().length).toBeGreaterThan(0);
        expect(name?.ca.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('los nombres de los barrios no se repiten dentro de una región', () => {
    for (const region of REGIONS) {
      const names = (region.districts ?? []).map((d) => districtName(region.id, d.id)?.es);
      expect(new Set(names).size, region.id).toBe(names.length);
    }
  });

  it('cada camino del borde lleva a una región con nombre (es y ca)', () => {
    for (const region of REGIONS) {
      const border = region.border;
      const targets = [...(border?.entranceTo ? [border.entranceTo] : []), ...(border?.exits ?? []).map((e) => e.to)];
      for (const to of targets) {
        const name = exitRegionName(to);
        expect(name, `${region.id} → ${to}`).toBeDefined();
        expect(name?.es.length).toBeGreaterThan(0);
        expect(name?.ca.length).toBeGreaterThan(0);
      }
    }
  });

  it('las regiones que vienen no son ninguna de las que ya se juegan', () => {
    for (const id of Object.keys(UPCOMING_REGION_NAMES)) expect(REGIONS.some((r) => r.id === id)).toBe(false);
  });
});

describe('sitio del nombre de cada barrio en la pantalla de mapa (#232)', () => {
  it('cae dentro de su barrio, fuera de los lugares y lejos de ellos', () => {
    for (const region of REGIONS) {
      const map = generateRegion(region, region.seed);
      (map.districts ?? []).forEach((d, k) => {
        const spot = districtLabelSpot(map, k);
        expect(spot, `${region.id}/${d.id}`).toBeDefined();
        if (!spot) return;
        expect(map.districtOf?.[spot.y * map.width + spot.x]).toBe(k);
        for (const p of map.places) {
          const far = spot.x < p.x - 1 || spot.y < p.y - 1 || spot.x > p.x + p.width || spot.y > p.y + p.height;
          expect(far, `${region.id}/${d.id} junto a ${p.id}`).toBe(true);
        }
        expect(districtLabelSpot(map, k)).toEqual(spot);
      });
    }
  });
});
