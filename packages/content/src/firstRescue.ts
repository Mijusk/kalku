import { createRng } from '@kalku/exercises';
import type { Band } from './story/scenes.js';

/**
 * El primer minuto (#259, corrección 14 del debate de cuatro): lo primero que
 * vive un niño de 5 años no puede ser perder. En Brote (5–8) el Borrón pasa por
 * el cielo y se va, y lo primero que se juega es un rescate que sale bien:
 * contar unas estrellas (de 3 a 5) y tocar el número entre tres botones
 * grandes. Fallar no existe: las estrellas se encienden una a una para
 * contarlas juntos y se vuelve a tocar. En Aventura (8–12) se queda el duelo
 * épico del primer minuto.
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

/** ¿Empieza la historia con el duelo del primer minuto? Solo en Aventura (8–12). */
export function coldOpenDuel(band: Band): boolean {
  return band === 'older';
}

/** ¿Termina el prólogo con el rescate que sale bien? Solo en Brote (5–8). */
export function prologueRescue(band: Band): boolean {
  return band === 'young';
}
