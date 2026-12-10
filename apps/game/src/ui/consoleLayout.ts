
/**
 * Móvil en vertical, estilo consola portátil: la pantalla del juego arriba, lo
 * más grande posible, y todos los botones abajo (decisión de Luis, 2 dic 2026).
 * La misma condición que usa gameboy.css.
 */
export const CONSOLE_QUERY = '(orientation: portrait) and (max-width: 700px)';

/** Ancho del mapa en la consola: 18 casillas, para que se vean grandes en un móvil. */
export const CONSOLE_WIDTH = 288;

export function isConsoleLayout(): boolean {
  return window.matchMedia(CONSOLE_QUERY).matches;
}
