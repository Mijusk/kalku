/**
 * Lo que decide el control táctil del mapa (debate del 20 dic 2026): tocar y
 * soltar = ir o hablar; arrastrar = joystick que aparece donde se apoya el
 * dedo. Aquí solo hay cuentas puras (se prueban en test/stick.test.ts); lo de
 * Phaser y el HTML está en touchMove.ts. Todas las medidas son px CSS.
 */

export type Dir = 'up' | 'down' | 'left' | 'right';

export const STICK = {
  /** Anillo de la base (40 px de dibujo a escala 3). */
  base: 120,
  /** Pomo (18 px de dibujo a escala 3). */
  knob: 54,
  /** Lo que puede alejarse el pomo del centro. */
  travel: 48,
  /** Si el dedo se aleja más que esto, la base lo sigue. */
  follow: 72,
  /** Más cerca del centro no se anda (el héroe acaba su casilla y se para). */
  deadZone: 12,
  /** Para cambiar de eje hay que pasar 15 grados de la diagonal (no tiembla entre dos ejes). */
  hysteresisDeg: 15,
  /** Ayuda en las esquinas: la otra dirección cuenta si lleva al menos el 30 % del recorrido. */
  cornerShare: 0.3,
  /** Un toque que empieza a menos de esto del borde es el pulgar que sujeta: no cuenta. */
  edge: 8,
  /** Un dedo quieto tanto tiempo (sin joystick) deja de mandar y puede mandar otro. */
  staleMs: 2000,
  /** Empujando hacia el mismo lado tanto rato, el héroe corre solo. */
  runAfterMs: 1000,
  /** Un camino tocado de más casillas que esto también se hace corriendo. */
  runRoute: 6,
} as const;

/** Cuánto hay que arrastrar para que salga el joystick (si no, es un toque). */
export function dragThreshold(band: 'young' | 'older', onTalker: boolean): number {
  if (onTalker) return 32;
  return band === 'young' ? 24 : 20;
}

const horizontal = (d: Dir): boolean => d === 'left' || d === 'right';

/**
 * Hacia dónde empuja el pomo (dx, dy desde el centro de la base), en 4
 * direcciones. Con `current`, se queda en su eje hasta que el ángulo pasa la
 * diagonal en `hysteresisDeg` grados (a 60 grados del eje actual).
 */
export function stickDirection(dx: number, dy: number, current?: Dir): Dir | undefined {
  if (Math.hypot(dx, dy) < STICK.deadZone) return undefined;
  const h: Dir = dx < 0 ? 'left' : 'right';
  const v: Dir = dy < 0 ? 'up' : 'down';
  // Ángulo respecto a la horizontal, de 0 (del todo de lado) a 90 (del todo arriba o abajo).
  const fromH = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
  if (current === undefined) return fromH <= 45 ? h : v;
  const limit = 45 + STICK.hysteresisDeg;
  if (horizontal(current)) return fromH < limit ? h : v;
  return 90 - fromH < limit ? v : h;
}

/** La otra dirección (la del eje que no manda), si el dedo la empuja lo bastante para la ayuda en las esquinas. */
export function cornerDirection(dx: number, dy: number, main: Dir): Dir | undefined {
  const share = STICK.cornerShare * STICK.travel;
  if (horizontal(main)) return Math.abs(dy) >= share ? (dy < 0 ? 'up' : 'down') : undefined;
  return Math.abs(dx) >= share ? (dx < 0 ? 'left' : 'right') : undefined;
}

export interface Point2 {
  readonly x: number;
  readonly y: number;
}

/** La base sigue al dedo cuando este se aleja más de `follow`: así nunca se «sale» del joystick. */
export function followBase(base: Point2, finger: Point2): Point2 {
  const dx = finger.x - base.x;
  const dy = finger.y - base.y;
  const d = Math.hypot(dx, dy);
  if (d <= STICK.follow) return base;
  const k = (d - STICK.follow) / d;
  return { x: base.x + dx * k, y: base.y + dy * k };
}

/** Dónde se dibuja el pomo: hacia el dedo, como mucho `travel`. */
export function knobOffset(base: Point2, finger: Point2): Point2 {
  const dx = finger.x - base.x;
  const dy = finger.y - base.y;
  const d = Math.hypot(dx, dy);
  if (d <= STICK.travel) return { x: dx, y: dy };
  return { x: (dx / d) * STICK.travel, y: (dy / d) * STICK.travel };
}

/** La base no se pega al borde: su centro queda al menos a 64 px de cada lado. */
export function clampBase(p: Point2, width: number, height: number): Point2 {
  const m = Math.min(64, width / 2, height / 2);
  return { x: Math.min(width - m, Math.max(m, p.x)), y: Math.min(height - m, Math.max(m, p.y)) };
}

/** ¿Empieza este toque pegado al borde de la pantalla (el pulgar que sujeta el aparato)? */
export function atEdge(p: Point2, width: number, height: number): boolean {
  return p.x < STICK.edge || p.y < STICK.edge || p.x > width - STICK.edge || p.y > height - STICK.edge;
}

/**
 * ¿Corre solo? Con el joystick, tras `runAfterMs` hacia el mismo lado; con un
 * camino tocado, si es largo.
 */
export function autoRun(sameDirMs: number, routeLeft: number, fromStick: boolean): boolean {
  return fromStick ? sameDirMs >= STICK.runAfterMs : routeLeft > STICK.runRoute;
}

/**
 * En Brote la carrera entra poco a poco (a los 5–6 años un acelerón les hace
 * pasarse): de 0 a 1 en tres pasos. En Aventura, de golpe.
 */
export function runRamp(band: 'young' | 'older', runSteps: number): number {
  if (band === 'older') return runSteps > 0 ? 1 : 0;
  return Math.max(0, Math.min(1, runSteps / 3));
}

/** Un toque en el mapa: cuándo y hacia qué lado del héroe. */
export interface TapMark {
  readonly at: number;
  readonly dir: Dir;
}

/** Lado dominante de un punto respecto al héroe. */
export function sideOf(dx: number, dy: number): Dir {
  return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}

/**
 * ¿Va a toques cruzando el mapa? Tres toques hacia el mismo lado en menos de
 * 5 s: es el momento de enseñarle una vez la mano que arrastra.
 */
export function tapStreak(taps: readonly TapMark[], now: number): boolean {
  const recent = taps.filter((t) => now - t.at <= 5000).slice(-3);
  if (recent.length < 3) return false;
  return recent.every((t) => t.dir === recent[0]?.dir);
}
