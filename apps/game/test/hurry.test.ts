import { describe, expect, it } from 'vitest';
import { Hurry, HURRY_FRESH_MS, HURRY_SPEED } from '../src/scenes/hurry';

/** Una escena de mentira con su reloj: `at` pone la hora (ms). */
function scene(calm = false) {
  const target = { tweens: { timeScale: 1 }, time: { timeScale: 1 } };
  let now = 0;
  const hurry = new Hurry(target, () => calm, () => now);
  return { hurry, at: (ms: number) => void (now = ms), speeds: () => [target.time.timeScale, target.tweens.timeScale] };
}

describe('un toque acelera la escena entre pruebas', () => {
  it('sin tocar va como siempre', () => {
    const s = scene();
    s.hurry.start();
    s.at(5000);
    expect(s.speeds()).toEqual([1, 1]);
    expect(s.hurry.stop()).toBe(false);
  });

  it('un toque acelera lo que queda, y al acabar todo vuelve a su paso', () => {
    const s = scene();
    s.hurry.start();
    s.at(600);
    s.hurry.tap();
    expect(s.speeds()).toEqual([HURRY_SPEED, HURRY_SPEED]);
    s.at(900);
    s.hurry.tap();
    expect(s.speeds()).toEqual([HURRY_SPEED, HURRY_SPEED]);
    expect(s.hurry.stop()).toBe(true);
    expect(s.speeds()).toEqual([1, 1]);
    // La siguiente empieza a su paso y sin toques apuntados.
    s.hurry.start();
    expect(s.speeds()).toEqual([1, 1]);
    expect(s.hurry.stop()).toBe(false);
  });

  it('el segundo toque de un doble toque en «Seguir» no acelera, pero avisa a lo siguiente', () => {
    const s = scene();
    s.hurry.start();
    s.at(HURRY_FRESH_MS - 1);
    s.hurry.tap();
    expect(s.speeds()).toEqual([1, 1]);
    expect(s.hurry.stop()).toBe(true);
  });

  it('con un globo o una prueba delante, tocar no acelera nada', () => {
    const s = scene();
    s.at(5000);
    s.hurry.tap();
    s.hurry.start();
    s.hurry.stop();
    s.at(9000);
    s.hurry.tap();
    expect(s.speeds()).toEqual([1, 1]);
  });

  it('con «menos movimiento» solo se acortan las esperas', () => {
    const s = scene(true);
    s.hurry.start();
    s.at(600);
    s.hurry.tap();
    expect(s.speeds()).toEqual([HURRY_SPEED, 1]);
  });
});
