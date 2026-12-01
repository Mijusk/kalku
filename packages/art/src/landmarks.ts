import { light, newGrid, setPx, shape, tone, type Grid } from './grid.js';
import { GOLD, MATERIAL, OUTLINE, WHITE } from './palette.js';
import { TILE_PX } from './tiles.js';

/** Grandes hitos del mapa (#120): uno por región, para orientarse de un vistazo. */
export type LandmarkKind = 'torre-reloj' | 'arbol-gigante';
export const LANDMARK_KINDS: readonly LandmarkKind[] = ['torre-reloj', 'arbol-gigante'];

/** Tamaño de cada hito en casillas: el de sus casillas `M` en la pieza del mapa. */
export const LANDMARK_TILES: Readonly<Record<LandmarkKind, { width: number; height: number }>> = {
  'torre-reloj': { width: 3, height: 5 },
  'arbol-gigante': { width: 5, height: 5 },
};

export function isLandmarkKind(id: string | undefined): id is LandmarkKind {
  return id !== undefined && (LANDMARK_KINDS as readonly string[]).includes(id);
}

/** Dibuja un gran hito, del tamaño exacto de sus casillas. Luz desde arriba a la izquierda y contorno oscuro. */
export function drawLandmark(kind: LandmarkKind): Grid {
  const size = LANDMARK_TILES[kind];
  const g = newGrid(size.width * TILE_PX, size.height * TILE_PX);
  if (kind === 'torre-reloj') drawClockTower(g);
  else drawGiantTree(g);
  return g;
}

/** Sombra en el suelo, hacia abajo a la derecha. */
function groundShadow(g: Grid, cx: number, rx: number): void {
  for (let y = g.height - 5; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      const u = (x + 0.5 - (cx + 2)) / rx;
      const v = (y + 0.5 - (g.height - 2.5)) / 2.8;
      if (u * u + v * v <= 1) setPx(g, x, y, tone(MATERIAL.hierba, 3));
    }
  }
}

/**
 * Torre del reloj de Pradera Uno (48 × 80): piedra en hiladas, tejado azul
 * en punta con veleta dorada, esfera blanca con las agujas y puerta de madera.
 */
function drawClockTower(g: Grid): void {
  const W = g.width;
  const H = g.height;
  const cx = W / 2;
  const stone = MATERIAL.piedra;
  const roof = MATERIAL.tejadoAzul;
  const wood = MATERIAL.corteza;
  const x0 = 8;
  const x1 = W - 9;
  const bodyTop = 24;
  groundShadow(g, cx, W / 2);

  // Cuerpo de piedra: hiladas de 4 px con juntas alternas, luz a la izquierda.
  shape(g, 0, 0, W, H, (x, y) => x >= x0 && x <= x1 + 1 && y >= bodyTop && y <= H - 3,
    (x, y) => {
      const row = Math.floor((y - bodyTop) / 4);
      const joint = (y - bodyTop) % 4 === 3 || (Math.floor(x) + (row % 2) * 3) % 7 === 0;
      const base = x < x0 + 6 ? 0 : x > x1 - 6 ? 2 : 1;
      return tone(stone, joint ? base + 1 : base);
    }, OUTLINE);
  // Cornisa bajo el tejado.
  shape(g, 0, 0, W, H, (x, y) => x >= x0 - 2 && x <= x1 + 3 && y >= bodyTop - 1 && y <= bodyTop + 2, (x) => tone(stone, x < cx ? 0 : 2), OUTLINE);

  // Tejado en punta (de pizarra azul) con veleta.
  const roofTop = 5;
  const roofBottom = bodyTop - 1;
  shape(g, 0, 0, W, H,
    (x, y) => {
      if (y < roofTop || y > roofBottom) return false;
      const half = 2 + ((y - roofTop) / (roofBottom - roofTop)) * (W / 2 - 4);
      return Math.abs(x - cx) <= half;
    },
    (x, y) => {
      const seam = (y - roofTop) % 3 === 2;
      const base = x < cx - 2 ? 0 : x > cx + 3 ? 2 : 1;
      return tone(roof, seam ? base + 1 : base);
    }, OUTLINE);
  for (let y = 0; y < roofTop; y++) setPx(g, Math.floor(cx), y, OUTLINE);
  for (const [dx, dy] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2]] as const) setPx(g, Math.floor(cx) + dx, dy, GOLD);

  // Esfera del reloj: blanca, con marcas de las horas y las agujas (las diez y diez).
  const clockY = 36;
  const r = 9;
  shape(g, Math.floor(cx - r - 1), clockY - r - 1, 2 * r + 2, 2 * r + 2,
    (x, y) => (x - r - 1) ** 2 + (y - r - 1) ** 2 <= (r + 1) ** 2,
    (x, y) => (x + y < 2 * r - 4 ? WHITE : tone(MATERIAL.pared, 1)), OUTLINE);
  const ccx = Math.floor(cx);
  for (const [dx, dy] of [[0, -7], [7, 0], [0, 7], [-7, 0]] as const) setPx(g, ccx + dx, clockY + dy, OUTLINE);
  // Agujas: la de las horas hacia las diez y la de los minutos hacia las dos.
  for (let i = 0; i <= 4; i++) setPx(g, ccx - Math.round(i * 0.87), clockY - Math.round(i * 0.5), OUTLINE);
  for (let i = 0; i <= 6; i++) setPx(g, ccx + Math.round(i * 0.5), clockY - Math.round(i * 0.87), OUTLINE);
  setPx(g, ccx, clockY, GOLD);

  // Ventana alargada con arco.
  shape(g, Math.floor(cx) - 3, 52, 7, 9,
    (x, y) => y >= 3 || (x - 3.5) ** 2 + (y - 3) ** 2 <= 10,
    (x, y) => (x + y < 5 ? tone(MATERIAL.agua, 0) : tone(MATERIAL.agua, 2)), OUTLINE);

  // Puerta de madera con arco y escalón.
  const doorW = 10;
  const doorX = Math.floor(cx) - doorW / 2;
  const doorY = H - 16;
  shape(g, doorX, doorY, doorW, 14,
    (x, y) => y >= 4 || ((x - doorW / 2) / (doorW / 2)) ** 2 + ((y - 4) / 4) ** 2 <= 1,
    (x, _y, px) => (px === 4 || px === 5 ? tone(wood, 1) : x < doorW / 2 ? tone(wood, 0) : tone(wood, 1)), OUTLINE);
  setPx(g, doorX + doorW - 3, doorY + 9, GOLD);
  for (let x = doorX - 2; x <= doorX + doorW + 1; x++) setPx(g, x, H - 3, tone(stone, 0));
}

/**
 * Árbol gigante del Bosque de las Decenas (80 × 80): copa redonda en varios
 * lóbulos con luz arriba a la izquierda, tronco ancho con raíces y un hueco,
 * y unas lucecitas doradas entre las hojas.
 */
function drawGiantTree(g: Grid): void {
  const W = g.width;
  const H = g.height;
  const cx = W / 2;
  const bark = MATERIAL.corteza;
  const leaf = MATERIAL.hoja;
  groundShadow(g, cx, W / 2 - 6);

  // Tronco con raíces que se abren al llegar al suelo.
  const trunkTop = 44;
  shape(g, 0, 0, W, H,
    (x, y) => {
      if (y < trunkTop || y > H - 3) return false;
      const t = (y - trunkTop) / (H - 3 - trunkTop);
      const half = 8 + Math.max(0, t - 0.6) * 30;
      return Math.abs(x - cx) <= half;
    },
    (x, y) => {
      const groove = (Math.floor(x) + Math.floor(y / 5)) % 5 === 0;
      const base = x < cx - 3 ? 0 : x > cx + 4 ? 2 : 1;
      return tone(bark, groove ? Math.min(2, base + 1) : base);
    }, OUTLINE);
  // Hueco en el tronco.
  shape(g, Math.floor(cx) - 3, 58, 7, 9, (x, y) => ((x - 3.5) / 3.5) ** 2 + ((y - 4.5) / 4.5) ** 2 <= 1, () => OUTLINE, OUTLINE);

  // Copa: lóbulos redondos, del de atrás al de delante.
  const lobes: [number, number, number][] = [
    [cx, 18, 17],
    [cx - 20, 30, 15],
    [cx + 20, 30, 15],
    [cx - 9, 40, 14],
    [cx + 10, 40, 14],
    [cx, 30, 18],
  ];
  for (const [lx, ly, r] of lobes) {
    shape(g, Math.floor(lx - r), Math.floor(ly - r), 2 * r, 2 * r,
      (x, y) => (x - r) ** 2 + (y - r) ** 2 <= r * r,
      (x, y, px, py) => tone(leaf, light((x - r) / r, (y - r) / r, px, py)), OUTLINE);
  }
  // Lucecitas doradas entre las hojas (siempre en el mismo sitio).
  for (const [x, y] of [[22, 22], [40, 12], [55, 26], [33, 36], [48, 42], [16, 36], [62, 38], [44, 28]] as const) {
    setPx(g, x, y, GOLD);
    setPx(g, x + 1, y, 0xfff3b0);
  }
}
