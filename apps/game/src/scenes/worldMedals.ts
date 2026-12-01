import type Phaser from 'phaser';
import { getCreature, medalsIn, regionDone, shinySprite, type MedalDefinition } from '@kalku/content';
import type { Point } from '@kalku/world';
import { CHEST_TEXTURES, mapSpriteKey, TILE_SIZE } from '../art/textures';
import { loadProgress } from '../progress';
import { reducedMotion } from '../ui/fx';
import { burst } from './battleFx';
import type { WorldStory } from './worldStory';

/** Lo que hay en una casilla: una mitad por recoger, quien guarda la otra mitad o el premio. */
export type MedalSpot =
  | { kind: 'half'; medal: MedalDefinition; tile: Point }
  | { kind: 'holder'; medal: MedalDefinition; tile: Point }
  | { kind: 'reward'; medal: MedalDefinition; tile: Point };

interface MedalMarks {
  medal: MedalDefinition;
  halfTile: Point | undefined;
  rewardTile: Point | undefined;
  half?: Phaser.GameObjects.Image;
  badge?: Phaser.GameObjects.Image;
  reward?: Phaser.GameObjects.Image;
}

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;
const dist = (a: Point, b: Point): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/**
 * Medallas partidas en el mapa (#146). Salen cuando la historia de la región
 * ya ha terminado, como los encargos: así no se cruzan con los primeros pasos.
 *
 * - La mitad del niño brilla en el suelo hasta que la recoge.
 * - Sobre el vecino que guarda la otra mitad flota una media medalla mientras no se encaje.
 * - Al encajar aparece el premio: un cofre (se queda abierto) o una criatura brillante que espera.
 */
export class WorldMedals {
  private readonly marks: MedalMarks[] = [];
  /** Vecino al que se le acaba de enseñar su medalla: no se repite hasta alejarse. */
  private lastHolder: string | undefined;
  readonly active: boolean;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly story: WorldStory,
    private readonly regionId: string,
  ) {
    const progress = loadProgress();
    this.active = regionDone(progress.story, regionId);
    if (!this.active) return;
    for (const medal of medalsIn(regionId)) {
      this.marks.push({ medal, halfTile: story.anchorTile(medal.half), rewardTile: story.anchorTile(medal.reward.at) });
    }
    this.refresh();
    if (!reducedMotion()) {
      scene.time.addEvent({
        delay: 2100,
        loop: true,
        callback: () => {
          // Un destello dorado de vez en cuando sobre cada mitad que queda, para que se vea de lejos.
          for (const mark of this.marks) if (mark.half) burst(scene, mark.half.x, mark.half.y - 2, 'spark', 3);
        },
      });
    }
  }

  /** Repinta según el guardado: mitades que quedan, insignias sobre los vecinos y premios. */
  refresh(): void {
    if (!this.active) return;
    const state = loadProgress().medals;
    const still = reducedMotion();
    for (const mark of this.marks) {
      const { medal } = mark;
      const id = medal.id;
      // La mitad del suelo.
      const showHalf = !state.halves.includes(id) && mark.halfTile !== undefined;
      if (showHalf && !mark.half && mark.halfTile) {
        mark.half = this.scene.add.image(this.cx(mark.halfTile), this.cy(mark.halfTile), mapSpriteKey('medal-half')).setDepth(1.2);
        if (!still) this.scene.tweens.add({ targets: mark.half, scale: 0.8, alpha: 0.75, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      } else if (!showHalf && mark.half) {
        if (!still) burst(this.scene, mark.half.x, mark.half.y, 'star', 12);
        mark.half.destroy();
        mark.half = undefined;
      }
      // La insignia sobre el vecino, mientras no esté encajada.
      const npc = this.story.npcSprite(medal.npc);
      const showBadge = !state.done.includes(id) && npc !== undefined && npc.visible;
      if (showBadge && !mark.badge && npc) {
        mark.badge = this.scene.add.image(npc.x + 7, npc.y - 13, mapSpriteKey('medal-half')).setDepth(3).setScale(0.6);
        if (!still) this.scene.tweens.add({ targets: mark.badge, y: mark.badge.y - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      } else if (!showBadge && mark.badge) {
        mark.badge.destroy();
        mark.badge = undefined;
      }
      // El premio: aparece al encajar. El cofre se queda abierto; la criatura se va al rescatarla.
      const tile = mark.rewardTile;
      const done = state.done.includes(id);
      const claimed = state.claimed.includes(id);
      const texture = !tile || !done ? undefined : medal.reward.kind === 'chest' ? (claimed ? CHEST_TEXTURES.open : CHEST_TEXTURES.closed) : claimed ? undefined : shinySprite(getCreature(medal.reward.creature).sprite);
      if (!texture || !tile) {
        mark.reward?.destroy();
        mark.reward = undefined;
        continue;
      }
      if (!mark.reward) {
        const chest = medal.reward.kind === 'chest';
        mark.reward = chest
          ? this.scene.add.image(tile.x * TILE_SIZE, tile.y * TILE_SIZE, texture).setOrigin(0).setDepth(1)
          : this.scene.add.image(this.cx(tile), this.cy(tile), texture, 0).setScale(0.75).setDepth(1.9);
        if (!chest && !still) this.scene.tweens.add({ targets: mark.reward, y: mark.reward.y - 2, duration: 550, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      } else mark.reward.setTexture(texture, 0);
    }
  }

  /**
   * Qué hay al llegar a `tile`. Al vecino basta con acercarse (a una casilla);
   * después no se repite hasta alejarse de él.
   */
  at(tile: Point): MedalSpot | undefined {
    if (!this.active) return undefined;
    const state = loadProgress().medals;
    for (const { medal, halfTile, rewardTile } of this.marks) {
      if (halfTile && same(halfTile, tile) && !state.halves.includes(medal.id)) return { kind: 'half', medal, tile: halfTile };
      if (rewardTile && same(rewardTile, tile) && state.done.includes(medal.id) && !state.claimed.includes(medal.id)) return { kind: 'reward', medal, tile: rewardTile };
    }
    const near = this.marks.find(({ medal }) => {
      const npcTile = this.story.npcTiles.get(medal.npc);
      return npcTile !== undefined && !state.done.includes(medal.id) && this.story.npcSprite(medal.npc)?.visible !== false && dist(npcTile, tile) <= 1;
    });
    if (!near) {
      this.lastHolder = undefined;
      return undefined;
    }
    if (this.lastHolder === near.medal.id) return undefined;
    const npcTile = this.story.npcTiles.get(near.medal.npc);
    return npcTile ? { kind: 'holder', medal: near.medal, tile: npcTile } : undefined;
  }

  /** Ya se le ha enseñado su medalla: no vuelve a salir hasta alejarse. */
  seen(medal: MedalDefinition): void {
    this.lastHolder = medal.id;
  }

  /** Dónde aparece el premio de una medalla (para mirar allí al encajar). */
  rewardTile(id: string): Point | undefined {
    return this.marks.find((m) => m.medal.id === id)?.rewardTile;
  }

  /** Mitades que quedan en el suelo de esta región (para las pruebas). */
  remaining(): { id: string; tile: Point }[] {
    const state = loadProgress().medals;
    return this.marks.flatMap((m) => (m.halfTile && !state.halves.includes(m.medal.id) ? [{ id: m.medal.id, tile: m.halfTile }] : []));
  }

  private cx(p: Point): number {
    return p.x * TILE_SIZE + TILE_SIZE / 2;
  }

  private cy(p: Point): number {
    return p.y * TILE_SIZE + TILE_SIZE / 2;
  }
}
