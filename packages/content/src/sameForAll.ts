/**
 * Corrección 16 del debate de cuatro (#261): lo que abre el docente (un
 * atajo, un capítulo, un castillo que se salta) se ve igual para toda la
 * clase. Nada señala al niño que va por detrás: ni «abierto por tu maestra»
 * ni listas de «pendientes». Frases que no pueden salir en ningún texto para
 * el niño (es y ca); los tests las buscan en las escenas y en la interfaz.
 *
 * Quien se salta un castillo no llega peor armado: `withCastlesSoFar` le da
 * el castillo por ganado (sello, campana y la mejora de su botón).
 */
export const SINGLES_OUT: readonly RegExp[] = [
  /abiert[oa]s? por (tu|el|la) (maestr[oa]|profe|docente|profesor|profesora|tutor[a]?)/i,
  /te (lo|la|los|las) ha abierto (tu|el|la) /i,
  /obert[ae]?s? (pel|pel teu|per la|per la teva) (mestr[ea]|profe|docent|professor|professora|tutor[a]?)/i,
  /t['’]ho ha obert (el|la|el teu|la teva) (mestr[ea]|profe|docent|professor|professora|tutor[a]?)/i,
  /\b(tareas|cosas|castillos|retos|misiones|capítulos) pendientes\b/i,
  /\b(tasques|coses|castells|reptes|missions|capítols) pendents\b/i,
  /\bte (has|lo has) saltado\b/i,
  /\bt['’]has saltat\b/i,
  /\bvas (atrasad|retrasad)[oa]\b/i,
  /\bvas endarrerit\b/i,
];

/** ¿Este texto señala al niño que va por detrás? */
export function singlesOut(text: string): boolean {
  return SINGLES_OUT.some((r) => r.test(text));
}
