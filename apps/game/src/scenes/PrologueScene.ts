import Phaser from 'phaser';
import { CREATURES, firstRescue, prologueRescue } from '@kalku/content';
import { randomSeed } from '@kalku/exercises';
import { playMusic, sfx } from '../audio/sound';
import { buildingTexture, mapSpriteKey, portraitKey } from '../art/textures';
import { tr } from '../i18n';
import { voiceOn } from '../ownPace';
import { applySettings, loadProgress, type PlayerProgress } from '../progress';
import { hasVoice, speak } from '../speech';
import '../ui/uniCare.css';
import { applyStoryEvent, goToStory, playScenes } from '../storyFlow';
import { reducedMotion } from '../ui/fx';
import { burst, drawBattleBackground, ensureFxTextures, FX_TEXTURES } from './battleFx';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import { fitGameView, stageView } from './battleLayout';
import { worldGameSize } from './worldViewport';

/** Lo que se ve del escenario de 480 × 270 (ver `stageView`). */
type View = ReturnType<typeof stageView>;

/** El horizonte del pueblo en el escenario de 480 × 270. */
const HORIZON = Math.round(GAME_HEIGHT * 0.58);

/**
 * Prólogo: cuatro viñetas dibujadas por código mientras el narrador cuenta
 * la llegada del Gran Borrón. Se puede saltar y solo sale una vez.
 *
 * En Brote (5–8, #259) el Borrón pasa por el cielo y se va (no hay duelo que
 * perder) y el prólogo acaba con una quinta viñeta que se juega: un rescate
 * que sale bien (contar unas estrellas y tocar el número).
 */
export class PrologueScene extends Phaser.Scene {
  private panel: Phaser.GameObjects.Container | undefined;
  private grey: Phaser.FX.ColorMatrix | undefined;
  /** Lo que se ve ahora del escenario: el fondo de cada viñeta lo llena entero, sin bandas (#265). */
  private view: View = { zoom: 1, x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT };
  /** El fondo de cada viñeta y cómo se pinta (para repintarlo si cambia la pantalla). */
  private readonly backdrops = new Map<Phaser.GameObjects.Container, { g: Phaser.GameObjects.Graphics; paint: (view: View) => Phaser.GameObjects.Graphics }>();

  constructor() {
    super('prologue');
  }

  private progress!: PlayerProgress;

  create(): void {
    const progress = loadProgress();
    this.progress = progress;
    applySettings(progress.settings);
    document.getElementById('ui')?.replaceChildren();
    ensureFxTextures(this);
    playMusic('story');
    this.grey = this.cameras.main.postFX?.addColorMatrix();
    this.backdrops.clear();
    // El escenario es de 480 × 270; el juego toma la forma de la pantalla y el fondo llena lo que sobra (#265).
    fitGameView(this, document.getElementById('game'), (size) => this.fitView(size), (w, h) => (w < h ? worldGameSize(w, h) : { width: Math.round((w / h) * GAME_HEIGHT), height: GAME_HEIGHT }));
    this.showPanel(0);
    void playScenes(['prologue'], { skippable: true, onLine: (i) => this.showPanel(i) }).then(async () => {
      if (prologueRescue(progress.band) && this.scene.isActive()) await this.rescue();
      this.done();
    });
  }

  /** La cámara enseña todo el ancho del escenario y el fondo de la viñeta de ahora se repinta para llenar la pantalla. */
  private fitView(size: { width: number; height: number }): void {
    const view = stageView(size);
    this.view = view;
    const camera = this.cameras.main;
    camera.setZoom(view.zoom);
    camera.centerOn(view.x + view.width / 2, view.y + view.height / 2);
    const panel = this.panel;
    const entry = panel ? this.backdrops.get(panel) : undefined;
    if (!panel || !entry) return;
    entry.g.destroy();
    entry.g = entry.paint(view);
    panel.addAt(entry.g, 0);
  }

  /** Pone el fondo de la viñeta, pintado para lo que se ve ahora. */
  private backdrop(panel: Phaser.GameObjects.Container, paint: (view: View) => Phaser.GameObjects.Graphics): void {
    const g = paint(this.view);
    panel.addAt(g, 0);
    this.backdrops.set(panel, { g, paint });
    panel.once(Phaser.GameObjects.Events.DESTROY, () => this.backdrops.delete(panel));
  }

  /** El cielo y el suelo del pueblo, con el horizonte en su sitio del escenario y hasta los bordes de la pantalla. */
  private townBackdrop(mood: 'day' | 'dusk'): (view: View) => Phaser.GameObjects.Graphics {
    return (view) => drawBattleBackground(this, Math.ceil(view.width) + 2, Math.ceil(view.height) + 2, mood, Math.round(HORIZON - view.y)).setPosition(Math.floor(view.x) - 1, Math.floor(view.y) - 1);
  }

  private done(): void {
    applyStoryEvent({ type: 'prologueSeen' });
    void goToStory(this);
  }

  private showPanel(index: number): void {
    const old = this.panel;
    const panel = this.add.container(0, 0);
    this.panel = panel;
    this.grey?.reset();
    const young = this.progress.band === 'young';
    [this.kalku, young ? this.borronPasses : this.borronArrives, this.greyTown, this.wakeUp][index]?.call(this, panel);
    if (old) {
      if (reducedMotion()) old.destroy();
      else {
        panel.setAlpha(0);
        this.tweens.add({ targets: panel, alpha: 1, duration: 350 });
        this.tweens.add({ targets: old, alpha: 0, duration: 350, onComplete: () => old.destroy() });
      }
    }
  }

  /** El pueblo con sus casas y las criaturas contentas. */
  private town(panel: Phaser.GameObjects.Container, mood: 'day' | 'dusk'): void {
    this.backdrop(panel, this.townBackdrop(mood));
    const house = buildingTexture(this, { kind: 'house', width: 3, height: 2 });
    const shop = buildingTexture(this, { kind: 'shop', width: 3, height: 2 });
    panel.add([
      this.add.image(70, 150, house).setScale(2),
      this.add.image(190, 140, shop).setScale(2),
      this.add.image(330, 150, house).setScale(2),
    ]);
  }

  private kalku(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'day');
    // Sol y números de colores flotando en el cielo.
    const sun = this.add.circle(420, 40, 18, 0xffd84a).setStrokeStyle(3, 0xe8a020);
    panel.add(sun);
    const creatures = CREATURES.slice(0, 4);
    creatures.forEach((c, i) => {
      const img = this.add.image(90 + i * 95, 222, c.sprite, 0).setScale(1.5);
      panel.add(img);
      if (!reducedMotion()) this.tweens.add({ targets: img, y: 212, duration: 300 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    for (let i = 0; i < 9; i++) {
      const star = this.add.image(40 + i * 48, 40 + (i % 3) * 18, FX_TEXTURES.star).setScale(2);
      panel.add(star);
      if (!reducedMotion()) this.tweens.add({ targets: star, y: star.y - 8, duration: 700 + i * 60, yoyo: true, repeat: -1 });
    }
  }

  private borronArrives(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'dusk');
    const borron = this.add.image(GAME_WIDTH / 2, -60, mapSpriteKey('borron')).setScale(4);
    panel.add(borron);
    sfx('door');
    if (reducedMotion()) borron.setY(80);
    else {
      this.tweens.add({ targets: borron, y: 80, duration: 900, ease: 'Bounce.easeOut' });
      this.tweens.add({ targets: borron, scaleX: 4.3, duration: 500, yoyo: true, repeat: -1, delay: 900 });
      this.cameras.main.shake(400, 0.006);
    }
    // Las estrellas (los números) se van hacia su boca.
    for (let i = 0; i < 10; i++) {
      const star = this.add.image(30 + i * 45, 200 - (i % 4) * 25, FX_TEXTURES.star).setScale(2);
      panel.add(star);
      if (!reducedMotion()) {
        this.tweens.add({ targets: star, x: GAME_WIDTH / 2, y: 100, scale: 0, duration: 900, delay: 900 + i * 180, ease: 'Quad.easeIn' });
      }
    }
  }

  /** Brote: el Borrón cruza el cielo, se lleva las estrellas y se va. Sin temblor ni cara a cara. */
  private borronPasses(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'dusk');
    const borron = this.add.image(this.view.x - 80, 60, mapSpriteKey('borron')).setScale(3);
    panel.add(borron);
    sfx('door');
    const stars: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < 8; i++) {
      const star = this.add.image(40 + i * 55, 190 - (i % 3) * 22, FX_TEXTURES.star).setScale(2);
      panel.add(star);
      stars.push(star);
    }
    if (reducedMotion()) {
      borron.setX(this.view.x + this.view.width + 80);
      stars.forEach((s) => s.setVisible(false));
      return;
    }
    this.tweens.add({ targets: borron, x: this.view.x + this.view.width + 100, duration: 4200, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: borron, y: 50, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Las estrellas suben detrás de él y se van con él.
    stars.forEach((star, i) => {
      this.tweens.add({ targets: star, x: this.view.x + this.view.width + 60, y: 60, scale: 0.6, duration: 1600, delay: 900 + i * 220, ease: 'Quad.easeIn' });
    });
  }

  /**
   * Brote: la quinta viñeta, que se juega. Una criatura gris y unas estrellas
   * (de 3 a 5); se toca el número entre tres botones grandes. Si no es, las
   * estrellas se cuentan juntos una a una y se vuelve a tocar: siempre sale bien.
   * No se guarda nada.
   */
  private rescue(): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return Promise.resolve();
    const locale = this.progress.locale;
    const { stars, choices } = firstRescue(randomSeed());
    const old = this.panel;
    const panel = this.add.container(0, 0);
    this.panel = panel;
    old?.destroy();
    this.grey?.reset();
    this.town(panel, 'day');
    const creature = CREATURES[0];
    const sprite = this.add.image(GAME_WIDTH / 2, 226, creature?.sprite ?? 'hero', 0).setScale(2.4);
    panel.add(sprite);
    const fx = sprite.preFX?.addColorMatrix();
    fx?.grayscale(1);
    if (!reducedMotion()) this.tweens.add({ targets: sprite, x: sprite.x + 2, duration: 70, yoyo: true, repeat: -1 });
    const gap = 70;
    const startX = GAME_WIDTH / 2 - ((stars - 1) * gap) / 2;
    const starImgs = Array.from({ length: stars }, (_, i) => {
      const star = this.add.image(startX + i * gap, 80, FX_TEXTURES.star).setScale(5);
      panel.add(star);
      return star;
    });

    return new Promise((resolve) => {
      const card = document.createElement('div');
      card.className = 'prologue-rescue';
      card.setAttribute('role', 'group');
      const line = document.createElement('p');
      line.className = 'prologue-rescue-line';
      line.textContent = tr('prologueRescueAsk', locale);
      const count = document.createElement('p');
      count.className = 'prologue-rescue-count';
      count.setAttribute('aria-live', 'polite');
      const row = document.createElement('div');
      row.className = 'prologue-rescue-row';
      card.append(line, count, row);
      ui.append(card);
      const say = (text: string): void => {
        if (voiceOn(this.progress) && hasVoice(locale)) speak(text, locale);
      };
      say(tr('prologueRescueAsk', locale));
      let busy = false;
      const finish = (): void => {
        busy = true;
        row.replaceChildren();
        sfx('rescue');
        line.textContent = tr('prologueRescueDone', locale);
        count.textContent = '';
        say(tr('prologueRescueDone', locale));
        this.tweens.killTweensOf(sprite);
        sprite.setX(GAME_WIDTH / 2);
        fx?.reset();
        burst(this, sprite.x, sprite.y - 10, 'star', 24);
        if (!reducedMotion()) {
          starImgs.forEach((s, i) => this.tweens.add({ targets: s, x: sprite.x, y: sprite.y - 20, scale: 0.5, alpha: 0, duration: 500, delay: i * 90 }));
          this.tweens.add({ targets: sprite, y: 206, duration: 220, yoyo: true, repeat: 2, delay: 400 });
        } else starImgs.forEach((s) => s.setVisible(false));
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'btn btn-primary prologue-rescue-go';
        go.textContent = tr('prologueRescueGo', locale);
        go.addEventListener('click', () => {
          card.remove();
          resolve();
        });
        row.append(go);
        go.focus();
      };
      // Contar juntos: cada estrella crece y sale su número debajo. Luego se vuelve a tocar.
      const countTogether = (): void => {
        busy = true;
        count.textContent = tr('prologueRescueCount', locale);
        say(tr('prologueRescueCount', locale));
        starImgs.forEach((s, i) => {
          this.time.delayedCall(500 + i * 700, () => {
            count.textContent = `${tr('prologueRescueCount', locale)} ${Array.from({ length: i + 1 }, (_, k) => k + 1).join(', ')}`;
            sfx('tap');
            if (!reducedMotion()) this.tweens.add({ targets: s, scale: 6.5, duration: 160, yoyo: true });
          });
        });
        this.time.delayedCall(500 + stars * 700 + 300, () => {
          line.textContent = tr('prologueRescueAgain', locale);
          busy = false;
        });
      };
      for (const n of choices) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn prologue-rescue-choice';
        b.textContent = String(n);
        b.addEventListener('click', () => {
          if (busy) return;
          if (n === stars) finish();
          else countTogether();
        });
        row.append(b);
      }
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => card.remove());
    });
  }

  private greyTown(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'day');
    this.grey?.grayscale(0.9);
    // Criaturas asustadas que tiemblan, medio escondidas.
    CREATURES.slice(0, 3).forEach((c, i) => {
      const img = this.add.image(110 + i * 130, 236, c.sprite, 0).setScale(1.5);
      panel.add(img);
      if (!reducedMotion()) this.tweens.add({ targets: img, x: img.x + 2, duration: 60, yoyo: true, repeat: -1 });
    });
    const grass = this.add.graphics();
    grass.fillStyle(0x3f8a2c);
    const from = Math.floor(this.view.x / 6) * 6;
    for (let x = from; x < this.view.x + this.view.width; x += 6) grass.fillTriangle(x, 270, x + 3, 236 + ((((x * 7) % 10) + 10) % 10), x + 6, 270);
    // Debajo de las matas, la hierba sigue hasta el borde de la pantalla.
    grass.fillRect(from, 269, this.view.x + this.view.width - from + 6, Math.max(0, this.view.y + this.view.height - 269));
    panel.add(grass);
  }

  private wakeUp(panel: Phaser.GameObjects.Container): void {
    // La noche y el suelo llenan toda la pantalla (#265); las estrellas, todo el cielo que se ve.
    this.backdrop(panel, (view) => {
      const sky = this.add.graphics();
      sky.fillStyle(0x14203a).fillRect(view.x - 1, view.y - 1, view.width + 2, view.height + 2);
      sky.fillStyle(0x2a3a5a).fillRect(view.x - 1, 190, view.width + 2, Math.max(80, view.y + view.height - 189));
      sky.fillStyle(0xffffff);
      for (let i = 0; i < 40; i++) sky.fillRect(view.x + ((i * 83) % Math.max(1, view.width)), view.y + ((i * 37) % Math.max(1, 170 - view.y)), 2, 2);
      return sky;
    });
    const house = this.add.image(GAME_WIDTH / 2, 160, buildingTexture(this, { kind: 'house', width: 3, height: 2 })).setScale(3);
    panel.add(house);
    // La ventana se enciende y aparece Uni.
    const light = this.add.rectangle(GAME_WIDTH / 2 - 8, 170, 14, 12, 0xffd84a, 0);
    panel.add(light);
    const uni = this.add.image(GAME_WIDTH / 2 + 60, 110, portraitKey('uni')).setScale(3).setAlpha(0);
    panel.add(uni);
    if (reducedMotion()) {
      light.setFillStyle(0xffd84a, 1);
      uni.setAlpha(1);
      return;
    }
    this.tweens.add({ targets: light, fillAlpha: 1, duration: 600, delay: 500 });
    this.tweens.add({ targets: uni, alpha: 1, y: 100, duration: 600, delay: 1100 });
    this.tweens.add({ targets: uni, y: 92, duration: 700, yoyo: true, repeat: -1, delay: 1700, ease: 'Sine.easeInOut' });
  }
}
