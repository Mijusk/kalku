import { describe, expect, it } from 'vitest';
import { validatePiece } from '@kalku/art';
import { PIXEL_ICONS } from '../src/ui/pixelIconArt';

describe('iconos pixel art (sin emoticonos)', () => {
  it('cada icono es un dibujo válido de 16 × 16 con contorno', () => {
    for (const [id, art] of Object.entries(PIXEL_ICONS)) {
      expect(validatePiece(art), id).toEqual([]);
      expect(art.rows.join('').includes('k'), id).toBe(true);
    }
  });
});
