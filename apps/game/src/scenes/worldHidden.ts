import type Phaser from 'phaser';
import { getHidden, HIDDEN_CHEST_COINS } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import type { PlacedHidden, Point, RegionMap } from '@kalku/world';
import { CHEST_TEXTURES, mapSpriteKey, TILE_SIZE } from '../art/textures';
import { tr } from '../i18n';
import { findHiddenSaved, loadProgress } from '../progress';

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/** Lo que pasa al pisar algo de un secreto escondido. */
export type HiddenEvent =
  /** El cofre del claro: se abre la primera vez (las Cifras y el mensaje). */
  | { type: 'chest'; message: string }
  /** La boca de un túnel: se sale por la otra (la primera vez, con su premio). */
  | { type: 'tunnel'; to: Point; message?: string };

/**
 * Secretos escondidos en el mapa (#238). El suelo ya dibuja el paso disfrazado
 * (árbol, roca o barranco, `disguised` en `regionMaps`); aquí van encima la
 * pista pequeña de cada uno (el agujero del árbol hueco, el matorral del
 * mirador, el agua de la cascada, la grieta del túnel), el cofre del claro y,
 * ya encontrado, la boca del túnel. Pisar el cofre lo abre; pisar una boca
 * lleva a la otra.
 */
export class WorldHidden {
  private readonly hidden: readonly PlacedHidden[];
  private readonly chests = new Map<string, Phaser.GameObjects.Image>();
  private readonly mouths = new Map<string, Phaser.GameObjects.Image[]>();

  constructor(
    private readonly scene: Phaser.Scene,
    region: RegionMap,
  ) {
    this.hidden = region.hidden ?? [];
    const found = new Set(loadProgress().hidden);
    const put = (p: Point, key: string, depth = 1.6): Phaser.GameObjects.Image => scene.add.image((p.x + 0.5) * TILE_SIZE, (p.y + 0.5) * TILE_SIZE, key).setDepth(depth);
    for (const h of this.hidden) {
      const done = found.has(h.id);
      if (h.kind === 'tunnel') {
        this.mouths.set(
          h.id,
          h.passage.map((p) => put(p, mapSpriteKey(done ? 'cave-mouth' : 'tunnel-crack'), 0.6)),
        );
        continue;
      }
      const passage = h.passage[0];
      if (passage) {
        if (h.kind === 'hollowTree') put(passage, mapSpriteKey('hollow-knot'), 1.7);
        else if (h.kind === 'waterfall') put(passage, mapSpriteKey('waterfall'), 0.6);
        else put(passage, mapSpriteKey('bush-small'), 1.7);
      }
      if (h.chest) this.chests.set(h.id, put(h.chest, done ? CHEST_TEXTURES.open : CHEST_TEXTURES.closed, 1));
    }
  }

  /** Al pisar una casilla: el cofre de un claro o la boca de un túnel. */
  step(tile: Point, locale: Locale): HiddenEvent | undefined {
    for (const h of this.hidden) {
      if (h.kind === 'tunnel') {
        const k = h.passage.findIndex((p) => same(p, tile));
        if (k < 0) continue;
        const to = h.exits[1 - k];
        if (!to) return undefined;
        const first = findHiddenSaved(h.id, HIDDEN_CHEST_COINS);
        if (first) for (const m of this.mouths.get(h.id) ?? []) m.setTexture(mapSpriteKey('cave-mouth'));
        return { type: 'tunnel', to, ...(first ? { message: this.foundText(h, locale, 'hiddenTunnel') } : {}) };
      }
      if (!h.chest || !same(h.chest, tile)) continue;
      if (!findHiddenSaved(h.id, HIDDEN_CHEST_COINS)) return undefined;
      this.chests.get(h.id)?.setTexture(CHEST_TEXTURES.open);
      return { type: 'chest', message: this.foundText(h, locale, 'hiddenFound') };
    }
    return undefined;
  }

  /** Cuántos hay en la región y cuántos ha encontrado. */
  count(): { found: number; total: number } {
    const found = new Set(loadProgress().hidden);
    return { found: this.hidden.filter((h) => found.has(h.id)).length, total: this.hidden.length };
  }

  private foundText(h: PlacedHidden, locale: Locale, key: 'hiddenFound' | 'hiddenTunnel'): string {
    const name = getHidden(h.id)?.name[locale];
    return `${tr(key, locale)}${name ? ` ${name}` : ''} · +${HIDDEN_CHEST_COINS} ${tr('coins', locale)}`;
  }
}
