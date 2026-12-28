import type Phaser from 'phaser';
import { CORRO, type CorroGesture, type CorroRound, type CorroSeat } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { mapSpriteKey, slabTexture } from '../art/textures';
import { trf } from '../i18n';
import { floatGlyph, reducedMotion } from '../ui/fx';
import { gestureGlyph, SEAT_SLAB } from '../ui/corroViews';
import { glyph, pips } from '../ui/icons';
import { burst, drawBattleBackground, ensureFxTextures } from './battleFx';
import { battleGameSize, fitGameView } from './battleLayout';
import { CorroClash } from './corroClash';
import { corroLayout, HIT_MS, HOLD_MS, paintedSlabs, paintOrder, type CorroLayout } from './corroLayout';

/** Los vecinos que miran desde detrás del suelo (los de Pradera Uno, que ya se conocen). */
const CROWD = ['bruno', 'lina', 'olma', 'pedrolo', 'mia'] as const;
/** Lo que tarda cada losa en pintarse (ms). */
const PAINT_MS = 110;

/** El dibujo del Corro: el suelo de losas, los dos jugadores, los vecinos y el marcador de arriba. */
export class CorroStage {
  private layout: CorroLayout;
  private slabs: Phaser.GameObjects.Image[] = [];
  private readonly heroes: [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private readonly crowd: Phaser.GameObjects.Image[];
  private backdrop: Phaser.GameObjects.Graphics | undefined;
  private readonly score: HTMLElement;
  private history: readonly CorroRound[] = [];
  private mood: 'day' | 'dusk' = 'day';
  private clash: CorroClash | undefined;

  constructor(private readonly scene: Phaser.Scene, private readonly locale: Locale, heroKey: string) {
    ensureFxTextures(scene);
    const game = document.getElementById('game');
    this.layout = corroLayout({ width: scene.scale.width, height: scene.scale.height });
    this.slabs = this.layout.slabs.map(() => scene.add.image(0, 0, slabTexture(scene, 'stone')));
    this.crowd = CROWD.map((id) => scene.add.image(0, 0, mapSpriteKey(id)).setOrigin(0.5, 1).setScale(2));
    this.heroes = [scene.add.image(0, 0, heroKey, 0).setOrigin(0.5, 1), scene.add.image(0, 0, mapSpriteKey('nora'), 0).setOrigin(0.5, 1)];
    this.score = document.createElement('div');
    this.score.className = 'corro-score';
    game?.append(this.score);
    scene.events.once('shutdown', () => this.score.remove());
    fitGameView(scene, game, () => this.relayout(), (w, h) => battleGameSize(w, h, window.innerWidth < window.innerHeight));
    this.relayout();
    this.clearScore();
  }

  /** Quién se pone a la derecha: Nora o el compañero. */
  setRival(key: string): void {
    this.heroes[1].setTexture(key, 0);
  }

  private relayout(): void {
    this.endClash();
    const { width, height } = this.scene.scale;
    this.layout = corroLayout({ width, height });
    const l = this.layout;
    this.drawBackdrop();
    this.slabs.forEach((s, i) => {
      this.scene.tweens.killTweensOf(s);
      s.setPosition(l.slabs[i]?.x ?? 0, l.slabs[i]?.y ?? 0).setScale(l.scale);
    });
    this.crowd.forEach((c, i) => {
      this.scene.tweens.killTweensOf(c);
      c.setPosition(l.crowd[i]?.x ?? 0, l.crowd[i]?.y ?? 0);
    });
    this.heroes.forEach((h, i) => {
      this.scene.tweens.killTweensOf(h);
      const at = l.heroes[i as CorroSeat];
      h.setPosition(at.x, at.y).setScale(l.heroScale).setAngle(0);
    });
  }

  private drawBackdrop(): void {
    const { width, height } = this.scene.scale;
    this.backdrop?.destroy();
    this.backdrop = drawBattleBackground(this.scene, width, height, this.mood, this.layout.horizon);
  }

  /** La última ronda se juega al atardecer: se nota que es la que vale doble. */
  setMood(mood: 'day' | 'dusk'): void {
    if (mood === this.mood) return;
    this.mood = mood;
    this.drawBackdrop();
  }

  private clearScore(): void {
    this.score.replaceChildren();
    this.score.hidden = true;
  }

  /** El suelo limpio y los nombres arriba. Sin `names`, sin marcador (antes de jugar). */
  reset(names?: readonly [string, string]): void {
    this.endClash();
    this.history = [];
    this.setMood('day');
    this.slabs.forEach((s) => s.setTexture(slabTexture(this.scene, 'stone'), 0));
    if (names) this.renderScore(names, [0, 0], 0);
    else this.clearScore();
  }

  /** Las losas y el marcador de un duelo ya empezado, sin animar. */
  resume(names: readonly [string, string], history: readonly CorroRound[], tiles: readonly [number, number]): void {
    this.history = history;
    paintedSlabs(this.layout.slabs, history).forEach((seat, i) => {
      if (seat !== undefined) this.paint(i, seat, 0);
    });
    this.renderScore(names, tiles, history.length);
  }

  private renderScore(names: readonly [string, string], tiles: readonly [number, number], round: number): void {
    const side = (seat: CorroSeat): HTMLElement => {
      const e = document.createElement('span');
      e.className = `corro-side corro-side-${seat}`;
      const name = document.createElement('span');
      name.className = 'corro-side-name';
      name.textContent = names[seat];
      const n = document.createElement('b');
      n.textContent = String(tiles[seat]);
      e.append(glyph(SEAT_SLAB[seat], 24), name, n);
      e.setAttribute('role', 'img');
      e.setAttribute('aria-label', trf('corroTiles', this.locale, { name: names[seat], n: tiles[seat] }));
      return e;
    };
    const mid = document.createElement('span');
    mid.className = 'corro-rounds';
    mid.append(...pips('pip', Math.min(round + 1, CORRO.rounds), CORRO.rounds, 24));
    mid.setAttribute('role', 'img');
    mid.setAttribute('aria-label', trf('corroRound', this.locale, { n: Math.min(round + 1, CORRO.rounds), max: CORRO.rounds }));
    this.score.replaceChildren(side(0), mid, side(1));
    this.score.hidden = false;
  }

  round(names: readonly [string, string], tiles: readonly [number, number], round: number): void {
    this.endClash();
    this.renderScore(names, tiles, round);
  }

  /** De quién es el turno: los demás, un poco apagados. */
  focus(seat: CorroSeat | undefined): void {
    this.heroes.forEach((h, i) => h.setAlpha(seat === undefined || seat === i ? 1 : 0.75));
    if (seat !== undefined) this.hop(this.heroes[seat]);
  }

  hop(who: Phaser.GameObjects.Image, height = 10): void {
    if (reducedMotion()) return;
    // Desde su sitio, no desde donde le pille otro salto a medias: si no, se iba quedando en el aire.
    const seat = this.heroes.indexOf(who);
    const y = seat >= 0 ? this.layout.heroes[seat as CorroSeat].y : (this.layout.crowd[this.crowd.indexOf(who)]?.y ?? who.y);
    this.scene.tweens.killTweensOf(who);
    who.setY(y);
    this.scene.tweens.add({ targets: who, y: y - height, duration: 130, yoyo: true, ease: 'Sine.out', onComplete: () => who.setY(y) });
  }

  hero(seat: CorroSeat): Phaser.GameObjects.Image {
    return this.heroes[seat];
  }

  /** Enseña los gestos encima de cada uno y pinta sus losas, una a una. */
  reveal(names: readonly [string, string], history: readonly CorroRound[], tiles: readonly [number, number]): void {
    const round = history.at(-1);
    if (!round) return;
    const before = paintedSlabs(this.layout.slabs, this.history);
    const after = paintedSlabs(this.layout.slabs, history);
    this.history = history;
    this.focus(undefined);
    // Primero, los dos gestos; luego chocan y se ve quién gana; y al final, las losas y el marcador.
    const wait = reducedMotion() ? 0 : HIT_MS;
    if (reducedMotion()) ([0, 1] as const).forEach((seat) => this.show(seat, round.picks[seat]));
    else this.fight(round);
    this.scene.time.delayedCall(wait, () => {
      sfx(round.winner === undefined ? 'bells' : 'spark');
      if (round.winner !== undefined) {
        this.hop(this.heroes[round.winner], 16);
        this.cheer();
      }
    });
    for (const seat of [0, 1] as const) {
      const fresh = paintOrder(this.layout.slabs, seat).filter((i) => after[i] === seat && before[i] !== seat);
      fresh.forEach((i, n) => this.paint(i, seat, reducedMotion() ? 0 : HIT_MS + 200 + n * PAINT_MS));
    }
    this.scene.time.delayedCall(wait === 0 ? 0 : wait + 500, () => {
      // Si ya han pasado a otra cosa, el marcador ya está puesto.
      if (this.history === history) this.renderScore(names, tiles, history.length - 1);
    });
  }

  /** Los dos lanzan lo suyo. Quien pierde la ronda solo se echa un poco atrás. */
  private fight(round: CorroRound): void {
    const { heroes: feet, heroScale: scale } = this.layout;
    this.clash = new CorroClash(this.scene, { feet, scale, picks: round.picks, winner: round.winner });
    const { clash } = this;
    const lean = (seat: CorroSeat, dx: number, ms: number): void => {
      const h = this.heroes[seat];
      const { x } = this.layout.heroes[seat];
      this.scene.tweens.add({ targets: h, x: x + (seat === 0 ? dx : -dx) * scale, duration: ms, yoyo: true, ease: 'Quad.easeOut', onComplete: () => h.setX(x) });
    };
    this.scene.time.delayedCall(HOLD_MS, () => {
      if (this.clash !== clash) return;
      lean(0, 3, 110);
      lean(1, 3, 110);
    });
    this.scene.time.delayedCall(HIT_MS, () => {
      const { winner } = round;
      if (this.clash === clash && winner !== undefined) lean(winner === 0 ? 1 : 0, -3, 90);
    });
  }

  private endClash(): void {
    this.clash?.stop();
    this.clash = undefined;
  }

  private show(seat: CorroSeat, gesture: CorroGesture): void {
    const h = this.heroes[seat];
    floatGlyph(h.x, h.y - 16 * this.layout.heroScale - 14, [gestureGlyph(gesture)], 'heal', this.scene.scale.width);
  }

  private paint(i: number, seat: CorroSeat, delay: number): void {
    const slab = this.slabs[i];
    if (!slab) return;
    const key = slabTexture(this.scene, seat === 0 ? 'amber' : 'blue');
    if (delay === 0) {
      slab.setTexture(key, 0);
      return;
    }
    this.scene.time.delayedCall(delay, () => {
      slab.setTexture(key, 0);
      if (seat === 0) sfx('tap');
      this.scene.tweens.add({ targets: slab, scale: this.layout.scale * 1.25, duration: 70, yoyo: true, onComplete: () => slab.setScale(this.layout.scale) });
    });
  }

  private cheer(): void {
    if (reducedMotion()) return;
    this.crowd.forEach((c, i) => this.scene.time.delayedCall(i * 60, () => this.hop(c, 6)));
  }

  /** El final: una ola recorre el suelo y saltan los que celebran (en un empate, los dos). `quiet`: ha ganado Nora, solo un saltito. */
  finale(winner: CorroSeat | 'tie', quiet = false): void {
    this.focus(undefined);
    if (reducedMotion()) return;
    if (quiet) {
      if (winner !== 'tie') this.hop(this.heroes[winner]);
      return;
    }
    const happy = winner === 'tie' ? ([0, 1] as const) : [winner];
    for (const seat of happy) {
      const h = this.heroes[seat];
      burst(this.scene, h.x, h.y - 30, 'star', 18);
      for (let n = 0; n < 3; n++) this.scene.time.delayedCall(n * 320, () => this.hop(h, 16));
    }
    this.cheer();
    this.slabs.forEach((s, i) => {
      const y = this.layout.slabs[i]?.y ?? s.y;
      this.scene.time.delayedCall(300 + (this.layout.slabs[i]?.x ?? 0) * 1.5, () => this.scene.tweens.add({ targets: s, y: y - 5, duration: 120, yoyo: true, onComplete: () => s.setY(this.layout.slabs[i]?.y ?? y) }));
    });
  }
}
