import type Phaser from 'phaser';
import { exitRegionName, travel, type StoryState } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import type { Point, RegionMap } from '@kalku/world';
import { mapSpriteKey, TILE_SIZE } from '../art/textures';
import { tr } from '../i18n';

/** Lo que pasa al pararse al final de un camino del borde. */
export type ExitAction = { type: 'travel'; to: string } | { type: 'closed'; text: string };

/**
 * Caminos que salen por el borde natural del mapa (#229). Al final de cada
 * uno hay un cartel: si la región de al lado ya está abierta, pararse en él
 * lleva allí (como los carteles de la historia); si no, dice adónde lleva y
 * que aún está cerrado («por ahí se va al Valle del Mercado»).
 */
export class WorldExits {
  private readonly ends: { tile: Point; to: string }[] = [];

  constructor(scene: Phaser.Scene, region: RegionMap) {
    for (const exit of region.exits ?? []) {
      const end = exit.corridor[exit.corridor.length - 1];
      if (exit.to === undefined || !end) continue;
      scene.add.image((end.x + 0.5) * TILE_SIZE, (end.y + 0.5) * TILE_SIZE - 4, mapSpriteKey('signpost')).setDepth(1.8);
      this.ends.push({ tile: end, to: exit.to });
    }
  }

  /** Qué hace el cartel de esta casilla, si hay uno. */
  at(tile: Point, from: string, story: StoryState, locale: Locale): ExitAction | undefined {
    const end = this.ends.find((e) => e.tile.x === tile.x && e.tile.y === tile.y);
    if (!end) return undefined;
    if (travel(story, from, end.to)) return { type: 'travel', to: end.to };
    const name = exitRegionName(end.to)?.[locale] ?? '';
    return { type: 'closed', text: `${tr('travelTo', locale)} ${name} · ${tr('exitClosed', locale)}` };
  }
}
