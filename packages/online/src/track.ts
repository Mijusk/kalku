import type { Point } from '@kalku/world';
import { decodeSteps } from './protocol.js';

/**
 * Por dónde va un compañero en la pantalla. Los caminos llegan a saltos (uno
 * por latido), así que se guardan en cola y se andan casilla a casilla. Si la
 * cola se alarga (la red ha ido a tirones), anda algo más deprisa hasta
 * ponerse al día; si está muy lejos (ha viajado con Uni), aparece allí.
 */
export interface Track {
  /** Casilla de la que sale. */
  from: Point;
  /** Lo que falta por andar. */
  queue: Point[];
  /** Cuánto lleva del paso en marcha (0–1). */
  progress: number;
  stepMs: number;
}

/** Más lejos que esto, no anda hasta allí: aparece. */
export const JUMP_TILES = 4;
/** Con más pasos en cola que estos, acelera. */
const QUEUE_OK = 6;

export function createTrack(at: Point): Track {
  return { from: { ...at }, queue: [], progress: 0, stepMs: 150 };
}

/** Llega un camino. Devuelve true si el compañero aparece en otro sitio (sin andar hasta él). */
export function pushMove(track: Track, start: Point, steps: string, ms: number): boolean {
  const last = track.queue.at(-1) ?? track.from;
  const gap = Math.abs(last.x - start.x) + Math.abs(last.y - start.y);
  track.stepMs = ms;
  const path = decodeSteps(start, steps);
  if (gap === 0) {
    track.queue.push(...path);
    return false;
  }
  if (gap > JUMP_TILES) {
    track.from = { ...start };
    track.queue = path;
    track.progress = 0;
    return true;
  }
  // Un hueco pequeño (se perdió un latido): se une en línea, primero de lado y luego de arriba abajo.
  let at = last;
  while (at.x !== start.x || at.y !== start.y) {
    at = at.x !== start.x ? { x: at.x + Math.sign(start.x - at.x), y: at.y } : { x: at.x, y: at.y + Math.sign(start.y - at.y) };
    track.queue.push(at);
  }
  track.queue.push(...path);
  return false;
}

export interface TrackView {
  x: number;
  y: number;
  moving: boolean;
  /** Hacia dónde mira: −1 izquierda, 1 derecha, 0 como estaba. */
  side: -1 | 0 | 1;
  /** Pasos que ha dado en este avance (para alternar los pies). */
  stepped: number;
}

/** Avanza `dt` ms y devuelve dónde está, en casillas con decimales. */
export function advance(track: Track, dt: number): TrackView {
  let left = Math.max(0, dt);
  let stepped = 0;
  while (left > 0 && track.queue.length > 0) {
    const hurry = track.queue.length > QUEUE_OK ? Math.min(2.5, 1 + (track.queue.length - QUEUE_OK) * 0.1) : 1;
    const ms = track.stepMs / hurry;
    const need = (1 - track.progress) * ms;
    if (left < need) {
      track.progress += left / ms;
      left = 0;
    } else {
      left -= need;
      track.from = track.queue.shift() as Point;
      track.progress = 0;
      stepped += 1;
    }
  }
  const next = track.queue[0];
  if (!next) return { x: track.from.x, y: track.from.y, moving: false, side: 0, stepped };
  const dx = next.x - track.from.x;
  const dy = next.y - track.from.y;
  return { x: track.from.x + dx * track.progress, y: track.from.y + dy * track.progress, moving: true, side: dx < 0 ? -1 : dx > 0 ? 1 : 0, stepped };
}
