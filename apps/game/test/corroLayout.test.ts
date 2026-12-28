import { readFileSync } from 'node:fs';
import { CORRO_MAX_TILES, type CorroRound } from '@kalku/content';
import { CORRO_ROWS, SLAB } from '@kalku/art';
import { describe, expect, it } from 'vitest';
import { corroLayout, HIT_MS, paintedSlabs } from '../src/scenes/corroLayout';

const SIZES = [
  [480, 270], [480, 384], [480, 403], [640, 270], [270, 340], [270, 300], [270, 254], [270, 480], [360, 270], [648, 270],
] as const;

describe('la pantalla del Corro', () => {
  it('el suelo, los jugadores y los vecinos caben enteros en todos los tamaños', () => {
    for (const [width, height] of SIZES) {
      const l = corroLayout({ width, height });
      const name = `${width}×${height}`;
      for (const s of l.slabs) {
        expect(s.x - (SLAB.width * l.scale) / 2, name).toBeGreaterThanOrEqual(0);
        expect(s.x + (SLAB.width * l.scale) / 2, name).toBeLessThanOrEqual(width);
        expect(s.y + (SLAB.height * l.scale) / 2, name).toBeLessThanOrEqual(height);
        expect(s.y, name).toBeGreaterThan(40);
      }
      for (const h of l.heroes) {
        expect(h.x - 8 * l.heroScale, name).toBeGreaterThanOrEqual(0);
        expect(h.x + 8 * l.heroScale, name).toBeLessThanOrEqual(width);
        expect(h.y, name).toBeLessThanOrEqual(height);
      }
      expect(l.heroes[0].x, name).toBeLessThan(l.heroes[1].x);
      expect(Number.isInteger(l.scale), name).toBe(true);
    }
  });

  it('en los tamaños de siempre las losas se ven al doble', () => {
    for (const [width, height] of [[480, 270], [480, 384], [270, 340]] as const) expect(corroLayout({ width, height }).scale).toBeGreaterThanOrEqual(2);
  });

  it('pinta justo las losas de cada uno, sin pisarse, y caben todas las que se pueden pintar', () => {
    const { slabs } = corroLayout({ width: 480, height: 270 });
    expect(slabs).toHaveLength(CORRO_ROWS.reduce((a, b) => a + b, 0));
    expect(slabs.length).toBeGreaterThanOrEqual(CORRO_MAX_TILES);
    const round = (a: number, b: number): CorroRound => ({ picks: ['shield', 'card'], winner: 0, tiles: [a, b] });
    const count = (h: CorroRound[], seat: number): number => paintedSlabs(slabs, h).filter((o) => o === seat).length;
    const history = [round(4, 2), round(2, 4), round(4, 2), round(8, 4)];
    expect([count(history, 0), count(history, 1)]).toEqual([18, 12]);
    // Lo pintado no cambia de dueño en la ronda siguiente.
    const before = paintedSlabs(slabs, history.slice(0, 2));
    const after = paintedSlabs(slabs, history);
    before.forEach((o, i) => o !== undefined && expect(after[i]).toBe(o));
  });

  it('el panel dice quién gana justo cuando chocan los gestos', () => {
    const css = readFileSync(new URL('../src/ui/corro.css', import.meta.url), 'utf8');
    const delay = (name: string): number => Number(new RegExp(`${name} [\\d.]+s ease-out ([\\d.]+)s both`).exec(css)?.[1]) * 1000;
    expect([delay('corro-win'), delay('corro-late')]).toEqual([HIT_MS, HIT_MS]);
  });
});
