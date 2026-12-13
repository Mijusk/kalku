import { createRng } from '@kalku/exercises';
import type { Band } from './story/scenes.js';

/**
 * Contar estrellas (#259): de 3 a 5 estrellas y tocar el número entre tres
 * botones grandes. Fallar no existe: las estrellas se encienden una a una
 * para contarlas juntos y se vuelve a tocar. Desde la entrada del 13 dic
 * 2026, Brote lo hace dos veces en el primer minuto (`coldOpenCounts`).
 */
export const FIRST_RESCUE = { min: 3, max: 5, choices: 3 } as const;

export interface FirstRescue {
  /** Estrellas que hay que contar. */
  stars: number;
  /** Tres números distintos, de menor a mayor, con la respuesta entre ellos. */
  choices: number[];
}

/** El rescate del prólogo de Brote, con semilla (igual para todos con la misma). */
export function firstRescue(seed: number): FirstRescue {
  const rng = createRng(seed);
  const stars = rng.int(FIRST_RESCUE.min, FIRST_RESCUE.max);
  // Los vecinos de al lado: para contar hasta 5 no hace falta despistar con números lejanos.
  const around = [stars - 2, stars - 1, stars + 1, stars + 2].filter((n) => n >= 1);
  const picked = new Set<number>([stars]);
  while (picked.size < FIRST_RESCUE.choices) picked.add(rng.pick(around));
  return { stars, choices: [...picked].sort((a, b) => a - b) };
}

/**
 * ¿El primer minuto es un duelo con la pantalla del combate? Solo en Aventura
 * (8–12). En Brote (5–8) es una escena de cuento: contar estrellas, sin barra
 * de vida (`coldOpenCounts`).
 */
export function coldOpenDuel(band: Band): boolean {
  return band === 'older';
}
