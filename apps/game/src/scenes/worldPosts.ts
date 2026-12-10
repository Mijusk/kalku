import type Phaser from 'phaser';
import { districtName, lightPost, postId } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import type { MapPost, Point, RegionMap } from '@kalku/world';
import { mapSpriteKey, TILE_SIZE } from '../art/textures';
import { tr } from '../i18n';
import { loadProgress, saveProgress } from '../progress';
import { reducedMotion } from '../ui/fx';

/** Clave del registro: ya se ha dicho en esta partida cómo se sube a la colina (#234). */
const HILL_HINT_KEY = 'hillHinted';

/** A cuántas casillas (en cruz) del pie de una escalera Uni explica cómo se sube. */
const HILL_HINT_NEAR = 3;

/** Una posta de Uni para la pantalla de mapa (#235). */
export interface PostMark {
  readonly at: Point;
  readonly name: string;
  readonly lit: boolean;
}

/**
 * Río, colina y postas de Uni en el mapa (#233–#235): las piedras del vado,
 * las postas (apagadas o encendidas), encender una al pisarla y la frase de
 * Uni al llegar al pie de la colina por primera vez.
 */
export class WorldPosts {
  private readonly sprites = new Map<string, Phaser.GameObjects.Image>();
  private readonly posts: readonly MapPost[];
  /** Casillas al pie de cada escalera (lo bajo), para la frase de la colina. */
  private readonly stairFeet: Point[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly region: RegionMap,
    private readonly regionId: string,
  ) {
    this.posts = region.posts ?? [];
    // El vado: piedras planas sobre el agua, giradas si se cruza de lado.
    const ford = region.river?.ford ?? [];
    const across = ford.length > 1 && ford[0]?.x !== ford[1]?.x;
    for (const p of ford) {
      scene.add.image((p.x + 0.5) * TILE_SIZE, (p.y + 0.5) * TILE_SIZE, mapSpriteKey('ford-stones')).setAngle(across ? 90 : 0).setDepth(0.5);
    }
    const lit = new Set(loadProgress().posts);
    for (const post of this.posts) {
      const on = lit.has(postId(regionId, post.district));
      const sprite = scene.add.image((post.at.x + 0.5) * TILE_SIZE, (post.at.y + 0.5) * TILE_SIZE - 3, mapSpriteKey(on ? 'post-on' : 'post-off')).setDepth(1.6);
      this.sprites.set(post.district, sprite);
    }
    for (const s of region.stairs ?? []) {
      const d = s.down === 'south' ? { x: 0, y: 1 } : s.down === 'north' ? { x: 0, y: -1 } : s.down === 'east' ? { x: 1, y: 0 } : { x: -1, y: 0 };
      this.stairFeet.push({ x: s.at.x + d.x, y: s.at.y + d.y });
    }
  }

  /**
   * Al pisar una casilla: enciende la posta que haya (y lo guarda) o, la
   * primera vez junto al pie de la colina, Uni dice cómo se sube. Devuelve el
   * mensaje que hay que enseñar, si hay alguno.
   */
  step(tile: Point, locale: Locale): string | undefined {
    const post = this.posts.find((p) => p.at.x === tile.x && p.at.y === tile.y);
    if (post) {
      const progress = loadProgress();
      const id = postId(this.regionId, post.district);
      if (!progress.posts.includes(id)) {
        progress.posts = lightPost(progress.posts, id);
        saveProgress(progress);
        const sprite = this.sprites.get(post.district);
        sprite?.setTexture(mapSpriteKey('post-on'));
        if (sprite && !reducedMotion()) this.scene.tweens.add({ targets: sprite, scale: 1.3, duration: 180, yoyo: true });
        return tr('postLit', locale);
      }
    }
    const registry = this.scene.registry;
    if (!registry.get(HILL_HINT_KEY) && this.stairFeet.some((f) => Math.abs(f.x - tile.x) + Math.abs(f.y - tile.y) <= HILL_HINT_NEAR)) {
      registry.set(HILL_HINT_KEY, true);
      return tr('hillHint', locale);
    }
    return undefined;
  }

  /** Las postas de la región para la pantalla de mapa: dónde están, su nombre y si están encendidas. */
  marks(locale: Locale): PostMark[] {
    const lit = new Set(loadProgress().posts);
    return this.posts.map((p) => ({
      at: p.at,
      name: districtName(this.regionId, p.district)?.[locale] ?? p.district,
      lit: lit.has(postId(this.regionId, p.district)),
    }));
  }
}
