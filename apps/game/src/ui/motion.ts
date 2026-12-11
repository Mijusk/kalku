import type { MotionLevel } from './transitionPlan';

/**
 * «Reducir movimiento»: lo pide el sistema (`prefers-reduced-motion`) o el
 * ajuste «Menos movimiento» del juego (en los Chromebooks de clase casi nunca
 * se puede cambiar el del sistema). Con él, nada se desliza ni rebota: solo
 * fundidos cortos.
 */
export function motionLevel(): MotionLevel {
  if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'less') return 'less';
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'less';
  return 'full';
}

/** Atajo: true con «reducir movimiento» (del sistema o del juego). */
export function reducedMotion(): boolean {
  return motionLevel() === 'less';
}
