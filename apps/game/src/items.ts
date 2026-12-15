import { drawBike, drawCharacter, drawFurniture, drawRider, gridToRgba, type BikeLook, type Grid, type PieceArt } from '@kalku/art';
import { type GearLock, dateKey, newlyEarned, newlyEarnedFurniture, type FurniturePiece, outfitPieces, type LockReason, type Outfit, type OutfitPiece, type WardrobeState } from '@kalku/content';
import { capCoins, isMastered, SKILLS, type CapResult, type Locale, type SkillProgress, type Slot } from '@kalku/exercises';
import { tr, trf } from './i18n';
import type { PlayerProgress } from './progress';
import { FAVORS_SOURCE, getCastle, TREASURE_SOURCES } from '@kalku/content';

/** Lo que el armario necesita saber del progreso. */
export function wardrobeOf(progress: PlayerProgress): WardrobeState {
  // Copias: el combate añade gemas con push y hay que poder comparar el antes y el después.
  return { owned: [...progress.owned], treasures: [...progress.treasures], gems: [...progress.gems], xp: progress.xp };
}

/**
 * Suma las Cifras de un acierto con el límite diario (#13): lo ya dominado da
 * hasta un tope al día; lo que cuesta, un pequeño extra. Nunca resta.
 */
export function addAnswerCoins(progress: PlayerProgress, coins: number, skillBefore: SkillProgress, slot: Slot, now = new Date()): CapResult {
  const nothingLeft = SKILLS.every((s) => isMastered(progress.profile[s.id]));
  const result = capCoins({ coins, skill: skillBefore, slot, nothingLeft }, progress.coinDay, dateKey(now));
  progress.coins += result.coins;
  progress.coinDay = result.state;
  return result;
}

/** «+12 Cifras», o nada si el tope del día no ha dejado sumar (antes salía «+0 Cifras»; debate del 15 dic: ningún aviso negativo). */
export function earnedCoinsText(coins: number, locale: Locale): string {
  return coins > 0 ? `+${coins} ${tr('coins', locale)}` : '';
}

/** Texto del candado de una pieza: «Desde el nivel 5», «En el cofre de: Cueva»… */
export function lockText(reason: LockReason, locale: Locale): string {
  switch (reason.kind) {
    case 'level':
      return trf('lockLevel', locale, { n: reason.level });
    case 'gem': {
      const skill = SKILLS.find((s) => s.id === reason.gem);
      return trf('lockGem', locale, { skill: skill ? skill.name[locale] : reason.gem });
    }
    case 'treasure': {
      if (reason.zone === FAVORS_SOURCE.id) return tr('lockFavors', locale);
      const zone = TREASURE_SOURCES.find((z) => z.id === reason.zone);
      return trf('lockTreasure', locale, { zone: zone ? zone.name[locale] : reason.zone });
    }
    case 'gift':
      return tr('lockGift', locale);
    case 'sparks':
      return trf('lockSparks', locale, { n: reason.price });
    case 'merchant':
      return trf('lockMerchant', locale, { n: reason.price });
    case 'brinco':
      return tr('lockBrinco', locale);
    case 'tower':
      return tr('lockTower', locale);
    case 'price':
      return trf('lockPrice', locale, { n: reason.price });
  }
}

/** Una rejilla como canvas HTML (en pixel art, escalado por CSS). */
function gridCanvas(grid: Grid, className: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = grid.width;
  canvas.height = grid.height;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(grid.width, grid.height);
    image.data.set(gridToRgba(grid));
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}

/** El personaje con un atuendo, como canvas HTML de 16 px (se escala por CSS, en pixel art). `extra`: capas de encima (las bambas). */
export function heroCanvas(outfit: Outfit, className: string, frame = 0, extra: readonly PieceArt[] = []): HTMLCanvasElement {
  return gridCanvas(drawCharacter([...outfitPieces(outfit).map((p) => p.art), ...extra], frame), className);
}

/** El personaje montado en una bici, como canvas HTML. */
export function riderCanvas(outfit: Outfit, bike: BikeLook, className: string): HTMLCanvasElement {
  return gridCanvas(drawRider(drawCharacter(outfitPieces(outfit).map((p) => p.art), 0), drawBike(bike, 0)), className);
}

/** Texto del candado del equipo: «Primero: Bambas ligeras», «Desde el nivel 5»… */
export function gearLockText(lock: GearLock, locale: Locale): string {
  switch (lock.kind) {
    case 'previous':
      return trf('gearNeedsPrevious', locale, { name: lock.item.name[locale] });
    case 'level':
      return trf('lockLevel', locale, { n: lock.level });
    case 'price':
      return trf('lockPrice', locale, { n: lock.price });
    case 'gift':
      return trf('gearGift', locale, { castle: getCastle(lock.castle)?.name[locale] ?? '' });
  }
}

/** Algo nuevo para el niño: una pieza de ropa o un mueble para su casa. */
export type NewItem = OutfitPiece | FurniturePiece;

/** Piezas y muebles que se acaban de ganar entre dos momentos (subir de nivel, gema, tesoro). */
export function earnedSince(before: WardrobeState, after: PlayerProgress): NewItem[] {
  const now = wardrobeOf(after);
  return [...newlyEarned(before, now), ...newlyEarnedFurniture(before, now)];
}

/** Un mueble como canvas HTML (en pixel art, escalado por CSS). */
export function furnitureCanvas(piece: FurniturePiece, className: string): HTMLCanvasElement {
  const grid = drawFurniture(piece.art, piece.color, piece.width);
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = grid.width;
  canvas.height = grid.height;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(grid.width, grid.height);
    image.data.set(gridToRgba(grid));
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}
