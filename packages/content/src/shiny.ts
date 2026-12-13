import type { CreatureLook, RampName } from '@kalku/art';
import type { CollectionEntry } from './collection.js';

/**
 * Criaturas brillantes (#101): una criatura del mapa sale con otros colores.
 * Solo cambia el color: misma vida, misma familia, mismos ejercicios y mismo
 * daño (regla 1).
 *
 * Desde #180 se ganan, no tocan al azar (decisión de Luis del 9 dic 2026):
 * al rescatar `SHINY_RESCUES` veces una especie, la próxima de esa especie que
 * salga en el mapa sale brillante, hasta rescatarla. Se ve la meta en la ficha.
 */
export const SHINY_RESCUES = 10;

/** Cada escala de color pasa a otra que no se confunda con la normal. */
export const SHINY_RAMP: Readonly<Record<RampName, RampName>> = {
  verde: 'amarillo',
  azul: 'morado',
  gris: 'amarillo',
  rosa: 'azul',
  naranja: 'rosa',
  morado: 'verde',
  amarillo: 'azul',
  marron: 'gris',
};

/** Las mismas piezas con la escala de color brillante. */
export function shinyLook(look: CreatureLook): CreatureLook {
  return { ...look, ramp: SHINY_RAMP[look.ramp] };
}

/** Clave de la textura de la versión brillante. */
export function shinySprite(sprite: string): string {
  return `${sprite}-brillo`;
}

/** Veces que se ha rescatado (las entradas de antes de #180 cuentan como 1). */
export function rescuesOf(entry: CollectionEntry | undefined): number {
  return entry ? (entry.rescues ?? 1) : 0;
}

/** ¿Le toca salir brillante a esta especie? Ya rescatada `SHINY_RESCUES` veces y aún sin la brillante. */
export function shinyDue(entry: CollectionEntry | undefined): boolean {
  return entry !== undefined && entry.shiny === undefined && rescuesOf(entry) >= SHINY_RESCUES;
}

/** Lo que se enseña en la ficha: cuántos rescates lleva hacia la brillante (con tope) y si ya la tiene. */
export function rescueProgress(entry: CollectionEntry | undefined): { done: number; need: number; shiny: boolean; due: boolean } {
  return { done: Math.min(rescuesOf(entry), SHINY_RESCUES), need: SHINY_RESCUES, shiny: entry?.shiny !== undefined, due: shinyDue(entry) };
}
