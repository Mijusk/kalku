import Phaser from 'phaser';
import { coldOpenDuel, currentStep } from '@kalku/content';
import { playMusic, sfx } from '../audio/sound';
import { buildingTexture, mapSpriteKey } from '../art/textures';
import { applyStoryEvent, playScenes } from '../storyFlow';
import { burst, castSpell, drawBattleBackground, ensureFxTextures } from './battleFx';
import { ensureEntryTextures, ENTRY_TEXTURES, paintLid } from './entryArt';
import { dialogReserve, fitGameView, stageView } from './battleLayout';
import { worldGameSize } from './worldViewport';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import {
  checkAnswer,
  directExercise,
  getHint,
  isPlacementDone,
  nextPlacementSkill,
  placementLengthFor,
  placementStartFor,
  randomSeed,
  recordPlacement,
  startPlacement,
  type Exercise,
  type Hint,
  type PlacementAnswer,
  type PlacementState,
} from '@kalku/exercises';
import { tr, type StringKey } from '../i18n';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { closePlacement } from '../placementRest';
import { TECLA_COUNTS } from '../placementRestData';
import { exerciseView } from '../sync';
import { ExercisePanel } from '../ui/ExercisePanel';
import { SettingsPanel } from '../ui/SettingsPanel';
import { floatText, reducedMotion } from '../ui/fx';
import { voiceOn } from '../ownPace';

/**
 * Intentos antes de hacerla juntos (debate del entrenamiento, 14 dic): al
 * primer fallo, la pista; al segundo, Tecla (o Uni en Brote) la hace contigo.
 * Para el nivel solo cuenta el primero, y un tercero solo alarga el mal rato.
 */
const MAX_TRIES = 2;

/** Dónde está cada cosa en la plaza (escenario de 480 × 270; se ve de x ≈ 75 a 405, el resto queda tras el panel). */
const HERO = { x: 140, y: 198 } as const;
const UNI = { x: 100, y: 150 } as const;
const TECLA = { x: 360, y: 192 } as const;
/** La tapa, en alto en las manos de Tecla; tras el 2.º golpe, en las del niño. */
const LID_TECLA = { x: 300, y: 128 } as const;
const LID_HERO = { x: 188, y: 148 } as const;
const LID_R = 30;
/** Las tres cosas pequeñas de la plaza a las que vuelve el color (Lucía): el árbol, la fuente, las flores. */
const SPOTS = [
  { x: 246, y: 138 },
  { x: 246, y: 216 },
  { x: 318, y: 238 },
] as const;
const TOWER = { x: 378, y: 96 } as const;
/** En el móvil en vertical la cámara se acerca a la plaza (lo de los lados es relleno). */
const PORTRAIT_ZOOM = 1.4;
const FOCUS = { x: 240, y: 168 } as const;
/** El verde del suelo ya en gris. */
const PLAZA_GROUND = 0x7a8775;
/** El fondo es más grande que el escenario, para llenar la pantalla de cualquier forma. */
const BG_PAD = { x: 400, y: 500 } as const;

interface View {
  zoom: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Question {
  exercise: Exercise;
  seed: number;
  given: number | undefined;
  tries: number;
  hintLevel: 0 | Hint['level'];
}

/**
 * Entrenamiento con la abuela Tecla, justo después del prólogo (debate del
 * 14 dic 2026, acta en debate-entrada/entrenamiento/). En la plaza gris,
 * tres cuentas: cada una es una chispa a la tapa de Tecla (¡CLONG!), un
 * tercio de la tapa se pinta de azul y una cosa de la plaza recupera el
 * color. Tras la 2.ª, Tecla te pasa la tapa («¡Ahora tú!») y el último golpe
 * es tuyo; la tapa ya es tu Escudo. Sin título, sin contador, sin «Saltar»
 * ni pantalla de resultado: nunca se dice «prueba» ni «nivel».
 *
 * Por dentro es la escalera de nivel de siempre (#36): con Tecla se hacen 3
 * y el resto sigue a escondidas en la primera carta de los primeros combates
 * (`placementRest.ts`). Fallar no quita nada, no hay tiempo.
 */
export class PlacementScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private answers: PlacementAnswer[] = [];
  private panel!: ExercisePanel;
  private state!: PlacementState;
  private question: Question | undefined;
  private busy = false;
  private finished = false;
  /** Dónde empezó la escalera (se manda al servidor para repetirla igual). */
  private start = 0;
  /** Golpes dados con Tecla (aciertos o hechos juntos: la tapa se pinta igual). */
  private strikes = 0;
  private lid!: Phaser.GameObjects.Container;
  private lidPaint!: Phaser.GameObjects.Graphics;
  private hero!: Phaser.GameObjects.Image;
  private tecla!: Phaser.GameObjects.Image;
  private spots: { img: Phaser.GameObjects.Image; fx: Phaser.FX.ColorMatrix | undefined }[] = [];
  private settingsOpen = false;
  private view: View = { zoom: 1, x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT };

  constructor() {
    super('placement');
  }

  private get young(): boolean {
    return !coldOpenDuel(this.progress.band);
  }

  create(): void {
    this.progress = loadProgress();
    this.answers = [];
    this.start = placementStartFor(this.progress.grade);
    // 6 en Brote y 8 en Aventura (9 en 4.º); 3 aquí y el resto en los primeros combates.
    // Las de aquí, siempre directas («2 + 5 = ▢»); los huecos y los problemas salen luego, en los combates (Luis, 23 dic).
    this.state = startPlacement(this.start, placementLengthFor(this.progress.grade), TECLA_COUNTS);
    this.question = undefined;
    this.busy = false;
    this.finished = false;
    this.strikes = 0;
    this.spots = [];
    applySettings(this.progress.settings);
    ensureFxTextures(this);
    ensureEntryTextures(this);
    this.plaza();
    // Como el prólogo: el juego toma la forma de su hueco y el fondo llena lo que sobra (sin bandas en vertical).
    fitGameView(this, document.getElementById('game'), (size) => this.fitView(size), (w, h) => (w < h ? worldGameSize(w, h) : { width: Math.round((w / h) * GAME_HEIGHT), height: GAME_HEIGHT }));
    playMusic('story');
    const inStory = currentStep(this.progress.story)?.kind === 'training';

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.panel = new ExercisePanel(ui, {
      onAction: () => undefined,
      onSubmit: (answer) => this.submit(answer),
      onHint: () => this.showNextHint(),
      onNext: () => this.leave(),
      onOpenSettings: () => this.openSettings(),
    });
    this.panel.setLocale(this.progress.locale);
    this.panel.setAutoVoice(voiceOn(this.progress));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.panel.destroy());
    if (inStory) void playScenes(['tecla-training']).then(() => this.askNext());
    else this.askNext();
  }

  // ── La plaza ─────────────────────────────────────────────────────────

  /** La plaza del pueblo como quedó tras el borrado: en gris, salvo el niño, Uni, Tecla y su tapa. */
  private plaza(): void {
    const bgKey = 'placement-plaza';
    const bgW = GAME_WIDTH + BG_PAD.x * 2;
    const bgH = GAME_HEIGHT + BG_PAD.y * 2;
    if (!this.textures.exists(bgKey)) {
      const g = drawBattleBackground(this, bgW, bgH, 'day', 150 + BG_PAD.y);
      g.generateTexture(bgKey, bgW, bgH);
      g.destroy();
    }
    const bg = this.add.image(-BG_PAD.x, -BG_PAD.y, bgKey).setOrigin(0).setDepth(-10);
    greyOut(bg, 0.85);
    // El filtro de gris recorta los dibujos más grandes que la pantalla: en el móvil girado quedaba una banda oscura
    // debajo del suelo. Detrás va el mismo gris del suelo (23 dic).
    this.cameras.main.setBackgroundColor(PLAZA_GROUND);
    // Al fondo, lo que se llevó el Borrón: las casas de Mía y de Bruno y la torre sin campanas. Siguen grises: son la misión.
    greyOut(this.add.image(110, 118, buildingTexture(this, { kind: 'house', width: 3, height: 2 })).setScale(1.3), 1);
    greyOut(this.add.image(196, 118, buildingTexture(this, { kind: 'shop', width: 3, height: 2 })).setScale(1.3), 1);
    greyOut(this.add.image(TOWER.x, TOWER.y, ENTRY_TEXTURES.tower).setScale(1.2), 1);
    ensureSpotTextures(this);
    SPOT_KEYS.forEach((key, i) => {
      const at = SPOTS[i] ?? SPOTS[0];
      const img = this.add.image(at.x, at.y, key).setScale(2);
      this.spots.push({ img, fx: greyOut(img, 1) });
    });
    this.hero = this.add.image(HERO.x, HERO.y, 'hero', 0).setScale(4);
    const uni = this.add.image(UNI.x, UNI.y, mapSpriteKey('uni')).setScale(3);
    this.tecla = this.add.image(TECLA.x, TECLA.y, mapSpriteKey('tecla')).setScale(4).setFlipX(true);
    // La tapa de olla de Tecla, en alto como un gong: tres tercios grises que se pintan de azul.
    this.lidPaint = this.add.graphics();
    this.lid = this.add.container(LID_TECLA.x, LID_TECLA.y, [this.lidPaint]);
    this.paintLid();
    if (!reducedMotion()) {
      this.tweens.add({ targets: uni, y: UNI.y - 6, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: this.lid, y: LID_TECLA.y - 3, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  private paintLid(): void {
    this.lidPaint.clear();
    paintLid(this.lidPaint, 0, 0, LID_R, Math.min(this.strikes, TECLA_COUNTS), TECLA_COUNTS);
  }

  /** Texto que salta desde un punto de la plaza (lo pasa a coordenadas del juego). */
  private float(x: number, y: number, key: StringKey, kind: Parameters<typeof floatText>[3] = 'info'): void {
    floatText((x - this.view.x) * this.view.zoom, (y - this.view.y) * this.view.zoom, tr(key, this.progress.locale), kind, this.scale.width);
  }

  /** Qué parte de la plaza se ve: todo el ancho en horizontal; de cerca en vertical. */
  private fitView(size: { width: number; height: number }): void {
    const base = stageView(size, dialogReserve(size));
    let view: View = base;
    if (size.height > size.width && base.height > GAME_HEIGHT * 1.3) {
      const width = base.width / PORTRAIT_ZOOM;
      const height = base.height / PORTRAIT_ZOOM;
      view = { zoom: base.zoom * PORTRAIT_ZOOM, x: FOCUS.x - width / 2, y: FOCUS.y - height * 0.55, width, height };
    }
    this.view = view;
    const camera = this.cameras.main;
    camera.setZoom(view.zoom);
    camera.centerOn(view.x + view.width / 2, view.y + view.height / 2);
  }

  // ── Las cuentas ──────────────────────────────────────────────────────

  private askNext(): void {
    if (this.finished) return;
    const skill = this.strikes < TECLA_COUNTS ? nextPlacementSkill(this.state) : undefined;
    if (!skill) return this.finish();
    const { exercise, seed } = directExercise(skill, randomSeed);
    this.question = { exercise, seed, given: undefined, tries: 0, hintLevel: 0 };
    this.busy = false;
    this.panel.showExercise(exercise);
  }

  private openSettings(): void {
    const ui = document.getElementById('ui');
    if (!ui || this.settingsOpen || this.busy) return;
    this.settingsOpen = true;
    new SettingsPanel(ui, this.progress, {
      onChange: () => {
        applySettings(this.progress.settings);
        saveProgress(this.progress);
        this.panel.setLocale(this.progress.locale);
        this.panel.setAutoVoice(voiceOn(this.progress));
      },
      onClose: () => {
        this.settingsOpen = false;
        // Mismo ejercicio, con el idioma nuevo.
        if (this.question && !this.busy) this.panel.showExercise(this.question.exercise);
      },
      onDeleted: () => {
        this.settingsOpen = false;
        this.scene.start('nickname');
      },
    }, { inBattle: true });
  }

  private submit(answer: string): void {
    const q = this.question;
    if (!q || this.busy) return;
    const locale = this.progress.locale;
    const result = checkAnswer(q.exercise, answer);
    if (result.status === 'invalid') {
      this.panel.showFeedback(tr('invalid', locale), 'info');
      return;
    }
    q.given = result.value;
    if (result.status === 'correct') return this.record(q.tries === 0 && q.hintLevel === 0, false);
    q.tries += 1;
    this.panel.clearAnswer();
    // La tapa hace «tonc»: ni rojo ni burla (Elena).
    sfx('tap');
    this.float(this.lid.x, this.lid.y - LID_R - 6, 'trainTonk');
    if (!reducedMotion()) this.tweens.add({ targets: this.lid, angle: { from: -6, to: 6 }, duration: 80, yoyo: true, repeat: 1, onComplete: () => this.lid.setAngle(0) });
    if (q.tries >= MAX_TRIES) {
      // Juntos: se enseña la respuesta, la chispa sale de los dos y el tercio se pinta igual.
      this.panel.showCasting(`${tr(this.young ? 'trainTogetherYoung' : 'trainTogether', locale)} ${tr('reveal', locale)} ${q.exercise.answer}.`, 'info');
      return this.record(false, true);
    }
    this.showNextHint(tr(this.young ? 'trainMissYoung' : 'trainMiss', locale));
  }

  private showNextHint(prefix?: string): void {
    const q = this.question;
    if (!q || this.busy) return;
    q.hintLevel = Math.min(3, q.hintLevel + 1) as Hint['level'];
    const hint = getHint(q.exercise, q.hintLevel, this.progress.locale).text;
    this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, 'info');
  }

  /** `firstTry`: cuenta como acierto para la escalera (a la primera, sin pista). */
  private record(firstTry: boolean, together: boolean): void {
    this.busy = true;
    const q = this.question;
    if (q?.given !== undefined) {
      this.answers.push({
        skill: q.exercise.skill,
        seed: String(q.seed),
        given: q.given,
        exercise: exerciseView(q.exercise),
        helped: q.tries > 0 || q.hintLevel > 0,
        hintsUsed: q.hintLevel,
      });
    }
    this.state = recordPlacement(this.state, firstTry);
    this.strikes += 1;
    const strike = this.strikes;
    if (!together) this.panel.showCasting(tr(strike === 1 ? (this.young ? 'trainHit1Young' : 'trainHit1') : strike === 2 ? 'trainHit2' : this.young ? 'trainHit3Young' : 'coldOpenClong', this.progress.locale));
    void this.strike(strike, together).then(() => {
      if (strike === 2 && this.strikes < TECLA_COUNTS) return this.passLid().then(() => this.askNext());
      return this.askNext();
    });
  }

  /** El golpe: la chispa (estrella en Brote) vuela a la tapa, ¡CLONG!, se pinta un tercio y una cosa de la plaza recupera el color. */
  private strike(n: number, together: boolean): Promise<void> {
    return new Promise((resolve) => {
      const target = { x: this.lid.x, y: this.lid.y };
      const land = (): void => {
        sfx(n >= TECLA_COUNTS ? 'rescue' : 'hit');
        this.paintLid();
        burst(this, target.x, target.y, 'star', 10 + n * 4);
        // El ¡CLONG! crece con cada golpe (Álex, Lucía): la única «racha» que se ve.
        if (!reducedMotion()) this.tweens.add({ targets: this.lid, scale: { from: 1 + n * 0.12, to: 1 }, duration: 320, ease: 'Back.easeOut' });
        this.float(target.x, target.y - LID_R - 10, 'coldOpenClong', n >= TECLA_COUNTS ? 'big' : 'heal');
        this.colourSpot(n - 1, target);
        this.time.delayedCall(this.young ? 1500 : 1200, resolve);
      };
      if (n >= TECLA_COUNTS && !together) {
        // El último lo das tú, con la tapa en las manos: un golpe de tapa, sin chispa que viaje.
        sfx('spark');
        if (reducedMotion()) return land();
        this.tweens.add({ targets: this.hero, y: HERO.y - 10, duration: 140, yoyo: true, onComplete: land });
        return;
      }
      sfx('spark');
      const from = { x: HERO.x + 14, y: HERO.y - 24 };
      castSpell(this, from, target, n >= TECLA_COUNTS, land);
      // Juntos: también sale una chispa de Tecla (o de Uni en Brote, que está al lado).
      if (together) castSpell(this, this.young ? { x: UNI.x, y: UNI.y } : { x: TECLA.x - 10, y: TECLA.y - 30 }, target, false, () => undefined);
    });
  }

  /** Un anillo azul sale de la tapa y devuelve el color a una cosa pequeña de la plaza. */
  private colourSpot(i: number, from: { x: number; y: number }): void {
    const spot = this.spots[i];
    if (!spot) return;
    const done = (): void => {
      if (spot.fx) spot.fx.grayscale(0);
      else spot.img.clearTint();
      burst(this, spot.img.x, spot.img.y, 'spark', 8);
    };
    if (reducedMotion()) return done();
    const ring = this.add.circle(from.x, from.y, LID_R, 0x3b7dd8, 0).setStrokeStyle(3, 0x8cc0ff);
    this.tweens.add({ targets: ring, x: spot.img.x, y: spot.img.y, scale: 0.5, alpha: { from: 1, to: 0.2 }, duration: 380, ease: 'Sine.easeIn', onComplete: () => ring.destroy() });
    const fx = spot.fx;
    this.tweens.addCounter({
      from: 1,
      to: 0,
      delay: 340,
      duration: 420,
      onUpdate: (t) => fx?.grayscale(t.getValue() ?? 0),
      onComplete: done,
    });
  }

  /** Tras el 2.º golpe Tecla te pasa la tapa: «¡Ahora tú!». */
  private passLid(): Promise<void> {
    return new Promise((resolve) => {
      this.float(TECLA.x, TECLA.y - 70, 'trainHit2', 'big');
      this.tweens.killTweensOf(this.lid);
      if (reducedMotion()) {
        this.lid.setPosition(LID_HERO.x, LID_HERO.y);
        return void this.time.delayedCall(500, resolve);
      }
      this.tweens.add({ targets: this.lid, x: LID_HERO.x, y: LID_HERO.y, angle: 360, duration: 650, ease: 'Sine.easeInOut', onComplete: () => this.time.delayedCall(250, resolve) });
    });
  }

  // ── El final ─────────────────────────────────────────────────────────

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    this.progress = loadProgress();
    this.progress.placementDone = true;
    // El resto de la escalera, en los primeros combates; si ya está claro, se cierra aquí.
    this.progress.placementRest = { state: this.state, answers: this.answers, start: this.start };
    if (isPlacementDone(this.state)) closePlacement(this.progress);
    saveProgress(this.progress);
    // Tecla se sienta, agotada; a lo lejos, el Borrón con las campanas (Lucía, Marc). Como mucho 3 s.
    if (reducedMotion()) return this.leave();
    this.tweens.add({ targets: this.tecla, y: TECLA.y + 8, scaleY: 3.7, duration: 400, ease: 'Sine.easeOut' });
    const borron = this.add.image(TOWER.x - 6, TOWER.y - 70, mapSpriteKey('borron')).setScale(1.4).setTint(0x3a3550).setAlpha(0);
    const bells = [-10, 0, 10].map((dx) => this.add.image(TOWER.x - 6 + dx, TOWER.y - 46, ENTRY_TEXTURES.bell).setAlpha(0));
    this.tweens.add({ targets: [borron, ...bells], alpha: 0.9, duration: 500, delay: 500 });
    this.tweens.add({ targets: [borron, ...bells], x: '+=40', y: '-=20', alpha: 0, duration: 900, delay: 1500, ease: 'Sine.easeIn' });
    sfx('bells');
    this.time.delayedCall(2500, () => this.leave());
  }

  private leave(): void {
    // En la historia: Tecla te da el Escudo, Uni señala las campanas y empieza el primer rescate.
    const outcome = applyStoryEvent({ type: 'trained' });
    if (outcome.scenes.length > 0) void playScenes(outcome.scenes).then(() => this.scene.start('world'));
    else this.scene.start('world');
  }
}

/** Pone algo en gris (o casi): con el filtro de color si lo hay, si no con un tinte. */
function greyOut(img: Phaser.GameObjects.Image, amount: number): Phaser.FX.ColorMatrix | undefined {
  const fx = img.preFX?.addColorMatrix();
  if (fx) fx.grayscale(amount);
  else img.setTint(0x9aa0ad);
  return fx;
}

const SPOT_KEYS = ['placement-tree', 'placement-fountain', 'placement-flowers'] as const;
const INK = 0x1d1a2b;

/** Las tres cosas pequeñas de la plaza, dibujadas por código (luz arriba a la izquierda, contorno oscuro). */
function ensureSpotTextures(scene: Phaser.Scene): void {
  const make = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void): void => {
    if (scene.textures.exists(key)) return;
    const g = scene.make.graphics({}, false);
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };
  // Árbol (16 × 22): copa redonda verde y tronco.
  make(SPOT_KEYS[0], 16, 22, (g) => {
    g.fillStyle(INK).fillRect(6, 14, 4, 8).fillRect(2, 1, 12, 14).fillRect(0, 4, 16, 8);
    g.fillStyle(0x7a4a2a).fillRect(7, 14, 2, 7);
    g.fillStyle(0x3f9a4a).fillRect(3, 2, 10, 12).fillRect(1, 5, 14, 6);
    g.fillStyle(0x7fcf6a).fillRect(4, 3, 4, 3).fillRect(2, 6, 3, 2);
    g.fillStyle(0x2c6e35).fillRect(10, 9, 4, 3);
  });
  // Fuente (20 × 14): pila de piedra con agua azul y un chorrito.
  make(SPOT_KEYS[1], 20, 14, (g) => {
    g.fillStyle(INK).fillRect(0, 6, 20, 8).fillRect(8, 0, 4, 7);
    g.fillStyle(0xb8b0a0).fillRect(1, 7, 18, 6);
    g.fillStyle(0x4fa3e0).fillRect(2, 7, 16, 2);
    g.fillStyle(0x9fd8f7).fillRect(9, 1, 2, 6).fillRect(3, 7, 4, 1);
    g.fillStyle(0x8a8272).fillRect(1, 11, 18, 2);
  });
  // Flores (18 × 8): un macizo de flores rojas, amarillas y lilas.
  make(SPOT_KEYS[2], 18, 8, (g) => {
    g.fillStyle(0x3f8a3a).fillRect(0, 5, 18, 3);
    const flower = (x: number, c: number): void => {
      g.fillStyle(INK).fillRect(x - 1, 0, 5, 5);
      g.fillStyle(c).fillRect(x, 1, 3, 3);
      g.fillStyle(0xfff3b0).fillRect(x + 1, 2, 1, 1);
    };
    flower(1, 0xe0503c);
    flower(7, 0xf4c542);
    flower(13, 0xa36fd6);
  });
}
