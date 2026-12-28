/**
 * La insignia de aventurero que ven los compañeros (debate del 28 dic 2026).
 * Habla de haber jugado y abierto castillos, nunca del nivel de mates ni de
 * los aciertos. Son huellas: tres por castillo y una por día jugado, con un
 * tope de tres días por semana para que no mida quién tiene tableta en casa.
 * Se enseña la insignia, no el número, y nunca baja.
 */
export const BADGE_STEPS = [0, 3, 8, 15, 24, 35] as const;
export const BADGE_COUNT = BADGE_STEPS.length;
export const FOOTPRINTS = { castle: 3, day: 1, maxDaysPerWeek: 3 } as const;

/** Huellas de unos castillos y de los días jugados en cada semana. */
export function footprints(castles: number, daysPerWeek: readonly number[] = []): number {
  const days = daysPerWeek.reduce((sum, d) => sum + Math.min(FOOTPRINTS.maxDaysPerWeek, Math.max(0, Math.floor(d))), 0);
  return Math.max(0, Math.floor(castles)) * FOOTPRINTS.castle + days * FOOTPRINTS.day;
}

/** La insignia (de 0 a 5) que toca con esas huellas. */
export function badgeFor(prints: number): number {
  let badge = 0;
  BADGE_STEPS.forEach((from, i) => {
    if (prints >= from) badge = i;
  });
  return badge;
}
