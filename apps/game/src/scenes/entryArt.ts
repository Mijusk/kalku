import Phaser from 'phaser';

/**
 * Dibujos del primer minuto y del entrenamiento (debate de la entrada, 13 dic
 * 2026), por código y con las reglas de estilo: contorno oscuro y luz desde
 * arriba a la izquierda. La tapa de olla azul de la abuela Tecla es una sola
 * pieza: la misma en el duelo, en su vuelo y en el entrenamiento.
 */

export const ENTRY_TEXTURES = { bell: 'entry-bell', lid: 'entry-lid' } as const;

const INK = 0x1d1a2b;
const LID = { base: 0x3b7dd8, light: 0x8cc0ff, dark: 0x24539a, grey: 0x9aa0ad, greyLight: 0xc9ced8, greyDark: 0x6c7280 } as const;

/** Crea las texturas si aún no existen: una campana de 12 × 12 y la tapa de 16 × 16. */
export function ensureEntryTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(ENTRY_TEXTURES.bell)) {
    const g = scene.make.graphics({}, false);
    g.fillStyle(INK).fillRect(4, 0, 4, 2).fillRect(2, 2, 8, 2).fillRect(1, 4, 10, 5).fillRect(0, 9, 12, 2).fillRect(5, 11, 2, 1);
    g.fillStyle(0xf2b632).fillRect(5, 1, 2, 1).fillRect(3, 3, 6, 1).fillRect(2, 4, 8, 5).fillRect(1, 9, 10, 1);
    g.fillStyle(0xffe08a).fillRect(3, 4, 2, 4);
    g.fillStyle(0xc0841c).fillRect(8, 5, 2, 4);
    g.generateTexture(ENTRY_TEXTURES.bell, 12, 12);
    g.destroy();
  }
  if (!scene.textures.exists(ENTRY_TEXTURES.lid)) {
    const g = scene.make.graphics({}, false);
    paintLid(g, 8, 8, 8, 1, 1);
    g.generateTexture(ENTRY_TEXTURES.lid, 16, 16);
    g.destroy();
  }
}

/**
 * Pinta la tapa (vista de frente) con `painted` de `total` gajos en azul y el
 * resto en gris, empezando arriba y en el sentido del reloj. En el
 * entrenamiento cada cuenta hecha pinta un gajo (acierte o no).
 */
export function paintLid(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, painted: number, total: number): void {
  g.fillStyle(INK).fillCircle(x, y, r);
  const inner = r - Math.max(1, r / 8);
  const step = (Math.PI * 2) / Math.max(1, total);
  for (let i = 0; i < total; i++) {
    const blue = i < painted;
    g.fillStyle(blue ? LID.base : LID.grey);
    g.slice(x, y, inner, -Math.PI / 2 + i * step, -Math.PI / 2 + (i + 1) * step, false).fillPath();
  }
  // Luz arriba a la izquierda y sombra abajo a la derecha, del color de lo que haya debajo.
  const lit = painted > 0;
  g.fillStyle(lit ? LID.light : LID.greyLight, 0.9).fillCircle(x - inner * 0.35, y - inner * 0.35, inner * 0.28);
  g.fillStyle(painted >= total ? LID.dark : LID.greyDark, 0.6).slice(x, y, inner, Math.PI * 0.05, Math.PI * 0.45, false).fillPath();
  // El asa y la abolladura.
  g.fillStyle(INK).fillRect(x - r * 0.3, y - r * 0.12, r * 0.6, Math.max(1, r * 0.24));
  if (total > 1) {
    g.lineStyle(Math.max(1, r / 16), INK, 0.7);
    for (let i = 0; i < total; i++) {
      const a = -Math.PI / 2 + i * step;
      g.lineBetween(x, y, x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    }
  }
}
