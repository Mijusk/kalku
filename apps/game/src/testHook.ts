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

/** Lo que hay que tocar en la prueba de lógica del prólogo (LogicPanel). */
export type LogicHint =
  | { readonly game: 'maze'; readonly size: number; readonly path: readonly number[] }
  | { readonly game: 'row'; readonly best?: number | undefined; readonly board: readonly (string | undefined)[] }
  | { readonly game: 'bells'; readonly choice: number };

/** Lo mismo para el laberinto, el tres en raya y las campanas. Solo en desarrollo. */
export function expectLogic(hint: LogicHint | undefined): void {
  if (!import.meta.env.DEV) return;
  Object.assign(window, { kalkuLogica: hint });
}

/** La jugada buena de los juegos del Desván (`AtticScene`), para `scripts/desvan.mjs`. Solo en desarrollo. */
export type AtticHint =
  | { readonly game: 'ghost'; readonly phase: 'look' }
  | { readonly game: 'ghost'; readonly phase: 'type'; readonly answer: string }
  | { readonly game: 'path'; readonly path: readonly number[]; readonly longest: number }
  | { readonly game: 'eye'; readonly at: number; readonly answer: number; readonly read: boolean };

export function expectAttic(hint: AtticHint | undefined): void {
  if (!import.meta.env.DEV) return;
  Object.assign(window, { kalkuDesvan: hint });
}
