import { describe, expect, it } from 'vitest';
import { PIECE_LEGEND, REGIONS } from '@kalku/world';
import { drawLandmark, EMPTY, isLandmarkKind, LANDMARK_KINDS, LANDMARK_TILES, OUTLINE, TILE_PX } from '../src/index.js';

describe('grandes hitos (#120)', () => {
  it('cada hito se dibuja del tamaño de sus casillas y tiene contorno y color', () => {
    for (const kind of LANDMARK_KINDS) {
      const g = drawLandmark(kind);
      expect(g.width).toBe(LANDMARK_TILES[kind].width * TILE_PX);
      expect(g.height).toBe(LANDMARK_TILES[kind].height * TILE_PX);
      const painted = Array.from(g.px).filter((c) => c !== EMPTY).length;
      expect(Array.from(g.px)).toContain(OUTLINE);
      expect(painted / (g.width * g.height)).toBeGreaterThan(0.3);
    }
  });

  it('cada región tiene su hito, con el mismo tamaño que su dibujo', () => {
    for (const spec of REGIONS) {
      const place = spec.places.find((p) => p.landmark !== undefined);
      expect(isLandmarkKind(place?.landmark), spec.id).toBe(true);
      if (!place || !isLandmarkKind(place.landmark)) continue;
      const rows = place.piece.rows.filter((r) => r.includes('M'));
      const width = Math.max(...rows.map((r) => r.lastIndexOf('M') - r.indexOf('M') + 1));
      expect(PIECE_LEGEND.M).toBe('landmark');
      expect({ width, height: rows.length }).toEqual(LANDMARK_TILES[place.landmark]);
    }
  });
});
