import Phaser from 'phaser';
import {
  canFight,
  canTalk,
  castleInside,
  castleProgress,
  characterName,
  creaturesForSkill,
  extraHearts,
  getCastle,
  guardianLosses,
  guardianSmash,
  heartPieces,
  insidePath,
  insideTarget,
  insideWalkable,
  keyPicks,
  nextRoom,
  openDoors,
  openSections,
  scholarOfCastle,
  sectionAt,
  talkSpot,
  thingAt,
  throneHearts,
  throneOpen,
  winKey,
  type CastleDefinition,
  type CastleInside,
  type CastleRoom,
  type InsideThing,
  type KeyKind,
  type ScholarDefinition,
} from '@kalku/content';
import { createRng, randomSeed, type Rng } from '@kalku/exercises';
import type { MapSpriteId, PortraitId } from '@kalku/art';
import type { Direction, Point } from '@kalku/world';
import type { SceneId } from '@kalku/content';
import { playMusic, sfx } from '../audio/sound';
import {
  castleInsideTexture,
  createHeroTexture,
  HERO_KEY,
  insideDoorTexture,
  insideThingTexture,
  mapSpriteKey,
  throneDoorTexture,
  throneTexture,
  TILE_SIZE,
} from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { scholarLabel, visitScholar } from '../scholarVisit';
import { playScenes } from '../storyFlow';
import { dialogOpen } from '../ui/DialogBox';
import { banner, clearFx, confetti, reducedMotion } from '../ui/fx';
import { scholarPortraitCanvas } from '../ui/scholarCanvas';
import { portraitCanvas, spriteCanvas } from '../ui/spriteCanvas';
import { CASTLE_RESULT_KEY, type CastleResult, type EncounterData } from '../worldState';
import type { RestSceneData } from './RestScene';
import { ensureFxTextures, FX_TEXTURES } from './battleFx';
import { GAME_HEIGHT as H, GAME_WIDTH as W } from './BattleScene';
import '../ui/castle.css';
import '../ui/scholars.css';
import { announceGadgets } from '../gadgetNews';
import { openBackpackPanel } from '../ui/BackpackPanel';

export interface CastleSceneData {
  castle: string;
  /** Se vuelve de un reto (también de «Volver» en la cuenta del portero): el personaje sale donde estaba. */
  back?: boolean;
}

/** Nombre de cada forma de ganar una llave, para el plano. */
const KEY_LABEL: Readonly<Record<KeyKind, StringKey>> = {
  rescue: 'keyKindRescue',
  painting: 'keyKindPainting',
  room: 'keyKindRoom',
  choice: 'keyKindChoice',
  lookout: 'keyKindLookout',
};

/** Dónde estaba el personaje dentro del castillo al irse a un reto (para volver allí). */
const CASTLE_TILE_KEY = 'castleTile';
interface SavedTile {
  castle: string;
  tile: Point;
}

/** Andar una casilla, como en el mapa (150 ms). */
const STEP_MS = 150;
/** Aventura: la flecha sale tras este rato sin acercarse a lo que toca (debate, punto 6). */
const ARROW_AFTER_MS = 8000;
/** Tinte de lo que está en una sección aún cerrada (gris del Borrón). */
const GREY_TINT = 0x8a8494;

/**
 * Dentro de un castillo (hito 11 y debate del 10 dic, «castillos por dentro
 * para explorar»): se anda. Vestíbulo con el portero y el cuadro de la sabia
 * o el sabio, cuatro secciones en cadena y el salón del trono. Cada llave
 * abre sola su puerta: la llave vuela, la puerta se abre y la sección
 * recupera el color (las cerradas se ven en gris, como las tapó el Borrón).
 * Los planos son texto (`castlePlans.ts`) y las reglas, datos con test
 * (`castleInside.ts`).
 *
 * - Se habla llegando andando o tocando: el panel (HTML, letra clara) es el
 *   de siempre. La «!» marca lo que toca; en Brote la flecha de siempre, en
 *   Aventura solo tras un rato sin acercarse.
 * - Salir a mitad no quita nada: las puertas salen de las llaves guardadas.
 * - El plano de tarjetas es el mapa del castillo (botón «Plano» y tecla M):
 *   lleva andando a lo que ya está abierto.
 * - Antes de cada duelo con el Guardián, el portero cura todos los corazones con
 *   una cuenta, como Olivia (acta del Guardián, 10 dic): para las llaves no.
 * - Con el castillo ganado: todo abierto, revancha sin nota o repetir la prueba (nunca baja).
 * - El retrato de su sabia o sabio (docs/SABIOS.md) cuelga en el vestíbulo: la
 *   primera vez que se entra se presenta sola y da su cromo; luego se vuelve a
 *   escuchar acercándose, y en el trono recuerda su truco para el Guardián.
 */
export class CastleScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private castle!: CastleDefinition;
  private inside!: CastleInside;
  private panel: HTMLElement | undefined;
  private keysLabel: HTMLElement | undefined;
  private rng!: Rng;

  private hero!: Phaser.GameObjects.Image;
  private uni!: Phaser.GameObjects.Image;
  private alert!: Phaser.GameObjects.Image;
  private arrow!: Phaser.GameObjects.Image;
  private tile!: Point;
  private stepFrame = 3;
  private route: Point[] = [];
  /** Con quién hablar al acabar de andar (si se tocó a alguien). */
  private goal: Point | undefined;
  private moving = false;
  /** Panel abierto, puerta abriéndose o diálogo: el personaje no se mueve. */
  private busy = false;
  private keys!: Record<Direction, Phaser.Input.Keyboard.Key[]>;
  private queued: Direction | undefined;
  /** Lo último con lo que se habló solo (al llegar): no vuelve a saltar hasta alejarse. */
  private lastTalk: Point | undefined;
  private sinceCloser = 0;
  private bestDistance = Number.POSITIVE_INFINITY;
  private noteRead = false;

  private doorSprites: Phaser.GameObjects.Image[] = [];
  private throneDoorSprite!: Phaser.GameObjects.Image;
  /** Lo que se dibuja encima del fondo, con su sección (para quitarle el gris al abrirse). */
  private things: { sprite: Phaser.GameObjects.Image; section: number }[] = [];
  /** La capa gris de cada sección aún cerrada. */
  private greys = new Map<number, Phaser.GameObjects.Image>();

  constructor() {
    super('castle');
  }

  init(data: Partial<CastleSceneData> = {}): void {
    const castle = getCastle(data.castle);
    if (castle) this.castle = castle;
  }

  create(data: Partial<CastleSceneData> = {}): void {
    const castle = getCastle(data.castle) ?? this.castle;
    if (!castle) return void this.scene.start('world');
    this.castle = castle;
    this.inside = castleInside(castle.id);
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    ensureFxTextures(this);
    if (!this.textures.exists(HERO_KEY)) createHeroTexture(this, this.progress.outfit);
    playMusic('story');
    clearFx();
    this.rng = createRng(randomSeed());
    this.busy = false;
    this.moving = false;
    this.route = [];
    this.goal = undefined;
    this.queued = undefined;
    this.noteRead = false;
    this.doorSprites = [];
    this.things = [];
    this.greys = new Map();

    // Lo que pasó en el último reto (llave, puerta o Guardián): se apunta antes de dibujar.
    const result = this.takeResult();
    const returning = result !== undefined || data.back === true;
    const saved = this.registry.get(CASTLE_TILE_KEY) as SavedTile | undefined;
    const walk = insideWalkable(this.inside, this.progress.castles);
    this.tile = returning && saved?.castle === castle.id && walk(saved.tile) ? { ...saved.tile } : { ...this.inside.start };

    this.drawInside(result?.openedRoom);
    this.createHud();
    this.setupInput();

    const camera = this.cameras.main;
    const mapW = this.inside.width * TILE_SIZE;
    const mapH = this.inside.height * TILE_SIZE;
    camera.setBackgroundColor('#1b1820');
    camera.setBounds(Math.min(0, (mapW - W) / 2), Math.min(0, (mapH - H) / 2), Math.max(mapW, W), Math.max(mapH, H));
    camera.startFollow(this.hero, true);
    camera.setRoundPixels(true);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.panel?.remove();
      this.keysLabel = undefined;
    });

    // Primera entrada (sin una llave o un duelo que celebrar): el retrato se presenta solo.
    const scholar = scholarOfCastle(castle.id);
    if (result?.openedRoom !== undefined) void this.openDoor(result.openedRoom);
    else if (result?.throneTip !== undefined) this.showThrone(result.throneTip);
    else if (!returning && scholar && !this.progress.scholars.includes(scholar.id)) void this.listenScholar(scholar, false);
    // El artilugio del castillo o de la revancha, si no salió ya en el combate (sin pisar al retrato que se presenta).
    else this.time.delayedCall(600, () => void announceGadgets(this.progress, { bike: false }));
  }

  // ---------------------------------------------------------------- lo que pasó al volver

  /**
   * Lo que pasó en la última llave (combate, cuadro, puerta o sala): se apunta
   * y se celebra. `openedRoom`: la llave es nueva y hay que abrir su puerta a la
   * vista. `throneTip`: se perdió con el Guardián y se vuelve a su panel (con el
   * consejo de Uni si no se paró su golpe fuerte).
   */
  private takeResult(): { openedRoom?: number; throneTip?: boolean } | undefined {
    const result = this.registry.get(CASTLE_RESULT_KEY) as CastleResult | undefined;
    this.registry.remove(CASTLE_RESULT_KEY);
    if (!result || result.castle !== this.castle.id) return undefined;
    if (!result.room) {
      if (result.won || castleProgress(this.progress.castles, this.castle.id).won) return {};
      return { throneTip: result.smashTaken === true };
    }
    const locale = this.progress.locale;
    if (!result.won) {
      banner(tr('castleKeyFailed', locale), 'info', 2600);
      return {};
    }
    const before = castleProgress(this.progress.castles, this.castle.id).keys.length;
    const wasOpen = openDoors(this.progress.castles, this.castle);
    this.progress.castles = winKey(this.progress.castles, this.castle.id, result.room);
    saveProgress(this.progress);
    if (castleProgress(this.progress.castles, this.castle.id).keys.length <= before) return {};
    const room = this.castle.rooms.findIndex((r) => r.id === result.room);
    return room >= 0 && !wasOpen[room] ? { openedRoom: room } : {};
  }

  // ---------------------------------------------------------------- dibujo

  /** El fondo, la capa gris de lo cerrado y todo lo de encima. `opening`: puerta que aún se dibuja cerrada para abrirla a la vista. */
  private drawInside(opening?: number): void {
    const inside = this.inside;
    const castle = this.castle;
    const style = castle.style;
    const state = this.progress.castles;
    this.add.image(0, 0, castleInsideTexture(this, castle.id, style, inside)).setOrigin(0).setDepth(0);

    // Lo que se ve abierto: lo de ahora, salvo la puerta que se va a abrir a la vista.
    const open = openDoors(state, castle);
    const shown = opening === undefined ? state : this.withoutKey(opening);
    const lit = openSections(inside, shown);
    for (let s = 1; s <= inside.throneSection; s++) {
      if (lit.has(s) || !inside.sections.includes(s)) continue;
      this.greys.set(s, this.add.image(0, 0, castleInsideTexture(this, castle.id, style, inside, s)).setOrigin(0).setDepth(0.5));
    }

    inside.doors.forEach((d, i) => {
      const room = castle.rooms[i] as CastleRoom;
      const isOpen = open[i] === true && i !== opening;
      const sprite = this.add.image(this.cx(d), this.cy(d), this.doorTexture(i, isOpen)).setDepth(1);
      this.doorSprites.push(sprite);
      this.things.push({ sprite, section: room.key === 'choice' ? i : sectionAt(inside, d) });
    });
    const keys = Math.min(castleProgress(shown, castle.id).keys.length, castle.keysForThrone);
    this.throneDoorSprite = this.add
      .image(this.cx(inside.throneDoor), this.cy(inside.throneDoor), throneDoorTexture(this, style, keys, castle.keysForThrone, throneOpen(shown, castle)))
      .setDepth(1.1);

    // Trono y Guardián.
    const g = inside.guardian;
    this.addThing(this.add.image(this.cx(g), this.cy(g) + 6, throneTexture(this, style)).setOrigin(0.5, 1).setDepth(1), inside.throneSection);
    this.addThing(this.add.image(this.cx(g), this.cy(g) - 2, mapSpriteKey(castle.guardian as MapSpriteId)).setDepth(1.2), inside.throneSection);

    // Quien da cada llave (la puerta que habla ya está dibujada como puerta).
    castle.rooms.forEach((room, i) => {
      if (room.key === 'choice') return;
      const p = inside.givers[i] as Point;
      this.addThing(this.add.image(this.cx(p), this.cy(p) - (room.who.sprite === 'painting' ? 0 : 2), mapSpriteKey(room.who.sprite)).setDepth(1.2), i);
    });
    this.addThing(this.add.image(this.cx(inside.doorman), this.cy(inside.doorman) - 2, mapSpriteKey(castle.doorman as MapSpriteId)).setDepth(1.2), 0);
    const scholar = scholarOfCastle(castle.id);
    if (scholar && inside.scholar) this.addThing(this.add.image(this.cx(inside.scholar), this.cy(inside.scholar) - 1, insideThingTexture(this, { scholar: scholar.id })).setDepth(1.2), 0);
    // Aventura: Nora ya ha pasado por aquí y ha dejado una nota.
    if (inside.note && this.progress.band === 'older' && !castleProgress(state, castle.id).won) {
      this.addThing(this.add.image(this.cx(inside.note), this.cy(inside.note), insideThingTexture(this, 'note')).setDepth(0.9), sectionAt(inside, inside.note));
    }

    this.hero = this.add.image(this.cx(this.tile), this.cy(this.tile), HERO_KEY, 0).setDepth(2);
    this.uni = this.add.image(this.hero.x - 10, this.hero.y - 12, mapSpriteKey('uni')).setDepth(3);
    if (!reducedMotion()) this.tweens.add({ targets: this.uni, alpha: 0.75, duration: 500, yoyo: true, repeat: -1 });
    this.alert = this.add.image(0, 0, FX_TEXTURES.alert).setDepth(4).setVisible(false);
    if (!reducedMotion()) this.tweens.add({ targets: this.alert, scale: 1.25, duration: 350, yoyo: true, repeat: -1 });
    this.arrow = this.add.image(0, 0, FX_TEXTURES.arrow).setDepth(4).setVisible(false);
  }

  private addThing(sprite: Phaser.GameObjects.Image, section: number): void {
    this.things.push({ sprite, section });
    if (this.greys.has(section)) sprite.setTint(GREY_TINT);
  }

  /** Lo guardado sin la llave de la sala `room` (para dibujar su puerta cerrada antes de abrirla). */
  private withoutKey(room: number): PlayerProgress['castles'] {
    const id = this.castle.rooms[room]?.id;
    const now = castleProgress(this.progress.castles, this.castle.id);
    return { ...this.progress.castles, [this.castle.id]: { ...now, keys: now.keys.filter((k) => k !== id) } };
  }

  private doorTexture(room: number, open: boolean): string {
    const castle = this.castle;
    const def = castle.rooms[room] as CastleRoom;
    if (def.key === 'choice' && !open) return mapSpriteKey('talking-door');
    const d = this.inside.doors[room] as Point;
    const wallAt = (x: number, y: number): boolean => {
      const t = this.inside.tiles[y * this.inside.width + x];
      return t === 'wall' || t === 'torch' || t === 'window';
    };
    const side = wallAt(d.x, d.y - 1) && wallAt(d.x, d.y + 1);
    return insideDoorTexture(this, castle.style, def.key, side, open);
  }

  private cx(p: Point): number {
    return p.x * TILE_SIZE + TILE_SIZE / 2;
  }

  private cy(p: Point): number {
    return p.y * TILE_SIZE + TILE_SIZE / 2;
  }

  // ---------------------------------------------------------------- puertas que se abren

  /**
   * La llave nueva vuela hasta su puerta, la puerta se abre, la sección de
   * detrás recupera el color y se enciende su cerradura en la puerta del
   * trono (debate, punto 7). Con todas, se abre también el trono.
   */
  private async openDoor(room: number): Promise<void> {
    this.busy = true;
    const inside = this.inside;
    const door = inside.doors[room] as Point;
    const locale = this.progress.locale;
    const still = reducedMotion();
    const camera = this.cameras.main;
    await this.wait(still ? 0 : 350);
    if (!still) {
      const key = this.add.image(this.hero.x, this.hero.y - 10, insideThingTexture(this, 'key')).setDepth(5).setScale(1.5);
      camera.stopFollow();
      camera.pan(this.cx(door), this.cy(door), 600, 'Sine.easeInOut');
      await this.tween({ targets: key, x: this.cx(door), y: this.cy(door), duration: 650, ease: 'Sine.easeInOut' });
      key.destroy();
    }
    if (!this.scene.isActive()) return;
    sfx('chest');
    this.doorSprites[room]?.setTexture(this.doorTexture(room, true));
    confetti(30);
    banner(tr('castleDoorOpened', locale), 'win', 1800);
    this.reveal();
    this.refreshThroneDoor();
    await this.wait(still ? 0 : 900);
    if (!this.scene.isActive()) return;
    if (throneOpen(this.progress.castles, this.castle) && this.greys.has(inside.throneSection)) await this.openThroneDoor();
    if (!still) {
      camera.pan(this.hero.x, this.hero.y, 500, 'Sine.easeInOut', false, (_c, p) => {
        if (p === 1) camera.startFollow(this.hero, true);
      });
      await this.wait(520);
    }
    this.busy = false;
  }

  /** Con todas las llaves: la puerta grande del trono se abre a la vista. */
  private async openThroneDoor(): Promise<void> {
    const still = reducedMotion();
    if (!still) {
      this.cameras.main.pan(this.cx(this.inside.throneDoor), this.cy(this.inside.throneDoor), 500, 'Sine.easeInOut');
      await this.wait(550);
    }
    sfx('levelUp');
    this.refreshThroneDoor();
    this.reveal();
    banner(tr('castleThroneDoorOpened', this.progress.locale), 'win', 2000);
    await this.wait(still ? 0 : 900);
  }

  /** Quita el gris de las secciones a las que ya se llega. */
  private reveal(): void {
    const lit = openSections(this.inside, this.progress.castles);
    for (const [s, grey] of [...this.greys]) {
      if (!lit.has(s)) continue;
      this.greys.delete(s);
      if (reducedMotion()) grey.destroy();
      else this.tweens.add({ targets: grey, alpha: 0, duration: 700, onComplete: () => grey.destroy() });
      for (const t of this.things) if (t.section === s) t.sprite.clearTint();
    }
  }

  private refreshThroneDoor(): void {
    const castle = this.castle;
    const keys = Math.min(castleProgress(this.progress.castles, castle.id).keys.length, castle.keysForThrone);
    this.throneDoorSprite.setTexture(throneDoorTexture(this, castle.style, keys, castle.keysForThrone, throneOpen(this.progress.castles, castle)));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => (ms <= 0 ? resolve() : this.time.delayedCall(ms, resolve)));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }));
  }

  // ---------------------------------------------------------------- interfaz HTML

  /** Arriba: el nombre, las llaves y los botones «Plano» y «Salir». Abajo, el panel (escondido mientras se anda). */
  private createHud(): void {
    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    const locale = this.progress.locale;
    const hud = el('div', 'castle-hud');
    hud.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.keysLabel = el('p', 'castle-hud-keys');
    this.keysLabel.setAttribute('role', 'status');
    hud.append(el('p', 'castle-hud-name', this.castle.name[locale]), this.keysLabel);
    const map = button(tr('castleMapButton', locale), 'btn btn-small world-button castle-map-button', () => this.showPlan());
    const exit = button(tr('castleExit', locale), 'btn btn-small world-button castle-exit-button', () => this.leave());
    this.panel = el('div', 'panel castle-panel');
    this.panel.hidden = true;
    ui.replaceChildren(hud, map, exit, this.panel);
    this.refreshKeys();
  }

  private refreshKeys(): void {
    if (!this.keysLabel) return;
    const castle = this.castle;
    const n = Math.min(castleProgress(this.progress.castles, castle.id).keys.length, castle.keysForThrone);
    this.keysLabel.setAttribute('aria-label', trf('castleKeys', this.progress.locale, { n, total: castle.keysForThrone }));
    this.keysLabel.replaceChildren(...Array.from({ length: castle.keysForThrone }, (_, i) => el('span', i < n ? 'castle-key castle-key-on' : 'castle-key', '🔑')));
  }

  /** Abre el panel de abajo con estos hijos (el personaje se para). */
  private openPanel(children: HTMLElement[]): void {
    const panel = this.panel;
    if (!panel) return;
    this.busy = true;
    this.route = [];
    this.goal = undefined;
    panel.replaceChildren(...children);
    panel.hidden = false;
    panel.querySelector<HTMLElement>('.btn-primary')?.focus();
  }

  /** Cierra el panel y se vuelve a andar. */
  private closePanel(): void {
    if (!this.panel) return;
    this.panel.hidden = true;
    this.panel.replaceChildren();
    this.busy = false;
    this.queued = undefined;
  }

  private leave(): void {
    this.registry.remove(CASTLE_TILE_KEY);
    this.scene.start('world');
  }

  /**
   * El plano: las salas con su llave y el trono, como mapa del castillo.
   * Tocar algo ya abierto lleva andando hasta allí; lo cerrado dice qué llave
   * lo abre (nadie se salta una puerta, nadie se pierde).
   */
  private showPlan(): void {
    if (this.moving || dialogOpen()) return;
    const locale = this.progress.locale;
    const castle = this.castle;
    const state = castleProgress(this.progress.castles, castle.id);
    const next = nextRoom(this.progress.castles, castle);
    const lit = openSections(this.inside, this.progress.castles);
    const title = el('p', 'panel-title', castle.name[locale]);
    const keys = el('p', 'castle-keys', trf('castleKeys', locale, { n: Math.min(state.keys.length, castle.keysForThrone), total: castle.keysForThrone }));
    const plan = el('div', 'castle-plan');
    const scholar = scholarOfCastle(castle.id);
    if (scholar) plan.append(this.scholarCard(scholar));
    castle.rooms.forEach((room, i) => plan.append(this.roomCard(room, i, state.keys.includes(room.id), next !== 'throne' && next?.id === room.id, lit.has(i))));
    plan.append(this.throneCard(next === 'throne'));
    const children: HTMLElement[] = [title, keys, plan];
    // Aventura: Nora va siempre un paso por delante y deja notas firmadas con un cero.
    if (this.progress.band === 'older' && !state.won) children.push(el('p', 'castle-nora', tr('castleNora', locale)));
    children.push(row(button(tr('back', locale), 'btn btn-primary', () => this.closePanel()), button(tr('castleBack', locale), 'btn btn-quiet', () => this.leave())));
    this.openPanel(children);
  }

  private roomCard(room: CastleRoom, index: number, have: boolean, isNext: boolean, reachable: boolean): HTMLElement {
    const locale = this.progress.locale;
    const before = this.castle.rooms[index - 1];
    const lockedText = before ? `🔒 ${trf('castleRoomLocked', locale, { room: before.name[locale] })}` : '';
    const card = button('', `castle-room${have ? ' castle-room-done' : ''}${isNext ? ' castle-room-next' : ''}${reachable ? '' : ' castle-room-locked'}`, () => {
      if (!reachable) return void banner(lockedText, 'info', 2400);
      this.closePanel();
      this.goTo(this.inside.givers[index] as Point, index);
    });
    const state = have ? `🔑 ${tr('castleKeyHave', locale)}` : !reachable ? lockedText : isNext ? `✨ ${tr('castleKeyNext', locale)}` : ' ';
    card.setAttribute('aria-label', `${room.name[locale]}. ${tr(KEY_LABEL[room.key], locale)}. ${state}${reachable ? `. ${tr('castleGoThere', locale)}` : ''}`);
    card.append(
      spriteCanvas(room.who.sprite, 'castle-room-art'),
      el('span', 'castle-room-name', room.name[locale]),
      el('span', 'castle-room-kind', tr(KEY_LABEL[room.key], locale)),
      el('span', 'castle-room-state', state),
    );
    return card;
  }

  /** El retrato de su sabia o sabio: no da llave; se escucha cuando se quiera (y la primera vez, sola). */
  private scholarCard(scholar: ScholarDefinition): HTMLElement {
    const locale = this.progress.locale;
    const met = this.progress.scholars.includes(scholar.id);
    const card = button('', `castle-room castle-scholar${met ? '' : ' castle-scholar-new'}`, () => {
      sfx('tap');
      this.closePanel();
      void this.listenScholar(scholar, true);
    });
    card.setAttribute('aria-label', scholarLabel(scholar, locale));
    card.append(
      scholarPortraitCanvas(scholar.id, 'castle-room-art castle-scholar-art'),
      el('span', 'castle-room-name', scholar.short[locale]),
      el('span', 'castle-room-kind', scholar.job[locale]),
      el('span', 'castle-room-state', met ? `🔊 ${tr('scholarListen', locale)}` : `✨ ${tr('scholarNew', locale)}`),
    );
    return card;
  }

  private throneCard(isNext: boolean): HTMLElement {
    const locale = this.progress.locale;
    const castle = this.castle;
    const open = throneOpen(this.progress.castles, castle);
    const won = castleProgress(this.progress.castles, castle.id).won;
    const guardian = characterName(castle.guardian)[locale];
    const state = won ? `🔔 ${tr('castleWonLabel', locale)}` : open ? trf('castleThroneOpen', locale, { guardian }) : trf('castleThroneLocked', locale, { n: castle.keysForThrone });
    const card = button('', `castle-room castle-throne${open ? '' : ' castle-room-locked'}${isNext ? ' castle-room-next' : ''}${won ? ' castle-room-done' : ''}`, () => {
      if (!open) return void banner(state, 'info', 2400);
      this.closePanel();
      this.goTo(this.inside.guardian, this.inside.throneSection);
    });
    card.setAttribute('aria-label', `${tr('castleThrone', locale)}. ${state}${open ? `. ${tr('castleGoThere', locale)}` : ''}`);
    card.append(spriteCanvas(castle.guardian as MapSpriteId, 'castle-room-art'), el('span', 'castle-room-name', tr('castleThrone', locale)), el('span', 'castle-room-state', state));
    return card;
  }

  /** Escucha al retrato (con su truco si `tip`). */
  private async listenScholar(scholar: ScholarDefinition, tip: boolean): Promise<void> {
    this.busy = true;
    await visitScholar(scholar, { tip });
    if (!this.scene.isActive()) return;
    this.progress = loadProgress();
    this.busy = false;
    this.lastTalk = this.inside.scholar;
  }

  /** El portero: el punto débil del Guardián y cómo va el castillo. */
  private showDoorman(): void {
    const locale = this.progress.locale;
    const castle = this.castle;
    const who = el('div', 'castle-who');
    const lines = el('div', 'castle-lines');
    lines.append(el('p', 'castle-line', `${tr('castleWeakness', locale)}: ${castle.weakness[locale]}`), el('p', 'castle-line', tr('castleDoormanHelp', locale)));
    who.append(portraitCanvas(castle.doorman as PortraitId, 'castle-who-art'), lines);
    this.openPanel([el('p', 'panel-title', characterName(castle.doorman)[locale]), who, button(tr('back', locale), 'btn btn-primary', () => this.closePanel())]);
  }

  /** Una sala: quien da la llave dice lo suyo y se elige empezar (o, en la puerta, cómo). */
  private showRoom(room: CastleRoom): void {
    const locale = this.progress.locale;
    const have = castleProgress(this.progress.castles, this.castle.id).keys.includes(room.id);
    const who = el('div', 'castle-who');
    who.append(spriteCanvas(room.who.sprite, 'castle-who-art'), el('p', 'castle-line', room.who.line[locale]));
    const actions: HTMLElement[] = [];
    if (room.key === 'choice') {
      actions.push(el('p', 'castle-choice', tr('castleChoiceAsk', locale)));
      actions.push(row(button(tr('castleChoiceQuestions', locale), 'btn btn-primary', () => this.startRiddles(room, 3, true)), button(tr('castleChoiceDuel', locale), 'btn btn-primary', () => this.startKeyBattle(room))));
    } else {
      actions.push(button(tr('castleGo', locale), 'btn btn-primary', () => this.startKey(room)));
    }
    this.openPanel([
      el('p', 'panel-title', room.name[locale]),
      who,
      ...(have ? [el('p', 'castle-again', tr('castleKeyAgain', locale))] : []),
      ...actions,
      button(tr('back', locale), 'btn btn-quiet', () => this.closePanel()),
    ]);
  }

  /**
   * El salón del trono: el punto débil del Guardián, lo que quita su golpe
   * fuerte y el duelo (o, ya ganado, revancha y repetir la prueba). `tip`: se
   * acaba de perder sin parar el golpe fuerte; Uni lo recuerda.
   */
  private showThrone(tip = false): void {
    const castle = this.castle;
    if (!throneOpen(this.progress.castles, castle)) return;
    const locale = this.progress.locale;
    const won = castleProgress(this.progress.castles, castle.id).won;
    const guardian = characterName(castle.guardian)[locale];
    const smash = guardianSmash(castle, guardianLosses(this.progress.castles, castle.id));
    const who = el('div', 'castle-who');
    const lines = el('div', 'castle-lines');
    lines.append(el('p', 'castle-line', `${tr('castleWeakness', locale)}: ${castle.weakness[locale]}`), el('p', 'castle-line castle-smash', trf('castleSmash', locale, { n: smash })));
    who.append(spriteCanvas(castle.guardian as MapSpriteId, 'castle-who-art'), lines);
    const uni = el('div', 'castle-who castle-uni');
    uni.setAttribute('role', 'status');
    uni.append(portraitCanvas('uni', 'castle-who-art castle-uni-art'), el('p', 'castle-line', trf('castleUniTip', locale, { n: smash })));
    const best = this.progress.exams[castle.id];
    this.openPanel([
      el('p', 'panel-title', tr('castleThrone', locale)),
      who,
      // Tras perder sin parar el golpe fuerte, el consejo de Uni ocupa el sitio del truco (una sola ayuda en pantalla).
      ...(tip && !won ? [uni] : this.scholarTip()),
      ...(best ? [el('p', 'castle-best', `${'★'.repeat(best.stars)}${'☆'.repeat(3 - best.stars)}`)] : []),
      ...(won
        ? [row(button(tr('castleRematch', locale), 'btn btn-primary', () => void this.startGuardian({ rematch: true })), button(tr('castleRetest', locale), 'btn', () => void this.startGuardian({ retest: true })))]
        : [button(trf('castleFight', locale, { guardian }), 'btn btn-primary', () => void this.startGuardian({}))]),
      row(button(`🎒 ${tr('backpackOpen', locale)}`, 'btn', () => void this.openBackpack()), button(tr('back', locale), 'btn btn-quiet', () => this.closePanel())),
    ]);
  }

  /** 🎒 Antes del Guardián se prepara la mochila; al cerrar se vuelve al trono. */
  private async openBackpack(): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    sfx('tap');
    await openBackpackPanel(ui);
    this.progress = loadProgress();
    this.showThrone();
  }

  /** En el trono, el retrato pequeño de su sabia o sabio con el truco para el Guardián. */
  private scholarTip(): HTMLElement[] {
    const scholar = scholarOfCastle(this.castle.id);
    if (!scholar) return [];
    const locale = this.progress.locale;
    const box = el('div', 'castle-who castle-scholar-tip');
    box.append(scholarPortraitCanvas(scholar.id, 'castle-who-art castle-scholar-art'), el('p', 'castle-line', `${tr('scholarTip', locale)} (${scholar.short[locale]}): ${scholar.tip[locale]}`));
    return [box];
  }

  // ---------------------------------------------------------------- andar

  private setupInput(): void {
    const keyboard = this.input.keyboard;
    const K = Phaser.Input.Keyboard.KeyCodes;
    const add = (...codes: number[]): Phaser.Input.Keyboard.Key[] => (keyboard ? codes.map((c) => keyboard.addKey(c)) : []);
    this.keys = { up: add(K.UP, K.W), down: add(K.DOWN, K.S), left: add(K.LEFT, K.A), right: add(K.RIGHT, K.D) };
    for (const direction of Object.keys(this.keys) as Direction[]) {
      for (const key of this.keys[direction]) key.on('down', () => (this.queued = direction));
    }
    keyboard?.addKey(K.M).on('down', () => {
      if (!this.busy) this.showPlan();
    });
    keyboard?.addKey(K.ESC).on('down', () => {
      if (this.panel && !this.panel.hidden) this.closePanel();
    });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (this.busy || dialogOpen()) return;
      const target = { x: Math.floor(pointer.worldX / TILE_SIZE), y: Math.floor(pointer.worldY / TILE_SIZE) };
      const thing = thingAt(this.inside, target);
      // Tocar a alguien (o una puerta cerrada): ir a su lado y hablar al llegar.
      if (thing && thing.kind !== 'note' && thing.kind !== 'exit' && !insideWalkable(this.inside, this.progress.castles)(target)) {
        const section = thing.kind === 'giver' ? thing.room : thing.kind === 'guardian' ? this.inside.throneSection : undefined;
        this.goTo(target, section);
        return;
      }
      this.goal = undefined;
      this.route = insidePath(this.inside, this.progress.castles, this.tile, target);
    });
  }

  /** Va andando junto a `p` (por el lado de su sección) y habla con él al llegar. */
  private goTo(p: Point, section?: number): void {
    const spot = talkSpot(this.inside, p, section) ?? p;
    this.goal = p;
    this.route = insidePath(this.inside, this.progress.castles, this.tile, spot);
    if (this.route.length === 0) this.arrive();
  }

  override update(_time: number, delta: number): void {
    this.updateGuides(delta);
    if (this.moving || this.busy || dialogOpen()) return;
    const pressed = this.pressedDirection() ?? this.queued;
    this.queued = undefined;
    if (pressed !== undefined) {
      this.route = [];
      this.goal = undefined;
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pressed] as [number, number];
      const to = { x: this.tile.x + d[0], y: this.tile.y + d[1] };
      if (insideWalkable(this.inside, this.progress.castles)(to)) this.walkTo(to);
      else this.bump(to, pressed);
      return;
    }
    const next = this.route.shift();
    if (next !== undefined) this.walkTo(next);
  }

  private pressedDirection(): Direction | undefined {
    return (Object.keys(this.keys) as Direction[]).find((d) => this.keys[d].some((key) => key.isDown));
  }

  /** Uni detrás del personaje, la «!» encima de lo que toca y la flecha (Brote siempre; Aventura tras un rato). */
  private updateGuides(delta: number): void {
    const tx = this.hero.x - (this.hero.flipX ? -10 : 10);
    const ty = this.hero.y - 12;
    this.uni.x += (tx - this.uni.x) * 0.12;
    this.uni.y += (ty - this.uni.y) * 0.12;
    const target = this.busy ? undefined : insideTarget(this.inside, this.progress.castles);
    if (!target) {
      this.alert.setVisible(false);
      this.arrow.setVisible(false);
      return;
    }
    this.alert.setVisible(true).setPosition(this.cx(target.point), this.cy(target.point) - 16);
    const distance = Math.abs(target.point.x - this.tile.x) + Math.abs(target.point.y - this.tile.y);
    if (distance < this.bestDistance) {
      this.bestDistance = distance;
      this.sinceCloser = 0;
    } else this.sinceCloser += delta;
    const wantArrow = this.progress.band !== 'older' || this.sinceCloser >= ARROW_AFTER_MS;
    if (wantArrow && distance > 3) {
      const angle = Math.atan2(this.cy(target.point) - this.hero.y, this.cx(target.point) - this.hero.x);
      this.arrow.setVisible(true).setRotation(angle).setPosition(this.hero.x + Math.cos(angle) * 18, this.hero.y + Math.sin(angle) * 18);
    } else this.arrow.setVisible(false);
  }

  /** Anda una casilla hasta `to`. */
  private walkTo(to: Point): void {
    if (to.x < this.tile.x) this.hero.setFlipX(true);
    if (to.x > this.tile.x) this.hero.setFlipX(false);
    this.tile = to;
    this.moving = true;
    if (!reducedMotion()) {
      this.stepFrame = this.stepFrame === 1 ? 3 : 1;
      this.hero.setFrame(this.stepFrame);
    }
    this.tweens.add({
      targets: this.hero,
      x: this.cx(to),
      y: this.cy(to),
      duration: STEP_MS,
      onComplete: () => {
        this.moving = false;
        this.hero.setFrame(0);
        this.arrive();
      },
    });
  }

  /** Al pisar una casilla: salir, leer la nota, o hablar con quien toca si está al lado. */
  private arrive(): void {
    const inside = this.inside;
    const here = thingAt(inside, this.tile);
    if (here?.kind === 'exit') return this.leave();
    if (here?.kind === 'note' && this.progress.band === 'older' && !this.noteRead) {
      this.noteRead = true;
      banner(tr('castleNora', this.progress.locale), 'info', 4200);
    }
    if (this.lastTalk && Math.abs(this.lastTalk.x - this.tile.x) + Math.abs(this.lastTalk.y - this.tile.y) > 1) this.lastTalk = undefined;
    // Al acabar de andar hacia alguien que se tocó: se habla con él.
    if (this.route.length === 0 && this.goal) {
      const goal = this.goal;
      this.goal = undefined;
      if (Math.abs(goal.x - this.tile.x) + Math.abs(goal.y - this.tile.y) === 1) return this.interact(goal);
    }
    // Lo que toca, si está al lado y no se acaba de hablar con ello: se abre solo.
    const target = insideTarget(inside, this.progress.castles);
    if (this.route.length === 0 && target && !this.same(target.point, this.lastTalk) && canTalk(inside, this.tile, target.point)) this.interact(target.point);
  }

  /** Andar contra algo que no se pisa: si es alguien o una puerta, se habla con ello. */
  private bump(to: Point, facing: Direction): void {
    if (facing === 'left') this.hero.setFlipX(true);
    if (facing === 'right') this.hero.setFlipX(false);
    if (thingAt(this.inside, to)) this.interact(to);
  }

  private same(a: Point | undefined, b: Point | undefined): boolean {
    return a !== undefined && b !== undefined && a.x === b.x && a.y === b.y;
  }

  /** Hablar con lo que hay en `p` (el personaje está al lado). */
  private interact(p: Point): void {
    const thing: InsideThing | undefined = thingAt(this.inside, p);
    if (!thing) return;
    const locale = this.progress.locale;
    this.lastTalk = p;
    switch (thing.kind) {
      case 'giver': {
        if (!canTalk(this.inside, this.tile, p)) {
          // La puerta que habla desde el otro lado (ya abierta, se cruza sin más).
          if (!insideWalkable(this.inside, this.progress.castles)(p)) banner(tr('castleOtherSide', locale), 'info', 3000);
          return;
        }
        const room = this.castle.rooms[thing.room];
        if (room && (room.key !== 'choice' || !openDoors(this.progress.castles, this.castle)[thing.room])) this.showRoom(room);
        return;
      }
      case 'door': {
        if (openDoors(this.progress.castles, this.castle)[thing.room]) return;
        sfx('wrong');
        const room = this.castle.rooms[thing.room];
        if (room) banner(trf('castleDoorLocked', locale, { room: room.name[locale] }), 'info', 3000);
        return;
      }
      case 'throneDoor': {
        if (throneOpen(this.progress.castles, this.castle)) return;
        sfx('wrong');
        const have = castleProgress(this.progress.castles, this.castle.id).keys.length;
        banner(trf('castleThroneDoorLocked', locale, { total: this.castle.keysForThrone, n: Math.max(0, this.castle.keysForThrone - have) }), 'info', 3000);
        return;
      }
      case 'doorman':
        return this.showDoorman();
      case 'scholar': {
        const scholar = scholarOfCastle(this.castle.id);
        if (scholar) void this.listenScholar(scholar, true);
        return;
      }
      case 'guardian':
        if (canTalk(this.inside, this.tile, p)) this.showThrone();
        return;
      default:
        return;
    }
  }

  // ---------------------------------------------------------------- retos

  /** Apunta dónde está el personaje para volver allí después del reto. */
  private rememberTile(): void {
    const saved: SavedTile = { castle: this.castle.id, tile: { ...this.tile } };
    this.registry.set(CASTLE_TILE_KEY, saved);
  }

  private startKey(room: CastleRoom): void {
    if (room.key === 'painting') return this.startRiddles(room, 1, false);
    this.rememberTile();
    if (room.key === 'room') return void this.scene.start('puzzle', { castleRoom: { castle: this.castle.id, room: room.id } });
    this.startKeyBattle(room);
  }

  private startRiddles(room: CastleRoom, need: number, plain: boolean): void {
    sfx('step');
    this.rememberTile();
    this.scene.start('riddle', { castle: this.castle.id, room: room.id, need, plain });
  }

  /** Sin corazones no se lucha: hay que ir a curarse a la casa del corazón (lo ganado se queda). */
  private canFightNow(): boolean {
    if (canFight(loadProgress().hearts ?? undefined)) return true;
    sfx('wrong');
    banner(tr('heartsNone', this.progress.locale), 'info', 2600);
    return false;
  }

  /** Rescate, vigía o el duelo de la puerta: un combate con cuentas del motor (con repaso si sabe algo de antes). */
  private startKeyBattle(room: CastleRoom): void {
    if (!this.canFightNow()) return;
    this.rememberTile();
    const pick = keyPicks(this.progress.profile, this.rng, 1)[0] ?? { skill: 'add-within-10', slot: 'current' as const };
    const creature = this.rng.pick(creaturesForSkill(pick.skill)).id;
    const data: EncounterData = { wandererId: -1, data: { creature, skill: pick.skill, slot: pick.slot }, story: { where: 'castle', castle: this.castle.id, room: room.id } };
    this.scene.start('battle', data);
  }

  /**
   * Antes de cada duelo con el Guardián (también la revancha y repetir la
   * prueba): si falta algún corazón, el portero pide una cuenta como Olivia y
   * cura todos, también los de más, y el duelo empieza enseguida (en
   * `RestScene`). Con todos, «¡Suerte!» y se entra directo. Por eso entrar al
   * trono ya no pide tener un corazón (acta del Guardián, tema 2).
   */
  private async startGuardian(mode: { rematch?: boolean; retest?: boolean }): Promise<void> {
    const castle = this.castle;
    const data = this.guardianBattle(mode);
    const scenes: SceneId[] = !mode.rematch && !mode.retest ? [castle.scenes.throne] : [];
    const progress = loadProgress();
    const now = throneHearts(progress.band, progress.hearts ?? undefined, extraHearts(heartPieces(progress.roomsDone)));
    this.rememberTile();
    if ((progress.hearts ?? now.max) < now.max) {
      const doorman: RestSceneData = { doorman: { castle: castle.id, battle: data, scenes } };
      sfx('step');
      this.scene.start('rest', doorman);
      return;
    }
    banner(tr('doormanReady', this.progress.locale), 'win', 1800);
    if (scenes.length > 0) {
      this.panel?.setAttribute('hidden', '');
      await playScenes(scenes);
    }
    if (!this.scene.isActive()) return;
    this.scene.start('battle', data);
  }

  /** El combate con el Guardián: la criatura de relleno no se ve (el Guardián la sustituye). */
  private guardianBattle(mode: { rematch?: boolean; retest?: boolean }): EncounterData {
    const castle = this.castle;
    const pick = keyPicks(this.progress.profile, this.rng, 1)[0] ?? { skill: castle.skills[0] ?? 'add-within-10', slot: 'current' as const };
    const data: EncounterData = {
      wandererId: -1,
      data: { creature: 'problemus-cuentin', skill: pick.skill, slot: pick.slot },
      story: { where: 'guardian', castle: castle.id, ...(mode.rematch ? { rematch: true } : {}), ...(mode.retest ? { retest: true } : {}) },
    };
    return data;
  }
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function row(...children: HTMLElement[]): HTMLElement {
  const node = el('div', 'row');
  node.append(...children);
  return node;
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  if (label) node.textContent = label;
  node.addEventListener('pointerdown', (e) => e.stopPropagation());
  node.addEventListener('click', onClick);
  return node;
}
