import type { Locale } from '@kalku/exercises';
import { cropGrid, drawBike, drawGadget, drawIcon, drawPortrait, drawSecretAnimal, drawShoe, drawUniMood, gridToRgba, type Grid, type IconId, type IconOptions, type PortraitId, type SecretAnimalId, type UniMood } from '@kalku/art';
import { plainText, splitIconText, stripIconMarks } from '../iconText';

/**
 * Iconos en pixel art en el HTML (debate «sin emojis», 15 dic 2026). Cada
 * icono se dibuja una vez en un canvas de 12 × 12 y se guarda como imagen;
 * se escala solo por números enteros (24, 36, 48 px) para que no se emborrone.
 * Siempre `aria-hidden`: el significado lo lleva el texto o el `aria-label`.
 */
const cache = new Map<string, { url: string; w: number; h: number }>();

export type IconSize = 24 | 36 | 48 | 64;

/**
 * Algo que se pinta como icono: uno de los iconos de `@kalku/art`, con variante si
 * hace falta, el dibujo de un artilugio, un retrato (Uni), una cara de Uni,
 * un animal secreto del login o cualquier dibujo con nombre (`art` es la clave
 * de la caché: el mismo nombre, el mismo dibujo). Nunca un emoji.
 */
export type Glyph =
  | IconId
  | ({ icon: IconId } & IconOptions)
  | { gadget: string }
  | { portrait: PortraitId }
  | { uni: UniMood }
  | { animal: SecretAnimalId }
  | { art: string; draw: () => Grid };

function glyphKey(g: Glyph): string {
  if (typeof g === 'string') return g;
  if ('art' in g) return `art:${g.art}`;
  return JSON.stringify(g);
}

function glyphGrid(g: Glyph): Grid {
  if (typeof g === 'string') return drawIcon(g);
  if ('icon' in g) return drawIcon(g.icon, g);
  if ('gadget' in g) return drawGadget(g.gadget);
  if ('uni' in g) return drawUniMood(g.uni);
  if ('animal' in g) return drawSecretAnimal(g.animal);
  if ('art' in g) return g.draw();
  return drawPortrait(g.portrait);
}

function gridUrl(grid: Grid): string {
  const canvas = document.createElement('canvas');
  canvas.width = grid.width;
  canvas.height = grid.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const image = ctx.createImageData(grid.width, grid.height);
  image.data.set(gridToRgba(grid));
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

/** La imagen como `data:` PNG (vacía si no hay canvas) y su tamaño en píxeles de dibujo. */
function glyphImage(g: Glyph): { url: string; w: number; h: number } {
  const key = glyphKey(g);
  const hit = cache.get(key);
  if (hit) return hit;
  const grid = glyphGrid(g);
  const out = { url: gridUrl(grid), w: grid.width, h: grid.height };
  cache.set(key, out);
  return out;
}

/** Cualquier `Glyph` como `data:` PNG y su tamaño en píxeles de dibujo (para escalarlo a mano, como el joystick). */
export function glyphSource(g: Glyph): { url: string; w: number; h: number } {
  return glyphImage(g);
}

/** La imagen del icono como `data:` PNG (vacía si no hay canvas). */
export function iconUrl(id: IconId, options: IconOptions = {}): string {
  return glyphImage({ icon: id, ...options }).url;
}

/**
 * Cualquier `Glyph` como `<img>` (también sale al imprimir). Se escala por un
 * número entero que quepa en `size`, para que los píxeles no se emborronen.
 */
export function glyph(g: Glyph, size: IconSize = 36): HTMLImageElement {
  const { url, w, h } = glyphImage(g);
  const scale = Math.max(1, Math.floor(size / Math.max(w, h)));
  const img = document.createElement('img');
  img.className = `px-icon px-${size}`;
  img.src = url;
  img.width = w * scale;
  img.height = h * scale;
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.draggable = false;
  return img;
}

/** El icono como `<img>` (también sale al imprimir, a diferencia de un fondo CSS). */
export function icon(id: IconId, size: IconSize = 36, options: IconOptions = {}): HTMLImageElement {
  return glyph({ icon: id, ...options }, size);
}

/** Una fila de puntos o corazones: `on` llenos y el resto gastados. */
export function pips(id: IconId, on: number, total: number, size: IconSize = 24): HTMLImageElement[] {
  return Array.from({ length: Math.max(0, total) }, (_, i) => icon(id, size, i < on ? {} : { off: true }));
}

/** Pone un icono delante del contenido de un elemento (un botón, una etiqueta). */
export function withIcon<T extends HTMLElement>(el: T, g: Glyph, size: IconSize = 36): T {
  el.prepend(glyph(g, size));
  el.classList.add('has-icon');
  return el;
}

/**
 * Escribe en `el` un texto que puede llevar `{icon:x}`: los iconos como
 * imagen y el resto como texto. El lector de pantalla lee la frase con palabras.
 */
export function richText<T extends HTMLElement>(el: T, text: string, locale: Locale, size: IconSize = 24): T {
  const parts = splitIconText(text);
  el.replaceChildren(...parts.map((p) => ('icon' in p ? icon(p.icon, size, p.off ? { off: true } : {}) : document.createTextNode(p.text))));
  if (parts.some((p) => 'icon' in p)) el.setAttribute('aria-label', plainText(text, locale));
  else el.removeAttribute('aria-label');
  return el;
}

/** Botón que solo lleva un icono: el `aria-label` dice qué hace (teclado, altavoz, cerrar). */
export function iconButton(g: Glyph, className: string, onClick: () => void, ariaLabel: string, size: IconSize = 36): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = `${className} icon-only`;
  node.setAttribute('aria-label', ariaLabel);
  node.title = ariaLabel;
  node.append(glyph(g, size));
  node.addEventListener('click', onClick);
  return node;
}

/** Teclas del teclado numérico en pantalla: las cifras con letra clara, borrar y comprobar con icono. */
export function keypadKeys(type: (digit: string) => void, erase: () => void, ok: () => void, labels: { erase: string; ok: string }): HTMLButtonElement[] {
  const keys: HTMLButtonElement[] = [];
  for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'erase', '0', 'ok']) {
    if (key === 'erase') keys.push(iconButton('erase', 'key', erase, labels.erase));
    else if (key === 'ok') keys.push(iconButton('check', 'key key-ok', ok, labels.ok));
    else {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'key';
      b.textContent = key;
      b.addEventListener('click', () => type(key));
      keys.push(b);
    }
  }
  return keys;
}

/** El `<img>` de un `Glyph` como texto HTML (para los marcadores que se pintan con `innerHTML`). */
export function glyphHtml(g: Glyph, size: IconSize = 24): string {
  return glyph(g, size).outerHTML;
}

/** El `<img>` de un icono como texto HTML. */
export function iconHtml(id: IconId, options: IconOptions = {}, size: IconSize = 24): string {
  return glyphHtml({ icon: id, ...options }, size);
}

/** Corazones en pixel art: llenos los que quedan y grises los gastados (con las clases de siempre para las animaciones). */
export function heartRow(on: number, total: number, size: IconSize = 24): HTMLImageElement[] {
  return Array.from({ length: Math.max(0, total) }, (_, i) => {
    const img = icon('heart', size, i < on ? {} : { off: true });
    img.classList.add('heart');
    if (i >= on) img.classList.add('heart-lost');
    return img;
  });
}

/** Los nodos de un texto con marcas `{icon:x}`: texto e iconos, en orden. */
export function richNodes(text: string, size: IconSize = 24): Node[] {
  return splitIconText(text).map((p) => ('icon' in p ? icon(p.icon, size, p.off ? { off: true } : {}) : document.createTextNode(p.text)));
}

/** Como `richText`, sin idioma: el `aria-label` es la frase sin los iconos. */
export function richTextPlain<T extends HTMLElement>(el: T, text: string, size: IconSize = 24): T {
  const nodes = richNodes(text, size);
  el.replaceChildren(...nodes);
  if (nodes.some((n) => n instanceof HTMLImageElement)) el.setAttribute('aria-label', stripIconMarks(text));
  return el;
}

/** Las bambas de la tienda como icono (el botón de correr y el hueco de las bambas). */
export const SHOE_GLYPH: Glyph = { art: 'shoe', draw: () => drawShoe(0x2f5fd0, 0xffffff) };

/** La bici como icono (el botón de la bici): cuadro azul, sin óxido. */
export const BIKE_GLYPH: Glyph = { art: 'bike', draw: () => cropGrid(drawBike({ frame: '#3b6fb6', rim: '#e6edf3' }, 0)) };
