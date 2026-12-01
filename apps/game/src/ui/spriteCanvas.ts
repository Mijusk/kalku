import { drawMapSprite, gridToRgba, type MapSpriteId } from '@kalku/art';

/** Dibujo de un personaje del mapa en un canvas HTML (pixel art escalado por CSS). */
export function spriteCanvas(id: MapSpriteId, className: string): HTMLCanvasElement {
  const grid = drawMapSprite(id);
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
