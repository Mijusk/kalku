import Phaser from 'phaser';
import { CHARACTER_PX, RIDER_H } from '@kalku/art';
import { isRiding, moveSpeed, stepDuration } from '@kalku/content';
import { sfx } from '../audio/sound';
import { HERO_KEY, RIDER_KEY } from '../art/textures';
import { tr } from '../i18n';
import { BIKE_GLYPH, SHOE_GLYPH, withIcon, type Glyph } from '../ui/icons';
import { loadProgress, saveProgress } from '../progress';
import { touchFirst } from '../input/handHint';

/** Registro de Phaser: «Correr» encendido con el botón (dura toda la partida, no se guarda). */
const RUN_TOGGLE_KEY = 'runToggle';
/** Registro: ya se ha dicho en esta partida cómo correr. */
const RUN_HINT_KEY = 'runHinted';

/**
 * Cómo se mueve el personaje por el mapa: andar, correr (mantener
 * Mayúsculas o el botón «Correr») y la bici (tecla B o el botón «Bici»).
 * Lo rápido que va sale de `moveSpeed` (bambas y bici de `gear.ts`). Solo
 * cambia el mapa: los ejercicios y el combate son iguales vayas como vayas.
 */
export class WorldGear {
  private shift: Phaser.Input.Keyboard.Key | undefined;
  private bar: HTMLElement | undefined;
  private runButton: HTMLButtonElement | undefined;
  private bikeButton: HTMLButtonElement | undefined;
  /** Copia de lo guardado (bambas, bici y si va en ella), para no leer el guardado en cada paso. */
  private gear: readonly string[] = [];
  private ride = false;
  /** Carrera sola con el dedo (0 = andar, 1 = corriendo del todo; en Brote sube poco a poco). */
  private auto = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hero: Phaser.GameObjects.Image,
  ) {
    const keyboard = scene.input.keyboard;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.shift = keyboard?.addKey(K.SHIFT);
    keyboard?.addKey(K.B).on('down', () => this.toggleBike());
    this.refresh();
  }

  /** Vuelve a leer lo guardado (tras comprar en la tienda) y pone el dibujo que toca. */
  refresh(): void {
    const progress = loadProgress();
    this.gear = progress.gear;
    this.ride = progress.riding;
    this.applyLook();
  }

  /** ¿Corre ahora? Con Mayúsculas pulsada o con el botón encendido. */
  private running(): boolean {
    return this.shift?.isDown === true || this.scene.registry.get(RUN_TOGGLE_KEY) === true;
  }

  /** ¿Va en bici? Solo si tiene bici y la ha elegido. */
  riding(): boolean {
    return isRiding({ owned: this.gear, riding: this.ride });
  }

  /**
   * Corre solo, sin botón (debate del 20 dic 2026): el joystick lleva un rato
   * hacia el mismo lado o el camino tocado es largo. `ramp` va de 0 a 1.
   */
  setAuto(ramp: number): void {
    this.auto = Math.max(0, Math.min(1, ramp));
  }

  /** ¿Va corriendo solo ahora (para el polvo de los pies)? */
  autoRunning(): boolean {
    return this.auto > 0 && !this.riding();
  }

  /** Lo que tarda ahora un paso de una casilla. */
  stepMs(baseMs: number): number {
    const state = { owned: this.gear, riding: this.ride };
    if (this.running()) return stepDuration(baseMs, moveSpeed({ ...state, running: true }));
    const walk = moveSpeed({ ...state, running: false });
    if (this.auto === 0) return stepDuration(baseMs, walk);
    const run = moveSpeed({ ...state, running: true });
    return stepDuration(baseMs, walk + (run - walk) * this.auto);
  }

  /** Fotograma de un paso: en bici, los radios giran (0 y 1); a pie, el paso que toque. */
  stepFrame(walkFrame: number): number {
    return this.riding() ? (walkFrame === 1 ? 1 : 0) : walkFrame;
  }

  /** El personaje a pie o en su bici, con su textura y su punto de apoyo. */
  private applyLook(): void {
    const bike = this.riding() && this.scene.textures.exists(RIDER_KEY);
    // En bici el dibujo mide 16×20: el personaje queda en el mismo sitio y las ruedas asoman debajo.
    this.hero.setTexture(bike ? RIDER_KEY : HERO_KEY, 0).setOrigin(0.5, bike ? CHARACTER_PX / 2 / RIDER_H : 0.5);
    this.renderButtons();
  }

  /** Sube o baja de la bici (si tiene). */
  toggleBike(): void {
    const progress = loadProgress();
    if (!isRiding({ owned: progress.gear, riding: true })) return;
    progress.riding = !progress.riding;
    saveProgress(progress);
    this.ride = progress.riding;
    sfx('tap');
    this.applyLook();
  }

  private toggleRun(): void {
    this.scene.registry.set(RUN_TOGGLE_KEY, this.scene.registry.get(RUN_TOGGLE_KEY) !== true);
    sfx('tap');
    this.renderButtons();
  }

  /** Botones «Correr» y «Bici», abajo a la derecha: para el móvil y la tableta, sin teclado. */
  createButtons(ui: HTMLElement): void {
    const locale = loadProgress().locale;
    const bar = document.createElement('div');
    bar.className = 'world-move';
    const make = (label: string, icon: Glyph, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-small';
      b.textContent = label;
      withIcon(b, icon, 24);
      // El toque en el botón no debe mover al personaje.
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', onClick);
      return b;
    };
    this.runButton = make(tr('runButton', locale), SHOE_GLYPH, () => this.toggleRun());
    this.bikeButton = make(tr('bikeButton', locale), BIKE_GLYPH, () => this.toggleBike());
    bar.append(this.runButton, this.bikeButton);
    ui.append(bar);
    this.bar = bar;
    this.renderButtons();
  }

  private renderButtons(): void {
    if (!this.bar || !this.runButton || !this.bikeButton) return;
    const hasBike = isRiding({ owned: this.gear, riding: true });
    const riding = hasBike && this.ride;
    this.bikeButton.hidden = !hasBike;
    this.bikeButton.setAttribute('aria-pressed', String(riding));
    // En bici no se corre: el botón se esconde para no liar. Con el dedo tampoco hay botón: se corre solo.
    this.runButton.hidden = riding || touchFirst();
    this.runButton.setAttribute('aria-pressed', String(this.scene.registry.get(RUN_TOGGLE_KEY) === true));
  }

  /** Una vez por partida, al echar a andar por el mapa, cómo se corre. */
  hintOnce(show: (text: string) => void): void {
    // Con el dedo no hay Mayúsculas ni botón: se corre solo, así que no hay nada que explicar.
    if (touchFirst() || this.scene.registry.get(RUN_HINT_KEY) === true) return;
    this.scene.registry.set(RUN_HINT_KEY, true);
    show(tr('runHint', loadProgress().locale));
  }
}
