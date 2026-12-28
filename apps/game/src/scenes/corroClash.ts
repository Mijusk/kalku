import type Phaser from 'phaser';
import type { CorroGesture, CorroSeat } from '@kalku/content';
import { chainLinkTexture, gestureTexture } from '../art/textures';
import { sfx } from '../audio/sound';
import { burst } from './battleFx';
import { FLIGHT_MS, HIT_MS, HOLD_MS } from './corroLayout';

/** Cartas de cada tirada. */
const CARDS = 3;
/** Separación entre eslabones, en píxeles de dibujo. */
const LINK_GAP = 6;
const DEPTH = 12;

export interface ClashOptions {
  /** Los pies de cada uno: el 0 a la izquierda. */
  feet: readonly [{ x: number; y: number }, { x: number; y: number }];
  /** Cuántas veces se agrandan los personajes (y lo que lanzan). */
  scale: number;
  picks: readonly [CorroGesture, CorroGesture];
  winner: CorroSeat | undefined;
}

/**
 * El choque de los dos gestos: las Cartas vuelan y rebotan en el Escudo o
 * cortan la Cadena, y la Cadena parte el Escudo. Con el mismo gesto, chocan en
 * medio y vuelven. Siempre se rompe lo que se lanza, nunca se pega a nadie.
 *
 * `stop` lo quita todo de golpe: se puede pasar a la ronda siguiente a medias.
 */
export class CorroClash {
  private readonly parts: Phaser.GameObjects.Image[] = [];
  private readonly timers: Phaser.Time.TimerEvent[] = [];
  private readonly hands: readonly [Phaser.GameObjects.Image, Phaser.GameObjects.Image];

  constructor(private readonly scene: Phaser.Scene, private readonly o: ClashOptions) {
    this.hands = [this.hold(0), this.hold(1)];
    this.later(HOLD_MS, () => this.launch());
    this.later(HIT_MS + 1000, () => this.stop());
  }

  stop(): void {
    for (const t of this.timers) t.remove(false);
    this.timers.length = 0;
    this.scene.tweens.killTweensOf(this.parts);
    for (const p of this.parts) p.destroy();
    this.parts.length = 0;
  }

  private later(ms: number, run: () => void): void {
    this.timers.push(this.scene.time.delayedCall(ms, run));
  }

  private image(x: number, y: number, texture: string, scale = this.o.scale): Phaser.GameObjects.Image {
    const image = this.scene.add.image(Math.round(x), Math.round(y), texture, 0).setScale(scale).setDepth(DEPTH);
    this.parts.push(image);
    return image;
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): void {
    this.scene.tweens.add(config);
  }

  /** Hacia dónde mira cada uno. */
  private side(seat: CorroSeat): 1 | -1 {
    return seat === 0 ? 1 : -1;
  }

  /** Delante del personaje, a la altura de las manos. */
  private hand(seat: CorroSeat): { x: number; y: number } {
    const { feet, scale } = this.o;
    return { x: feet[seat].x + this.side(seat) * 13 * scale, y: feet[seat].y - 8 * scale };
  }

  private hold(seat: CorroSeat): Phaser.GameObjects.Image {
    const { x, y } = this.hand(seat);
    const image = this.image(x, y, gestureTexture(this.scene, this.o.picks[seat]), 0);
    this.tween({ targets: image, scale: this.o.scale, duration: 220, ease: 'Back.easeOut' });
    return image;
  }

  private launch(): void {
    const { winner, picks } = this.o;
    if (winner === undefined) return this.meet();
    const loser: CorroSeat = winner === 0 ? 1 : 0;
    if (picks[winner] === 'shield') this.block(winner, loser);
    else if (picks[winner] === 'card') this.cut(winner, loser);
    else this.smash(winner, loser);
  }

  /** El Escudo frena las Cartas: se adelanta y las cartas rebotan. */
  private block(shield: CorroSeat, cards: CorroSeat): void {
    const { scale } = this.o;
    const guard = this.hands[shield];
    const x = guard.x + this.side(shield) * 5 * scale;
    this.tween({ targets: guard, x, scale: scale * 1.3, duration: 200, ease: 'Back.easeOut' });
    this.throwCards(cards, { x: x + this.side(shield) * 6 * scale, y: guard.y }, (card, n) => {
      sfx('tap');
      burst(this.scene, card.x, card.y, 'spark', 5);
      this.fall(card, this.side(shield) * (18 + n * 9) * scale, 14 * scale, 540 - n * 60);
    });
    this.later(HIT_MS + 450, () => this.tween({ targets: guard, scale, duration: 160 }));
  }

  /** Las Cartas cortan la Cadena por la mitad. */
  private cut(cards: CorroSeat, chain: CorroSeat): void {
    const { scale } = this.o;
    const from = this.hand(chain);
    const target = this.hand(cards);
    const middle = { x: (from.x + target.x) / 2, y: from.y };
    const links = this.throwChain(chain, middle.x, FLIGHT_MS - 60);
    this.throwCards(cards, middle, (card, n) => {
      // La primera corta; las otras siguen de largo y se pierden.
      if (n === 0) {
        sfx('hit');
        burst(this.scene, middle.x, middle.y, 'spark', 14);
        links.forEach((link, i) => this.fall(link, ((i % 3) - 1) * 6 * scale, (12 + (i % 2) * 5) * scale, 420 + (i % 4) * 50));
      }
      this.tween({ targets: card, x: card.x + this.side(cards) * 14 * scale, alpha: 0, duration: 220 });
    });
  }

  /** La Cadena parte el Escudo en dos. */
  private smash(chain: CorroSeat, shield: CorroSeat): void {
    const { scale } = this.o;
    const guard = this.hands[shield];
    const links = this.throwChain(chain, guard.x + this.side(shield) * 5 * scale, FLIGHT_MS);
    this.later(FLIGHT_MS, () => {
      sfx('hit');
      burst(this.scene, guard.x, guard.y, 'star', 12);
      guard.setVisible(false);
      const { width, height } = guard;
      for (const half of [0, 1] as const) {
        const piece = this.image(guard.x, guard.y, guard.texture.key).setCrop((half * width) / 2, 0, width / 2, height);
        this.fall(piece, (half === 0 ? -9 : 9) * scale, 13 * scale, 560);
      }
      const home = this.hand(chain).x;
      this.tween({ targets: links, x: home, alpha: 0, duration: 260, delay: 160, ease: 'Quad.easeIn' });
    });
  }

  /** El mismo gesto: chocan en medio y cada uno vuelve a su mano. */
  private meet(): void {
    const { scale, picks } = this.o;
    const [a, b] = this.hands;
    const middle = (a.x + b.x) / 2;
    const spin = picks[0] === 'card' ? 360 : 0;
    for (const seat of [0, 1] as const) {
      const hand = this.hands[seat];
      const home = hand.x;
      this.tween({ targets: hand, x: middle - this.side(seat) * 6 * scale, angle: spin * this.side(seat), duration: FLIGHT_MS, ease: 'Quad.easeIn', onComplete: () => this.tween({ targets: hand, x: home, angle: 0, duration: 300, ease: 'Quad.easeOut' }) });
    }
    this.later(FLIGHT_MS, () => burst(this.scene, middle, a.y, 'spark', 14));
  }

  /** Lanza las cartas en arco, una detrás de otra. `onHit`, al llegar cada una. */
  private throwCards(seat: CorroSeat, to: { x: number; y: number }, onHit: (card: Phaser.GameObjects.Image, n: number) => void): void {
    const from = this.hand(seat);
    this.hands[seat].setVisible(false);
    const step = 60;
    for (let n = 0; n < CARDS; n++) {
      const card = this.image(from.x, from.y, gestureTexture(this.scene, 'card'));
      const lift = (10 + n * 7) * this.o.scale;
      const fly = { t: 0 };
      this.tween({
        targets: card,
        // Un giro entero, para que llegue derecha.
        angle: this.side(seat) * 360,
        duration: FLIGHT_MS,
        delay: n * step,
        onStart: () => {
          if (n === 0) sfx('spark');
        },
        onUpdate: (tween) => {
          fly.t = tween.progress;
          card.setPosition(from.x + (to.x - from.x) * fly.t, from.y + (to.y - from.y) * fly.t - Math.sin(Math.PI * fly.t) * lift);
        },
        onComplete: () => onHit(card, n),
      });
    }
  }

  /** La cadena sale eslabón a eslabón hasta `x`. */
  private throwChain(seat: CorroSeat, x: number, ms: number): Phaser.GameObjects.Image[] {
    const { scale } = this.o;
    const from = this.hand(seat);
    this.hands[seat].setVisible(false);
    const gap = LINK_GAP * scale;
    const count = Math.max(2, Math.floor(Math.abs(x - from.x) / gap) + 1);
    sfx('spark');
    return Array.from({ length: count }, (_, i) => {
      const link = this.image(from.x, from.y, chainLinkTexture(this.scene, i % 2 === 1)).setDepth(DEPTH + (i % 2));
      // Los de delante llegan más lejos: se estira toda a la vez.
      this.tween({ targets: link, x: from.x + this.side(seat) * i * gap, duration: ms, ease: 'Quad.easeIn' });
      return link;
    });
  }

  /** Cae al suelo girando y se borra. */
  private fall(part: Phaser.GameObjects.Image, dx: number, dy: number, ms: number): void {
    this.scene.tweens.killTweensOf(part);
    const { x, y } = part;
    const turn = dx >= 0 ? 200 : -200;
    this.tween({
      targets: part,
      angle: part.angle + turn,
      alpha: { from: 1, to: 0, ease: 'Expo.easeIn' },
      duration: ms,
      onUpdate: (tween) => {
        const t = tween.progress;
        part.setPosition(x + dx * t, y + dy * t * t - Math.sin(Math.PI * t) * 6 * this.o.scale);
      },
    });
  }
}
