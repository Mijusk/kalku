/**
 * Toques que se escapan de la pantalla anterior (23 dic 2026). Un niño que toca
 * dos o tres veces seguidas «Empezar a jugar» acababa eligiendo 5.º sin verlo,
 * porque el segundo toque caía en la pantalla nueva; lo mismo con «¿Te leo yo?»
 * y con «¡Así soy yo!». La cortina para los toques mientras cambia la escena,
 * pero no los que llegan justo después.
 */

/** Recién salida la pantalla, ningún toque cuenta: aún no ha dado tiempo a verla. */
export const FRESH_MS = 800;
/** Un toque pegado al anterior es de la misma ráfaga. */
export const BURST_MS = 450;
/** Pasado este tiempo todo cuenta, aunque siga la ráfaga: nadie se queda sin poder tocar. */
export const GUARD_MS = 1800;

/** ¿Cuenta este toque? `since`: ms desde que salió la pantalla; `gap`: ms desde el toque anterior. */
export function tapCounts(since: number, gap: number): boolean {
  return since >= GUARD_MS || (since >= FRESH_MS && gap >= BURST_MS);
}

/**
 * Protege los botones de `root` de los toques de la pantalla anterior. Solo
 * los del dedo o el ratón: el teclado y el lector de pantalla (`detail` 0)
 * cuentan siempre. Se quita solo a los `ms` (un globo solo necesita `FRESH_MS`:
 * al primer toque no pasa, sale entero).
 */
export function guardTaps(root: HTMLElement, ms: number = GUARD_MS): void {
  const shown = performance.now();
  let last = -Infinity;
  const onClick = (e: MouseEvent): void => {
    const now = performance.now();
    const gap = now - last;
    last = now;
    if (e.detail === 0 || !(e.target instanceof Node) || !root.contains(e.target)) return;
    if (now - shown >= ms || tapCounts(now - shown, gap)) return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener('click', onClick, true);
  window.setTimeout(() => window.removeEventListener('click', onClick, true), ms);
}
