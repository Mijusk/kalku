import { drawMapSprite, drawPortrait, gridToRgba, PORTRAIT_SIZE, type Grid, type MapSpriteId, type PortraitId } from '@kalku/art';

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

/** Retrato de un personaje de la historia (16 px) en un canvas HTML: los diálogos y la cara de Uni en el botón de los comodines. */
export function portraitCanvas(id: PortraitId, className: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = PORTRAIT_SIZE;
  canvas.height = PORTRAIT_SIZE;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(PORTRAIT_SIZE, PORTRAIT_SIZE);
    image.data.set(gridToRgba(drawPortrait(id)));
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}

/** Cualquier dibujo de `@kalku/art` en un canvas HTML (la cerradura del plano, la pista que dibuja la cosa contable). */
export function gridCanvas(grid: Grid, className: string): HTMLCanvasElement {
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
