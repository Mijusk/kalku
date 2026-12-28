import Phaser from 'phaser';
import type { Locale } from '@kalku/exercises';
import type { Point } from '@kalku/world';
import { creatureStageTexture, heroArt, mateTexture } from '../art/textures';
import { sfx } from '../audio/sound';
import { tr, trf } from '../i18n';
import { reducedMotion } from '../ui/fx';
import { glyph, withIcon } from '../ui/icons';
import { LiveSheet, bannerGlyph, faceGlyph, faceText, phraseText } from './livePanels';
import { nearest, type LiveClass, type LiveMate, type Speech } from './liveClass';
import { lookKey, mateOutfit } from './look';

const TILE = 16;
/** Cuántos apodos y globos se ven a la vez: en una pantalla pequeña, menos (los más cercanos). */
const SHOWN = { small: { tags: 6, bubbles: 3 }, big: { tags: 12, bubbles: 6 } } as const;
/** Una ventana que se abre y se cierra enseguida no cuenta como «está con algo». */
const BUSY_AFTER_MS = 700;
/** Media anchura de un globo (px), para que no se salga de la pantalla. */
const BUBBLE_HALF = 88;

/**
 * Cada compañero anda un poco a un lado de su casilla: todos entran por el
 * mismo sitio y, si no, quedarían unos encima de otros y no se vería a nadie.
 */
const ASIDE: readonly (readonly [number, number])[] = [[6, 1], [-6, 1], [3, -4], [-3, 5], [-4, -4], [5, 5], [0, -6]];
const asideOf = (id: number): readonly [number, number] => ASIDE[id % ASIDE.length] ?? [0, 0];

interface MateSprite {
  body: Phaser.GameObjects.Image;
  pet: Phaser.GameObjects.Image | undefined;
  key: string;
  frame: number;
  moved: number;
  x: number;
  y: number;
}

interface Tag {
  node: HTMLElement;
  /** Encima de la cabeza (el banderín, el globo) o debajo de los pies (el apodo). */
  above: boolean;
  /** Es un globo: no se sale por los lados. */
  bubble: boolean;
  /** Punto del mapa al que va pegada. */
  at: () => Point;
}

export interface WorldMatesOptions {
  scene: Phaser.Scene;
  hero: Phaser.GameObjects.Image;
  live: LiveClass;
  locale: Locale;
  /** El niño está con otra cosa (una ventana, la historia, un diálogo). */
  busy: () => boolean;
}

/**
 * Los compañeros de clase en el mapa: cada uno con su ropa, su criatura y su
 * banderín, andando por donde van. Los dibujos van en el canvas; los apodos y
 * los globos, en HTML con letra clara, pegados a su muñeco en cada fotograma.
 */
export class WorldMates {
  private readonly sprites = new Map<number, MateSprite>();
  private readonly tags = new Map<string, Tag>();
  private readonly layer = document.createElement('div');
  private readonly label = document.createElement('p');
  private readonly sheet = new LiveSheet(() => document.getElementById('game'));
  private readonly talk: HTMLButtonElement;
  private readonly halo: Phaser.GameObjects.Image[];
  private readonly off: () => void;
  private busySince: number | undefined;
  /** Se va al Corro: el mapa ya no hace caso. */
  private leaving = false;
  private picked = -Infinity;
  private rect: DOMRect | undefined;
  private rectAt = -Infinity;
  private readonly started: number;

  constructor(private readonly o: WorldMatesOptions) {
    const { scene, live, locale } = o;
    this.started = scene.time.now;
    this.layer.className = 'live-layer';
    document.getElementById('game')?.append(this.layer);

    // Yo, con el borde claro (y mi banderín): para encontrarse enseguida entre treinta.
    this.halo = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(() => scene.add.image(0, 0, o.hero.texture.key, 0).setTintFill(0xffffff).setDepth(1.99));

    this.talk = document.createElement('button');
    this.talk.type = 'button';
    this.talk.className = 'btn btn-small live-talk';
    this.talk.textContent = tr('liveTalk', locale);
    withIcon(this.talk, 'talk', 24);
    this.talk.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.talk.addEventListener('click', () => {
      if (this.o.busy()) return;
      if (this.sheet.open) this.sheet.close();
      else this.sheet.phrases(live, locale, this.besideMe());
    });
    (document.querySelector('#ui .world-move') ?? document.getElementById('ui'))?.prepend(this.talk);

    this.label.className = 'live-simulated';
    this.label.setAttribute('role', 'status');
    this.layer.append(this.label);

    this.off = live.on((e) => {
      if (e.t === 'flags') this.refresh();
      else if (e.t === 'wait') this.sheet.note(tr(e.what === 'ask' ? 'liveWaitAsk' : e.what === 'play' ? 'liveWaitPlay' : 'liveWaitSay', locale));
      else if (e.t === 'duel') {
        // Justo ahora ha empezado otra cosa (una criatura, la historia): el duelo, para luego.
        if (this.o.busy() && !this.leaving) live.quit();
        else this.toCorro();
      } else {
        const m = live.mates.get(e.id);
        // Con otra cosa abierta no se interrumpe; el globo se ve igual en el mapa.
        if (!m || this.o.busy() || this.sheet.open) return;
        if (e.phrase === 'jugamos' && e.toYou) this.sheet.asked(live, m, locale);
        else if (e.phrase === 'como-vas') this.sheet.how(live, m, locale);
      }
    });
    this.refresh();
    // Ha vuelto a cargar el juego en mitad de un duelo.
    if (live.duel) this.toCorro();
    scene.game.events.on(Phaser.Core.Events.POST_RENDER, this.place, this);
  }

  destroy(): void {
    this.off();
    this.o.scene.game.events.off(Phaser.Core.Events.POST_RENDER, this.place, this);
    this.sheet.close();
    this.layer.remove();
    this.talk.remove();
    for (const s of this.sprites.values()) this.drop(s);
    this.sprites.clear();
    for (const h of this.halo) h.destroy();
  }

  private toCorro(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.sheet.close();
    sfx('door');
    this.o.scene.scene.start('corro-live');
  }

  frozen(): boolean {
    return this.leaving || (this.o.live.flags.open && this.o.live.flags.frozen);
  }

  /** Un toque en el mapa: si cae encima de un compañero, su ficha. Devuelve true si se ha usado. */
  tap(wx: number, wy: number): boolean {
    const wasOpen = this.sheet.open;
    this.sheet.close();
    let best: { id: number; d: number } | undefined;
    for (const [id, s] of this.sprites) {
      // El muñeco y su banderín, y nada más: tocar el suelo de al lado es andar.
      if (Math.abs(wx - s.x) > 8 || wy < s.y - 26 || wy > s.y + 9) continue;
      const d = Math.hypot(wx - s.x, wy - s.y);
      if (!best || d < best.d) best = { id, d };
    }
    const m = best ? this.o.live.mates.get(best.id) : undefined;
    if (!m) return wasOpen;
    this.sheet.mate(this.o.live, m, this.o.locale);
    return true;
  }

  update(dt: number): void {
    const { scene, live, hero } = this.o;
    const now = scene.time.now;
    // «Está con algo»: siempre el mismo cuaderno, sea una cuenta, la tienda o la mochila.
    if (!this.o.busy()) {
      this.busySince = undefined;
      live.setBusy(false);
    } else {
      this.busySince ??= now;
      if (now - this.busySince >= BUSY_AFTER_MS) live.setBusy(true);
    }

    const view = scene.cameras.main.worldView;
    const alive = new Set<number>();
    live.update(dt, (m, at) => {
      alive.add(m.mate.id);
      const s = this.spriteOf(m);
      const [dx, dy] = asideOf(m.mate.id);
      const x = at.x * TILE + TILE / 2 + dx;
      const y = at.y * TILE + TILE / 2 + dy;
      s.x = x;
      s.y = y;
      const seen = x > view.x - 24 && x < view.right + 24 && y > view.y - 24 && y < view.bottom + 32;
      s.body.setVisible(seen);
      s.pet?.setVisible(seen);
      if (!seen) return;
      // Los de más abajo, delante.
      s.body.setPosition(x, y).setDepth(1.8 + y * 1e-5);
      if (at.side !== 0) s.body.setFlipX(at.side < 0);
      s.moved += at.stepped;
      const frame = at.moving && !reducedMotion() ? (s.moved % 2 === 0 ? 1 : 3) : 0;
      if (frame !== s.frame) s.body.setFrame((s.frame = frame));
      if (s.pet) {
        const behind = s.body.flipX ? 11 : -11;
        const k = Math.min(1, dt / 140);
        s.pet.setPosition(s.pet.x + (x + behind - s.pet.x) * k, s.pet.y + (y + 2 - s.pet.y) * k).setFlipX(s.body.flipX).setDepth(1.79 + y * 1e-5);
        // Ha aparecido en otro sitio: la criatura, con él.
        if (Math.abs(s.pet.x - x) > 48 || Math.abs(s.pet.y - y) > 48) s.pet.setPosition(x + behind, y + 2);
      }
    });
    for (const [id, s] of this.sprites) {
      if (alive.has(id)) continue;
      this.drop(s);
      this.sprites.delete(id);
    }

    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy], i) => {
      const h = this.halo[i];
      if (!h) return;
      if (h.texture.key !== hero.texture.key || h.frame.name !== hero.frame.name) h.setTexture(hero.texture.key, hero.frame.name);
      h.setPosition(hero.x + (dx ?? 0), hero.y + (dy ?? 0)).setFlipX(hero.flipX).setVisible(live.mates.size > 0);
    });

    if (now - this.picked > 200) {
      this.picked = now;
      this.pickTags(now);
      this.describe();
    }
  }

  /** El aviso de abajo: compañeros simulados, cuántos hay en este mapa o cómo va la conexión. */
  private describe(): void {
    const { live, locale } = this.o;
    const text =
      live.status === 'refused' ? tr('liveRefused', locale)
      : live.status === 'connecting' ? tr('liveConnecting', locale)
      : live.simulated ? tr('liveSimulated', locale)
      : trf('liveTestRoom', locale, { n: live.mates.size + 1 });
    if (this.label.textContent !== text) this.label.textContent = text;
  }

  // -------------------------------------------------------------- por dentro

  private refresh(): void {
    const { live } = this.o;
    this.talk.hidden = !live.canTalk();
    if (!live.canTalk()) this.sheet.close();
  }

  private spriteOf(m: LiveMate): MateSprite {
    const { scene } = this.o;
    const key = lookKey(m.mate);
    const have = this.sprites.get(m.mate.id);
    if (have && have.key === key) return have;
    if (have) this.drop(have);
    mateTexture(scene, key, heroArt(mateOutfit(m.mate), m.mate.shoes ? [m.mate.shoes] : []));
    const x = m.track.from.x * TILE + TILE / 2;
    const y = m.track.from.y * TILE + TILE / 2;
    const c = m.mate.companion;
    const petKey = c ? creatureStageTexture(scene, c.id, c.stage, c.shiny === true) : undefined;
    const s: MateSprite = {
      body: scene.add.image(x, y, key, 0),
      pet: petKey && scene.textures.exists(petKey) ? scene.add.image(x - 11, y + 2, petKey, 0).setScale(0.4) : undefined,
      key,
      frame: 0,
      moved: 0,
      x,
      y,
    };
    this.sprites.set(m.mate.id, s);
    return s;
  }

  private drop(s: MateSprite): void {
    s.body.destroy();
    s.pet?.destroy();
  }

  /** El compañero más cercano, a cuatro casillas como mucho. */
  private besideMe(): LiveMate | undefined {
    const { hero, live } = this.o;
    let best: { m: LiveMate; d: number } | undefined;
    for (const [id, s] of this.sprites) {
      const d = Math.max(Math.abs(s.x - hero.x), Math.abs(s.y - hero.y));
      const m = live.mates.get(id);
      if (m && d <= 4 * TILE && (!best || d < best.d)) best = { m, d };
    }
    return best?.m;
  }

  /** Quién lleva ahora el apodo escrito y el globo. */
  private pickTags(now: number): void {
    const { live, hero, locale } = this.o;
    const shown = Math.min(window.innerWidth, window.innerHeight) < 600 ? SHOWN.small : SHOWN.big;
    const list = [...this.sprites].flatMap(([id, s]) => {
      const m = live.mates.get(id);
      return m && s.body.visible ? [{ id, m, s, x: s.x, y: s.y, first: m.speech?.toYou === true }] : [];
    });
    const talking = nearest(list.filter((l) => l.m.speech !== undefined), hero, shown.bubbles);
    const speaking = new Set(talking.map((t) => t.id));
    const keep = new Set<string>();
    for (const t of talking) if (t.m.speech) this.bubble(keep, `b${t.id}`, t.m.speech, t.m.mate.banner, t.m.mate.nick, () => t.s, locale);
    if (live.speech) this.bubble(keep, 'me', live.speech, live.banner, '', () => hero, locale);
    else if (live.flags.open) {
      this.tag(keep, `f0-${live.banner}`, 'live-flag live-flag-me', (n) => n.append(glyph(bannerGlyph(live.banner), 36)), () => hero);
      if (now - this.started < 7000 && live.mates.size > 0) this.tag(keep, 'you', 'live-tag live-tag-me', (n) => (n.textContent = tr('liveYou', locale)), () => hero);
    }
    // Encima de cada uno, su banderín; con una ventana abierta, el cuaderno. Quien habla lo lleva dentro del globo.
    for (const l of list) {
      if (speaking.has(l.id)) continue;
      const { banner } = l.m.mate;
      if (l.m.busy) this.tag(keep, `w${l.id}`, 'live-flag', (n) => n.append(glyph('notebook', 24)), () => l.s);
      else this.tag(keep, `f${l.id}-${banner}`, 'live-flag', (n) => n.append(glyph(bannerGlyph(banner), 36)), () => l.s);
    }
    for (const l of nearest(list.filter((x) => !speaking.has(x.id)), hero, shown.tags)) {
      this.tag(keep, `n${l.id}`, 'live-tag', (n) => (n.textContent = l.m.mate.nick), () => l.s);
    }
    for (const [key, t] of this.tags) {
      if (keep.has(key)) continue;
      t.node.remove();
      this.tags.delete(key);
    }
  }

  private bubble(keep: Set<string>, id: string, speech: Speech, banner: number, nick: string, at: () => Point, locale: Locale): void {
    const words = speech.phrase ? phraseText(speech.phrase, locale) : speech.face ? faceText(speech.face, locale) : '';
    this.tag(keep, `${id}-${speech.phrase ?? speech.face ?? ''}`, `live-bubble${speech.toYou ? ' live-bubble-you' : ''}`, (n) => {
      const line = document.createElement('span');
      line.textContent = words;
      n.append(glyph(bannerGlyph(banner), 24));
      if (speech.face) n.append(glyph(faceGlyph(speech.face), 24));
      if (nick) {
        const who = document.createElement('span');
        who.className = 'live-bubble-nick';
        who.textContent = nick;
        const both = document.createElement('span');
        both.className = 'live-bubble-text';
        both.append(who, line);
        n.append(both);
      } else n.append(line);
    }, at);
  }

  private tag(keep: Set<string>, key: string, className: string, fill: (node: HTMLElement) => void, at: () => Point): void {
    keep.add(key);
    if (this.tags.has(key)) return;
    const node = document.createElement('div');
    node.className = className;
    // El lector de pantalla no lee treinta apodos que se mueven: lo que va para ti sale en su ventana.
    node.setAttribute('aria-hidden', 'true');
    fill(node);
    this.layer.append(node);
    const bubble = className.startsWith('live-bubble');
    this.tags.set(key, { node, at, bubble, above: bubble || className.startsWith('live-flag') });
  }

  /** Justo después de pintar el mapa: cada etiqueta, pegada a su muñeco. */
  private place(): void {
    const { scene } = this.o;
    const now = performance.now();
    if (!this.rect || now - this.rectAt > 500) {
      const canvas = scene.game.canvas.getBoundingClientRect();
      const host = this.layer.getBoundingClientRect();
      this.rect = new DOMRect(canvas.x - host.x, canvas.y - host.y, canvas.width, canvas.height);
      this.rectAt = now;
    }
    const cam = scene.cameras.main;
    const scale = this.rect.width / Math.max(1, scene.scale.width);
    for (const { node, at, above, bubble } of this.tags.values()) {
      const p = at();
      const x = this.rect.x + ((p.x - cam.worldView.x) * cam.zoom + cam.x) * scale;
      const y = this.rect.y + ((p.y + (above ? -9 : 9) - cam.worldView.y) * cam.zoom + cam.y) * scale;
      // El globo se aparta del borde y el pico sigue señalando a quien habla.
      const inside = bubble ? Math.min(this.rect.x + this.rect.width - BUBBLE_HALF, Math.max(this.rect.x + BUBBLE_HALF, x)) : x;
      node.style.transform = `translate(${Math.round(inside)}px, ${Math.round(y)}px) translate(-50%, ${above ? '-100%' : '0'})`;
      if (bubble) node.style.setProperty('--tip', `${Math.round(x - inside)}px`);
    }
  }
}
