import type Phaser from 'phaser';
import { questTemplate } from '@kalku/content';
import type { Point } from '@kalku/world';
import { mapSpriteKey, TILE_SIZE } from '../art/textures';
import { loadProgress } from '../progress';
import { reducedMotion } from '../ui/fx';
import { burst } from './battleFx';
import type { WorldStory } from './worldStory';

interface Thing {
  tile: Point;
  image: Phaser.GameObjects.Image;
  marked: boolean;
}

/**
 * Las cosas de un encargo de contar en el mapa (#147): salen al aceptarlo,
 * alrededor de quien lo pide, y se van al terminarlo. Pisarlas las marca
 * (se quedan más claras) para no contar dos veces la misma; no cuenta por ti.
 */
export class WorldQuestThings {
  private things: Thing[] = [];
  private id = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly story: WorldStory,
  ) {
    this.refresh();
  }

  /** Repinta según el encargo de ahora. */
  refresh(): void {
    const quest = loadProgress().quest;
    const spots = this.story.questCount();
    const sprite = quest ? questTemplate(quest.template)?.count?.sprite : undefined;
    const id = quest && sprite && spots.length > 0 ? `${quest.template}:${quest.seed ?? 0}:${quest.need}` : '';
    if (id === this.id) return;
    this.id = id;
    for (const thing of this.things) {
      if (!reducedMotion()) burst(this.scene, thing.image.x, thing.image.y, 'puff', 3);
      thing.image.destroy();
    }
    this.things = [];
    if (!sprite) return;
    const still = reducedMotion();
    spots.forEach((tile, i) => {
      const image = this.scene.add.image(tile.x * TILE_SIZE + TILE_SIZE / 2, tile.y * TILE_SIZE + TILE_SIZE / 2, mapSpriteKey(sprite)).setDepth(1.1);
      // Aparecen una tras otra, con un saltito.
      if (!still) this.scene.tweens.add({ targets: image, scale: { from: 0, to: 1 }, duration: 260, delay: 40 * i, ease: 'Back.easeOut' });
      this.things.push({ tile, image, marked: false });
    });
  }

  /** Al pisar una cosa sin marcar, se marca. Devuelve si había una. */
  step(tile: Point): boolean {
    const thing = this.things.find((t) => !t.marked && t.tile.x === tile.x && t.tile.y === tile.y);
    if (!thing) return false;
    thing.marked = true;
    thing.image.setAlpha(0.45);
    if (!reducedMotion()) this.scene.tweens.add({ targets: thing.image, scale: 1.25, duration: 120, yoyo: true });
    return true;
  }

  /** Cuántas hay en el mapa (para las pruebas). */
  count(): number {
    return this.things.length;
  }
}
