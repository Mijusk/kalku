import Phaser from 'phaser';
import { coldOpenMemoryLines, hasTool, mapGrid, TOOLS, veletaClue, districtLabelSpot, districtName, bellsBack, castleProgress, finalCastle, regionDone, getCastle, canFight, extraHearts, maxHearts, answerFavor, favorAnswer, FAVORS_TREASURE, type FavorLink, clueText, COUNT_GROUPS_FROM, claimMedal, halvesInBag, MEDAL_CHEST_COINS, pickHalf, type MedalDefinition, creaturesForSkill, dateKey, getRoom, heartPieces, sparkSpots, sparksFoundIn, sparksIn, type MapCell, sparkBalance, sparkPieces, sparkPuzzle, sparkTier, type SparkSpot, FIRST_REGION, getCreature, growthOf, growthStage, surpriseAvailable, surpriseSpot, GUEST_CHANCE, treasureToday, type TreasureToday, BRINCO, BRINCO_ID, brincoAvailable, brincoTrail, brincoVisits, corroSpot, merchantSpot, merchantVisits, towerOpen, towerSpot, towerToday, shinyDue, shinySprite, getZone, ITEMS, questTemplate, questText, regionStory, SCENES, storyIn, travel, type CharacterId, type RegionStory, type SceneId, type StoryOutcome, type ToolId, type ZoneDefinition } from '@kalku/content';
import { currentSkill, challengeSkill, createRng, pickSkill, randomSeed, type Rng } from '@kalku/exercises';
import {
  createWildlife,
  findCollision,
  openGate,
  pathTo,
  regionSpec,
  step,
  tickWildlife,
  zoneInterior,
  type Direction,
  type PlacedPiece,
  type Point,
  type RegionMap,
  type RegionSpec,
} from '@kalku/world';
import { playMusic, sfx } from '../audio/sound';
import { tr, trf, type StringKey } from '../i18n';
import { currentEvent } from '../events';
import { loadProgress, markMapNewsSeen, saveProgress } from '../progress';
import { needsMapNews } from '../mapNews';
import { ARRIVAL_KEY, WORLD_STATE_KEY, BATTLE_RESULT_KEY, PENDING_OUTCOME_KEY, PENDING_QUEST_KEY, type BattleResult, type EncounterData, type WildData, type WorldState } from '../worldState';
import { applyQuestEvent, applyStoryEvent, nickname, playScenes, type QuestOutcome } from '../storyFlow';
import { dialogOpen, playDialog } from '../ui/DialogBox';
import { openMissionsPanel } from '../ui/MissionsPanel';
import { openBackpackPanel } from '../ui/BackpackPanel';
import { banner, confetti, reducedMotion } from '../ui/fx';
import { heartRow, withIcon } from '../ui/icons';
import { LIVE_CHANGED, LIVE_KEY } from '../online/key';
import type { LiveClass } from '../online/liveClass';
import type { WorldMates } from '../online/worldMates';
import { burst, ensureFxTextures } from './battleFx';
import { createSky } from './worldSky';
import { WorldRooms } from './worldRooms';
import { WorldSparks } from './worldSparks';
import { WorldGear } from './worldGear';
import { openSparkPanel } from '../ui/SparkPanel';
import { openMedalPanel } from '../ui/MedalPanel';
import { openFavorPanel } from '../ui/FavorPanel';
import { openCountPanel } from '../ui/CountPanel';
import { WorldQuestThings } from './worldQuests';
import { WorldMedals } from './worldMedals';
import { WorldFavors } from './worldFavors';
import { WorldPosts } from './worldPosts';
import { WorldHidden } from './worldHidden';
import { WorldShortcuts, type ShortcutSpot } from './worldShortcuts';
import { openTeclaPanel } from '../ui/TeclaPanel';
import { openMerchantPanel } from '../ui/MerchantPanel';
import { readMySession } from '../classSession';
import { corroOpen, loadCorro } from '../corroStore';
import { openMapPanel, type MapView } from '../ui/MapPanel';
import { fitWorldView } from './worldViewport';
import { brincoForced, currentDayTime, currentWeather, merchantDay, towerForced } from '../sky';

/** Clave del registro: día en que ya se avisó del cofre sorpresa (para no repetirlo tras cada combate). */
const SURPRISE_HINT_KEY = 'surpriseHinted';

/**
 * Los primeros pasos en el mapa (aún sin ninguna criatura rescatada): un solo
 * mensaje, el objetivo. Antes llegaban a la vez el objetivo, la fiesta del mes
 * y el cofre sorpresa (revisión de los 3 primeros minutos, 17 dic 2026).
 */
function firstSteps(progress: { collection: readonly unknown[] }): boolean {
  return progress.collection.length === 0;
}
/** Para decir solo una vez por partida «Esta es tu casa» al pasar cerca. */
const HOME_HINT_KEY = 'homeHinted';
const HEAL_HINT_KEY = 'healHinted';
/** Uni ya ha presentado la Torre del día en esta sesión (#181). */
const TOWER_HINT_KEY = 'towerHinted';
/** Uni ya ha contado en esta visita que el Desván de Tecla está abierto. */
const ATTIC_HINT_KEY = 'atticHinted';
const CORRO_HINT_KEY = 'corroHinted';
/** Registro: ya se ha dicho, al pasar junto al gran hito, que existe el mapa. */
const MAP_HINT_KEY = 'mapHinted';

/** Nombre de cada gran hito en el mapa. */
const LANDMARK_LABELS: Readonly<Record<LandmarkKind, StringKey>> = {
  'torre-reloj': 'landmarkTower',
  'arbol-gigante': 'landmarkTree',
  'piedra-tablas': 'landmarkStone',
  'faro-lago': 'landmarkLighthouse',
  'balanza-mercado': 'landmarkScale',
  'faro-costa': 'landmarkFaroCosta',
  'veleta-cumbres': 'landmarkVeleta',
};

/** Lugares con nombre en el mapa de la región (el pueblo, el campamento, el refugio). */
const PLACE_LABELS: Readonly<Record<string, StringKey>> = {
  'pueblo-pradera': 'mapVillage',
  'campamento-bosque': 'mapCamp',
  'refugio-montes': 'mapRefuge',
  'muelle-lago': 'mapDock',
};
/** Para contar el tiempo que hace una vez al día por región. */
const SKY_HINT_KEY = 'skyHinted';
import { greyFor, WorldStory, type MapNpc, type StoryAction } from './worldStory';
import { VividLayer } from './vividLayer';
import { CREATURE_FRAMES, findBuildings, GROUND_TILESET_SIZE, isLandmarkKind, type LandmarkKind } from '@kalku/art';
import { activeClassId } from '../classDevice';
import { appClassLoginBackend, leaveSharedDevice } from '../classLogin';
import { flushGrowthNews } from '../growthNews';
import { ANIMATION_MS, HOME_MARK_TEXTURE, buildingTexture, creatureStageTexture, castleTexture, corroRingTexture, landmarkTexture, CHEST_TEXTURES, createHeroTexture, GATE_TEXTURE, HERO_KEY, mapSpriteKey, moundTexture, towerTexture, TILE_SIZE, GROUND_TILESET_KEY, WATER_TILESET_KEYS } from '../art/textures';
import { disguised, regionMap } from '../regionMaps';
import { WorldExits } from './worldExits';
import { earnedSince, wardrobeOf } from '../items';
import { showNewItems } from '../ui/itemToast';
import { announceGadgets, homeNewsWaiting } from '../gadgetNews';
import { careAtGoodPlace, careDue } from './worldCare';
import { openWardrobe } from '../ui/WardrobePanel';
import { voiceOn } from '../ownPace';
import { markMoodAsked, snoozeBell, today } from '../session';
import { careOpen, showBye, showRegionSaved } from '../ui/UniCare';
import { activeWeekFocus, itemsWaitForClassEnd } from '../classSession';
import { atticOpen, loadAttic } from '../atticStore';
import { TouchMove } from '../input/touchMove';
import { HandHint, handStillTeaching, loadHandLessons, saveHandLessons, touchFirst } from '../input/handHint';
import { autoRun, runRamp, sideOf, tapStreak, type TapMark } from '../input/stick';
import { TapMarker } from './tapMarker';

/**
 * Tamaño de las criaturas en el mapa: se dibujan a 32 px para el combate y
 * aquí se ven a 3/4 (24 px): algo más grandes que el personaje, pero sin
 * perder el contorno, que a la mitad se pierde en la hierba alta.
 */
const WILD_SCALE = 0.75;
/** Medalla cuya criatura brillante se está intentando rescatar. */
const PENDING_MEDAL_KEY = 'pendingMedal';

/** El compañero se ve algo más pequeño que las criaturas salvajes, para no confundirlo con ellas. */
/** Tamaño del compañero en el mapa según su forma (#177); las salvajes van a 0,75. */
const COMPANION_SCALE = { 1: 0.55, 2: 0.62, 3: 0.68 } as const;

/** Lo que tarda el personaje en pasar de una casilla a la siguiente (ms). */
const STEP_MS = 150;

/** A cuántas casillas de la puerta (en cruz) se ve el cartel y se abre la zona. */
const ZONE_NEAR = 2;

/** Cuánto dura la animación de apertura de una puerta (ms). */
const GATE_OPEN_MS = 700;

/** Una zona cerrada del mapa: su lugar, sus datos y lo que se ve de ella. */
interface ZoneState {
  place: PlacedPiece;
  gate: Point;
  chest: Point;
  def: ZoneDefinition;
  /** Casillas del interior ("x,y"), calculadas con la puerta cerrada. */
  interior: Set<string>;
  opened: boolean;
  gateSprite: Phaser.GameObjects.Image | undefined;
  chestSprite: Phaser.GameObjects.Image;
}

const tileKey = (p: Point): string => `${p.x},${p.y}`;

/** Lo que dice Uni junto a algo que necesita una herramienta que aún no tiene. */
/** El nombre de cada herramienta (para decir con qué se abre un atajo, #237). */
const TOOL_NAME: Readonly<Record<ToolId, StringKey>> = { boots: 'gearBoots', basket: 'toolBasket', plank: 'toolPlank', trufa: 'toolTrufa', block: 'toolBlock', rope: 'toolRope', split: 'toolSplit', scale: 'toolScale', shapes: 'toolShapes', wind: 'toolWind' };

/** Lo que se mueve el personaje con cada dirección. */
const DIRECTION_DELTA: Readonly<Record<Direction, Point>> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

const NEED_TOOL: Readonly<Record<ToolId, StringKey>> = {
  boots: 'stonesNeedBoots',
  basket: 'sluiceNeedBasket',
  plank: 'needPlank',
  split: 'needSplit',
  scale: 'needScale',
  shapes: 'needShapes',
  wind: 'needWind',
  trufa: 'needTrufa',
  block: 'needBlock',
  rope: 'needRope',
};

/** Lo que dice un personaje cuando no toca nada con él (si no tiene frase propia, habla Uni). */
function idleScene(npc: CharacterId): SceneId {
  const id = `idle-${npc}`;
  return id in SCENES ? (id as SceneId) : 'idle-uni';
}
/** El evento ya anunciado en esta partida (registro de Phaser, solo en memoria). */
const EVENT_GREETED_KEY = 'eventGreeted';

const reducedMotionNow = (): boolean => reducedMotion();
const near = (a: Point, b: Point): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= ZONE_NEAR;

/**
 * Mapa de la región: dibuja la región donde está el niño con un tilemap creado por código y
 * mueve al personaje casilla a casilla, con teclado (flechas o WASD) o
 * tocando la pantalla (va andando hasta donde se toca).
 */
export class WorldScene extends Phaser.Scene {
  /** La región del mapa: la de `progress.at` (la semilla fija hace que todos vean el mismo). */
  private spec!: RegionSpec;
  private region!: RegionMap;
  private hero!: Phaser.GameObjects.Image;
  /** Último paso del personaje (1 o 3), para alternar. */
  private stepFrame = 3;
  private tile!: Point;
  /** Andar, correr y bici: lo rápido que va el personaje por el mapa. */
  private gear!: WorldGear;
  /** Pasos dados en esta visita al mapa (para decir cómo se corre tras un buen paseo). */
  private steps = 0;
  private route: Point[] = [];
  private moving = false;
  /** Ya se ha empujado contra un atajo con esta pulsación (no se repite hasta soltar la tecla). */
  private keyBumped = false;
  private keys!: Record<Direction, Phaser.Input.Keyboard.Key[]>;
  /** Última dirección pulsada, para que un toque rápido de tecla dé al menos un paso. */
  private queued: Direction | undefined;
  private state!: WorldState;
  private wild = new Map<number, Phaser.GameObjects.Image>();
  private encounterStarted = false;
  private zones: ZoneState[] = [];
  private sign: HTMLElement | undefined;
  private signZone: string | undefined;
  private signTimer: Phaser.Time.TimerEvent | undefined;
  private story!: WorldStory;
  private exits!: WorldExits;
  /** Filtro gris del mundo: se va quitando capítulo a capítulo. */
  private grey: Phaser.FX.ColorMatrix | undefined;
  private greyLevel = 0;
  /** Mientras se cuenta algo de la historia, el personaje no se mueve. */
  private storyBusy = false;
  /** Casillas delante de la puerta de cada tienda: al pararse ahí, se entra. */
  private shopDoors: Point[] = [];
  /** Puerta de su casa (la primera casa de Pradera Uno). */
  private homeDoor: Point | undefined;
  /** Puerta de la casa del corazón, donde la enfermera cura (una por región). */
  private healDoor: Point | undefined;
  /** La criatura que le acompaña (elegida en la Colección), un paso por detrás. */
  private companion: Phaser.GameObjects.Image | undefined;
  /** El cofre sorpresa de hoy en este mapa, si aún no se ha abierto. */
  private surprise: { tile: Point; sprite: Phaser.GameObjects.Image } | undefined;
  /** El tesoro de hoy (#180): la pista del mapa y, de 5 a 8 años, los montones que no son. */
  private treasure: TreasureToday | undefined;
  /** Bartola, la viajera, los días que viene (#180): se habla con ella pisando la casilla de delante. */
  /** La casilla que se pisa para jugar al Corro. */
  private corroDoor: Point | undefined;
  private merchant: { talk: Point; day: string } | undefined;
  /** La Torre del día (#181): las casillas delante de su puerta. */
  private towerDoors: Point[] = [];
  /** Brinco, el visitante que salta y espera (#180): su rastro de hoy y por qué salto va. */
  private brinco: { trail: Point[]; index: number; sprite: Phaser.GameObjects.Image; key: string } | undefined;
  /** Salas de una idea (#118): portales en el mapa. */
  private rooms!: WorldRooms;
  /** Chispitas perdidas que quedan por recoger en esta región (#119). */
  private sparks!: WorldSparks;
  /** Medallas partidas de esta región (#146). */
  private medals!: WorldMedals;
  /** Las cosas del encargo de contar (#147). */
  private questThings!: WorldQuestThings;
  /** La cadena de favores entre vecinos (#148). */
  private favors!: WorldFavors;
  /** Río, colina y postas de Uni (#233–#235). */
  private posts!: WorldPosts;
  private shortcuts!: WorldShortcuts;
  private hidden!: WorldHidden;
  /** El atajo que se ha tocado en el mapa: al llegar a su punta se abre (#237). */
  private pendingShortcut: string | undefined;
  /** Estrellita encima de la abuela Tecla cuando ya puede cambiar algo. */
  private teclaMark: Phaser.GameObjects.Image | undefined;
  /** Moverse con el dedo: tocar para ir o arrastrar para el joystick (debate del 20 dic 2026). */
  private touch!: TouchMove;
  /** Esquinas doradas en la casilla tocada (H14). */
  private marker!: TapMarker;
  /** La mano que enseña a moverse sin palabras, en los aparatos de dedo. */
  private hand: HandHint | undefined;
  /** Desde cuándo está quieto el niño (para que vuelva la mano que toca). */
  private idleSince = 0;
  /** Los últimos toques en el mapa (para ver si cruza el mapa a toques). */
  private taps: TapMark[] = [];
  /** La casilla que se ha tocado: las chispitas solo se abren al llegar a la que se tocó (H20). */
  private tapGoal: Point | undefined;
  /** El último paso fue con el teclado (pisar una chispita con el teclado sí la abre). */
  private keyStep = false;
  /** El camino tocado es largo: se hace corriendo. */
  private routeRun = false;
  /** Pasos seguidos corriendo solo (en Brote la carrera entra poco a poco). */
  private runSteps = 0;
  /** Cuándo se marcó la última pared empujada con el joystick (para no marcarla en cada fotograma). */
  private bumpAt = 0;
  /** La mano aún enseña a tocar en esta partida (3 primeras llegadas, sin haber usado el joystick). */
  private handTeaching = false;
  /** La primera vez, la mano sale en cuanto el mapa está tranquilo (no a los 8 s), hasta que el niño se mueve. */
  private handSoon = false;
  /** Brote o Aventura (para la carrera que entra poco a poco). */
  private band: 'young' | 'older' = 'young';
  /** Los compañeros de «Mi clase en directo» (de momento, solo en desarrollo y vistas previas). */
  private mates: WorldMates | undefined;

  constructor() {
    super('world');
  }

  create(): void {
    this.heartsCache = undefined;
    // El mapa llena su hueco de la pantalla, también con el móvil en vertical (#253).
    fitWorldView(this, document.getElementById('game'));
    // El mapa solo usa la interfaz HTML para el botón de la colección.
    this.createCollectionButton();

    playMusic('world');
    ensureFxTextures(this);
    // «¡Ha crecido!» que esperaba (tras el jefe o el Guardián, #177).
    this.time.delayedCall(900, () => flushGrowthNews());
    this.storyBusy = false;
    // La escena se reutiliza: si se salió a mitad de un paso (tocando «Colección» o «Mi casa» mientras
    // andaba), el paso no acabó y el personaje se quedaba quieto para siempre al volver (#255).
    this.moving = false;
    this.route = [];
    this.queued = undefined;
    this.keyBumped = false;
    this.spec = regionSpec(loadProgress().at);
    // El mapa se genera una vez por región y sesión (#227): al volver de un combate sale de la memoria.
    // Con los atajos con sello ya abiertos (#237): se pisan y el suelo los dibuja abiertos.
    const cached = regionMap(this.spec, loadProgress().shortcuts);
    this.region = cached.map;
    this.createGround(cached.ground);
    this.createBuildings();
    this.createZones();
    this.createSurprise();
    this.createMerchant();
    const towerHinted = this.registry.get(TOWER_HINT_KEY) === true;
    this.createTower();
    const towerNews = !towerHinted && this.registry.get(TOWER_HINT_KEY) === true;
    const corroHinted = this.registry.get(CORRO_HINT_KEY) === true;
    this.createCorro(towerNews);
    this.presentAttic(towerNews || (!corroHinted && this.registry.get(CORRO_HINT_KEY) === true));
    this.createBrinco();
    this.rooms = new WorldRooms(this, this.region);
    this.sparks = new WorldSparks(this, this.region, this.spec.id);
    this.posts = new WorldPosts(this, this.region, this.spec.id);
    this.shortcuts = new WorldShortcuts(this, this.region);
    this.hidden = new WorldHidden(this, this.region);
    this.pendingShortcut = undefined;
    this.createWeather();

    this.encounterStarted = false;
    this.wild = new Map();
    const saved = this.registry.get(WORLD_STATE_KEY) as WorldState | undefined;
    if (saved && saved.region === this.spec.id) {
      this.state = saved;
    } else {
      const rng = createRng(randomSeed());
      const entrance = { ...this.region.entrance };
      this.state = {
        region: this.spec.id,
        tile: entrance,
        rng,
        wildlife: createWildlife(this.region, this.spec.wildlife, entrance, rng, (r, tile) => this.assignCreature(r, tile), this.allowTile),
      };
    }
    this.tile = { ...this.state.tile };
    // Si ya se empieza junto a la torre (al volver de un combate), las campanas no suenan hasta irse y volver.
    this.nearTower = this.towerNear();
    // Se rehace al entrar: así se ven las bambas y la bici recién compradas (o dadas desde el panel de desarrollo).
    createHeroTexture(this, loadProgress().outfit);
    this.hero = this.add.image(this.centerOf(this.tile).x, this.centerOf(this.tile).y, 'hero', 0).setDepth(2);
    this.gear = new WorldGear(this, this.hero);
    const moveBar = document.getElementById('ui');
    if (moveBar) this.gear.createButtons(moveBar);
    this.steps = 0;
    this.createCompanion();

    const camera = this.cameras.main;
    camera.setBounds(0, 0, this.region.width * TILE_SIZE, this.region.height * TILE_SIZE);
    camera.startFollow(this.hero, true);
    camera.setRoundPixels(true);
    this.story = new WorldStory(this, this.region, this.hero);
    this.exits = new WorldExits(this, this.region);
    this.medals = new WorldMedals(this, this.story, this.spec.id);
    this.questThings = new WorldQuestThings(this, this.story);
    this.favors = new WorldFavors(this, this.story, this.spec.id);
    this.story.onRefresh = () => {
      this.questThings.refresh();
      this.favors.refresh();
    };
    this.story.onAskWhy = (scene) => {
      if (this.encounterStarted || this.storyBusy || dialogOpen()) return;
      void this.tell(() => playScenes([scene]));
    };
    this.refreshTeclaMark();
    this.grey = camera.postFX?.addColorMatrix();
    this.setGrey(this.greyTarget());

    this.setupKeyboard();
    this.marker = new TapMarker(this, TILE_SIZE);
    // Con el mundo gris o de noche, la flecha, el objetivo y la marca del dedo siguen a todo color (H18, H19).
    new VividLayer(this, () => [...this.story.vividObjects(), this.marker.g]);
    this.band = loadProgress().band;
    this.taps = [];
    this.tapGoal = undefined;
    this.routeRun = false;
    this.runSteps = 0;
    this.touch = new TouchMove(this, {
      band: () => loadProgress().band,
      onTap: (pointer) => this.tapAt(pointer),
      talkerAt: (wx, wy) => this.story.talkerAt({ x: Math.floor(wx / TILE_SIZE), y: Math.floor(wy / TILE_SIZE) }),
      canMove: () => !this.encounterStarted && !this.storyBusy && !dialogOpen(),
      onStickStart: () => {
        this.route = [];
        this.pendingShortcut = undefined;
        this.tapGoal = undefined;
        this.marker.hide();
        this.hand?.hide();
        const lessons = loadHandLessons();
        if (!lessons.stickUsed) saveHandLessons({ ...lessons, stickUsed: true });
        this.handTeaching = false;
      },
    });
    this.setupHand();
    if (__DEV_TOOLS__) this.setupMates();
    this.syncWild();
    this.refreshZones();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.removeSign();
      this.story.destroy();
    });
    // Después del final siempre hay un encargo en marcha.
    applyQuestEvent(undefined);
    this.story.refresh();
    this.greetEvent();
    // Uni en un buen sitio (#263): la campana de parar y, tras un combate, «¿Cómo vas?». Se mira cada pocos segundos
    // y solo cuando el mapa está tranquilo (sin historia, combate, diálogo ni panel abierto).
    const lastBattle = this.registry.get(BATTLE_RESULT_KEY) as BattleResult | undefined;
    this.carePending = { battle: lastBattle !== undefined, escaped: lastBattle !== undefined && !lastBattle.won };
    this.time.addEvent({ delay: 2500, loop: true, callback: () => this.careCheck() });
    // Artilugios nuevos que no salieron en el combate (medallas, o quien vuelve de otra versión). Si hay historia, al final de ella.
    // Antes, a quien jugaba con el mapa de antes, una sola vez: «¡El mapa ha crecido!» (#252).
    this.time.delayedCall(1400, () => {
      if (this.storyBusy) return;
      void this.tell(async () => {
        await this.mapNews();
        await announceGadgets(loadProgress());
      });
    });
    if (this.registry.get(ARRIVAL_KEY) === this.spec.id) {
      this.registry.remove(ARRIVAL_KEY);
      void this.arrive();
      return;
    }
    this.afterBattle();
  }

  /** «Mi clase en directo» encendida: los compañeros salen en el mapa. Se puede encender y apagar sin salir de él. */
  private setupMates(): void {
    let gone = false;
    const show = async (): Promise<void> => {
      this.mates?.destroy();
      this.mates = undefined;
      const live = this.registry.get(LIVE_KEY) as LiveClass | undefined;
      if (!live) return;
      // Dentro del `if` para que la web publicada ni siquiera lleve el fichero.
      if (__DEV_TOOLS__) {
        const { WorldMates } = await import('../online/worldMates');
        if (gone || this.mates || this.registry.get(LIVE_KEY) !== live) return;
        live.enter(this.spec.id, this.tile);
        this.mates = new WorldMates({ scene: this, hero: this.hero, live, locale: loadProgress().locale, busy: () => this.encounterStarted || this.storyBusy || dialogOpen() });
      }
    };
    const changed = (): void => void show();
    this.game.events.on(LIVE_CHANGED, changed);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gone = true;
      this.game.events.off(LIVE_CHANGED, changed);
      this.mates?.destroy();
      this.mates = undefined;
      // En un combate, en casa…: para los demás, sigue ahí con su cuaderno.
      (this.registry.get(LIVE_KEY) as LiveClass | undefined)?.setBusy(true);
    });
    void show();
  }

  /**
   * El final de 3.º (debate de la Torre del Reloj): ganada la Torre y terminada su historia, la escena del
   * Cero, la décima campana y Trotamundos. Si se cerró a medias, vuelve a salir al entrar en el mapa.
   */
  private finaleDue(): boolean {
    const progress = loadProgress();
    const last = finalCastle();
    if (!last || progress.trotamundos) return false;
    return castleProgress(progress.castles, last.id).won && regionDone(progress.story, last.region);
  }

  /**
   * Aviso «¡El mapa ha crecido!» (#252; debate del pulido del mapa, punto 1): Uni lo cuenta en dos
   * globos cortos a quien jugaba con el mapa de antes, una sola vez, y el botón «Mapa» brilla hasta
   * que lo toca. Se apunta antes de enseñarlo, para que no salga dos veces aunque cierre el juego.
   */
  private async mapNews(): Promise<void> {
    const progress = loadProgress();
    if (!needsMapNews(progress)) return;
    markMapNewsSeen();
    const both = (key: StringKey): { es: string; ca: string } => ({ es: tr(key, 'es'), ca: tr(key, 'ca') });
    await playDialog([{ who: 'uni', text: both('mapNewsGrew') }, { who: 'uni', text: both('mapNewsMap') }], {
      locale: progress.locale,
      nickname: nickname(),
      voice: voiceOn(progress),
    });
    if (this.scene.isActive()) {
      document.querySelector('.world-button-map')?.classList.add('world-bag-new');
      document.querySelector('.world-button-bag')?.classList.add('world-bag-has-new');
    }
  }

  /** Al entrar al mapa durante un evento de temporada, un cartel lo anuncia (una vez por partida). */
  private greetEvent(): void {
    const event = currentEvent();
    if (!event || this.registry.get(EVENT_GREETED_KEY) === event.id) return;
    // La primera vez en el mapa solo cuenta el objetivo (rescatar al Sumus Brote): la fiesta, a la vuelta.
    if (firstSteps(loadProgress())) return;
    this.registry.set(EVENT_GREETED_KEY, event.id);
    const locale = loadProgress().locale;
    this.time.delayedCall(800, () => banner(`${event.name[locale]} · ${event.greeting[locale]}`, 'win', 3200));
  }

  /** Gris de la región del mapa según sus capítulos terminados. */
  private greyTarget(): number {
    const progress = loadProgress();
    return greyFor(storyIn(progress.story, progress.at), progress.band);
  }

  /** Primera vez en una región: su nombre y lo que cuenta Uni al llegar. */
  private async arrive(): Promise<void> {
    const data = regionStory(this.spec.id);
    const locale = loadProgress().locale;
    sfx('quest');
    banner(data.name[locale], 'info', 2600);
    await this.wait(1200);
    if (data.arrival) {
      const arrival = data.arrival;
      await this.tell(() => playScenes([arrival]));
    }
    this.story.refresh();
  }

  /** Por el cartel del camino a otra región: se guarda dónde está y el mapa se rehace. */
  private async goTo(to: string): Promise<void> {
    const progress = loadProgress();
    const trip = travel(progress.story, this.spec.id, to);
    if (!trip) return;
    const locale = progress.locale;
    await this.tell(async () => {
      sfx('door');
      banner(`${tr('travelTo', locale)} ${regionStory(to).name[locale]}`, 'info', 1600);
      await this.wait(900);
    });
    progress.story = trip.story;
    progress.at = trip.at;
    saveProgress(progress);
    this.registry.remove(WORLD_STATE_KEY);
    if (trip.first) this.registry.set(ARRIVAL_KEY, trip.at);
    this.encounterStarted = true;
    this.scene.restart();
  }

  private setGrey(level: number): void {
    this.greyLevel = level;
    if (!this.grey) return;
    this.grey.reset();
    this.grey.grayscale(level);
  }

  /** Al volver de un combate de la historia, se cuenta lo que ha pasado. */
  private afterBattle(): void {
    const result = this.registry.get(BATTLE_RESULT_KEY) as BattleResult | undefined;
    this.registry.remove(BATTLE_RESULT_KEY);
    const medal = this.registry.get(PENDING_MEDAL_KEY) as string | undefined;
    this.registry.remove(PENDING_MEDAL_KEY);
    if (medal && result) this.afterMedalBattle(medal, result);
    const pending = this.registry.get(PENDING_OUTCOME_KEY) as StoryOutcome | undefined;
    this.registry.remove(PENDING_OUTCOME_KEY);
    // El final cerrado a medias: se vuelve a él (sin pasar por el mapa).
    if (!pending && this.finaleDue()) {
      this.scene.start('finale');
      return;
    }
    if (pending) {
      void this.showOutcome(pending);
      return;
    }
    const pendingQuest = this.registry.get(PENDING_QUEST_KEY) as QuestOutcome | undefined;
    this.registry.remove(PENDING_QUEST_KEY);
    if (pendingQuest) {
      void this.showQuest(pendingQuest);
      return;
    }
    if (!result) return;
    if (result.won && result.story.where === 'wild') {
      const q = applyQuestEvent({ type: 'battleWon', rescued: result.rescued });
      if (q.changed) void this.showQuest(q);
    }
    if (!result.won) {
      // Perder no quita nada: Uni lo dice y se sigue.
      if (result.story.where !== 'wild') void this.tell(() => playScenes(['defeat']));
      return;
    }
    // Lo de dentro de los castillos lo cuenta el plano del castillo, no el mapa.
    if (result.story.where === 'castle' || result.story.where === 'guardian') return;
    const where = result.story.where === 'first' ? 'wild' : result.story.where;
    const outcome = applyStoryEvent({ type: 'battleWon', where, ...(result.story.crystal !== undefined ? { crystal: result.story.crystal } : {}) });
    if (outcome.changed) void this.showOutcome(outcome);
  }

  /** Lo que queda por preguntar del último combate (#263). */
  private carePending = { battle: false, escaped: false };

  /** Uni habla en un buen sitio: el mapa quieto y nada abierto. */
  private careCheck(): void {
    if (this.storyBusy || this.encounterStarted || this.moving || dialogOpen() || document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
    if (!careDue(this.carePending)) return;
    const after = this.carePending;
    this.carePending = { battle: false, escaped: false };
    void this.tell(() => careAtGoodPlace(this, after).then(() => undefined));
  }

  /** Bloquea el mapa mientras dura `run`. */
  private async tell(run: () => Promise<void>): Promise<void> {
    this.storyBusy = true;
    this.route = [];
    try {
      await run();
    } finally {
      this.storyBusy = false;
    }
  }

  /** Enseña lo que ha pasado en la historia: objeto, diálogos, capítulo, zona y final. */
  private async showOutcome(outcome: StoryOutcome): Promise<void> {
    await this.showOutcomeNow(outcome);
    if (this.scene.isActive() && this.finaleDue()) {
      this.scene.start('finale');
      return;
    }
    // Si el siguiente objetivo está justo aquí (Pedrolo tras presentarse), empieza sin tener que irse y volver.
    if (this.scene.isActive()) this.handleStory();
  }

  private showOutcomeNow(outcome: StoryOutcome): Promise<void> {
    return this.tell(async () => {
      const locale = loadProgress().locale;
      if (outcome.item) {
        sfx('quest');
        const label = `${ITEMS[outcome.item.id].found[locale]} ${outcome.item.have}/${outcome.item.need}`;
        banner(label, 'win', 1800);
        await this.wait(1200);
      }
      this.story.refresh();
      if (outcome.zoneOpened) {
        const zone = this.zones.find((z) => z.def.id === outcome.zoneOpened);
        if (outcome.scenes.length > 0) await playScenes(outcome.scenes);
        if (zone) await new Promise<void>((resolve) => this.story.focusOn(zone.gate, () => {
          this.openZone(zone);
          resolve();
        }));
        await this.wait(1200);
      } else if (outcome.scenes.length > 0) {
        // Al ganar al Gran Borrón, antes de Borroncito: el recuerdo de aquella noche (remates de la entrada).
        if (outcome.scenes[0] === 'finale') await this.rememberColdOpen();
        await playScenes(outcome.scenes);
      }
      if (outcome.chapterDone !== undefined) await this.chapterDone();
      await announceGadgets(loadProgress());
      if (outcome.finished) {
        await this.ending();
        // Y ahora, el primer encargo de los personajes.
        applyQuestEvent(undefined);
      }
      this.story.refresh();
    });
  }

  /** Hablar con quien da el encargo: lo pide y queda aceptado. */
  private async acceptQuest(npc: MapNpc): Promise<void> {
    const progress = loadProgress();
    const quest = progress.quest;
    const template = quest ? questTemplate(quest.template) : undefined;
    if (!quest || !template) return;
    // En los de buscar, la pista de pasos va en lo que pide.
    const clue = this.story.questClue();
    const ask = (locale: 'es' | 'ca'): string => questText(template.ask, quest.need, locale, clue ? clueText(clue, locale) : '');
    await this.tell(() =>
      playDialog([{ who: npc, text: { es: ask('es'), ca: ask('ca') } }], {
        locale: progress.locale,
        nickname: nickname(),
        voice: voiceOn(progress),
      }),
    );
    sfx('quest');
    applyQuestEvent({ type: 'talked', npc });
    this.story.refresh();
    // Los acertijos empiezan ya, sin tener que irse y volver.
    if (this.scene.isActive()) this.handleStory();
  }

  /** Enseña el avance del encargo y, si se ha terminado, el premio y el agradecimiento. */
  private async showQuest(outcome: QuestOutcome): Promise<void> {
    this.story.refresh();
    const done = outcome.done;
    const template = done ? questTemplate(done.template) : undefined;
    if (!done || !template) return;
    const progress = loadProgress();
    await this.tell(async () => {
      sfx('chest');
      confetti(50);
      banner(`${tr('questComplete', progress.locale)} +${done.reward} ${tr('coins', progress.locale)}`, 'win', 2400);
      await this.wait(1200);
      // En uno de llevar, da las gracias quien lo recibe. `{n}`: cuántas eran (contar).
      const who = done.kind === 'deliver' && template.to ? template.to : done.npc;
      const thanks = { es: questText(template.thanks, done.need, 'es'), ca: questText(template.thanks, done.need, 'ca') };
      await playDialog([{ who, text: thanks }], { locale: progress.locale, nickname: nickname(), voice: voiceOn(progress) });
    });
    this.story.refresh();
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  /** Capítulo terminado: el mundo recupera parte del color. */
  private async chapterDone(): Promise<void> {
    const locale = loadProgress().locale;
    sfx('levelUp');
    banner(tr('chapterDone', locale), 'win', 2600);
    confetti(40);
    const target = this.greyTarget();
    const from = this.greyLevel;
    if (reducedMotionNow()) this.setGrey(target);
    else this.tweens.addCounter({ from, to: target, duration: 1600, onUpdate: (t) => this.setGrey(t.getValue() ?? target) });
    await this.wait(2000);
    // El gris es «lo que yo arreglo»: Uni lo dice cuando baja (remates de la entrada).
    if (target < from - 0.01) await playScenes(['color-back']);
  }

  /** Las dos cuentas de la entrada: se recuerda lo que hizo aquella noche, nunca la derrota. */
  private async rememberColdOpen(): Promise<void> {
    const progress = loadProgress();
    await playDialog(coldOpenMemoryLines(progress.coldOpen, progress.band), { locale: progress.locale, nickname: nickname(), voice: voiceOn(progress) });
  }

  /** Final de la historia: fiesta en el pueblo. */
  private async ending(): Promise<void> {
    const locale = loadProgress().locale;
    sfx('win');
    confetti(120);
    banner(tr('questDone', locale), 'win', 4000);
    await this.wait(2500);
    // La historia que acaba (la de las Cumbres termina en la Torre del Reloj, que está en la Pradera).
    const story = regionStory(loadProgress().story.region);
    // El final de 3.º: lo que viene lo cuenta la escena del Cero (`finale`), no la fiesta de región.
    if (finalCastle()?.region === story.id) return;
    await playScenes([story.afterEnding]);
    // La última región programada: cierre de temporada (debate del 15 dic). «Trotamundos» se guarda para el final de verdad.
    if (!story.next) await playScenes(['season-close']);
    if (this.scene.isActive()) await this.proposeStop(story);
  }

  /** Al salvar una región, proponer parar: lo tiene todo guardado (debate del 15 dic). */
  private async proposeStop(story: RegionStory): Promise<void> {
    if (careOpen()) return;
    const progress = loadProgress();
    const options = { locale: progress.locale, voice: voiceOn(progress) };
    const next = story.next ? regionStory(story.next).name[progress.locale] : undefined;
    const answer = await showRegionSaved(options, { region: story.name[progress.locale], ...(next ? { next } : {}) }, today);
    if (answer === 'stop') {
      await showBye(options);
      if (this.scene.isActive()) this.scene.start('title');
      return;
    }
    // Ya ha dicho que sigue: que la campana y «¿Cómo vas?» no pregunten justo ahora otra vez.
    snoozeBell(progress.band);
    markMoodAsked();
  }

  /** Algo de la historia en esta casilla: hablar, combatir o los acertijos. */
  private handleStory(): boolean {
    if (this.storyBusy || this.encounterStarted) return false;
    const action = this.story.arrive(this.tile, this.state.rng);
    if (!action) return this.handleExit();
    // Pasar por encima del cartel de camino a otra región no cuenta: hay que pararse en él.
    if (action.type === 'travel' && this.route.length > 0) return false;
    void this.runStory(action);
    return true;
  }

  /** Al pararse en el cartel del final de un camino del borde (#229): se viaja o se dice que aún está cerrado. */
  private handleExit(): boolean {
    if (this.route.length > 0) return false;
    const progress = loadProgress();
    const exit = this.exits.at(this.tile, this.spec.id, progress.story, progress.locale);
    if (!exit) return false;
    if (exit.type === 'travel') {
      void this.goTo(exit.to);
      return true;
    }
    this.showMessage(exit.text);
    return false;
  }

  private async runStory(action: StoryAction): Promise<void> {
    if (action.type === 'battle') {
      if (!this.canFightNow(action.encounter)) return;
      const appears = regionStory(this.spec.id).boss.appears;
      if (action.encounter.story?.where === 'boss') await this.tell(() => playScenes([appears]));
      this.startBattle(action.encounter);
      return;
    }
    if (action.type === 'riddles') {
      this.state.tile = { ...this.tile };
      this.registry.set(WORLD_STATE_KEY, this.state);
      this.encounterStarted = true;
      this.scene.start('riddle');
      return;
    }
    if (action.type === 'quest') {
      await this.acceptQuest(action.npc);
      return;
    }
    if (action.type === 'travel') {
      await this.goTo(action.to);
      return;
    }
    if (action.type === 'needTool') {
      this.showMessage(tr(NEED_TOOL[action.tool], loadProgress().locale));
      return;
    }
    if (action.type === 'castleClosed') {
      const castle = getCastle(action.castle);
      const locale = loadProgress().locale;
      this.showMessage(`${castle?.name[locale] ?? ''} · ${tr('castleClosed', locale)}`);
      return;
    }
    if (action.type === 'castle') {
      this.leaveFor('castle', { castle: action.castle });
      return;
    }
    if (action.type === 'pick') {
      sfx('step');
      this.leaveFor('pick', action.pick);
      return;
    }
    if (action.type === 'train') {
      // Andar antes de entrenar (paquete 2, 22 dic 2026): el niño llega andando a Tecla y allí hace sus cuentas.
      sfx('step');
      this.leaveFor('placement', {});
      return;
    }
    if (action.type === 'climb') {
      const intro = action.intro;
      if (intro) await this.tell(() => playScenes([intro]));
      // Al volver, en la misma casilla: hechas, las piedras o la compuerta ya no hacen nada.
      this.state.tile = { ...this.tile };
      this.registry.set(WORLD_STATE_KEY, this.state);
      this.encounterStarted = true;
      this.route = [];
      sfx('step');
      this.scene.start('puzzle', { climb: action.climb });
      return;
    }
    if (action.type === 'deliver') {
      // Llegar con lo que se lleva ya lo cumple: quien lo recibe da las gracias.
      const outcome = applyQuestEvent({ type: 'talked', npc: action.npc });
      if (outcome.changed) await this.showQuest(outcome);
      return;
    }
    if (action.type === 'count') {
      await this.openCount();
      return;
    }
    const npc = action.npc;
    if (!action.target) {
      // La abuela Tecla cambia las chispitas perdidas por objetos (#119).
      if (npc === 'tecla') await this.openTecla();
      else await this.tell(() => playScenes([idleScene(npc)]));
      return;
    }
    const outcome = applyStoryEvent({ type: 'talked', npc });
    if (outcome.changed) await this.showOutcome(outcome);
    else await this.tell(() => playScenes([idleScene(npc)]));
  }

  /** Sale del mapa a otra pantalla; al volver, el personaje está en la misma casilla. */
  private leaveFor(scene: string, data: object): void {
    this.state.tile = { ...this.tile };
    this.registry.set(WORLD_STATE_KEY, this.state);
    this.encounterStarted = true;
    this.route = [];
    this.scene.start(scene, data);
  }

  /** Corazones guardados (sin dato, llenos). Se lee de la partida guardada una vez por cambio de escena. */
  private heartsLeft(): number | undefined {
    if (this.heartsCache === undefined) this.heartsCache = { value: loadProgress().hearts ?? undefined };
    return this.heartsCache.value;
  }

  private heartsCache: { value: number | undefined } | undefined;

  /** Sin corazones no se lucha (salvo el primer combate): hay que ir a casa a descansar. */
  private canFightNow(data?: EncounterData): boolean {
    if (data?.story?.where === 'first' || canFight(loadProgress().hearts ?? undefined)) return true;
    sfx('wrong');
    this.showMessage(tr('heartsNone', loadProgress().locale));
    return false;
  }

  private startBattle(data: EncounterData): void {
    if (!this.canFightNow(data)) return;
    this.encounterStarted = true;
    this.route = [];
    this.state.tile = { ...this.tile };
    this.registry.set(WORLD_STATE_KEY, this.state);
    this.scene.start('battle', data);
  }

  /**
   * Mundo de cerca y mapa limpio (revisión del 13 dic): un solo botón,
   * «Mochila», arriba a la derecha. Al tocarlo se despliegan Artilugios,
   * Colección, Misiones, Armario, Mi casa y Mapa. Si algo nuevo espera (en
   * casa o en el mapa), un punto dorado en la Mochila, sin número.
   */
  private createCollectionButton(): void {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const locale = loadProgress().locale;
    const bag = document.createElement('button');
    bag.type = 'button';
    bag.className = 'btn btn-small world-button world-button-bag';
    bag.textContent = tr('bagButton', locale);
    withIcon(bag, 'bag', 24);
    bag.setAttribute('aria-expanded', 'false');
    bag.setAttribute('aria-controls', 'world-bag');
    const list = document.createElement('div');
    list.id = 'world-bag';
    list.className = 'world-bag';
    list.hidden = true;
    const close = (): void => {
      list.hidden = true;
      bag.setAttribute('aria-expanded', 'false');
    };
    bag.addEventListener('pointerdown', (e) => e.stopPropagation());
    bag.addEventListener('click', () => {
      if (this.encounterStarted || this.storyBusy) return;
      sfx('tap');
      list.hidden = !list.hidden;
      bag.setAttribute('aria-expanded', String(!list.hidden));
      if (!list.hidden) list.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    });
    list.addEventListener('pointerdown', (e) => e.stopPropagation());
    list.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      close();
      bag.focus({ preventScroll: true });
    });
    // Tocar el mapa fuera de la lista la cierra (y el toque sigue moviendo al personaje).
    this.input.on('pointerdown', close);
    const item = (cls: string, label: string, run: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn world-bag-item ${cls}`;
      b.textContent = label;
      b.addEventListener('click', () => {
        close();
        run();
      });
      return b;
    };
    const gadgets = withIcon(item('world-bag-gadgets', tr('bagGadgets', locale), () => {
      if (this.encounterStarted || this.storyBusy) return;
      void this.tell(() => openBackpackPanel(ui));
    }), 'sparkle', 24);
    const collection = item('world-bag-collection', tr('collection', locale), () => this.openCollection());
    const missions = item('world-button-missions', tr('missions', locale), () => {
      if (this.encounterStarted || this.storyBusy) return;
      void this.tell(() => openMissionsPanel(ui, loadProgress()));
    });
    const wardrobe = item('world-button-wardrobe', tr('wardrobe', locale), () => this.openItems('wardrobe'));
    const home = item('world-button-home', tr('homeButton', locale), () => this.enterHome());
    // Brote (#260): lo nuevo espera en casa, y se nota en la Mochila y en «Mi casa».
    if (homeNewsWaiting(loadProgress())) {
      home.classList.add('world-bag-new');
      home.setAttribute('aria-label', tr('homeHasNews', locale));
      bag.classList.add('world-bag-has-new');
    }
    const map = item('world-button-map', tr('mapButton', locale), () => {
      map.classList.remove('world-bag-new');
      void this.openMap();
    });
    list.append(gadgets, collection, missions, wardrobe, home, map);
    // El Desván de Tecla: el punto dorado, solo hasta que entra la primera vez (nada de «vuelve cada día»).
    if (atticOpen(loadProgress())) {
      const attic = item('world-button-attic', tr('atticButton', locale), () => this.enterAttic());
      if (loadAttic().opened.length === 0) {
        attic.classList.add('world-bag-new');
        bag.classList.add('world-bag-has-new');
      }
      list.append(attic);
    }
    // Corazones que le quedan (se guardan entre combates): se llenan en casa.
    const progress = loadProgress();
    const max = maxHearts(progress.band, extraHearts(heartPieces(progress.roomsDone)));
    const left = Math.min(max, progress.hearts ?? max);
    const hearts = document.createElement('button');
    hearts.type = 'button';
    hearts.className = 'world-hearts';
    const heartsText = (): string => trf('heartsWorldLabel', loadProgress().locale, { n: left, max });
    hearts.setAttribute('aria-label', heartsText());
    hearts.replaceChildren(...heartRow(left, max, 24));
    hearts.addEventListener('pointerdown', (e) => e.stopPropagation());
    hearts.addEventListener('click', () => this.showMessage(heartsText()));
    // Con pocos corazones, los corazones laten para que se vea que hay que ir a curarse.
    if (left <= 2) hearts.classList.add('world-button-alert');
    // La tarjeta del encargo (`WorldStory`) va encima de los corazones, en la misma columna: así nunca los tapa (#253).
    const column = document.createElement('div');
    column.className = 'world-hud-left';
    column.append(hearts);
    ui.replaceChildren(bag, list, column);
    // El mapa llena la pantalla también con el móvil en vertical (#253): ya no hace falta pedir que se gire.
    // En un aparato de clase (#53), «Salir» deja el aparato limpio para el siguiente alumno.
    if (activeClassId(sessionStorage) !== null) {
      const leave = document.createElement('button');
      leave.type = 'button';
      leave.className = 'btn btn-small world-button world-button-left';
      leave.textContent = tr('classLeave', loadProgress().locale);
      leave.addEventListener('pointerdown', (e) => e.stopPropagation());
      leave.addEventListener('click', () => void this.leaveClass(leave));
      ui.append(leave);
    }
  }

  private async leaveClass(leave: HTMLButtonElement): Promise<void> {
    leave.disabled = true;
    leave.textContent = tr('classLeaving', loadProgress().locale);
    const classId = await leaveSharedDevice(appClassLoginBackend(), localStorage, sessionStorage);
    // Se recarga la página: sin memoria del alumno anterior y lista para el QR de la clase.
    window.location.assign(classId ? `${window.location.pathname}?clase=${encodeURIComponent(classId)}` : window.location.pathname);
  }

  private openCollection(): void {
    if (this.encounterStarted) return;
    // Se guarda dónde está el personaje y las criaturas para volver al mismo sitio.
    this.state.tile = { ...this.tile };
    this.registry.set(WORLD_STATE_KEY, this.state);
    this.encounterStarted = true;
    this.scene.start('collection');
  }

  /**
   * El suelo (#228): una sola capa con dos tilesets, el del suelo y el del
   * agua (sus fotogramas van detrás de los del suelo). El agua se anima
   * cambiando la imagen de su tileset, sin tocar ninguna casilla ni copiar el
   * mapa. Con «reducir movimiento» el agua se queda quieta.
   */
  private createGround(ground: readonly (readonly number[])[]): void {
    const tilemap = this.make.tilemap({ data: ground.map((row) => [...row]), tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const firstWater = WATER_TILESET_KEYS[0] ?? GROUND_TILESET_KEY;
    const groundSet = tilemap.addTilesetImage(GROUND_TILESET_KEY, GROUND_TILESET_KEY, TILE_SIZE, TILE_SIZE, 0, 0, 0);
    const waterSet = tilemap.addTilesetImage(firstWater, firstWater, TILE_SIZE, TILE_SIZE, 0, 0, GROUND_TILESET_SIZE);
    if (groundSet === null || waterSet === null) throw new Error('No se pudo crear el tileset del mapa');
    const layer = tilemap.createLayer(0, [groundSet, waterSet], 0, 0);
    if (layer === null) throw new Error('No se pudo crear la capa del mapa');
    this.drawWalkways();
    if (reducedMotion()) return;
    let shown = 0;
    this.time.addEvent({
      delay: ANIMATION_MS * 2,
      loop: true,
      callback: () => {
        shown = (shown + 1) % WATER_TILESET_KEYS.length;
        waterSet.setImage(this.textures.get(WATER_TILESET_KEYS[shown] ?? firstWater));
      },
    });
  }

  /**
   * Pasarelas del Lago (#166): el camino que cruza el agua (agua a los dos
   * lados) se ve como tablones de madera, girados según hacia dónde se anda.
   */
  private drawWalkways(): void {
    const { width, height, tiles } = this.region;
    const at = (x: number, y: number): string | undefined => (x < 0 || y < 0 || x >= width || y >= height ? undefined : tiles[y * width + x]);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (at(x, y) !== 'path') continue;
        const acrossNS = at(x - 1, y) === 'water' && at(x + 1, y) === 'water';
        const acrossEW = at(x, y - 1) === 'water' && at(x, y + 1) === 'water';
        if (!acrossNS && !acrossEW) continue;
        // El dibujo es de un puente que se cruza de arriba abajo; si se cruza de lado, se gira.
        this.add
          .image((x + 0.5) * TILE_SIZE, (y + 0.5) * TILE_SIZE, mapSpriteKey('bridge-fixed'))
          .setAngle(acrossNS ? 0 : 90)
          .setDepth(0.5);
      }
    }
  }

  /**
   * Compañero: la criatura elegida en la Colección anda un paso por detrás del
   * personaje y se mueve un poco (sus fotogramas). Solo compañía: no cuenta para
   * los encuentros ni para nada del juego.
   */
  private createCompanion(): void {
    this.companion = undefined;
    const chosen = loadProgress().companion;
    if (!chosen) return;
    // En su forma (#177), siempre más pequeña que las salvajes.
    const stage = growthStage(growthOf(loadProgress().collection, chosen.id));
    const key = creatureStageTexture(this, chosen.id, stage, chosen.shiny);
    if (!key || !this.textures.exists(key)) return;
    const { x, y } = this.centerOf(this.tile);
    const image = this.add.image(x - TILE_SIZE * 0.7, y + 2, key, 0).setScale(COMPANION_SCALE[stage]).setDepth(1.9);
    this.companion = image;
    if (reducedMotionNow()) return;
    let frame = 0;
    this.time.addEvent({ delay: ANIMATION_MS * 2, loop: true, callback: () => image.setFrame((frame = (frame + 1) % CREATURE_FRAMES)) });
  }

  /** El compañero va a la casilla que deja el personaje, mirando hacia donde anda. */
  private follow(from: Point, to: Point): void {
    const c = this.companion;
    if (!c) return;
    const { x, y } = this.centerOf(from);
    if (to.x !== from.x) c.setFlipX(to.x < from.x);
    this.tweens.killTweensOf(c);
    this.tweens.add({ targets: c, x, y: y + 2, duration: this.gear.stepMs(STEP_MS) + 40, delay: 30 });
  }

  /** Armario o tienda, encima del mapa. El personaje no se mueve mientras está abierto. */
  private openItems(mode: 'wardrobe' | 'shop'): void {
    const ui = document.getElementById('ui');
    if (!ui || this.encounterStarted || this.storyBusy) return;
    // Modo aula: en un rato de clase se abre en los últimos 5 minutos.
    if (itemsWaitForClassEnd()) return this.showMessage(tr('classItemsLater', loadProgress().locale));
    if (mode === 'shop') sfx('door');
    void this.tell(() =>
      openWardrobe(ui, {
        mode,
        onOutfit: (outfit) => {
          createHeroTexture(this, outfit);
          this.gear.refresh();
        },
        onGear: () => {
          createHeroTexture(this, loadProgress().outfit);
          this.gear.refresh();
        },
      }),
    );
  }

  /** La tienda (al pararse delante de su puerta) y el cofre sorpresa (al pisarlo). */
  private checkPlaces(): boolean {
    if (this.storyBusy || this.encounterStarted) return false;
    const room = this.rooms.at(this.tile);
    if (room) {
      // Al volver, aparece delante de la puerta (no encima, para no entrar otra vez sin querer).
      this.state.tile = { x: room.door.x, y: room.door.y + 1 };
      this.registry.set(WORLD_STATE_KEY, this.state);
      this.encounterStarted = true;
      this.route = [];
      sfx('door');
      this.scene.start('puzzle', { room: room.def.id });
      return true;
    }
    // La chispita se abre al ir a ella (tocándola o con el teclado), no al pisarla de paso con el joystick o un camino (H20).
    const spark = this.sparks.at(this.tile);
    const meant = this.keyStep || (this.tapGoal !== undefined && this.tapGoal.x === this.tile.x && this.tapGoal.y === this.tile.y);
    if (spark && meant && !dialogOpen()) {
      this.tapGoal = undefined;
      void this.openSpark(spark);
      return true;
    }
    const surprise = this.surprise;
    if (surprise && surprise.tile.x === this.tile.x && surprise.tile.y === this.tile.y) {
      this.state.tile = { ...this.tile };
      this.registry.set(WORLD_STATE_KEY, this.state);
      this.encounterStarted = true;
      this.route = [];
      sfx('chest');
      this.scene.start('surprise');
      return true;
    }
    if (this.checkDecoy()) return true;
    if (this.route.length === 0 && this.towerDoors.some((d) => d.x === this.tile.x && d.y === this.tile.y) && !dialogOpen()) {
      this.state.tile = { ...this.tile };
      this.registry.set(WORLD_STATE_KEY, this.state);
      this.encounterStarted = true;
      sfx('door');
      this.scene.start('tower', { day: dateKey(new Date()) });
      return true;
    }
    const corro = this.corroDoor;
    if (corro && this.route.length === 0 && corro.x === this.tile.x && corro.y === this.tile.y && !dialogOpen()) {
      // Al volver, aparece justo debajo (no encima, para no entrar otra vez sin querer).
      this.state.tile = { x: corro.x, y: corro.y + 1 };
      this.registry.set(WORLD_STATE_KEY, this.state);
      this.encounterStarted = true;
      sfx('door');
      this.scene.start('corro', { from: 'world' });
      return true;
    }
    const merchant = this.merchant;
    if (merchant && this.route.length === 0 && merchant.talk.x === this.tile.x && merchant.talk.y === this.tile.y && !dialogOpen()) {
      void this.openMerchant(merchant.day);
      return true;
    }
    const heal = this.healDoor;
    if (heal && this.route.length === 0 && heal.x === this.tile.x && heal.y === this.tile.y) {
      this.enterHealer();
      return true;
    }
    if (heal && !this.registry.get(HEAL_HINT_KEY) && Math.abs(heal.x - this.tile.x) + Math.abs(heal.y - this.tile.y) <= 3) {
      this.registry.set(HEAL_HINT_KEY, true);
      this.showMessage(tr('healHint', loadProgress().locale));
    }
    const door = this.homeDoor;
    if (door && this.route.length === 0 && door.x === this.tile.x && door.y === this.tile.y) {
      this.enterHome();
      return true;
    }
    if (door && !this.registry.get(HOME_HINT_KEY) && Math.abs(door.x - this.tile.x) + Math.abs(door.y - this.tile.y) <= 3) {
      this.registry.set(HOME_HINT_KEY, true);
      this.showMessage(tr('homeHint', loadProgress().locale));
    }
    if (this.route.length > 0) return false;
    if (this.shopDoors.some((d) => d.x === this.tile.x && d.y === this.tile.y)) {
      this.openItems('shop');
      return true;
    }
    return false;
  }

  /** Encargos de buscar y de contar (#147): pisar lo perdido lo encuentra; pisar una cosa de contar la marca. */
  private handleQuestStep(): boolean {
    if (this.storyBusy || this.encounterStarted) return false;
    if (this.questThings.step(this.tile)) sfx('tap');
    const quest = loadProgress().quest;
    const clue = this.story.questClue();
    if (!quest?.accepted || quest.kind !== 'find' || !clue || clue.tile.x !== this.tile.x || clue.tile.y !== this.tile.y) return false;
    sfx('chest');
    burst(this, this.hero.x, this.hero.y - 4, 'star', 14);
    this.showMessage(tr('findFound', loadProgress().locale));
    const outcome = applyQuestEvent({ type: 'found' });
    if (outcome.changed) void this.showQuest(outcome);
    return true;
  }

  /** Volver con quien pidió contar: el teclado, sin tiempo; el mapa se queda a la vista. */
  private async openCount(): Promise<void> {
    const ui = document.getElementById('ui');
    const progress = loadProgress();
    const quest = progress.quest;
    const count = quest ? questTemplate(quest.template)?.count : undefined;
    const center = this.story.questCountCenter();
    if (!ui || !quest || !count || !center) return;
    sfx('talk');
    let right = false;
    await this.tell(async () => {
      right = await openCountPanel(
        ui,
        { question: count.question[progress.locale], locale: progress.locale, answer: quest.need, groups: quest.need >= COUNT_GROUPS_FROM },
        (parts) => this.lookAtFree(center, parts),
      );
      this.followHero();
    });
    if (!right) return;
    const outcome = applyQuestEvent({ type: 'counted', answer: quest.need });
    if (outcome.changed) await this.showQuest(outcome);
  }

  /** Mueve la cámara para que `tile` quede en el hueco del mapa que dejan las partes de un panel. */
  private lookAtFree(tile: Point, parts: readonly HTMLElement[]): void {
    const canvas = this.game.canvas.getBoundingClientRect();
    if (canvas.width === 0) return;
    // Cerca del borde derecho la cámara no puede ir más allá: el panel, mejor a la izquierda.
    if (tile.x > this.region.width / 2) parts[0]?.parentElement?.classList.add('is-left');
    let { left, right, top, bottom } = canvas;
    const midX = canvas.left + canvas.width / 2;
    const midY = canvas.top + canvas.height / 2;
    for (const part of parts) {
      const r = part.getBoundingClientRect();
      if (r.left >= right || r.right <= left || r.top >= bottom || r.bottom <= top) continue;
      if (r.left > midX) right = Math.min(right, r.left);
      else if (r.right < midX) left = Math.max(left, r.right);
      else if (r.top > midY) bottom = Math.min(bottom, r.top);
      else if (r.bottom < midY) top = Math.max(top, r.bottom);
    }
    const scale = this.scale.width / canvas.width;
    const camera = this.cameras.main;
    const target = this.centerOf(tile);
    const freeX = ((left + right) / 2 - canvas.left) * scale;
    const freeY = ((top + bottom) / 2 - canvas.top) * scale;
    camera.stopFollow();
    camera.pan(target.x + camera.width / 2 - freeX, target.y + camera.height / 2 - freeY, reducedMotionNow() ? 0 : 500, 'Sine.easeInOut');
  }

  /** La cámara vuelve a seguir al personaje. */
  private followHero(): void {
    const camera = this.cameras.main;
    camera.pan(this.hero.x, this.hero.y, reducedMotionNow() ? 0 : 400, 'Sine.easeInOut', false, (_c, p) => {
      if (p === 1) camera.startFollow(this.hero, true);
    });
  }

  /**
   * Medallas partidas (#146): recoger una mitad del suelo, probarla con el
   * vecino que guarda la otra o recoger el premio que ha aparecido.
   */
  private handleMedals(): boolean {
    if (this.storyBusy || this.encounterStarted || dialogOpen()) return false;
    const spot = this.medals.at(this.tile);
    if (!spot) return false;
    const progress = loadProgress();
    const locale = progress.locale;
    const { medal } = spot;
    if (spot.kind === 'half') {
      progress.medals = pickHalf(progress.medals, medal.id);
      saveProgress(progress);
      sfx('quest');
      this.medals.refresh();
      this.showMessage(trf('medalHalfFound', locale, { n: medal.mine }));
      return true;
    }
    if (spot.kind === 'reward') {
      if (medal.reward.kind === 'chest') {
        progress.coins += MEDAL_CHEST_COINS;
        progress.medals = claimMedal(progress.medals, medal.id);
        saveProgress(progress);
        sfx('chest');
        confetti(30);
        this.medals.refresh();
        this.showMessage(`${tr('medalChest', locale)} +${MEDAL_CHEST_COINS} ${tr('coins', locale)}`);
        return true;
      }
      // La criatura brillante: un combate como los demás, con ejercicios de su nivel.
      if (!this.canFightNow()) return true;
      const pick = pickSkill(progress.profile, this.state.rng);
      this.registry.set(PENDING_MEDAL_KEY, medal.id);
      this.startBattle({ wandererId: -1, data: { creature: medal.reward.creature, skill: pick.skill, slot: pick.slot, shiny: true }, story: { where: 'wild' } });
      return true;
    }
    // Si tiene algo de la historia o del encargo, eso va primero; la medalla, al volver.
    if (this.story.wantsToTalk(medal.npc)) return false;
    // Con mitades en la mochila, basta con acercarse. Sin ninguna, lo cuenta al ponerse encima, una vez por partida.
    const introKey = `medalIntro:${medal.id}`;
    const onTop = spot.tile.x === this.tile.x && spot.tile.y === this.tile.y;
    if (halvesInBag(progress.medals).length === 0 && (!onTop || this.registry.get(introKey))) return false;
    this.medals.seen(medal);
    this.registry.set(introKey, true);
    void this.openMedal(medal);
    return true;
  }

  private async openMedal(medal: MedalDefinition): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const progress = loadProgress();
    sfx('talk');
    let fits = false;
    await this.tell(async () => {
      fits = await openMedalPanel(ui, {
        medal,
        bag: halvesInBag(progress.medals),
        locale: progress.locale,
        state: progress.medals,
        onFit: (state) => {
          const now = loadProgress();
          now.medals = state;
          saveProgress(now);
        },
      });
    });
    if (!fits) return;
    // Algo cambia en el mapa: se mira dónde ha aparecido el premio.
    this.medals.refresh();
    const tile = this.medals.rewardTile(medal.id);
    if (tile) await this.tell(() => new Promise<void>((resolve) => this.story.focusOn(tile, resolve)));
    // Las medallas también traen artilugios (Cubo de Remo, Esponja de Aina).
    await this.tell(() => announceGadgets(loadProgress()));
  }

  /**
   * Cadena de favores (#148): al acercarse al vecino del eslabón de ahora,
   * su problema. Si tiene algo de la historia o del encargo, eso va primero.
   */
  private handleFavor(): boolean {
    if (this.storyBusy || this.encounterStarted || dialogOpen()) return false;
    const now = this.favors.at(this.tile);
    if (!now || this.story.wantsToTalk(now.link.npc)) return false;
    this.favors.seen(now.link);
    void this.openFavor(now.link, now.index);
    return true;
  }

  private async openFavor(link: FavorLink, index: number): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const progress = loadProgress();
    const { band, locale } = progress;
    sfx('talk');
    let finished = false;
    await this.tell(async () => {
      await openFavorPanel(ui, {
        link,
        index,
        band,
        locale,
        onRight: () => {
          const saved = loadProgress();
          const result = answerFavor(saved.favors, saved.story, band, favorAnswer(link, band));
          if (!result.right) return;
          saved.favors = result.state;
          if (result.done && !saved.treasures.includes(FAVORS_TREASURE.id)) {
            const before = wardrobeOf(saved);
            saved.treasures = [...saved.treasures, FAVORS_TREASURE.id];
            saveProgress(saved);
            showNewItems(earnedSince(before, saved), saved);
            finished = true;
          } else saveProgress(saved);
        },
      });
    });
    this.story.refresh();
    if (!finished) return;
    sfx('win');
    confetti(80);
    // El adorno ya sale en el aviso de «¡Mueble nuevo!».
    banner(tr('favorsDone', locale), 'win', 3000);
  }

  /** Vuelta del combate con la criatura brillante de una medalla: si se ha rescatado, el premio está recogido. */
  private afterMedalBattle(id: string, result: BattleResult): void {
    const progress = loadProgress();
    if (result.won && result.rescued) {
      progress.medals = claimMedal(progress.medals, id);
      saveProgress(progress);
      this.medals.refresh();
      return;
    }
    // Si no se ha rescatado, sigue esperando en su sitio: no se pierde nada.
    this.time.delayedCall(600, () => this.showMessage(tr('medalCreatureWaits', progress.locale)));
  }

  /** Acertijo de una chispita perdida: al resolverlo se guarda y desaparece del mapa. */
  private async openSpark(spot: SparkSpot): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const progress = loadProgress();
    sfx('spark');
    await this.tell(async () => {
      const got = await openSparkPanel(ui, sparkPuzzle(spot, sparkTier(progress.grade, progress.band)), progress.locale, () => {
        const now = loadProgress();
        if (!now.sparks.includes(spot.id)) now.sparks = [...now.sparks, spot.id];
        saveProgress(now);
        return sparkBalance(now.sparks, now.owned);
      });
      if (got) {
        this.sparks.collect(spot.id);
        this.refreshTeclaMark();
      }
    });
  }

  /** El cambio de la abuela Tecla: lo que se cambia se pone y se ve en el mapa. */
  private async openTecla(): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    sfx('talk');
    let goUp = false;
    await this.tell(() =>
      openTeclaPanel(
        ui,
        (outfit) => {
          createHeroTexture(this, outfit);
          this.gear.refresh();
        },
        atticOpen(loadProgress()) ? () => (goUp = true) : undefined,
      ),
    );
    this.refreshTeclaMark();
    if (goUp) this.enterAttic();
  }

  /**
   * Bartola, la viajera (#180): los miércoles y sábados (fecha de Madrid), con
   * su carro junto al pueblo de la región. No se anuncia, y no sale en un rato
   * de clase lanzado por el docente.
   */
  private createMerchant(): void {
    this.merchant = undefined;
    const today = merchantDay();
    if (!merchantVisits(today) || readMySession() !== null) return;
    const spot = merchantSpot(this.region, this.spec.id, today);
    if (!spot) return;
    const at = this.centerOf(spot.stand);
    this.add.image(at.x + TILE_SIZE, at.y, mapSpriteKey('merchant-cart')).setDepth(1);
    this.add.image(at.x, at.y, mapSpriteKey('bartola')).setDepth(2);
    this.merchant = { talk: spot.talk, day: today };
  }

  /**
   * Torre del día (#181): desde que se gana el Castillo de las Sumas, junto al
   * sitio principal de cada región (siempre el mismo sitio). Las ventanas de los
   * pisos subidos hoy, encendidas. No sale en un rato de clase. Uni la presenta
   * hasta que se entra por primera vez.
   */
  private createTower(): void {
    this.towerDoors = [];
    const progress = loadProgress();
    if ((!towerOpen(progress.castles) && !towerForced()) || readMySession() !== null) return;
    const spot = towerSpot(this.region, this.spec.id);
    if (!spot) return;
    const [left] = spot.doors;
    const lit = towerToday(progress.tower, dateKey(new Date())).floor;
    this.add.image((left.x + 1) * TILE_SIZE, left.y * TILE_SIZE, towerTexture(lit)).setOrigin(0.5, 1).setDepth(1);
    this.towerDoors = [...spot.doors];
    if (progress.tower === null && progress.towerSummits === 0 && !this.registry.get(TOWER_HINT_KEY)) {
      this.registry.set(TOWER_HINT_KEY, true);
      this.time.delayedCall(1200, () => this.showMessage(tr('towerAppears', progress.locale)));
    }
  }

  /**
   * El Corro (la arena de batallas): un redondel de losas donde espera Nora.
   * Desde 3.º, después del primer rescate y nunca en un rato de clase. Es
   * suelo: se cruza andando y solo se entra al pararse en su casilla de abajo.
   */
  private createCorro(towerNews: boolean): void {
    this.corroDoor = undefined;
    const progress = loadProgress();
    if (!corroOpen(progress) || progress.collection.length === 0 || readMySession() !== null) return;
    const spot = corroSpot(this.region, this.spec.id);
    if (!spot) return;
    this.add.image(spot.at.x * TILE_SIZE, spot.at.y * TILE_SIZE, corroRingTexture(this)).setOrigin(0, 0).setDepth(0.5);
    const nora = this.centerOf(spot.nora);
    this.add.image(nora.x, nora.y, mapSpriteKey('nora')).setDepth(1);
    this.corroDoor = { ...spot.door };
    // Un aviso por visita: si acaba de salir el de la torre, el de Nora espera a la siguiente.
    if (!towerNews && !this.registry.get(CORRO_HINT_KEY) && loadCorro().mine.day === '') {
      this.registry.set(CORRO_HINT_KEY, true);
      this.time.delayedCall(1200, () => this.showMessage(tr('corroAppears', progress.locale)));
    }
  }

  /**
   * Brinco (#180): algunos días está en la región (igual para todos), después
   * del primer rescate y si hoy aún no se le ha alcanzado. Sin aviso.
   */
  private createBrinco(): void {
    this.brinco = undefined;
    const progress = loadProgress();
    const today = dateKey(new Date());
    if (progress.collection.length === 0 || !brincoAvailable(progress.brincoDay, today)) return;
    if (!brincoForced() && !brincoVisits(this.spec.id, today)) return;
    const trail = brincoTrail(this.region, this.spec.id, today);
    if (!trail) return;
    const key = `brinco:${this.spec.id}:${today}`;
    const index = Math.min(BRINCO.hops, Math.max(0, Number(this.registry.get(key) ?? 0)));
    for (const p of trail.slice(0, index)) this.brincoSteps(p);
    const at = this.centerOf(trail[index] as Point);
    const sprite = this.add.image(at.x, at.y, getCreature(BRINCO_ID).sprite).setScale(0.75).setDepth(2);
    if (!reducedMotionNow()) this.tweens.add({ targets: sprite, y: at.y - 3, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.brinco = { trail, index, sprite, key };
  }

  /** Unas huellas donde estaba Brinco. */
  private brincoSteps(p: Point): void {
    const c = this.centerOf(p);
    this.add.image(c.x, c.y, mapSpriteKey('brinco-steps')).setDepth(1).setAlpha(0.85);
  }

  /** Cada paso: si te acercas, Brinco salta y espera; tras el último salto, al tocarlo se le alcanza. */
  private brincoStep(): boolean {
    const b = this.brinco;
    if (!b) return false;
    const at = b.trail[b.index] as Point;
    const d = Math.abs(at.x - this.tile.x) + Math.abs(at.y - this.tile.y);
    if (b.index >= BRINCO.hops) {
      if (d > 1 || dialogOpen()) return false;
      this.state.tile = { ...this.tile };
      this.registry.set(WORLD_STATE_KEY, this.state);
      this.encounterStarted = true;
      this.route = [];
      sfx('quest');
      this.scene.start('surprise', { brinco: true });
      return true;
    }
    if (d > BRINCO.wakeDistance) return false;
    this.brincoSteps(at);
    b.index += 1;
    this.registry.set(b.key, b.index);
    const to = this.centerOf(b.trail[b.index] as Point);
    sfx('spark');
    this.tweens.killTweensOf(b.sprite);
    if (reducedMotionNow()) {
      b.sprite.setPosition(to.x, to.y);
      return false;
    }
    // Un salto en arco y luego vuelve a botar quieto, esperando.
    const from = { x: b.sprite.x, y: b.sprite.y };
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 520,
      ease: 'Sine.easeInOut',
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        b.sprite.setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * 26);
      },
      onComplete: () => {
        b.sprite.setPosition(to.x, to.y);
        this.tweens.add({ targets: b.sprite, y: to.y - 3, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      },
    });
    return false;
  }

  /** El carro de Bartola: lo que se compra se pone y se ve en el mapa. */
  private async openMerchant(day: string): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    sfx('talk');
    await this.tell(() =>
      openMerchantPanel(ui, day, (outfit) => {
        createHeroTexture(this, outfit);
        this.gear.refresh();
      }),
    );
  }

  /** Si le llegan las chispitas para algo que aún no tiene, una estrellita flota encima de la abuela Tecla. */
  private refreshTeclaMark(): void {
    const progress = loadProgress();
    const balance = sparkBalance(progress.sparks, progress.owned);
    const can = sparkPieces().some((p) => p.get?.kind === 'sparks' && !progress.owned.includes(p.id) && balance >= p.get.price);
    const tecla = this.story.npcSprite('tecla');
    if (!can || !tecla?.visible) {
      this.teclaMark?.destroy();
      this.teclaMark = undefined;
      return;
    }
    if (this.teclaMark) return;
    this.teclaMark = this.add.image(tecla.x, tecla.y - 14, mapSpriteKey('chispita')).setDepth(3).setScale(0.75);
    if (!reducedMotionNow()) this.tweens.add({ targets: this.teclaMark, y: this.teclaMark.y - 3, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /**
   * Cofre sorpresa del día: uno al día, en una casilla fija para esa fecha.
   * Morado, se balancea y suelta chispas para que se vea desde lejos.
   */
  private createSurprise(): void {
    this.surprise = undefined;
    this.treasure = undefined;
    const progress = loadProgress();
    const today = dateKey(new Date());
    if (!surpriseAvailable(progress.surpriseDay, today)) return;
    // El cofre del día viene con mapa (#180): un montoncito discreto, sin chispas ni balanceo.
    const treasure = treasureToday(this.region, this.spec.id, today, progress.band, sparkTier(progress.grade, progress.band));
    const tile = treasure?.mounds.find((m) => m.right)?.tile ?? surpriseSpot(this.region, this.spec.id, today);
    if (!tile) return;
    this.treasure = treasure;
    const young = progress.band === 'young';
    for (const m of treasure?.mounds ?? []) {
      if (m.right) continue;
      this.add.image(this.centerOf(m.tile).x, this.centerOf(m.tile).y, moundTexture(young ? m.number : 0)).setDepth(1);
    }
    const right = treasure?.mounds.find((m) => m.right);
    const sprite = this.add.image(this.centerOf(tile).x, this.centerOf(tile).y, moundTexture(young && right ? right.number : 0)).setDepth(1);
    this.surprise = { tile, sprite };
    if (this.registry.get(SURPRISE_HINT_KEY) !== today && !firstSteps(progress)) {
      this.registry.set(SURPRISE_HINT_KEY, today);
      this.time.delayedCall(1500, () => {
        if (!this.storyBusy) this.showMessage(tr('surpriseHint', progress.locale));
      });
    }
  }

  /** De 5 a 8 años, pisar un montón que no es solo dice cuántas piedras tiene y la pista otra vez (#180). */
  private checkDecoy(): boolean {
    const t = this.treasure;
    if (!t || this.route.length > 0 || t.clue.kind !== 'mounds') return false;
    const here = t.mounds.find((m) => !m.right && m.tile.x === this.tile.x && m.tile.y === this.tile.y);
    if (!here) return false;
    sfx('tap');
    this.showMessage(trf('treasureNotThis', loadProgress().locale, { n: here.number, a: t.clue.a, b: t.clue.b }));
    return true;
  }

  /** La pista de la pantalla de mapa (#180). */
  private treasureView(locale: 'es' | 'ca'): MapView['treasure'] {
    const t = this.treasure;
    if (!t || !this.surprise) return undefined;
    if (t.clue.kind === 'cell') return { text: trf('treasureClueOlder', locale, { column: t.clue.column, row: t.clue.rowText }) };
    const xs = t.mounds.map((m) => m.tile.x);
    const ys = t.mounds.map((m) => m.tile.y);
    const center = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
    const r = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 3;
    return { text: trf('treasureClueYoung', locale, { a: t.clue.a, b: t.clue.b }), circle: { ...center, r } };
  }

  /**
   * Cielo: el tiempo de hoy (igual para todos) y la luz de la hora. Solo se ve.
   * La primera vez del día en la región, una frase lo cuenta.
   */
  private createWeather(): void {
    const weather = currentWeather(this.spec.id);
    const time = currentDayTime();
    createSky(this, weather, time, reducedMotionNow());
    const key = `${SKY_HINT_KEY}:${this.spec.id}:${dateKey(new Date())}:${weather}:${time === 'night'}`;
    if (this.registry.get(key)) return;
    this.registry.set(key, true);
    const line: StringKey | undefined =
      weather === 'rain' ? 'skyRain' : weather === 'snow' ? 'skySnow' : weather === 'leaves' ? 'skyLeaves' : weather === 'petals' ? 'skyPetals' : time === 'night' ? 'skyNight' : undefined;
    if (!line) return;
    this.time.delayedCall(4200, () => {
      if (!this.storyBusy && !this.encounterStarted) this.showMessage(tr(line, loadProgress().locale));
    });
  }

  /** Entra en su casa (desde la puerta o el botón). Al salir vuelve al mismo sitio del mapa. */
  /** Entra en su casa a decorarla (andando o con el botón «Mi casa»). Aquí no se cura. */
  private enterHome(): void {
    if (this.storyBusy || this.encounterStarted || dialogOpen()) return;
    if (itemsWaitForClassEnd()) return this.showMessage(tr('classItemsLater', loadProgress().locale));
    this.state.tile = { ...this.tile };
    this.registry.set(WORLD_STATE_KEY, this.state);
    this.encounterStarted = true;
    this.route = [];
    sfx('door');
    this.scene.start('home');
  }

  /** Uni cuenta que el desván está abierto: una vez por visita, hasta que entra la primera vez. Nunca en clase. */
  private presentAttic(otherNews: boolean): void {
    // Un aviso por visita: si acaba de salir el de la torre o el de Nora, este espera a la siguiente.
    if (otherNews || this.registry.get(ATTIC_HINT_KEY) || !atticOpen(loadProgress()) || loadAttic().opened.length > 0 || readMySession() !== null) return;
    this.registry.set(ATTIC_HINT_KEY, true);
    this.time.delayedCall(1200, () => {
      if (!this.storyBusy && !this.encounterStarted) this.showMessage(tr('atticAppears', loadProgress().locale));
    });
  }

  /** Sube al Desván de Tecla (los minijuegos). En un rato de clase, al final, como el armario. */
  private enterAttic(): void {
    if (this.storyBusy || this.encounterStarted || dialogOpen()) return;
    if (itemsWaitForClassEnd()) return this.showMessage(tr('atticLater', loadProgress().locale));
    sfx('door');
    this.leaveFor('attic', {});
  }

  /** La casa del corazón: la enfermera le pide una cuenta y le cura (`RestScene`). */
  private enterHealer(): void {
    if (this.storyBusy || this.encounterStarted || dialogOpen()) return;
    this.state.tile = { ...this.tile };
    this.registry.set(WORLD_STATE_KEY, this.state);
    this.encounterStarted = true;
    this.route = [];
    sfx('door');
    this.scene.start('rest');
  }

  /** Casas y tienda: cada edificio entero encima del suelo (el suelo de debajo es hierba). */
  private createBuildings(): void {
    this.shopDoors = findBuildings(this.region)
      .filter((b) => b.kind === 'shop')
      .map((b) => ({ x: b.x + Math.floor(b.width / 2), y: b.y + b.height }));
    // En Pradera Uno la primera casa es la suya y la segunda, la del corazón; en las demás
    // regiones, su única casa es la del corazón (así siempre hay dónde curarse cerca).
    const houses = findBuildings(this.region).filter((b) => b.kind === 'house');
    const home = this.spec.id === FIRST_REGION ? houses[0] : undefined;
    const healer = this.spec.id === FIRST_REGION ? houses[1] : houses[0];
    const doorOf = (b: { x: number; y: number; width: number; height: number }): Point => ({ x: b.x + Math.floor(b.width / 2), y: b.y + b.height });
    this.homeDoor = home ? doorOf(home) : undefined;
    this.healDoor = healer ? doorOf(healer) : undefined;
    if (healer) {
      // Un corazón encima del tejado: aquí te curan.
      const mark = this.add.image((healer.x + healer.width / 2) * TILE_SIZE, healer.y * TILE_SIZE - 4, HOME_MARK_TEXTURE).setDepth(1.5);
      if (!reducedMotionNow()) this.tweens.add({ targets: mark, y: mark.y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    for (const building of findBuildings(this.region)) {
      this.add
        .image(building.x * TILE_SIZE, building.y * TILE_SIZE, buildingTexture(this, building))
        .setOrigin(0)
        .setDepth(1);
    }
    // El gran hito de la región (#120), justo encima de sus casillas.
    const landmark = this.landmark();
    // La torre del reloj enseña las campanas que han vuelto de los castillos (hito 11).
    const bells = landmark?.kind === 'torre-reloj' ? bellsBack(loadProgress().castles).length : 0;
    if (landmark) this.add.image(landmark.area.x * TILE_SIZE, landmark.area.y * TILE_SIZE, landmarkTexture(this, landmark.kind, bells)).setOrigin(0).setDepth(1);
    this.bellTower = bells > 0 && landmark ? landmark.area : undefined;
    this.createCastles();
  }

  /** La torre del reloj con campanas (si las hay) y si el personaje está cerca de ella. */
  private bellTower: MapCell | undefined;
  private nearTower = false;

  private towerNear(): boolean {
    const tower = this.bellTower;
    if (!tower) return false;
    const dx = Math.max(tower.x - this.tile.x, 0, this.tile.x - (tower.x + tower.width - 1));
    const dy = Math.max(tower.y - this.tile.y, 0, this.tile.y - (tower.y + tower.height - 1));
    return dx + dy <= 5;
  }

  /**
   * Al llegar a la torre del reloj con campanas, suenan (#201): cada vez que
   * se vuelve a ella desde lejos, no al salir de un combate al lado. Solo se oye.
   */
  private ringBells(): void {
    const near = this.towerNear();
    if (near && !this.nearTower) sfx('bells');
    this.nearTower = near;
  }

  /** Las fachadas de los castillos (hito 11), justo encima de sus casillas `M`; con su campana si ya se ganó. */
  private createCastles(): void {
    const castles = loadProgress().castles;
    for (const place of this.region.places) {
      const castle = getCastle(place.castle);
      const area = castle ? this.landmarkArea(place) : undefined;
      if (!castle || !area) continue;
      const texture = castleTexture(this, castle.style, area.width, area.height, castleProgress(castles, castle.id).won);
      this.add.image(area.x * TILE_SIZE, area.y * TILE_SIZE, texture).setOrigin(0).setDepth(1);
    }
  }

  /** El gran hito de esta región y las casillas que ocupa. */
  private landmark(): { kind: LandmarkKind; area: MapCell } | undefined {
    const place = this.region.places.find((p) => isLandmarkKind(p.landmark));
    if (!place || !isLandmarkKind(place.landmark)) return undefined;
    const area = this.landmarkArea(place);
    return area ? { kind: place.landmark, area } : undefined;
  }

  /** Las casillas `M` de un lugar (el gran hito o la fachada de un castillo). */
  private landmarkArea(place: PlacedPiece): MapCell | undefined {
    const { width, tiles } = this.region;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -1;
    let y1 = -1;
    for (let y = place.y; y < place.y + place.height; y++) {
      for (let x = place.x; x < place.x + place.width; x++) {
        if (tiles[y * width + x] !== 'landmark') continue;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
    }
    if (x1 < 0) return undefined;
    return { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  }

  /** Pantalla de mapa (#120): se abre encima y, al cerrarla, el personaje sigue donde estaba. */
  private async openMap(): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui || this.encounterStarted || this.storyBusy || this.moving || dialogOpen()) return;
    const progress = loadProgress();
    const locale = progress.locale;
    const rooms = this.region.places.flatMap((p) => {
      const def = p.room === undefined ? undefined : getRoom(p.room);
      if (!def || !p.door) return [];
      const state = progress.roomsDone.includes(def.id) ? 'done' : progress.roomsSeen.includes(def.id) ? 'on' : 'off';
      return [{ door: p.door, state, name: def.name[locale] } as const];
    });
    const found = new Set(progress.sparks);
    const labels: MapView['labels'][number][] = [];
    const landmark = this.landmark();
    if (landmark) labels.push({ area: landmark.area, text: tr(LANDMARK_LABELS[landmark.kind], locale), kind: 'landmark' });
    // Los barrios (#232), con su nombre en el centro; los lugares van después, encima.
    (this.region.districts ?? []).forEach((d, k) => {
      const name = districtName(this.spec.id, d.id)?.[locale];
      const spot = districtLabelSpot(this.region, k) ?? d.center;
      if (name) labels.push({ area: { x: spot.x, y: spot.y, width: 1, height: 1 }, text: name, kind: 'district' });
    });
    for (const p of this.region.places) {
      const key = PLACE_LABELS[p.id];
      const name = key === undefined ? undefined : tr(key, locale);
      if (name) labels.push({ area: { x: p.x, y: p.y, width: p.width, height: p.height }, text: name, kind: 'place' });
    }
    const view: MapView = {
      regionName: regionStory(this.spec.id).name[locale],
      // El paso de un secreto escondido se ve disfrazado también en el mapa pequeño (#238).
      map: disguised(this.region),
      hero: { ...this.tile },
      rooms,
      sparksFound: sparkSpots(this.region, this.spec.id).filter((s) => found.has(s.id)).map((s) => s.tile),
      sparks: { found: sparksFoundIn(progress.sparks, this.spec.id), total: sparksIn(this.spec.id) },
      labels,
      heartPieces: heartPieces(progress.roomsDone),
      posts: this.posts.marks(locale),
      hidden: this.hiddenView(progress.band === 'older', locale),
      treasure: this.treasureView(locale),
    };
    sfx('tap');
    let to: Point | undefined;
    await this.tell(async () => {
      to = await openMapPanel(ui, view, locale);
    });
    // Lo que se haya pulsado con el mapa abierto no mueve al personaje.
    this.queued = undefined;
    this.route = [];
    const post = to ? view.posts?.find((p) => p.at.x === to?.x && p.at.y === to?.y) : undefined;
    if (post) this.travelToPost(post.at, post.name, locale);
  }

  /**
   * Lo que enseña la pantalla de mapa de los secretos escondidos (#238):
   * cuántos y los ya encontrados; en Aventura, la cuadrícula y la veleta.
   */
  private hiddenView(older: boolean, locale: 'es' | 'ca'): MapView['hidden'] {
    const placed = this.region.hidden ?? [];
    if (placed.length === 0) return undefined;
    const found = loadProgress().hidden;
    const spots = placed.filter((h) => found.includes(h.id)).flatMap((h) => h.chest ?? h.passage[0] ?? []);
    const count = this.hidden.count();
    if (!older) return { found: count.found, total: count.total, spots };
    const grid = mapGrid(this.region);
    const firstRow = grid.cells.slice(0, grid.columns);
    const firstColumn = grid.cells.filter((c) => c.column === 'A');
    const clue = veletaClue(this.region, found);
    return {
      found: count.found,
      total: count.total,
      spots,
      grid: {
        columns: firstRow.map((c) => ({ label: c.column, start: c.area.x, center: c.area.x + c.area.width / 2 })),
        rows: firstColumn.map((c) => ({ label: String(c.row), start: c.area.y, center: c.area.y + c.area.height / 2 })),
      },
      clue: clue ? trf('mapVeleta', locale, { cell: clue.cell.label }) : tr('mapVeletaDone', locale),
    };
  }

  /** Va a la punta más cercana de un atajo cerrado y, al llegar, lo intenta abrir (#237). */
  private goToShortcut(spot: ShortcutSpot): void {
    if (spot.placed.ends.some((e) => e.x === this.tile.x && e.y === this.tile.y)) {
      this.route = [];
      this.useShortcut(spot);
      return;
    }
    const routes = spot.placed.ends.map((e) => pathTo(this.region, this.tile, e)).filter((r) => r.length > 0);
    const best = routes.sort((a, b) => a.length - b.length)[0];
    if (!best) return;
    this.route = best;
    this.pendingShortcut = spot.placed.id;
  }

  /**
   * Abrir un atajo con sello (#237): con la herramienta, su puzle (el de elegir
   * piezas, las piedras o el reparto); sin ella, Uni dice con qué se abre.
   */
  private useShortcut(spot: ShortcutSpot): void {
    if (this.encounterStarted || this.storyBusy || dialogOpen()) return;
    const progress = loadProgress();
    const tool = spot.def.tool;
    if (!hasTool(progress.story, tool)) {
      sfx('tap');
      this.showMessage(trf('shortcutNeed', progress.locale, { tool: tr(TOOL_NAME[tool], progress.locale) }));
      return;
    }
    sfx('step');
    if (TOOLS[tool].puzzle === 'pick') {
      this.leaveFor('pick', { kind: 'shortcut', id: spot.placed.id });
      return;
    }
    this.leaveFor('puzzle', { climb: { kind: 'shortcut', id: spot.placed.id } });
  }

  /**
   * Al pisar algo de un secreto escondido (#238): el cofre del claro (Cifras,
   * la primera vez) o la boca de un túnel (se sale por la otra). true si ha
   * pasado algo.
   */
  private stepHidden(): boolean {
    const locale = loadProgress().locale;
    const event = this.hidden.step(this.tile, locale);
    if (!event) return false;
    if (event.type === 'chest') {
      sfx('chest');
      confetti(30);
      this.showMessage(event.message);
      return true;
    }
    this.tweens.killTweensOf(this.hero);
    this.moving = false;
    this.route = [];
    this.tile = { ...event.to };
    this.state.tile = { ...event.to };
    const { x, y } = this.centerOf(event.to);
    this.hero.setPosition(x, y);
    this.companion?.setPosition(x - TILE_SIZE * 0.7, y + 2);
    this.cameras.main.centerOn(x, y);
    sfx('door');
    burst(this, x, y, 'puff');
    if (event.message) {
      confetti(30);
      this.showMessage(event.message);
    }
    return true;
  }

  /**
   * Viaje gratis con Uni a una posta encendida (#235): el personaje aparece
   * encima de ella, con un destello. Las criaturas esperan un momento antes de
   * poder empezar un combate (como al volver de uno).
   */
  private travelToPost(to: Point, name: string, locale: 'es' | 'ca'): void {
    this.tweens.killTweensOf(this.hero);
    this.moving = false;
    this.tile = { ...to };
    this.state.tile = { ...to };
    const { x, y } = this.centerOf(to);
    this.hero.setPosition(x, y);
    this.companion?.setPosition(x - TILE_SIZE * 0.7, y + 2);
    this.cameras.main.centerOn(x, y);
    this.state.wildlife = { ...this.state.wildlife, grace: this.spec.wildlife.graceMs };
    sfx('door');
    burst(this, x, y, 'star');
    banner(trf('postTravel', locale, { name }), 'info', 1800);
  }

  override update(_time: number, delta: number): void {
    if (this.encounterStarted) return;
    // Las criaturas andan despacio mientras el niño anda o espera.
    this.state.wildlife = tickWildlife(
      this.region,
      this.spec.wildlife,
      this.state.wildlife,
      delta,
      this.tile,
      this.state.rng,
      (r, tile) => this.assignCreature(r, tile),
      this.allowTile,
    );
    this.syncWild();
    // Sin corazones, la flecha lleva a Olivia (red de corazones, 13 dic).
    this.story.healTarget = this.healDoor && !canFight(this.heartsLeft()) ? this.healDoor : undefined;
    this.story.update(this.tile, this.state.wildlife.wanderers);
    this.handCheck();
    this.mates?.update(delta);
    // «Ojos a la pizarra»: todo quieto hasta que la maestra lo quite.
    if (this.mates?.frozen()) {
      this.route = [];
      this.queued = undefined;
      return;
    }
    // El encuentro se comprueba al llegar, para no cortar la animación del paso.
    if (this.moving || this.storyBusy || dialogOpen()) return;
    if (this.checkEncounter()) return;
    const keyDir = this.pressedDirection() ?? this.queued;
    // El joystick solo si no se aprieta ninguna tecla.
    const stickDir = keyDir === undefined ? this.touch.direction() : undefined;
    const pressed = keyDir ?? stickDir;
    this.queued = undefined;
    if (pressed === undefined) this.keyBumped = false;
    if (pressed !== undefined) {
      // El teclado (o el joystick) manda sobre un camino tocado a medias.
      this.route = [];
      this.pendingShortcut = undefined;
      this.tapGoal = undefined;
      this.routeRun = false;
      this.keyStep = keyDir !== undefined;
      this.hand?.hide();
      this.handSoon = false;
      this.idleSince = this.time.now;
      let dir = pressed;
      let next = step(this.region, this.tile, dir);
      // Ayuda en las esquinas: si por ahí hay pared y el dedo también empuja hacia el otro lado, se va por el otro lado.
      if (stickDir && next.x === this.tile.x && next.y === this.tile.y) {
        const alt = this.touch.corner();
        const other = alt ? step(this.region, this.tile, alt) : undefined;
        if (alt && other && (other.x !== this.tile.x || other.y !== this.tile.y)) {
          dir = alt;
          next = other;
        }
      }
      // Empujar contra un atajo cerrado desde su punta lo intenta abrir (#237).
      if (next.x === this.tile.x && next.y === this.tile.y) {
        const d = DIRECTION_DELTA[dir];
        const ahead = { x: this.tile.x + d.x, y: this.tile.y + d.y };
        const spot = this.shortcuts.closedFrom(this.tile, ahead);
        if (spot && !this.keyBumped) {
          this.keyBumped = true;
          this.useShortcut(spot);
          return;
        }
        // Con el joystick contra algo que no se pisa: esquinas naranjas que tiemblan (nunca rojo).
        if (!spot && stickDir && this.time.now - this.bumpAt > 700 && !this.story.talkerAt(ahead)) {
          this.bumpAt = this.time.now;
          this.marker.show(ahead, false);
        }
      } else this.keyBumped = false;
      this.setRun(stickDir !== undefined && autoRun(this.touch.heldMs(this.time.now), 0, true));
      this.walkTo(next, dir);
      return;
    }
    const next = this.route.shift();
    if (next !== undefined) {
      this.setRun(this.routeRun);
      this.walkTo(next);
    } else if (this.runSteps > 0 || this.routeRun) {
      this.routeRun = false;
      this.setRun(false);
    }
  }

  /** Corre solo (joystick un rato hacia el mismo lado, o camino tocado largo); en Brote la carrera entra poco a poco. */
  private setRun(on: boolean): void {
    this.runSteps = on ? this.runSteps + 1 : 0;
    this.gear.setAuto(on ? runRamp(this.band, this.runSteps) : 0);
    this.touch.setRunning(on);
  }

  /** Un toque (o un clic) en el mapa: ir a esa casilla, abrir un atajo cerrado o hablar con quien está al lado. */
  private tapAt(pointer: Phaser.Input.Pointer): void {
    if (this.mates && !this.storyBusy && !dialogOpen() && this.mates.tap(pointer.worldX, pointer.worldY)) return;
    const target = { x: Math.floor(pointer.worldX / TILE_SIZE), y: Math.floor(pointer.worldY / TILE_SIZE) };
    this.hand?.hide();
    this.handSoon = false;
    this.idleSince = this.time.now;
    this.keyStep = false;
    // Tocar un atajo cerrado (#237): se va a su punta más cercana y allí se abre.
    const spot = this.shortcuts.closedAt(target);
    if (spot) {
      this.tapGoal = undefined;
      this.marker.hide();
      this.goToShortcut(spot);
      return;
    }
    this.pendingShortcut = undefined;
    this.route = pathTo(this.region, this.tile, target);
    this.tapGoal = target;
    this.routeRun = autoRun(0, this.route.length, false);
    // Tocar a quien ya está al lado (o la casilla donde está): no hay que andar, así que se habla ya.
    // Antes no pasaba nada y había que irse y volver (#255: al volver del puzle de Bruno, junto a él).
    const close = Math.abs(target.x - this.tile.x) + Math.abs(target.y - this.tile.y) <= 1;
    if (this.route.length === 0 && close && !this.moving && !this.storyBusy && !this.encounterStarted && !dialogOpen()) {
      this.marker.hide();
      this.arriveHere();
      return;
    }
    // Dónde va (H14): dorado si llega a la casilla tocada; naranja donde parará si no se puede (a quien se habla, sin marca).
    if (this.story.talkerAt(target)) this.marker.hide();
    else {
      const end = this.route[this.route.length - 1] ?? this.tile;
      this.marker.show(end, end.x === target.x && end.y === target.y);
    }
    if (pointer.wasTouch) this.noteTap(target);
  }

  /** Cruza el mapa a toques (3 hacia el mismo lado en menos de 5 s): una sola vez, la mano enseña a arrastrar. */
  private noteTap(target: Point): void {
    const now = this.time.now;
    const dir = sideOf(target.x - this.tile.x, target.y - this.tile.y);
    this.taps = [...this.taps.slice(-4), { at: now, dir }];
    if (!this.hand || !tapStreak(this.taps, now)) return;
    const lessons = loadHandLessons();
    if (lessons.dragShown || lessons.stickUsed) return;
    saveHandLessons({ ...lessons, dragShown: true });
    this.time.delayedCall(500, () => {
      if (!this.hand || this.encounterStarted || this.storyBusy || dialogOpen()) return;
      // La mano se apoya dos casillas por debajo del héroe: vale cualquier sitio, no hace falta tocarle.
      this.hand.showDrag(this.worldToCss(this.hero.x, this.hero.y + TILE_SIZE * 2), dir);
    });
  }

  /** La mano que enseña a moverse, solo en aparatos de dedo. */
  private setupHand(): void {
    this.hand?.destroy();
    this.hand = undefined;
    if (!touchFirst()) return;
    const lessons = loadHandLessons();
    const visits = lessons.visits + 1;
    saveHandLessons({ ...lessons, visits });
    this.hand = new HandHint();
    this.handTeaching = handStillTeaching({ ...lessons, visits });
    this.handSoon = visits === 1;
    this.idleSince = this.time.now;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.hand?.destroy();
      this.hand = undefined;
    });
  }

  /**
   * La mano que toca: la primera vez, en cuanto el mapa está tranquilo; en las
   * 3 primeras partidas, si el niño pasa 8 s quieto. Nunca con un globo abierto.
   */
  private handCheck(): void {
    const hand = this.hand;
    if (!hand) return;
    const busy = this.encounterStarted || this.storyBusy || dialogOpen() || careOpen();
    if (busy || this.moving || this.touch.touching() || this.route.length > 0) {
      if (hand.mode === 'tap') hand.hide();
      if (busy && hand.visible) hand.hide();
      this.idleSince = this.time.now;
      return;
    }
    if (hand.visible || !this.handTeaching) return;
    if (this.time.now - this.idleSince < (this.handSoon ? 1500 : 8000)) return;
    // Camino del objetivo; sin objetivo, hacia donde más se puede andar.
    const target = this.story.target(this.state.wildlife.wanderers, this.tile) ?? this.openSpot();
    if (!target) return;
    const way = pathTo(this.region, this.tile, target);
    const spot = way[Math.min(2, way.length - 1)];
    if (!spot) return;
    const c = this.centerOf(spot);
    hand.showTap(this.worldToCss(c.x, c.y));
  }

  /** Una casilla a 3 pasos en la dirección más despejada (para la mano cuando no hay objetivo). */
  private openSpot(): Point | undefined {
    let best: Point | undefined;
    let bestRun = 0;
    for (const dir of ['down', 'right', 'left', 'up'] as const) {
      let at = this.tile;
      let run = 0;
      for (; run < 3; run++) {
        const next = step(this.region, at, dir);
        if (next.x === at.x && next.y === at.y) break;
        at = next;
      }
      if (run > bestRun) {
        bestRun = run;
        best = at;
      }
    }
    return best;
  }

  /** Un punto del mundo en px CSS de la ventana (para lo que se pinta en HTML encima del mapa). */
  private worldToCss(wx: number, wy: number): { x: number; y: number } {
    const cam = this.cameras.main;
    const gx = (wx - cam.worldView.x) * cam.zoom + cam.x;
    const gy = (wy - cam.worldView.y) * cam.zoom + cam.y;
    const rect = this.game.canvas.getBoundingClientRect();
    return { x: rect.left + (gx * rect.width) / Math.max(1, this.scale.width), y: rect.top + (gy * rect.height) / Math.max(1, this.scale.height) };
  }

  private setupKeyboard(): void {
    const keyboard = this.input.keyboard;
    const K = Phaser.Input.Keyboard.KeyCodes;
    const add = (...codes: number[]): Phaser.Input.Keyboard.Key[] => (keyboard ? codes.map((c) => keyboard.addKey(c)) : []);
    this.keys = {
      up: add(K.UP, K.W),
      down: add(K.DOWN, K.S),
      left: add(K.LEFT, K.A),
      right: add(K.RIGHT, K.D),
    };
    for (const direction of Object.keys(this.keys) as Direction[]) {
      for (const key of this.keys[direction]) key.on('down', () => (this.queued = direction));
    }
    // «M» abre la pantalla de mapa.
    keyboard?.addKey(K.M).on('down', () => void this.openMap());
  }

  private pressedDirection(): Direction | undefined {
    return (Object.keys(this.keys) as Direction[]).find((d) => this.keys[d].some((key) => key.isDown));
  }

  /** Anda una casilla hasta `to` (si es la misma, solo se gira). */
  private walkTo(to: Point, facing?: Direction): void {
    const left = facing === 'left' || to.x < this.tile.x;
    const right = facing === 'right' || to.x > this.tile.x;
    if (left) this.hero.setFlipX(true);
    if (right) this.hero.setFlipX(false);
    if (to.x === this.tile.x && to.y === this.tile.y) return;

    this.follow(this.tile, to);
    if (__DEV_TOOLS__) (this.registry.get(LIVE_KEY) as LiveClass | undefined)?.step(this.tile, to, this.gear.stepMs(STEP_MS));
    this.tile = to;
    this.moving = true;
    // Dos pasos alternados; con «reducir movimiento» se queda el fotograma parado.
    if (!reducedMotion()) {
      this.stepFrame = this.stepFrame === 1 ? 3 : 1;
      this.hero.setFrame(this.gear.stepFrame(this.stepFrame));
    }
    // Tras un buen paseo a pie, una vez por partida: cómo se corre.
    if (++this.steps === 40 && !this.gear.riding()) this.gear.hintOnce((text) => banner(text, 'info', 3200));
    // Corre solo: polvo en los pies (se ve que va más rápido).
    if (this.gear.autoRunning() && !reducedMotion()) this.dust(this.hero.x, this.hero.y);
    const { x, y } = this.centerOf(to);
    this.tweens.add({
      targets: this.hero,
      x,
      y,
      duration: this.gear.stepMs(STEP_MS),
      onComplete: () => {
        this.moving = false;
        this.hero.setFrame(0);
        this.marker.arrive(this.tile);
        this.refreshZones();
        this.ringBells();
        const postNote = this.posts.step(this.tile, loadProgress().locale);
        if (postNote) {
          sfx('quest');
          this.showMessage(postNote);
        }
        if (this.stepHidden()) return;
        const pending = this.pendingShortcut === undefined ? undefined : this.shortcuts.endAt(this.tile);
        if (pending && pending.placed.id === this.pendingShortcut && this.route.length === 0) {
          this.pendingShortcut = undefined;
          this.useShortcut(pending);
          return;
        }
        this.arriveHere();
      },
    });
  }

  /** Dos motas de polvo detrás de los pies al correr. */
  private dust(x: number, y: number): void {
    for (const side of [-1, 1]) {
      const mote = this.add.rectangle(x + side * 3, y + 6, 2, 2, 0xd9c8a0).setDepth(1.95);
      this.tweens.add({ targets: mote, x: mote.x + side * 3, y: mote.y - 2, alpha: 0, duration: 260, onComplete: () => mote.destroy() });
    }
  }

  /** Lo que pasa al llegar a una casilla (o al tocar lo que hay al lado): medallas, encargos, favores, historia y lugares. */
  private arriveHere(): void {
    if (this.brincoStep()) return;
    if (!this.handleMedals() && !this.handleQuestStep() && !this.handleFavor() && !this.handleStory() && !this.checkPlaces()) this.checkEncounter();
  }

  /** Las criaturas no salen ni andan dentro de una zona cerrada. */
  private readonly allowTile = (p: Point): boolean => !this.zones.some((z) => !z.opened && z.interior.has(tileKey(p)));

  /**
   * Qué criatura sale: la habilidad la elige pickSkill, así que esquivarlas no ayuda.
   * Dentro de una zona sale siempre la de la mezcla de reto (la siguiente del currículo).
   */
  private assignCreature(rng: Rng, tile: Point): WildData {
    const progress = loadProgress();
    const profile = progress.profile;
    const inZone = this.zones.some((z) => z.interior.has(tileKey(tile)));
    const pick = inZone
      ? { skill: challengeSkill(profile) ?? currentSkill(profile), slot: 'challenge' as const }
      : pickSkill(profile, rng, activeWeekFocus(profile));
    // Durante un evento de temporada, a veces sale su invitada; los ejercicios siguen siendo los que tocan.
    const event = currentEvent();
    const creature = event && rng.chance(GUEST_CHANCE) ? getCreature(event.guest) : rng.pick(creaturesForSkill(pick.skill));
    // Brillante solo si se ha ganado (#180): rescatada SHINY_RESCUES veces y aún sin la brillante. Solo cambia el color.
    const due = shinyDue(progress.collection.find((e) => e.id === creature.id));
    return { creature: creature.id, skill: pick.skill, slot: pick.slot, ...(due ? { shiny: true } : {}) };
  }

  /** Pone cada criatura en su casilla (con un pequeño paso animado) y quita las que ya no están. */
  private syncWild(): void {
    const alive = new Set<number>();
    for (const w of this.state.wildlife.wanderers) {
      alive.add(w.id);
      const { x, y } = this.centerOf(w.tile);
      const sprite = this.wild.get(w.id);
      if (!sprite) {
        const sprite = getCreature(w.data.creature).sprite;
        const image = this.add.image(x, y, w.data.shiny ? shinySprite(sprite) : sprite).setScale(WILD_SCALE).setDepth(1).setData('dest', `${x},${y}`);
        this.wild.set(w.id, image);
        if (w.data.shiny && !reducedMotionNow()) {
          // Un destello de vez en cuando, para que se note desde lejos.
          this.tweens.add({ targets: image, alpha: 0.55, duration: 450, yoyo: true, repeat: -1, repeatDelay: 900 });
        }
      } else if (sprite.getData('dest') !== `${x},${y}`) {
        // Un tween por cambio de casilla, no uno por frame.
        sprite.setData('dest', `${x},${y}`);
        this.tweens.killTweensOf(sprite);
        this.tweens.add({ targets: sprite, x, y, duration: 300 });
      }
    }
    for (const [id, sprite] of this.wild) {
      if (alive.has(id)) continue;
      sprite.destroy();
      this.wild.delete(id);
    }
  }

  /** Si el personaje y una criatura coinciden, guarda el mapa y empieza el combate. */
  private checkEncounter(): boolean {
    if (this.encounterStarted) return false;
    const hit = findCollision(this.state.wildlife, this.tile);
    if (!hit) return false;
    if (this.storyBusy) return false;
    this.startBattle({ wandererId: hit.id, data: hit.data, story: { where: 'wild' } });
    return true;
  }

  /** Prepara las zonas del mapa: puertas y cofres encima del suelo, y abre las que ya estaban abiertas. */
  private createZones(): void {
    const progress = loadProgress();
    this.zones = [];
    for (const place of this.region.places) {
      const def = place.zone === undefined ? undefined : getZone(place.zone);
      if (!def || !place.gate || !place.chest) continue;
      // El interior se calcula con la puerta aún cerrada.
      const interior = new Set(zoneInterior(this.region, place).map(tileKey));
      const opened = progress.zonesOpened.includes(def.id);
      const chestTexture = progress.treasures.includes(def.treasure.id) ? CHEST_TEXTURES.open : CHEST_TEXTURES.closed;
      // El puente roto se queda dibujado (arreglado) al abrirse; las demás puertas desaparecen.
      const bridge = def.id === 'puente-roto';
      if (bridge && opened) this.add.image(place.gate.x * TILE_SIZE, place.gate.y * TILE_SIZE, mapSpriteKey('bridge-fixed')).setOrigin(0).setDepth(0.5);
      const gateTexture = bridge ? mapSpriteKey('bridge-broken') : def.id === 'muralla-zarzas' ? mapSpriteKey('brambles') : GATE_TEXTURE;
      const gateSprite = opened ? undefined : this.add.image(place.gate.x * TILE_SIZE, place.gate.y * TILE_SIZE, gateTexture).setOrigin(0).setDepth(1);
      const chestSprite = this.add.image(place.chest.x * TILE_SIZE, place.chest.y * TILE_SIZE, chestTexture).setOrigin(0).setDepth(1);
      if (opened) this.region = openGate(this.region, place.gate);
      if (opened) this.story?.setWalkMap(this.region);
      this.zones.push({ place, gate: place.gate, chest: place.chest, def, interior, opened, gateSprite, chestSprite });
    }
  }

  /**
   * Al llegar a cada casilla: enseña el cartel de la zona cerrada (qué misión
   * la abre) y recoge el cofre. Las zonas las abre la historia (`showOutcome`).
   */
  private refreshZones(): void {
    const progress = loadProgress();
    const shown = this.zones.find((zone) => !zone.opened && near(this.tile, zone.gate));
    if (shown) this.showLocked(shown, progress.locale);
    else if (this.signZone !== undefined && !this.signTimer) this.removeSign();
    // Una sala de una idea a la vista por primera vez: su portal se enciende.
    const room = this.rooms.discover(this.tile);
    if (room) {
      sfx('quest');
      this.showMessage(`${tr('roomFound', progress.locale)} ${room.name[progress.locale]}`);
    }
    // Junto al gran hito, una vez por partida, se cuenta que existe el mapa.
    const landmark = this.landmark();
    if (!room && landmark && !this.registry.get(MAP_HINT_KEY)) {
      const { area } = landmark;
      const dx = Math.max(area.x - this.tile.x, 0, this.tile.x - (area.x + area.width - 1));
      const dy = Math.max(area.y - this.tile.y, 0, this.tile.y - (area.y + area.height - 1));
      if (dx + dy <= 3) {
        this.registry.set(MAP_HINT_KEY, true);
        this.showMessage(`${tr(LANDMARK_LABELS[landmark.kind], progress.locale)}. ${tr('mapHint', progress.locale)}`);
      }
    }

    for (const zone of this.zones) {
      if (!zone.opened || this.tile.x !== zone.chest.x || this.tile.y !== zone.chest.y) continue;
      if (progress.treasures.includes(zone.def.treasure.id)) continue;
      const before = wardrobeOf(progress);
      progress.treasures = [...progress.treasures, zone.def.treasure.id];
      saveProgress(progress);
      const earned = earnedSince(before, progress);
      showNewItems(earned, progress);
      zone.chestSprite.setTexture(CHEST_TEXTURES.open);
      sfx('chest');
      confetti(30);
      // Si el tesoro es un objeto, ya lo enseña «¡Has conseguido…!»; si no, el mensaje de siempre.
      if (earned.length === 0) this.showMessage(`${tr('zoneTreasure', progress.locale)} ${zone.def.treasure.name[progress.locale]}`);
    }
  }

  /** Abre la puerta: se guarda, se puede pisar y se quita con una animación corta (sin ella con «reducir movimiento»). */
  private openZone(zone: ZoneState): void {
    zone.opened = true;
    this.region = openGate(this.region, zone.gate);
    this.story.setWalkMap(this.region);
    const progress = loadProgress();
    if (!progress.zonesOpened.includes(zone.def.id)) {
      progress.zonesOpened = [...progress.zonesOpened, zone.def.id];
      saveProgress(progress);
    }
    const sprite = zone.gateSprite;
    zone.gateSprite = undefined;
    this.showMessage(`${zone.def.name[progress.locale]} · ${tr('zoneOpened', progress.locale)}`);
    sfx('door');
    if (!sprite) return;
    if (zone.def.id === 'puente-roto') {
      // Bruno pone los tablones: el puente arreglado aparece desde arriba.
      const fixed = this.add.image(zone.gate.x * TILE_SIZE, zone.gate.y * TILE_SIZE, mapSpriteKey('bridge-fixed')).setOrigin(0).setDepth(0.5);
      sprite.destroy();
      if (!reducedMotionNow()) {
        fixed.setScale(1, 0);
        this.tweens.add({ targets: fixed, scaleY: 1, duration: GATE_OPEN_MS, ease: 'Back.easeOut' });
      }
      return;
    }
    if (reducedMotion()) {
      sprite.destroy();
      return;
    }
    this.tweens.add({
      targets: sprite,
      alpha: 0,
      y: sprite.y + TILE_SIZE / 2,
      scaleY: 0.2,
      duration: GATE_OPEN_MS,
      onComplete: () => sprite.destroy(),
    });
  }

  /** Cartel en letra clara: qué hace falta para abrir la zona en la historia. */
  private showLocked(zone: ZoneState, locale: 'es' | 'ca'): void {
    if (this.signZone === zone.def.id && !this.signTimer) return;
    const sign = this.ensureSign();
    this.signTimer?.remove();
    this.signTimer = undefined;
    this.signZone = zone.def.id;
    const title = document.createElement('p');
    title.className = 'zone-sign-title';
    title.textContent = zone.def.name[locale];
    const line = document.createElement('p');
    line.className = 'zone-sign-line';
    line.textContent = zone.def.locked[locale];
    sign.replaceChildren(title, line);
  }

  /** Mensaje corto en el mismo cartel; se quita solo a los pocos segundos. */
  private showMessage(text: string): void {
    const sign = this.ensureSign();
    this.signTimer?.remove();
    this.signZone = undefined;
    const line = document.createElement('p');
    line.className = 'zone-sign-title';
    line.textContent = text;
    sign.replaceChildren(line);
    this.signTimer = this.time.delayedCall(3500, () => {
      this.signTimer = undefined;
      this.removeSign();
    });
  }

  private ensureSign(): HTMLElement {
    if (this.sign?.isConnected) return this.sign;
    const sign = document.createElement('div');
    sign.className = 'zone-sign';
    sign.setAttribute('role', 'status');
    document.getElementById('ui')?.append(sign);
    this.sign = sign;
    return sign;
  }

  private removeSign(): void {
    this.sign?.remove();
    this.sign = undefined;
    this.signZone = undefined;
  }

  private centerOf(p: Point): Point {
    return { x: p.x * TILE_SIZE + TILE_SIZE / 2, y: p.y * TILE_SIZE + TILE_SIZE / 2 };
  }
}
