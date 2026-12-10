import type Phaser from 'phaser';
import { getShortcut, type ShortcutDefinition } from '@kalku/content';
import type { PlacedShortcut, Point, RegionMap } from '@kalku/world';
import { mapSpriteKey, TILE_SIZE } from '../art/textures';
import { loadProgress } from '../progress';
import { SPOT_SPRITES } from './worldStory';

/** Un atajo de la región con sus datos y si ya está abierto. */
export interface ShortcutSpot {
  readonly placed: PlacedShortcut;
  readonly def: ShortcutDefinition;
  readonly open: boolean;
}

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/**
 * Atajos con sello en el mapa (#237): cerrados, el dibujo de su herramienta
 * sin hacer (el puente roto, la compuerta, las piedras, el poste de la
 * cuerda) sobre lo que cruzan; abiertos, el puente arreglado, la compuerta
 * abierta o las piedras del vado (la escalera ya la dibuja el suelo). Se
 * abren desde una de sus dos puntas, empujando hacia el atajo o tocándolo.
 */
export class WorldShortcuts {
  readonly spots: readonly ShortcutSpot[];

  constructor(scene: Phaser.Scene, region: RegionMap) {
    const opened = new Set(loadProgress().shortcuts);
    this.spots = (region.shortcuts ?? []).flatMap((placed) => {
      const def = getShortcut(placed.id);
      return def ? [{ placed, def, open: opened.has(placed.id) }] : [];
    });
    for (const { placed, def, open } of this.spots) {
      // El dibujo es de algo que se cruza de arriba abajo; si se cruza de lado, se gira.
      const [a, b] = placed.ends;
      const across = a.y === b.y ? 90 : 0;
      const sprite = open ? openSprite(placed, def) : SPOT_SPRITES[def.tool].todo;
      if (!sprite) continue;
      for (const c of placed.cells) {
        scene.add
          .image((c.x + 0.5) * TILE_SIZE, (c.y + 0.5) * TILE_SIZE, mapSpriteKey(sprite))
          .setAngle(open || sprite === 'bridge-broken' ? across : 0)
          .setDepth(open ? 0.6 : 1.6);
      }
    }
  }

  /** El atajo cerrado que se abre desde esta casilla hacia `toward` (una de sus puntas y la casilla de al lado del atajo). */
  closedFrom(tile: Point, toward: Point): ShortcutSpot | undefined {
    return this.spots.find((s) => !s.open && s.placed.ends.some((e) => same(e, tile)) && s.placed.cells.some((c) => same(c, toward)));
  }

  /** El atajo cerrado que tiene esta casilla (para tocarlo en el mapa). */
  closedAt(tile: Point): ShortcutSpot | undefined {
    return this.spots.find((s) => !s.open && s.placed.cells.some((c) => same(c, tile)));
  }

  /** La punta de un atajo cerrado en esta casilla, si la hay. */
  endAt(tile: Point): ShortcutSpot | undefined {
    return this.spots.find((s) => !s.open && s.placed.ends.some((e) => same(e, tile)));
  }
}

/** El dibujo de un atajo abierto: el puente de tablones o la compuerta abierta sobre el agua, las piedras del vado. */
function openSprite(placed: PlacedShortcut, def: ShortcutDefinition): 'bridge-fixed' | 'sluice-open' | 'ford-stones' | undefined {
  if (placed.opensTo === 'ford') return 'ford-stones';
  if (placed.opensTo === 'stairs') return undefined;
  return def.tool === 'basket' ? 'sluice-open' : 'bridge-fixed';
}
