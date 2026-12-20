import Phaser from 'phaser';
import { drawStickKnob, drawStickRing } from '@kalku/art';
import { glyphSource } from '../ui/icons';
import { atEdge, clampBase, cornerDirection, dragThreshold, followBase, knobOffset, STICK, stickDirection, type Dir, type Point2 } from './stick';
import './stick.css';

/**
 * Control del mapa con el dedo (debate del 20 dic 2026). Un solo control, sin
 * menú: tocar y soltar va a esa casilla o habla (como siempre); arrastrar saca
 * un joystick donde se apoyó el dedo. Con ratón, el clic va a la casilla al
 * momento, como antes. Solo manda el primer dedo (en clase, dos niños por
 * tableta); un dedo quieto 2 s sin joystick deja de mandar (el pulgar que
 * sujeta) y los toques pegados al borde no cuentan.
 */
export interface TouchMoveOptions {
  /** Brote o Aventura: el umbral de arrastre es mayor en Brote. */
  readonly band: () => 'young' | 'older';
  /** Un toque (al soltar) o un clic (al apretar) en el mapa. */
  readonly onTap: (pointer: Phaser.Input.Pointer) => void;
  /** Se mira antes que nada al apretar: si devuelve true, el toque ya está usado (cortar un momento, por ejemplo). */
  readonly onDown?: (pointer: Phaser.Input.Pointer) => boolean;
  /** ¿Hay alguien con quien hablar en ese punto del mundo? Ahí cuesta más que salga el joystick. */
  readonly talkerAt?: (worldX: number, worldY: number) => boolean;
  /** Ha salido el joystick: se olvida el camino tocado. */
  readonly onStickStart?: () => void;
  /** Se puede mover ahora (sin diálogo ni historia). Si no, el arrastre no saca el joystick. */
  readonly canMove?: () => boolean;
}

interface Finger {
  readonly id: number;
  readonly start: Point2;
  base: Point2;
  last: Point2;
  lastMoveAt: number;
  stick: boolean;
  readonly threshold: number;
}

const RING = STICK.base;
const KNOB = STICK.knob;

function ringUrl(dir: Dir | undefined, running: boolean): string {
  const key = `stick-ring-${dir ?? 'none'}-${running ? 'run' : 'walk'}`;
  return glyphSource({ art: key, draw: () => drawStickRing(dir, running) }).url;
}

export class TouchMove {
  private finger: Finger | undefined;
  private dir: Dir | undefined;
  private side: Dir | undefined;
  private dirSince = 0;
  private running = false;
  private readonly root: HTMLDivElement;
  private readonly ring: HTMLImageElement;
  private readonly knob: HTMLImageElement;
  private hideTimer: number | undefined;
  private shownKey = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly options: TouchMoveOptions,
  ) {
    // Dos dedos a la vez: el que sujeta el aparato y el que juega.
    if (scene.input.manager.pointersTotal < 3) scene.input.addPointer(1);
    this.root = document.createElement('div');
    this.root.className = 'stick';
    this.root.hidden = true;
    this.root.setAttribute('aria-hidden', 'true');
    this.ring = document.createElement('img');
    this.ring.className = 'stick-ring';
    this.ring.width = RING;
    this.ring.height = RING;
    this.ring.alt = '';
    this.knob = document.createElement('img');
    this.knob.className = 'stick-knob';
    this.knob.width = KNOB;
    this.knob.height = KNOB;
    this.knob.alt = '';
    this.knob.src = glyphSource({ art: 'stick-knob', draw: drawStickKnob }).url;
    this.root.append(this.ring, this.knob);
    document.body.append(this.root);

    const E = Phaser.Input.Events;
    scene.input.on(E.POINTER_DOWN, this.down, this);
    scene.input.on(E.POINTER_MOVE, this.move, this);
    scene.input.on(E.POINTER_UP, this.up, this);
    scene.input.on(E.POINTER_UP_OUTSIDE, this.up, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  /** Hacia dónde empuja ahora el joystick (nada si no lo hay o está en la zona muerta). */
  direction(): Dir | undefined {
    return this.finger?.stick ? this.dir : undefined;
  }

  /** La otra dirección que también empuja el dedo (para la ayuda en las esquinas). */
  corner(): Dir | undefined {
    return this.finger?.stick ? this.side : undefined;
  }

  /** Cuánto lleva empujando hacia el mismo lado (ms). */
  heldMs(now: number): number {
    return this.direction() === undefined ? 0 : now - this.dirSince;
  }

  /** ¿Hay un dedo en el mapa (con joystick o no)? */
  touching(): boolean {
    return this.finger !== undefined;
  }

  /** Corre solo: el anillo lo enseña con el trozo dorado doble. */
  setRunning(on: boolean): void {
    if (this.running === on) return;
    this.running = on;
    this.render();
  }

  /** Suelta lo que haya (al empezar un combate, una historia o un panel). */
  cancel(): void {
    this.finger = undefined;
    this.dir = undefined;
    this.side = undefined;
    this.fadeOut();
  }

  private destroy(): void {
    window.clearTimeout(this.hideTimer);
    this.root.remove();
    this.finger = undefined;
  }

  /** De coordenadas del juego a px CSS de la ventana. */
  private css(pointer: Phaser.Input.Pointer): Point2 {
    const rect = this.scene.game.canvas.getBoundingClientRect();
    const sx = rect.width / Math.max(1, this.scene.scale.width);
    const sy = rect.height / Math.max(1, this.scene.scale.height);
    return { x: rect.left + pointer.x * sx, y: rect.top + pointer.y * sy };
  }

  private down(pointer: Phaser.Input.Pointer): void {
    if (this.options.onDown?.(pointer)) return;
    if (!pointer.wasTouch) {
      this.options.onTap(pointer);
      return;
    }
    const at = this.css(pointer);
    if (atEdge(at, window.innerWidth, window.innerHeight)) return;
    const now = this.scene.time.now;
    const held = this.finger;
    if (held && (held.stick || now - held.lastMoveAt < STICK.staleMs)) return;
    const onTalker = this.options.talkerAt?.(pointer.worldX, pointer.worldY) ?? false;
    this.finger = { id: pointer.id, start: at, base: at, last: at, lastMoveAt: now, stick: false, threshold: dragThreshold(this.options.band(), onTalker) };
  }

  private move(pointer: Phaser.Input.Pointer): void {
    const f = this.finger;
    if (!f || pointer.id !== f.id || !pointer.isDown) return;
    const at = this.css(pointer);
    const now = this.scene.time.now;
    if (Math.hypot(at.x - f.last.x, at.y - f.last.y) > 2) {
      f.lastMoveAt = now;
      f.last = at;
    }
    if (!f.stick) {
      if (Math.hypot(at.x - f.start.x, at.y - f.start.y) <= f.threshold) return;
      if (this.options.canMove && !this.options.canMove()) return;
      f.stick = true;
      f.base = clampBase(f.start, window.innerWidth, window.innerHeight);
      this.dir = undefined;
      this.options.onStickStart?.();
    }
    f.base = clampBase(followBase(f.base, at), window.innerWidth, window.innerHeight);
    const dx = at.x - f.base.x;
    const dy = at.y - f.base.y;
    const dir = stickDirection(dx, dy, this.dir);
    if (dir !== this.dir) this.dirSince = now;
    this.dir = dir;
    this.side = dir ? cornerDirection(dx, dy, dir) : undefined;
    this.render();
  }

  private up(pointer: Phaser.Input.Pointer): void {
    const f = this.finger;
    if (!f || pointer.id !== f.id) return;
    this.finger = undefined;
    this.dir = undefined;
    this.side = undefined;
    if (f.stick) {
      this.fadeOut();
      return;
    }
    if (nearButton(this.css(pointer))) return;
    this.options.onTap(pointer);
  }

  private render(): void {
    const f = this.finger;
    if (!f?.stick) return;
    window.clearTimeout(this.hideTimer);
    this.root.hidden = false;
    this.root.classList.remove('stick-out');
    const key = `${this.dir ?? 'none'}-${this.running}`;
    if (key !== this.shownKey) {
      this.ring.src = ringUrl(this.dir, this.running);
      this.shownKey = key;
    }
    this.root.style.transform = `translate(${Math.round(f.base.x - RING / 2)}px, ${Math.round(f.base.y - RING / 2)}px)`;
    const k = knobOffset(f.base, f.last);
    this.knob.style.transform = `translate(${Math.round(k.x + (RING - KNOB) / 2)}px, ${Math.round(k.y + (RING - KNOB) / 2)}px)`;
  }

  /** Al soltar se va en 150 ms. */
  private fadeOut(): void {
    if (this.root.hidden) return;
    this.root.classList.add('stick-out');
    window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      this.root.hidden = true;
      this.root.classList.remove('stick-out');
    }, 150);
  }
}

/**
 * ¿Ha caído el toque a menos de 12 px de un botón de la pantalla? Entonces
 * quería el botón: el héroe no se mueve (auditoría H16).
 */
function nearButton(at: Point2): boolean {
  const margin = 12;
  for (const el of document.querySelectorAll<HTMLElement>('#ui button')) {
    if (el.offsetParent === null) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0) continue;
    if (at.x >= r.left - margin && at.x <= r.right + margin && at.y >= r.top - margin && at.y <= r.bottom + margin) return true;
  }
  return false;
}
