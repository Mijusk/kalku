/**
 * Aviso «¡El mapa ha crecido!» (#252). Se guarda en el progreso qué versión
 * del mapa ha visto el niño: quien jugaba con el mapa de antes del hito 13 ve
 * una vez a Uni contándolo, sin perder nada. Funciones puras, sin pantalla.
 */

/** Versión del mapa: 1 = el de antes del hito 13 («Un mundo más grande»); 2 = el mapa grande. */
export const MAP_VERSION = 2;

/** Un guardado sin versión del mapa es de antes del mapa grande (versión 1). */
export function parseMapVersion(raw: unknown): number {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 1 ? Math.min(raw, MAP_VERSION) : 1;
}

/** Hay que avisar si ya había llegado al mapa (prueba de nivel hecha) con una versión de antes. */
export function needsMapNews(progress: { readonly mapVersion: number; readonly placementDone: boolean }): boolean {
  return progress.placementDone && progress.mapVersion < MAP_VERSION;
}
