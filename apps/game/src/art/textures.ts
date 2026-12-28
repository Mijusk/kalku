import { bestGear, CREATURES, outfitArt, shinyLook, shinySprite, type CorroGesture, type FurniturePiece, type Outfit, type OutfitArtOptions } from '@kalku/content';
import {
  CHARACTER_FRAMES,
  drawChainLink,
  drawCorroRing,
  drawIcon,
  drawSlab,
  type SlabKind,
  drawBuilding,
  drawLandmark,
  drawCastle,
  drawCastleInside,
  drawInsideMotif,
  drawSleepZ,
  drawFlyingKey,
  drawFramedPortrait,
  drawInsideDoor,
  drawNoraNote,
  drawScholarPortrait,
  drawThrone,
  drawThroneDoor,
  greyedTiles,
  type CastleStyle,
  type InsideTile,
  type InsideOpener,
  type LockSymbol,
  type MotifKind,
  type ScholarId,
  type LandmarkKind,
  drawFurniture,
  drawRoom,
  drawCharacter,
  drawBike,
  drawRider,
  BIKE_FRAMES,
  type PieceArt,
  drawChest,
  MATERIAL,
  drawCreature,
  drawMapSprite,
  drawMound,
  drawTower,
  drawPortrait,
  MAP_SPRITES,
  PORTRAITS,
  type MapSpriteId,
  type PortraitId,
  drawGate,
  drawHomeMark,
  TILE_PX,
  groundTilesetGrids,
  toSheet,
  toTileSheet,
  WATER_FRAMES,
  waterTilesetGrids,
  type Building,
  type Sheet,
  type CreatureStage,
  drawAtticRoom,
  drawAtticThing,
  drawGhost,
  type AtticThing,
  type GhostWear,
} from '@kalku/art';
import { lidGrid } from '../ui/lidIcon';
import type Phaser from 'phaser';
import { loadProgress } from '../progress';

/** Tamaño de una casilla en pantalla, en píxeles del juego: los dibujos son de 16 px y se ven a tamaño real. */
export const TILE_SIZE = TILE_PX;

/**
 * Tileset del suelo (#228): todas las casillas que no son agua, de todos los
 * paisajes, en una rejilla. No se anima.
 */
export const GROUND_TILESET_KEY = 'tileset-ground';
/** Tilesets del agua: uno por fotograma de su animación; el mapa cambia de uno a otro. */
export const WATER_TILESET_KEYS: readonly string[] = Array.from({ length: WATER_FRAMES }, (_, f) => `tileset-water-${f}`);

/** Texturas de la puerta de las zonas y del cofre (cerrado y abierto). */
export const GATE_TEXTURE = 'zone-gate';
export const CHEST_TEXTURES = { closed: 'zone-chest-closed', open: 'zone-chest-open' } as const;
/** El cofre sorpresa del día: morado, para que no se confunda con los de las zonas. */
/** Corazón encima de la casa del niño. */
export const HOME_MARK_TEXTURE = 'home-mark';

export const SURPRISE_TEXTURES = { closed: 'surprise-chest-closed', open: 'surprise-chest-open' } as const;

/** El montoncito del cofre del día (#180): sin piedras, o con `n` piedras (2 a 10, de 5 a 8 años). */
export function moundTexture(stones = 0): string {
  return stones > 0 ? `treasure-mound-${stones}` : 'treasure-mound';
}

/** La Torre del día (#181) con `lit` pisos subidos hoy (ventanas encendidas). */
export function towerTexture(lit = 0): string {
  return `tower-day-${Math.max(0, Math.min(10, Math.floor(lit)))}`;
}

/** Cuánto dura cada fotograma de las animaciones (ms). */
export const ANIMATION_MS = 170;

/** Una tira de dibujos como textura de Phaser, con un fotograma por dibujo (0, 1, 2…). */
function addSheet(scene: Phaser.Scene, key: string, sheet: Sheet): void {
  const texture = addImage(scene, key, sheet);
  for (let i = 0; i < sheet.width / sheet.cell; i++) texture.add(i, 0, i * sheet.cell, 0, sheet.cell, sheet.height);
}

/** Una imagen entera como textura, sin fotogramas (los tilesets del mapa se cortan solos). */
function addImage(scene: Phaser.Scene, key: string, sheet: Sheet): Phaser.Textures.CanvasTexture {
  const texture = scene.textures.createCanvas(key, sheet.width, sheet.height);
  if (texture === null) throw new Error(`No se pudo crear la textura ${key}`);
  const ctx = texture.getContext();
  const image = ctx.createImageData(sheet.width, sheet.height);
  image.data.set(sheet.rgba);
  ctx.putImageData(image, 0, 0);
  texture.refresh();
  return texture;
}

/** Clave de la textura del personaje: una tira con sus fotogramas (parado, paso, parado, paso). */
export const HERO_KEY = 'hero';

/** (Re)crea la textura del personaje con las piezas del atuendo. Llamar al cambiar de pieza. */
export function createHeroTexture(scene: Phaser.Scene, outfit: Outfit, gear: readonly string[] = loadProgress().gear, options: OutfitArtOptions = {}): void {
  // Primero se dibuja (puede lanzar si el atuendo no es válido) y solo después se sustituye la textura.
  const art = heroArt(outfit, gear, options);
  const sheet = toSheet(Array.from({ length: CHARACTER_FRAMES }, (_, f) => drawCharacter(art, f)));
  if (scene.textures.exists(HERO_KEY)) scene.textures.remove(HERO_KEY);
  addSheet(scene, HERO_KEY, sheet);
  createRiderTexture(scene, art, gear);
}

/** Una losa del Corro, sin pintar o del color de cada jugador; se crea la primera vez que se pide. */
export function slabTexture(scene: Phaser.Scene, kind: SlabKind): string {
  const key = `slab-${kind}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawSlab(kind)]));
  return key;
}

/** Lo que cada uno lleva en la mano en el Corro: la tapa de Tecla, una carta o la cadena. */
export function gestureTexture(scene: Phaser.Scene, g: CorroGesture): string {
  const key = `corro-${g}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([g === 'shield' ? lidGrid('blue') : drawIcon(g === 'card' ? 'card' : 'link')]));
  return key;
}

/** Un eslabón de la cadena lanzada. */
export function chainLinkTexture(scene: Phaser.Scene, edge: boolean): string {
  const key = `corro-link-${edge ? 'edge' : 'front'}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawChainLink(edge)]));
  return key;
}

/** El redondel del Corro en el mapa. */
export function corroRingTexture(scene: Phaser.Scene): string {
  const key = 'corro-ring';
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawCorroRing()]));
  return key;
}

/** Un personaje quieto hecho con piezas de atuendo (por ejemplo, la enfermera); se crea una vez. */
export function characterTexture(scene: Phaser.Scene, key: string, art: readonly PieceArt[]): string {
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawCharacter(art, 0)]));
  return key;
}

/** Un compañero de la clase en directo, con sus pasos; se dibuja una vez por aspecto. */
export function mateTexture(scene: Phaser.Scene, key: string, art: readonly PieceArt[]): string {
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet(Array.from({ length: CHARACTER_FRAMES }, (_, f) => drawCharacter(art, f))));
  return key;
}

/** Las capas del personaje: su atuendo y, encima, sus mejores bambas (se ven en los pies). */
export function heroArt(outfit: Outfit, gear: readonly string[], options: OutfitArtOptions = {}): PieceArt[] {
  const feet = bestGear(gear, 'shoes')?.feet;
  return [...outfitArt(outfit, options), ...(feet ? [feet] : [])];
}

/** Clave del personaje montado en su bici (solo existe si tiene bici). */
export const RIDER_KEY = 'hero-bike';

/** (Re)crea el personaje en su mejor bici: dos fotogramas, con los radios girando. */
function createRiderTexture(scene: Phaser.Scene, art: readonly PieceArt[], gear: readonly string[]): void {
  if (scene.textures.exists(RIDER_KEY)) scene.textures.remove(RIDER_KEY);
  const look = bestGear(gear, 'bike')?.bike;
  if (!look) return;
  const hero = drawCharacter(art, 0);
  addSheet(scene, RIDER_KEY, toSheet(Array.from({ length: BIKE_FRAMES }, (_, f) => drawRider(hero, drawBike(look, f)))));
}

/** Genera todas las texturas del mundo y las criaturas a partir de los datos. */
export function createArtTextures(scene: Phaser.Scene): void {
  addImage(scene, GROUND_TILESET_KEY, toTileSheet(groundTilesetGrids()));
  WATER_TILESET_KEYS.forEach((key, frame) => addImage(scene, key, toTileSheet(waterTilesetGrids(frame))));
  addSheet(scene, GATE_TEXTURE, toSheet([drawGate()]));
  addSheet(scene, CHEST_TEXTURES.closed, toSheet([drawChest(false)]));
  addSheet(scene, CHEST_TEXTURES.open, toSheet([drawChest(true)]));
  addSheet(scene, HOME_MARK_TEXTURE, toSheet([drawHomeMark()]));
  addSheet(scene, SURPRISE_TEXTURES.closed, toSheet([drawChest(false, MATERIAL.runa)]));
  addSheet(scene, SURPRISE_TEXTURES.open, toSheet([drawChest(true, MATERIAL.runa)]));
  addSheet(scene, moundTexture(0), toSheet([drawMound(0)]));
  for (let n = 1; n <= 10; n++) addSheet(scene, moundTexture(n), toSheet([drawMound(n)]));
  for (let n = 0; n <= 10; n++) addSheet(scene, towerTexture(n), toSheet([drawTower(n)]));
  for (const creature of CREATURES) {
    addSheet(scene, creature.sprite, toSheet(drawCreature(creature.look)));
    // Versión brillante: las mismas piezas con otros colores.
    addSheet(scene, shinySprite(creature.sprite), toSheet(drawCreature(shinyLook(creature.look))));
  }
  for (const id of Object.keys(PORTRAITS) as PortraitId[]) addSheet(scene, portraitKey(id), toSheet([drawPortrait(id)]));
  for (const id of Object.keys(MAP_SPRITES) as MapSpriteId[]) addSheet(scene, mapSpriteKey(id), toSheet([drawMapSprite(id)]));
}

/** Textura del retrato de un personaje de la historia. */
export const portraitKey = (id: PortraitId): string => `portrait-${id}`;
/** Textura de un personaje u objeto de la historia en el mapa. */
export const mapSpriteKey = (id: MapSpriteId): string => `map-${id}`;

/** Textura de un edificio entero (la crea la primera vez que se pide) y su clave. */
/**
 * Textura de una criatura en su forma (#177). La forma 1 es la de siempre; las
 * otras se dibujan la primera vez que hacen falta (no al arrancar el juego).
 */
export function creatureStageTexture(scene: Phaser.Scene, id: string, stage: CreatureStage, shiny: boolean): string | undefined {
  const creature = CREATURES.find((c) => c.id === id);
  if (!creature) return undefined;
  const base = shiny ? shinySprite(creature.sprite) : creature.sprite;
  if (stage === 1) return base;
  const key = `${base}-forma${stage}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet(drawCreature(shiny ? shinyLook(creature.look) : creature.look, stage)));
  return key;
}

export function buildingTexture(scene: Phaser.Scene, b: Pick<Building, 'kind' | 'width' | 'height'>): string {
  const key = `building-${b.kind}-${b.width}x${b.height}`;
  if (!scene.textures.exists(key)) {
    addSheet(scene, key, toSheet([drawBuilding(b.kind, b.width, b.height)]));
  }
  return key;
}

/** Textura de un gran hito del mapa (la crea la primera vez que se pide) y su clave. `bells`: campanas en la torre del reloj. */
export function landmarkTexture(scene: Phaser.Scene, kind: LandmarkKind, bells = 0): string {
  const key = `landmark-${kind}-${bells}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawLandmark(kind, bells)]));
  return key;
}

/** Textura de la fachada de un castillo (hito 11) del tamaño de sus casillas; con campana si ya se ganó. */
export function castleTexture(scene: Phaser.Scene, style: CastleStyle, width: number, height: number, bell: boolean): string {
  const key = `castle-${style}-${width}x${height}-${bell ? 'bell' : 'empty'}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawCastle(style, width, height, bell)]));
  return key;
}

/** Textura de un mueble de la casa (la crea la primera vez que se pide) y su clave. */
export function furnitureTexture(scene: Phaser.Scene, piece: Pick<FurniturePiece, 'id' | 'art' | 'color' | 'width'>): string {
  const key = `furniture-${piece.id}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawFurniture(piece.art, piece.color, piece.width)]));
  return key;
}

/** Textura de la habitación vacía (pared, ventana y suelo). */
export function roomTexture(scene: Phaser.Scene, floorW: number, floorH: number, wallRows: number): string {
  const key = `room-${floorW}x${floorH}-${wallRows}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawRoom(floorW, floorH, wallRows)]));
  return key;
}

// ---------------------------------------------------------------- el Desván de Tecla

/** La buhardilla vacía, del tamaño (en píxeles de dibujo) que pida su hueco. Solo se guarda la última: al girar el móvil se rehace. */
export function atticRoomTexture(scene: Phaser.Scene, width: number, height: number): string {
  const key = `attic-room-${width}x${height}`;
  if (!scene.textures.exists(key)) {
    for (const old of scene.textures.getTextureKeys()) if (old.startsWith('attic-room-')) scene.textures.remove(old);
    addSheet(scene, key, toSheet([drawAtticRoom(width, height)]));
  }
  return key;
}

/** Un trasto del desván, con su sábana o sin ella. */
export function atticThingTexture(scene: Phaser.Scene, id: AtticThing, covered: boolean): string {
  const key = `attic-${id}${covered ? '-covered' : ''}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawAtticThing(id, covered)]));
  return key;
}

export type GhostPose = Parameters<typeof drawGhost>[0];

/** Un fantasma en una postura (dos fotogramas: flota). */
export function ghostTexture(scene: Phaser.Scene, pose: GhostPose, wear: GhostWear): string {
  const key = `attic-ghost-${pose}-${wear}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawGhost(pose, wear, 0), drawGhost(pose, wear, 1)]));
  return key;
}

// ---------------------------------------------------------------- castillos por dentro

/**
 * El fondo de un castillo por dentro (`drawCastleInside`) y, si se pide
 * `grey`, la capa gris de las casillas de esa sección (se quita al abrirse).
 * Se crean la primera vez que se piden.
 */
export function castleInsideTexture(scene: Phaser.Scene, castle: string, style: CastleStyle, inside: { width: number; height: number; tiles: readonly InsideTile[]; sections: readonly number[] }, grey?: number): string {
  const key = grey === undefined ? `inside-${castle}` : `inside-${castle}-grey-${grey}`;
  if (scene.textures.exists(key)) return key;
  const base = drawCastleInside(style, inside.width, inside.height, inside.tiles);
  const grid = grey === undefined ? base : greyedTiles(base, (tx, ty) => inside.sections[ty * inside.width + tx] === grey);
  addSheet(scene, key, toSheet([grid]));
  return key;
}

/** Lo que cierra una sección (puerta, rastrillo, puente, escala o compuerta): cerrado (con la cerradura de su llave) o abierto. */
export function insideDoorTexture(scene: Phaser.Scene, style: CastleStyle, symbol: LockSymbol, side: boolean, open: boolean, opener: InsideOpener = 'door'): string {
  const key = `inside-door-${style}-${opener}-${symbol}-${side ? 'side' : 'front'}-${open ? 'open' : 'closed'}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawInsideDoor(style, symbol, side, open, opener)]));
  return key;
}

/** La puerta del trono con `lit` cerraduras encendidas de `total` (o abierta), con el dibujo de la cosa contable del castillo. */
export function throneDoorTexture(scene: Phaser.Scene, style: CastleStyle, lit: number, total: number, open: boolean, lock: MotifKind = 'bunch'): string {
  const key = `throne-door-${style}-${lock}-${open ? 'open' : `${lit}-${total}`}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawThroneDoor(style, lit, total, open, lock)]));
  return key;
}

/** La cosa contable de una sección, dormida o despierta. */
export function motifTexture(scene: Phaser.Scene, kind: MotifKind, n: number, per: number, asleep: boolean): string {
  const key = `inside-motif-${kind}-${n}-${per}-${asleep ? 'asleep' : 'awake'}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawInsideMotif(kind, n, per, asleep)]));
  return key;
}

/** El «Zz» de lo que duerme bajo la manta del Borrón. */
export function sleepTexture(scene: Phaser.Scene): string {
  const key = 'inside-zz';
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawSleepZ()]));
  return key;
}

/** El trono del Guardián. */
export function throneTexture(scene: Phaser.Scene, style: CastleStyle): string {
  const key = `throne-${style}`;
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawThrone(style)]));
  return key;
}

/** La llave que vuela, la nota de Nora y el cuadro de una sabia o un sabio. */
export function insideThingTexture(scene: Phaser.Scene, thing: 'key' | 'note' | { scholar: ScholarId }): string {
  const key = typeof thing === 'string' ? `inside-${thing}` : `inside-scholar-${thing.scholar}`;
  if (scene.textures.exists(key)) return key;
  const grid = thing === 'key' ? drawFlyingKey() : thing === 'note' ? drawNoraNote() : drawFramedPortrait(drawScholarPortrait(thing.scholar));
  addSheet(scene, key, toSheet([grid]));
  return key;
}
