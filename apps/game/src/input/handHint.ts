import { drawHand, drawStickRing } from '@kalku/art';
import { glyphSource } from '../ui/icons';
import type { Dir, Point2 } from './stick';

/**
 * La mano dibujada que enseña a moverse sin palabras (debate del 20 dic 2026):
 * primero toca el suelo camino del objetivo (lo que mejor entiende un niño de
 * 5–6 años) y, una sola vez, arrastra con un joystick fantasma cuando el niño
 * cruza el mapa a toques. Nunca sale a la vez que un globo: quien la usa la
 * esconde al abrirse uno.
 */
export class HandHint {
  private readonly root: HTMLDivElement;
  private readonly hand: HTMLImageElement;
  private readonly ghost: HTMLImageElement;
  private readonly ripple: HTMLDivElement;
  private timer: number | undefined;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'hand-hint';
    this.root.hidden = true;
    this.root.setAttribute('aria-hidden', 'true');
    const img = (cls: string, url: string, size: number): HTMLImageElement => {
      const el = document.createElement('img');
      el.className = cls;
      el.src = url;
      el.width = size;
      el.height = size;
      el.alt = '';
      return el;
    };
    this.ghost = img('ghost', glyphSource({ art: 'stick-ring-none-walk', draw: () => drawStickRing() }).url, 120);
    this.ripple = document.createElement('div');
    this.ripple.className = 'ripple';
    this.hand = img('hand', glyphSource({ art: 'hand', draw: drawHand }).url, 64);
    this.root.append(this.ghost, this.ripple, this.hand);
    document.body.append(this.root);
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  /** Qué enseña ahora: tocar, arrastrar o nada. */
  get mode(): 'tap' | 'drag' | undefined {
    if (this.root.hidden) return undefined;
    return this.root.classList.contains('drag') ? 'drag' : 'tap';
  }

  /** La mano toca una y otra vez en `at` (px CSS), hasta que se esconde. */
  showTap(at: Point2): void {
    window.clearTimeout(this.timer);
    this.place(at);
    this.root.className = 'hand-hint tap';
    this.ghost.hidden = true;
    this.ripple.hidden = false;
    this.root.hidden = false;
  }

  /** La mano arrastra dos veces desde `at` hacia `dir`, con el joystick fantasma, y se va. */
  showDrag(at: Point2, dir: Dir): void {
    window.clearTimeout(this.timer);
    this.place(at);
    const d = { up: [0, -48], down: [0, 48], left: [-48, 0], right: [48, 0] }[dir];
    this.hand.style.setProperty('--hand-dx', `${d[0]}px`);
    this.hand.style.setProperty('--hand-dy', `${d[1]}px`);
    this.root.className = 'hand-hint drag';
    this.ghost.hidden = false;
    this.ripple.hidden = true;
    this.root.hidden = false;
    this.timer = window.setTimeout(() => this.hide(), 3300);
  }

  hide(): void {
    window.clearTimeout(this.timer);
    this.root.hidden = true;
    this.root.className = 'hand-hint';
  }

  destroy(): void {
    this.hide();
    this.root.remove();
  }

  private place(at: Point2): void {
    this.root.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`;
  }
}

/**
 * Cuántas veces se ha enseñado ya (solo en este aparato y solo para esto: no es
 * progreso). Se borra con la cuenta del niño (`LOCAL_KEYS`).
 */
export const HAND_KEY = 'kalku:mano';

export interface HandLessons {
  /** Veces que ha llegado al mapa con la lección de tocar (como mucho 3 cuentan). */
  readonly visits: number;
  /** Ya ha visto la mano que arrastra. */
  readonly dragShown: boolean;
  /** Ya ha usado el joystick alguna vez (entonces la mano que toca no vuelve). */
  readonly stickUsed: boolean;
}

export function parseHandLessons(raw: string | null): HandLessons {
  try {
    const v: unknown = JSON.parse(raw ?? '{}');
    const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
    const visits = typeof o.visits === 'number' && Number.isFinite(o.visits) ? Math.max(0, Math.floor(o.visits)) : 0;
    return { visits, dragShown: o.dragShown === true, stickUsed: o.stickUsed === true };
  } catch {
    return { visits: 0, dragShown: false, stickUsed: false };
  }
}

export function loadHandLessons(): HandLessons {
  try {
    return parseHandLessons(localStorage.getItem(HAND_KEY));
  } catch {
    return parseHandLessons(null);
  }
}

export function saveHandLessons(l: HandLessons): void {
  try {
    localStorage.setItem(HAND_KEY, JSON.stringify(l));
  } catch {
    // Sin sitio: la mano volverá a salir, sin más.
  }
}

/** La mano que toca sale en las 3 primeras llegadas al mapa, mientras no haya usado el joystick. */
export function handStillTeaching(l: HandLessons): boolean {
  return l.visits <= 3 && !l.stickUsed;
}

/** ¿Es un aparato que se usa con el dedo? (En el ordenador, nada de mano ni de joystick.) */
export function touchFirst(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}
