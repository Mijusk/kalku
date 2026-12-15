import type Phaser from 'phaser';
import type { Locale } from '@kalku/exercises';
import { getCreature, getFurniture, growthOf, growthStage, HOME, type GrowthStage } from '@kalku/content';
import { TILE_PX } from '@kalku/art';
import { creatureStageTexture, furnitureTexture, HERO_KEY, roomTexture } from '../art/textures';
import type { PlayerProgress } from '../progress';
import { POSTCARD, postcardText, type PostcardFrame } from '../postcard';

/** Filas de pared de la habitación (las mismas que en `HomeScene`). */
export const HOME_WALL_ROWS = 2;
/** Escala de la habitación en la casa: cada píxel del dibujo, 2,5 del juego. */
export const HOME_SCALE = 2.5;
/** El compañero en casa, según su forma (#177): crece un poco con él. */
export const HOME_BUDDY_SCALE: Readonly<Record<GrowthStage, number>> = { 1: 1.3, 2: 1.45, 3: 1.6 };

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
/** Grosor del borde del marco y tamaño de cada «píxel» de sus adornos. */
const BAND = 56;
const U = 7;

/** Una cosa que se dibuja en la habitación, de atrás adelante. */
interface Sprite {
  key: string;
  /** Punto de anclaje en la postal y su origen (0..1) dentro del dibujo. */
  x: number;
  y: number;
  ox: number;
  oy: number;
  scale: number;
  depth: number;
}

/** Dibuja el primer fotograma de una textura de Phaser en el lienzo, sin suavizar. */
function drawTexture(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, s: Sprite): void {
  if (!scene.textures.exists(s.key)) return;
  const frame = scene.textures.get(s.key).get(0);
  const source = frame.source.image as CanvasImageSource;
  const w = Math.round(frame.cutWidth * s.scale);
  const h = Math.round(frame.cutHeight * s.scale);
  ctx.drawImage(source, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, Math.round(s.x - w * s.ox), Math.round(s.y - h * s.oy), w, h);
}

/** Escribe una línea centrada y la encoge si no cabe. */
function centered(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, maxWidth: number): void {
  if (!text) return;
  let px = size;
  ctx.font = `bold ${px}px ${FONT}`;
  while (px > 20 && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = `bold ${px}px ${FONT}`;
  }
  ctx.fillText(text, POSTCARD.width / 2, y, maxWidth);
}

/** Un adorno del borde, hecho de cuadraditos de `U` píxeles, centrado en (cx, cy). */
function motif(ctx: CanvasRenderingContext2D, frame: PostcardFrame, cx: number, cy: number, i: number): void {
  const dot = (dx: number, dy: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(cx + dx * U - U / 2), Math.round(cy + dy * U - U / 2), U, U);
  };
  const [a = '#fff', b = a, c = b] = frame.accent;
  switch (frame.motif) {
    case 'planks':
      // Clavos de la madera.
      dot(0, 0, b);
      dot(-1, -1, a);
      return;
    case 'flower': {
      const petal = i % 2 === 0 ? a : c;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) dot(dx, dy, petal);
      dot(0, 0, b);
      return;
    }
    case 'star':
      // Estrella de cinco puntas en cuadraditos.
      for (const [dx, dy] of [[0, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [-2, 2], [2, 2]] as const) dot(dx, dy, a);
      dot(0, 0, b);
      return;
    case 'wave':
      for (const [dx, dy] of [[-3, 1], [-2, 0], [-1, -1], [0, -1], [1, 0], [2, 1], [3, 1]] as const) dot(dx, dy, a);
      dot(-1, 0, b);
      return;
  }
}

/** El marco: el borde con su sombra, su contorno y el adorno repetido alrededor. */
function drawFrame(ctx: CanvasRenderingContext2D, frame: PostcardFrame): void {
  const { width: W, height: H } = POSTCARD;
  ctx.fillStyle = frame.band;
  ctx.fillRect(0, 0, W, H);
  // Luz arriba a la izquierda, sombra abajo a la derecha.
  ctx.fillStyle = frame.shade;
  ctx.fillRect(0, H - U * 2, W, U * 2);
  ctx.fillRect(W - U * 2, 0, U * 2, H);
  if (frame.motif === 'planks') {
    // Juntas de las tablas.
    ctx.fillStyle = frame.accent[1] ?? frame.shade;
    for (let x = 140; x < W; x += 280) {
      ctx.fillRect(x, 0, U, BAND);
      ctx.fillRect(x + 140, H - BAND, U, BAND);
    }
    for (let y = 160; y < H; y += 280) {
      ctx.fillRect(0, y, BAND, U);
      ctx.fillRect(W - BAND, y + 140, BAND, U);
    }
  }
  ctx.strokeStyle = frame.outline;
  ctx.lineWidth = U;
  ctx.strokeRect(U / 2, U / 2, W - U, H - U);
  // Papel de dentro.
  ctx.fillStyle = frame.paper;
  ctx.fillRect(BAND, BAND, W - BAND * 2, H - BAND * 2);
  ctx.strokeRect(BAND - U / 2, BAND - U / 2, W - BAND * 2 + U, H - BAND * 2 + U);
  // Adornos repartidos por el borde.
  const mid = BAND / 2;
  let i = 0;
  for (let x = 70; x <= W - 70; x += 112) {
    motif(ctx, frame, x, mid, i++);
    motif(ctx, frame, x, H - mid - U, i++);
  }
  for (let y = 182; y <= H - 182; y += 112) {
    motif(ctx, frame, mid, y, i++);
    motif(ctx, frame, W - mid - U, y, i++);
  }
}

/**
 * Dibuja la postal en un lienzo aparte (nunca una captura del juego): el marco,
 * «Mi casa», la habitación tal como está (con el personaje y el compañero en
 * su forma) y, abajo, el apodo si sale, el compañero y la fecha.
 */
export function drawPostcard(
  scene: Phaser.Scene,
  progress: PlayerProgress,
  opts: { frame: PostcardFrame; nickname?: string; date: Date; locale: Locale },
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = POSTCARD.width;
  canvas.height = POSTCARD.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  drawFrame(ctx, opts.frame);

  const S = POSTCARD.scale;
  const k = S / HOME_SCALE;
  const cell = TILE_PX * S;
  const roomW = HOME.width * cell;
  const roomH = (HOME.height + HOME_WALL_ROWS) * cell;
  const rx = Math.round((POSTCARD.width - roomW) / 2);
  const ry = 172;
  const bottomLeft = (x: number, y: number): { x: number; y: number } => ({ x: rx + x * cell, y: ry + (HOME_WALL_ROWS + y + 1) * cell });

  drawTexture(scene, ctx, { key: roomTexture(scene, HOME.width, HOME.height, HOME_WALL_ROWS), x: rx, y: ry, ox: 0, oy: 0, scale: S, depth: 0 });

  const sprites: Sprite[] = [];
  const [heroCell, buddyCell] = HOME.reserved;
  if (heroCell) {
    const hero = bottomLeft(heroCell.x, heroCell.y);
    // Felpudo de la puerta, como en la casa.
    ctx.fillStyle = '#9a6a3c';
    ctx.fillRect(Math.round(hero.x + 4 * k), Math.round(hero.y - 10 * k), Math.round(cell * 2 - 8 * k), Math.round(8 * k));
    ctx.strokeStyle = '#1c2430';
    ctx.lineWidth = Math.round(2 * k);
    ctx.strokeRect(Math.round(hero.x + 4 * k), Math.round(hero.y - 10 * k), Math.round(cell * 2 - 8 * k), Math.round(8 * k));
    sprites.push({ key: HERO_KEY, x: hero.x + cell / 2, y: hero.y - 2 * k, ox: 0.5, oy: 1, scale: S, depth: 10 + heroCell.y });
  }
  const chosen = progress.companion;
  let companion: string | undefined;
  if (chosen && buddyCell) {
    const stage = growthStage(growthOf(progress.collection, chosen.id));
    const key = creatureStageTexture(scene, chosen.id, stage, chosen.shiny);
    if (key) {
      const at = bottomLeft(buddyCell.x, buddyCell.y);
      // Escala entera para que el pixel art no se deforme.
      sprites.push({ key, x: at.x + cell / 2, y: at.y, ox: 0.5, oy: 1, scale: Math.round(HOME_BUDDY_SCALE[stage] * k), depth: 10 + buddyCell.y });
      companion = getCreature(chosen.id).name[opts.locale];
    }
  }
  for (const p of progress.home.placed) {
    const piece = getFurniture(p.id);
    if (!piece) continue;
    const at = bottomLeft(p.x, p.y);
    sprites.push({ key: furnitureTexture(scene, piece), x: at.x, y: at.y, ox: 0, oy: 1, scale: S, depth: piece.art === 'rug' ? 1 : 10 + p.y });
  }
  // Lo de delante tapa lo de detrás (la ordenación es estable: personas antes que muebles en la misma fila).
  for (const s of [...sprites].sort((a, b) => a.depth - b.depth)) drawTexture(scene, ctx, s);
  ctx.strokeStyle = opts.frame.outline;
  ctx.lineWidth = U;
  ctx.strokeRect(rx - U / 2, ry - U / 2, roomW + U, roomH + U);

  const text = postcardText({ locale: opts.locale, date: opts.date, nickname: opts.nickname, companion });
  ctx.fillStyle = opts.frame.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxWidth = POSTCARD.width - BAND * 2 - 80;
  centered(ctx, text.title, 116, 64, maxWidth);
  centered(ctx, text.footer, ry + roomH + 58, 52, maxWidth);
  centered(ctx, text.date, ry + roomH + 116, 36, maxWidth);
  return canvas;
}
