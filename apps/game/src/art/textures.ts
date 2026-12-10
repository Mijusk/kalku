import { bestGear, CREATURES, outfitPieces, shinyLook, shinySprite, type FurniturePiece, type Outfit } from '@kalku/content';
import {
  CHARACTER_FRAMES,
  drawBuilding,
  drawLandmark,
  drawCastle,
  type CastleStyle,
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
} from '@kalku/art';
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
export function createHeroTexture(scene: Phaser.Scene, outfit: Outfit, gear: readonly string[] = loadProgress().gear): void {
  // Primero se dibuja (puede lanzar si el atuendo no es válido) y solo después se sustituye la textura.
  const art = heroArt(outfit, gear);
  const sheet = toSheet(Array.from({ length: CHARACTER_FRAMES }, (_, f) => drawCharacter(art, f)));
  if (scene.textures.exists(HERO_KEY)) scene.textures.remove(HERO_KEY);
  addSheet(scene, HERO_KEY, sheet);
  createRiderTexture(scene, art, gear);
}

/** Un personaje quieto hecho con piezas de atuendo (por ejemplo, la enfermera); se crea una vez. */
export function characterTexture(scene: Phaser.Scene, key: string, art: readonly PieceArt[]): string {
  if (!scene.textures.exists(key)) addSheet(scene, key, toSheet([drawCharacter(art, 0)]));
  return key;
}

/** Las capas del personaje: su atuendo y, encima, sus mejores bambas (se ven en los pies). */
export function heroArt(outfit: Outfit, gear: readonly string[]): PieceArt[] {
  const feet = bestGear(gear, 'shoes')?.feet;
  return [...outfitPieces(outfit).map((p) => p.art), ...(feet ? [feet] : [])];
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
