import { EMPTY, getPx, hex, newGrid, setPx, shape, tone, type Grid, type Ramp } from './grid.js';
import type { CastleStyle } from './castles.js';
import { CREATURE_RAMPS, GOLD, MATERIAL, OUTLINE } from './palette.js';
import { TILE_PX } from './tiles.js';

/**
 * El interior de los castillos (se anda por dentro, debate del 10 dic):
 * suelo, muros, alfombra, escaleras, agua, columnas y plantas, las puertas
 * con la cerradura de su llave, la puerta grande del trono con sus
 * cerraduras, el trono, la llave que vuela y la nota de Nora. Mismas reglas
 * que el resto: casillas de 16 px, escalas por material, luz desde arriba a
 * la izquierda y contorno oscuro.
 *
 * Los muros se ven en 3/4: si debajo hay suelo se pinta la cara (hiladas de
 * piedra); si no, la parte de arriba (oscura, con un filo claro).
 */
export type InsideTile = 'wall' | 'floor' | 'carpet' | 'stairs' | 'water' | 'column' | 'plant' | 'torch' | 'window';

/** El dibujo de la cerradura de cada puerta: el tipo de llave que la abre. */
export type LockSymbol = 'rescue' | 'painting' | 'room' | 'choice' | 'lookout';

interface InsideLook {
  wall: Ramp;
  floor: Ramp;
  /** Cómo es el suelo: losas de piedra, tablones o baldosas. */
  pattern: 'stone' | 'planks' | 'tiles';
  carpet: Ramp;
}

const ramp = (...colors: string[]): Ramp => colors.map(hex);

const LOOKS: Readonly<Record<CastleStyle, InsideLook>> = {
  sumas: { wall: MATERIAL.piedra, floor: ramp('#f1dfbf', '#dcc49a', '#bea37a', '#8f7652'), pattern: 'stone', carpet: MATERIAL.tejadoRojo },
  restas: { wall: ramp('#b2b8c0', '#848c96', '#5b636d', '#3e444c'), floor: ramp('#c9ced6', '#a6adb8', '#848c96', '#5b636d'), pattern: 'stone', carpet: MATERIAL.tejadoAzul },
  decenas: { wall: MATERIAL.pared, floor: MATERIAL.tierra, pattern: 'planks', carpet: ramp('#8fd96d', '#52b350', '#2f8340', '#1f5a2f') },
  tablas: { wall: MATERIAL.piedra, floor: ramp('#e9ecf2', '#cdd3de', '#aab3c3', '#7f8a9e'), pattern: 'stone', carpet: CREATURE_RAMPS.morado },
  reparto: { wall: MATERIAL.pared, floor: ramp('#eefaff', '#c6efff', '#9fd4ee', '#6aa8cc'), pattern: 'tiles', carpet: MATERIAL.tejadoAzul },
};

const DARK = hex('#24212a');
const SHADOW = hex('#2e2a36');

const isWallLike = (t: InsideTile | undefined): boolean => t === 'wall' || t === 'torch' || t === 'window';

/** Un número fijo por casilla (para variar sin azar). */
const hash = (x: number, y: number): number => ((x * 73856093) ^ (y * 19349663)) >>> 0;

/**
 * Dibuja el interior entero: `tiles` por filas (`width` × `height` casillas).
 * Las puertas, quien da cada llave, el portero, el trono y el Guardián van
 * aparte, encima (ver `drawInsideDoor`, `drawThroneDoor`, `drawThrone`).
 */
export function drawCastleInside(style: CastleStyle, width: number, height: number, tiles: readonly InsideTile[]): Grid {
  const look = LOOKS[style];
  const g = newGrid(width * TILE_PX, height * TILE_PX);
  const at = (x: number, y: number): InsideTile | undefined => (x < 0 || y < 0 || x >= width || y >= height ? undefined : tiles[y * width + x]);
  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const t = at(tx, ty);
      const ox = tx * TILE_PX;
      const oy = ty * TILE_PX;
      if (isWallLike(t)) {
        const below = at(tx, ty + 1);
        if (below !== undefined && !isWallLike(below)) {
          paintFace(g, look, ox, oy, tx);
          if (t === 'torch') paintTorch(g, ox, oy);
          if (t === 'window') paintWindow(g, ox, oy);
        } else {
          paintTop(g, look, ox, oy, {
            up: isWallLike(at(tx, ty - 1)) || at(tx, ty - 1) === undefined,
            left: isWallLike(at(tx - 1, ty)) || at(tx - 1, ty) === undefined,
            right: isWallLike(at(tx + 1, ty)) || at(tx + 1, ty) === undefined,
            down: below === undefined || isWallLike(below),
          });
        }
        continue;
      }
      if (t === 'water') paintWater(g, ox, oy, tx, ty, (dx, dy) => at(tx + dx, ty + dy) === 'water');
      else if (t === 'stairs') paintStairs(g, look, ox, oy);
      else if (t === 'carpet') paintCarpet(g, look, ox, oy, (dx) => at(tx + dx, ty) === 'carpet');
      else paintFloor(g, look, ox, oy, tx, ty);
      if (t === 'column') paintColumn(g, look, ox, oy);
      if (t === 'plant') paintPlant(g, ox, oy);
      // Sombra bajo los muros: da profundidad.
      if (isWallLike(at(tx, ty - 1)) && t !== 'column' && t !== 'plant') {
        for (let x = 0; x < TILE_PX; x++) {
          setPx(g, ox + x, oy, SHADOW);
          if ((x + ty) % 2 === 0) setPx(g, ox + x, oy + 1, SHADOW);
        }
      }
    }
  }
  return g;
}

/** Cara de un muro: hiladas de piedra de 4 px, más clara arriba, con zócalo oscuro abajo. */
function paintFace(g: Grid, look: InsideLook, ox: number, oy: number, tx: number): void {
  for (let y = 0; y < TILE_PX; y++) {
    const row = Math.floor(y / 4);
    for (let x = 0; x < TILE_PX; x++) {
      const joint = y % 4 === 3 || (x + (row % 2) * 4 + tx * 16) % 8 === 0;
      const base = y < 2 ? 0 : y > 12 ? 2 : 1;
      setPx(g, ox + x, oy + y, tone(look.wall, joint ? base + 1 : base));
    }
  }
  for (let x = 0; x < TILE_PX; x++) setPx(g, ox + x, oy + TILE_PX - 1, tone(look.wall, 3));
}

/** Parte de arriba de un muro: oscura, con un filo claro donde se asoma al suelo. */
function paintTop(g: Grid, look: InsideLook, ox: number, oy: number, solid: { up: boolean; left: boolean; right: boolean; down: boolean }): void {
  for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) setPx(g, ox + x, oy + y, (x + y) % 7 === 0 ? tone(look.wall, 3) : DARK);
  const rim = tone(look.wall, 2);
  for (let i = 0; i < TILE_PX; i++) {
    if (!solid.up) setPx(g, ox + i, oy, rim);
    if (!solid.down) setPx(g, ox + i, oy + TILE_PX - 1, rim);
    if (!solid.left) setPx(g, ox, oy + i, rim);
    if (!solid.right) setPx(g, ox + TILE_PX - 1, oy + i, rim);
  }
}

function paintFloor(g: Grid, look: InsideLook, ox: number, oy: number, tx: number, ty: number): void {
  const h = hash(tx, ty);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      let c: number;
      if (look.pattern === 'planks') {
        // Tablones de 4 px de alto con cortes alternos.
        const row = Math.floor(y / 4);
        const joint = y % 4 === 3 || (x + row * 5 + (h % 3) * 4) % 16 === 0;
        c = tone(look.floor, joint ? 2 : (x + row + h) % 9 === 0 ? 0 : 1);
      } else if (look.pattern === 'tiles') {
        // Baldosas a cuadros de 8 px con su junta.
        const joint = x % 8 === 7 || y % 8 === 7;
        const check = (Math.floor(x / 8) + Math.floor(y / 8) + tx + ty) % 2 === 0;
        c = joint ? tone(look.floor, 2) : tone(look.floor, check ? 0 : 1);
      } else {
        // Losas de 8 px: luz arriba a la izquierda de cada una, juntas oscuras.
        const sx = x % 8;
        const sy = y % 8;
        const joint = sx === 7 || sy === 7;
        const lit = sx === 0 || sy === 0;
        const stone = (h >> (Math.floor(x / 8) + 2 * Math.floor(y / 8))) & 1;
        c = joint ? tone(look.floor, 2) : lit ? tone(look.floor, 0) : tone(look.floor, stone === 1 && (sx + sy) % 5 === 0 ? 2 : 1);
      }
      setPx(g, ox + x, oy + y, c);
    }
  }
}

/** Alfombra con ribete dorado donde acaba (a los lados). */
function paintCarpet(g: Grid, look: InsideLook, ox: number, oy: number, carpetAt: (dx: number) => boolean): void {
  const leftEdge = !carpetAt(-1);
  const rightEdge = !carpetAt(1);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      let c = tone(look.carpet, (x + y) % 6 === 0 ? 2 : 1);
      if ((leftEdge && x <= 1) || (rightEdge && x >= TILE_PX - 2)) c = x === 0 || x === TILE_PX - 1 ? tone(look.carpet, 3) : GOLD;
      else if ((leftEdge && x === 3) || (rightEdge && x === TILE_PX - 4)) c = tone(look.carpet, 0);
      setPx(g, ox + x, oy + y, c);
    }
  }
}

/** Escalones de 4 px: borde claro arriba, sombra abajo. */
function paintStairs(g: Grid, look: InsideLook, ox: number, oy: number): void {
  for (let y = 0; y < TILE_PX; y++) {
    const s = y % 4;
    for (let x = 0; x < TILE_PX; x++) setPx(g, ox + x, oy + y, s === 0 ? tone(look.wall, 0) : s === 3 ? tone(look.wall, 3) : tone(look.wall, 1));
    setPx(g, ox, oy + y, tone(look.wall, 2));
    setPx(g, ox + TILE_PX - 1, oy + y, tone(look.wall, 2));
  }
}

/** Agua de un canal, con borde de piedra donde se acaba y unas ondas. */
function paintWater(g: Grid, ox: number, oy: number, tx: number, ty: number, waterAt: (dx: number, dy: number) => boolean): void {
  const w = MATERIAL.agua;
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const wave = (x + y * 2 + tx * 5 + ty * 3) % 11 === 0;
      setPx(g, ox + x, oy + y, wave ? tone(w, 0) : y < 3 && !waterAt(0, -1) ? tone(w, 3) : tone(w, 2));
    }
  }
  const rim = tone(MATERIAL.piedra, 1);
  for (let i = 0; i < TILE_PX; i++) {
    if (!waterAt(0, -1)) setPx(g, ox + i, oy, rim);
    if (!waterAt(0, 1)) setPx(g, ox + i, oy + TILE_PX - 1, rim);
    if (!waterAt(-1, 0)) setPx(g, ox, oy + i, rim);
    if (!waterAt(1, 0)) setPx(g, ox + TILE_PX - 1, oy + i, rim);
  }
}

/** Columna redonda de piedra con su capitel. */
function paintColumn(g: Grid, look: InsideLook, ox: number, oy: number): void {
  // Sombra en el suelo.
  for (let x = 4; x < 14; x++) setPx(g, ox + x, oy + 15, SHADOW);
  shape(g, ox + 4, oy + 2, 8, 13, (x) => x >= 0.5 && x <= 7.5, (x) => tone(look.wall, x < 3 ? 0 : x > 5.5 ? 2 : 1), OUTLINE);
  shape(g, ox + 2, oy, 12, 4, () => true, (_x, y) => tone(look.wall, y < 2 ? 0 : 1), OUTLINE);
  shape(g, ox + 2, oy + 12, 12, 4, () => true, (_x, y) => tone(look.wall, y < 2 ? 1 : 2), OUTLINE);
}

/** Maceta de barro con una planta. */
function paintPlant(g: Grid, ox: number, oy: number): void {
  shape(g, ox + 4, oy + 9, 8, 7, (x, y) => Math.abs(x - 4) <= 4 - y * 0.25, (x) => tone(MATERIAL.tierra, x < 3 ? 1 : 2), OUTLINE);
  shape(g, ox + 2, oy + 1, 12, 10, (x, y) => Math.hypot(x - 6, (y - 5) * 1.1) <= 5.4, (x, y) => tone(MATERIAL.hoja, x + y < 7 ? 0 : x + y > 12 ? 2 : 1), OUTLINE);
  setPx(g, ox + 5, oy + 4, tone(MATERIAL.hoja, 0));
  setPx(g, ox + 9, oy + 6, tone(MATERIAL.hoja, 3));
}

/** Antorcha en la pared: soporte oscuro y llama. */
function paintTorch(g: Grid, ox: number, oy: number): void {
  for (let y = 7; y < 13; y++) {
    setPx(g, ox + 7, oy + y, tone(MATERIAL.corteza, 2));
    setPx(g, ox + 8, oy + y, tone(MATERIAL.corteza, 1));
  }
  shape(g, ox + 5, oy + 1, 6, 7, (x, y) => Math.abs(x - 3) <= (y < 2 ? 1 : 2.6 - (y - 2) * 0.25), (_x, y) => (y < 3 ? hex('#fff3b0') : y < 5 ? GOLD : hex('#f29233')), null);
  setPx(g, ox + 8, oy + 3, hex('#ffffff'));
}

/** Ventana en arco: cielo azul con el parteluz. */
function paintWindow(g: Grid, ox: number, oy: number): void {
  shape(g, ox + 4, oy + 2, 8, 11, (x, y) => (y >= 4 ? x >= 0.5 && x <= 7.5 : Math.hypot(x - 4, y - 4) <= 3.6), (_x, y) => tone(MATERIAL.agua, y < 6 ? 0 : 1), OUTLINE);
  for (let y = 4; y < 12; y++) setPx(g, ox + 8, oy + y, OUTLINE);
}

/**
 * Lo mismo que `g` pero solo en las casillas de `keep` y en gris, como si lo
 * hubiera tapado el Borrón (el resto, transparente). Así una sección cerrada
 * se ve apagada y, al abrirse, se quita esta capa y vuelve el color.
 */
export function greyedTiles(g: Grid, keep: (tx: number, ty: number) => boolean): Grid {
  const out = newGrid(g.width, g.height);
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      if (!keep(Math.floor(x / TILE_PX), Math.floor(y / TILE_PX))) continue;
      const c = getPx(g, x, y);
      if (c === EMPTY) continue;
      const r = (c >> 16) & 255;
      const gr = (c >> 8) & 255;
      const b = c & 255;
      const lum = 0.3 * r + 0.59 * gr + 0.11 * b;
      // Gris un poco morado (el color del Borrón) y más oscuro.
      const mix = (v: number, tint: number): number => Math.max(0, Math.min(255, Math.round((lum * 0.82 + v * 0.18) * 0.72 * tint)));
      setPx(out, x, y, (mix(r, 0.96) << 16) | (mix(gr, 0.93) << 8) | mix(b, 1.06));
    }
  }
  return out;
}

const WOOD = MATERIAL.corteza;

/** El dibujo pequeño de la cerradura de cada tipo de llave (5 × 5, en (x, y)). */
function lockSymbol(g: Grid, symbol: LockSymbol, x: number, y: number): void {
  const plate = GOLD;
  shape(g, x - 1, y - 1, 9, 9, () => true, () => plate, OUTLINE);
  const ink = OUTLINE;
  const dots: Readonly<Record<LockSymbol, readonly (readonly [number, number])[]>> = {
    // Huella: la criatura del rescate.
    rescue: [[2, 3], [3, 3], [2, 4], [3, 4], [1, 1], [3, 0], [5, 1], [4, 3]],
    // Marco: el cuadro que pregunta.
    painting: [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [5, 2], [1, 3], [5, 3], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4]],
    // Libro abierto: la sala de una idea.
    room: [[1, 2], [2, 1], [3, 2], [4, 1], [5, 2], [1, 3], [3, 3], [5, 3], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4]],
    // Boca: la puerta que habla.
    choice: [[2, 1], [4, 1], [1, 3], [2, 4], [3, 4], [4, 4], [5, 3]],
    // Ojo: el vigía.
    lookout: [[1, 3], [2, 2], [3, 2], [4, 2], [5, 3], [2, 4], [3, 4], [4, 4], [3, 3]],
  };
  for (const [dx, dy] of dots[symbol]) setPx(g, x + dx, y + dy, ink);
}

/**
 * Una puerta de una sección (16 × 16): de madera, en su arco de piedra, con la
 * cerradura de la llave que la abre. `side`: la puerta está en un muro de
 * lado (se pasa de izquierda a derecha). Abierta, las hojas quedan a los
 * lados y se ve el paso (se pisa).
 */
export function drawInsideDoor(style: CastleStyle, symbol: LockSymbol, side: boolean, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  if (side) {
    // Muro de lado: la puerta se ve de canto, como una franja de madera vertical.
    shape(g, 4, 0, 8, 16, () => true, (_x, y) => tone(look.wall, y < 2 ? 0 : 1), OUTLINE);
    if (open) {
      shape(g, 5, 1, 6, 14, () => true, () => DARK, null);
      for (let y = 2; y < 14; y++) setPx(g, 5, y, tone(WOOD, 0));
      return g;
    }
    shape(g, 5, 1, 6, 14, () => true, (x, y) => tone(WOOD, (Math.floor(y) % 4 === 3 ? 2 : x < 2 ? 0 : 1)), OUTLINE);
    lockSymbol(g, symbol, 5, 5);
    return g;
  }
  // Muro de frente: arco de piedra y dos hojas de madera.
  shape(g, 0, 0, 16, 16, (x, y) => (y >= 6 ? x >= 0.5 && x <= 15.5 : Math.hypot(x - 8, y - 7) <= 7.6), (x) => tone(look.wall, x < 5 ? 0 : 1), OUTLINE);
  if (open) {
    shape(g, 3, 3, 10, 13, (x, y) => (y >= 4 ? x >= 0.5 && x <= 9.5 : Math.hypot(x - 5, y - 4.5) <= 4.6), () => DARK, null);
    for (let y = 6; y < 16; y++) {
      setPx(g, 3, y, tone(WOOD, 0));
      setPx(g, 12, y, tone(WOOD, 1));
    }
    return g;
  }
  shape(g, 2, 2, 12, 14, (x, y) => (y >= 4 ? x >= 0.5 && x <= 11.5 : Math.hypot(x - 6, y - 5) <= 5.6), (x, _y, px) => tone(WOOD, px === 5 || px === 6 ? 2 : x < 4 ? 0 : 1), OUTLINE);
  // Herrajes.
  for (let x = 3; x < 13; x++) {
    setPx(g, x, 7, tone(MATERIAL.piedra, 3));
    setPx(g, x, 13, tone(MATERIAL.piedra, 3));
  }
  lockSymbol(g, symbol, 5, 8);
  return g;
}

/**
 * La puerta grande del salón del trono (48 × 16, centrada en su casilla):
 * dos hojas con una cerradura por llave, que se encienden en dorado según se
 * ganan las llaves. Abierta, el paso del medio queda libre.
 */
export function drawThroneDoor(style: CastleStyle, lit: number, total: number, open: boolean): Grid {
  const look = LOOKS[style];
  const W = TILE_PX * 3;
  const g = newGrid(W, TILE_PX);
  // Marco de piedra en arco ancho.
  shape(g, 0, 0, W, 16, (x, y) => (y >= 5 ? x >= 0.5 && x <= W - 0.5 : Math.hypot((x - W / 2) / 3, y - 8) <= 8.2), (x) => tone(look.wall, x < 12 ? 0 : x > W - 12 ? 2 : 1), OUTLINE);
  if (open) {
    shape(g, 14, 2, 20, 14, (x, y) => (y >= 4 ? x >= 0.5 && x <= 19.5 : Math.hypot((x - 10) / 2, y - 4.5) <= 4.6), () => DARK, null);
    for (let y = 4; y < 16; y++) {
      setPx(g, 14, y, tone(WOOD, 0));
      setPx(g, 33, y, tone(WOOD, 1));
    }
    return g;
  }
  shape(g, 12, 1, 24, 15, (x, y) => (y >= 4 ? x >= 0.5 && x <= 23.5 : Math.hypot((x - 12) / 2.2, y - 5) <= 5.6), (x, _y, px) => tone(WOOD, px === 11 || px === 12 ? 2 : x < 6 ? 0 : 1), OUTLINE);
  // Una cerradura por llave, en fila: dorada si ya está esa llave.
  const n = Math.max(1, Math.min(total, 6));
  const step = 22 / n;
  for (let i = 0; i < n; i++) {
    const cx = Math.round(13 + step * i + step / 2) - 1;
    const on = i < lit;
    shape(g, cx - 1, 8, 4, 5, () => true, () => (on ? GOLD : tone(MATERIAL.piedra, 2)), OUTLINE);
    setPx(g, cx, 10, on ? hex('#fff8c6') : DARK);
    setPx(g, cx + 1, 10, on ? hex('#fff8c6') : DARK);
  }
  return g;
}

/** El trono del Guardián (16 × 24): respaldo alto con el color de su alfombra. */
export function drawThrone(style: CastleStyle): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, 24);
  shape(g, 1, 0, 14, 24, (x, y) => (y < 14 ? x >= 1.5 && x <= 12.5 : x >= 0.5 && x <= 13.5) && (y >= 2 || Math.abs(x - 7) <= 4), (x, y) => (y < 14 && x >= 3.5 && x <= 10.5 && y >= 4 ? tone(look.carpet, x < 6 ? 0 : 1) : tone(CREATURE_RAMPS.amarillo, x < 5 ? 1 : 2)), OUTLINE);
  setPx(g, 8, 1, GOLD);
  return g;
}

const KEY_HOLE = hex('#5c4410');

/** La llave que vuela hasta su puerta al ganarla (10 × 10). */
export function drawFlyingKey(): Grid {
  const g = newGrid(10, 10);
  shape(g, 0, 0, 6, 6, (x, y) => Math.hypot(x - 3, y - 3) <= 2.9, (x, y) => (Math.hypot(x - 3, y - 3) < 1.3 ? KEY_HOLE : x + y < 5 ? hex('#fff8c6') : GOLD), OUTLINE);
  for (let i = 0; i < 5; i++) {
    setPx(g, 4 + i, 4 + i, GOLD);
    setPx(g, 5 + i, 4 + i, OUTLINE);
  }
  setPx(g, 7, 9, OUTLINE);
  setPx(g, 8, 6, OUTLINE);
  return g;
}

/** La nota que deja Nora en el suelo (Aventura): un papel doblado con un cero. */
export function drawNoraNote(): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  shape(g, 3, 5, 10, 8, () => true, (x, y) => (x + y < 4 ? hex('#ffffff') : hex('#fff8e8')), OUTLINE);
  for (const [x, y] of [[7, 7], [8, 7], [6, 8], [9, 8], [6, 9], [9, 9], [7, 10], [8, 10]] as const) setPx(g, x, y, hex('#c8452f'));
  return g;
}

/** El retrato de la sabia o el sabio colgado en la pared (20 × 20): el de 16 px dentro de un marco dorado. */
export function drawFramedPortrait(portrait: Grid): Grid {
  const g = newGrid(20, 20);
  shape(g, 0, 0, 20, 20, () => true, (x, y) => (x < 2 || y < 2 ? hex('#fff3b0') : x > 17 || y > 17 ? hex('#c99b20') : GOLD), OUTLINE);
  for (let y = 0; y < portrait.height && y < 16; y++) {
    for (let x = 0; x < portrait.width && x < 16; x++) {
      const c = getPx(portrait, x, y);
      setPx(g, 2 + x, 2 + y, c === EMPTY ? hex('#4f6fa8') : c);
    }
  }
  return g;
}
