import Phaser from 'phaser';
import {
  coldOpenCounts,
  coldOpenDuel,
  coldOpenPraise,
  coldOpenSaid,
  coldOpenStrikes,
  COLD_OPEN_HOUSES,
  CREATURES,
  type ColdOpenHouse,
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
import { withIcon } from '../ui/icons';
import { expectAnswer } from '../testHook';
import { burst, castSpell, drawBattleBackground, ensureFxTextures, FX_TEXTURES } from './battleFx';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import { dialogReserve, fitGameView, stageView } from './battleLayout';
import { ensureEntryTextures, ENTRY_TEXTURES } from './entryArt';
import { worldGameSize } from './worldViewport';

/** Lo que se ve del escenario de 480 × 270 (ver `stageView`). */
type View = ReturnType<typeof stageView>;

/** El horizonte del pueblo en el escenario de 480 × 270. */
const HORIZON = Math.round(GAME_HEIGHT * 0.58);

/** Intentos por cuenta antes de enseñar la respuesta (la chispa sale igual: aquí no se puede fallar). */
const MAX_TRIES = 3;

/** Dónde está cada uno en el primer minuto (coordenadas del escenario). */
const HERO = { x: 64, y: 214 };
const UNI = { x: 108, y: 176 };
/** Tu casa, las tres casas del pueblo (x) y la torre del reloj. */
const HOME = { x: 40 };
const HOUSES: Readonly<Record<ColdOpenHouse, number>> = { mia: 178, bruno: 272, tower: 400 };
const HOUSE_Y = 150;
const TOWER_Y = 112;
/** Donde se ponen a salvo los vecinos con su cubo: al lado del niño, donde la ola no llega. */
const SAFE: Readonly<Record<ColdOpenHouse, { x: number; y: number }>> = { mia: { x: 20, y: 242 }, bruno: { x: 106, y: 244 }, tower: { x: 26, y: 186 } };
/** Donde la tapa de Tecla para la ola: en tu puerta. */
const STOP_AT = 134;
/** En vertical: cuánto se acerca la cámara y a qué altura mira (la calle). */
/** Dónde se pegan las estrellitas de tus chispas en el Borrón (escala 3), arriba a la derecha. */
const MARK_SPOTS = [
  { dx: 24, dy: -24 },
  { dx: 32, dy: -12 },
  { dx: 14, dy: -32 },
  { dx: 34, dy: 1 },
] as const;
const PORTRAIT_ZOOM = 1.35;
/** Los colores de la ola de goma: el gris del Borrón, su tramado y el contorno. */
const WAVE = { fill: 0x9a98a6, dither: 0x7e7c8a, outline: 0x4a4858 } as const;
/** Lo más a la izquierda que no puede quedar fuera al acercar la cámara: los vecinos a salvo con su cubo. */
const FOCUS_LEFT = 6;
const FOCUS_Y = 170;
const STAGE_HEIGHT = GAME_HEIGHT;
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
  /** Lo que se vería sin acercar la cámara (para pintar los fondos enteros). */
  private baseView: View = { zoom: 1, x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT };
  /** Hacia dónde mira la cámara en vertical (`undefined`: todo el escenario). */
  private focusX: number | undefined;
  /** Lo que tiene que caber entero al acercar la cámara (de `left` a `right`, en x del escenario). */
  private focusSpan: { left: number; right: number } | undefined;
  /** El fondo de cada viñeta y cómo se pinta (para repintarlo si cambia la pantalla). */
  private readonly backdrops = new Map<Phaser.GameObjects.Container, { g: Phaser.GameObjects.Graphics; paint: (view: View) => Phaser.GameObjects.Graphics }>();
  private borron: Phaser.GameObjects.Image | undefined;
  private hero: Phaser.GameObjects.Image | undefined;
  private uni: Phaser.GameObjects.Image | undefined;
  private uniGlow: Phaser.GameObjects.Arc | undefined;
  private exercisePanel: ExercisePanel | undefined;
  private finished = false;
  /** Si en alguna de las dos cuentas hizo falta pista o ayuda: Tecla lo dice con verdad. */
  private helped = false;
  /** Lo que hizo el niño en las dos cuentas («7 + 5» o las estrellas), para recordarlo al ganar al Borrón. */
  private said: string[] = [];
  /** La última cuenta resuelta («1 + 18 = 19»): se queda en el panel mientras sale quién se ha salvado. */
  private solved: string | undefined;
  /** Las casas del primer minuto: el dibujo, su ventana encendida y dónde están. */
  private readonly houses = new Map<ColdOpenHouse, { img: Phaser.GameObjects.Image; light: Phaser.GameObjects.Rectangle; x: number; y: number }>();
  private bells: Phaser.GameObjects.Image[] = [];
  private owl: Phaser.GameObjects.Image | undefined;
  private owlAwake = false;
  private zzz: Phaser.Time.TimerEvent | undefined;
  /** Las muescas amarillas del Borrón (una por chispa), que le siguen. */
  private readonly marks: { mark: Phaser.GameObjects.Star; dx: number; dy: number }[] = [];
  /** Los vecinos ya a salvo con su cubo (para chocar los cubos). */
  private readonly neighbours: Phaser.GameObjects.Image[] = [];
  /** La amenaza en bucle mientras el niño piensa. */
  private threat: Phaser.Tweens.Tween[] = [];
  private threatBase: { scale: number; house: { img: Phaser.GameObjects.Image; light: Phaser.GameObjects.Rectangle; x: number } } | undefined;

  constructor() {
    super('prologue');
  }

  create(): void {
    this.progress = loadProgress();
    this.finished = false;
    this.helped = false;
    this.said = [];
    this.marks.length = 0;
    this.neighbours.length = 0;
    this.threat = [];
    this.threatBase = undefined;
    this.owlAwake = false;
    applySettings(this.progress.settings);
    document.getElementById('ui')?.replaceChildren();
    ensureFxTextures(this);
    ensureEntryTextures(this);
    playMusic('story');
    this.grey = this.cameras.main.postFX?.addColorMatrix();
    this.backdrops.clear();
    // El escenario es de 480 × 270; el juego toma la forma de la pantalla y el fondo llena lo que sobra (#265).
    fitGameView(this, document.getElementById('game'), (size) => this.fitView(size), (w, h) => (w < h ? worldGameSize(w, h) : { width: Math.round((w / h) * GAME_HEIGHT), height: GAME_HEIGHT }));
    // Sin «Saltar»: la entrada es corta y es lo que engancha (Luis, 14 dic).
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.zzz?.remove();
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
    this.swapPanel((panel) => this.street(panel));
    if (this.young) await this.youngSiege();
    else await this.olderSiege();
    if (this.finished) return;
    // Tecla se presenta en el elogio y pide que vayan a verla; la frase de las campanas, tras el primer rescate.
    if (!(await this.say(coldOpenPraise(this.helped)))) return;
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
      progress.coldOpen = { said: this.said.slice(0, 2), helped: this.helped };
      saveProgress(progress);
    }
    applyStoryEvent({ type: 'prologueSeen' });
    void goToStory(this);
  }

  // ── Escenario ────────────────────────────────────────────────────────

  /** La cámara enseña todo el ancho del escenario y el fondo de la viñeta de ahora se repinta para llenar la pantalla. */
  private fitView(size: { width: number; height: number }): void {
    this.baseView = stageView(size, dialogReserve(size));
    this.applyView(false);
    const panel = this.panel;
    const entry = panel ? this.backdrops.get(panel) : undefined;
    if (!panel || !entry) return;
    entry.g.destroy();
    entry.g = entry.paint(this.baseView);
    panel.addAt(entry.g, 0);
  }

  /**
   * En el móvil en vertical el pueblo entero se ve muy pequeño: la cámara se
   * acerca y sigue la casa que toca, con el niño a la vista (Lucía). En
   * horizontal se ve todo a la vez.
   */
  private applyView(smooth: boolean): void {
    const base = this.baseView;
    const camera = this.cameras.main;
    // Por la forma de la pantalla (no por el alto que se ve: en el móvil girado el hueco del globo lo agranda).
    const portrait = this.scale.height > this.scale.width && base.height > STAGE_HEIGHT * 1.3;
    let view: View = base;
    if (portrait && this.focusX !== undefined) {
      // Se acerca lo justo para que quepa todo lo que importa: el niño, los vecinos a salvo
      // y la casa (en la torre, antes el niño se salía por la izquierda).
      const span = this.focusSpan;
      const k = span ? Math.max(1, Math.min(PORTRAIT_ZOOM, base.width / (span.right - span.left))) : PORTRAIT_ZOOM;
      const width = base.width / k;
      const height = base.height / k;
      const wanted = span ? Math.min(Math.max(this.focusX, span.right - width / 2), span.left + width / 2) : this.focusX;
      const cx = Math.min(Math.max(wanted, width / 2), GAME_WIDTH - width / 2);
      const cy = Math.min(Math.max(FOCUS_Y, base.y + height / 2), base.y + base.height - height / 2);
      view = { zoom: base.zoom * k, x: cx - width / 2, y: cy - height / 2, width, height };
    }
    this.view = view;
    const cx = view.x + view.width / 2;
    const cy = view.y + view.height / 2;
    if (smooth && !reducedMotion()) {
      camera.pan(cx, cy, 700, 'Sine.easeInOut', true);
      camera.zoomTo(view.zoom, 700, 'Sine.easeInOut', true);
    } else {
      // Un acercamiento suave que aún iba de camino (focus justo antes del gran borrado) volvía
      // a dejar el zoom viejo al irse el panel de la derecha: escenario pequeño con bandas oscuras
      // en el móvil girado (revisión de los 3 primeros minutos, 17 dic 2026).
      camera.panEffect.reset();
      camera.zoomEffect.reset();
      camera.setZoom(view.zoom);
      camera.centerOn(cx, cy);
    }
  }

  /** La cámara mira hacia `x` (solo cambia algo en vertical). */
  private focus(x: number | undefined, span?: { left: number; right: number }): void {
    this.focusX = x;
    this.focusSpan = span;
    this.applyView(true);
  }

  /** Lo que mira la cámara para cada casa: entre el niño y la casa. */
  private focusOn(id: ColdOpenHouse): void {
    const right = HOUSES[id] + (id === 'tower' ? 34 : 30);
    this.focus((HERO.x + HOUSES[id]) / 2 + (id === 'tower' ? 40 : 20), { left: FOCUS_LEFT, right });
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
    const g = paint(this.baseView);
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

  /** Aventura, viñeta 3: de noche, delante de casa; el niño sale en pijama. */
  private doorstep(panel: Phaser.GameObjects.Container): void {
    this.night(panel);
    const house = this.add.image(GAME_WIDTH / 2 - 40, 150, buildingTexture(this, { kind: 'house', width: 3, height: 2 })).setScale(3).setTint(0x8890b0);
    const light = this.add.rectangle(GAME_WIDTH / 2 - 40, 170, 18, 22, 0xffd84a, 0.9);
    // En color hasta el salpicón de goma (Marc): luego Uni pregunta «¿cómo eras?».
    const hero = this.heroAt(GAME_WIDTH / 2 - 40, 222, 3, false);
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

  // ── El pueblo y sus tres casas ───────────────────────────────────────

  /**
   * La calle del primer minuto: tu casa a la izquierda (con el niño en la
   * puerta y Uni), la panadería de Mía, la casa de Bruno y la torre del reloj
   * con sus campanas y el campanero dormido. El Borrón flota encima.
   */
  private street(panel: Phaser.GameObjects.Container): void {
    if (this.young) this.backdrop(panel, this.townBackdrop('dusk'));
    else this.night(panel);
    const night = !this.young;
    const tint = night ? 0x8890b0 : 0xffffff;
    const home = this.add.image(HOME.x, HOUSE_Y, buildingTexture(this, { kind: 'house', width: 3, height: 2 })).setScale(1.6).setTint(tint);
    panel.add(home);
    this.houses.clear();
    const add = (id: ColdOpenHouse, img: Phaser.GameObjects.Image, light: { x: number; y: number; w: number; h: number }): void => {
      const glow = this.add.rectangle(light.x, light.y, light.w, light.h, 0xffd84a, night ? 0.95 : 0.75);
      panel.add([img, glow]);
      this.houses.set(id, { img, light: glow, x: img.x, y: img.y });
    };
    add('mia', this.add.image(HOUSES.mia, HOUSE_Y, buildingTexture(this, { kind: 'house', width: 3, height: 2 })).setScale(1.6).setTint(tint), { x: HOUSES.mia, y: HOUSE_Y + 8, w: 10, h: 9 });
    add('bruno', this.add.image(HOUSES.bruno, HOUSE_Y, buildingTexture(this, { kind: 'shop', width: 3, height: 2 })).setScale(1.6).setTint(tint), { x: HOUSES.bruno, y: HOUSE_Y + 8, w: 10, h: 9 });
    const tower = this.add.image(HOUSES.tower, TOWER_Y, ENTRY_TEXTURES.tower).setScale(1.5).setTint(night ? 0xa8b0cc : 0xffffff);
    add('tower', tower, { x: HOUSES.tower, y: TOWER_Y + 33, w: 15, h: 18 });
    this.bells = [-14, 0, 14].map((dx) => this.add.image(HOUSES.tower + dx, TOWER_Y - 46, ENTRY_TEXTURES.bell).setScale(1.5));
    panel.add(this.bells);
    // El campanero, dormido en su ventana: no oye nada (vive entre campanas).
    this.owl = this.add.image(HOUSES.tower, TOWER_Y + 33, mapSpriteKey('campanero')).setScale(1.1);
    panel.add(this.owl);
    this.zzz = this.time.addEvent({ delay: 1600, loop: true, callback: () => this.owl?.active && !this.owlAwake && this.float(HOUSES.tower + 16, TOWER_Y + 18, tr('coldOpenZzz', this.progress.locale), 'info') });
    const hero = this.heroAt(HERO.x, HERO.y, 3, this.young);
    this.hero = hero;
    this.uniGlow = this.add.circle(UNI.x, UNI.y, 16, 0xfff3b0, this.young ? 0 : 0.35);
    this.uni = this.young ? this.greyUni(UNI.x, UNI.y) : this.add.image(UNI.x, UNI.y, mapSpriteKey('uni')).setScale(3);
    this.borron = this.add.image(this.borronSpot('mia').x, this.borronSpot('mia').y, mapSpriteKey('borron')).setScale(this.young ? 2.4 : 3);
    panel.add([hero, this.uniGlow, this.uni, this.borron]);
    if (!reducedMotion()) {
      this.tweens.add({ targets: [this.uni, this.uniGlow], y: UNI.y - 6, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: this.bells, angle: { from: -6, to: 6 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  /** El niño en su puerta: en color en Aventura (hasta el salpicón), en gris en Brote (aún no se le ve). */
  private heroAt(x: number, y: number, scale: number, grey: boolean): Phaser.GameObjects.Image {
    return grey ? this.greyHero(x, y, scale) : this.add.image(x, y, 'hero', 0).setScale(scale);
  }

  /** Dónde flota el Borrón cuando va a por una casa: encima y un poco a la derecha. */
  private borronSpot(id: ColdOpenHouse): { x: number; y: number } {
    // En la torre, a su izquierda: que se vean las campanas que quiere llevarse.
    return id === 'tower' ? { x: HOUSES.tower - 52, y: 52 } : { x: HOUSES[id] + 26, y: 62 };
  }

  /** El Borrón va hacia la casa que toca. */
  private borronTo(id: ColdOpenHouse): Promise<void> {
    return new Promise((resolve) => {
      const borron = this.borron;
      if (!borron || this.finished) return resolve();
      const spot = this.borronSpot(id);
      if (reducedMotion()) {
        borron.setPosition(spot.x, spot.y);
        return resolve();
      }
      this.tweens.add({ targets: borron, x: spot.x, y: spot.y, duration: 800, ease: 'Sine.easeInOut', onComplete: () => resolve() });
    });
  }

  /**
   * Mientras el niño piensa, el Borrón amenaza en bucle pero no avanza:
   * olisquea, se hincha, la ventana parpadea (Elena, Álex: esperar es gratis).
   * En Aventura, cada casa un poco más (la tensión sube por casa, no por segundo).
   */
  private threaten(id: ColdOpenHouse, level: number): void {
    this.calm();
    const borron = this.borron;
    const house = this.houses.get(id);
    if (!borron || !house || reducedMotion()) return;
    const base = borron.scale;
    const swell = this.young ? 0.04 : 0.05 + level * 0.03;
    this.threat = [
      this.tweens.add({ targets: borron, scaleX: base * (1 + swell), scaleY: base * (1 - swell / 2), duration: this.young ? 900 : 600 - level * 80, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }),
      this.tweens.add({ targets: house.light, alpha: { from: house.light.alpha, to: 0.3 }, duration: 500, yoyo: true, repeat: -1 }),
    ];
    if (!this.young && level > 0) this.threat.push(this.tweens.add({ targets: house.img, x: house.x + 1, duration: 70, yoyo: true, repeat: -1 }));
    this.threatBase = { scale: base, house };
  }

  /** Se acaba la amenaza (acierto): todo vuelve a su sitio. */
  private calm(): void {
    for (const t of this.threat) t.remove();
    this.threat = [];
    const base = this.threatBase;
    if (base) {
      this.borron?.setScale(base.scale);
      base.house.img.setX(base.house.x);
      base.house.light.setAlpha(this.young ? 0.75 : 0.95);
    }
    this.threatBase = undefined;
  }

  /** La chispa amarilla le da en los ojos: se frota y le queda una muesca amarilla que no se quita (Lucía: amarillo = tú). */
  private sparkHits(from: { x: number; y: number }): Promise<void> {
    return new Promise((resolve) => {
      const borron = this.borron;
      if (!borron || this.finished) return resolve();
      sfx('spark');
      castSpell(this, from, { x: borron.x, y: borron.y }, false, () => {
        sfx('hit');
        burst(this, borron.x, borron.y, 'star', 14);
        this.addMark();
        this.float(borron.x, borron.y - 46, tr('coldOpenRub', this.progress.locale), 'say-borron');
        if (!reducedMotion()) this.tweens.add({ targets: borron, angle: { from: -8, to: 8 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => borron.setAngle(0) });
        this.time.delayedCall(700, resolve);
      });
    });
  }

  /**
   * Una estrellita amarilla pegada en la coronilla del Borrón, que le sigue a
   * todas partes (y se le ve al irse). Va arriba a la derecha, lejos de la boca:
   * en fila junto a la boca parecían dientes (Luis, 14 dic).
   */
  private addMark(): void {
    const borron = this.borron;
    if (!borron || !this.panel) return;
    const i = this.marks.length;
    const spot = MARK_SPOTS[i % MARK_SPOTS.length] ?? MARK_SPOTS[0];
    const mark = this.add.star(0, 0, 5, 2.2, 5, 0xffd84a).setStrokeStyle(1, 0x1d1a2b);
    this.panel.add(mark);
    this.marks.push({ mark, dx: spot.dx, dy: spot.dy });
    this.placeMarks();
    if (!reducedMotion()) this.tweens.add({ targets: mark, scale: { from: 2.2, to: 1 }, duration: 260, ease: 'Back.easeOut' });
  }

  private placeMarks(): void {
    const borron = this.borron;
    if (!borron) return;
    const k = borron.scale / 3;
    for (const m of this.marks) m.mark.setPosition(borron.x + m.dx * k, borron.y + m.dy * k).setVisible(borron.visible).setAlpha(borron.alpha);
  }

  override update(): void {
    if (this.marks.length > 0) this.placeMarks();
  }

  /**
   * El vecino sale de su casa, decidido y contento, con un cubo de su color
   * («¡Lo tengo!»), y se pone a salvo al lado del niño (Elena, Carme: celebra,
   * no huye). Luego hay un momento de celebración.
   */
  private neighbourOut(id: ColdOpenHouse): Promise<void> {
    return new Promise((resolve) => {
      const panel = this.panel;
      const house = this.houses.get(id);
      if (!panel || !house || this.finished) return resolve();
      const locale = this.progress.locale;
      const safe = SAFE[id];
      // Cada acierto acaba en lo que se ha salvado (acta de los 3 primeros minutos): la cuenta resuelta y quién está a salvo.
      this.exercisePanel?.showCasting(tr(id === 'mia' ? 'coldOpenSavedMia' : id === 'bruno' ? 'coldOpenSavedBruno' : 'coldOpenSavedTower', locale), 'saved', this.solved);
      if (id === 'tower') {
        // El búho se despierta tarde, se le cae el gorro de sueño y sale volando hacia los demás.
        this.owlAwake = true;
        this.zzz?.remove();
        const owl = this.owl;
        if (!owl) return resolve();
        sfx('quest');
        this.float(owl.x, owl.y - 24, tr('coldOpenOwl', locale), 'say');
        const bucket = this.add.image(owl.x + 10, owl.y + 8, ENTRY_TEXTURES.bucket + 'tower').setScale(1.6);
        panel.add(bucket);
        if (reducedMotion()) {
          owl.setPosition(safe.x, safe.y).setScale(2.4);
          bucket.setPosition(safe.x + 14, safe.y + 10);
          return void this.time.delayedCall(900, resolve);
        }
        this.tweens.add({ targets: owl, x: safe.x, y: safe.y, scale: 2.4, duration: 1100, delay: 500, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: bucket, x: safe.x + 14, y: safe.y + 10, duration: 1100, delay: 500, ease: 'Sine.easeInOut' });
        this.time.delayedCall(1800, resolve);
        return;
      }
      const who = this.add.image(house.x, house.y + 16, mapSpriteKey(id === 'mia' ? 'mia' : 'bruno')).setScale(2.2);
      const bucket = this.add.image(house.x + 14, house.y + 24, ENTRY_TEXTURES.bucket + id).setScale(1.6);
      panel.add([who, bucket]);
      sfx('door');
      this.float(house.x, house.y - 20, `${tr(id === 'mia' ? 'coldOpenMia' : 'coldOpenBruno', locale)}: ${tr('coldOpenGotIt', locale)}`, 'say');
      const land = (): void => {
        sfx('correct');
        if (!reducedMotion()) this.tweens.add({ targets: [who, bucket], y: '-=8', duration: 160, yoyo: true, repeat: 1 });
        // Medio segundo y sigue (antes 1 s más el hueco hasta el «¡ÑAM!»).
        this.time.delayedCall(450, resolve);
      };
      if (reducedMotion()) {
        who.setPosition(safe.x, safe.y);
        bucket.setPosition(safe.x + 14, safe.y + 8);
        return land();
      }
      this.tweens.add({ targets: who, x: safe.x, y: safe.y, duration: 900, ease: 'Quad.easeOut' });
      this.tweens.add({ targets: bucket, x: safe.x + 14, y: safe.y + 8, duration: 900, ease: 'Quad.easeOut', onComplete: land });
      this.neighbours.push(who, bucket);
    });
  }

  /**
   * El Borrón borra la casa ya vacía: pierde el color (queda el contorno, gris
   * claro, sin la ventana encendida). En Brote se derrite despacio, como un
   * helado; en Aventura, más deprisa y con virutas.
   */
  private eraseHouse(id: ColdOpenHouse): Promise<void> {
    return new Promise((resolve) => {
      const house = this.houses.get(id);
      const borron = this.borron;
      if (!house || !borron || this.finished) return resolve();
      const fx = house.img.preFX?.addColorMatrix();
      const done = (): void => {
        house.light.setVisible(false);
        house.img.setTint(0xe4e4ea);
        this.time.delayedCall(500, resolve);
      };
      sfx(this.young ? 'tap' : 'enemyHit');
      if (!this.young) banner(tr('coldOpenNom', this.progress.locale), 'streak', 1000);
      if (reducedMotion() || !fx) {
        fx?.grayscale(1);
        return done();
      }
      this.tweens.add({ targets: borron, y: borron.y + 18, duration: 260, yoyo: true });
      const crumbs = this.young ? undefined : this.time.addEvent({ delay: 120, repeat: 6, callback: () => burst(this, house.x - 20 + Math.random() * 40, house.y, 'puff', 4) });
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: this.young ? 1600 : 900,
        onUpdate: (t) => {
          fx.reset();
          fx.grayscale(t.getValue() ?? 1);
          house.light.setAlpha(1 - (t.getValue() ?? 1));
        },
        onComplete: () => {
          crumbs?.remove();
          done();
        },
      });
    });
  }

  /** Mía y Bruno chocan los cubos: un respiro antes de la torre (Álex). */
  private cheer(): Promise<void> {
    return new Promise((resolve) => {
      if (this.finished) return resolve();
      sfx('rescue');
      this.float((SAFE.mia.x + SAFE.bruno.x) / 2, SAFE.mia.y - 34, tr('coldOpenClink', this.progress.locale), 'heal');
      if (!reducedMotion() && this.neighbours.length > 0) this.tweens.add({ targets: this.neighbours, y: '-=10', duration: 180, yoyo: true, repeat: 1 });
      this.time.delayedCall(1600, resolve);
    });
  }

  // ── Brote: contar estrellas ─────────────────────────────────────────

  /**
   * Brote: tres veces contar estrellas, una por casa. La primera también
   * enciende a Uni. Tras la torre se celebra, y luego el Borrón, torpe, se
   * lleva las campanas rodando (Marc, Elena). Sin ola ni temblores.
   */
  private async youngSiege(): Promise<void> {
    const rounds = coldOpenCounts(randomSeed());
    if (!(await this.say('cold-open-wake'))) return;
    for (const [i, id] of COLD_OPEN_HOUSES.entries()) {
      this.focusOn(id);
      await this.borronTo(id);
      if (this.finished) return;
      this.threaten(id, 0);
      await this.countStars(rounds[i]!);
      if (this.finished) return;
      this.calm();
      if (i === 0) this.uniLightsUp();
      await this.sparkHits({ x: UNI.x + 10, y: UNI.y });
      await this.neighbourOut(id);
      if (this.finished) return;
      if (id !== 'tower') await this.eraseHouse(id);
      if (i === 0 && !(await this.say('cold-open-hit'))) return;
      if (i === 1 && !(await this.say('cold-open-eaten'))) return;
    }
    if (!(await this.say('cold-open-erase'))) return;
    await this.rollBells();
    this.focus(HERO.x + 110);
    if (!(await this.say('cold-open-flee', () => this.borronFlies()))) return;
    this.teclaArrives();
  }

  /** Brote: las campanas pesan; el Borrón se las lleva rodando, una hace «¡DONG!», y la torre se queda gris. */
  private rollBells(): Promise<void> {
    return new Promise((resolve) => {
      const borron = this.borron;
      if (!borron || this.finished) return resolve();
      const locale = this.progress.locale;
      void this.eraseHouse('tower');
      sfx('bells');
      const right = this.view.x + this.view.width + 40;
      this.bells.forEach((bell, i) => {
        this.tweens.killTweensOf(bell);
        if (reducedMotion()) return void bell.setVisible(false);
        this.tweens.add({ targets: bell, y: HERO.y - 6, duration: 500, delay: i * 160, ease: 'Bounce.easeOut' });
        this.tweens.add({ targets: bell, x: right, angle: 720, duration: 1600, delay: 600 + i * 160, ease: 'Quad.easeIn' });
      });
      this.time.delayedCall(900, () => {
        sfx('hit');
        this.float(HOUSES.tower, HERO.y - 40, tr('coldOpenDong', locale), 'big');
      });
      if (!reducedMotion()) this.tweens.add({ targets: borron, x: HOUSES.tower + 40, y: HERO.y - 50, duration: 900, ease: 'Sine.easeInOut' });
      this.time.delayedCall(2200, resolve);
    });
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
    // Todas las estrellas dentro de lo que se ve, con aire a los lados: en el móvil en vertical
    // la cámara está más cerca y la última se salía por el borde (y se contaba mal).
    const view = this.view;
    const margin = 30;
    const gap = Math.min(46, (view.width - margin * 2) / Math.max(1, stars - 1));
    const centerX = Math.min(Math.max(250, view.x + margin + ((stars - 1) * gap) / 2), view.x + view.width - margin - ((stars - 1) * gap) / 2);
    const startX = centerX - ((stars - 1) * gap) / 2;
    // En vertical hay cielo de sobra: por encima del Borrón, sin pisarlo ni pisar las casas.
    const borronTop = (this.borron?.y ?? BORRON_YOUNG.y) - 22 * (this.borron?.scale ?? BORRON_YOUNG.scale) / 3;
    const starY = view.y < 0 ? Math.max(view.y + 30, Math.min(BORRON_YOUNG.y - 56, borronTop - 38)) : 104;
    const starImgs = Array.from({ length: stars }, (_, i) => {
      // Por encima de todo: ninguna estrella se esconde detrás del Borrón (se contaría mal).
      const star = this.add.image(startX + i * gap, starY, FX_TEXTURES.star).setScale(4).setDepth(40);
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
        offer.remove();
        together.remove();
        sfx('correct');
        row.replaceChildren();
        count.textContent = `${stars}!`;
        const fly = (): void => {
          card.remove();
          starImgs.forEach((s) => s.destroy());
          resolve();
        };
        if (reducedMotion()) return void this.time.delayedCall(500, fly);
        // Las estrellas, ya contadas, salen volando hacia los ojos del Borrón (Carme: quietas mientras se cuentan).
        const target = this.borron ?? { x: UNI.x, y: UNI.y };
        starImgs.forEach((s, i) => this.tweens.add({ targets: s, x: target.x, y: target.y, scale: 1, alpha: 0, duration: 420, delay: 300 + i * 80 }));
        this.time.delayedCall(300 + stars * 80 + 500, fly);
      };
      const countTogether = (asked = false): void => {
        busy = true;
        this.helped = true;
        together.remove();
        sfx(asked ? 'tap' : 'wrong');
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
      // Si en 15 s no ha tocado nada, Uni se ofrece (sin saltar sola: Carme, Elena).
      const together = document.createElement('button');
      together.type = 'button';
      together.className = 'btn btn-small prologue-rescue-together';
      together.textContent = tr('coldOpenTogether', locale);
      withIcon(together, { portrait: 'uni' }, 24);
      together.addEventListener('click', () => {
        if (!busy && !this.finished) countTogether(true);
      });
      const offer = this.time.delayedCall(15000, () => {
        if (!busy && !this.finished && card.isConnected) card.append(together);
      });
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


  // ── Aventura: el asedio ──────────────────────────────────────────────

  /**
   * Aventura: cuatro chispas (Mía, dos para Bruno, la torre). Tras la torre,
   * un segundo de silencio y «¡Que se borre TODO!»: tu chispa frena la ola y
   * la tapa de Tecla la para en tu puerta. Las campanas se van con el Borrón.
   */
  private async olderSiege(): Promise<void> {
    playMusic('boss');
    const strikes = coldOpenStrikes(this.progress.grade);
    this.openExercisePanel();
    if (!(await this.say('cold-open-wake'))) return;
    let level = 0;
    for (const [i, strike] of strikes.entries()) {
      const second = i > 0 && strikes[i - 1]?.house === strike.house;
      if (!second) {
        this.focusOn(strike.house);
        await this.borronTo(strike.house);
      }
      if (this.finished) return;
      this.threaten(strike.house, level);
      // Solo con el resultado por averiguar: el hueco en medio (_ + 3 = 19) es donde más se falla, y aquí lo importante es acertar (acta de los 3 primeros minutos).
      const exercise = generateExercise(strike.skill, createRng(randomSeed()), { format: 'result' });
      await this.strike(exercise);
      if (this.finished) return;
      this.calm();
      await this.sparkHits({ x: HERO.x + 16, y: HERO.y - 24 });
      if (this.finished) return;
      // Bruno necesita dos: la primera le da en un ojo; con la segunda estornuda y Bruno sale (regla de tres, Marc).
      const next = strikes[i + 1];
      if (next?.house === strike.house) {
        this.float(UNI.x, UNI.y - 30, tr('coldOpenAgain', this.progress.locale), 'say');
        continue;
      }
      if (strike.house === 'bruno') {
        sfx('enemyHit');
        const borron = this.borron;
        if (borron) this.float(borron.x, borron.y + 40, tr('coldOpenSneeze', this.progress.locale), 'big');
        await this.wait(600);
      }
      await this.neighbourOut(strike.house);
      if (this.finished) return;
      if (strike.house === 'tower') break;
      await this.eraseHouse(strike.house);
      level += 1;
      if (strike.house === 'mia' && !(await this.say('cold-open-hit'))) return;
      if (strike.house === 'bruno') {
        await this.cheer();
        if (!(await this.say('cold-open-eaten'))) return;
      }
    }
    if (this.finished) return;
    // Un segundo de silencio (después del acierto, nunca antes: Carme), y el gran borrado.
    playMusic(undefined);
    if (!reducedMotion()) this.grey?.grayscale(0.5);
    await this.wait(1000);
    this.grey?.reset();
    if (!(await this.say('cold-open-erase', (i) => i === 1 && this.emptyShield()))) return;
    // Que quepan el niño, los vecinos y el Borrón entero: luego habla («Me llevo las campanas…»).
    this.focus(HERO.x + 110, { left: FOCUS_LEFT, right: (this.borron?.x ?? HOUSES.tower) + 56 });
    await this.eraseEverything();
    playMusic('story');
    if (!(await this.say('cold-open-flee', (i) => (i === 0 ? this.teclaArrives() : this.borronFlies())))) return;
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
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
  private pickCard(): Promise<void> {
    return new Promise((resolve) => {
      const panel = this.exercisePanel;
      if (!panel || this.finished) return resolve();
      const locale = this.progress.locale;
      const label = tr('coldOpenSpark', locale);
      this.onAction = () => {
        this.onAction = () => undefined;
        sfx('tap');
        resolve();
      };
      panel.showActions({
        choices: [{ id: 'card0', icon: 'sparkle', label, detail: tr('coldOpenPick', locale), face: 'add', aria: label }],
        plain: true,
        // En la entrada no hay Ajustes (el botón no hacía nada).
        menu: false,
      });
    });
  }

  /** Una carta y su cuenta. Se resuelve al acertar (o cuando Uni la ha hecho contigo): nunca se borra nada tras un fallo. */
  private async strike(exercise: Exercise): Promise<void> {
    await this.pickCard();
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
        this.solved = solvedLine(exercise);
        panel.showCasting(tr('coldOpenGood', locale), 'good', this.solved);
        this.time.delayedCall(450, resolve);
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
      panel.showExercise(exercise, tr('coldOpenSpark', locale));
    });
  }


  /** «¡No tenemos escudo!»: el hueco del Escudo, vacío, al lado de la carta. */
  private emptyShield(): void {
    const panel = this.exercisePanel;
    if (!panel) return;
    const locale = this.progress.locale;
    const label = tr('shieldSpell', locale);
    panel.showActions({
      choices: [{ id: 'shield', icon: 'shield', lid: 'empty', label, detail: tr('coldOpenNoShield', locale), face: 'shield-blue', aria: `${label} (${tr('coldOpenNoShield', locale)})` }],
      intent: { title: tr('coldOpenErase', locale), note: '' },
      plain: true,
      menu: false,
    });
    document.querySelectorAll<HTMLButtonElement>('#ui [data-gesture="shield"]').forEach((b) => {
      b.disabled = true;
      b.classList.add('gesture-empty');
    });
  }


  /**
   * «¡Que se borre TODO!»: una ola de goma barre de derecha a izquierda, se
   * lleva la torre y las campanas… tu chispa la frena y la tapa de la abuela
   * Tecla la para en tu puerta (¡CLONG!). Un salpicón te deja el pijama gris
   * (Marc) y te queda en la mano una gota de color, la de la ventana del reloj.
   */
  private eraseEverything(): Promise<void> {
    return new Promise((resolve) => {
      const borron = this.borron;
      const panel = this.panel;
      if (!borron || !panel || this.finished) return resolve();
      const locale = this.progress.locale;
      // El panel HTML se va antes del gomazo: si no, la goma pasaría por debajo (Lucía).
      this.exercisePanel?.destroy();
      this.exercisePanel = undefined;
      if (this.uni) this.tweens.add({ targets: this.uniGlow ? [this.uni, this.uniGlow] : [this.uni], x: HERO.x + 26, y: HERO.y - 44, duration: 300 });
      const lid = this.add.image(this.view.x - 30, HERO.y - 30, ENTRY_TEXTURES.lid).setScale(3).setDepth(30);
      panel.add(lid);
      const towerWindow = { x: HOUSES.tower, y: TOWER_Y + 33 };
      const finish = (): void => {
        this.splash();
        this.stealBells();
        this.drop(towerWindow);
        this.time.delayedCall(1800, resolve);
      };
      const clong = (): void => {
        sfx('hit');
        this.float(STOP_AT, HERO.y - 70, tr('coldOpenClong', locale), 'big');
        burst(this, STOP_AT, HERO.y - 30, 'puff', 18);
      };
      void this.eraseHouse('tower');
      if (reducedMotion()) {
        // Menos movimiento: la ola en tres franjas fijas, la tapa ya en el marco (Lucía).
        [0, 1, 2].forEach((k) => panel.add(this.add.rectangle(STOP_AT + 14 + k * 110, this.baseView.y, 100, this.baseView.height, WAVE.fill, 0.85).setOrigin(0).setDepth(25)));
        lid.setPosition(STOP_AT, HERO.y - 30);
        clong();
        finish();
        return;
      }
      sfx('door');
      this.tweens.add({
        targets: borron,
        scale: borron.scale * 1.2,
        duration: 600,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.cameras.main.shake(600, 0.012);
          const base = this.baseView;
          const right = base.x + base.width;
          const wave = this.eraserWave(base.width + 80, base.height + 4).setPosition(right, base.y - 2).setDepth(25);
          panel.add(wave);
          const crumbs = this.time.addEvent({ delay: 70, repeat: 14, callback: () => burst(this, wave.x, 40 + ((this.time.now / 3) % 200), 'puff', 6) });
          // Primero rápido hasta la casa de Bruno; ahí tu chispa la frena (Elena) y avanza despacio.
          this.tweens.add({
            targets: wave,
            x: HOUSES.bruno,
            duration: 700,
            ease: 'Sine.easeIn',
            onComplete: () => {
              sfx('spark');
              castSpell(this, { x: HERO.x + 16, y: HERO.y - 24 }, { x: wave.x, y: HERO.y - 40 }, false, () => {
                burst(this, wave.x, HERO.y - 40, 'star', 16);
                this.float(HERO.x + 40, HERO.y - 132, tr('coldOpenBrake', locale), 'heal');
              });
              this.tweens.add({ targets: wave, x: STOP_AT + 14, duration: 1500, ease: 'Sine.easeOut' });
              // La tapa llega girando desde la izquierda y la para justo en tu puerta.
              this.tweens.add({
                targets: lid,
                x: STOP_AT,
                angle: 720,
                duration: 600,
                delay: 800,
                ease: 'Quad.easeOut',
                onComplete: () => {
                  crumbs.remove();
                  clong();
                  this.tweens.killTweensOf(wave);
                  this.tweens.add({ targets: wave, alpha: 0, duration: 700, delay: 300, onComplete: () => wave.destroy() });
                  finish();
                },
              });
            },
          });
        },
      });
    });
  }

  /**
   * La ola de goma: gris del Borrón, con tramado, el borde de delante en
   * zigzag y contorno oscuro, como el resto de dibujos. Antes era un
   * rectángulo beige liso que parecía una pantalla en blanco (acta de los 3
   * primeros minutos, Lucía).
   */
  private eraserWave(width: number, height: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    const tooth = 4;
    g.fillStyle(WAVE.fill, 1).fillRect(0, 0, width, height);
    g.fillStyle(WAVE.dither, 1);
    for (let y = 0; y < height; y += 4) g.fillRect((y / 4) % 2 === 0 ? 2 : 0, y, width, 2);
    // El borde de delante: dientes de goma mordisqueada.
    g.fillStyle(WAVE.fill, 1);
    for (let y = 0; y < height; y += tooth * 2) g.fillTriangle(0, y, -tooth, y + tooth, 0, y + tooth * 2);
    g.lineStyle(2, WAVE.outline, 1);
    g.beginPath();
    g.moveTo(0, 0);
    for (let y = 0; y < height; y += tooth * 2) {
      g.lineTo(-tooth, y + tooth);
      g.lineTo(0, y + tooth * 2);
    }
    g.strokePath();
    return g;
  }

  /** El salpicón de goma: el pijama se queda gris (y por eso Uni luego pregunta cómo eras). Tono de gag. */
  private splash(): void {
    const hero = this.hero;
    if (!hero || this.young) return;
    const fx = hero.preFX?.addColorMatrix();
    if (fx) fx.grayscale(1);
    else hero.setTint(0x9aa0ad);
    burst(this, hero.x, hero.y - 10, 'puff', 10);
    this.float(hero.x, hero.y - 60, tr('coldOpenPajama', this.progress.locale), 'say');
  }

  /** La gota de color: el último píxel de la ventana del reloj salta a tu mano y se queda brillando (amarillo con borde del reloj). */
  private drop(from: { x: number; y: number }): void {
    const panel = this.panel;
    if (!panel) return;
    const drop = this.add.circle(from.x, from.y, 4, 0xffd84a).setStrokeStyle(2, 0xd9b24a).setDepth(31);
    panel.add(drop);
    const hand = { x: HERO.x + 14, y: HERO.y - 4 };
    const glow = (): void => {
      this.float(hand.x, hand.y - 30, tr('coldOpenDrop', this.progress.locale), 'heal');
      if (!reducedMotion()) this.tweens.add({ targets: drop, scale: 1.4, duration: 500, yoyo: true, repeat: -1 });
    };
    if (reducedMotion()) {
      drop.setPosition(hand.x, hand.y);
      return glow();
    }
    this.tweens.add({ targets: drop, x: hand.x, y: hand.y, duration: 1000, delay: 700, ease: 'Sine.easeInOut', onComplete: glow });
  }

  /** Las campanas de la torre vuelan hasta el Borrón. */
  private stealBells(): void {
    const borron = this.borron;
    if (!borron) return;
    sfx('bells');
    this.bells.forEach((bell, i) => {
      this.tweens.killTweensOf(bell);
      if (reducedMotion()) return void bell.setVisible(false);
      this.tweens.add({ targets: bell, x: borron.x, y: borron.y, scale: 0.6, angle: 360, duration: 900, delay: i * 200, ease: 'Quad.easeIn', onComplete: () => bell.setVisible(false) });
    });
  }
}

/** La cuenta con su respuesta en el hueco, para dejarla a la vista tras acertar. */
function solvedLine(exercise: Exercise): string {
  const value = (part: 'a' | 'b' | 'c'): number => (part === 'a' ? exercise.a : part === 'b' ? exercise.b : exercise.c);
  const sign = exercise.operator === '-' ? '−' : exercise.operator === '*' ? '×' : exercise.operator === '/' ? '÷' : exercise.operator;
  return `${value('a')} ${sign} ${value('b')} = ${value('c')}`;
}
