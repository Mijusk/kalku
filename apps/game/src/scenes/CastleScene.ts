import { flushGrowthNews } from '../growthNews';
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
  insideSpawn,
  insideTarget,
  insideWalkable,
  KEY_EXERCISES,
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
  type InsideMotif,
  type InsideThing,
  type KeyKind,
  type ScholarDefinition,
} from '@kalku/content';
import { createRng, randomSeed, type Rng } from '@kalku/exercises';
import { drawInsideDoor, type InsideOpener, type MapSpriteId, type PortraitId } from '@kalku/art';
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
  motifTexture,
  sleepTexture,
  throneDoorTexture,
  throneTexture,
  TILE_SIZE,
} from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { scholarLabel, visitScholar } from '../scholarVisit';
import { playScenes } from '../storyFlow';
import { dialogOpen } from '../ui/DialogBox';
import { CanvasTags } from '../ui/canvasTags';
import { banner, clearFx, reducedMotion } from '../ui/fx';
import { glyph, richText, withIcon, type Glyph } from '../ui/icons';
import { stripIconMarks } from '../iconText';
import { scholarPortraitCanvas } from '../ui/scholarCanvas';
import { gridCanvas, portraitCanvas, spriteCanvas } from '../ui/spriteCanvas';
import { CASTLE_RESULT_KEY, type CastleResult, type EncounterData } from '../worldState';
import type { RestSceneData } from './RestScene';
import { ensureFxTextures, FX_TEXTURES } from './battleFx';
import '../ui/castle.css';
import '../ui/scholars.css';
import { announceGadgets } from '../gadgetNews';
import { openBackpackPanel } from '../ui/BackpackPanel';
import { fitWorldView } from './worldViewport';
import { TouchMove } from '../input/touchMove';
import { TapMarker } from './tapMarker';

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
 * El momento de abrir (acta, punto 8): uno solo, que se corta tocando. La
 * primera llave de cada castillo, 1,5 s; las demás, 1 s.
 */
const MOMENT_FIRST_MS = 1500;
const MOMENT_MS = 1000;
/** «Lo que llevas despertado» al volver otro día y el trono visto desde abajo: 2 s como mucho. */
const RECAP_MS = 1800;

/** Qué dice Uni al abrirse el paso, según lo que lo cierra. */
const OPENED: Readonly<Record<InsideOpener, StringKey>> = {
  door: 'castleOpenedDoor',
  portcullis: 'castleOpenedPortcullis',
  bridge: 'castleOpenedBridge',
  ladder: 'castleOpenedLadder',
  sluice: 'castleOpenedSluice',
  hatch: 'castleOpenedHatch', lift: 'castleOpenedLift', mirror: 'castleOpenedMirror', cloud: 'castleOpenedCloud', gears: 'castleOpenedGears',
};

/**
 * Dentro de un castillo (hito 11 y acta del debate del 10 dic, «castillos por
 * dentro para explorar», `docs/CASTILLOS.md`): se anda. Vestíbulo con el
 * portero y el cuadro de la sabia o el sabio, cuatro secciones en cadena y el
 * salón del trono. Cada castillo tiene su forma y su manera de abrir
 * (puerta, rastrillo, puente, escala, compuerta). Los planos son texto
 * (`castlePlans.ts`) y las reglas, datos con test (`castleInside.ts`).
 *
 * - Las secciones cerradas duermen bajo la manta del Borrón: en gris, con
 *   «Zz», respirando despacio. Al ganar una llave hay un solo momento, que se
 *   corta tocando: la llave vuela, la cerradura del trono cuenta con Uni y la
 *   sección se despierta (la manta se levanta y la cosa contable recupera su
 *   número en letra clara).
 * - El panel solo se abre con quien lleva la «!» o tocando a alguien (en una
 *   zona de 3 × 3 casillas); al chocar con otro, un globo pequeño. En Brote la
 *   flecha de siempre, en Aventura solo tras un rato sin acercarse. El botón
 *   «Ir» (los dos tramos) lleva andando a lo que toca, con Uni delante.
 * - Volver otro día: «Lo que llevas despertado» (Uni vuela de la entrada por
 *   lo ya abierto) y se aparece al principio de la sección que toca. En la
 *   torre y las terrazas, la primera vez se ve el trono allá arriba.
 * - Con las llaves, quien te dio cada una espera junto al trono mirando al
 *   Guardián (el público): solo aplaude al ganar.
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
  /** Moverse con el dedo (tocar o joystick) y la marca de la casilla tocada. */
  private touch!: TouchMove;
  private marker!: TapMarker;
  /** Último empujón del joystick contra algo (para no repetirlo en cada fotograma). */
  private stickBump = { key: '', at: 0 };
  /** Lo último con lo que se habló solo (al llegar): no vuelve a saltar hasta alejarse. */
  private lastTalk: Point | undefined;
  private sinceCloser = 0;
  private bestDistance = Number.POSITIVE_INFINITY;
  private noteRead = false;

  private doorSprites: Phaser.GameObjects.Image[] = [];
  private throneDoorSprite!: Phaser.GameObjects.Image;
  /** Lo que se dibuja encima del fondo, con su sección (para quitarle el gris al abrirse). */
  private things: { sprite: Phaser.GameObjects.Image; section: number }[] = [];
  /** La capa gris de cada sección aún cerrada (la manta del Borrón). */
  private greys = new Map<number, Phaser.GameObjects.Image>();
  /** Los «Zz» de lo que duerme en cada sección cerrada. */
  private sleepers = new Map<number, Phaser.GameObjects.Image[]>();
  /** La cosa contable de cada sección. */
  private motifs: { sprite: Phaser.GameObjects.Image; motif: InsideMotif; awake: boolean }[] = [];
  /** Quien te dio cada llave, junto al trono. */
  private audience: Phaser.GameObjects.Image[] = [];
  /** Los números de las cosas contables despiertas, en letra clara encima del dibujo. */
  private tags: CanvasTags | undefined;
  private lastScroll = '';
  private goButton: HTMLButtonElement | undefined;
  /** Uni va delante (botón «Ir»). */
  private uniAhead = false;
  /** Hay un momento (abrir, repaso, trono desde abajo) que se puede cortar tocando. */
  private inMoment = false;
  private skipped = false;
  private momentDone: (() => void) | undefined;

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
    // «¡Ha crecido!» que esperaba (tras el Guardián, #177).
    this.time.delayedCall(900, () => flushGrowthNews());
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
    this.sleepers = new Map();
    this.motifs = [];
    this.audience = [];
    this.lastScroll = '';
    this.uniAhead = false;
    this.pokeGoal = undefined;
    this.lastTalk = undefined;
    this.bestDistance = Number.POSITIVE_INFINITY;
    this.sinceCloser = 0;
    this.inMoment = false;
    this.skipped = false;
    this.momentDone = undefined;
    this.tags = new CanvasTags(() => this.scale.width);

    // Lo que pasó en el último reto (llave, puerta o Guardián): se apunta antes de dibujar.
    const result = this.takeResult();
    const returning = result !== undefined || data.back === true;
    const saved = this.registry.get(CASTLE_TILE_KEY) as SavedTile | undefined;
    const walk = insideWalkable(this.inside, this.progress.castles);
    const now = castleProgress(this.progress.castles, castle.id);
    // Otro día, con llaves: se aparece al principio de la sección que toca (acta, punto 4).
    const comingBack = !returning && now.keys.length > 0 && !now.won;
    if (returning && saved?.castle === castle.id && walk(saved.tile)) this.tile = { ...saved.tile };
    else if (comingBack) this.tile = insideSpawn(this.inside, this.progress.castles);
    else this.tile = { ...this.inside.start };

    this.drawInside(result?.openedRoom);
    this.createHud();
    this.setupInput();

    const camera = this.cameras.main;
    camera.setBackgroundColor('#1b1820');
    // Mundo de cerca (revisión del 13 dic): el castillo llena la pantalla sin bandas negras y
    // con el personaje grande, como el mapa. Para verlo entero está «Plano».
    // Se deja de escuchar antes de que `fitWorldView` devuelva el juego a 480 × 270 al cerrar.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.fitBounds, this));
    fitWorldView(this, document.getElementById('game'));
    this.fitBounds();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitBounds, this);
    camera.startFollow(this.hero, true);
    camera.setRoundPixels(true);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.panel?.remove();
      this.keysLabel = undefined;
      this.goButton = undefined;
      this.tags?.destroy();
      this.tags = undefined;
      document.querySelector('#game .castle-bubble')?.remove();
    });

    if (result?.openedRoom !== undefined) void this.openDoor(result.openedRoom);
    else if (result?.throneTip !== undefined) this.showThrone(result.throneTip);
    else if (result?.cheer) this.cheer();
    else if (comingBack) void this.recap().then(() => this.meetScholarIfNew());
    else if (!returning) void this.firstEntry(now.keys.length === 0 && !now.won);
    // El artilugio del castillo o de la revancha, si no salió ya en el combate.
    else this.time.delayedCall(600, () => void announceGadgets(this.progress, { bike: false }));
  }

  /**
   * Entrar por la puerta grande: en la torre y las terrazas se ve primero el
   * trono allá arriba; la primera vez, el retrato se presenta solo; y Uni
   * cuenta que las salas duermen.
   */
  private async firstEntry(fresh: boolean): Promise<void> {
    if (fresh && this.inside.reading === 'up') await this.throneFromBelow();
    if (!this.scene.isActive()) return;
    await this.meetScholarIfNew();
    if (fresh && this.scene.isActive()) banner(tr('castleSleeping', this.progress.locale), 'info', 3200);
  }

  /** La primera vez, el retrato de la sabia o el sabio se presenta solo; si no, sale el artilugio nuevo si lo hay. */
  private async meetScholarIfNew(): Promise<void> {
    if (!this.scene.isActive()) return;
    const scholar = scholarOfCastle(this.castle.id);
    if (scholar && !this.progress.scholars.includes(scholar.id)) await this.listenScholar(scholar, false);
    else this.time.delayedCall(600, () => void announceGadgets(this.progress, { bike: false }));
  }

  // ---------------------------------------------------------------- lo que pasó al volver

  /**
   * Lo que pasó en la última llave (combate, cuadro, puerta o sala): se apunta
   * y se celebra. `openedRoom`: la llave es nueva y hay que abrir su puerta a la
   * vista. `throneTip`: se perdió con el Guardián y se vuelve a su panel (con el
   * consejo de Uni si no se paró su golpe fuerte).
   */
  private takeResult(): { openedRoom?: number; throneTip?: boolean; cheer?: boolean } | undefined {
    const result = this.registry.get(CASTLE_RESULT_KEY) as CastleResult | undefined;
    this.registry.remove(CASTLE_RESULT_KEY);
    if (!result || result.castle !== this.castle.id) return undefined;
    if (!result.room) {
      if (result.won) return { cheer: true };
      if (castleProgress(this.progress.castles, this.castle.id).won) return {};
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

  /** El fondo, la manta gris de lo cerrado y todo lo de encima. `opening`: lo que aún se dibuja cerrado para abrirlo a la vista. */
  private drawInside(opening?: number): void {
    const inside = this.inside;
    const castle = this.castle;
    const style = castle.style;
    const state = this.progress.castles;
    const still = reducedMotion();
    this.add.image(0, 0, castleInsideTexture(this, castle.id, style, inside)).setOrigin(0).setDepth(0);

    // Lo que se ve abierto: lo de ahora, salvo lo que se va a abrir a la vista.
    const open = openDoors(state, castle);
    const shown = opening === undefined ? state : this.withoutKey(opening);
    const lit = openSections(inside, shown);
    for (let s = 1; s <= inside.throneSection; s++) {
      if (lit.has(s) || !inside.sections.includes(s)) continue;
      const grey = this.add.image(0, 0, castleInsideTexture(this, castle.id, style, inside, s)).setOrigin(0).setDepth(0.5);
      // La manta respira: sube y baja un píxel, despacio (quieta con «reducir movimiento»).
      if (!still) this.tweens.add({ targets: grey, y: 1, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.greys.set(s, grey);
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
      .image(this.cx(inside.throneDoor), this.cy(inside.throneDoor), throneDoorTexture(this, style, keys, castle.keysForThrone, throneOpen(shown, castle), inside.motif))
      .setDepth(1.1);

    // La cosa contable de cada sección: dormida (sin números) o despierta.
    for (const motif of inside.motifs) {
      const awake = !this.greys.has(motif.section);
      const sprite = this.add
        .image(motif.at.x * TILE_SIZE + (motif.width * TILE_SIZE) / 2, this.cy(motif.at), motifTexture(this, inside.motif, motif.n, motif.per, !awake))
        .setDepth(0.9);
      this.motifs.push({ sprite, motif, awake });
      this.addThing(sprite, motif.section);
      if (!awake) this.addSleeper(sprite.x + (motif.width * TILE_SIZE) / 2 - 4, sprite.y - 12, motif.section);
    }

    // Trono y Guardián.
    const g = inside.guardian;
    this.addThing(this.add.image(this.cx(g), this.cy(g) + 6, throneTexture(this, style)).setOrigin(0.5, 1).setDepth(1), inside.throneSection);
    this.addThing(this.add.image(this.cx(g), this.cy(g) - 2, mapSpriteKey(castle.guardian as MapSpriteId)).setDepth(1.2), inside.throneSection);

    // Quien da cada llave (la puerta que habla ya está dibujada como puerta).
    castle.rooms.forEach((room, i) => {
      if (room.key === 'choice') return;
      const p = inside.givers[i] as Point;
      this.addThing(this.add.image(this.cx(p), this.cy(p) - (room.who.sprite === 'painting' ? 0 : 2), mapSpriteKey(room.who.sprite)).setDepth(1.2), i);
      if (this.greys.has(i)) this.addSleeper(this.cx(p) + 6, this.cy(p) - 14, i);
    });
    this.addThing(this.add.image(this.cx(inside.doorman), this.cy(inside.doorman) - 2, mapSpriteKey(castle.doorman as MapSpriteId)).setDepth(1.2), 0);
    const scholar = scholarOfCastle(castle.id);
    if (scholar && inside.scholar) this.addThing(this.add.image(this.cx(inside.scholar), this.cy(inside.scholar) - 1, insideThingTexture(this, { scholar: scholar.id })).setDepth(1.2), 0);
    // Aventura: Nora ya ha pasado por aquí y ha dejado una nota.
    if (inside.note && this.progress.band === 'older' && !castleProgress(state, castle.id).won) {
      this.addThing(this.add.image(this.cx(inside.note), this.cy(inside.note), insideThingTexture(this, 'note')).setDepth(0.9), sectionAt(inside, inside.note));
    }
    if (throneOpen(shown, castle)) this.placeAudience();

    this.hero = this.add.image(this.cx(this.tile), this.cy(this.tile), HERO_KEY, 0).setDepth(2);
    this.uni = this.add.image(this.hero.x - 10, this.hero.y - 12, mapSpriteKey('uni')).setDepth(3);
    if (!still) this.tweens.add({ targets: this.uni, alpha: 0.75, duration: 500, yoyo: true, repeat: -1 });
    this.alert = this.add.image(0, 0, FX_TEXTURES.alert).setDepth(4).setVisible(false);
    if (!still) this.tweens.add({ targets: this.alert, scale: 1.25, duration: 350, yoyo: true, repeat: -1 });
    this.arrow = this.add.image(0, 0, FX_TEXTURES.arrow).setDepth(4).setVisible(false);
  }

  private addThing(sprite: Phaser.GameObjects.Image, section: number): void {
    this.things.push({ sprite, section });
    if (this.greys.has(section)) sprite.setTint(GREY_TINT);
  }

  /** Un «Zz» encima de lo que duerme (sube y baja despacio). */
  private addSleeper(x: number, y: number, section: number): void {
    const z = this.add.image(x, y, sleepTexture(this)).setDepth(1.3);
    if (!reducedMotion()) this.tweens.add({ targets: z, y: y - 3, alpha: 0.55, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.sleepers.set(section, [...(this.sleepers.get(section) ?? []), z]);
  }

  /**
   * El público del trono (acta, punto 10): quien te dio cada llave espera
   * junto al trono mirando al Guardián (la puerta que habla se queda en su
   * sitio). Nunca reacciona a un fallo; solo aplaude al ganar (`cheer`).
   */
  private placeAudience(): void {
    if (this.audience.length > 0) return;
    const castle = this.castle;
    const g = this.inside.guardian;
    const have = castleProgress(this.progress.castles, castle.id);
    let spot = 0;
    for (const room of castle.rooms) {
      if (room.key === 'choice' || !(have.won || have.keys.includes(room.id))) continue;
      const p = this.inside.audience[spot++];
      if (!p) break;
      const sprite = this.add.image(this.cx(p), this.cy(p) - 2, mapSpriteKey(room.who.sprite)).setDepth(1.2).setFlipX(p.x > g.x);
      this.audience.push(sprite);
      this.addThing(sprite, this.inside.throneSection);
    }
  }

  /** Al ganar al Guardián, el público salta de alegría. */
  private cheer(): void {
    this.placeAudience();
    if (reducedMotion()) return;
    this.audience.forEach((sprite, i) => this.tweens.add({ targets: sprite, y: sprite.y - 6, duration: 180, delay: i * 90, yoyo: true, repeat: 3, ease: 'Quad.easeOut' }));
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
      return t === 'wall' || t === 'torch' || t === 'window' || t === 'water';
    };
    const side = wallAt(d.x, d.y - 1) && wallAt(d.x, d.y + 1);
    return insideDoorTexture(this, castle.style, def.key, side, open, this.inside.opener);
  }

  private cx(p: Point): number {
    return p.x * TILE_SIZE + TILE_SIZE / 2;
  }

  private cy(p: Point): number {
    return p.y * TILE_SIZE + TILE_SIZE / 2;
  }

  // ---------------------------------------------------------------- momentos que se cortan tocando

  private beginMoment(): void {
    this.busy = true;
    this.inMoment = true;
    this.skipped = false;
    this.route = [];
    this.goal = undefined;
  }

  /** Espera `ms` o hasta que se toque la pantalla (entonces todo lo que queda del momento pasa de golpe). */
  private momentWait(ms: number): Promise<void> {
    if (this.skipped || ms <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = this.time.delayedCall(ms, () => {
        this.momentDone = undefined;
        resolve();
      });
      this.momentDone = () => {
        timer.remove(false);
        this.momentDone = undefined;
        resolve();
      };
    });
  }

  private skipMoment(): void {
    if (!this.inMoment) return;
    this.skipped = true;
    this.cameras.main.panEffect.reset();
    this.momentDone?.();
  }

  private endMoment(): void {
    const camera = this.cameras.main;
    camera.panEffect.reset();
    camera.startFollow(this.hero, true);
    this.inMoment = false;
    this.skipped = false;
    // Si mientras tanto se abrió un panel (el plano), el personaje sigue quieto.
    this.busy = this.panel !== undefined && !this.panel.hidden;
  }

  // ---------------------------------------------------------------- puertas que se abren

  /**
   * Un solo momento (acta, punto 8): la llave vuela hasta lo que abre, se
   * abre, la cerradura del trono cuenta con Uni y, a la vez y al fondo, la
   * sección se despierta. 1,5 s la primera llave del castillo y 1 s las
   * demás; tocar la pantalla lo corta. Con todas las llaves, la puerta del
   * trono se abre en el mismo momento.
   */
  private async openDoor(room: number): Promise<void> {
    this.beginMoment();
    const door = this.inside.doors[room] as Point;
    const still = reducedMotion();
    const camera = this.cameras.main;
    const total = castleProgress(this.progress.castles, this.castle.id).keys.length <= 1 ? MOMENT_FIRST_MS : MOMENT_MS;
    if (!still) {
      const key = this.add.image(this.hero.x, this.hero.y - 10, insideThingTexture(this, 'key')).setDepth(5).setScale(1.5);
      camera.stopFollow();
      camera.pan(this.cx(door), this.cy(door), total * 0.45, 'Sine.easeInOut');
      this.tweens.add({ targets: key, x: this.cx(door), y: this.cy(door), duration: total * 0.45, ease: 'Sine.easeInOut' });
      await this.momentWait(total * 0.45);
      key.destroy();
    }
    if (!this.scene.isActive()) return;
    sfx(throneOpen(this.progress.castles, this.castle) ? 'levelUp' : 'chest');
    this.doorSprites[room]?.setTexture(this.doorTexture(room, true));
    this.countLock();
    this.refreshThroneDoor();
    this.reveal();
    await this.momentWait(still ? 0 : total * 0.35);
    if (!still && !this.skipped) {
      camera.pan(this.hero.x, this.hero.y, total * 0.2, 'Sine.easeInOut');
      await this.momentWait(total * 0.2);
    }
    if (!this.scene.isActive()) return;
    this.endMoment();
  }

  /**
   * La cerradura que se enciende cuenta (acta, punto 7): Uni dice el número
   * de todas las encendidas («¡10… 20!») y, con la última, el dibujo entero
   * («¡Cuatro filas de tres! ¡Doce!»). Va con el verbo de abrir del castillo.
   */
  private countLock(): void {
    const locale = this.progress.locale;
    const castle = this.castle;
    const n = Math.min(castleProgress(this.progress.castles, castle.id).keys.length, castle.keysForThrone);
    const said = n >= castle.keysForThrone ? this.inside.locksLine[locale] : trf('castleCount', locale, { n: this.inside.locks.slice(0, n).join('… ') });
    banner(`${tr(OPENED[this.inside.opener], locale)} ${said}`, 'win', 2400);
    this.refreshKeys(true);
  }

  /**
   * La manta del Borrón se levanta de las secciones a las que ya se llega:
   * lo de dentro se despierta (bosteza), sus «Zz» se van y la cosa contable
   * recupera su número.
   */
  private reveal(): void {
    const lit = openSections(this.inside, this.progress.castles);
    const still = reducedMotion();
    for (const [s, grey] of [...this.greys]) {
      if (!lit.has(s)) continue;
      this.greys.delete(s);
      this.tweens.killTweensOf(grey);
      if (still) grey.destroy();
      else this.tweens.add({ targets: grey, y: -10, alpha: 0, duration: 450, ease: 'Quad.easeIn', onComplete: () => grey.destroy() });
      for (const t of this.things) {
        if (t.section !== s) continue;
        t.sprite.clearTint();
        if (!still) this.tweens.add({ targets: t.sprite, scaleY: 1.18, duration: 150, delay: 200, yoyo: true, ease: 'Sine.easeOut' });
      }
      for (const z of this.sleepers.get(s) ?? []) z.destroy();
      this.sleepers.delete(s);
      for (const m of this.motifs) {
        if (m.motif.section !== s || m.awake) continue;
        m.awake = true;
        m.sprite.setTexture(motifTexture(this, this.inside.motif, m.motif.n, m.motif.per, false));
      }
      if (s === this.inside.throneSection) this.placeAudience();
    }
    this.lastScroll = '';
  }

  private refreshThroneDoor(): void {
    const castle = this.castle;
    const keys = Math.min(castleProgress(this.progress.castles, castle.id).keys.length, castle.keysForThrone);
    this.throneDoorSprite.setTexture(throneDoorTexture(this, castle.style, keys, castle.keysForThrone, throneOpen(this.progress.castles, castle), this.inside.motif));
  }

  /**
   * Volver otro día (acta, punto 4): «Lo que llevas despertado». La cámara
   * sale de la entrada y Uni vuela por encima de lo ya abierto hasta donde
   * aparece el personaje, al principio de la sección que toca. Con «reducir
   * movimiento», un fundido. Tocar lo corta.
   */
  private async recap(): Promise<void> {
    this.beginMoment();
    banner(`{icon:sparkle} ${tr('castleRecap', this.progress.locale)}`, 'info', RECAP_MS + 400);
    const camera = this.cameras.main;
    if (reducedMotion()) {
      camera.fadeIn(400);
      await this.momentWait(400);
    } else {
      const from = this.inside.start;
      camera.stopFollow();
      camera.centerOn(this.cx(from), this.cy(from));
      this.uni.setPosition(this.cx(from), this.cy(from) - 12);
      camera.pan(this.hero.x, this.hero.y, RECAP_MS - 200, 'Sine.easeInOut');
      this.tweens.add({ targets: this.uni, x: this.hero.x - 10, y: this.hero.y - 12, duration: RECAP_MS - 200, ease: 'Sine.easeInOut' });
      await this.momentWait(RECAP_MS);
      this.tweens.killTweensOf(this.uni);
    }
    if (!this.scene.isActive()) return;
    this.endMoment();
  }

  /** Torre y terrazas, la primera vez: la cámara sube a ver el trono allá arriba y vuelve (2 s como mucho, se corta tocando). */
  private async throneFromBelow(): Promise<void> {
    this.beginMoment();
    banner(tr('castleThroneUp', this.progress.locale), 'info', RECAP_MS + 400);
    if (!reducedMotion()) {
      const camera = this.cameras.main;
      const t = this.inside.throneDoor;
      camera.stopFollow();
      camera.pan(this.cx(t), this.cy(t) - TILE_SIZE * 2, RECAP_MS * 0.5, 'Sine.easeInOut');
      await this.momentWait(RECAP_MS * 0.55);
      if (!this.skipped) {
        camera.pan(this.hero.x, this.hero.y, RECAP_MS * 0.4, 'Sine.easeInOut');
        await this.momentWait(RECAP_MS * 0.45);
      }
    }
    if (!this.scene.isActive()) return;
    this.endMoment();
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => (ms <= 0 ? resolve() : this.time.delayedCall(ms, resolve)));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }));
  }

  // ---------------------------------------------------------------- interfaz HTML

  /**
   * Arriba: el nombre, las cerraduras del trono (en cuadrado, como un dado,
   * con lo que cuentan) y los botones «Plano» y «Salir». Abajo a la derecha,
   * «Ir» (64 px, los dos tramos). Abajo, el panel (escondido mientras se anda).
   */
  private createHud(): void {
    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    const locale = this.progress.locale;
    const hud = el('div', 'castle-hud');
    hud.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.keysLabel = el('div', 'castle-hud-keys');
    this.keysLabel.setAttribute('role', 'status');
    hud.append(el('p', 'castle-hud-name', this.castle.name[locale]), this.keysLabel);
    const map = button(tr('castleMapButton', locale), 'btn btn-small world-button castle-map-button', () => this.showPlan());
    const exit = button(tr('castleExit', locale), 'btn btn-small world-button castle-exit-button', () => this.leave());
    this.goButton = button(tr('castleGoButton', locale), 'btn btn-primary castle-go-button', () => this.goNext(), 'arrow');
    this.goButton.setAttribute('aria-label', tr('castleGoLabel', locale));
    this.panel = el('div', 'panel castle-panel');
    this.panel.hidden = true;
    ui.replaceChildren(hud, map, exit, this.goButton, this.panel);
    this.refreshKeys();
  }

  /** Límites de la cámara: si el castillo es más pequeño que lo que se ve, queda centrado. */
  private fitBounds(): void {
    const camera = this.cameras?.main;
    // Al cerrarse la escena (estado posterior a RUNNING) ya no hay cámara que colocar.
    if (!camera || this.sys.settings.status > Phaser.Scenes.RUNNING) return;
    const w = this.scale.width;
    const h = this.scale.height;
    const mapW = this.inside.width * TILE_SIZE;
    const mapH = this.inside.height * TILE_SIZE;
    camera.setBounds(Math.min(0, (mapW - w) / 2), Math.min(0, (mapH - h) / 2), Math.max(mapW, w), Math.max(mapH, h));
  }

  /** Las cerraduras del trono en el HUD: un dado de cuatro y el número que cuentan las encendidas. `bump`: la última acaba de encenderse. */
  private refreshKeys(bump = false): void {
    if (!this.keysLabel) return;
    const castle = this.castle;
    const n = Math.min(castleProgress(this.progress.castles, castle.id).keys.length, castle.keysForThrone);
    this.keysLabel.setAttribute('aria-label', trf('castleKeys', this.progress.locale, { n, total: castle.keysForThrone }));
    const dice = el('span', 'castle-dice');
    dice.setAttribute('aria-hidden', 'true');
    dice.append(...Array.from({ length: castle.keysForThrone }, (_, i) => {
          const key = el('span', `castle-key${i < n ? ' castle-key-on' : ''}${bump && i === n - 1 ? ' castle-key-new' : ''}`);
          key.append(glyph('key', 24));
          return key;
        }),
    );
    const count = n > 0 ? el('span', `castle-count${bump ? ' castle-count-new' : ''}`, String(this.inside.locks[n - 1] ?? n)) : el('span', 'castle-count');
    count.setAttribute('aria-hidden', 'true');
    this.keysLabel.replaceChildren(dice, count);
    // «Ir» siempre a la vista (revisión del 13 dic): sin nada que hacer dentro, lleva de vuelta a la historia.
    if (this.goButton) this.goButton.hidden = false;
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
    if (this.moving || this.inMoment || dialogOpen()) return;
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
    const lockedText = before ? `{icon:lock} ${trf('castleRoomLocked', locale, { room: before.name[locale] })}` : '';
    // Lo cerrado se lee sin leer (acta, punto 9): el candado con el símbolo de su llave y la palabra al lado.
    const lockKind = before?.key ?? room.key;
    const card = button('', `castle-room${have ? ' castle-room-done' : ''}${isNext ? ' castle-room-next' : ''}${reachable ? '' : ' castle-room-locked'}`, () => {
      if (!reachable) return void banner(lockedText, 'info', 2400);
      this.closePanel();
      this.goTo(this.inside.givers[index] as Point, index);
    });
    const state = have ? `{icon:key} ${tr('castleKeyHave', locale)}` : !reachable ? tr('castlePlanClosed', locale) : isNext ? `{icon:sparkle} ${tr('castleKeyNext', locale)}` : ' ';
    card.setAttribute('aria-label', `${room.name[locale]}. ${tr(KEY_LABEL[room.key], locale)}. ${stripIconMarks(reachable ? state : lockedText)}${reachable ? `. ${tr('castleGoThere', locale)}` : ''}`);
    const stateNode = richText(el('span', 'castle-room-state'), state, locale);
    if (!reachable) stateNode.prepend(gridCanvas(drawInsideDoor(this.castle.style, lockKind, false, false, this.inside.opener), 'castle-room-lock'));
    card.append(
      spriteCanvas(room.who.sprite, 'castle-room-art'),
      el('span', 'castle-room-name', room.name[locale]),
      el('span', 'castle-room-kind', tr(KEY_LABEL[room.key], locale)),
      stateNode,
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
      richText(el('span', 'castle-room-state'), met ? `{icon:sound} ${tr('scholarListen', locale)}` : `{icon:sparkle} ${tr('scholarNew', locale)}`, locale),
    );
    return card;
  }

  private throneCard(isNext: boolean): HTMLElement {
    const locale = this.progress.locale;
    const castle = this.castle;
    const open = throneOpen(this.progress.castles, castle);
    const won = castleProgress(this.progress.castles, castle.id).won;
    const guardian = characterName(castle.guardian)[locale];
    const state = won ? `{icon:bell} ${tr('castleWonLabel', locale)}` : open ? trf('castleThroneOpen', locale, { guardian }) : trf('castleThroneLocked', locale, { n: castle.keysForThrone });
    const card = button('', `castle-room castle-throne${open ? '' : ' castle-room-locked'}${isNext ? ' castle-room-next' : ''}${won ? ' castle-room-done' : ''}`, () => {
      if (!open) return void banner(state, 'info', 2400);
      this.closePanel();
      this.goTo(this.inside.guardian, this.inside.throneSection);
    });
    card.setAttribute('aria-label', `${tr('castleThrone', locale)}. ${stripIconMarks(state)}${open ? `. ${tr('castleGoThere', locale)}` : ''}`);
    card.append(spriteCanvas(castle.guardian as MapSpriteId, 'castle-room-art'), el('span', 'castle-room-name', tr('castleThrone', locale)), richText(el('span', 'castle-room-state'), state, locale));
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
      actions.push(row(button(tr('castleChoiceQuestions', locale), 'btn btn-primary', () => this.startRiddles(room, KEY_EXERCISES.choice, true)), button(tr('castleChoiceDuel', locale), 'btn btn-primary', () => this.startKeyBattle(room))));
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
      ...(best ? [richText(el('p', 'castle-best'), `${'{icon:star}'.repeat(best.stars)}${'{icon:star:off}'.repeat(3 - best.stars)}`, locale, 36)] : []),
      ...(won
        ? [
            // Ya ganado: lo primero es seguir la historia (red de corazones: nadie se queda atascado repitiendo).
            el('p', 'castle-line castle-next-ask', tr('castleNextAsk', locale)),
            button(tr('castleNextStory', locale), 'btn btn-primary', () => this.leave(), 'arrow'),
            row(button(tr('castleRematch', locale), 'btn', () => void this.startGuardian({ rematch: true })), button(tr('castleRetest', locale), 'btn', () => void this.startGuardian({ retest: true }))),
          ]
        : [button(trf('castleFight', locale, { guardian }), 'btn btn-primary', () => void this.startGuardian({}))]),
      row(button(tr('backpackOpen', locale), 'btn', () => void this.openBackpack(), 'bag'), button(tr('back', locale), 'btn btn-quiet', () => this.closePanel())),
    ]);
  }

  /** Antes del Guardián se prepara la mochila; al cerrar se vuelve al trono. */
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
      for (const key of this.keys[direction]) key.on('down', () => (this.inMoment ? this.skipMoment() : (this.queued = direction)));
    }
    keyboard?.addKey(K.M).on('down', () => {
      if (!this.busy) this.showPlan();
    });
    keyboard?.addKey(K.ESC).on('down', () => {
      if (this.inMoment) this.skipMoment();
      else if (this.panel && !this.panel.hidden) this.closePanel();
    });
    // «Ir» también con la tecla Intro o la barra (si no hay un panel abierto).
    keyboard?.addKey(K.ENTER).on('down', () => {
      if (this.inMoment) this.skipMoment();
      else if (!this.busy) this.goNext();
    });
    // Con el dedo: tocar para ir o hablar, arrastrar para el joystick (debate del 20 dic 2026).
    this.marker = new TapMarker(this, TILE_SIZE);
    this.touch = new TouchMove(this, {
      band: () => this.progress.band,
      // Tocar la pantalla corta el momento de abrir o el repaso, al momento.
      onDown: () => {
        if (!this.inMoment) return false;
        this.skipMoment();
        return true;
      },
      onTap: (pointer) => this.tapAt(pointer),
      talkerAt: (wx, wy) => this.thingNear({ x: Math.floor(wx / TILE_SIZE), y: Math.floor(wy / TILE_SIZE) }) !== undefined,
      canMove: () => !this.busy && !this.inMoment && !dialogOpen(),
      onStickStart: () => {
        this.route = [];
        this.goal = undefined;
        this.pokeGoal = undefined;
        this.uniAhead = false;
        this.marker.hide();
      },
    });
  }

  /** Un toque (o clic) dentro del castillo: ir a alguien y hablar, mirar una cosa contable o ir a esa casilla. */
  private tapAt(pointer: Phaser.Input.Pointer): void {
    if (this.inMoment) return this.skipMoment();
    if (this.busy || dialogOpen()) return;
    const target = { x: Math.floor(pointer.worldX / TILE_SIZE), y: Math.floor(pointer.worldY / TILE_SIZE) };
    this.uniAhead = false;
    // Tocar a alguien (o una puerta cerrada) en su zona de 3 × 3 casillas: ir a su lado y hablar al llegar (acta, punto 9).
    const thing = this.thingNear(target);
    if (thing) {
      this.marker.hide();
      const section = thing.kind === 'giver' ? thing.room : thing.kind === 'guardian' ? this.inside.throneSection : undefined;
      this.goTo(thing.at, section);
      return;
    }
    const motif = this.motifNear(target);
    if (motif) {
      this.marker.hide();
      this.pokeGoal = motif;
      const spot = this.motifSpot(motif.motif);
      this.route = spot ? insidePath(this.inside, this.progress.castles, this.tile, spot) : [];
      if (this.route.length === 0) this.poke(motif);
      return;
    }
    this.goal = undefined;
    this.pokeGoal = undefined;
    this.route = insidePath(this.inside, this.progress.castles, this.tile, target);
    // Dónde va (H14): dorado si llega a la casilla tocada; naranja donde parará si no.
    const end = this.route[this.route.length - 1] ?? this.tile;
    this.marker.show(end, this.same(end, target));
  }

  /** La cosa contable que se tocó y a la que se va andando (para tocarla al llegar). */
  private pokeGoal: CastleScene['motifs'][number] | undefined;
  /**
   * Con quién se habla al tocar cerca (zona de 3 × 3 casillas): lo de la
   * casilla tocada o, si no hay nada, lo de al lado (primero lo que toca).
   */
  private thingNear(target: Point): (InsideThing & { at: Point }) | undefined {
    const walk = insideWalkable(this.inside, this.progress.castles);
    const pick = (p: Point): (InsideThing & { at: Point }) | undefined => {
      const thing = thingAt(this.inside, p);
      if (!thing || thing.kind === 'note' || thing.kind === 'exit' || walk(p)) return undefined;
      return { ...thing, at: p };
    };
    const exact = pick(target);
    if (exact) return exact;
    const around: Point[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx !== 0 || dy !== 0) around.push({ x: target.x + dx, y: target.y + dy });
    const found = around.map(pick).filter((t): t is InsideThing & { at: Point } => t !== undefined);
    const goal = insideTarget(this.inside, this.progress.castles);
    return found.find((t) => goal && this.same(t.at, goal.point)) ?? found[0];
  }

  private motifNear(target: Point): CastleScene['motifs'][number] | undefined {
    return this.motifs.find(({ motif: m }) => target.y >= m.at.y - 1 && target.y <= m.at.y + 1 && target.x >= m.at.x - 1 && target.x <= m.at.x + m.width);
  }

  /** Una casilla que se pisa junto a la cosa contable. */
  private motifSpot(m: InsideMotif): Point | undefined {
    const walk = insideWalkable(this.inside, this.progress.castles);
    for (let dx = 0; dx < m.width; dx++) {
      for (const [ox, oy] of [[0, 1], [0, -1], [-1, 0], [1, 0]] as const) {
        const p = { x: m.at.x + dx + ox, y: m.at.y + oy };
        if (walk(p) && insidePath(this.inside, this.progress.castles, this.tile, p).length > 0) return p;
        if (walk(p) && this.same(p, this.tile)) return p;
      }
    }
    return undefined;
  }

  /**
   * Tocar la cosa contable (el juguete de la sección): despierta, da un
   * saltito y dice su número; dormida, se balancea y Uni recuerda que el
   * Borrón se comió sus números.
   */
  private poke(entry: CastleScene['motifs'][number]): void {
    const { sprite, motif, awake } = entry;
    const locale = this.progress.locale;
    if (!reducedMotion()) {
      if (awake) this.tweens.add({ targets: sprite, y: sprite.y - 3, duration: 120, yoyo: true, ease: 'Quad.easeOut' });
      else this.tweens.add({ targets: sprite, angle: 4, duration: 160, yoyo: true, repeat: 1, ease: 'Sine.easeInOut', onComplete: () => sprite.setAngle(0) });
    }
    sfx('tap');
    this.bubble({ x: motif.at.x + (motif.width - 1) / 2, y: motif.at.y }, awake ? String(motif.n) : tr('castleMotifAsleep', locale));
  }

  /** Va andando junto a `p` (por el lado de su sección) y habla con él al llegar. */
  private goTo(p: Point, section?: number): void {
    const spot = talkSpot(this.inside, p, section) ?? p;
    this.goal = p;
    this.pokeGoal = undefined;
    this.route = insidePath(this.inside, this.progress.castles, this.tile, spot);
    if (this.route.length === 0) this.arrive();
  }

  /** Botón «Ir» (acta, punto 4): Uni vuela delante y el personaje la sigue hasta lo que toca. */
  private goNext(): void {
    if (this.busy || this.moving || dialogOpen()) return;
    const target = insideTarget(this.inside, this.progress.castles);
    sfx('tap');
    if (!target) return this.leave();
    const section = target.thing.kind === 'giver' ? target.thing.room : target.thing.kind === 'guardian' ? this.inside.throneSection : undefined;
    this.lastTalk = undefined;
    this.uniAhead = true;
    this.goTo(target.point, section);
  }

  override update(_time: number, delta: number): void {
    this.updateGuides(delta);
    this.updateTags();
    if (this.moving || this.busy || dialogOpen()) return;
    const keyDir = this.pressedDirection() ?? this.queued;
    const stickDir = keyDir === undefined ? this.touch.direction() : undefined;
    const pressed = keyDir ?? stickDir;
    this.queued = undefined;
    if (pressed !== undefined) {
      this.route = [];
      this.goal = undefined;
      this.pokeGoal = undefined;
      this.uniAhead = false;
      const walkable = insideWalkable(this.inside, this.progress.castles);
      const ahead = (dir: Direction): Point => {
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] as [number, number];
        return { x: this.tile.x + d[0], y: this.tile.y + d[1] };
      };
      const to = ahead(pressed);
      if (walkable(to)) {
        this.walkTo(to);
        return;
      }
      // Ayuda en las esquinas con el joystick: si el dedo también empuja hacia el otro lado y por ahí se puede, se va por ahí.
      const alt = stickDir ? this.touch.corner() : undefined;
      if (alt && walkable(ahead(alt))) {
        this.walkTo(ahead(alt));
        return;
      }
      // Con el joystick, el mismo empujón contra lo mismo no se repite en cada fotograma.
      if (stickDir) {
        const key = `${to.x},${to.y}`;
        if (key === this.stickBump.key && this.time.now - this.stickBump.at < 1500) return;
        this.stickBump = { key, at: this.time.now };
        if (!thingAt(this.inside, to) && !this.motifs.some(({ motif: m }) => to.y === m.at.y && to.x >= m.at.x && to.x < m.at.x + m.width)) this.marker.show(to, false);
      }
      this.bump(to, pressed);
      return;
    }
    const next = this.route.shift();
    if (next !== undefined) this.walkTo(next);
  }

  private pressedDirection(): Direction | undefined {
    return (Object.keys(this.keys) as Direction[]).find((d) => this.keys[d].some((key) => key.isDown));
  }

  /** Los números de las cosas contables despiertas, en letra clara (HTML), donde se ven ahora. */
  private updateTags(): void {
    const camera = this.cameras.main;
    const scroll = `${Math.round(camera.scrollX)},${Math.round(camera.scrollY)}`;
    if (!this.tags || scroll === this.lastScroll) {
      this.tags?.layout();
      return;
    }
    this.lastScroll = scroll;
    const items = this.motifs
      .filter((m) => m.awake)
      .map(({ motif: m }) => ({
        id: `motif-${m.at.x}-${m.at.y}`,
        text: String(m.n),
        x: m.at.x * TILE_SIZE + (m.width * TILE_SIZE) / 2 - camera.scrollX,
        y: m.at.y * TILE_SIZE - 3 - camera.scrollY,
        kind: 'small' as const,
      }))
      .filter((t) => t.x > 4 && t.x < this.scale.width - 4 && t.y > 4 && t.y < this.scale.height - 4);
    this.tags.set(items);
  }

  /** Uni detrás del personaje (o delante, con «Ir»), la «!» encima de lo que toca y la flecha (Brote siempre; Aventura tras un rato). */
  private updateGuides(delta: number): void {
    const target = this.busy ? undefined : insideTarget(this.inside, this.progress.castles);
    if (this.uniAhead && (this.route.length === 0 && !this.moving)) this.uniAhead = false;
    if (!this.inMoment) {
      const ahead = this.uniAhead && target;
      const tx = ahead ? this.cx(target.point) : this.hero.x - (this.hero.flipX ? -10 : 10);
      const ty = ahead ? this.cy(target.point) - 20 : this.hero.y - 12;
      const ease = ahead ? 0.06 : 0.12;
      this.uni.x += (tx - this.uni.x) * ease;
      this.uni.y += (ty - this.uni.y) * ease;
    }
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
    if (wantArrow && distance > 3 && !this.uniAhead) {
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
        this.marker.arrive(this.tile);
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
    if (this.route.length > 0) return;
    // Al acabar de andar hacia la cosa contable que se tocó: se toca.
    if (this.pokeGoal) {
      const poke = this.pokeGoal;
      this.pokeGoal = undefined;
      return this.poke(poke);
    }
    // Al acabar de andar hacia alguien que se tocó: se habla con él.
    if (this.goal) {
      const goal = this.goal;
      this.goal = undefined;
      if (Math.abs(goal.x - this.tile.x) + Math.abs(goal.y - this.tile.y) === 1) return this.interact(goal);
    }
    // Lo que toca (la «!»), si está al lado y no se acaba de hablar con ello: se abre solo.
    const target = insideTarget(inside, this.progress.castles);
    if (target && !this.same(target.point, this.lastTalk) && canTalk(inside, this.tile, target.point)) this.interact(target.point);
  }

  /**
   * Andar contra algo que no se pisa. Con lo que toca (la «!») o con lo que
   * cierra el paso, se habla; con los demás, solo un globo pequeño que no tapa
   * nada (acta, punto 9): el panel se abre tocándolos.
   */
  private bump(to: Point, facing: Direction): void {
    if (facing === 'left') this.hero.setFlipX(true);
    if (facing === 'right') this.hero.setFlipX(false);
    const motif = this.motifs.find(({ motif: m }) => to.y === m.at.y && to.x >= m.at.x && to.x < m.at.x + m.width);
    if (motif) return this.poke(motif);
    const thing = thingAt(this.inside, to);
    if (!thing) return;
    const target = insideTarget(this.inside, this.progress.castles);
    if (thing.kind === 'door' || thing.kind === 'throneDoor' || (target && this.same(target.point, to))) return this.interact(to);
    // La puerta que habla vista desde el otro lado.
    if (thing.kind === 'giver' && !canTalk(this.inside, this.tile, to)) return this.interact(to);
    const locale = this.progress.locale;
    const who =
      thing.kind === 'doorman'
        ? characterName(this.castle.doorman)[locale]
        : thing.kind === 'guardian'
          ? characterName(this.castle.guardian)[locale]
          : thing.kind === 'scholar'
            ? (scholarOfCastle(this.castle.id)?.short[locale] ?? '')
            : thing.kind === 'giver'
              ? (this.castle.rooms[thing.room]?.name[locale] ?? '')
              : '';
    if (who) this.bubble(to, trf('castleTapToTalk', locale, { who }));
  }

  /** Un globo pequeño encima de `p`, en letra clara (HTML), que se quita solo y no tapa nada. */
  private bubble(p: Point, text: string): void {
    const host = document.getElementById('game');
    const canvas = host?.querySelector('canvas');
    if (!host || !canvas) return;
    host.querySelector('.castle-bubble')?.remove();
    const node = el('div', 'castle-bubble', text);
    node.setAttribute('role', 'status');
    const camera = this.cameras.main;
    const hostRect = host.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    const scale = rect.width / this.scale.width;
    node.style.left = `${rect.left - hostRect.left + (this.cx(p) - camera.scrollX) * scale}px`;
    node.style.top = `${rect.top - hostRect.top + (this.cy(p) - 12 - camera.scrollY) * scale}px`;
    host.append(node);
    this.time.delayedCall(2200, () => node.remove());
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
    this.uniAhead = false;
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
        if (room) banner(`{icon:lock} ${trf('castleDoorLocked', locale, { room: room.name[locale] })}`, 'info', 3000);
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
    if (room.key === 'painting') return this.startRiddles(room, KEY_EXERCISES.painting, false);
    this.rememberTile();
    if (room.key === 'room') return void this.scene.start('puzzle', { castleRoom: { castle: this.castle.id, room: room.id } });
    this.startKeyBattle(room);
  }

  private startRiddles(room: CastleRoom, need: number, plain: boolean): void {
    sfx('step');
    this.rememberTile();
    this.scene.start('riddle', { castle: this.castle.id, room: room.id, need, plain });
  }

  /** Rescate, vigía o el duelo de la puerta: un combate con cuentas del motor (con repaso si sabe algo de antes). */
  private startKeyBattle(room: CastleRoom): void {
    this.rememberTile();
    const pick = keyPicks(this.progress.profile, this.rng, 1)[0] ?? { skill: 'add-within-10', slot: 'current' as const };
    const creature = this.rng.pick(creaturesForSkill(pick.skill)).id;
    const data: EncounterData = { wandererId: -1, data: { creature, skill: pick.skill, slot: pick.slot }, story: { where: 'castle', castle: this.castle.id, room: room.id } };
    // Con uno o ningún corazón dentro del castillo (partida entera y debate del 15 dic): el portero pide una cuenta
    // fácil y cura todos, como antes del Guardián, en vez de mandar al niño fuera a la casa del corazón.
    const hearts = loadProgress().hearts ?? undefined;
    if (!canFight(hearts) || (hearts !== undefined && hearts <= 1)) {
      const doorman: RestSceneData = { doorman: { castle: this.castle.id, battle: data, scenes: [] } };
      sfx('step');
      this.scene.start('rest', doorman);
      return;
    }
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

function button(label: string, className: string, onClick: () => void, icon?: Glyph): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  if (label) node.textContent = label;
  if (icon) withIcon(node, icon);
  node.addEventListener('pointerdown', (e) => e.stopPropagation());
  node.addEventListener('click', onClick);
  return node;
}
