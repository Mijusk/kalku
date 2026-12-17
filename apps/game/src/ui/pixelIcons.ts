import { drawCharacter } from '@kalku/art';
import { gridCanvas } from '../items';
import { PIXEL_ICONS, type PixelIconId } from './pixelIconArt';

export type { PixelIconId } from './pixelIconArt';

/**
 * Iconos de la interfaz en pixel art (nada de emoticonos), como canvas de
 * 16 px con la clase `pixel-icon`; el CSS los agranda sin suavizar.
 */
export function pixelIcon(id: PixelIconId, className = ''): HTMLCanvasElement {
  return gridCanvas(drawCharacter([PIXEL_ICONS[id]], 0), `pixel-icon ${className}`.trim());
}
