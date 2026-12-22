import { describe, expect, it } from 'vitest';
import { drawMaze, drawTowerBell, EMPTY, getPx, gridToRgba, mazeSidePx, TOWER_BELL_PX, TOWER_BELLS } from '../src/index.js';

describe('dibujos de las pruebas de lógica', () => {
  it('las tres campanas miden lo mismo y se distinguen también en gris', () => {
    const bells = Array.from({ length: TOWER_BELLS }, (_, k) => drawTowerBell(k));
    for (const b of bells) expect([b.width, b.height]).toEqual([TOWER_BELL_PX, TOWER_BELL_PX]);
    // La marca clara de cada una ocupa sitios distintos.
    const light = bells.map((b) => {
      const px = gridToRgba(b);
      return Array.from({ length: b.width * b.height }, (_, i) => ((px[i * 4] ?? 0) > 250 && (px[i * 4 + 2] ?? 0) > 235 ? i : -1)).filter((i) => i >= 0).join();
    });
    expect(new Set(light).size).toBe(TOWER_BELLS);
  });

  it('el laberinto llena su cuadrado y solo abre los pasos que hay', () => {
    // 2 × 2 con forma de U: 0–2, 2–3, 3–1 (entre 0 y 1 hay seto).
    const g = drawMaze(2, [[2], [3], [0, 3], [2, 1]]);
    expect(g.width).toBe(mazeSidePx(2));
    expect([...g.px]).not.toContain(EMPTY);
    const at = (x: number, y: number): number => getPx(g, x, y);
    const floor = at(12, 12);
    expect(at(12, 21)).toBe(floor);
    expect(at(21, 33)).toBe(floor);
    expect(at(33, 21)).toBe(floor);
    expect(at(21, 12)).not.toBe(floor);
    expect(at(0, 12)).not.toBe(floor);
  });
});
