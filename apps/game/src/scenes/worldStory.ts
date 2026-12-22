import Phaser from 'phaser';
import {
  favorStatus,
  anchorPoint,
  clueText,
  countSpots,
  findClue,
  questShowsCounter,
  takenTiles,
  type FindClue,
  characterName,
  questTemplate,
  questText,
  type Quest,
  chaptersDone,
  regionStory,
  REGION_STORIES,
  type Anchor,
  type CreatureId,
  type RegionStory,
  creaturesForSkill,
  currentStep,
  getCreature,
  hasTool,
  regionTool,
  type ToolId,
  isStoryDone,
  shieldLeft,
  secretsIn,
  type SecretDefinition,
  objectiveText,
  missionHelper,
  regionIndex,
  regionOpen,
  storyIn,
  type CharacterId,
  type SceneId,
  type StoryState,
  castleProgress,
  castleSite,
  CASTLES,
  getCastle,
  npcAnchor,
  npcVisible,
  TOOLS,
  type Band,
  PORTRAITS_BY_CHARACTER,
} from '@kalku/content';
import { pickSkill, type Rng } from '@kalku/exercises';
import { waypointTo, type Point, type RegionMap } from '@kalku/world';
import { cropGrid, drawCreatureFrame, type MapSpriteId } from '@kalku/art';
import { mapSpriteKey, TILE_SIZE } from '../art/textures';
import { tr, trf } from '../i18n';
import { favorCardText } from '../ui/FavorPanel';
import { loadProgress } from '../progress';
import { reducedMotion } from '../ui/fx';
import { withIcon } from '../ui/icons';
import type { EncounterData } from '../worldState';
import { FX_TEXTURES } from './battleFx';
import type { PuzzleClimb } from './PuzzleScene';
import type { PickSceneData } from './PickScene';

/** Personajes que viven en el mapa (Uni va siempre contigo y el narrador no sale). Cada región dice cuáles (`RegionStory.npcs`). */
export type MapNpc = CharacterId;

/** Qué pasa al llegar a una casilla de la historia. */
export type StoryAction =
  | { type: 'talk'; npc: MapNpc; target: boolean }
  /** Llega junto a Tecla en el paso del entrenamiento: empiezan sus cuentas (andar antes de entrenar, 22 dic 2026). */
  | { type: 'train' }
  /** Hablar con quien da el encargo (lo acepta). */
  | { type: 'quest'; npc: MapNpc }
  /** Llegar con lo que se lleva a quien lo recibe (#147). */
  | { type: 'deliver'; npc: MapNpc }
  /** Volver con quien pidió contar: decirle cuántas son (#147). */
  | { type: 'count'; npc: MapNpc }
  | { type: 'battle'; encounter: EncounterData }
  | { type: 'riddles' }
  /** El cartel del camino a otra región. */
  | { type: 'travel'; to: string }
  /**
   * El puzle de la herramienta en un sitio del mapa (un salto o una compuerta
   * de la historia, un secreto o el escudo del jefe). `intro`: diálogo de antes.
   */
  | { type: 'climb'; climb: PuzzleClimb; intro?: SceneId }
  /** Unas piedras altas sin botas o una compuerta sin cesta todavía. */
  | { type: 'needTool'; tool: ToolId }
  /** El puzle de elegir piezas (#197): el paso `pick` de la historia o un secreto de una herramienta de elegir. */
  | { type: 'pick'; pick: PickSceneData }
  /** La puerta de un castillo abierta (hito 11): se entra al plano. */
  | { type: 'castle'; castle: string }
  /** La puerta de un castillo al que aún no ha llegado la historia. */
  | { type: 'castleClosed'; castle: string };

/** Dibujo de un sitio de la herramienta: piedras de saltos (botas) o compuerta (cesta), sin hacer y hecho. */
export const SPOT_SPRITES: Readonly<Record<ToolId, { todo: MapSpriteId; done: MapSpriteId }>> = {
  boots: { todo: 'stone-steps', done: 'stone-steps-done' },
  basket: { todo: 'sluice', done: 'sluice-open' },
  plank: { todo: 'bridge-broken', done: 'bridge-fixed' },
  trufa: { todo: 'bush-small', done: 'bush-done' },
  block: { todo: 'blocks', done: 'blocks-done' },
  rope: { todo: 'rope-post', done: 'rope-done' },
  // La muela partidora parte rocas: por ahora, con el dibujo de los bloques.
  split: { todo: 'blocks', done: 'blocks-done' },
  // La balanza de bolsillo pesa las cajas de tela del Valle y las aparta.
  scale: { todo: 'crate', done: 'crate-done' },
  // Las baldosas del espejo completan las losas rotas de la Costa.
  shapes: { todo: 'tile-broken', done: 'tile-done' },
  // El viento del Sello de los Datos aparta los bancos de niebla de las Cumbres.
  wind: { todo: 'fog', done: 'fog-done' },
};

const key = (p: Point): string => `${p.x},${p.y}`;
const dist = (a: Point, b: Point): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Cuánto gris le queda al mundo: 70 % al principio y nada al final. `story` = la de la región del mapa (`storyIn`). */
export function greyFor(story: StoryState, band: Band = 'older'): number {
  // En Brote empieza más suave: el gris no puede apagar el mundo a los 5 años (remates de la entrada, 14 dic).
  // Y nunca más del 40 % (H19, 20 dic 2026): con más, el camino y la hierba no se distinguían y el niño no sabía por dónde ir.
  const most = band === 'young' ? 0.35 : 0.4;
  return most * (1 - chaptersDone(story) / regionStory(story.region).chapters.length);
}

/**
 * La historia dentro del mapa: personajes del pueblo, Uni que te sigue, la
 * tarjeta de misión, la flecha que apunta al objetivo y lo que hay que
 * tocar (el primer Sumus Brote, los cristales y el Gran Borrón).
 */
export class WorldStory {
  readonly npcTiles = new Map<MapNpc, Point>();
  private readonly npcSprites = new Map<MapNpc, Phaser.GameObjects.Image>();
  readonly crystalTiles: Point[] = [];
  private readonly crystalSprites: Phaser.GameObjects.Image[] = [];
  private caveShade: Phaser.GameObjects.Rectangle | undefined;
  readonly firstTile: Point;
  readonly bossTile: Point | undefined;
  private firstSprite: Phaser.GameObjects.Image | undefined;
  private bossSprite: Phaser.GameObjects.Image | undefined;
  private readonly uni: Phaser.GameObjects.Image;
  private readonly alert: Phaser.GameObjects.Image;
  private readonly arrow: Phaser.GameObjects.Image;
  private card: HTMLElement | undefined;
  /** Último personaje con el que se ha hablado; no repite hasta alejarse. */
  private lastTalk: MapNpc | undefined;
  /** Adónde apunta la flecha (la escalera o el puente que toca, o el objetivo), para no recalcularlo cada fotograma. */
  private aim: { key: string; at: Point } | undefined;
  /** El mapa por el que se anda ahora (con las zonas ya abiertas), para la flecha. */
  private walkMap: RegionMap | undefined;

  /** El mapa cambia al abrir una zona: la flecha busca el camino por el nuevo. */
  setWalkMap(map: RegionMap): void {
    this.walkMap = map;
    this.aim = undefined;
  }
  private story: StoryState;
  /** Encargo en curso (solo después del final). */
  private quest: Quest | null = null;
  private readonly data: RegionStory;
  /** Región del mapa (puede ser una ya terminada). */
  private readonly at: string;
  /** Carteles de los caminos a otras regiones. */
  private readonly paths: { to: string; tile: Point; sprite: Phaser.GameObjects.Image }[] = [];
  /** Saltos de piedra del paso `stones` (#140), en orden. */
  readonly stoneTiles: Point[] = [];
  private readonly stoneSprites: Phaser.GameObjects.Image[] = [];
  /** Secretos de la región: piedras altas que solo se suben con las botas. */
  private readonly secrets: { def: SecretDefinition; tile: Point; sprite: Phaser.GameObjects.Image }[] = [];
  /** Última casilla en la que se ha avisado de que faltan las botas (no repite hasta salir). */
  private lastBootsTile: string | undefined;
  /** Tachones que vigilan algo de la historia (hito 11): se van al pasar su paso. */
  private readonly tachones: { step: number; sprite: Phaser.GameObjects.Image }[] = [];
  /** Puertas de los castillos de la región (casilla `R` de un lugar con castillo). */
  readonly castleDoors: { castle: string; tile: Point }[] = [];
  /** Última puerta de castillo cerrada en la que se ha avisado (no repite hasta salir). */
  private lastCastleTile: string | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly region: RegionMap,
    private readonly hero: Phaser.GameObjects.Image,
  ) {
    const progress = loadProgress();
    this.at = regionStory(progress.at).id;
    this.story = storyIn(progress.story, this.at);
    const data = regionStory(this.at);
    this.data = data;
    // Dónde vive cada cosa sale de los datos de la región (docs/JUEGO-SIN-FIN.md).
    // Cada personaje, en su sitio de ahora: algunos se mudan cuando avanza la historia (Lina a la muralla).
    for (const npc of Object.keys(data.npcs) as MapNpc[]) {
      const anchor = npcAnchor(data, npc, this.story);
      const tile = anchor ? this.anchorTile(anchor) : undefined;
      if (tile) this.npcTiles.set(npc, tile);
    }
    for (const place of region.places) {
      if (place.castle && place.door) this.castleDoors.push({ castle: place.castle, tile: place.door });
    }
    // Un castillo de otra historia con la puerta aquí (la Torre del Reloj del final, en la torre de la Pradera):
    // la puerta es la casilla del camino justo debajo del gran hito que se llama como él.
    for (const castle of CASTLES) {
      if (!castle.site || castle.site !== this.at || castle.region === this.at) continue;
      const place = region.places.find((p) => p.landmark === castle.id);
      if (place) this.castleDoors.push({ castle: castle.id, tile: place.link });
    }
    for (const light of data.lights) {
      const tile = this.anchorTile(light);
      if (tile) this.crystalTiles.push(tile);
    }
    const shadeAt = data.shade ? this.anchorTile(data.shade) : undefined;

    const bossIndex = region.tiles.indexOf('boss');
    this.bossTile = bossIndex >= 0 ? { x: bossIndex % region.width, y: Math.floor(bossIndex / region.width) } : undefined;
    this.firstTile = this.findFirstTile();

    for (const [npc, tile] of this.npcTiles) {
      const sprite = scene.add.image(this.cx(tile), this.cy(tile) - 2, mapSpriteKey(npc as MapSpriteId)).setDepth(2);
      this.npcSprites.set(npc, sprite);
      if (!reducedMotion()) scene.tweens.add({ targets: sprite, y: sprite.y - 1, duration: 600 + tile.x * 7, yoyo: true, repeat: -1 });
    }
    if (shadeAt && data.shade) {
      // La cueva está a oscuras hasta encender los cristales.
      this.caveShade = scene.add
        .rectangle(shadeAt.x * TILE_SIZE, shadeAt.y * TILE_SIZE, data.shade.width * TILE_SIZE, data.shade.height * TILE_SIZE, 0x0b0a14, 0.6)
        .setOrigin(0)
        .setDepth(1.5);
    }
    this.crystalTiles.forEach((tile) => {
      this.crystalSprites.push(scene.add.image(this.cx(tile), this.cy(tile), mapSpriteKey(data.lightSprites.off)).setDepth(1.6));
    });
    for (const path of data.paths) {
      const tile = this.anchorTile(path);
      if (!tile) continue;
      const sprite = scene.add.image(this.cx(tile), this.cy(tile) - 4, mapSpriteKey('signpost')).setDepth(1.8);
      this.paths.push({ to: path.to, tile, sprite });
    }
    for (const spot of data.stoneSpots ?? []) {
      const tile = this.anchorTile(spot);
      if (!tile) continue;
      this.stoneTiles.push(tile);
      this.stoneSprites.push(scene.add.image(this.cx(tile), this.cy(tile), mapSpriteKey(SPOT_SPRITES[regionTool(this.at)].todo)).setDepth(1.6));
    }
    for (const def of secretsIn(this.at)) {
      const tile = this.anchorTile(def.anchor);
      if (!tile) continue;
      this.secrets.push({ def, tile, sprite: scene.add.image(this.cx(tile), this.cy(tile), mapSpriteKey(SPOT_SPRITES[def.tool ?? 'boots'].todo)).setDepth(1.6) });
    }
    for (const t of data.tachones ?? []) {
      const tile = this.anchorTile(t);
      const index = data.steps.findIndex((st) => st.id === t.step);
      if (!tile || index < 0) continue;
      const sprite = scene.add.image(this.cx(tile), this.cy(tile) - 2, mapSpriteKey(t.sprite)).setDepth(2);
      if (!reducedMotion()) scene.tweens.add({ targets: sprite, angle: { from: -6, to: 6 }, duration: 420 + tile.y * 9, yoyo: true, repeat: -1 });
      this.tachones.push({ step: index, sprite });
    }

    // Si el personaje vuelve al mapa encima de la puerta de un castillo, no se vuelve a entrar hasta que se mueva.
    const heroTile = key({ x: Math.floor(hero.x / TILE_SIZE), y: Math.floor(hero.y / TILE_SIZE) });
    if (this.castleDoors.some((d) => key(d.tile) === heroTile)) this.lastCastleTile = heroTile;
    this.uni = scene.add.image(hero.x - 10, hero.y - 12, mapSpriteKey('uni')).setDepth(3);
    if (!reducedMotion()) scene.tweens.add({ targets: this.uni, alpha: 0.75, duration: 500, yoyo: true, repeat: -1 });
    this.alert = scene.add.image(0, 0, FX_TEXTURES.alert).setDepth(4).setVisible(false);
    if (!reducedMotion()) scene.tweens.add({ targets: this.alert, scale: 1.25, duration: 350, yoyo: true, repeat: -1 });
    // Una sola flecha, dorada y siempre igual, junto al personaje (H18, 20 dic 2026): con la del borde de la
    // pantalla eran dos flechas distintas que a veces señalaban sitios distintos y un niño de 6 no sabía cuál seguir.
    this.arrow = scene.add.image(0, 0, FX_TEXTURES.arrow).setDepth(6).setScale(1.25).setVisible(false);
    this.refresh();
  }

  /** Casilla de un punto de los datos: esquina de un lugar o puerta de una zona, más el desplazamiento. */
  anchorTile(anchor: Anchor): Point | undefined {
    return anchorPoint(this.region, anchor);
  }

  /** Casillas ocupadas por algo de la región (para no poner ahí las cosas de un encargo). */
  private taken: Set<string> | undefined;
  /** Lo calculado para el encargo de ahora (contar o buscar): con la misma semilla sale igual. */
  private questSpots: { id: string; count: Point[]; clue: FindClue | undefined } | undefined;

  /** El encargo es de alguien de esta región (sus cosas están en este mapa). */
  private questHere(q: Quest | null): q is Quest {
    return q !== null && this.data.npcs[q.npc] !== undefined;
  }

  private spotsFor(q: Quest): { count: Point[]; clue: FindClue | undefined } {
    const seed = q.seed ?? 0;
    const id = `${q.template}:${seed}:${q.need}`;
    if (this.questSpots?.id === id) return this.questSpots;
    this.taken ??= takenTiles(this.region, this.at);
    const template = questTemplate(q.template);
    const giver = this.npcTiles.get(q.npc);
    const from = this.npcTiles.get(template?.from ?? q.npc);
    const count = q.kind === 'count' && giver ? countSpots(this.region, giver, q.need, seed, this.taken) : [];
    const clue = q.kind === 'find' && from ? findClue(this.region, from, seed, loadProgress().band, this.taken) : undefined;
    this.questSpots = { id, count, clue };
    return this.questSpots;
  }

  /** Las cosas que contar del encargo de ahora (aceptado y de esta región), o ninguna. */
  questCount(): Point[] {
    const q = isStoryDone(this.story) ? this.quest : null;
    return this.questHere(q) && q.accepted && q.kind === 'count' ? this.spotsFor(q).count : [];
  }

  /** Dónde está lo perdido del encargo de buscar de ahora (aceptado o no, si es de esta región). */
  questClue(): FindClue | undefined {
    const q = isStoryDone(this.story) ? this.quest : null;
    return this.questHere(q) && q.kind === 'find' ? this.spotsFor(q).clue : undefined;
  }

  /** Si este personaje tiene ahora algo de la historia o del encargo (va antes que su media medalla). */
  wantsToTalk(npc: CharacterId): boolean {
    const step = currentStep(this.story);
    if ((step?.kind === 'talk' || step?.kind === 'pick' || step?.kind === 'training') && step.npc === npc) return true;
    if (step?.kind === 'riddles' && npc === this.riddler) return true;
    const q = isStoryDone(this.story) ? this.quest : null;
    if (!q) return false;
    if (!q.accepted) return q.npc === npc;
    if ((q.kind === 'riddles' || q.kind === 'count') && q.npc === npc) return true;
    return q.kind === 'deliver' && questTemplate(q.template)?.to === npc;
  }

  /** El centro de las cosas que contar (quien lo pide). */
  questCountCenter(): Point | undefined {
    const q = this.quest;
    return q && q.kind === 'count' ? this.npcTiles.get(q.npc) : undefined;
  }

  private cx(p: Point): number {
    return p.x * TILE_SIZE + TILE_SIZE / 2;
  }

  private cy(p: Point): number {
    return p.y * TILE_SIZE + TILE_SIZE / 2;
  }

  /** Una casilla de hierba alta cerca de la entrada para el primer Sumus Brote. */
  private findFirstTile(): Point {
    const { entrance, width, height, tiles } = this.region;
    const want = { x: entrance.x + 6, y: entrance.y };
    let best: Point = { x: entrance.x + 3, y: entrance.y };
    let bestD = Infinity;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const kind = tiles[y * width + x];
        if (kind !== 'tallGrass' && kind !== 'grass') continue;
        const d = dist({ x, y }, want) + (kind === 'grass' ? 2 : 0);
        if (d < bestD && x > entrance.x + 2) {
          bestD = d;
          best = { x, y };
        }
      }
    }
    return best;
  }

  /** Repinta todo según el punto de la historia (al crear el mapa y tras cada avance). */
  refresh(): void {
    const before = this.story.step;
    const progress = loadProgress();
    this.story = storyIn(progress.story, this.at);
    // Un cartel solo se ve si su región está abierta (la siguiente, al terminar esta).
    for (const path of this.paths) path.sprite.setVisible(regionOpen(progress.story, path.to));
    const questBefore = this.quest;
    this.quest = progress.quest;
    if (questBefore?.template !== this.quest?.template || questBefore?.accepted !== this.quest?.accepted) this.lastTalk = undefined;
    // Paso nuevo: el personaje de al lado puede tener algo nuevo que decir.
    if (before !== this.story.step) this.lastTalk = undefined;
    const step = currentStep(this.story);
    // Hay quien solo vive en el mapa después del final (Borroncito) o desde un paso (Trufa); y quien se muda (Lina).
    for (const [npc, sprite] of this.npcSprites) {
      sprite.setVisible(npcVisible(this.data, npc, this.story));
      const anchor = npcAnchor(this.data, npc, this.story);
      const tile = anchor ? this.anchorTile(anchor) : undefined;
      const was = this.npcTiles.get(npc);
      if (tile && (!was || key(was) !== key(tile))) {
        this.npcTiles.set(npc, tile);
        this.scene.tweens.killTweensOf(sprite);
        sprite.setPosition(this.cx(tile), this.cy(tile) - 2);
      }
    }
    // Los Tachones se van en cuanto se pasa lo que vigilaban.
    for (const t of this.tachones) t.sprite.setVisible(this.story.step <= t.step);
    // Cristales encendidos (todos, una vez pasado ese paso).
    const crystalStep = currentStep(this.story)?.kind === 'crystals';
    const crystalsIndex = this.data.steps.findIndex((st) => st.kind === 'crystals');
    const pastCrystals = crystalsIndex >= 0 && this.story.step > crystalsIndex;
    let lit = 0;
    this.crystalSprites.forEach((sprite, i) => {
      const on = pastCrystals || (crystalStep && this.story.crystals.includes(i));
      if (on) lit += 1;
      sprite.setTexture(mapSpriteKey(on ? this.data.lightSprites.on : this.data.lightSprites.off));
    });
    this.caveShade?.setFillStyle(0x0b0a14, 0.6 * (1 - lit / Math.max(1, this.crystalSprites.length)));
    // Saltos subidos o compuertas abiertas (todos, una vez pasado ese paso) y secretos ya descubiertos: con banderita.
    const spot = SPOT_SPRITES[regionTool(this.at)];
    this.stoneSprites.forEach((sprite, i) => sprite.setTexture(mapSpriteKey(this.stoneClimbed(i) ? spot.done : spot.todo)));
    for (const secret of this.secrets) {
      const sprites = SPOT_SPRITES[secret.def.tool ?? 'boots'];
      secret.sprite.setTexture(mapSpriteKey(progress.treasures.includes(secret.def.treasure.id) ? sprites.done : sprites.todo));
    }

    // Primer Sumus Brote, solo en su paso.
    if (step?.kind === 'firstRescue' && this.data.firstCreature && !this.firstSprite) {
      this.firstSprite = this.scene.add
        .image(this.cx(this.firstTile), this.cy(this.firstTile), getCreature(this.data.firstCreature as CreatureId).sprite, 0)
        .setScale(0.75)
        .setDepth(2);
      if (!reducedMotion()) this.scene.tweens.add({ targets: this.firstSprite, x: this.firstSprite.x + 1.5, duration: 80, yoyo: true, repeat: -1 });
    } else if (step?.kind !== 'firstRescue') {
      this.firstSprite?.destroy();
      this.firstSprite = undefined;
    }
    // El Borrón espera en su claro desde el capítulo 5.
    if (step?.kind === 'boss' && this.bossTile && !this.bossSprite) {
      this.bossSprite = this.scene.add.image(this.cx(this.bossTile), this.cy(this.bossTile) - 8, mapSpriteKey(this.data.boss.sprite)).setDepth(2);
      if (!reducedMotion()) this.scene.tweens.add({ targets: this.bossSprite, scaleX: 1.08, duration: 500, yoyo: true, repeat: -1 });
    } else if (step?.kind !== 'boss') {
      this.bossSprite?.destroy();
      this.bossSprite = undefined;
    }
    this.renderCard();
    this.onRefresh?.();
  }

  /** Se llama tras cada repintado (para las cosas del encargo, que dibuja el mapa). */
  onRefresh: (() => void) | undefined;

  /** Se llama al tocar «¿por qué?» en la tarjeta: la escena que cuenta para quién es la misión. */
  onAskWhy: ((scene: SceneId) => void) | undefined;

  /** ¿Ya se ha subido el salto de piedra `i` de la historia? */
  private stoneClimbed(i: number): boolean {
    const index = this.data.steps.findIndex((st) => st.kind === 'stones');
    if (index < 0) return false;
    if (this.story.step > index) return true;
    return this.story.step === index && this.story.crystals.includes(i);
  }

  /**
   * Red de corazones (revisión del 13 dic, cambio 5): sin corazones, la flecha
   * y la marca llevan a la casa del corazón, donde Olivia cura con una cuenta fácil.
   */
  healTarget: Point | undefined;

  /** Dónde está el objetivo de ahora (para la flecha y la marca «!»). `wild` = la criatura más cercana. */
  target(wanderers: readonly { tile: Point }[], from: Point): Point | undefined {
    if (this.healTarget) return this.healTarget;
    const away = this.awayCastle();
    if (away) return away.tile;
    const step = currentStep(this.story);
    if (!step) {
      // Región terminada y la siguiente sin empezar: la flecha lleva al cartel del camino (partida entera del 15 dic).
      // Si ya ha aceptado un encargo, manda el encargo.
      const way = this.nextWay();
      if (way && !this.quest?.accepted) return way.tile;
      return this.questTarget(wanderers, from);
    }
    switch (step.kind) {
      case 'firstRescue':
        return this.firstTile;
      case 'talk':
      case 'pick':
      case 'training':
        return step.npc ? this.npcTiles.get(step.npc as MapNpc) : undefined;
      case 'castle': {
        const door = this.castleDoors.find((d) => d.castle === step.castle)?.tile;
        if (door) return door;
        // La puerta está en otra región (la Torre del Reloj, en la Pradera): la flecha va al camino hacia allí.
        const castle = getCastle(step.castle);
        return castle ? this.wayToward(castleSite(castle)) : undefined;
      }
      case 'riddles':
        return this.riddler ? this.npcTiles.get(this.riddler) : undefined;
      case 'crystals':
        return this.crystalTiles.find((_, i) => !this.story.crystals.includes(i));
      case 'stones':
        return this.stoneTiles.find((_, i) => !this.story.crystals.includes(i));
      case 'boss':
        return this.bossTile;
      case 'collect': {
        let best: Point | undefined;
        for (const w of wanderers) if (!best || dist(w.tile, from) < dist(best, from)) best = w.tile;
        return best;
      }
      default:
        return undefined;
    }
  }

  /**
   * El camino a la región siguiente cuando esta está terminada y aquella aún no
   * se ha empezado: sin esto, al salvar una región la flecha solo llevaba a los
   * encargos y nadie encontraba el cartel del camino.
   */
  nextWay(): { tile: Point; to: string } | undefined {
    const next = this.data.next;
    if (!next || !isStoryDone(this.story)) return undefined;
    const saved = loadProgress().story;
    if ((saved.region ?? this.data.id) !== this.data.id || !regionOpen(saved, next)) return undefined;
    const path = this.paths.find((p) => p.to === next);
    return path ? { tile: path.tile, to: next } : undefined;
  }

  /**
   * El castillo de la historia de ahora cuando su puerta no está en la región de esa historia (la Torre del
   * Reloj, capítulo 5 de las Cumbres, en la torre de la Pradera) y se anda por otra región que no es la de
   * la historia: aquí manda él. `tile`: su puerta si está en este mapa, o el camino hacia allí.
   */
  awayCastle(): { castle: string; tile: Point | undefined } | undefined {
    const saved = loadProgress().story;
    if (regionStory(saved.region).id === this.at) return undefined;
    const step = currentStep(saved);
    const castle = step?.kind === 'castle' && step.castle ? getCastle(step.castle) : undefined;
    if (!castle || castleSite(castle) === castle.region) return undefined;
    const door = this.castleDoors.find((d) => d.castle === castle.id);
    return { castle: castle.id, tile: door?.tile ?? this.wayToward(castleSite(castle)) };
  }

  /** El cartel del camino que lleva hacia una región (directo, o el primero en su dirección). */
  private wayToward(id: string): Point | undefined {
    const direct = this.paths.find((p) => p.to === id);
    if (direct) return direct.tile;
    const want = regionIndex(id);
    const mine = regionIndex(this.data.id);
    const toward = this.paths.filter((p) => (want > mine ? regionIndex(p.to) > mine : regionIndex(p.to) < mine));
    return toward[0]?.tile;
  }

  /**
   * Un personaje del encargo: si vive en esta región, él; si vive en otra, el cartel del camino que lleva
   * hacia allí (partida entera del 15 dic: con un encargo de otra región no había flecha).
   */
  private npcOrWay(npc: CharacterId): Point | undefined {
    const here = this.npcTiles.get(npc as MapNpc);
    if (here) return here;
    const there = regionOf(npc);
    return there ? this.wayToward(there.id) : undefined;
  }

  /** Objetivo del encargo: quien lo da, Pedrolo para los acertijos o la criatura más cercana. */
  private questTarget(wanderers: readonly { tile: Point }[], from: Point): Point | undefined {
    const q = this.quest;
    if (!q) return undefined;
    if (!q.accepted) return this.npcOrWay(q.npc);
    if (q.kind === 'riddles' || q.kind === 'count') return this.npcOrWay(q.npc);
    // Llevar: a quien lo recibe. Buscar: a quien hay que mirar para seguir la pista (lo perdido no se enseña).
    if (q.kind === 'deliver' || q.kind === 'find') {
      const template = questTemplate(q.template);
      return this.npcOrWay((q.kind === 'deliver' ? template?.to : template?.from) ?? q.npc);
    }
    let best: Point | undefined;
    for (const w of wanderers) if (!best || dist(w.tile, from) < dist(best, from)) best = w.tile;
    return best;
  }

  /** Si el objetivo es una criatura del mapa (sin marca «!» encima). */
  private targetIsWild(): boolean {
    if (this.healTarget) return false;
    const step = currentStep(this.story);
    if (step) return step.kind === 'collect';
    const kind = this.quest?.kind;
    return this.quest !== null && this.quest.accepted && (kind === 'collect' || kind === 'rescue' || kind === 'battles');
  }

  /** Lo que va a todo color sobre el mapa gris: la flecha, la marca «!» y la criatura del objetivo (vividLayer.ts). */
  vividObjects(): (Phaser.GameObjects.GameObject | undefined)[] {
    return [this.arrow, this.alert, this.firstSprite];
  }

  /** ¿Hay alguien con quien hablar en esa casilla (o justo debajo de su cabeza)? */
  talkerAt(tile: Point): boolean {
    for (const t of this.npcTiles.values()) if (t.x === tile.x && (t.y === tile.y || t.y - 1 === tile.y)) return true;
    return false;
  }

  /** Mueve a Uni detrás del personaje, la marca «!» y la flecha. Se llama cada fotograma. */
  update(heroTile: Point, wanderers: readonly { tile: Point }[]): void {
    const tx = this.hero.x - (this.hero.flipX ? -10 : 10);
    const ty = this.hero.y - 12;
    this.uni.x += (tx - this.uni.x) * 0.12;
    this.uni.y += (ty - this.uni.y) * 0.12;
    const target = this.target(wanderers, heroTile);
    const marker = target && !this.targetIsWild();
    this.alert.setVisible(Boolean(marker));
    if (target && marker) this.alert.setPosition(this.cx(target), this.cy(target) - 16);
    // Flecha alrededor del personaje, apuntando al objetivo cuando está lejos.
    if (target && dist(target, heroTile) > 3) {
      // Si hay que subir por una escalera o cruzar el río (#233, #234), la flecha lleva primero allí.
      const aimKey = `${key(heroTile)}>${key(target)}`;
      if (this.aim?.key !== aimKey) this.aim = { key: aimKey, at: waypointTo(this.walkMap ?? this.region, heroTile, target) };
      const to = this.aim.at;
      const angle = Math.atan2(this.cy(to) - this.hero.y, this.cx(to) - this.hero.x);
      this.arrow.setVisible(true).setRotation(angle).setPosition(this.hero.x + Math.cos(angle) * 20, this.hero.y + Math.sin(angle) * 20);
    } else this.arrow.setVisible(false);
    if (this.lastTalk) {
      const t = this.npcTiles.get(this.lastTalk);
      if (!t || dist(t, heroTile) > 2) this.lastTalk = undefined;
    }
  }

  /** Lo que pasa al llegar a `tile`, si es algo de la historia. */
  arrive(tile: Point, rng: Rng): StoryAction | undefined {
    const step = currentStep(this.story);
    const profile = loadProgress().profile;
    const here = key(tile);
    if (step?.kind === 'firstRescue' && this.data.firstCreature && here === key(this.firstTile)) {
      // El primer combate es siempre un Sumus Brote, con ejercicios de su nivel.
      const pick = pickSkill(profile, rng);
      return { type: 'battle', encounter: { wandererId: -1, data: { creature: this.data.firstCreature as CreatureId, skill: pick.skill, slot: pick.slot }, story: { where: 'first' } } };
    }
    if (step?.kind === 'crystals') {
      const i = this.crystalTiles.findIndex((c) => key(c) === here);
      if (i >= 0 && !this.story.crystals.includes(i)) {
        const pick = pickSkill(profile, rng);
        const creature = rng.pick(creaturesForSkill(pick.skill)).id;
        return { type: 'battle', encounter: { wandererId: -1, data: { creature, skill: pick.skill, slot: pick.slot }, story: { where: 'crystal', crystal: i } } };
      }
    }
    // Piedras altas o compuertas: con su herramienta se hacen (un sitio de la historia o un secreto); sin ella, Uni avisa una vez.
    const stone = this.stoneTiles.findIndex((t) => key(t) === here);
    const secret = this.secrets.find((sec) => key(sec.tile) === here);
    if (stone >= 0 || secret) {
      const progress = loadProgress();
      const done = secret ? progress.treasures.includes(secret.def.treasure.id) : this.stoneClimbed(stone);
      if (done) return undefined;
      const tool = secret ? (secret.def.tool ?? 'boots') : regionTool(this.at);
      if (!hasTool(progress.story, tool)) {
        if (this.lastBootsTile === here) return undefined;
        this.lastBootsTile = here;
        return { type: 'needTool', tool };
      }
      if (secret && TOOLS[tool].puzzle === 'pick') return { type: 'pick', pick: { kind: 'secret', id: secret.def.id } };
      if (secret) return { type: 'climb', climb: { kind: 'secret', id: secret.def.id } };
      if (step?.kind === 'stones') return { type: 'climb', climb: { kind: 'story', spot: stone } };
      return undefined;
    }
    this.lastBootsTile = undefined;
    // La puerta de un castillo: abierta desde su paso de la historia (o si ya se ganó); si no, Uni avisa una vez.
    const door = this.castleDoors.find((d) => key(d.tile) === here);
    if (door) {
      if (this.lastCastleTile === here) return undefined;
      this.lastCastleTile = here;
      return this.castleOpen(door.castle) ? { type: 'castle', castle: door.castle } : { type: 'castleClosed', castle: door.castle };
    }
    this.lastCastleTile = undefined;
    if (step?.kind === 'boss' && this.bossTile && dist(tile, this.bossTile) <= 1) {
      // El escudo del jefe (#141, #168): antes del combate, el puzle de la herramienta. Lo roto se queda roto.
      const shield = this.data.boss.shield;
      if (shield && shieldLeft(this.story) > 0) {
        const part = Array.from({ length: shield.parts }, (_, i) => i).find((i) => !this.story.crystals.includes(i)) ?? 0;
        return { type: 'climb', climb: { kind: 'shield', part }, ...(this.story.crystals.length === 0 ? { intro: shield.intro } : {}) };
      }
      const pick = pickSkill(profile, rng);
      return { type: 'battle', encounter: { wandererId: -1, data: { creature: 'problemus-cuentin', skill: pick.skill, slot: pick.slot }, story: { where: 'boss' } } };
    }
    const progress = loadProgress();
    for (const path of this.paths) {
      if (here === key(path.tile) && regionOpen(progress.story, path.to)) return { type: 'travel', to: path.to };
    }
    const q = isStoryDone(this.story) ? this.quest : null;
    // Personajes: el del objetivo habla al acercarse; los demás, si te pones encima.
    for (const [npc, t] of this.npcTiles) {
      if (!npcVisible(this.data, npc, this.story)) continue;
      // El puzle de elegir piezas del paso `pick`: al llegar junto a quien lo pide.
      if (step?.kind === 'pick' && step.npc === npc && dist(t, tile) <= 1) {
        if (this.lastTalk === npc) return undefined;
        this.lastTalk = npc;
        return { type: 'pick', pick: { kind: 'story' } };
      }
      const questGiver = q !== null && !q.accepted && q.npc === npc;
      const questRiddles = q !== null && q.accepted && q.kind === 'riddles' && npc === q.npc;
      const questDeliver = q !== null && q.accepted && q.kind === 'deliver' && npc === questTemplate(q.template)?.to;
      const questCount = q !== null && q.accepted && q.kind === 'count' && npc === q.npc;
      const training = step?.kind === 'training' && step.npc === npc;
      const isTarget = (step?.kind === 'talk' && step.npc === npc) || training || (step?.kind === 'riddles' && npc === this.riddler) || questGiver || questRiddles || questDeliver || questCount;
      const d = dist(t, tile);
      // El entrenamiento empieza al llegar junto a Tecla, cada vez (si se sale a medias, vuelve a empezar al volver).
      if (training && d <= 1) return { type: 'train' };
      if ((isTarget && d <= 1) || d === 0) {
        if (this.lastTalk === npc) return undefined;
        this.lastTalk = npc;
        if (isTarget && (step?.kind === 'riddles' || questRiddles)) return { type: 'riddles' };
        if (questGiver) return { type: 'quest', npc };
        if (questDeliver) return { type: 'deliver', npc };
        if (questCount) return { type: 'count', npc };
        return { type: 'talk', npc, target: isTarget };
      }
    }
    return undefined;
  }

  /** Tarjeta de misión arriba a la izquierda: capítulo, objetivo y contador. */
  private renderCard(): void {
    this.renderMainCard();
    const line = this.favorLine();
    if (line) this.card?.append(line);
  }

  /** La línea de la cadena de favores (#148): a quién ayudar ahora, o que espera a que se abra la región. */
  private favorLine(): HTMLElement | undefined {
    const progress = loadProgress();
    const status = favorStatus(progress.favors, progress.story);
    if (status.kind === 'closed' || status.kind === 'done') return undefined;
    const { link } = status;
    const here = this.at === link.region;
    const line = document.createElement('p');
    line.className = 'quest-favor';
    line.textContent = favorCardText(link, status.kind === 'waiting', here, regionStory(link.region).name[progress.locale], progress.locale);
    return withIcon(line, 'link', 24);
  }

  private renderMainCard(): void {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const locale = loadProgress().locale;
    if (!this.card?.isConnected) {
      this.card = document.createElement('div');
      this.card.className = 'quest-card';
      this.card.setAttribute('role', 'status');
      this.card.addEventListener('pointerdown', (e) => e.stopPropagation());
      // Arriba a la izquierda, encima de los corazones (#253): en la misma columna, nunca los tapa.
      const column = ui.querySelector<HTMLElement>(':scope > .world-hud-left');
      if (column) column.prepend(this.card);
      else ui.append(this.card);
    }
    // El castillo de otra historia con la puerta aquí manda (la Torre del Reloj en la Pradera).
    const awayStory = this.awayCastle() ? loadProgress().story : undefined;
    const story = awayStory ?? this.story;
    const data = awayStory ? regionStory(awayStory.region) : this.data;
    const obj = objectiveText(story, locale);
    const chapter = document.createElement('p');
    chapter.className = 'quest-chapter';
    const title = document.createElement('p');
    title.className = 'quest-title';
    if (!obj) {
      const q = this.quest;
      const way = this.nextWay();
      if (way && !q?.accepted) {
        chapter.textContent = tr('nextRegionChapter', locale);
        title.textContent = trf('nextRegionGo', locale, { region: regionStory(way.to).name[locale] });
        this.card.replaceChildren(chapter, title);
        return;
      }
      // Un encargo de alguien de otra región: se dice dónde vive.
      const away = q !== null && this.data.npcs[q.npc] === undefined;
      const template = q ? questTemplate(q.template) : undefined;
      if (!q || !template) {
        chapter.textContent = tr('questDone', locale);
        title.textContent = tr('questFree', locale);
        this.card.replaceChildren(chapter, title);
        return;
      }
      const who = characterName(q.npc)[locale];
      chapter.textContent = away ? `${tr('questFrom', locale)} ${who} · ${regionOf(q.npc)?.name[locale] ?? ''}` : `${tr('questFrom', locale)} ${who}`;
      const clue = this.questClue();
      // La pista de buscar sale de la casa de quien lo pidió: desde otra región, solo se dice adónde ir.
      const lost = q.accepted && q.kind === 'find' && !clue;
      title.textContent = lost
        ? trf('questThere', locale, { region: regionOf(q.npc)?.name[locale] ?? '' })
        : q.accepted
          ? questText(template.objective, q.need, locale, clue ? clueText(clue, locale) : '')
          : away
            ? `${tr('talkTo', locale)} ${who} · ${regionOf(q.npc)?.name[locale] ?? ''}`
            : `${tr('talkTo', locale)} ${who}`;
      this.card.replaceChildren(chapter, title);
      if (q.accepted && questShowsCounter(q.kind)) {
        const counter = document.createElement('p');
        counter.className = 'quest-counter';
        counter.textContent = `${q.have}/${q.need}`;
        this.card.append(counter);
      }
      return;
    }
    const chapterTitle = data.chapters.find((c) => c.chapter === obj.chapter)?.title[locale] ?? '';
    chapter.textContent = `${tr('chapter', locale)} ${obj.chapter} · ${chapterTitle}`;
    title.textContent = obj.title;
    // Con su dibujo (H07, 20 dic 2026): «Sumus Brote» no le dice nada a un niño de 6, y en el móvil no se ve aún.
    const wanted = currentStep(story)?.kind === 'firstRescue' ? data.firstCreature : undefined;
    if (wanted) {
      const look = getCreature(wanted as CreatureId).look;
      withIcon(title, { art: `creature-${wanted}`, draw: () => cropGrid(drawCreatureFrame(look, 0)) }, 48);
    }
    this.card.replaceChildren(chapter, title);
    if (obj.counter) {
      const counter = document.createElement('p');
      counter.className = 'quest-counter';
      counter.textContent = obj.counter;
      this.card.append(counter);
    }
    const why = this.whyButton(locale);
    if (why) this.card.append(why);
  }

  /**
   * «Olma · ¿por qué?», con su retrato: en una misión de ayudar, para quién es. Al tocarlo
   * se vuelve a oír por qué lo necesita (docs/MISIONES-3.md).
   */
  private whyButton(locale: 'es' | 'ca'): HTMLButtonElement | undefined {
    const helper = missionHelper(this.story);
    if (!helper) return undefined;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quest-why';
    button.textContent = `${characterName(helper.who)[locale]} · ${tr('missionWhy', locale)}`;
    const face = PORTRAITS_BY_CHARACTER[helper.who];
    if (face) withIcon(button, { portrait: face }, 36);
    button.addEventListener('click', () => this.onAskWhy?.(helper.why));
    return button;
  }

  /** Tras abrir una zona o encender algo, se mira el sitio. */
  focusOn(tile: Point, then: () => void): void {
    const camera = this.scene.cameras.main;
    if (reducedMotion()) {
      then();
      return;
    }
    camera.stopFollow();
    camera.pan(this.cx(tile), this.cy(tile), 600, 'Sine.easeInOut', false, (_c, progress) => {
      if (progress < 1) return;
      this.scene.time.delayedCall(900, () => {
        then();
        camera.pan(this.hero.x, this.hero.y, 500, 'Sine.easeInOut', false, (_c2, p2) => {
          if (p2 === 1) camera.startFollow(this.hero, true);
        });
      });
    });
  }

  /** Lo que hay que borrar al salir del mapa. */
  destroy(): void {
    this.card?.remove();
  }

  npcSprite(npc: CharacterId): Phaser.GameObjects.Image | undefined {
    return this.npcSprites.get(npc);
  }

  /** ¿Se puede entrar ya en el castillo? Desde su paso de la historia, o si ya se ganó. */
  castleOpen(id: string): boolean {
    const castle = getCastle(id);
    if (!castle) return false;
    const progress = loadProgress();
    if (castleProgress(progress.castles, id).won) return true;
    // El paso del castillo es de la historia de su región, aunque la puerta esté en otra (la Torre del Reloj).
    const story = storyIn(progress.story, castle.region);
    const index = regionStory(castle.region).steps.findIndex((st) => st.id === castle.step);
    return index >= 0 && regionStory(story.region).id === castle.region && story.step >= index;
  }

  /** Quien pone los acertijos en esta región. */
  private get riddler(): CharacterId | undefined {
    return this.data.riddler?.npc;
  }
}

/** La región donde vive un personaje. */
function regionOf(npc: CharacterId): RegionStory | undefined {
  return REGION_STORIES.find((r) => r.npcs[npc] !== undefined);
}
