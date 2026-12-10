import { drawScholarCard, drawScholarPortrait, gridToRgba, type Grid, type ScholarId } from '@kalku/art';

/** Una rejilla de píxeles en un canvas HTML (pixel art escalado por CSS). */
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

/** El retrato de una sabia o un sabio (16 px): diálogos, plano del castillo y trono. */
export function scholarPortraitCanvas(id: ScholarId, className: string): HTMLCanvasElement {
  return gridCanvas(drawScholarPortrait(id), className);
}

/** Su cromo del álbum (24×40): en color si ya la conoce; si no, en silueta. */
export function scholarCardCanvas(id: ScholarId, met: boolean, className: string): HTMLCanvasElement {
  return gridCanvas(drawScholarCard(id, met), className);
}
