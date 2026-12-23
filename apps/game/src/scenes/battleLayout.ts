import type Phaser from 'phaser';
import { BASE_GAME_SIZE, WORLD_SHORT_SIDE, worldGameSize } from './worldViewport';

/**
 * El combate y el prólogo llenan su hueco de la pantalla, sin bandas (#265).
 *
 * - **Hueco ancho** (ordenador, móvil girado): el combate se ve al mismo
 *   tamaño que en 480 × 270 y lo que sobra de alto se rellena de cielo y suelo
 *   (en 1280 × 720, con el panel a la derecha, sale 480 × 384).
 * - **Hueco alto** (móvil en vertical): como el mapa (#253), el lado corto
 *   mide 270 y el combate se recoloca en esa anchura, con los luchadores más
 *   grandes que en la tira de antes.
 *
 * Son funciones puras: la escena solo las pinta.
 */

/** Como mucho, el lado largo es 2,4 veces el corto (como en el mapa). */
const MAX_RATIO = 2.4;

/** Escenario de siempre: lo que estaba pensado para 480 × 270. */
const STAGE = BASE_GAME_SIZE;

/** Lo que sobra de alto que va encima de los luchadores (cielo), como mucho; el resto, suelo debajo. */
export const STAGE_TOP_MAX = 40;

/** Dónde pisa el personaje en el escenario de siempre (480 × 270). */
const HERO_FEET = 196;

/** Hierba que hace falta debajo de los pies del personaje para el Chispómetro y los corazones (en vertical). */
const GROUND_BELOW = 110;

/** Lo que sube el escenario, como mucho, si el combate es más bajito que 270. */
const STAGE_UP_MAX = 24;

/** Por debajo de este alto, el combate es «bajito» (el teclado está abierto): fuera el Chispómetro y los letreros de la criatura. */
export const SHORT_BATTLE = 290;

/** Con la pantalla en vertical, por debajo de este alto el combate no cabe a 270 de ancho: se ve como en horizontal. */
const MIN_PORTRAIT_HEIGHT = 240;

/**
 * Tamaño del juego en el combate para un hueco de `width` × `height` píxeles
 * de pantalla. `portrait`: la pantalla está en vertical. Entonces el ancho es
 * siempre 270, aunque el hueco sea más ancho que alto (con el teclado abajo):
 * así el combate no cambia de tamaño al abrirse o cerrarse el teclado.
 */
export function battleGameSize(width: number, height: number, portrait = width < height): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { ...STAGE };
  if (width < height) return worldGameSize(width, height);
  const tall = Math.round((WORLD_SHORT_SIDE * height) / width);
  if (portrait && tall >= MIN_PORTRAIT_HEIGHT) return { width: WORLD_SHORT_SIDE, height: tall };
  // Ancho: el mismo zum que con 480 × 270 encajado, y el resto de la pantalla también es combate.
  const zoom = Math.min(width / STAGE.width, height / STAGE.height);
  const w = Math.round(width / zoom);
  const h = Math.round(height / zoom);
  return { width: Math.min(w, Math.round(h * MAX_RATIO)), height: Math.min(h, Math.round(w * MAX_RATIO)) };
}

export interface BattleLayout {
  hero: { x: number; y: number };
  enemy: { x: number; y: number };
  /** El compañero, detrás del personaje. */
  buddy: { x: number; y: number };
  /** Altura del horizonte del fondo. */
  horizon: number;
  /** Ancho de las tarimas del personaje y de la criatura. */
  heroPlatform: number;
  enemyPlatform: number;
}

/**
 * Dónde va cada cosa en un combate de `width` × `height`. En 480 × 270 sale
 * lo de siempre (personaje en 120, 196; criatura en 360, 148). Si sobra alto,
 * hasta `STAGE_TOP_MAX` va encima (para el marcador de arriba) y el resto
 * debajo, donde flotan los corazones y el Chispómetro sin tapar a nadie.
 */
export function battleLayout(size: { width: number; height: number }): BattleLayout {
  // Más bajito que 270 (en vertical con el teclado abierto): el escenario sube un poco, para que los corazones de abajo no pisen al personaje.
  // En vertical, además, debajo de los pies del personaje queda sitio para el Chispómetro y los corazones
  // (22 dic: con el panel más alto ya no sobra hierba, y no tienen que pisarle).
  const fit = size.width < size.height ? Math.min(size.height - STAGE.height, size.height - HERO_FEET - GROUND_BELOW) : size.height - STAGE.height;
  const top = Math.min(STAGE_TOP_MAX, Math.max(-STAGE_UP_MAX, fit));
  const narrow = size.width < 400;
  const hero = { x: Math.round(size.width * (narrow ? 0.26 : 0.25)), y: top + HERO_FEET };
  const enemy = { x: Math.round(size.width * (narrow ? 0.73 : 0.75)), y: top + 148 };
  return {
    hero,
    enemy,
    buddy: { x: hero.x - (narrow ? 44 : 66), y: hero.y + 16 },
    horizon: top + 157,
    heroPlatform: narrow ? 88 : 96,
    enemyPlatform: narrow ? 128 : 140,
  };
}

/**
 * Lo que se ve del escenario de 480 × 270 del prólogo en un juego de `size`:
 * todo el ancho del escenario cabe siempre (si el juego es más estrecho, se
 * aleja la cámara) y lo que sobra alrededor se rellena con el fondo. `x`, `y`,
 * `width` y `height` son el rectángulo visible, en coordenadas del escenario.
 */
export function stageView(size: { width: number; height: number }, reserve = 0): { zoom: number; x: number; y: number; width: number; height: number } {
  const zoom = Math.min(1, size.width / STAGE.width, (size.height - reserve) / STAGE.height);
  const width = size.width / zoom;
  const height = size.height / zoom;
  // De lo que sobra de alto, algo más va arriba: abajo están los diálogos (y su hueco, si se pide).
  const extra = height - reserve / zoom - STAGE.height;
  return { zoom, x: (STAGE.width - width) / 2, y: -extra * 0.45, width, height };
}

/** Lo que mide de alto, en píxeles de la pantalla, el globo de diálogo en el móvil girado (ver styles.css). */
export const DIALOG_RESERVE_PX = 100;

/**
 * Cuánto hay que dejar libre abajo (en unidades del juego de `size`) para que
 * el globo no tape la escena: solo en el móvil girado, donde no sobra alto.
 * En el resto de pantallas sobra cielo y no hace falta.
 */
export function dialogReserve(size: { width: number; height: number }): number {
  if (typeof window === 'undefined') return 0;
  const { innerWidth: w, innerHeight: h } = window;
  if (!(w > h && h <= 480)) return 0;
  return (DIALOG_RESERVE_PX * size.height) / h;
}

/**
 * Mientras la escena está abierta, el juego toma la forma de su hueco (y la
 * vuelve a tomar al girar el móvil o al cambiar el panel de debajo), y avisa
 * con `onFit` para recolocar. Al cerrarse vuelve a 480 × 270.
 */
export function fitGameView(
  scene: Phaser.Scene,
  parent: HTMLElement | null,
  onFit: (size: { width: number; height: number }) => void,
  sizeOf: (width: number, height: number) => { width: number; height: number } = battleGameSize,
): void {
  const camera = scene.cameras.main;
  const fit = (): void => {
    if (!scene.sys.isActive()) return;
    const box = parent?.getBoundingClientRect();
    const size = sizeOf(box?.width ?? window.innerWidth, box?.height ?? window.innerHeight);
    scene.scale.getParentBounds();
    const changed = scene.scale.width !== size.width || scene.scale.height !== size.height;
    if (changed) scene.scale.setGameSize(size.width, size.height);
    scene.scale.refresh();
    camera.setSize(size.width, size.height);
    if (changed) onFit(size);
  };
  const size = sizeOf(parent?.getBoundingClientRect().width ?? window.innerWidth, parent?.getBoundingClientRect().height ?? window.innerHeight);
  scene.scale.setGameSize(size.width, size.height);
  scene.scale.refresh();
  camera.setSize(size.width, size.height);
  onFit(size);
  const observer = typeof ResizeObserver === 'undefined' || !parent ? undefined : new ResizeObserver(() => fit());
  if (observer && parent) observer.observe(parent);
  scene.events.once('shutdown', () => {
    observer?.disconnect();
    scene.scale.setGameSize(BASE_GAME_SIZE.width, BASE_GAME_SIZE.height);
    camera.setSize(BASE_GAME_SIZE.width, BASE_GAME_SIZE.height);
    camera.setZoom(1);
    camera.setScroll(0, 0);
  });
}
