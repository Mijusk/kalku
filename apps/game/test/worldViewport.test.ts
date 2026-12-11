import { describe, expect, it } from 'vitest';
import { BASE_GAME_SIZE, worldGameSize, WORLD_SHORT_SIDE } from '../src/scenes/worldViewport';

describe('el mapa llena la pantalla (#253)', () => {
  it('en el ordenador (16:9) se ve lo mismo que antes: 480 × 270', () => {
    expect(worldGameSize(1280, 720)).toEqual({ width: 480, height: 270 });
    expect(worldGameSize(1366, 768)).toEqual({ width: 480, height: 270 });
  });

  it('con el móvil en vertical el mapa es alto, sin bandas', () => {
    const size = worldGameSize(390, 844);
    expect(size.width).toBe(WORLD_SHORT_SIDE);
    expect(size.height / size.width).toBeCloseTo(844 / 390, 1);
  });

  it('con el móvil girado el mapa es ancho, sin bandas', () => {
    const size = worldGameSize(844, 390);
    expect(size.height).toBe(WORLD_SHORT_SIDE);
    expect(size.width / size.height).toBeCloseTo(844 / 390, 1);
  });

  it('en el móvil, girado o no, cada casilla mide lo mismo en la pantalla', () => {
    const portrait = 390 / worldGameSize(390, 844).width;
    const landscape = 390 / worldGameSize(844, 390).height;
    expect(portrait).toBeCloseTo(landscape, 5);
  });

  it('una pantalla muy alargada o sin medidas no deja el mapa en una tira', () => {
    expect(worldGameSize(3000, 400)).toEqual({ width: 648, height: 270 });
    expect(worldGameSize(0, 0)).toEqual(BASE_GAME_SIZE);
  });
});
