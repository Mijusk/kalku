import type Phaser from 'phaser';
import { describe, expect, it } from 'vitest';
import { BASE_GAME_SIZE, fitWorldView, worldGameSize, WORLD_SHORT_SIDE } from '../src/scenes/worldViewport';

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

/** Escena falsa: solo lo que usa `fitWorldView` (tamaño del juego, cámara y aviso de cierre). */
function fakeScene() {
  const calls: string[] = [];
  const scale = { width: 480, height: 270 };
  let onShutdown: (() => void) | undefined;
  const scene = {
    scale: {
      get width() {
        return scale.width;
      },
      get height() {
        return scale.height;
      },
      getParentBounds: () => {
        calls.push('bounds');
        return true;
      },
      setGameSize: (width: number, height: number) => {
        calls.push(`size ${width}x${height}`);
        scale.width = width;
        scale.height = height;
      },
      refresh: () => calls.push('refresh'),
    },
    cameras: { main: { setSize: (width: number, height: number) => calls.push(`camera ${width}x${height}`) } },
    events: { once: (_event: string, fn: () => void) => (onShutdown = fn) },
  };
  return { scene: scene as unknown as Phaser.Scene, calls, shutdown: () => onShutdown?.() };
}

describe('fitWorldView', () => {
  it('al volver de otra pantalla mira el hueco de nuevo y recoloca el lienzo, y al salir deja 480 × 270', () => {
    const { scene, calls, shutdown } = fakeScene();
    const parent = { getBoundingClientRect: () => ({ width: 390, height: 844 }) } as unknown as HTMLElement;
    fitWorldView(scene, parent);
    // Primero lee el hueco de ahora (si no, el mapa se quedaba pequeño en el centro), luego cambia y recoloca.
    expect(calls.slice(0, 3)).toEqual(['bounds', 'size 270x584', 'refresh']);
    expect(calls).toContain('camera 270x584');
    shutdown();
    expect(calls.slice(-2)).toEqual([`size ${BASE_GAME_SIZE.width}x${BASE_GAME_SIZE.height}`, `camera ${BASE_GAME_SIZE.width}x${BASE_GAME_SIZE.height}`]);
  });
});
