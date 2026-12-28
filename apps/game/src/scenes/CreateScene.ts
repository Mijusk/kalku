import Phaser from 'phaser';
import {
  DEFAULT_OUTFIT,
  FAV_COLORS,
  getPiece,
  HAIR_COLORS,
  liftPose,
  outfitArt,
  ownsPiece,
  piecesForLayer,
  setColor,
  setPiece,
  STARTER_MODELS,
  randomOutfit,
  type NamedColor,
  type Outfit,
  type OutfitLayer,
} from '@kalku/content';
import { drawCharacter } from '@kalku/art';
import { createRng, randomSeed } from '@kalku/exercises';
import { gridCanvas, heroCanvas, wardrobeOf } from '../items';
import { playMusic, sfx } from '../audio/sound';
import { characterTexture, createHeroTexture, HERO_KEY } from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { pixelIcon, type PixelIconId } from '../ui/pixelIcons';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { speak } from '../speech';
import { applyStoryEvent, goToStory, playScenes } from '../storyFlow';
import { reducedMotion } from '../ui/fx';
import { guardTaps } from '../ui/tapGuard';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import { dialogReserve, fitGameView, stageView } from './battleLayout';
import { worldGameSize } from './worldViewport';

/** Las capas que se eligen aquí; la capa y el sombrero se ganan y se ponen en el Armario. */
type PaintLayer = 'body' | 'hair' | 'clothes' | 'accessory';
const PAINT_LAYERS: readonly PaintLayer[] = ['body', 'hair', 'clothes', 'accessory'];

type Tab = 'models' | PaintLayer;
const TABS: readonly { id: Tab; label: StringKey; icon: PixelIconId }[] = [
  { id: 'models', label: 'createTabModels', icon: 'models' },
  { id: 'body', label: 'createTabSkin', icon: 'skin' },
  { id: 'hair', label: 'createTabHair', icon: 'hair' },
  { id: 'clothes', label: 'createTabClothes', icon: 'clothes' },
  { id: 'accessory', label: 'createTabDetail', icon: 'detail' },
];

const LIFT_KEY = 'hero-create-lift';

/**
 * «Crea tu personaje» (debate del 14 dic 2026, debate-atuendos/): sin
 * preguntar chico o chica, con modelos ya hechos, «¡Sorpréndeme!» y
 * pestañas de miniaturas (piel, pelo con su color, ropa con el color
 * favorito y un detalle). La primera vez el personaje sale «borrado» por el
 * Borrón y cada pestaña que se elige le devuelve el color; nada es
 * obligatorio y «¡Así soy yo!» pinta lo que falte. Al empezar la historia
 * (paso «create») y desde Ajustes («Cambiar mi personaje»), con
 * `{ fromSettings: true }`, ya en color.
 */
export class CreateScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private hero!: Phaser.GameObjects.Image;
  private fromSettings = false;
  private tab: Tab = 'models';
  /** Capas aún «borradas» (solo la primera vez). */
  private gray = new Set<PaintLayer>();
  private finishing = false;
  private backdrop!: Phaser.GameObjects.Graphics;
  /** Mientras habla Uni aún no hay panel: en el móvil girado se le deja su hueco al globo. */
  private talking = false;

  constructor() {
    super('create');
  }

  create(data?: { fromSettings?: boolean }): void {
    this.fromSettings = data?.fromSettings === true;
    this.finishing = false;
    this.tab = 'models';
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    playMusic('story');
    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();

    if (!this.fromSettings) {
      // El personaje de partida es un modelo al azar, no siempre el mismo (debate del 14 dic).
      if (sameOutfit(this.progress.outfit, DEFAULT_OUTFIT)) {
        const model = createRng(randomSeed()).pick(STARTER_MODELS);
        this.progress.outfit = { ...model, back: this.progress.outfit.back, hat: this.progress.outfit.hat };
      }
      this.gray = new Set(PAINT_LAYERS);
    } else {
      this.gray = new Set();
    }

    this.backdrop = this.add.graphics();
    this.talking = !this.fromSettings;
    // El cielo llena su hueco, sin bandas oscuras arriba y abajo, como el prólogo (#265).
    fitGameView(this, document.getElementById('game'), (size) => this.fitView(size), (w, h) => (w < h ? worldGameSize(w, h) : { width: Math.round((w / h) * GAME_HEIGHT), height: GAME_HEIGHT }));
    // Phaser reutiliza la escena: aquí `this.hero` puede ser aún el dibujo, ya destruido, de la vez anterior.
    this.heroTexture();
    this.hero = this.add.image(GAME_WIDTH / 2, 140, HERO_KEY, 0).setScale(9);
    if (!reducedMotion()) {
      let frame = 0;
      this.time.addEvent({ delay: 400, loop: true, callback: () => this.hero.setFrame((frame = (frame + 1) % 4)) });
    }

    if (this.fromSettings) this.render(ui);
    else void playScenes(['uni-hello']).then(() => {
      this.talking = false;
      this.render(ui);
    });
  }

  /** Se ve todo el escenario de 480 × 270 y el cielo se pinta hasta los bordes de la pantalla. */
  private fitView(size: { width: number; height: number }): void {
    const view = stageView(size, this.talking ? dialogReserve(size) : 0);
    this.cameras.main.setZoom(view.zoom).centerOn(view.x + view.width / 2, view.y + view.height / 2);
    const g = this.backdrop.clear();
    g.fillGradientStyle(0x8fd3f5, 0x8fd3f5, 0xd6effb, 0xd6effb).fillRect(view.x - 2, view.y - 2, view.width + 4, view.height + 4);
    g.fillStyle(0x8fd46a).fillEllipse(GAME_WIDTH / 2, 230, 220, 60);
    g.fillStyle(0xa8e284).fillEllipse(GAME_WIDTH / 2 - 20, 224, 120, 20);
  }

  private heroTexture(): void {
    createHeroTexture(this, this.progress.outfit, this.progress.gear, { gray: this.gray });
  }

  private redrawHero(): void {
    this.heroTexture();
    this.hero.setTexture(HERO_KEY, 0);
  }

  /** Cambia el atuendo y devuelve el color a las capas tocadas, con un pincelazo. */
  private apply(outfit: Outfit, painted: readonly PaintLayer[]): void {
    this.progress.outfit = outfit;
    const newlyPainted = painted.filter((l) => this.gray.has(l));
    for (const l of painted) this.gray.delete(l);
    this.redrawHero();
    sfx(newlyPainted.length > 0 ? 'quest' : 'tap');
    if (!reducedMotion()) {
      this.tweens.add({ targets: this.hero, y: 128, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
      if (newlyPainted.length > 0) this.burst(newlyPainted.length * 6);
    }
  }

  /** Chispitas de color alrededor del personaje. */
  private burst(count: number): void {
    const colors = FAV_COLORS.map((c) => Phaser.Display.Color.HexStringToColor(c.hex).color);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const dot = this.add.rectangle(this.hero.x, this.hero.y, 8, 8, colors[i % colors.length] ?? 0xffd84d).setDepth(5);
      this.tweens.add({
        targets: dot,
        x: this.hero.x + Math.cos(angle) * 110,
        y: this.hero.y + Math.sin(angle) * 90,
        alpha: 0,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private render(ui: HTMLElement): void {
    const locale = this.progress.locale;
    const root = document.createElement('div');
    root.className = 'panel create-panel';
    const title = document.createElement('p');
    title.className = 'panel-title';
    title.textContent = tr('createTitle', locale);
    root.append(title);

    const tabs = document.createElement('div');
    tabs.className = 'create-tabs';
    tabs.setAttribute('role', 'tablist');
    const body = document.createElement('div');
    body.className = 'create-body';
    const fill = (): void => {
      for (const b of tabs.querySelectorAll<HTMLButtonElement>('.create-tab')) {
        const on = b.dataset.tab === this.tab;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', String(on));
      }
      body.replaceChildren(...this.tabContent(fill));
    };
    for (const t of TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'create-tab';
      b.dataset.tab = t.id;
      b.setAttribute('role', 'tab');
      const icon = pixelIcon(t.icon, 'create-tab-icon');
      const name = document.createElement('span');
      name.textContent = tr(t.label, locale);
      b.append(icon, name);
      b.addEventListener('click', () => {
        this.tab = t.id;
        sfx('tap');
        fill();
      });
      tabs.append(b);
    }

    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'btn btn-primary create-done';
    done.textContent = tr('createDone', locale);
    done.addEventListener('click', () => this.finish(root));
    root.append(tabs, body, done);
    ui.replaceChildren(root);
    fill();
    // «¡Así soy yo!» sale donde estaba «¡Vale!»: un doble toque se saltaba la pantalla entera.
    guardTaps(root);
  }

  /** Lo de dentro de la pestaña abierta. `refresh` vuelve a pintar la pestaña (para marcar lo elegido). */
  private tabContent(refresh: () => void): HTMLElement[] {
    const locale = this.progress.locale;
    const outfit = this.progress.outfit;
    const say = (text: string): void => {
      if (this.progress.settings.autoVoice) speak(text, locale);
    };

    if (this.tab === 'models') {
      const grid = gridOf('create-grid create-grid-models');
      STARTER_MODELS.forEach((model, i) => {
        const full: Outfit = { ...model, back: outfit.back, hat: outfit.hat };
        grid.append(
          optionButton(heroCanvas(full, 'create-thumb'), trf('createModel', locale, { n: i + 1 }), sameLook(outfit, full), () => {
            this.apply(full, PAINT_LAYERS);
            refresh();
          }),
        );
      });
      const dice = document.createElement('button');
      dice.type = 'button';
      dice.className = 'btn create-surprise';
      const label = document.createElement('span');
      label.textContent = tr('createSurprise', locale);
      dice.append(pixelIcon('dice', 'create-dice-icon'), label);
      dice.addEventListener('click', () => {
        this.apply(randomOutfit(createRng(randomSeed()), this.progress.outfit), PAINT_LAYERS);
        say(tr('createSurprise', locale));
        refresh();
      });
      return [grid, dice];
    }

    const layer = this.tab;
    const state = wardrobeOf(this.progress);
    const covered = getPiece(outfit.hair)?.covers === true;
    // Primero las del principio y luego las ganadas; con pañuelo, sin lo que va sobre el pelo.
    const pieces = piecesForLayer(layer)
      .filter((p) => ownsPiece(p, state) && !(covered && p.onHair))
      .sort((a, b) => Number(a.get !== undefined) - Number(b.get !== undefined));
    const grid = gridOf(`create-grid create-grid-${layer}`);
    for (const p of pieces) {
      const next = setPiece(outfit, layer, p.id);
      const thumb = layer === 'hair' ? headCanvas(next) : heroCanvas(next, 'create-thumb');
      grid.append(
        optionButton(thumb, p.name[locale], outfit[layer] === p.id, () => {
          let o = setPiece(this.progress.outfit, layer, p.id);
          // Con pañuelo, fuera la diadema o la pinza.
          if (p.covers && getPiece(o.accessory)?.onHair) o = setPiece(o, 'accessory', 'nada');
          this.apply(o, [layer]);
          say(p.name[locale]);
          refresh();
        }),
      );
    }
    const out: HTMLElement[] = [grid];
    const colorKind = layer === 'hair' && !covered ? 'hairColor' : layer === 'clothes' || (layer === 'hair' && covered) ? 'favColor' : undefined;
    if (colorKind) out.push(this.colorStrip(colorKind, layer, refresh, say));
    return out;
  }

  private colorStrip(kind: 'hairColor' | 'favColor', layer: PaintLayer, refresh: () => void, say: (t: string) => void): HTMLElement {
    const locale = this.progress.locale;
    const wrap = document.createElement('div');
    wrap.className = 'create-colors';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', tr(kind === 'hairColor' ? 'createHairColor' : 'createFavColor', locale));
    const list: readonly NamedColor[] = kind === 'hairColor' ? HAIR_COLORS : FAV_COLORS;
    for (const c of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'create-color';
      b.style.setProperty('--swatch', c.hex);
      b.setAttribute('aria-label', c.name[locale]);
      b.title = c.name[locale];
      const on = this.progress.outfit[kind] === c.id;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => {
        this.apply(setColor(this.progress.outfit, kind, c.id), [layer]);
        say(c.name[locale]);
        refresh();
      });
      wrap.append(b);
    }
    return wrap;
  }

  /** «¡Así soy yo!»: pinta lo que falte, brazos arriba con chispas y Uni lo celebra; luego sigue. */
  private finish(root: HTMLElement): void {
    if (this.finishing) return;
    this.finishing = true;
    const locale = this.progress.locale;
    this.gray.clear();
    this.redrawHero();
    saveProgress(this.progress);
    sfx('quest');
    for (const b of root.querySelectorAll('button')) b.disabled = true;
    const cheer = document.createElement('p');
    cheer.className = 'create-cheer';
    cheer.setAttribute('role', 'status');
    cheer.textContent = tr(this.fromSettings ? 'createCheer' : 'createCheerColor', locale);
    root.querySelector('.create-done')?.replaceWith(cheer);
    if (this.progress.settings.autoVoice) speak(cheer.textContent, locale);

    if (this.textures.exists(LIFT_KEY)) this.textures.remove(LIFT_KEY);
    characterTexture(this, LIFT_KEY, liftPose(this.progress.outfit));
    this.time.removeAllEvents();
    this.hero.setTexture(LIFT_KEY, 0);
    if (!reducedMotion()) {
      this.burst(16);
      this.tweens.add({ targets: this.hero, y: 120, duration: 240, yoyo: true, ease: 'Back.easeOut' });
    }
    this.time.delayedCall(reducedMotion() ? 700 : 1500, () => this.leave());
  }

  private leave(): void {
    if (this.fromSettings) {
      this.scene.start('world');
      return;
    }
    applyStoryEvent({ type: 'created' });
    void goToStory(this);
  }
}

function sameOutfit(a: Outfit, b: Outfit): boolean {
  return (Object.keys({ ...a, ...b }) as (keyof Outfit)[]).every((k) => a[k] === b[k]);
}

/** ¿Se ve igual? (capa y sombrero aparte). */
function sameLook(a: Outfit, b: Outfit): boolean {
  return PAINT_LAYERS.every((l) => a[l] === b[l]) && a.hairColor === b.hairColor && a.favColor === b.favColor;
}

function gridOf(className: string): HTMLElement {
  const grid = document.createElement('div');
  grid.className = className;
  grid.setAttribute('role', 'group');
  return grid;
}

function optionButton(thumb: HTMLCanvasElement, label: string, on: boolean, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'create-option';
  b.classList.toggle('is-on', on);
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', label);
  b.title = label;
  b.append(thumb);
  b.addEventListener('click', onClick);
  return b;
}

/** Solo la cabeza (filas 0–11) y sin sombrero, para que coleta, moño y trenzas se distingan en pequeño. */
function headCanvas(outfit: Outfit): HTMLCanvasElement {
  const src = gridCanvas(drawCharacter(outfitArt({ ...outfit, hat: 'sin-sombrero' }), 0), '');
  const canvas = document.createElement('canvas');
  canvas.className = 'create-thumb create-thumb-head';
  canvas.width = 16;
  canvas.height = 12;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.getContext('2d')?.drawImage(src, 0, 0, 16, 12, 0, 0, 16, 12);
  return canvas;
}
