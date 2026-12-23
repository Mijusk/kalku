import { reducedMotion } from '../ui/motion';

/**
 * «Un toque las acelera» (lo decidió Luis el 23 dic 2026): en las escenas entre
 * pruebas del primer minuto, un toque hace que lo que queda de esa escena vaya
 * más deprisa. No se salta nada: pasa todo, en el mismo orden. Quien no toca la
 * ve igual que siempre, y la siguiente escena vuelve a empezar a su paso.
 *
 * Solo corren los dibujos y las esperas. Los globos y la voz no se aceleran
 * nunca. Los gritos que saltan salen de uno en uno: el nuevo quita al anterior.
 */

/** Cuántas veces más deprisa va la escena tras el toque. */
export const HURRY_SPEED = 3;
/** Un toque recién empezada la escena es de lo de antes (el segundo de un doble toque en «Seguir»): no cuenta. */
export const HURRY_FRESH_MS = 450;

/** Lo que se acelera de una escena de Phaser. */
export interface HurryTarget {
  tweens: { timeScale: number };
  time: { timeScale: number };
}

export class Hurry {
  private since: number | undefined;
  private fast = false;
  private touched = false;

  /** `calm`: con «menos movimiento» solo se acortan las esperas; nada se mueve más deprisa. */
  constructor(
    private readonly target: HurryTarget,
    private readonly calm: () => boolean = reducedMotion,
    private readonly now: () => number = () => performance.now(),
  ) {}

  /** Empieza un trozo de escena sin globos ni prueba: desde aquí, un toque lo acelera. */
  start(): void {
    this.set(false);
    this.touched = false;
    this.since = this.now();
  }

  /** Acaba el trozo (sale un globo o una prueba): todo vuelve a su paso. Devuelve si el niño ha tocado. */
  stop(): boolean {
    const touched = this.touched;
    this.set(false);
    this.touched = false;
    this.since = undefined;
    return touched;
  }

  /** Un toque en cualquier sitio de la pantalla. */
  tap(): void {
    if (this.since === undefined) return;
    this.touched = true;
    if (this.now() - this.since >= HURRY_FRESH_MS) this.set(true);
  }

  get on(): boolean {
    return this.fast;
  }

  /** Escucha los toques (y Intro o espacio) en toda la página. Devuelve cómo dejar de escuchar. */
  listen(): () => void {
    const onPointer = (): void => this.tap();
    const onKey = (e: KeyboardEvent): void => {
      if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) this.tap();
    };
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('keydown', onKey, true);
      this.stop();
    };
  }

  private set(fast: boolean): void {
    this.fast = fast;
    this.target.time.timeScale = fast ? HURRY_SPEED : 1;
    this.target.tweens.timeScale = fast && !this.calm() ? HURRY_SPEED : 1;
  }
}
