import { EMPTY, getPx, hex, light, newGrid, setPx, shape, tone, type Grid, type Ramp } from './grid.js';
import { CREATURE_RAMPS, GOLD, MATERIAL, OUTLINE, WHITE } from './palette.js';

/**
 * El Desván de Tecla: la buhardilla (tablas, vigas y una ventana redonda con
 * el atardecer), los tres trastos que esconden un juego (con su sábana o sin
 * ella) y los fantasmas de El Número Fantasma. Mismas reglas que el resto:
 * luz desde arriba a la izquierda, contorno oscuro y pocos tonos.
 */
export type AtticThing = 'ghost' | 'path' | 'eye';
export const ATTIC_THINGS: readonly AtticThing[] = ['ghost', 'path', 'eye'];

const WALL: Ramp = [hex('#8a6a4c'), hex('#7a5c42'), hex('#6b5039'), hex('#5b4330')];
const FLOOR: Ramp = [hex('#b88a5a'), hex('#a87b4e'), hex('#946a42'), hex('#7f5a37')];
const BEAM: Ramp = [hex('#6e4d33'), hex('#5d402a'), hex('#4c3422'), hex('#3d2a1c')];
const SKY: Ramp = [hex('#ffd9a0'), hex('#ffb98a'), hex('#e58f9a'), hex('#9a7bb8')];
const SHEET: Ramp = [hex('#fbf7ec'), hex('#e9e3d3'), hex('#cfc8b6'), hex('#aea795')];
const GHOST: Ramp = [WHITE, hex('#e8f1ff'), hex('#c6d6f2'), hex('#9fb3dc')];

/** Fila donde empieza el suelo en una buhardilla de `height` píxeles de alto. */
export function atticFloorY(height: number): number {
  return height - Math.max(22, Math.round(height * 0.24));
}

/** La buhardilla vacía, del tamaño que haga falta para llenar su hueco. */
export function drawAtticRoom(width: number, height: number): Grid {
  const g = newGrid(width, height);
  const floor = atticFloorY(height);
  const middle = Math.floor(width / 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (y >= floor) {
        // Suelo: tablones a lo ancho, con las juntas cambiadas de sitio en cada fila.
        const row = Math.floor((y - floor) / 6);
        const joint = (x + row * 23) % 46 === 0;
        const line = (y - floor) % 6 === 5;
        setPx(g, x, y, tone(FLOOR, line || joint ? 3 : (y - floor) % 6 === 0 ? 0 : (x * 7 + row * 13) % 31 === 0 ? 2 : 1));
      } else {
        // Pared: tablas de pie, con alguna veta.
        const board = x % 12;
        setPx(g, x, y, tone(WALL, board === 11 ? 3 : board === 0 ? 1 : (x * 5 + y * 3) % 47 === 0 ? 3 : 2));
      }
    }
  }
  // Rodapié y su sombra en el suelo.
  for (let x = 0; x < width; x++) {
    setPx(g, x, floor - 2, tone(BEAM, 0));
    setPx(g, x, floor - 1, tone(BEAM, 2));
    setPx(g, x, floor, tone(FLOOR, 3));
  }
  drawWindow(g, middle, Math.max(17, Math.round(floor * 0.36)), Math.min(13, Math.max(9, Math.round(floor * 0.2))));
  // El tejado: dos vigas que bajan hacia los lados y, por encima, sombra.
  const slope = Math.min(0.62, (floor * 0.62) / Math.max(1, middle));
  for (let x = 0; x < width; x++) {
    const edge = Math.round(Math.abs(x - middle) * slope) - 6;
    for (let y = 0; y <= edge + 6 && y < floor - 2; y++) {
      if (y < edge) setPx(g, x, y, tone(BEAM, 3));
      else if (y === edge || y === edge + 6) setPx(g, x, y, OUTLINE);
      else setPx(g, x, y, tone(BEAM, y === edge + 1 ? 0 : y > edge + 4 ? 2 : 1));
    }
  }
  drawCobweb(g, 1, Math.min(floor - 16, Math.round(middle * slope) + 2));
  return g;
}

/** Ventana redonda con el cielo del atardecer y su cruz de madera. */
function drawWindow(g: Grid, cx: number, cy: number, r: number): void {
  const size = r * 2 + 4;
  shape(g, cx - r - 2, cy - r - 2, size, size, (x, y) => (x - r - 2) ** 2 + (y - r - 2) ** 2 <= (r + 2) ** 2, () => tone(BEAM, 0), OUTLINE);
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r) continue;
      const band = Math.floor(((y + r) / (2 * r + 1)) * 4 + ((x + y) % 2 === 0 ? 0.18 : -0.18));
      const sky = tone(SKY, 3 - Math.max(0, Math.min(3, band)));
      setPx(g, cx + x, cy + y, x === 0 || y === 0 ? tone(BEAM, 1) : sky);
    }
  }
  // Una estrella que ya se ve.
  setPx(g, cx - Math.round(r / 2), cy - Math.round(r / 2), WHITE);
}

function drawCobweb(g: Grid, x0: number, y0: number): void {
  const thread = tone(SHEET, 2);
  for (let i = 0; i < 9; i++) {
    setPx(g, x0, y0 + i, thread);
    if (i % 2 === 0) setPx(g, x0 + i, y0 + i, thread);
    if (i < 7) setPx(g, x0 + i, y0, thread);
  }
  for (let i = 0; i <= 4; i++) setPx(g, x0 + i, y0 + 4 - i, thread);
}

/** Lado del dibujo de un trasto, en píxeles. */
export const ATTIC_THING_PX = 28;

/** Uno de los tres trastos: tapado con su sábana (se adivina el bulto) o destapado. */
export function drawAtticThing(id: AtticThing, covered: boolean): Grid {
  const g = newGrid(ATTIC_THING_PX, ATTIC_THING_PX);
  if (covered) {
    drawSheet(g, id);
    return g;
  }
  if (id === 'ghost') drawLantern(g);
  else if (id === 'path') drawTileTable(g);
  else drawRuler(g);
  return g;
}

/** La sábana: cada trasto deja un bulto distinto. */
function drawSheet(g: Grid, id: AtticThing): void {
  const top = id === 'path' ? 11 : 4;
  const half = (y: number): number => {
    if (id === 'ghost') return 5 + y * 0.32;
    if (id === 'path') return 11 + y * 0.1;
    return y < 6 ? 3.5 + y * 0.3 : 5.5 + (y - 6) * 0.3;
  };
  const h = ATTIC_THING_PX - top;
  shape(
    g, 0, top, ATTIC_THING_PX, h,
    (x, y) => Math.abs(x - 14) <= Math.min(13, half(y)) && (y > 2 || Math.abs(x - 14) <= half(y) - 2) && (y < h - 2 || Math.floor(x / 4) % 2 === 0),
    (x, y, px) => tone(SHEET, px % 7 === 3 ? 2 : Math.min(3, Math.floor((x + y * 0.5) / 13) + (px % 7 === 4 ? 0 : 1) - 1)),
    OUTLINE,
  );
}

/** El farol donde viven los fantasmas: dentro asoma uno pequeño. */
function drawLantern(g: Grid): void {
  const metal = MATERIAL.piedra;
  shape(g, 11, 0, 6, 5, (x, y) => (x - 3) ** 2 + (y - 3) ** 2 <= 9 && (x - 3) ** 2 + (y - 3) ** 2 >= 2, () => tone(metal, 1), OUTLINE);
  shape(g, 6, 4, 16, 5, (x, y) => Math.abs(x - 8) <= 4 + y, (x) => tone(metal, x < 7 ? 0 : 2), OUTLINE);
  shape(g, 7, 8, 14, 15, () => true, (x, y) => ((x - 7) ** 2 + (y - 8) ** 2 < 26 ? hex('#fff3b8') : hex('#f2c96a')), OUTLINE);
  shape(g, 5, 22, 18, 5, () => true, (x) => tone(metal, x < 8 ? 0 : 2), OUTLINE);
  shape(g, 9, 11, 10, 11, (x, y) => (y < 5 ? (x - 5) ** 2 + (y - 5) ** 2 <= 22 : Math.abs(x - 5) <= 4.6 && (y < 9 || Math.floor(x / 2) % 2 === 0)), (x, y, px, py) => tone(GHOST, light((x - 5) / 6, (y - 5) / 7, px, py)), hex('#7f8fb8'));
  setPx(g, 12, 15, OUTLINE);
  setPx(g, 15, 15, OUTLINE);
}

/** La mesa de baldosas, con un camino encendido. */
function drawTileTable(g: Grid): void {
  const on = new Set([8, 9, 5, 6, 2]);
  shape(g, 1, 5, 26, 20, () => true, () => tone(BEAM, 0), OUTLINE);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = on.has(row * 4 + col);
      shape(g, 2 + col * 6, 7 + row * 5 + (row > 0 ? row : 0), 6, 5, () => true, (x) => (lit ? (x < 3 ? GOLD : hex('#f2b833')) : tone(MATERIAL.pared, x < 3 ? 0 : 1)), OUTLINE);
    }
  }
  for (const x of [3, 22]) shape(g, x, 24, 3, 4, () => true, () => tone(BEAM, 1), OUTLINE);
}

/** La vara de medir de Tecla, con sus marcas y la flecha morada que señala a ojo. */
function drawRuler(g: Grid): void {
  const wood = [hex('#f6d79a'), hex('#e6bd74'), hex('#cf9f58')] as Ramp;
  const violet = [hex('#a583d8'), hex('#8560bd'), hex('#6a4a9c')] as Ramp;
  shape(g, 0, 15, 28, 10, () => true, (_x, y) => tone(wood, y < 3 ? 0 : y < 7 ? 1 : 2), OUTLINE);
  // Una marca larga y una corta, como en las reglas.
  for (let x = 3, n = 0; x < 27; x += 3, n++) for (let y = 16; y < (n % 2 === 0 ? 21 : 18); y++) setPx(g, x, y, OUTLINE);
  shape(g, 8, 4, 13, 10, (x, y) => (y < 4 ? Math.abs(x - 6) <= 2.2 : Math.abs(x - 6) <= 9.5 - y), (x) => tone(violet, x < 5 ? 0 : x < 8 ? 1 : 2), OUTLINE);
}

/** Lado del dibujo de un fantasma. */
export const GHOST_PX = 30;
/** Los dos fantasmas de «dos fantasmas» se distinguen por lo que llevan, no solo por el color. */
export type GhostWear = 'none' | 'hat' | 'scarf';

/** El fantasma de la sábana. `pose`: con las manos arriba (sujeta el número), quieto, contento o escondido (solo los ojos). */
export function drawGhost(pose: 'hold' | 'idle' | 'happy' | 'hide', wear: GhostWear = 'none', frame: 0 | 1 = 0): Grid {
  const g = newGrid(GHOST_PX, GHOST_PX);
  if (pose === 'hide') {
    // Escondido: dos ojos en la sombra (uno de cada par con su sombrero o su bufanda).
    for (const x of [11, 17]) shape(g, x, 15, 3, 4, () => true, () => hex('#ffe9a8'), null);
    if (frame === 0) for (const x of [12, 18]) for (const y of [16, 17]) setPx(g, x, y, OUTLINE);
    drawWear(g, wear);
    return g;
  }
  const bottom = frame === 0 ? 0 : 2;
  shape(
    g, 4, 5, 22, 24,
    (x, y) => (y < 10 ? (x - 11) ** 2 + (y - 10) ** 2 <= 90 : Math.abs(x - 11) <= 9.4 + (y - 10) * 0.08 && (y < 21 || Math.floor((x + bottom) / 3.7) % 2 === 0)),
    (x, y, px, py) => tone(GHOST, light((x - 11) / 11, (y - 11) / 14, px, py)),
    OUTLINE,
  );
  const arm = pose === 'hold' || pose === 'happy';
  for (const [x, dir] of [[2, 1], [23, -1]] as const) {
    // Con las manos arriba, el brazo se estira desde el cuerpo hasta el cartel.
    shape(g, x, arm ? 0 : 15, 5, arm ? 17 : 8, (u, v) => (u - 2.5) ** 2 / 5 + (arm ? Math.min(0, v - 4) ** 2 : (v - 4) ** 2) / 14 <= (arm && v > 14 ? 0.5 : 1), (u) => tone(GHOST, dir > 0 ? (u < 2.5 ? 0 : 1) : 2), OUTLINE);
  }
  if (pose === 'happy') {
    for (const x of [10, 17]) for (const [dx, dy] of [[0, 1], [1, 0], [2, 1]] as const) setPx(g, x + dx, 13 + dy, OUTLINE);
  } else {
    for (const x of [11, 17]) for (let y = 12; y < 16; y++) for (const dx of [0, 1]) setPx(g, x + dx, y, y === 12 && dx === 0 ? WHITE : OUTLINE);
  }
  for (const x of [9, 20]) setPx(g, x, 17, hex('#f2a7b8'));
  for (let x = 13; x <= 16; x++) setPx(g, x, pose === 'happy' && (x === 14 || x === 15) ? 19 : 18, OUTLINE);
  drawWear(g, wear);
  return g;
}

function drawWear(g: Grid, wear: GhostWear): void {
  if (wear === 'hat') {
    shape(g, 9, 0, 12, 6, () => true, (x) => tone(CREATURE_RAMPS.rosa, x < 5 ? 1 : 2), OUTLINE);
    shape(g, 5, 5, 20, 4, () => true, (x) => tone(CREATURE_RAMPS.rosa, x < 9 ? 1 : 3), OUTLINE);
  }
  if (wear === 'scarf') {
    shape(g, 4, 20, 22, 5, () => true, (x) => (Math.floor(x / 3) % 2 === 0 ? tone(CREATURE_RAMPS.azul, 1) : GOLD), OUTLINE);
    shape(g, 19, 23, 5, 7, () => true, (_x, y) => (Math.floor(y / 2) % 2 === 0 ? tone(CREATURE_RAMPS.azul, 2) : GOLD), OUTLINE);
  }
}

/** La trufa de «pasa por la trufa»: redonda, con bultitos y una hoja al lado (12 px). */
export function drawTruffle(): Grid {
  const g = newGrid(12, 12);
  shape(g, 1, 2, 10, 9, (x, y) => (x - 5) ** 2 / 24 + (y - 5) ** 2 / 19 <= 1, (x, y) => tone(BEAM, x + y < 7 ? 0 : x + y < 12 ? 1 : 2), OUTLINE);
  for (const [x, y] of [[4, 5], [7, 5], [5, 8], [8, 8]] as const) setPx(g, x, y, OUTLINE);
  setPx(g, 4, 4, WHITE);
  return g;
}

/** Píxeles pintados de un dibujo (para las pruebas). */
export function paintedPixels(g: Grid): number {
  let n = 0;
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) if (getPx(g, x, y) !== EMPTY) n++;
  return n;
}
