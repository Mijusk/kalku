import type { Locale } from '@kalku/exercises';
import { drawIcon, gridToRgba, ICON_PX, type IconId, type IconOptions } from '@kalku/art';
import { plainText, splitIconText } from '../iconText';

/**
 * Iconos en pixel art en el HTML (debate «sin emojis», 15 dic 2026). Cada
 * icono se dibuja una vez en un canvas de 12 × 12 y se guarda como imagen;
 * se escala solo por números enteros (24, 36, 48 px) para que no se emborrone.
 * Siempre `aria-hidden`: el significado lo lleva el texto o el `aria-label`.
 */
const cache = new Map<string, string>();

export type IconSize = 24 | 36 | 48;

/** La imagen del icono como `data:` PNG (vacía si no hay canvas). */
export function iconUrl(id: IconId, options: IconOptions = {}): string {
  const key = `${id}:${options.off ? 1 : 0}:${options.tint ?? ''}:${options.dir ?? ''}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = ICON_PX;
  canvas.height = ICON_PX;
  const ctx = canvas.getContext('2d');
  let url = '';
  if (ctx) {
    const g = drawIcon(id, options);
    const image = ctx.createImageData(g.width, g.height);
    image.data.set(gridToRgba(g));
    ctx.putImageData(image, 0, 0);
    url = canvas.toDataURL('image/png');
  }
  cache.set(key, url);
  return url;
}

/** El icono como `<img>` (también sale al imprimir, a diferencia de un fondo CSS). */
export function icon(id: IconId, size: IconSize = 36, options: IconOptions = {}): HTMLImageElement {
  const img = document.createElement('img');
  img.className = `px-icon px-${size}`;
  img.src = iconUrl(id, options);
  img.width = size;
  img.height = size;
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.draggable = false;
  return img;
}

/** Pone un icono delante del contenido de un elemento (un botón, una etiqueta). */
export function withIcon<T extends HTMLElement>(el: T, id: IconId, size: IconSize = 36, options: IconOptions = {}): T {
  el.prepend(icon(id, size, options));
  el.classList.add('has-icon');
  return el;
}

/**
 * Escribe en `el` un texto que puede llevar `{icon:x}`: los iconos como
 * imagen y el resto como texto. El lector de pantalla lee la frase con palabras.
 */
export function richText<T extends HTMLElement>(el: T, text: string, locale: Locale, size: IconSize = 24): T {
  const parts = splitIconText(text);
  el.replaceChildren(...parts.map((p) => ('icon' in p ? icon(p.icon, size) : document.createTextNode(p.text))));
  if (parts.some((p) => 'icon' in p)) el.setAttribute('aria-label', plainText(text, locale));
  else el.removeAttribute('aria-label');
  return el;
}
