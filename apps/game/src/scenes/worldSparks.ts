import type Phaser from 'phaser';
import { sparkSpots, type SparkSpot } from '@kalku/content';
import type { Point, RegionMap } from '@kalku/world';
import { mapSpriteKey, TILE_SIZE } from '../art/textures';
import { loadProgress } from '../progress';
import { reducedMotion } from '../ui/fx';
import { burst } from './battleFx';

interface SparkMark {
  spot: SparkSpot;
  sprite: Phaser.GameObjects.Image;
}

/**
 * Chispitas perdidas en el mapa (#119): una estrellita en cada sitio que aún
 * no ha recogido. Siempre se ve (también con «reducir movimiento»); si se
 * puede, parpadea y suelta chispas de vez en cuando para que se vea de lejos.
 */
export class WorldSparks {
  private readonly marks: SparkMark[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    region: RegionMap,
    regionId: string,
  ) {
    const found = new Set(loadProgress().sparks);
    const still = reducedMotion();
    for (const spot of sparkSpots(region, regionId)) {
      if (found.has(spot.id)) continue;
      const sprite = scene.add
        .image(spot.tile.x * TILE_SIZE + TILE_SIZE / 2, spot.tile.y * TILE_SIZE + TILE_SIZE / 2, mapSpriteKey('chispita'))
        .setDepth(1);
      if (!still) {
        scene.tweens.add({ targets: sprite, scale: 0.75, alpha: 0.7, duration: 700 + (spot.index % 4) * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      this.marks.push({ spot, sprite });
    }
    if (!still && this.marks.length > 0) {
      scene.time.addEvent({
        delay: 1800,
        loop: true,
        callback: () => {
          // Una cada vez, por turnos, para que no parezca fuegos artificiales.
          const mark = this.marks[Math.floor(scene.time.now / 1800) % this.marks.length];
          if (mark) burst(scene, mark.sprite.x, mark.sprite.y, 'spark', 4);
        },
      });
    }
  }

  /** La chispita que está en esta casilla (si aún no se ha recogido). */
  at(tile: Point): SparkSpot | undefined {
    return this.marks.find((m) => m.spot.tile.x === tile.x && m.spot.tile.y === tile.y)?.spot;
  }

  /** Recogida: se va con un estallido de estrellas. */
  collect(id: string): void {
    const i = this.marks.findIndex((m) => m.spot.id === id);
    const mark = this.marks[i];
    if (!mark) return;
    this.marks.splice(i, 1);
    if (!reducedMotion()) burst(this.scene, mark.sprite.x, mark.sprite.y, 'star', 14);
    mark.sprite.destroy();
  }

  /** Las que quedan por recoger (para la pantalla de mapa y las pruebas). */
  remaining(): SparkSpot[] {
    return this.marks.map((m) => m.spot);
  }
}
