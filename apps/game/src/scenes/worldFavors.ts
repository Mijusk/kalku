import type Phaser from 'phaser';
import { favorStatus, type FavorLink } from '@kalku/content';
import type { Point } from '@kalku/world';
import { mapSpriteKey } from '../art/textures';
import { loadProgress } from '../progress';
import { reducedMotion } from '../ui/fx';
import type { WorldStory } from './worldStory';

const dist = (a: Point, b: Point): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/**
 * La cadena de favores en el mapa (#148): un regalito flota sobre el vecino
 * del eslabón de ahora, si vive en esta región. Al acercarse (a una casilla)
 * se le ayuda; no se repite hasta alejarse.
 */
export class WorldFavors {
  private mark: Phaser.GameObjects.Image | undefined;
  private markFor: string | undefined;
  /** Eslabón que se acaba de enseñar: no vuelve a salir hasta alejarse. */
  private lastLink: string | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly story: WorldStory,
    private readonly regionId: string,
  ) {
    this.refresh();
  }

  /** El eslabón de ahora, si es de esta región y se puede hacer. */
  current(): { link: FavorLink; index: number } | undefined {
    const progress = loadProgress();
    const status = favorStatus(progress.favors, progress.story);
    if (status.kind !== 'active' || status.link.region !== this.regionId) return undefined;
    if (this.story.npcSprite(status.link.npc)?.visible === false) return undefined;
    return { link: status.link, index: status.index };
  }

  /** Repinta el regalito: sobre el vecino de ahora, o nada. */
  refresh(): void {
    const now = this.current();
    const npc = now ? this.story.npcSprite(now.link.npc) : undefined;
    if (!now || !npc) {
      this.mark?.destroy();
      this.mark = undefined;
      this.markFor = undefined;
      return;
    }
    if (this.mark && this.markFor === now.link.id) return;
    this.mark?.destroy();
    // A la izquierda de la cabeza: a la derecha va la media medalla (#146).
    this.mark = this.scene.add.image(npc.x - 7, npc.y - 13, mapSpriteKey('gift')).setDepth(3).setScale(0.6);
    this.markFor = now.link.id;
    if (!reducedMotion()) this.scene.tweens.add({ targets: this.mark, y: this.mark.y - 2, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Si al llegar a `tile` toca ayudar al vecino de ahora. */
  at(tile: Point): { link: FavorLink; index: number } | undefined {
    const now = this.current();
    const npcTile = now ? this.story.npcTiles.get(now.link.npc) : undefined;
    if (!now || !npcTile || dist(npcTile, tile) > 1) {
      this.lastLink = undefined;
      return undefined;
    }
    if (this.lastLink === now.link.id) return undefined;
    return now;
  }

  /** Ya se le ha enseñado: no vuelve a salir hasta alejarse. */
  seen(link: FavorLink): void {
    this.lastLink = link.id;
  }

  /** La casilla del vecino de ahora (para las pruebas). */
  target(): Point | undefined {
    const now = this.current();
    return now ? this.story.npcTiles.get(now.link.npc) : undefined;
  }
}
