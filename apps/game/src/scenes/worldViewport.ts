import type Phaser from 'phaser';

/** Tamaño del juego en las demás escenas (combate, puzles…): 480 × 270, como siempre. */
export const BASE_GAME_SIZE = { width: 480, height: 270 } as const;

/**
 * El lado corto de lo que se ve del mapa, en píxeles del juego (#253). Es el
 * alto de 480 × 270: en el ordenador se ve lo mismo que antes y en el móvil,
 * girado o no, cada casilla mide lo mismo en la pantalla.
 */
export const WORLD_SHORT_SIDE = BASE_GAME_SIZE.height;

/** Como mucho, el lado largo es 2,4 veces el corto (pantallas muy alargadas). */
const MAX_RATIO = 2.4;

/**
 * Tamaño del juego en el mapa para que llene un hueco de `width` × `height`
 * píxeles de pantalla sin bandas (#253): el lado corto mide siempre
 * `WORLD_SHORT_SIDE` y el largo sigue la forma de la pantalla. En 1280 × 720
 * sale 480 × 270; en un móvil en vertical (390 × 844), 270 × 584.
 */
export function worldGameSize(width: number, height: number): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { ...BASE_GAME_SIZE };
  const ratio = Math.min(MAX_RATIO, Math.max(1 / MAX_RATIO, width / height));
  return ratio >= 1
    ? { width: Math.round(WORLD_SHORT_SIDE * ratio), height: WORLD_SHORT_SIDE }
    : { width: WORLD_SHORT_SIDE, height: Math.round(WORLD_SHORT_SIDE / ratio) };
}

/**
 * Mientras la escena del mapa está abierta, el juego toma la forma de su hueco
 * en la pantalla (y la vuelve a tomar al girar el móvil o al abrirse un panel
 * debajo). Al cerrarse la escena vuelve a 480 × 270 para las demás.
 */
export function fitWorldView(scene: Phaser.Scene, parent: HTMLElement | null): void {
  const camera = scene.cameras.main;
  const fit = (): void => {
    const box = parent?.getBoundingClientRect();
    const size = worldGameSize(box?.width ?? window.innerWidth, box?.height ?? window.innerHeight);
    // Phaser mira el tamaño del hueco cada medio segundo: si acaba de cambiar (al volver
    // de una pantalla con un panel debajo, como la casa o el combate), aún tiene el viejo
    // y el mapa se quedaba pequeño en el centro. Se le hace mirar ahora y recolocar.
    scene.scale.getParentBounds();
    if (scene.scale.width !== size.width || scene.scale.height !== size.height) scene.scale.setGameSize(size.width, size.height);
    scene.scale.refresh();
    // La cámara no siempre se entera sola (solo si medía lo de antes): se le dice.
    camera.setSize(size.width, size.height);
  };
  fit();
  const observer = typeof ResizeObserver === 'undefined' || !parent ? undefined : new ResizeObserver(() => fit());
  if (observer && parent) observer.observe(parent);
  scene.events.once('shutdown', () => {
    observer?.disconnect();
    scene.scale.setGameSize(BASE_GAME_SIZE.width, BASE_GAME_SIZE.height);
    camera.setSize(BASE_GAME_SIZE.width, BASE_GAME_SIZE.height);
  });
}
