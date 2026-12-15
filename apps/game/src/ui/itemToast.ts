import { cropGrid, drawBike, drawCharacter, drawFurniture, drawShoe, drawTool, gridToRgba, type Grid, type ToolArt } from '@kalku/art';
import { bestGear, liftPose, type FurniturePiece, type GearItem, type OutfitPiece } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr, trf, type StringKey } from '../i18n';
import type { NewItem } from '../items';
import { loadProgress, type PlayerProgress } from '../progress';
import { speak } from '../speech';
import { reducedMotion } from './fx';
import './items.css';
import { voiceOn } from '../ownPace';

/**
 * «¡Has conseguido…!»: cada vez que el niño consigue un objeto (ropa, un
 * mueble, bambas, la bici, una herramienta de la historia), la pantalla se
 * oscurece un momento, el personaje levanta el objeto por encima de la
 * cabeza y sale su nombre en letra clara. Se quita solo en un par de
 * segundos o al tocar. Si llegan varios, salen uno detrás de otro.
 */

/** Cuánto se queda cada objeto (se puede quitar antes tocando). */
const SHOW_MS = 2200;
/** Lo que tarda en irse (fundido). */
const LEAVE_MS = 220;
/** Si hay un «¡Subes de nivel!» en pantalla, se espera a que se vaya (como mucho esto). */
const WAIT_LEVEL_UP_MS = 2600;

/** Un objeto conseguido, listo para enseñarlo. */
export interface GotItem {
  readonly name: { readonly es: string; readonly ca: string };
  /** El objeto solo, recortado. */
  readonly art: Grid;
  /** Qué hacer con él, en una frase corta («Póntelo en el Armario»). */
  readonly hint?: StringKey;
  /** O lo que hace, con sus palabras (los artilugios): va en vez de `hint`. */
  readonly line?: { readonly es: string; readonly ca: string };
  /** Otro título en vez de «Has conseguido» (el compañero que crece, #177); entonces el nombre va tal cual. */
  readonly title?: { readonly es: string; readonly ca: string };
  /** Cuánto se queda (sin dato, lo de siempre). */
  readonly ms?: number;
}

/** Una pieza de ropa: se dibuja suelta, sin el personaje. */
export function gotPiece(piece: OutfitPiece, hint: StringKey = 'wardrobeTry'): GotItem {
  return { name: piece.name, art: cropGrid(drawCharacter([piece.art], 0)), hint };
}

/** Un mueble para la casa. */
export function gotFurniture(piece: FurniturePiece): GotItem {
  return { name: piece.name, art: drawFurniture(piece.art, piece.color, piece.width), hint: 'homeTry' };
}

/** Bambas o bici de la tienda. */
export function gotGear(item: GearItem): GotItem {
  if (item.bike) return { name: item.name, art: cropGrid(drawBike(item.bike, 0)), hint: 'itemGotRide' };
  const c = item.feet?.colors ?? {};
  return { name: item.name, art: drawShoe(c.b ?? 0x2f5fd0, c.l ?? 0xffffff, c.w), hint: 'itemGotFaster' };
}

const TOOL_NAMES: Readonly<Record<ToolArt, StringKey>> = { boots: 'gearBoots', basket: 'toolBasket', plank: 'toolPlank', trufa: 'toolTrufa', block: 'toolBlock', rope: 'toolRope', split: 'toolSplit', scale: 'toolScale', shapes: 'toolShapes', wind: 'toolWind' };
const TOOL_HINTS: Readonly<Record<ToolArt, StringKey>> = {
  boots: 'itemGotBootsHint',
  split: 'itemGotSplitHint',
  scale: 'itemGotScaleHint',
  shapes: 'itemGotShapesHint',
  wind: 'itemGotWindHint',
  basket: 'itemGotBasketHint',
  plank: 'itemGotPlankHint',
  trufa: 'itemGotTrufaHint',
  block: 'itemGotBlockHint',
  rope: 'itemGotRopeHint',
};

/** Una herramienta de la historia (los poderes de los sellos de los castillos y Trufa). */
export function gotTool(tool: ToolArt): GotItem {
  const key = TOOL_NAMES[tool];
  return { name: { es: tr(key, 'es'), ca: tr(key, 'ca') }, art: drawTool(tool), hint: TOOL_HINTS[tool] };
}

/** Ropa o mueble de `earnedSince`. */
export function gotNewItem(item: NewItem): GotItem {
  return 'layer' in item ? gotPiece(item) : gotFurniture(item);
}

/** Una rejilla como canvas, con su tamaño en píxeles del dibujo en variables CSS (se escala en pixel art). */
function artCanvas(grid: Grid, className: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = grid.width;
  canvas.height = grid.height;
  canvas.style.setProperty('--w', String(grid.width));
  canvas.style.setProperty('--h', String(grid.height));
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(grid.width, grid.height);
    image.data.set(gridToRgba(grid));
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}

/**
 * Tamaño del píxel del objeto respecto al del personaje: lo pequeño (un
 * sombrero) va igual de grande que el personaje, y lo muy pequeño (unas
 * gafas), un poco más grande para que se vea; lo grande (una bici, un
 * mueble de dos casillas), más pequeño para que quepa encima de la cabeza.
 */
export function itemPixelRatio(grid: Grid): number {
  const side = Math.max(grid.width, grid.height);
  if (side <= 8) return 1.5;
  return side <= 16 ? 1 : Math.round((16 / side) * 100) / 100;
}

const queue: GotItem[] = [];
let running: Promise<void> | undefined;

/**
 * Enseña uno o varios objetos conseguidos, uno detrás de otro (sin pisar a
 * los que ya esperan). La promesa se cumple cuando ya no queda ninguno en
 * pantalla, por si hay que esperar (un diálogo de después).
 */
export function showItemGet(items: readonly GotItem[]): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  queue.push(...items);
  if (queue.length === 0 && !running) return Promise.resolve();
  running ??= run().finally(() => {
    running = undefined;
  });
  return running;
}

/** Ropa y muebles recién ganados (al subir de nivel, con una gema, un tesoro…). `progress` se acepta por compatibilidad. */
export function showNewItems(pieces: readonly NewItem[], _progress?: PlayerProgress): void {
  void showItemGet(pieces.map(gotNewItem));
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function run(): Promise<void> {
  for (let waited = 0; document.querySelector('.levelup') && waited < WAIT_LEVEL_UP_MS; waited += 200) await wait(200);
  let item = queue.shift();
  while (item) {
    await present(item);
    item = queue.shift();
  }
}

/** Un objeto en pantalla: se resuelve cuando se ha ido. */
function present(item: GotItem): Promise<void> {
  const progress = loadProgress();
  const locale: Locale = progress.locale;
  const still = reducedMotion();

  const root = document.createElement('div');
  root.className = still ? 'item-get is-still' : 'item-get';
  root.setAttribute('role', 'status');
  root.setAttribute('aria-live', 'polite');

  const stage = document.createElement('div');
  stage.className = 'item-get-stage';
  const glow = document.createElement('div');
  glow.className = 'item-get-glow';
  glow.setAttribute('aria-hidden', 'true');
  const object = artCanvas(item.art, 'item-get-object');
  object.style.setProperty('--ratio', String(itemPixelRatio(item.art)));
  const shoes = bestGear(progress.gear, 'shoes')?.feet;
  const hero = artCanvas(drawCharacter([...liftPose(progress.outfit), ...(shoes ? [shoes] : [])], 0), 'item-get-hero');
  const held = document.createElement('div');
  held.className = 'item-get-held';
  held.append(glow, object);
  stage.append(held, hero);

  const card = document.createElement('div');
  card.className = 'item-get-card';
  const title = document.createElement('p');
  title.className = 'item-get-title';
  title.textContent = item.title ? item.title[locale] : tr('itemGotTitle', locale);
  const name = document.createElement('p');
  name.className = 'item-get-name';
  name.textContent = item.title ? item.name[locale] : trf('itemGotName', locale, { item: item.name[locale] });
  card.append(title, name);
  const hintText = item.line ? item.line[locale] : item.hint ? tr(item.hint, locale) : undefined;
  if (hintText) {
    const hint = document.createElement('p');
    hint.className = 'item-get-hint';
    hint.textContent = hintText;
    card.append(hint);
  }
  const skip = document.createElement('p');
  skip.className = 'item-get-skip';
  skip.textContent = tr('itemGotTap', locale);
  card.append(skip);

  root.append(stage, card);
  document.body.append(root);
  sfx('itemGet');
  if (voiceOn(progress)) speak(`${item.title ? item.title[locale] : tr('itemGotTitle', locale)} ${item.name[locale]}`, locale);

  return new Promise((resolve) => {
    let gone = false;
    const leave = (): void => {
      if (gone) return;
      gone = true;
      clearTimeout(timer);
      root.classList.add('is-leaving');
      setTimeout(
        () => {
          root.remove();
          resolve();
        },
        still ? 0 : LEAVE_MS,
      );
    };
    const timer = setTimeout(leave, item.ms ?? SHOW_MS);
    // Tocar en cualquier sitio lo quita antes; el toque no llega al juego de debajo.
    root.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      leave();
    });
  });
}
