import Phaser from 'phaser';
import {
  characterName,
  coldOpenBossHp,
  coldOpenCounts,
  coldOpenDuel,
  coldOpenPraise,
  coldOpenSaid,
  coldOpenStrikes,
  COLD_OPEN_BOSS_HP,
  COLD_OPEN_GROWTH,
  CREATURES,
  type ColdOpenStrike,
  type FirstRescue,
  type SceneId,
} from '@kalku/content';
import { checkAnswer, createRng, generateExercise, getHint, randomSeed, type Exercise, type Hint } from '@kalku/exercises';
import { playMusic, sfx } from '../audio/sound';
import { buildingTexture, mapSpriteKey } from '../art/textures';
import { tr } from '../i18n';
import { voiceOn } from '../ownPace';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { hasVoice, speak, stopSpeaking } from '../speech';
import '../ui/uniCare.css';
import { applyStoryEvent, goToStory, playScenes } from '../storyFlow';
import { closeDialog } from '../ui/DialogBox';
import { ExercisePanel } from '../ui/ExercisePanel';
import { banner, floatText, reducedMotion } from '../ui/fx';
import { holdSkipButton } from '../ui/holdSkip';
import { expectAnswer } from '../testHook';
import { burst, castSpell, drawBattleBackground, ensureFxTextures, FX_TEXTURES } from './battleFx';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import { fitGameView, stageView } from './battleLayout';
import { ensureEntryTextures, ENTRY_TEXTURES } from './entryArt';
import { worldGameSize } from './worldViewport';

/** Lo que se ve del escenario de 480 × 270 (ver `stageView`). */
type View = ReturnType<typeof stageView>;

/** El horizonte del pueblo en el escenario de 480 × 270. */
const HORIZON = Math.round(GAME_HEIGHT * 0.58);

/** Intentos por cuenta antes de enseñar la respuesta (la chispa sale igual: aquí no se puede fallar). */
const MAX_TRIES = 3;

/** Dónde está cada uno en el primer minuto (coordenadas del escenario). */
const HERO = { x: 110, y: 205 };
const UNI = { x: 158, y: 160 };
const BORRON = { x: 350, y: 112 };
const BORRON_SCALE = 4;
/** En Brote el Borrón es más pequeño, cabe entero y flota en el cielo (Elena). */
const BORRON_YOUNG = { x: 360, y: 74, scale: 3 };

/**
 * La entrada al juego (debate del 13 dic 2026, acta en
 * `debate-entrada/debate.md`; contenido en `@kalku/content` coldOpen.ts).
 *
 * Tres viñetas con narrador y, enseguida, el primer minuto: dos cuentas que
 * el niño acierta (solo o con Uni) y aun así el Gran Borrón se lleva las
 * campanas. Pierde el mundo, no el niño: no hay corazones, ni «has perdido»,
 * ni derrota justo después de un fallo, y las dos cuentas no cuentan para el
 * nivel ni para el dominio.
 *
 * - Aventura (8–12): de noche, delante de casa. Duelo con solo el botón
 *   Cartas. Cada chispa pega; el Borrón se come el número y crece, pero la
 *   muesca en su vida se queda. «Que se borre TODO»: el Escudo está vacío y la
 *   tapa de la abuela Tecla para el borrado antes de tocar al niño.
 * - Brote (5–8): en la pradera, al atardecer. Contar estrellas dos veces: la
 *   primera enciende a Uni, la segunda le hace cosquillas al Borrón, que se
 *   lleva las campanas y se va flotando. Sin barra de vida ni temblores.
 *
 * «Saltar» se mantiene pulsado un segundo y lo salta todo. Solo sale una vez.
 */
export class PrologueScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private panel: Phaser.GameObjects.Container | undefined;
  private grey: Phaser.FX.ColorMatrix | undefined;
  /** Lo que se ve ahora del escenario: el fondo de cada viñeta lo llena entero, sin bandas (#265). */
  private view: View = { zoom: 1, x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT };
  /** El fondo de cada viñeta y cómo se pinta (para repintarlo si cambia la pantalla). */
  private readonly backdrops = new Map<Phaser.GameObjects.Container, { g: Phaser.GameObjects.Graphics; paint: (view: View) => Phaser.GameObjects.Graphics }>();
  private borron: Phaser.GameObjects.Image | undefined;
  private hero: Phaser.GameObjects.Image | undefined;
  private uni: Phaser.GameObjects.Image | undefined;
  private uniGlow: Phaser.GameObjects.Arc | undefined;
  private bossBar: HTMLElement | undefined;
  private exercisePanel: ExercisePanel | undefined;
  private removeSkip: (() => void) | undefined;
  private borronScale = BORRON_SCALE;
  private eating: Phaser.Time.TimerEvent | undefined;
  private finished = false;
  /** Si en alguna de las dos cuentas hizo falta pista o ayuda: Tecla lo dice con verdad. */
  private helped = false;
  /** Lo que hizo el niño en las dos cuentas («7 + 5» o las estrellas), para recordarlo al ganar al Borrón. */
  private said: string[] = [];
  /** Las chispas que le han dado: la muesca se queda en su vida. */
  private readonly hits: ColdOpenStrike[] = [];

  constructor() {
    super('prologue');
  }

  create(): void {
    this.progress = loadProgress();
    this.finished = false;
    this.helped = false;
    this.said = [];
    this.hits.length = 0;
    this.borronScale = BORRON_SCALE;
    applySettings(this.progress.settings);
    document.getElementById('ui')?.replaceChildren();
    ensureFxTextures(this);
    ensureEntryTextures(this);
    playMusic('story');
    this.grey = this.cameras.main.postFX?.addColorMatrix();
    this.backdrops.clear();
    // El escenario es de 480 × 270; el juego toma la forma de la pantalla y el fondo llena lo que sobra (#265).
    fitGameView(this, document.getElementById('game'), (size) => this.fitView(size), (w, h) => (w < h ? worldGameSize(w, h) : { width: Math.round((w / h) * GAME_HEIGHT), height: GAME_HEIGHT }));
    this.removeSkip = holdSkipButton(this.progress.locale, () => this.done());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.removeSkip?.();
      this.removeSkip = undefined;
      this.bossBar?.remove();
      this.bossBar = undefined;
      this.exercisePanel?.destroy();
      this.exercisePanel = undefined;
      document.querySelectorAll('.prologue-rescue').forEach((e) => e.remove());
    });
    this.showPanel(0);
    void this.play();
  }

  private get young(): boolean {
    return !coldOpenDuel(this.progress.band);
  }

  /** El guion entero. «Saltar» lo corta en cualquier momento. */
  private async play(): Promise<void> {
    if (!(await this.say('prologue', (i) => this.showPanel(i)))) return;
    if (this.young) await this.storyOpen();
    else await this.duelOpen();
    if (this.finished) return;
    if (!(await this.say(coldOpenPraise(this.helped)))) return;
    if (!(await this.say('cold-open-lid'))) return;
    this.done();
  }

  /** Enseña una escena entera (siempre entera: el prólogo solo sale una vez). Devuelve false si se ha saltado. */
  private async say(id: SceneId, onLine: (index: number) => void = () => undefined): Promise<boolean> {
    if (this.finished) return false;
    await playScenes([id], { onLine });
    return !this.finished;
  }

  private done(): void {
    if (this.finished) return;
    this.finished = true;
    closeDialog();
    stopSpeaking();
    // Solo si las hizo (saltar antes no guarda nada): se queda en el aparato, no cuenta para el nivel.
    if (this.said.length > 0) {
      const progress = loadProgress();
      progress.coldOpen = { said: [...this.said], helped: this.helped };
      saveProgress(progress);
    }
    applyStoryEvent({ type: 'prologueSeen' });
    void goToStory(this);
  }

  // ── Escenario ────────────────────────────────────────────────────────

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

  /** El niño antes de crear su personaje: en gris (aún no se le ve), con un poco de luz de la noche. */
  private greyHero(x: number, y: number, scale: number): Phaser.GameObjects.Image {
    const hero = this.add.image(x, y, 'hero', 0).setScale(scale);
    const fx = hero.preFX?.addColorMatrix();
    if (fx) fx.grayscale(1);
    else hero.setTint(0x9aa0ad);
    return hero;
  }

  /** Uni apagada: en gris (con la luz quitada), hasta que el niño cuenta las estrellas. */
  private greyUni(x: number, y: number): Phaser.GameObjects.Image {
    const uni = this.add.image(x, y, mapSpriteKey('uni')).setScale(3).setAlpha(0.85);
    const fx = uni.preFX?.addColorMatrix();
    if (fx) fx.grayscale(1);
    else uni.setTint(0xb0b4bd);
    return uni;
  }

  /** Texto que salta desde un punto del escenario (lo pasa a coordenadas del juego). */
  private float(x: number, y: number, text: string, kind: Parameters<typeof floatText>[3]): void {
    floatText((x - this.view.x) * this.view.zoom, (y - this.view.y) * this.view.zoom, text, kind, this.scale.width);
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

  /** Cambia de viñeta con un fundido corto (sin fundido con «menos movimiento»). */
  private swapPanel(draw: (panel: Phaser.GameObjects.Container) => void): void {
    const old = this.panel;
    const panel = this.add.container(0, 0);
    this.panel = panel;
    this.grey?.reset();
    draw(panel);
    if (!old) return;
    if (reducedMotion()) old.destroy();
    else {
      panel.setAlpha(0);
      this.tweens.add({ targets: panel, alpha: 1, duration: 350 });
      this.tweens.add({ targets: old, alpha: 0, duration: 350, onComplete: () => old.destroy() });
    }
  }

  private showPanel(index: number): void {
    const draw = [this.kalku, this.young ? this.borronComes : this.borronArrives, this.young ? this.meadow : this.doorstep][index];
    if (draw) this.swapPanel((panel) => draw.call(this, panel));
  }

  /** El pueblo con sus casas. En el duelo, a la derecha no hay casa: ahí está el Borrón. */
  private town(panel: Phaser.GameObjects.Container, mood: 'day' | 'dusk', borronSide = false): void {
    this.backdrop(panel, this.townBackdrop(mood));
    const house = buildingTexture(this, { kind: 'house', width: 3, height: 2 });
    const shop = buildingTexture(this, { kind: 'shop', width: 3, height: 2 });
    panel.add([this.add.image(70, 150, house).setScale(2), this.add.image(190, 140, shop).setScale(2)]);
    if (!borronSide) panel.add(this.add.image(330, 150, house).setScale(2));
  }

  /** La noche encima del pueblo: un velo azul y unas estrellas. */
  private night(panel: Phaser.GameObjects.Container): void {
    this.backdrop(panel, (view) => {
      const g = drawBattleBackground(this, Math.ceil(view.width) + 2, Math.ceil(view.height) + 2, 'dusk', Math.round(HORIZON - view.y)).setPosition(Math.floor(view.x) - 1, Math.floor(view.y) - 1);
      g.fillStyle(0x0a1030, 0.45).fillRect(0, 0, Math.ceil(view.width) + 2, Math.ceil(view.height) + 2);
      g.fillStyle(0xffffff, 0.8);
      for (let i = 0; i < 30; i++) g.fillRect((i * 83) % Math.max(1, view.width), (i * 37) % Math.max(1, HORIZON - view.y - 40), 2, 2);
      return g;
    });
  }

  /** Viñeta 1: Kalku a todo color, con su reloj y sus campanas que suenan. */
  private kalku(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'day');
    panel.add(this.add.circle(430, 40, 18, 0xffd84a).setStrokeStyle(3, 0xe8a020));
    // El reloj de la plaza con sus campanas («¡din, don!»).
    panel.add(this.add.rectangle(262, 92, 34, 74, 0xc9a77a).setStrokeStyle(2, 0x1d1a2b));
    panel.add(this.add.circle(262, 76, 12, 0xfdf6e3).setStrokeStyle(2, 0x1d1a2b));
    panel.add(this.add.rectangle(262, 70, 2, 7, 0x1d1a2b).setOrigin(0.5, 1));
    panel.add(this.add.rectangle(262, 76, 6, 2, 0x1d1a2b).setOrigin(0, 0.5));
    const bells = [244, 262, 280].map((x) => this.add.image(x, 48, ENTRY_TEXTURES.bell).setScale(2));
    panel.add(bells);
    if (!reducedMotion()) {
      bells.forEach((b, i) => this.tweens.add({ targets: b, angle: { from: -14, to: 14 }, duration: 380, yoyo: true, repeat: -1, delay: i * 120, ease: 'Sine.easeInOut' }));
      sfx('bells');
    }
    CREATURES.slice(0, 4).forEach((c, i) => {
      const img = this.add.image(90 + i * 95, 222, c.sprite, 0).setScale(1.5);
      panel.add(img);
      if (!reducedMotion()) this.tweens.add({ targets: img, y: 212, duration: 300 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    for (let i = 0; i < 7; i++) {
      const star = this.add.image(30 + i * 62, 30 + (i % 3) * 18, FX_TEXTURES.star).setScale(2);
      panel.add(star);
      if (!reducedMotion()) this.tweens.add({ targets: star, y: star.y - 8, duration: 700 + i * 60, yoyo: true, repeat: -1 });
    }
  }

  /** Aventura, viñeta 2: cae el Borrón y se traga los números. */
  private borronArrives(panel: Phaser.GameObjects.Container): void {
    this.night(panel);
    this.townOnly(panel);
    const borron = this.add.image(GAME_WIDTH / 2, -60, mapSpriteKey('borron')).setScale(4);
    panel.add(borron);
    sfx('door');
    if (reducedMotion()) borron.setY(80);
    else {
      this.tweens.add({ targets: borron, y: 80, duration: 900, ease: 'Bounce.easeOut' });
      this.tweens.add({ targets: borron, scaleX: 4.3, duration: 500, yoyo: true, repeat: -1, delay: 900 });
      this.cameras.main.shake(300, 0.005);
    }
    for (let i = 0; i < 10; i++) {
      const star = this.add.image(30 + i * 45, 200 - (i % 4) * 25, FX_TEXTURES.star).setScale(2);
      panel.add(star);
      if (!reducedMotion()) this.tweens.add({ targets: star, x: GAME_WIDTH / 2, y: 100, scale: 0, duration: 900, delay: 900 + i * 180, ease: 'Quad.easeIn' });
    }
  }

  /** Las casas, sin fondo (para encima de la noche). */
  private townOnly(panel: Phaser.GameObjects.Container, borronSide = false): void {
    const house = buildingTexture(this, { kind: 'house', width: 3, height: 2 });
    const shop = buildingTexture(this, { kind: 'shop', width: 3, height: 2 });
    panel.add([this.add.image(70, 150, house).setScale(2).setTint(0x8890b0), this.add.image(190, 140, shop).setScale(2).setTint(0x8890b0)]);
    if (!borronSide) panel.add(this.add.image(330, 150, house).setScale(2).setTint(0x8890b0));
  }

  /** Brote, viñeta 2: el Borrón llega por el cielo, redondo y glotón; sin temblor ni cara a cara. */
  private borronComes(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'dusk');
    const borron = this.add.image(this.view.x + this.view.width + 60, BORRON_YOUNG.y, mapSpriteKey('borron')).setScale(BORRON_YOUNG.scale);
    panel.add(borron);
    sfx('door');
    if (reducedMotion()) {
      borron.setX(BORRON_YOUNG.x);
      return;
    }
    this.tweens.add({ targets: borron, x: BORRON_YOUNG.x, duration: 2200, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: borron, y: BORRON_YOUNG.y - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Aventura, viñeta 3: de noche, delante de casa; el niño sale en pijama (gris: aún no se le ve). */
  private doorstep(panel: Phaser.GameObjects.Container): void {
    this.night(panel);
    const house = this.add.image(GAME_WIDTH / 2 - 40, 150, buildingTexture(this, { kind: 'house', width: 3, height: 2 })).setScale(3).setTint(0x8890b0);
    const light = this.add.rectangle(GAME_WIDTH / 2 - 40, 170, 18, 22, 0xffd84a, 0.9);
    const hero = this.greyHero(GAME_WIDTH / 2 - 40, 222, 3);
    panel.add([house, light, hero]);
    // Al fondo, una sombra que pasa de largo (no se asoma).
    const shadow = this.add.image(this.view.x - 60, 60, mapSpriteKey('borron')).setScale(3).setTint(0x2a2f45).setAlpha(0.7);
    panel.add(shadow);
    if (reducedMotion()) shadow.setVisible(false);
    else this.tweens.add({ targets: shadow, x: this.view.x + this.view.width + 80, duration: 3200, ease: 'Sine.easeInOut' });
  }

  /** Brote, viñeta 3: en la pradera, al atardecer, cae una chispa pequeñita y apagada al lado del niño. */
  private meadow(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'dusk');
    const borron = this.add.image(BORRON_YOUNG.x, BORRON_YOUNG.y, mapSpriteKey('borron')).setScale(BORRON_YOUNG.scale);
    const hero = this.greyHero(HERO.x, HERO.y, 4);
    const uni = this.greyUni(UNI.x, -20);
    panel.add([borron, hero, uni]);
    if (reducedMotion()) {
      uni.setY(UNI.y + 30);
      return;
    }
    this.tweens.add({ targets: borron, y: BORRON_YOUNG.y - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: uni, y: UNI.y + 30, duration: 1200, ease: 'Bounce.easeOut', delay: 400 });
  }

  // ── Brote: contar estrellas ─────────────────────────────────────────

  /** Brote: la escena de cuento. Dos veces contar estrellas y el Borrón se va con las campanas. */
  private async storyOpen(): Promise<void> {
    this.swapPanel((panel) => {
      this.town(panel, 'dusk');
      this.borron = this.add.image(BORRON_YOUNG.x, BORRON_YOUNG.y, mapSpriteKey('borron')).setScale(BORRON_YOUNG.scale);
      this.hero = this.greyHero(HERO.x, HERO.y, 4);
      this.uniGlow = this.add.circle(UNI.x, UNI.y + 30, 16, 0xfff3b0, 0);
      this.uni = this.greyUni(UNI.x, UNI.y + 30);
      panel.add([this.borron, this.hero, this.uniGlow, this.uni]);
      if (!reducedMotion()) {
        this.tweens.add({ targets: this.borron, y: BORRON_YOUNG.y - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: this.uni, x: UNI.x + 1, duration: 80, yoyo: true, repeat: -1 });
      }
    });
    const [first, second] = coldOpenCounts(randomSeed());
    if (!(await this.say('cold-open-wake'))) return;
    await this.countStars(first);
    if (this.finished) return;
    this.uniLightsUp();
    if (!(await this.say('cold-open-hit'))) return;
    await this.countStars(second);
    if (this.finished) return;
    await this.tickle();
    if (!(await this.say('cold-open-eaten'))) return;
    this.stealBells(BORRON_YOUNG.scale);
    if (!(await this.say('cold-open-flee', () => this.borronFlies()))) return;
    this.teclaArrives();
  }

  /**
   * Una ronda de contar: las estrellas en el cielo y una tarjeta con tres
   * números grandes. Si no es, se cuentan juntos una a una y se vuelve a
   * tocar: siempre sale bien. Se resuelve al acertar.
   */
  private countStars(round: FirstRescue): Promise<void> {
    const ui = document.getElementById('ui');
    const panel = this.panel;
    if (!ui || !panel || this.finished) return Promise.resolve();
    const locale = this.progress.locale;
    const { stars, choices } = round;
    const gap = 46;
    const startX = 250 - ((stars - 1) * gap) / 2;
    const starImgs = Array.from({ length: stars }, (_, i) => {
      const star = this.add.image(startX + i * gap, 120, FX_TEXTURES.star).setScale(4);
      panel.add(star);
      if (!reducedMotion()) {
        star.setScale(0);
        this.tweens.add({ targets: star, scale: 4, duration: 260, delay: i * 90, ease: 'Back.easeOut' });
      }
      return star;
    });
    const say = (text: string): void => {
      if (voiceOn(this.progress) && hasVoice(locale)) speak(text, locale);
    };
    return new Promise((resolve) => {
      const card = document.createElement('div');
      card.className = 'prologue-rescue';
      card.setAttribute('role', 'group');
      const line = document.createElement('p');
      line.className = 'prologue-rescue-line';
      line.textContent = tr('coldOpenCountAsk', locale);
      const count = document.createElement('p');
      count.className = 'prologue-rescue-count';
      count.setAttribute('aria-live', 'polite');
      const row = document.createElement('div');
      row.className = 'prologue-rescue-row';
      card.append(line, count, row);
      ui.append(card);
      expectAnswer(stars);
      say(tr('coldOpenCountAsk', locale));
      let busy = false;
      const finish = (): void => {
        busy = true;
        this.said.push(String(stars));
        sfx('correct');
        row.replaceChildren();
        count.textContent = `${stars}!`;
        const fly = (): void => {
          card.remove();
          starImgs.forEach((s) => s.destroy());
          resolve();
        };
        if (reducedMotion()) return void this.time.delayedCall(500, fly);
        // Las estrellas vuelan hacia Uni (la primera vez) o se quedan para la chispa.
        starImgs.forEach((s, i) => this.tweens.add({ targets: s, x: UNI.x, y: UNI.y + 20, scale: 1, alpha: 0, duration: 420, delay: 300 + i * 80 }));
        this.time.delayedCall(300 + stars * 80 + 500, fly);
      };
      const countTogether = (): void => {
        busy = true;
        this.helped = true;
        sfx('wrong');
        count.textContent = tr('prologueRescueCount', locale);
        say(tr('prologueRescueCount', locale));
        starImgs.forEach((s, i) => {
          this.time.delayedCall(500 + i * 700, () => {
            count.textContent = `${tr('prologueRescueCount', locale)} ${Array.from({ length: i + 1 }, (_, k) => k + 1).join(', ')}`;
            sfx('tap');
            if (!reducedMotion()) this.tweens.add({ targets: s, scale: 5.5, duration: 160, yoyo: true });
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
          if (busy || this.finished) return;
          if (n === stars) finish();
          else countTogether();
        });
        row.append(b);
      }
    });
  }

  /** Uni recupera el color y se pone a flotar al lado del niño. */
  private uniLightsUp(): void {
    const uni = this.uni;
    if (!uni) return;
    this.tweens.killTweensOf(uni);
    uni.preFX?.clear();
    uni.clearTint().setAlpha(1).setPosition(UNI.x, UNI.y);
    this.uniGlow?.setPosition(UNI.x, UNI.y).setFillStyle(0xfff3b0, 0.35);
    sfx('rescue');
    burst(this, UNI.x, UNI.y, 'star', 18);
    this.float(UNI.x, UNI.y - 30, tr('coldOpenLit', this.progress.locale), 'heal');
    if (!reducedMotion()) this.tweens.add({ targets: this.uniGlow ? [uni, this.uniGlow] : [uni], y: UNI.y - 8, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** La chispa de Uni le hace cosquillas al Borrón: se ríe y se le mueve la cara, sin daño ni barra. */
  private tickle(): Promise<void> {
    return new Promise((resolve) => {
      const borron = this.borron;
      if (!borron || this.finished) return resolve();
      sfx('spark');
      castSpell(this, { x: UNI.x + 10, y: UNI.y }, { x: borron.x, y: borron.y }, false, () => {
        sfx('hit');
        burst(this, borron.x, borron.y, 'star', 14);
        this.float(borron.x, borron.y - 50, tr('coldOpenTickle', this.progress.locale), 'info');
        if (!reducedMotion()) this.tweens.add({ targets: borron, angle: { from: -8, to: 8 }, duration: 90, yoyo: true, repeat: 4, onComplete: () => borron.setAngle(0) });
        this.time.delayedCall(900, resolve);
      });
    });
  }

  /** Las campanas del reloj vuelan hasta el Borrón (Brote y Aventura). */
  private stealBells(scale: number): void {
    const borron = this.borron;
    if (!borron || !this.panel) return;
    sfx('bells');
    for (let i = 0; i < 3; i++) {
      const bell = this.add.image(this.view.x + 20 + i * 22, this.view.y + 30, ENTRY_TEXTURES.bell).setScale(2);
      this.panel.add(bell);
      if (reducedMotion()) {
        bell.setVisible(false);
        continue;
      }
      this.tweens.add({ targets: bell, x: borron.x, y: borron.y, scale: 0.6, angle: 360, duration: 900, delay: i * 200, ease: 'Quad.easeIn', onComplete: () => bell.destroy() });
    }
    if (!reducedMotion()) this.tweens.add({ targets: borron, scaleY: scale * 1.1, duration: 200, yoyo: true, repeat: 2, delay: 900 });
  }

  /** «¡Volveré!»: el Borrón se va volando con las campanas. */
  private borronFlies(): void {
    const borron = this.borron;
    if (!borron) return;
    this.tweens.killTweensOf(borron);
    if (reducedMotion()) return void borron.setVisible(false);
    this.tweens.add({ targets: borron, x: this.view.x + this.view.width + 140, y: this.view.y - 60, scale: borron.scale * 0.5, duration: 1800, ease: 'Quad.easeIn', delay: 300 });
  }

  /** La abuela Tecla llega andando con su bastón. */
  private teclaArrives(): void {
    const panel = this.panel;
    if (!panel) return;
    const tecla = this.add.image(this.view.x - 30, HERO.y - 4, mapSpriteKey('tecla')).setScale(4);
    panel.add(tecla);
    if (reducedMotion()) tecla.setX(HERO.x + 110);
    else this.tweens.add({ targets: tecla, x: HERO.x + 110, duration: 900, ease: 'Sine.easeOut' });
  }

  // ── Aventura: el duelo ───────────────────────────────────────────────

  private async duelOpen(): Promise<void> {
    this.swapPanel((panel) => this.duel(panel));
    playMusic('boss');
    const [first, second] = coldOpenStrikes(this.progress.grade, this.progress.band);
    const exercises = [first, second].map((s) => generateExercise(s.skill, createRng(randomSeed()))) as [Exercise, Exercise];
    this.openExercisePanel();
    if (!(await this.say('cold-open-wake'))) return;
    await this.strike(first, exercises[0]);
    if (!(await this.say('cold-open-hit'))) return;
    await this.strike(second, exercises[1]);
    if (!(await this.say('cold-open-eaten', (i) => i === 1 && this.emptyShield()))) return;
    await this.eraseEverything();
    playMusic('story');
    if (!(await this.say('cold-open-flee', (i) => (i === 0 ? this.teclaArrives() : this.borronFlies())))) return;
  }

  /** Noche, el Borrón comiendo, el niño en pijama (gris) y Uni brillando a su lado. */
  private duel(panel: Phaser.GameObjects.Container): void {
    this.night(panel);
    this.townOnly(panel, true);
    const glow = this.add.circle(HERO.x, HERO.y - 6, 46, 0xffe48a, 0.16);
    this.hero = this.greyHero(HERO.x, HERO.y, 4);
    this.uni = this.add.image(UNI.x, UNI.y, mapSpriteKey('uni')).setScale(3);
    this.uniGlow = this.add.circle(UNI.x, UNI.y, 18, 0xfff3b0, 0.35);
    this.borron = this.add.image(BORRON.x, BORRON.y, mapSpriteKey('borron')).setScale(this.borronScale);
    panel.add([glow, this.uniGlow, this.hero, this.uni, this.borron]);
    if (!reducedMotion()) {
      this.tweens.add({ targets: [this.uni, this.uniGlow], y: UNI.y - 8, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: this.borron, y: BORRON.y - 6, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // Mientras tanto, el Borrón sigue comiéndose los números del pueblo.
      this.eating = this.time.addEvent({
        delay: 650,
        loop: true,
        callback: () => {
          const borron = this.borron;
          if (!borron?.active || this.finished || !this.panel) return;
          const from = { x: 20 + ((this.time.now / 7) % 220), y: 150 + ((this.time.now / 13) % 40) };
          const star = this.add.image(from.x, from.y, FX_TEXTURES.star).setScale(1.5).setDepth(2);
          this.tweens.add({ targets: star, x: borron.x, y: borron.y + 10, scale: 0, duration: 800, ease: 'Quad.easeIn', onComplete: () => star.destroy() });
        },
      });
    }
    this.showBossBar();
  }

  /** La vida del Borrón, en HTML y letra clara, arriba del duelo. */
  private showBossBar(): void {
    this.bossBar?.remove();
    const bar = document.createElement('div');
    bar.className = 'cold-boss';
    bar.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'cold-boss-name';
    name.textContent = characterName('borron')[this.progress.locale];
    const track = document.createElement('span');
    track.className = 'cold-boss-track';
    const fill = document.createElement('span');
    fill.className = 'cold-boss-fill';
    track.append(fill);
    const hp = document.createElement('span');
    hp.className = 'cold-boss-hp';
    bar.append(name, track, hp);
    document.getElementById('game')?.append(bar);
    this.bossBar = bar;
    this.setBossHp(COLD_OPEN_BOSS_HP);
  }

  private setBossHp(hp: number, eating = false): void {
    const bar = this.bossBar;
    if (!bar) return;
    const fill = bar.querySelector<HTMLElement>('.cold-boss-fill');
    const label = bar.querySelector<HTMLElement>('.cold-boss-hp');
    if (fill) fill.style.width = `${(hp / COLD_OPEN_BOSS_HP) * 100}%`;
    if (label) label.textContent = `${hp} / ${COLD_OPEN_BOSS_HP}`;
    bar.classList.toggle('cold-boss-eating', eating);
  }

  /** Callbacks del panel: los pone lo que está en pantalla. */
  private onSubmit: (answer: string) => void = () => undefined;
  private onHint: () => void = () => undefined;
  private onAction: (id: string) => void = () => undefined;

  /** Crea el panel del duelo (a la derecha o debajo, como en el combate). */
  private openExercisePanel(): void {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const panel = new ExercisePanel(ui, {
      onAction: (id) => this.onAction(id),
      onSubmit: (answer) => this.onSubmit(answer),
      onHint: () => this.onHint(),
      onNext: () => undefined,
      onOpenSettings: () => undefined,
    });
    panel.setLocale(this.progress.locale);
    panel.setAutoVoice(voiceOn(this.progress));
    this.exercisePanel = panel;
  }

  /** Solo la carta: el niño la toca y sale su cuenta. */
  private pickCard(strike: ColdOpenStrike): Promise<void> {
    return new Promise((resolve) => {
      const panel = this.exercisePanel;
      if (!panel || this.finished) return resolve();
      const locale = this.progress.locale;
      const label = tr(strike.strong ? 'coldOpenBolt' : 'coldOpenSpark', locale);
      this.onAction = () => {
        this.onAction = () => undefined;
        sfx('tap');
        resolve();
      };
      panel.showActions({
        choices: [{ id: 'card0', icon: strike.strong ? '⚡' : '✨', label, big: String(strike.damage), detail: tr('coldOpenPick', locale), face: 'add', aria: `${label}: ${strike.damage}` }],
        plain: true,
      });
    });
  }

  /** Una carta, su cuenta y su chispa. Se resuelve cuando el Borrón ya se la ha comido. */
  private async strike(strike: ColdOpenStrike, exercise: Exercise): Promise<void> {
    await this.pickCard(strike);
    return new Promise((resolve) => {
      const panel = this.exercisePanel;
      if (this.finished || !panel) return resolve();
      let tries = 0;
      let hintLevel: 0 | Hint['level'] = 0;
      let busy = false;
      const locale = this.progress.locale;
      const fire = (): void => {
        busy = true;
        sfx('correct');
        panel.showCasting(tr('coldOpenGood', locale));
        this.time.delayedCall(450, () => this.launch(strike, resolve));
      };
      const hint = (prefix?: string): void => {
        if (busy) return;
        this.helped = true;
        hintLevel = Math.min(3, hintLevel + 1) as Hint['level'];
        const text = getHint(exercise, hintLevel, locale).text;
        panel.showFeedback(prefix ? `${prefix} ${text}` : text, prefix ? 'bad' : 'info');
      };
      this.onHint = () => hint();
      this.onSubmit = (answer) => {
        if (busy || this.finished) return;
        const result = checkAnswer(exercise, answer);
        if (result.status === 'invalid') return panel.showFeedback(tr('invalid', locale), 'info');
        if (result.status === 'correct') {
          this.said.push(coldOpenSaid(exercise.a, exercise.operator, exercise.b));
          return fire();
        }
        tries += 1;
        panel.clearAnswer();
        // Aquí no se puede fallar: a la tercera Uni la hace contigo y la chispa sale igual.
        if (tries >= MAX_TRIES) {
          busy = true;
          this.helped = true;
          this.said.push(coldOpenSaid(exercise.a, exercise.operator, exercise.b));
          panel.showFeedback(`${tr('reveal', locale)} ${exercise.answer}.`, 'info');
          this.time.delayedCall(1400, () => {
            busy = false;
            fire();
          });
          return;
        }
        hint(tr('wrong', locale));
      };
      panel.showExercise(exercise, tr(strike.strong ? 'coldOpenBolt' : 'coldOpenSpark', locale));
    });
  }

  /** La chispa vuela y le da (la muesca se queda)… y el Borrón se come el número y crece. */
  private launch(strike: ColdOpenStrike, resolve: () => void): void {
    const borron = this.borron;
    if (!borron || this.finished) return resolve();
    const locale = this.progress.locale;
    sfx(strike.strong ? 'bolt' : 'spark');
    castSpell(this, { x: HERO.x + 20, y: HERO.y - 30 }, { x: borron.x, y: borron.y }, strike.strong, () => {
      sfx('hit');
      burst(this, borron.x, borron.y, 'spark', strike.strong ? 26 : 16);
      if (!reducedMotion()) this.cameras.main.shake(strike.strong ? 260 : 160, strike.strong ? 0.01 : 0.005);
      borron.setTintFill(0xffffff);
      this.time.delayedCall(90, () => borron.clearTint());
      this.float(borron.x, borron.y - 60, `−${strike.damage}`, strike.strong ? 'big' : 'damage');
      this.hits.push(strike);
      this.setBossHp(coldOpenBossHp(this.hits));
      // Un momento después: ¡ÑAM! Se come el número y se hace más grande. La muesca, no se cura.
      this.time.delayedCall(900, () => {
        if (this.finished) return resolve();
        sfx('enemyHit');
        banner(tr('coldOpenNom', locale), 'streak', 1300);
        this.setBossHp(coldOpenBossHp(this.hits), true);
        this.borronScale *= COLD_OPEN_GROWTH;
        const grow = (): void => {
          this.float(borron.x, borron.y + 50, tr('coldOpenBigger', locale), 'info');
          this.time.delayedCall(700, resolve);
        };
        if (reducedMotion()) {
          borron.setScale(this.borronScale);
          grow();
        } else this.tweens.add({ targets: borron, scale: this.borronScale, duration: 500, ease: 'Back.easeOut', onComplete: grow });
      });
    });
  }

  /** «¡No tenemos escudo!»: el hueco del Escudo, vacío, al lado de la carta. */
  private emptyShield(): void {
    const panel = this.exercisePanel;
    if (!panel) return;
    const locale = this.progress.locale;
    const label = tr('shieldSpell', locale);
    panel.showActions({
      choices: [{ id: 'shield', icon: '🛡️', lid: 'empty', label, detail: tr('coldOpenNoShield', locale), face: 'shield-blue', aria: `${label} (${tr('coldOpenNoShield', locale)})` }],
      intent: { title: tr('coldOpenErase', locale), note: '' },
      plain: true,
    });
    document.querySelectorAll<HTMLButtonElement>('#ui [data-gesture="shield"]').forEach((b) => {
      b.disabled = true;
      b.classList.add('gesture-empty');
    });
  }

  /**
   * El Borrón coge aire y una ola de goma lo borra todo de derecha a
   * izquierda… y la tapa de la abuela Tecla entra girando y la para antes de
   * tocar al niño (¡CLONG!). Las campanas se van con el Borrón.
   */
  private eraseEverything(): Promise<void> {
    return new Promise((resolve) => {
      const borron = this.borron;
      const panel = this.panel;
      if (!borron || !panel || this.finished) return resolve();
      const locale = this.progress.locale;
      this.eating?.remove();
      // El panel HTML se va antes del gomazo: si no, la goma pasaría por debajo (Lucía).
      this.bossBar?.remove();
      this.bossBar = undefined;
      this.exercisePanel?.destroy();
      this.exercisePanel = undefined;
      if (this.uni) this.tweens.add({ targets: this.uniGlow ? [this.uni, this.uniGlow] : [this.uni], x: HERO.x + 30, y: HERO.y - 44, duration: 300 });
      const lid = this.add.image(this.view.x - 30, HERO.y - 30, ENTRY_TEXTURES.lid).setScale(3).setDepth(30);
      panel.add(lid);
      const stopAt = HERO.x + 62;
      const clong = (): void => {
        sfx('hit');
        this.float(stopAt, HERO.y - 70, tr('coldOpenClong', locale), 'big');
        burst(this, stopAt, HERO.y - 30, 'puff', 18);
      };
      if (reducedMotion()) {
        lid.setPosition(stopAt, HERO.y - 30);
        clong();
        this.stealBells(this.borronScale);
        this.time.delayedCall(1200, resolve);
        return;
      }
      sfx('door');
      this.tweens.add({
        targets: borron,
        scale: this.borronScale * 1.2,
        duration: 600,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.cameras.main.shake(600, 0.012);
          // La ola de goma: una cortina gris que barre de derecha a izquierda soltando virutas.
          const right = this.view.x + this.view.width;
          const wave = this.add.rectangle(right, this.view.y - 2, this.view.width + 80, this.view.height + 4, 0xe9e5df, 1).setOrigin(0).setDepth(25);
          panel.add(wave);
          const crumbs = this.time.addEvent({ delay: 70, repeat: 10, callback: () => burst(this, wave.x, 40 + ((this.time.now / 3) % 200), 'puff', 6) });
          this.tweens.add({ targets: wave, x: stopAt + 14, duration: 1200, ease: 'Sine.easeIn' });
          // La tapa llega girando desde la izquierda y para la ola justo delante del niño.
          this.tweens.add({
            targets: lid,
            x: stopAt,
            angle: 720,
            duration: 600,
            delay: 620,
            ease: 'Quad.easeOut',
            onComplete: () => {
              crumbs.remove();
              clong();
              this.tweens.killTweensOf(wave);
              this.tweens.add({ targets: wave, alpha: 0, duration: 700, delay: 300, onComplete: () => wave.destroy() });
              this.time.delayedCall(500, () => this.stealBells(this.borronScale));
              this.time.delayedCall(1700, resolve);
            },
          });
        },
      });
    });
  }
}
