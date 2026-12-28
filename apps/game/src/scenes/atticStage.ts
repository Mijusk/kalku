import type Phaser from 'phaser';
import { atticFloorY, ATTIC_THINGS, type AtticThing, type GhostWear } from '@kalku/art';
import { atticRoomTexture, atticThingTexture, createHeroTexture, ghostTexture, HERO_KEY, mapSpriteKey, type GhostPose } from '../art/textures';
import type { Outfit } from '@kalku/content';
import { reducedMotion } from '../ui/fx';
import { burst } from './battleFx';
import { battleGameSize } from './battleLayout';
import { WORLD_SHORT_SIDE } from './worldViewport';

/** Cada píxel del dibujo, tres del juego (como en la torre). */
const SCALE = 3;

/** Lado corto del dibujo cuando el hueco es muy apaisado (móvil en vertical con el tablero abierto). */
const LOW = 150;

/** Tamaño del juego en el desván: como el combate y, si el hueco es una tira baja, más ancho en vez de con bandas a los lados. */
export function atticGameSize(width: number, height: number, portrait: boolean): { width: number; height: number } {
  if (!portrait || !(width > 0) || !(height > 0)) return battleGameSize(width, height, portrait);
  const tall = Math.round((WORLD_SHORT_SIDE * height) / width);
  return tall >= LOW ? { width: WORLD_SHORT_SIDE, height: Math.min(tall, WORLD_SHORT_SIDE * 2) } : { width: Math.round((LOW * width) / height), height: LOW };
}

export interface StageGhost {
  readonly wear: GhostWear;
  /** Lo que lleva en su cartel; sin texto, sin cartel. */
  readonly sign?: string | undefined;
  /** Lo que lee el lector de pantalla del cartel. */
  readonly label?: string | undefined;
}

/**
 * Lo que se ve en el canvas del Desván de Tecla: la buhardilla, los trastos
 * con o sin sábana, los fantasmas con su número y el niño, que lo celebra. Los
 * números de los carteles van en HTML, con letra clara, colocados encima.
 */
export class AtticStage {
  private room: Phaser.GameObjects.Image | undefined;
  private readonly things = new Map<AtticThing, Phaser.GameObjects.Image>();
  private readonly hero: Phaser.GameObjects.Image;
  private readonly tecla: Phaser.GameObjects.Image;
  private ghosts: { image: Phaser.GameObjects.Image; wear: GhostWear; sign: HTMLElement | undefined }[] = [];
  private size = { width: 480, height: 270 };
  private mode: 'lobby' | AtticThing = 'lobby';
  private today: AtticThing | undefined;
  private covered: readonly AtticThing[] = [];
  private frame: 0 | 1 = 0;
  private lastRect = '';
  /** Dónde pisa el niño: el salto siempre vuelve aquí, también si a medias cambia el tamaño. */
  private feet = 0;
  private pose: GhostPose = 'idle';

  constructor(
    private readonly scene: Phaser.Scene,
    outfit: Outfit,
  ) {
    createHeroTexture(scene, outfit);
    for (const id of ATTIC_THINGS) this.things.set(id, scene.add.image(0, 0, atticThingTexture(scene, id, true)).setOrigin(0.5, 1).setScale(SCALE).setDepth(2));
    this.tecla = scene.add.image(0, 0, mapSpriteKey('tecla')).setOrigin(0.5, 1).setScale(SCALE).setDepth(3);
    this.hero = scene.add.image(0, 0, HERO_KEY, 0).setOrigin(0.5, 1).setScale(SCALE).setDepth(4);
    if (!reducedMotion()) {
      scene.time.addEvent({
        delay: 420,
        loop: true,
        callback: () => {
          this.frame = this.frame === 0 ? 1 : 0;
          for (const g of this.ghosts) g.image.setFrame(this.frame);
        },
      });
    }
  }

  destroy(): void {
    this.clearGhosts();
  }

  /** La sala: los tres trastos, el de hoy en medio y más cerca. */
  lobby(today: AtticThing, covered: readonly AtticThing[]): void {
    this.mode = 'lobby';
    this.today = today;
    this.covered = covered;
    this.clearGhosts();
    this.arrange();
  }

  /** Durante un juego: solo su trasto (o los fantasmas) y el niño. */
  play(game: AtticThing): void {
    this.mode = game;
    this.covered = [];
    this.clearGhosts();
    this.arrange();
  }

  /** Quita la sábana del trasto: sube y se desvanece. */
  uncover(id: AtticThing): void {
    this.covered = this.covered.filter((c) => c !== id);
    const thing = this.things.get(id);
    if (!thing) return;
    const sheet = this.scene.add.image(thing.x, thing.y, atticThingTexture(this.scene, id, true)).setOrigin(0.5, 1).setScale(thing.scale).setDepth(6);
    thing.setTexture(atticThingTexture(this.scene, id, false));
    if (reducedMotion()) {
      sheet.destroy();
      return;
    }
    burst(this.scene, thing.x, thing.y - 40, 'star', 8);
    this.scene.tweens.add({ targets: sheet, y: thing.y - 90, x: thing.x + 40, angle: 18, alpha: 0, duration: 650, ease: 'Sine.easeOut', onComplete: () => sheet.destroy() });
  }

  layout(size: { width: number; height: number }): void {
    this.size = size;
    this.room?.destroy();
    const w = Math.ceil(size.width / SCALE);
    const h = Math.ceil(size.height / SCALE);
    this.room = this.scene.add.image(0, 0, atticRoomTexture(this.scene, w, h)).setOrigin(0).setScale(SCALE).setDepth(0);
    this.lastRect = '';
    this.arrange();
  }

  private get floor(): number {
    return atticFloorY(Math.ceil(this.size.height / SCALE)) * SCALE;
  }

  private arrange(): void {
    const { width, height } = this.size;
    const feet = Math.min(height - 8, this.floor + 34);
    const back = this.floor + 14;
    for (const [id, image] of this.things) {
      const covered = this.covered.includes(id);
      image.setTexture(atticThingTexture(this.scene, id, covered));
      if (this.mode === 'lobby') {
        const others = ATTIC_THINGS.filter((t) => t !== this.today);
        const main = id === this.today;
        const x = main ? 0.5 : others.indexOf(id) === 0 ? 0.14 : 0.86;
        image.setVisible(true).setScale(main ? SCALE : SCALE * (2 / 3)).setPosition(Math.round(width * x), main ? back + 6 : back - 4).setDepth(2);
      } else {
        image.setVisible(id === this.mode && id !== 'ghost').setScale(SCALE).setPosition(Math.round(width / 2), back + 8).setDepth(2);
      }
    }
    const lobby = this.mode === 'lobby';
    this.feet = feet;
    this.scene.tweens.killTweensOf(this.hero);
    this.hero.setPosition(Math.round(width * (lobby ? 0.3 : this.mode === 'ghost' ? 0.12 : 0.24)), feet);
    this.tecla.setPosition(Math.round(width * (lobby ? 0.7 : this.mode === 'ghost' ? 0.88 : 0.76)), feet);
    this.placeGhosts();
  }

  /** Los fantasmas de ahora: uno en medio o dos a los lados, con su cartel. */
  showGhosts(ghosts: readonly StageGhost[], pose: GhostPose): void {
    this.clearGhosts();
    this.pose = pose;
    const host = document.getElementById('game');
    this.ghosts = ghosts.map((g) => {
      const image = this.scene.add.image(0, 0, ghostTexture(this.scene, pose, g.wear), this.frame).setOrigin(0.5, 1).setScale(SCALE).setDepth(5);
      let sign: HTMLElement | undefined;
      if (g.sign !== undefined && host) {
        sign = document.createElement('div');
        sign.className = 'attic-sign';
        sign.textContent = g.sign;
        sign.setAttribute('role', 'img');
        sign.setAttribute('aria-label', g.label ?? g.sign);
        host.append(sign);
      }
      return { image, wear: g.wear, sign };
    });
    this.placeGhosts();
    if (pose === 'happy' && !reducedMotion()) {
      for (const g of this.ghosts) this.scene.tweens.add({ targets: g.image, y: g.image.y - 14, duration: 160, yoyo: true, repeat: 1, ease: 'Sine.easeOut' });
    }
  }

  private get ghostFeet(): number {
    return Math.min(this.size.height - 14, this.floor + 20);
  }

  private placeGhosts(): void {
    const { width } = this.size;
    const bottom = this.ghostFeet;
    this.ghosts.forEach((g, i) => {
      const x = this.ghosts.length === 1 ? 0.5 : i === 0 ? 0.3 : 0.7;
      g.image.setPosition(Math.round(width * x), bottom);
    });
    this.lastRect = '';
    this.placeSigns();
  }

  /** Recoloca los carteles si el canvas se ha movido (se llama en cada fotograma). */
  placeSigns(): void {
    if (this.ghosts.every((g) => !g.sign)) return;
    const host = document.getElementById('game');
    const canvas = host?.querySelector('canvas');
    if (!host || !canvas) return;
    const outer = host.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    const key = `${rect.left - outer.left},${rect.top - outer.top},${rect.width},${rect.height}`;
    if (key === this.lastRect) return;
    this.lastRect = key;
    const scale = rect.width / this.size.width;
    const bottom = this.ghostFeet;
    const room = rect.width / Math.max(1, this.ghosts.length) - 16;
    for (const g of this.ghosts) {
      if (!g.sign) continue;
      const chars = Math.max(2, (g.sign.textContent ?? '').length);
      g.sign.style.fontSize = `${Math.round(Math.max(20, Math.min(52, 34 * scale, (room - 28) / (chars * 0.68))))}px`;
      g.sign.style.left = `${rect.left - outer.left + g.image.x * scale}px`;
      // El borde de abajo del cartel, en las manos del fantasma.
      g.sign.style.top = `${rect.top - outer.top + (bottom - (this.pose === 'happy' ? 29 : 24) * SCALE) * scale}px`;
    }
  }

  private clearGhosts(): void {
    for (const g of this.ghosts) {
      this.scene.tweens.killTweensOf(g.image);
      g.image.destroy();
      g.sign?.remove();
    }
    this.ghosts = [];
  }

  /** El niño salta y saltan chispas; más grande, en una marca nueva. */
  cheer(big = false): void {
    burst(this.scene, this.hero.x, this.hero.y - 50, 'star', big ? 16 : 6);
    if (reducedMotion()) return;
    this.scene.tweens.killTweensOf(this.hero);
    this.hero.setY(this.feet);
    this.scene.tweens.add({ targets: this.hero, y: this.feet - (big ? 26 : 16), duration: 150, yoyo: true, repeat: big ? 2 : 0, ease: 'Sine.easeOut' });
  }
}
