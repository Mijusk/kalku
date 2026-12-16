import type { MotifKind } from '@kalku/art';
import type { Exercise, Localized } from '@kalku/exercises';
import type { Band } from './story/scenes.js';

/**
 * La pista que dibuja la cosa contable del castillo (acta del debate del 10
 * dic, punto 6): lo que el niño ve despertar en cada sección es lo que luego
 * le ayuda a calcular. Con los números del ejercicio: dos ramos que se juntan
 * en el Castillo de las Sumas, peldaños que se quitan en la Torre de las
 * Restas, cajas de diez en el de las Decenas, un macizo en filas en la
 * Fortaleza de las Tablas y gotas que se reparten en canales en el Palacio
 * del Reparto.
 *
 * Solo cuando la cuenta es de la familia del castillo y cabe en el dibujo: el
 * motor mezcla habilidades (60/25/15) y, si no casa, sale la pista de siempre.
 * Nunca enseña la respuesta: se dibujan los datos, no el resultado.
 */
export interface MotifHint {
  kind: MotifKind;
  /** Los grupos que se dibujan, de izquierda a derecha. */
  groups: readonly MotifHintGroup[];
  /** La frase corta que va con el dibujo. */
  text: Localized;
}

export interface MotifHintGroup {
  /** Cuántas cosas tiene el grupo. */
  n: number;
  /** En filas de cuántas (macizo) o cuántos canales vacíos (reparto). */
  per?: number;
  /** Cuántas se tachan (peldaños que se quitan). */
  crossed?: number;
}

/** Topes para que el dibujo se lea de un vistazo. */
export const MOTIF_HINT_LIMITS = { bunch: 20, steps: 20, tens: 99, rowsSide: 10, channels: 60, channelsCount: 10 } as const;

/** «1 flor», «3 flores»: el número con su palabra en singular o plural. */
function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** La pista dibujada de esta cuenta con la cosa contable `kind`, o nada si no casa. */
export function motifHint(kind: MotifKind, ex: Exercise): MotifHint | undefined {
  if (ex.hidden !== 'c' || ex.story || ex.hint || ex.custom) return undefined;
  const { a, b } = ex;
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return undefined;
  switch (kind) {
    case 'bunch':
      if (ex.operator !== '+' || a + b > MOTIF_HINT_LIMITS.bunch || a === 0 || b === 0) return undefined;
      return {
        kind,
        groups: [{ n: a }, { n: b }],
        text: {
          es: `Como los ramos: junta ${count(a, 'flor', 'flores')} y ${count(b, 'flor', 'flores')}.`,
          ca: `Com els rams: ajunta ${count(a, 'flor', 'flors')} i ${count(b, 'flor', 'flors')}.`,
        },
      };
    case 'steps':
      if (ex.operator !== '-' || a > MOTIF_HINT_LIMITS.steps || b > a || b === 0) return undefined;
      return {
        kind,
        groups: [{ n: a, crossed: b }],
        text: {
          es: `Como los peldaños: hay ${a} y se ${b === 1 ? 'quita' : 'quitan'} ${b}.`,
          ca: `Com els esglaons: n'hi ha ${a} i se'n ${b === 1 ? 'treu' : 'treuen'} ${b}.`,
        },
      };
    case 'tens':
      if ((ex.operator !== '+' && ex.operator !== '-') || a > MOTIF_HINT_LIMITS.tens || b > MOTIF_HINT_LIMITS.tens || Math.max(a, b) < 10) return undefined;
      return {
        kind,
        groups: [{ n: a }, { n: b }],
        text: {
          es: `Como las cajas de diez: ${a} son ${count(Math.floor(a / 10), 'caja', 'cajas')} y ${count(a % 10, 'suelta', 'sueltas')}; ${b} son ${count(Math.floor(b / 10), 'caja', 'cajas')} y ${count(b % 10, 'suelta', 'sueltas')}.`,
          ca: `Com les caixes de deu: ${a} són ${count(Math.floor(a / 10), 'caixa', 'caixes')} i ${count(a % 10, 'solta', 'soltes')}; ${b} són ${count(Math.floor(b / 10), 'caixa', 'caixes')} i ${count(b % 10, 'solta', 'soltes')}.`,
        },
      };
    case 'rows':
      if (ex.operator !== '*' || a < 1 || b < 1 || a > MOTIF_HINT_LIMITS.rowsSide || b > MOTIF_HINT_LIMITS.rowsSide) return undefined;
      return {
        kind,
        groups: [{ n: a * b, per: b }],
        text: {
          es: `Como el macizo: ${count(a, 'fila', 'filas')} de ${count(b, 'flor', 'flores')}.`,
          ca: `Com el parterre: ${count(a, 'fila', 'files')} de ${count(b, 'flor', 'flors')}.`,
        },
      };
    case 'channels':
      if (ex.operator !== '/' || b < 1 || a > MOTIF_HINT_LIMITS.channels || b > MOTIF_HINT_LIMITS.channelsCount) return undefined;
      return {
        kind,
        groups: [{ n: a, per: b }],
        text: {
          es: `Como los canales: reparte ${count(a, 'gota', 'gotas')} en ${count(b, 'canal', 'canales iguales')}.`,
          ca: `Com els canals: reparteix ${count(a, 'gota', 'gotes')} en ${count(b, 'canal', 'canals iguals')}.`,
        },
      };
    case 'loaves':
    case 'weights':
    case 'mosaic':
    case 'pennants':
    case 'bells':
      // Las fracciones, las medidas, la geometría y los datos ya llevan su dibujo (barra, regla, cuadrícula…) en el propio ejercicio.
      return undefined;
  }
}

/**
 * ¿Toca dibujar la pista en este nivel? En Brote, desde la primera; en
 * Aventura, desde la segunda (la primera es solo la frase).
 */
export function motifHintLevel(band: Band): number {
  return band === 'older' ? 2 : 1;
}
