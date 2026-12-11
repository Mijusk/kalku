/**
 * Reglas de las transiciones entre pantallas (debate del 11 dic 2026, ver
 * docs/DECISIONS.md). Sin DOM ni Phaser: solo decide qué transición toca y
 * cuánto dura, para poder probarlo.
 */

/** `full`: con movimiento. `less`: «reducir movimiento» (sistema o ajuste): solo fundidos cortos. */
export type MotionLevel = 'full' | 'less';

/**
 * `fade`: cortina verde oscuro que se funde. `iris`: círculo que se cierra
 * sobre el personaje (solo al entrar en un combate) o se abre desde él (al
 * volver). `none`: sin cortina (la primera carga).
 */
export type CurtainKind = 'fade' | 'iris' | 'none';

export interface CurtainPlan {
  close: CurtainKind;
  open: CurtainKind;
  /** Lo que tarda en taparse la pantalla vieja, en ms. */
  closeMs: number;
  /** Lo que tarda en verse la pantalla nueva, en ms. */
  openMs: number;
}

/** Duraciones en ms. Salir siempre más rápido que entrar; nada pasa de 0,3 s. */
export const MOTION_MS = {
  curtainClose: 140,
  curtainOpen: 200,
  irisClose: 280,
  irisOpen: 220,
  /** Ventanas de pantalla entera (Mapa, Misiones, Mochila, Ajustes…): entran desde la derecha. */
  sheetIn: 180,
  /** …y se van hacia la derecha. */
  sheetOut: 160,
  /** Panel del lado (ejercicio, casa, crear personaje) cuando aparece sin cortina. */
  panelIn: 220,
  /** Con «reducir movimiento», todo es un fundido de opacidad de este tiempo. */
  reduced: 110,
  /** Si la pantalla nueva tarda más que esto en montarse, se ve algo vivo encima de la cortina. */
  slowHint: 400,
} as const;

/** Escenas desde las que se entra en un combate (el iris se cierra sobre el personaje). */
const WALKING_SCENES: ReadonlySet<string> = new Set(['world', 'castle']);

/** Qué cortina toca al pasar de la escena `from` a `to`. */
export function curtainPlan(from: string | undefined, to: string, motion: MotionLevel): CurtainPlan {
  // La primera carga no se anima: el juego aparece y ya.
  if (from === undefined || from === 'boot') return { close: 'none', open: 'none', closeMs: 0, openMs: 0 };
  if (motion === 'less') return { close: 'fade', open: 'fade', closeMs: MOTION_MS.reduced, openMs: MOTION_MS.reduced };
  const intoBattle = to === 'battle' && WALKING_SCENES.has(from);
  const outOfBattle = from === 'battle' && WALKING_SCENES.has(to);
  return {
    close: intoBattle ? 'iris' : 'fade',
    open: outOfBattle ? 'iris' : 'fade',
    closeMs: intoBattle ? MOTION_MS.irisClose : MOTION_MS.curtainClose,
    openMs: outOfBattle ? MOTION_MS.irisOpen : MOTION_MS.curtainOpen,
  };
}

/** Un fotograma de la Web Animations API (`opacity`, `transform`…). */
export type Frame = Record<string, string | number>;

/** Fotogramas de una ventana de pantalla entera al entrar (`in`) o salir (`out`). */
export function sheetFrames(direction: 'in' | 'out', motion: MotionLevel): { frames: Frame[]; ms: number; easing: string } {
  if (motion === 'less') {
    const frames = [{ opacity: 0 }, { opacity: 1 }];
    return { frames: direction === 'in' ? frames : frames.reverse(), ms: MOTION_MS.reduced, easing: 'linear' };
  }
  if (direction === 'in') {
    return { frames: [{ opacity: 0, transform: 'translateX(48px)' }, { opacity: 1, transform: 'none' }], ms: MOTION_MS.sheetIn, easing: EASE_IN_PLACE };
  }
  return { frames: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(35%)' }], ms: MOTION_MS.sheetOut, easing: EASE_AWAY };
}

/** Fotogramas del panel del lado (o de abajo, en vertical) cuando aparece a mitad de una escena. */
export function panelFrames(side: 'right' | 'bottom', motion: MotionLevel): { frames: Frame[]; ms: number; easing: string } {
  if (motion === 'less') return { frames: [{ opacity: 0 }, { opacity: 1 }], ms: MOTION_MS.reduced, easing: 'linear' };
  const from = side === 'right' ? 'translateX(64px)' : 'translateY(24px)';
  return { frames: [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], ms: MOTION_MS.panelIn, easing: EASE_IN_PLACE };
}

/** Curva para lo que llega: rápido al principio y se posa suave. */
export const EASE_IN_PLACE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
/** Curva para lo que se va: arranca suave y acelera. */
export const EASE_AWAY = 'cubic-bezier(0.4, 0, 1, 1)';
