import { CREATURES } from '@kalku/content';
import {
  drawCloud,
  drawCreatureFrame,
  drawFloatingIsland,
  drawFlowers,
  drawGlyph,
  drawGrass,
  drawTallGrass,
  drawTitleLandscape,
  drawTree,
  gridToRgba,
  TILE_PX,
  titleLayout,
  type Grid,
} from '@kalku/art';
import { createRng } from '@kalku/exercises';
import { tr } from '../i18n';
import './miniatura.css';

/**
 * Miniatura que sale al compartir el enlace (WhatsApp, Telegram, correo…):
 * la portada del juego quieta, en 1200×630 (lo que piden Open Graph y
 * WhatsApp). Todo se dibuja con `@kalku/art`, igual que la pantalla de inicio,
 * a 240×126 píxeles de juego y cada uno a 5×5 en la imagen. El nombre y la
 * frase van en letra redonda, nunca en fuente pixel.
 *
 * La genera `npm run miniatura -w @kalku/game` en `public/miniatura.png`.
 */

/** Tamaño de la imagen y de cada píxel del dibujo. */
export const CARD_W = 1200;
export const CARD_H = 630;
const PX = 5;
const W = CARD_W / PX;
const H = CARD_H / PX;
/** Semilla de la portada: la miniatura se parece a lo que se ve al entrar. */
const SEED = 2027;

function toCanvas(g: Grid): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = g.width;
  c.height = g.height;
  const ctx = c.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(g.width, g.height);
    image.data.set(gridToRgba(g));
    ctx.putImageData(image, 0, 0);
  }
  return c;
}

/** El dibujo entero a tamaño de juego (240×126). */
function paintScene(): HTMLCanvasElement {
  const l = titleLayout(W, H);
  const scene = toCanvas(drawTitleLandscape(W, H, SEED));
  const ctx = scene.getContext('2d');
  if (!ctx) return scene;
  const rng = createRng(SEED);

  // Estrellas en lo alto del cielo (algunas con destello en cruz).
  for (let i = 0; i < 46; i++) {
    const x = rng.int(0, W - 1);
    const y = rng.int(0, Math.round(l.horizon * 0.42));
    ctx.fillStyle = 'rgba(255, 246, 214, 0.9)';
    ctx.fillRect(x, y, 1, 1);
    if (i % 7 === 0) {
      ctx.fillStyle = 'rgba(255, 246, 214, 0.45)';
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    }
  }
  // Nubes de atardecer, apartadas del nombre.
  const clouds: [number, number, number][] = [[8, 6, 30], [196, 12, 34], [150, 38, 24], [36, 46, 22]];
  clouds.forEach(([x, y, w], i) => ctx.drawImage(toCanvas(drawCloud(SEED + i, w)), x, y));
  // Isla flotante con su cascada, a la izquierda.
  ctx.drawImage(toCanvas(drawFloatingIsland(SEED)), 6, 18);

  // Suelo de casillas del mundo, como en la portada.
  const grass = [0, 1, 2, 3].map((i) => toCanvas(drawGrass(100 + i)));
  const flowers = [0, 1].map((i) => toCanvas(drawFlowers(120 + i)));
  const tall = [0, 1].map((i) => toCanvas(drawTallGrass(130 + i)));
  const cols = Math.ceil(W / TILE_PX);
  for (let y = l.groundTop; y < H; y += TILE_PX) {
    for (let col = 0; col < cols; col++) {
      const edge = col === 0 || col === cols - 1;
      const pool = edge ? tall : rng.chance(0.22) ? flowers : grass;
      ctx.drawImage(rng.pick(pool), col * TILE_PX, y);
    }
  }
  const tree = toCanvas(drawTree(140));
  ctx.drawImage(tree, 0, l.groundTop - TILE_PX + 4);
  ctx.drawImage(tree, W - TILE_PX, l.groundTop - TILE_PX + 2);

  // Números que suben como luciérnagas.
  const glyphColors: [number, number][] = [[0xfff3b0, 0xc26722], [0xdaf4ff, 0x3274b9], [0xffe2ee, 0xc4517e], [0xecdcff, 0x6c4caa]];
  const sparks: [string, number, number][] = [['+', 30, 74], ['3', 62, 66], ['=', 112, 70], ['7', 144, 64], ['x', 178, 74], ['5', 214, 66], ['-', 92, 80]];
  sparks.forEach(([ch, x, y], i) => {
    const [c, b] = glyphColors[i % glyphColors.length] ?? [0xffffff, 0];
    ctx.drawImage(toCanvas(drawGlyph(ch, c, b)), x, y);
  });

  // Cinco criaturas de las primeras regiones, en fila sobre la hierba.
  const ids = ['sumus-brote', 'restus-gota', 'multiplus-nieve', 'sumus-trebol', 'repartus-concha'];
  const pick = ids.map((id) => CREATURES.find((c) => c.id === id)).filter((c) => c !== undefined);
  const pool = pick.length >= 5 ? pick : CREATURES.filter((c) => !c.boss).slice(0, 5);
  const hops = [0, 5, 1, 7, 2];
  pool.forEach((creature, i) => {
    const x = Math.round(16 + ((W - 32 - 32) * i) / (pool.length - 1));
    const y = l.groundTop - 4 - (hops[i] ?? 0);
    ctx.fillStyle = 'rgba(28, 36, 48, 0.3)';
    ctx.fillRect(x + 8, l.groundTop + 25, 16, 2);
    ctx.drawImage(toCanvas(drawCreatureFrame(creature.look, i * 2)), x, y);
  });

  // Luciérnagas sueltas.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = 'rgba(255, 236, 140, 0.9)';
    ctx.fillRect(Math.round((i * 53.7) % W), Math.round(l.groundTop - 6 + ((i * 17) % (H - l.groundTop))), 1, 1);
  }
  return scene;
}

function render(): void {
  const root = document.getElementById('card');
  if (!root) return;
  const big = document.createElement('canvas');
  big.width = CARD_W;
  big.height = CARD_H;
  const ctx = big.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(paintScene(), 0, 0, CARD_W, CARD_H);
  }
  const logo = document.createElement('h1');
  logo.className = 'card-logo';
  logo.textContent = 'Kalku';
  const tagline = document.createElement('p');
  tagline.className = 'card-tagline';
  tagline.textContent = tr('titleTagline', 'es');
  const words = document.createElement('div');
  words.className = 'card-words';
  words.append(logo, tagline);
  root.append(big, words);
  root.dataset.ready = '1';
}

void document.fonts.ready.then(render);
