/**
 * El alto de verdad de la pantalla para `#app` (variable CSS `--app-height`).
 *
 * En la app instalada a pantalla completa en Android, `100dvh` medía más que
 * la ventana (22 dic, captura de Luis en un móvil de 1080 × 2340): el juego
 * se desplazaba y las cartas del combate quedaban cortadas por abajo.
 * Es un fallo conocido de Chrome con `display: fullscreen`: la página mide lo
 * de la barra de navegación de más. Se usa lo más pequeño entre la ventana
 * (`innerHeight`) y lo que se ve de ella (`visualViewport`, sin contar el
 * zum), y se vuelve a medir al girar el móvil o al cambiar la ventana.
 */
export function visibleHeight(inner: number, visual?: { height: number; scale: number }): number {
  const seen = visual && visual.height > 0 ? visual.height * (visual.scale > 0 ? visual.scale : 1) : 0;
  return seen > 0 && (!(inner > 0) || seen < inner) ? seen : inner;
}

/** Pone `--app-height` y marca la página del juego, que nunca se desplaza entera. */
export function installAppHeight(root: HTMLElement = document.documentElement): () => void {
  let frame = 0;
  const apply = (): void => {
    frame = 0;
    const h = Math.round(visibleHeight(window.innerHeight, window.visualViewport ?? undefined));
    if (h > 0) root.style.setProperty('--app-height', `${h}px`);
  };
  const later = (): void => {
    if (!frame) frame = window.requestAnimationFrame(apply);
  };
  root.classList.add('game-page');
  apply();
  window.addEventListener('resize', later);
  window.addEventListener('orientationchange', later);
  window.visualViewport?.addEventListener('resize', later);
  return () => {
    window.removeEventListener('resize', later);
    window.removeEventListener('orientationchange', later);
    window.visualViewport?.removeEventListener('resize', later);
    if (frame) window.cancelAnimationFrame(frame);
  };
}
