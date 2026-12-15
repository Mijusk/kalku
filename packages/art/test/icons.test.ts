import { describe, expect, it } from 'vitest';
import { EMPTY, ICONS, ICON_PX, OUTLINE, drawIcon, isIconId } from '../src/index.js';

describe('iconos en pixel art (sin emojis)', () => {
  it('cada icono es de 12 × 12, con contorno oscuro y algo dibujado', () => {
    for (const id of ICONS) {
      const g = drawIcon(id);
      expect(g.width, id).toBe(ICON_PX);
      expect(g.height, id).toBe(ICON_PX);
      const colors = [...g.px].filter((c) => c !== EMPTY);
      expect(colors.length, id).toBeGreaterThan(12);
      expect(colors.includes(OUTLINE), id).toBe(true);
    }
  });

  it('no hay dos iconos iguales', () => {
    const seen = new Map<string, string>();
    for (const id of ICONS) {
      const key = [...drawIcon(id).px].join(',');
      expect(seen.get(key), `${id} = ${seen.get(key)}`).toBeUndefined();
      seen.set(key, id);
    }
  });

  it('las variantes cambian el dibujo: gastado, tinte y dirección', () => {
    const base = [...drawIcon('heart').px].join();
    expect([...drawIcon('heart', { off: true }).px].join()).not.toBe(base);
    expect([...drawIcon('shield', { tint: 'red' }).px].join()).not.toBe([...drawIcon('shield').px].join());
    const right = drawIcon('arrow');
    const left = drawIcon('arrow', { dir: 'left' });
    for (let y = 0; y < ICON_PX; y++) for (let x = 0; x < ICON_PX; x++) expect(left.px[y * ICON_PX + (ICON_PX - 1 - x)]).toBe(right.px[y * ICON_PX + x]);
  });

  it('reconoce los nombres', () => {
    expect(isIconId('heart')).toBe(true);
    expect(isIconId('toString')).toBe(false);
    expect(ICONS).toHaveLength(39);
  });
});
