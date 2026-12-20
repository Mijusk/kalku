import Phaser from 'phaser';
import { reducedMotion } from '../ui/fx';

const GOLD = 0xffd84d;
const ORANGE = 0xf29233;
const DARK = 0x1c2430;

/**
 * Marca de destino en el mapa (auditoría H14, debate del 20 dic 2026): cuatro
 * esquinas en L doradas sobre la casilla tocada. Si allí no se puede ir, las
 * esquinas son naranjas, tiemblan y se ponen donde parará el héroe. Nunca rojo.
 */
export class TapMarker {
  /** Lo que se pinta (a todo color sobre el mapa gris, ver vividLayer.ts). */
  readonly g: Phaser.GameObjects.Graphics;
  private tile: { x: number; y: number } | undefined;
  private fade: Phaser.Time.TimerEvent | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly size: number,
    depth = 1.9,
  ) {
    this.g = scene.add.graphics().setDepth(depth).setVisible(false);
  }

  show(tile: { x: number; y: number }, ok: boolean): void {
    this.fade?.remove();
    this.scene.tweens.killTweensOf(this.g);
    this.tile = { ...tile };
    const g = this.g;
    g.clear().setAlpha(1).setPosition(0, 0).setVisible(true);
    const x0 = tile.x * this.size;
    const y0 = tile.y * this.size;
    const s = this.size;
    const arm = 5;
    const color = ok ? GOLD : ORANGE;
    // Cada esquina: dos brazos de 1 px con contorno oscuro alrededor.
    const corners: [number, number, number, number][] = [
      [x0, y0, 1, 1],
      [x0 + s - 1, y0, -1, 1],
      [x0, y0 + s - 1, 1, -1],
      [x0 + s - 1, y0 + s - 1, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      const hx = sx > 0 ? cx : cx - arm + 1;
      const vy = sy > 0 ? cy : cy - arm + 1;
      g.fillStyle(DARK, 0.8);
      g.fillRect(hx - 1, cy - 1, arm + 2, 3);
      g.fillRect(cx - 1, vy - 1, 3, arm + 2);
      g.fillStyle(color, 1);
      g.fillRect(hx, cy, arm, 1);
      g.fillRect(cx, vy, 1, arm);
    }
    if (!ok) {
      if (!reducedMotion()) this.scene.tweens.add({ targets: g, x: 1, duration: 50, yoyo: true, repeat: 3 });
      this.fade = this.scene.time.delayedCall(900, () => this.hide());
    }
  }

  /** El héroe ha llegado a `tile`: si era la casilla marcada, la marca se va. */
  arrive(tile: { x: number; y: number }): void {
    if (this.tile && this.tile.x === tile.x && this.tile.y === tile.y) this.hide();
  }

  hide(): void {
    this.fade?.remove();
    this.fade = undefined;
    this.tile = undefined;
    this.scene.tweens.killTweensOf(this.g);
    this.g.setVisible(false).clear();
  }
}
