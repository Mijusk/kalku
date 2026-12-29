import { describe, expect, it } from 'vitest';
import { ATTIC_THING_PX, ATTIC_THINGS, atticFloorY, drawAtticRoom, drawAtticThing, drawGhost, EMPTY, paintedPixels, type Grid } from '../src/index.js';

const same = (a: Grid, b: Grid): boolean => a.px.every((c, i) => c === b.px[i]);

describe('el Desván de Tecla', () => {
  it('la buhardilla se pinta entera con cualquier forma de pantalla', () => {
    for (const [w, h] of [[160, 90], [90, 120], [90, 80], [160, 128], [76, 86]] as const) {
      const g = drawAtticRoom(w, h);
      expect([...g.px].includes(EMPTY), `${w}×${h}`).toBe(false);
      expect(atticFloorY(h)).toBeLessThan(h - 20);
      expect(same(g, drawAtticRoom(w, h))).toBe(true);
    }
  });

  it('cada trasto se ve distinto, tapado y destapado', () => {
    const all = ATTIC_THINGS.flatMap((id) => [drawAtticThing(id, true), drawAtticThing(id, false)]);
    for (const g of all) {
      expect([g.width, g.height]).toEqual([ATTIC_THING_PX, ATTIC_THING_PX]);
      expect(paintedPixels(g)).toBeGreaterThan(150);
    }
    all.forEach((a, i) => all.forEach((b, j) => expect(i === j || !same(a, b), `${i} y ${j}`).toBe(true)));
  });

  it('los dos fantasmas se distinguen por la forma, también escondidos', () => {
    for (const pose of ['hold', 'idle', 'happy', 'hide'] as const) {
      const [none, hat, scarf] = [drawGhost(pose), drawGhost(pose, 'hat'), drawGhost(pose, 'scarf')];
      expect(same(hat, scarf), pose).toBe(false);
      expect(paintedPixels(hat), pose).toBeGreaterThan(paintedPixels(none));
    }
  });
});
