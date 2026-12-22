import { describe, expect, it } from 'vitest';
import { battleGameSize, battleLayout, stageView, STAGE_TOP_MAX } from '../src/scenes/battleLayout';

describe('el combate llena su hueco, sin bandas (#265)', () => {
  it('en un hueco de 16:9 es el combate de siempre', () => {
    expect(battleGameSize(1280, 720)).toEqual({ width: 480, height: 270 });
    const l = battleLayout({ width: 480, height: 270 });
    expect(l.hero).toEqual({ x: 120, y: 196 });
    expect(l.enemy).toEqual({ x: 360, y: 148 });
  });

  it('en un hueco ancho pero más alto (ordenador con el panel a la derecha, móvil girado) se ve igual de grande y sobra cielo y suelo', () => {
    // 1280 × 720 con el panel de 380 px a la derecha.
    const pc = battleGameSize(900, 720);
    expect(pc.width).toBe(480);
    expect(pc.width / pc.height).toBeCloseTo(900 / 720, 2);
    // 844 × 390 con el panel a la derecha.
    const phone = battleGameSize(464, 390);
    expect(phone.width).toBe(480);
    expect(phone.width / phone.height).toBeCloseTo(464 / 390, 2);
  });

  it('en vertical el lado corto mide 270, como el mapa, y la forma es la del hueco', () => {
    const size = battleGameSize(390, 560);
    expect(size.width).toBe(270);
    expect(size.width / size.height).toBeCloseTo(390 / 560, 2);
  });

  it('en vertical los dos luchadores, sus tarimas y el compañero caben dentro', () => {
    for (const h of [287, 360, 450, 600]) {
      const l = battleLayout({ width: 270, height: h });
      expect(l.hero.x - l.heroPlatform / 2).toBeGreaterThanOrEqual(0);
      expect(l.enemy.x + l.enemyPlatform / 2).toBeLessThanOrEqual(270);
      // La criatura (32 px a ×4) no se sale por la derecha ni pisa al personaje.
      expect(l.enemy.x + 64).toBeLessThanOrEqual(270);
      expect(l.enemy.x - 64).toBeGreaterThan(l.hero.x + 32);
      expect(l.buddy.x - 26).toBeGreaterThanOrEqual(0);
    }
  });

  it('lo que sobra de alto va casi todo debajo, y el escenario no se mueve al cambiar el panel', () => {
    const tall = battleLayout({ width: 270, height: 500 });
    const less = battleLayout({ width: 270, height: 380 });
    expect(tall.enemy.y).toBe(148 + STAGE_TOP_MAX);
    expect(less.enemy).toEqual(tall.enemy);
    expect(tall.horizon).toBe(157 + STAGE_TOP_MAX);
  });

  it('en vertical queda hierba para el Chispómetro y los corazones debajo del personaje, y no más (22 dic)', () => {
    for (const h of [286, 300, 315, 340]) {
      const l = battleLayout({ width: 270, height: h });
      expect(h - l.hero.y).toBeGreaterThanOrEqual(100);
    }
    // Con el panel alto de los móviles altos (315 de alto) ya no sobra media pantalla de hierba.
    expect(315 - battleLayout({ width: 270, height: 315 }).hero.y).toBeLessThanOrEqual(120);
    // En horizontal, lo de siempre.
    expect(battleLayout({ width: 480, height: 270 }).hero.y).toBe(196);
  });

  it('el prólogo enseña siempre todo el escenario de 480 × 270 y el fondo llena el resto', () => {
    const portrait = stageView({ width: 270, height: 584 });
    expect(portrait.width).toBeCloseTo(480, 5);
    expect(portrait.y).toBeLessThan(0);
    expect(portrait.y + portrait.height).toBeGreaterThan(270);
    const wide = stageView({ width: 584, height: 270 });
    expect(wide.zoom).toBe(1);
    expect(wide.x).toBeLessThan(0);
    expect(wide.x + wide.width).toBeGreaterThan(480);
  });

  it('sin medidas, el tamaño de siempre', () => {
    expect(battleGameSize(0, 0)).toEqual({ width: 480, height: 270 });
  });
});

describe('en vertical, con el teclado abierto (#265)', () => {
  it('el combate sigue a 270 de ancho aunque el hueco sea más ancho que alto', () => {
    const size = battleGameSize(390, 360, true);
    expect(size.width).toBe(270);
    expect(size.height).toBe(249);
  });

  it('si el hueco es demasiado bajito, se ve como en horizontal', () => {
    expect(battleGameSize(390, 200, true).width).toBeGreaterThan(270);
  });
});

describe('el globo no tapa la escena en el móvil girado (3 primeros minutos, 17 dic 2026)', () => {
  it('con hueco abajo, el escenario entero cabe encima del globo', () => {
    const size = { width: 647, height: 270 };
    const reserve = 75;
    const view = stageView(size, reserve);
    // Lo que se ve del escenario por encima del globo: de view.y a view.y + alto visible − hueco.
    const bottom = view.y + view.height - reserve / view.zoom;
    expect(view.y).toBeLessThanOrEqual(0);
    expect(bottom).toBeGreaterThanOrEqual(270 - 0.001);
    expect(view.width).toBeGreaterThanOrEqual(480);
  });

  it('sin hueco, igual que siempre', () => {
    expect(stageView({ width: 647, height: 270 }, 0)).toEqual(stageView({ width: 647, height: 270 }));
  });
});
