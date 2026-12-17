import { hex, OUTLINE, type PieceArt } from '@kalku/art';

/**
 * Dibujos de los iconos de la interfaz en pixel art (regla de Luis, 14 dic
 * 2026: nada de emoticonos, todo pixel art). Casillas de 16 × 16 con contorno
 * oscuro y luz arriba a la izquierda. Solo datos: el canvas, en `pixelIcons.ts`.
 */
export type PixelIconId = 'models' | 'skin' | 'hair' | 'clothes' | 'detail' | 'dice';

export const PIXEL_ICONS: Readonly<Record<PixelIconId, PieceArt>> = {
  // Estrella dorada.
  models: {
    rows: [
      '.......kk.......',
      '......kwyk......',
      '......kwyk......',
      '.....kwyyyk.....',
      'kkkkkkwyyyykkkkk',
      'kwwwwwyyyyyyyyyk',
      '.kwyyyyyyyyyyyk.',
      '..kyyyyyyyyyyk..',
      '...kyyyyyyyyk...',
      '...kyyyyyyyyk...',
      '..kyyyyddyyyyk..',
      '..kyyydkkdyyyk..',
      '.kyyddk..kddyyk.',
      '.kydk......kdyk.',
      '.kkk........kkk.',
      '................',
    ],
    colors: { k: OUTLINE, w: hex('#fff4b8'), y: hex('#ffd23f'), d: hex('#c9971a') },
  },
  // Una cara redonda: la piel.
  skin: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '...kkwwsssskk...',
      '..kwwsssssssdk..',
      '..kwsssssssssk..',
      '.kwssksssskssdk.',
      '.kssskssssksssk.',
      '.kssssssssssssk.',
      '.kspsssssssspsk.',
      '.ksssksssskssdk.',
      '..kssskkkksssk..',
      '..kdssssssssdk..',
      '...kkdssssdkk...',
      '.....kkkkkk.....',
      '................',
      '................',
    ],
    colors: { k: OUTLINE, w: hex('#fde7d6'), s: hex('#e8b48a'), d: hex('#c98f62'), p: hex('#f29a8a') },
  },
  // Un peine.
  hair: {
    rows: [
      '................',
      '................',
      '..kkkkkkkkkkkk..',
      '.kwwwwwwwwwwwbk.',
      '.kbbbbbbbbbbbbk.',
      '.kbbbbbbbbbbbdk.',
      '.kkkkkkkkkkkkkk.',
      '.kbkbkbkbkbkbk..',
      '.kbkbkbkbkbkbk..',
      '.kbkbkbkbkbkbk..',
      '.kdkdkdkdkdkdk..',
      '.kkkkkkkkkkkkk..',
      '................',
      '................',
      '................',
      '................',
    ],
    colors: { k: OUTLINE, w: hex('#ffc9e0'), b: hex('#ff6fa8'), d: hex('#c94a80') },
  },
  // Una camiseta.
  clothes: {
    rows: [
      '................',
      '...kkkk..kkkk...',
      '..kwwwwkkwwbbk..',
      '.kwwbbbbbbbbbbk.',
      'kwbbbbbbbbbbbbbk',
      'kbbbbbbbbbbbbbdk',
      'kkkkbbbbbbbbkkkk',
      '...kbbbbbbbbk...',
      '...kbbbbbbbbk...',
      '...kbbbbbbbbk...',
      '...kbbbbbbbbk...',
      '...kbbbbbbbdk...',
      '...kddddddddk...',
      '...kkkkkkkkkk...',
      '................',
      '................',
    ],
    colors: { k: OUTLINE, w: hex('#9fd8f0'), b: hex('#3b9ad9'), d: hex('#2a6fa8') },
  },
  // Unas gafas.
  detail: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.kkkkk....kkkkk.',
      'kcwcck....kcwcck',
      'kwccckkkkkkwccck',
      'kccccck..kccccck',
      'kcccdck..kcccdck',
      '.kkkkk....kkkkk.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    colors: { k: OUTLINE, c: hex('#bfe6ff'), w: hex('#ffffff'), d: hex('#8cc4ea') },
  },
  // Un dado.
  dice: {
    rows: [
      '................',
      '..kkkkkkkkkkkk..',
      '.kwwwwwwwwwwwwk.',
      '.kwkkwwwwwwwwsk.',
      '.kwkkwwwwwwwwsk.',
      '.kwwwwwwwwwwwsk.',
      '.kwwwwwkkwwwwsk.',
      '.kwwwwwkkwwwwsk.',
      '.kwwwwwwwwwwwsk.',
      '.kwwwwwwwwkkwsk.',
      '.kwwwwwwwwkkwsk.',
      '.kwsssssssssssk.',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
      '................',
    ],
    colors: { k: OUTLINE, w: hex('#fffaf0'), s: hex('#d8cdb8') },
  },
};

