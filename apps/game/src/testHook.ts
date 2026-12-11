/**
 * Enganche para los jugadores simulados (docs/PRUEBA-JUGADORES.md): cada
 * pantalla que pide un número apunta aquí la respuesta correcta, y el script
 * de Playwright decide si el «niño» acierta o se equivoca según su nivel.
 *
 * Solo existe con `npm run dev` (import.meta.env.DEV): en la web compilada
 * esta función no hace nada y la respuesta no sale nunca de la pantalla.
 */
export function expectAnswer(answer: number | undefined): void {
  if (!import.meta.env.DEV) return;
  Object.assign(window, { kalkuRespuesta: answer });
}

/**
 * Lo mismo para las pantallas de elegir (las manías, #216): el texto del botón
 * correcto (su `aria-label` o lo que pone). Solo en desarrollo.
 */
export function expectChoice(label: string | undefined): void {
  if (!import.meta.env.DEV) return;
  Object.assign(window, { kalkuEleccion: label });
}
