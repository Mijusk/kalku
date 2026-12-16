import { EMPTY, getPx, hex, light, newGrid, setPx, shape, tone, type Grid } from './grid.js';
import { FOAM, GOLD, MATERIAL, OUTLINE, WHITE } from './palette.js';
import { TILE_PX } from './tiles.js';

/** Grandes hitos del mapa (#120): uno por región, para orientarse de un vistazo. */
export type LandmarkKind = 'torre-reloj' | 'arbol-gigante' | 'piedra-tablas' | 'faro-lago' | 'balanza-mercado' | 'faro-costa' | 'veleta-cumbres';
export const LANDMARK_KINDS: readonly LandmarkKind[] = ['torre-reloj', 'arbol-gigante', 'piedra-tablas', 'faro-lago', 'balanza-mercado', 'faro-costa', 'veleta-cumbres'];

/** Tamaño de cada hito en casillas: el de sus casillas `M` en la pieza del mapa. */
export const LANDMARK_TILES: Readonly<Record<LandmarkKind, { width: number; height: number }>> = {
  'torre-reloj': { width: 3, height: 5 },
  'arbol-gigante': { width: 5, height: 5 },
  'piedra-tablas': { width: 3, height: 5 },
  'faro-lago': { width: 3, height: 5 },
  'balanza-mercado': { width: 3, height: 5 },
  'faro-costa': { width: 3, height: 5 },
  'veleta-cumbres': { width: 3, height: 5 },
};

export function isLandmarkKind(id: string | undefined): id is LandmarkKind {
  return id !== undefined && (LANDMARK_KINDS as readonly string[]).includes(id);
}

/** Arcos de campana de la torre del reloj: uno por castillo (`BELLS_TOTAL` de `@kalku/content`). */
export const BELL_SLOTS = 10;

/** Dibuja un gran hito, del tamaño exacto de sus casillas. `bells`: campanas que ya han vuelto a la torre del reloj. */
export function drawLandmark(kind: LandmarkKind, bells = 0): Grid {
  const size = LANDMARK_TILES[kind];
  const g = newGrid(size.width * TILE_PX, size.height * TILE_PX);
  if (kind === 'torre-reloj') drawClockTower(g, Math.max(0, Math.min(BELL_SLOTS, bells)));
  else if (kind === 'arbol-gigante') drawGiantTree(g);
  else if (kind === 'faro-lago') drawLighthouse(g);
  else if (kind === 'balanza-mercado') drawMarketScale(g);
  // El faro del farero Albert (Costa de los Espejos): el mismo faro, con franjas azules.
  else if (kind === 'faro-costa') drawLighthouse(g, MATERIAL.tejadoAzul);
  // La veleta de Estela (Cumbres del Viento): un mástil alto con la flecha y las cazoletas del viento.
  else if (kind === 'veleta-cumbres') drawWeathervane(g);
  else drawTableStone(g);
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
function drawClockTower(g: Grid, bells: number): void {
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

  // Galería de las campanas (hito 11): un arco por castillo. Las campanas que han vuelto, doradas.
  // Diez arcos pegados (nueve castillos y la décima, la del final): caben en el ancho de la torre.
  const slotW = 4;
  const gap = 0;
  const slotsX = Math.floor(cx) - Math.floor((BELL_SLOTS * slotW + (BELL_SLOTS - 1) * gap) / 2);
  for (let i = 0; i < BELL_SLOTS; i++) {
    const sx = slotsX + i * (slotW + gap);
    shape(g, sx, 50, slotW, 9, (x, y) => y >= 2 || (x - 2) ** 2 + (y - 2) ** 2 <= 4.5, () => tone(MATERIAL.runa, 3), OUTLINE);
    if (i >= bells) continue;
    const bell = [[2, 52], [1, 53], [2, 53], [3, 53], [1, 54], [2, 54], [3, 54], [1, 55], [2, 55], [3, 55], [2, 56]] as const;
    for (const [bx, by] of bell) setPx(g, sx + bx, by, bx === 1 && by < 55 ? WHITE : GOLD);
  }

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

/**
 * Piedra de las Tablas de los Montes (48 × 80): una losa de piedra en arco
 * con nieve encima, un «×» grabado y debajo 3 filas de 4 puntos (3 × 4 = 12,
 * la multiplicación como filas iguales), que brillan como runas.
 */
function drawTableStone(g: Grid): void {
  const W = g.width;
  const H = g.height;
  const cx = W / 2;
  const stone = MATERIAL.piedra;
  const runa = MATERIAL.runa;
  groundShadow(g, cx, W / 2 - 4);

  // Peana ancha en el suelo.
  shape(g, 0, 0, W, H, (x, y) => x >= 5 && x <= W - 5 && y >= H - 9 && y <= H - 3, (x) => tone(stone, x < cx - 6 ? 1 : x > cx + 6 ? 3 : 2), OUTLINE);

  // Losa con el arco arriba; luz a la izquierda.
  const x0 = 9;
  const x1 = W - 9;
  const top = 4;
  const r = (x1 - x0) / 2;
  shape(g, 0, 0, W, H,
    (x, y) => {
      if (x < x0 || x > x1 || y > H - 7) return false;
      if (y >= top + r) return true;
      return (x - cx) ** 2 + (y - (top + r)) ** 2 <= r * r;
    },
    (x) => tone(stone, x < x0 + 6 ? 0 : x > x1 - 6 ? 2 : 1), OUTLINE);
  // Dos grietas, siempre en el mismo sitio.
  for (const [x, y] of [[x0 + 3, 30], [x0 + 4, 31], [x0 + 4, 32], [x0 + 5, 33], [x1 - 4, 60], [x1 - 5, 61], [x1 - 5, 62], [x1 - 6, 63]] as const) {
    setPx(g, x, y, tone(stone, 3));
  }

  // Nieve en lo alto del arco, con el borde ondulado.
  for (let y = 0; y < top + 9; y++) {
    for (let x = 0; x < W; x++) {
      const c = getPx(g, x, y);
      if (c === EMPTY || c === OUTLINE) continue;
      const edge = top + 6 + (Math.floor(x / 3) % 2);
      if (y <= edge) setPx(g, x, y, x < cx ? WHITE : FOAM);
    }
  }

  // «×» grabado, de dos píxeles de grueso.
  const sx = Math.floor(cx) - 1;
  const sy = 25;
  for (let i = -4; i <= 4; i++) {
    for (const d of [0, 1]) {
      setPx(g, sx + i + d, sy + i, tone(runa, 1));
      setPx(g, sx + i + d, sy - i, tone(runa, 1));
    }
  }

  // 3 filas de 4 puntos grabados (3 × 3), con luz arriba a la izquierda y sombra abajo a la derecha.
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const x = Math.floor(cx) - 12 + col * 7;
      const y = 38 + row * 7;
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 3; dx++) setPx(g, x + dx, y + dy, tone(runa, dx + dy === 0 ? 0 : dx === 2 || dy === 2 ? 2 : 1));
      }
    }
  }
  setPx(g, Math.floor(cx) - 14, 36, GOLD);
  setPx(g, Math.floor(cx) + 13, 58, GOLD);
}

/**
 * Veleta de las Cumbres del Viento (48 × 80): una base de piedra, un mástil de
 * madera alto, la flecha dorada que señala de dónde viene el viento y, encima,
 * cuatro cazoletas que giran (el anemómetro de Estela). Luz desde arriba a la izquierda.
 */
function drawWeathervane(g: Grid): void {
  const W = g.width;
  const H = g.height;
  const cx = Math.floor(W / 2);
  const stone = MATERIAL.piedra;
  groundShadow(g, cx, W / 2 - 4);
  // Montículo de piedras de la cima (un mojón), con hierba en los bordes.
  shape(g, cx - 22, H - 34, 44, 32, (x, y) => ((x - 22) / 22) ** 2 + ((y - 32) / 32) ** 2 <= 1, (x, y) => ((x * 7 + y * 3) % 11 === 0 ? tone(stone, 0) : y > 26 && (x < 8 || x > 36) ? tone(MATERIAL.hierba, 1) : tone(stone, x < 18 ? 1 : 2)), OUTLINE);
  // Base de piedra de dos escalones.
  shape(g, cx - 12, H - 10, 24, 8, () => true, (x, y) => tone(stone, y < 2 ? 0 : x < 8 ? 1 : 2), OUTLINE);
  shape(g, cx - 8, H - 15, 16, 6, () => true, (x, y) => tone(stone, y < 2 ? 0 : x < 5 ? 1 : 2), OUTLINE);
  // Mástil.
  shape(g, cx - 3, 18, 6, H - 33, () => true, (x) => tone(MATERIAL.corteza, x < 3 ? 0 : 1), OUTLINE);
  // Banderines de colores en un cordel, del mástil al montículo (los del Observatorio).
  const flags = [MATERIAL.tejadoRojo, MATERIAL.arena, MATERIAL.agua] as const;
  for (let k = 0; k < 6; k++) {
    const side = k < 3 ? -1 : 1;
    const step = (k % 3) + 1;
    const fx = cx + side * (4 + step * 5) - 2;
    const fy = 30 + step * 9;
    const color = flags[k % flags.length] ?? MATERIAL.arena;
    shape(g, fx, fy, 5, 6, (x, y) => y <= 4 - Math.abs(x - 2) * 1.5 + 2 && y >= 0, () => tone(color, 1), OUTLINE);
  }
  // La flecha: punta a la izquierda y cola en forma de pluma a la derecha.
  shape(g, cx - 18, 22, 36, 7, (x, y) => {
    if (x < 6) return Math.abs(y - 3) <= x / 2;
    if (x > 28) return Math.abs(y - 3) <= 3 - (x - 29) / 3 || (x - 29 + y) % 3 === 0;
    return y >= 2 && y <= 4;
  }, (x, y) => (y <= 2 ? GOLD : tone(MATERIAL.arena, x < 18 ? 0 : 1)), OUTLINE);
  // Las cuatro cazoletas del anemómetro, en cruz sobre el mástil.
  for (const [dx, dy] of [[-10, 0], [10, 0], [-5, -5], [5, -5]] as const) {
    shape(g, cx + dx - 3, 8 + dy + 3, 6, 5, (x, y) => (x - 2.5) ** 2 + (y * 1.3) ** 2 <= 9, (x) => (x < 3 ? WHITE : tone(MATERIAL.pared, 1)), OUTLINE);
  }
  for (let x = cx - 8; x <= cx + 8; x++) setPx(g, x, 13, OUTLINE);
}

/**
 * Faro del Lago del Reparto (48 × 80): torre redonda que se estrecha hacia
 * arriba, con franjas rojas y blancas, balcón, linterna dorada con su luz y
 * cúpula roja. Abajo, rocas de la orilla. Luz desde arriba a la izquierda.
 */
function drawLighthouse(g: Grid, bands = MATERIAL.tejadoRojo): void {
  const W = g.width;
  const H = g.height;
  const cx = W / 2;
  const stone = MATERIAL.piedra;
  const red = bands;
  groundShadow(g, cx, W / 2 - 2);

  // Rocas de la orilla, a los dos lados de la base.
  for (const [rx, ry, rr] of [[9, H - 8, 6], [W - 10, H - 7, 5]] as const) {
    shape(g, rx - rr - 1, ry - rr - 1, 2 * rr + 2, 2 * rr + 2,
      (x, y) => (x - rr - 1) ** 2 + ((y - rr - 1) * 1.4) ** 2 <= rr * rr && y <= rr + 2,
      (x, y) => tone(stone, x + y < rr + 2 ? 1 : 2), OUTLINE);
  }

  // Torre: se estrecha hacia arriba; franjas de 8 px, rojas y blancas.
  const top = 26;
  const bottom = H - 4;
  const halfAt = (y: number): number => 7 + ((y - top) / (bottom - top)) * 5;
  shape(g, 0, 0, W, H,
    (x, y) => y >= top && y <= bottom && Math.abs(x + 0.5 - cx) <= halfAt(y),
    (x, y) => {
      const u = (x + 0.5 - cx) / halfAt(y);
      const band = Math.floor((y - top) / 8) % 2 === 0;
      const shade = u < -0.45 ? 0 : u > 0.45 ? 2 : 1;
      return band ? tone(red, shade) : shade === 0 ? WHITE : tone(MATERIAL.pared, shade - 1);
    }, OUTLINE);

  // Puerta en la base y una ventanita.
  shape(g, Math.floor(cx) - 3, bottom - 10, 7, 10, (x, y) => y >= 3 || (x - 3) ** 2 + (y - 3) ** 2 <= 10, (x) => tone(MATERIAL.corteza, x < 3 ? 0 : 1), OUTLINE);
  shape(g, Math.floor(cx) - 2, top + 18, 5, 6, () => true, (x, y) => (x + y < 3 ? tone(MATERIAL.agua, 0) : tone(MATERIAL.agua, 2)), OUTLINE);

  // Balcón.
  shape(g, 0, 0, W, H, (x, y) => y >= top - 3 && y <= top && Math.abs(x + 0.5 - cx) <= 11, (x) => tone(stone, x < cx ? 0 : 2), OUTLINE);
  // Linterna: cristal dorado con la luz encendida.
  shape(g, 0, 0, W, H, (x, y) => y >= top - 13 && y <= top - 4 && Math.abs(x + 0.5 - cx) <= 6,
    (x, y) => ((x + y) % 5 === 0 ? WHITE : y < top - 9 ? GOLD : tone(MATERIAL.arena, 0)), OUTLINE);
  // Cúpula roja con la bolita de arriba.
  shape(g, 0, 0, W, H,
    (x, y) => y >= top - 21 && y <= top - 14 && (x + 0.5 - cx) ** 2 + ((y - (top - 14)) * 1.1) ** 2 <= 64,
    (x, y) => tone(red, x < cx - 2 ? 0 : x > cx + 3 ? 2 : 1), OUTLINE);
  for (let y = 0; y < 3; y++) setPx(g, Math.floor(cx), top - 22 - y, OUTLINE);
  setPx(g, Math.floor(cx), top - 25, GOLD);

  // Rayos de luz a los lados de la linterna.
  for (let i = 0; i < 6; i++) {
    setPx(g, Math.floor(cx) - 8 - i, top - 9 - Math.floor(i / 2), tone(MATERIAL.arena, 0));
    setPx(g, Math.floor(cx) + 8 + i, top - 9 - Math.floor(i / 2), tone(MATERIAL.arena, 0));
  }
}

/**
 * Gran hito del Valle del Mercado (48 × 80): la balanza grande de la plaza.
 * Un poste de madera sobre una base de piedra, el brazo de latón arriba y un
 * plato colgando de cada punta, con fruta en uno y una pesa en el otro: en
 * equilibrio.
 */
function drawMarketScale(g: Grid): void {
  const W = g.width;
  const H = g.height;
  const cx = W / 2;
  const wood = MATERIAL.corteza;
  const stone = MATERIAL.piedra;
  const brass = ['#ffe08a', '#e0b84a', '#b88a2a', '#7a5a1a'].map(hex);
  groundShadow(g, cx, W / 2 - 4);
  // El toldo de rayas de la plaza, arriba, que da sombra a la balanza.
  shape(g, 0, 0, W, 12, (x, y) => y >= 2 && Math.abs(x + 0.5 - cx) <= 8 + y * 1.4, (x, y) => (Math.floor(x / 4) % 2 === 0 ? tone(MATERIAL.tejadoRojo, y < 5 ? 0 : 1) : y < 5 ? WHITE : tone(MATERIAL.pared, 0)), OUTLINE);
  // Sacos de grano a los lados de la base.
  for (const sx of [1, W - 14]) shape(g, sx, H - 22, 13, 18, (x, y) => Math.hypot((x - 6) / 6.5, (y - 10) / 9) <= 1, (x) => tone(MATERIAL.arena, x < 6 ? 0 : 1), OUTLINE);
  // Base de piedra.
  shape(g, Math.floor(cx) - 12, H - 14, 24, 11, () => true, (x, y) => tone(stone, y < 2 ? 0 : x < 6 ? 0 : x > 14 ? 2 : 1), OUTLINE);
  // El poste.
  shape(g, Math.floor(cx) - 4, 18, 8, H - 30, () => true, (x) => tone(wood, x < 2 ? 0 : x > 3 ? 2 : 1), OUTLINE);
  // El brazo y el fiel.
  const beam = 16;
  shape(g, 2, beam, W - 4, 4, () => true, (_x, y) => tone(brass, y < 1 ? 0 : 2), OUTLINE);
  shape(g, Math.floor(cx) - 2, beam - 8, 5, 8, (x, y) => Math.abs(x - 2) <= y / 3 + 0.5, () => GOLD, OUTLINE);
  // Cadenas y platos.
  for (const px of [6, W - 7]) {
    for (let y = beam + 4; y < beam + 20; y++) if (y % 2 === 0) setPx(g, px, y, OUTLINE);
    shape(g, px - 6, beam + 20, 13, 5, (x, y) => y <= 1 || Math.abs(x - 6) <= 6 - (y - 1) * 1.6, (x) => tone(brass, x < 5 ? 0 : 1), OUTLINE);
  }
  // En el plato de la izquierda, tres manzanas; en el de la derecha, la pesa.
  for (const ax of [1, 5, 9]) shape(g, ax - 1, beam + 16, 4, 4, (x, y) => Math.hypot(x - 1.5, y - 1.5) <= 1.9, (x) => tone(MATERIAL.tejadoRojo, x < 2 ? 0 : 1), OUTLINE);
  shape(g, W - 11, beam + 14, 8, 6, (x, y) => y >= 2 || Math.abs(x - 3.5) <= 1, (x) => tone(MATERIAL.piedra, x < 3 ? 0 : 2), OUTLINE);
}
