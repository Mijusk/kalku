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

/**
 * Cómo se abre el paso en cada castillo (acta del debate, punto 2): una
 * puerta, un rastrillo que sube, un puente de tablones, una escala que baja o
 * una compuerta que deja bajar el agua, una trampilla en el suelo (el
 * molino) o un montacargas de contrapeso (el mercado). Todas llevan el mismo candado con el símbolo de su llave.
 */
export type InsideOpener = 'door' | 'portcullis' | 'bridge' | 'ladder' | 'sluice' | 'hatch' | 'lift' | 'mirror' | 'cloud' | 'gears';

/**
 * La cosa contable de cada castillo (acta, punto 6): ramos de flores
 * (sumas), peldaños (restas), cajas de diez (decenas), macizos en filas
 * (tablas), canales con gotas (reparto), panes partidos en trozos iguales
 * (fracciones) y pesas de latón (medida). La pista del ejercicio dibuja la misma cosa con sus números
 * (en las fracciones, el dibujo ya va en el propio ejercicio).
 */
export type MotifKind = 'bunch' | 'steps' | 'tens' | 'rows' | 'channels' | 'loaves' | 'weights' | 'mosaic' | 'pennants' | 'bells';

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
  molino: { wall: MATERIAL.pared, floor: MATERIAL.tierra, pattern: 'planks', carpet: CREATURE_RAMPS.amarillo },
  mercado: { wall: MATERIAL.piedra, floor: ramp('#f4e6c8', '#e0c99a', '#c4a874', '#8f7652'), pattern: 'tiles', carpet: CREATURE_RAMPS.morado },
  espejos: { wall: ramp('#f6f8fb', '#d4d9e1', '#a6afbc', '#788291'), floor: ramp('#f2fbff', '#daf4ff', '#b4e2f5', '#7cbcd8'), pattern: 'tiles', carpet: CREATURE_RAMPS.amarillo },
  nubes: { wall: ramp('#eef2f8', '#c9d3e6', '#9aa6c0', '#6b7896'), floor: ramp('#e8e2fb', '#d2c8f2', '#b4a6e0', '#8a7cbc'), pattern: 'tiles', carpet: CREATURE_RAMPS.amarillo },
  reloj: { wall: ramp('#efe2c8', '#d6c19c', '#b09a74', '#7c6a4e'), floor: ramp('#e9d6b0', '#d2b98a', '#b09468', '#7e6544'), pattern: 'planks', carpet: CREATURE_RAMPS.rosa },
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
 * Lo que cierra el paso de una sección (16 × 16), con la cerradura de la
 * llave que lo abre. `opener`: puerta de madera en su arco (por defecto),
 * rastrillo de hierro, puente de tablones, escala o compuerta. `side`: el
 * paso va de izquierda a derecha (muro de lado). Abierto, se pisa.
 */
export function drawInsideDoor(style: CastleStyle, symbol: LockSymbol, side: boolean, open: boolean, opener: InsideOpener = 'door'): Grid {
  if (opener === 'portcullis') return drawPortcullis(style, symbol, open);
  if (opener === 'bridge') return drawBridge(style, symbol, side, open);
  if (opener === 'ladder') return drawLadder(style, symbol, open);
  if (opener === 'sluice') return drawSluice(style, symbol, side, open);
  if (opener === 'hatch') return drawHatch(style, symbol, open);
  if (opener === 'lift') return drawLift(style, symbol, open);
  if (opener === 'mirror') return drawMirror(style, symbol, open);
  if (opener === 'cloud') return drawCloudCurtain(style, symbol, open);
  if (opener === 'gears') return drawGearGate(style, symbol, open);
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
  stoneArch(g, look);
  if (open) {
    openPassage(g);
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

const IRON = ramp('#9aa3ad', '#6b737d', '#454b54', '#2a2e35');

function stoneArch(g: Grid, look: InsideLook): void {
  shape(g, 0, 0, 16, 16, (x, y) => (y >= 6 ? x >= 0.5 && x <= 15.5 : Math.hypot(x - 8, y - 7) <= 7.6), (x) => tone(look.wall, x < 5 ? 0 : 1), OUTLINE);
}

function openPassage(g: Grid): void {
  shape(g, 3, 3, 10, 13, (x, y) => (y >= 4 ? x >= 0.5 && x <= 9.5 : Math.hypot(x - 5, y - 4.5) <= 4.6), () => DARK, null);
}

/** Rastrillo de hierro (Torre de las Restas): barrotes que suben al abrir; quitar barrotes es restar. */
function drawPortcullis(style: CastleStyle, symbol: LockSymbol, open: boolean): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  stoneArch(g, LOOKS[style]);
  openPassage(g);
  // Abierto, solo asoman las puntas arriba.
  const bottom = open ? 5 : 15;
  for (const x of [4, 7, 10, 12]) {
    for (let y = 3; y <= bottom; y++) {
      setPx(g, x, y, tone(IRON, 1));
      setPx(g, x + 1, y, tone(IRON, 2));
    }
    setPx(g, x, bottom, tone(IRON, 3));
  }
  if (open) return g;
  for (const y of [6, 11]) for (let x = 3; x < 13; x++) setPx(g, x, y, tone(IRON, y === 6 ? 0 : 1));
  lockSymbol(g, symbol, 5, 8);
  return g;
}

/**
 * Puente de tablones sobre una zanja (Castillo de las Decenas): cerrado, el
 * hueco con un poste y el candado; abierto, diez tablones. `side`: el paso va
 * de izquierda a derecha (los tablones van de arriba abajo).
 */
function drawBridge(style: CastleStyle, symbol: LockSymbol, side: boolean, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  // La zanja: agua oscura al fondo, con su borde de tierra.
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const across = side ? x : y;
      const edge = across === 0 || across === TILE_PX - 1;
      setPx(g, x, y, edge ? tone(look.floor, 2) : (x * 3 + y * 5) % 13 === 0 ? tone(MATERIAL.agua, 1) : tone(MATERIAL.agua, 3));
    }
  }
  if (open) {
    // Diez tablones (dos filas de cinco no caben: diez de 1 px con su junta).
    for (let i = 0; i < TILE_PX; i++) {
      for (let j = 2; j < TILE_PX - 2; j++) {
        const [x, y] = side ? [i, j] : [j, i];
        setPx(g, x, y, i % 3 === 2 ? tone(WOOD, 2) : tone(WOOD, i % 2 === 0 ? 0 : 1));
      }
    }
    for (let i = 0; i < TILE_PX; i++) {
      const [ax, ay, bx, by] = side ? [i, 1, i, TILE_PX - 2] : [1, i, TILE_PX - 2, i];
      setPx(g, ax, ay, OUTLINE);
      setPx(g, bx, by, OUTLINE);
    }
    return g;
  }
  // Cabos de tablón rotos a cada lado y el poste con el candado en medio.
  for (let j = 3; j < TILE_PX - 3; j++) {
    for (const i of [1, 2, TILE_PX - 3, TILE_PX - 2]) {
      const [x, y] = side ? [i, j] : [j, i];
      setPx(g, x, y, tone(WOOD, 1));
    }
  }
  shape(g, 6, 2, 4, 12, () => true, (x) => tone(WOOD, x < 2 ? 0 : 2), OUTLINE);
  lockSymbol(g, symbol, 5, 5);
  return g;
}

/** Escala (Fortaleza de las Tablas): cerrada, la pared del bancal con la escala enrollada arriba; abierta, la escala colgada. */
function drawLadder(style: CastleStyle, symbol: LockSymbol, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  // La pared del bancal, como la cara de un muro.
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const joint = y % 4 === 3 || (x + Math.floor(y / 4) * 4) % 8 === 0;
      setPx(g, x, y, tone(look.wall, joint ? 2 : y < 2 ? 0 : 1));
    }
  }
  if (open) {
    for (let y = 0; y < TILE_PX; y++) {
      setPx(g, 3, y, OUTLINE);
      setPx(g, 12, y, OUTLINE);
      setPx(g, 4, y, tone(WOOD, 1));
      setPx(g, 5, y, tone(WOOD, 2));
      setPx(g, 10, y, tone(WOOD, 1));
      setPx(g, 11, y, tone(WOOD, 2));
      if (y % 3 === 1) for (let x = 5; x <= 10; x++) setPx(g, x, y, tone(WOOD, 0));
    }
    return g;
  }
  // Enrollada arriba, atada con el candado.
  shape(g, 2, 0, 12, 5, () => true, (_x, y) => tone(WOOD, y < 2 ? 0 : 1), OUTLINE);
  lockSymbol(g, symbol, 5, 7);
  return g;
}

/**
 * Compuerta (Palacio del Reparto): cerrada, una tabla con el candado que
 * retiene el agua; abierta, el agua baja y quedan piedras para pasar.
 */
function drawSluice(style: CastleStyle, symbol: LockSymbol, side: boolean, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const wet = (x + y * 2) % 11 === 0;
      setPx(g, x, y, open ? tone(look.floor, wet ? 2 : 1) : wet ? tone(MATERIAL.agua, 0) : tone(MATERIAL.agua, 2));
    }
  }
  if (open) {
    // Piedras para pasar y un charco.
    for (const [x, y] of [[2, 2], [9, 3], [3, 9], [10, 10]] as const) shape(g, x, y, 5, 4, (px, py) => Math.hypot(px - 2, (py - 1.5) * 1.2) <= 2.4, (px) => tone(MATERIAL.piedra, px < 2 ? 0 : 1), OUTLINE);
    return g;
  }
  // La tabla de la compuerta, de lado a lado.
  if (side) shape(g, 5, 0, 6, 16, () => true, (x, y) => tone(WOOD, y % 4 === 3 ? 2 : x < 2 ? 0 : 1), OUTLINE);
  else shape(g, 0, 5, 16, 6, () => true, (_x, y) => tone(WOOD, y < 2 ? 0 : 1), OUTLINE);
  lockSymbol(g, symbol, 5, 5);
  return g;
}

/**
 * Trampilla (Molino de los Trozos): cerrada, una tapa de tablones en el suelo
 * con su argolla y el candado; abierta, el hueco con la escalera de mano por
 * donde suben los sacos de harina.
 */
function drawHatch(style: CastleStyle, symbol: LockSymbol, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) setPx(g, x, y, tone(look.floor, y % 4 === 3 ? 2 : 1));
  if (open) {
    shape(g, 2, 1, 12, 14, () => true, () => DARK, OUTLINE);
    for (let y = 2; y < 15; y++) {
      setPx(g, 5, y, tone(WOOD, 1));
      setPx(g, 10, y, tone(WOOD, 1));
      if (y % 3 === 0) for (let x = 6; x < 10; x++) setPx(g, x, y, tone(WOOD, 0));
    }
    return g;
  }
  // La tapa: tablones de arriba abajo, con dos barras y la argolla.
  shape(g, 1, 1, 14, 14, () => true, (x) => tone(WOOD, x % 4 === 3 ? 2 : x < 6 ? 0 : 1), OUTLINE);
  for (const y of [3, 12]) for (let x = 2; x < 14; x++) setPx(g, x, y, tone(IRON, 2));
  setPx(g, 12, 7, tone(IRON, 0));
  setPx(g, 13, 8, tone(IRON, 1));
  setPx(g, 12, 9, tone(IRON, 0));
  lockSymbol(g, symbol, 4, 5);
  return g;
}

/**
 * Espejo giratorio (Castillo de los Espejos): cerrado, el espejo de frente con
 * su marco y el candado; abierto, ha girado un cuarto de vuelta sobre su eje y
 * queda de canto (una raya fina en medio), dejando el paso libre a los lados.
 */
function drawMirror(style: CastleStyle, symbol: LockSymbol, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) setPx(g, x, y, tone(look.floor, (x + y) % 8 === 0 ? 2 : 1));
  const glass = ramp('#ffffff', '#daf4ff', '#92d4f7', '#53a8e4');
  const frame = ramp('#ffe08a', '#e0b84a', '#b88a2a', '#7a5a1a');
  if (open) {
    // De canto: el marco dorado visto de lado y su sombra en el suelo.
    shape(g, 7, 0, 2, 15, () => true, (x) => tone(frame, x === 0 ? 1 : 2), OUTLINE);
    for (let x = 4; x < 12; x++) setPx(g, x, 15, tone(look.floor, 3));
    return g;
  }
  shape(g, 1, 0, 14, 15, () => true, (x, y) => (x === 0 || y === 0 || x === 13 || y === 14 ? tone(frame, x < 2 ? 0 : 2) : (x + y) % 6 === 1 ? tone(glass, 0) : tone(glass, y < 7 ? 1 : 2)), OUTLINE);
  lockSymbol(g, symbol, 4, 6);
  return g;
}

/**
 * Rueda de engranajes (Torre del Reloj): cerrada, una rueda dentada de latón
 * que tapa el paso, con el candado en el centro; abierta, la rueda ha girado y
 * solo asoma un trozo con sus dientes en la esquina de arriba.
 */
function drawGearGate(style: CastleStyle, symbol: LockSymbol, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) setPx(g, x, y, tone(look.floor, (x + y) % 8 === 0 ? 2 : 1));
  const brass = ramp('#ffe08a', '#e0b84a', '#b88a2a', '#7a5a1a');
  // Una rueda: círculo con ocho dientes cuadrados alrededor.
  const gear = (cx: number, cy: number, r: number) => (x: number, y: number): boolean => {
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    const a = Math.atan2(dy, dx);
    const tooth = Math.cos(a * 8) > 0.35;
    return d <= r - 1.5 || (tooth && d <= r + 0.5);
  };
  if (open) {
    const inside = gear(0, 0, 6);
    shape(g, 0, 0, 7, 7, inside, (x, y) => tone(brass, x + y < 4 ? 0 : 1), OUTLINE);
    return g;
  }
  const inside = gear(7.5, 7.5, 7.5);
  shape(g, 0, 0, 16, 16, inside, (x, y) => tone(brass, x + y < 12 ? 0 : x + y < 20 ? 1 : 2), OUTLINE);
  lockSymbol(g, symbol, 4, 4);
  return g;
}

/**
 * Cortina de nubes (Observatorio de las Nubes): cerrada, un banco de nube
 * blanca que tapa el paso, con el candado; abierta, el viento se la ha llevado
 * y solo quedan dos jirones en las esquinas de arriba.
 */
function drawCloudCurtain(style: CastleStyle, symbol: LockSymbol, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) setPx(g, x, y, tone(look.floor, (x + y) % 8 === 0 ? 2 : 1));
  const cloud = ramp('#ffffff', '#eef2f8', '#c9d3e6', '#9aa6c0');
  if (open) {
    shape(g, 0, 0, 5, 3, (x, y) => (x - 2) ** 2 + (y * 1.6) ** 2 <= 6, (x) => tone(cloud, x < 2 ? 0 : 1), OUTLINE);
    shape(g, 11, 0, 5, 3, (x, y) => (x - 2) ** 2 + (y * 1.6) ** 2 <= 6, (x) => tone(cloud, x < 2 ? 0 : 1), OUTLINE);
    return g;
  }
  // Tres bolas de nube que se juntan, más oscuras abajo.
  shape(g, 0, 1, 16, 15, (x, y) => (x - 4) ** 2 + (y - 5) ** 2 <= 20 || (x - 11) ** 2 + (y - 4) ** 2 <= 22 || (y >= 6 && y <= 14), (x, y) => tone(cloud, y < 4 ? 0 : y < 10 ? 1 : 2), OUTLINE);
  lockSymbol(g, symbol, 4, 6);
  return g;
}

/**
 * Montacargas de contrapeso (Castillo del Mercado): cerrado, la plataforma
 * abajo con el candado y, al lado, la cuerda con la pesa colgando; abierto, la
 * plataforma ha subido (se ve el suelo con las guías) y la pesa ha bajado.
 */
function drawLift(style: CastleStyle, symbol: LockSymbol, open: boolean): Grid {
  const look = LOOKS[style];
  const g = newGrid(TILE_PX, TILE_PX);
  for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) setPx(g, x, y, tone(look.floor, (x + y) % 8 === 0 ? 2 : 1));
  // Las dos guías de madera a los lados.
  for (let y = 0; y < TILE_PX; y++) {
    setPx(g, 1, y, tone(WOOD, 1));
    setPx(g, 14, y, tone(WOOD, 2));
  }
  const brass = ramp('#ffe08a', '#e0b84a', '#b88a2a', '#7a5a1a');
  if (open) {
    // La pesa abajo del todo, junto a la guía derecha.
    shape(g, 10, 11, 4, 4, (x, y) => y >= 1 || Math.abs(x - 1.5) <= 1, (x) => tone(brass, x < 2 ? 0 : 2), OUTLINE);
    for (let y = 0; y < 11; y++) setPx(g, 12, y, OUTLINE);
    return g;
  }
  // La plataforma de tablones, con el candado, y la pesa colgada arriba.
  shape(g, 2, 4, 12, 11, () => true, (x, y) => tone(WOOD, y % 4 === 3 ? 2 : x < 5 ? 0 : 1), OUTLINE);
  for (let y = 0; y < 4; y++) setPx(g, 12, y, OUTLINE);
  shape(g, 10, 0, 4, 4, (x, y) => y >= 1 || Math.abs(x - 1.5) <= 1, (x) => tone(brass, x < 2 ? 0 : 2), OUTLINE);
  lockSymbol(g, symbol, 4, 6);
  return g;
}

/** El pictograma de 5 × 5 de cada cosa contable (en las cerraduras del trono). */
const MOTIF_ICON: Readonly<Record<MotifKind, readonly (readonly [number, number])[]>> = {
  // Una flor.
  bunch: [[2, 0], [1, 1], [3, 1], [0, 2], [2, 2], [4, 2], [1, 3], [3, 3], [2, 4]],
  // Tres peldaños.
  steps: [[4, 0], [3, 1], [4, 1], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [4, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4]],
  // Una barra de diez.
  tens: [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [1, 0], [1, 2], [1, 4]],
  // Una fila de tres.
  rows: [[0, 2], [2, 2], [4, 2]],
  // Una gota.
  channels: [[2, 0], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [2, 4]],
  // Un cuarto de pan (un trozo con su corteza).
  loaves: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4]],
  // Una campanita.
  bells: [[2, 0], [1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [2, 4]],
  // Un banderín triangular colgado de su cordel.
  pennants: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [1, 3], [2, 3], [3, 3], [2, 4]],
  // Una pesa con su asa.
  weights: [[1, 0], [2, 0], [3, 0], [1, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4]],
  // Una baldosa de mosaico: un cuadrado con su cruz.
  mosaic: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [2, 1], [4, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [0, 3], [2, 3], [4, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4]],
};

/**
 * La puerta grande del salón del trono (48 × 16, centrada en su casilla):
 * dos hojas con una placa de cuatro cerraduras en cuadrado, como un dado
 * (acta, punto 7). Cada cerradura lleva el dibujo de la cosa contable del
 * castillo y se enciende en dorado al ganar su llave. Abierta, el paso del
 * medio queda libre.
 */
export function drawThroneDoor(style: CastleStyle, lit: number, total: number, open: boolean, lock: MotifKind = 'bunch'): Grid {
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
  // La placa con las cerraduras en cuadrado (hasta 4; con más, en dos filas igual).
  const n = Math.max(1, Math.min(total, 4));
  shape(g, 17, 1, 14, 15, () => true, () => tone(MATERIAL.piedra, 1), OUTLINE);
  for (let i = 0; i < n; i++) {
    const x = 18 + (i % 2) * 6;
    const y = 2 + Math.floor(i / 2) * 7;
    const on = i < lit;
    shape(g, x, y, 6, 6, () => true, () => (on ? GOLD : tone(MATERIAL.piedra, 3)), null);
    for (const [dx, dy] of MOTIF_ICON[lock]) setPx(g, x + dx, y + dy, on ? OUTLINE : tone(MATERIAL.piedra, 2));
  }
  return g;
}

/**
 * Cuántas casillas de ancho ocupa la cosa contable de una sección: `n` cosas
 * de la clase `kind`, en grupos de `per` (columnas de un macizo, gotas por
 * canal). El plano reserva ese ancho con letras `m` seguidas.
 */
export function motifTiles(kind: MotifKind, n: number, per = 1): number {
  const groups = Math.max(1, Math.round(n / Math.max(1, per)));
  switch (kind) {
    case 'bunch':
      return n <= 6 ? 1 : 2;
    case 'steps':
      return 1;
    case 'tens':
      return Math.max(1, Math.floor(n / 10) + (n % 10 > 0 ? 1 : 0));
    case 'rows':
      return Math.max(1, Math.ceil(per / 3));
    case 'channels':
      return Math.max(1, Math.ceil(groups / 2));
    case 'loaves':
      return Math.max(1, Math.ceil(groups / 2));
    case 'weights':
    case 'mosaic':
    case 'pennants':
    case 'bells':
      return Math.max(1, Math.ceil(n / 4));
  }
}

/** ¿Cabe esta cosa contable en su dibujo? (para el test de los planos) */
export function motifFits(kind: MotifKind, n: number, per = 1): boolean {
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(per) || per < 1) return false;
  switch (kind) {
    case 'bunch':
      return n <= 12;
    case 'steps':
      return n <= 5;
    case 'tens':
      return n <= 49;
    case 'rows':
      return n % per === 0 && n / per <= 3;
    case 'channels':
      return n % per === 0 && per <= 5 && n / per <= 6;
    case 'loaves':
      return n % per === 0 && per >= 2 && per <= 8 && n / per <= 4;
    case 'weights':
    case 'mosaic':
    case 'pennants':
    case 'bells':
      return n <= 12;
  }
}

const PETALS = [hex('#ff6f8a'), hex('#ffd447'), hex('#ffffff'), hex('#c39bff'), hex('#ff9f43')];
const CRUST = ramp('#f2c27a', '#d99a48', '#b0702c', '#7a4a1c');
const ACORN = ramp('#c98a4a', '#9a6331', '#6e4220', '#4a2a12');

/**
 * La cosa contable de una sección (acta, punto 6), `motifTiles` casillas de
 * ancho: ramo de `n` flores, `n` peldaños, cajas de diez bellotas y las
 * sueltas, macizo de flores en filas de `per`, o canales con `per` gotas cada
 * uno. `asleep`: dormida bajo la manta del Borrón (las flores cabecean). El
 * número no se dibuja: sale en letra clara encima, en HTML, al despertarse.
 */
export function drawInsideMotif(kind: MotifKind, n: number, per = 1, asleep = false): Grid {
  const tiles = motifTiles(kind, n, per);
  const g = newGrid(tiles * TILE_PX, TILE_PX);
  const W = g.width;
  if (kind === 'bunch') {
    // Jarrón de barro y las flores en abanico encima.
    shape(g, W / 2 - 4, 10, 8, 6, (x, y) => Math.abs(x - 4) <= 4 - y * 0.3, (x) => tone(MATERIAL.tierra, x < 3 ? 1 : 2), OUTLINE);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const x = Math.round(W / 2 - 1 + (t - 0.5) * (W - 6));
      const y = asleep ? 6 + Math.round(Math.abs(t - 0.5) * 4) : 2 + Math.round(Math.abs(t - 0.5) * 4) + (i % 2);
      for (let sy = y + 2; sy < 11; sy++) setPx(g, Math.round(x + ((W / 2 - x) * (sy - y)) / 12), sy, tone(MATERIAL.hoja, 2));
      shape(g, x - 1, y - 1, 4, 4, (px, py) => Math.hypot(px - 1.5, py - 1.5) <= 1.9, () => PETALS[i % PETALS.length] as number, OUTLINE);
      setPx(g, x + 1, y + 1, asleep ? OUTLINE : GOLD);
    }
    return g;
  }
  if (kind === 'steps') {
    // Peldaños que suben hacia la derecha, de 3 px de alto.
    const w = Math.floor(14 / n);
    for (let i = 0; i < n; i++) {
      const h = 3 * (i + 1);
      shape(g, 1 + i * w, 15 - h, w + 1, h + 1, () => true, (_x, y) => tone(MATERIAL.piedra, y < 1 ? 0 : 1), OUTLINE);
    }
    return g;
  }
  if (kind === 'tens') {
    // Cajas de diez bellotas (dos filas de cinco) y las sueltas en la última casilla.
    const crates = Math.floor(n / 10);
    const acorn = (x: number, y: number): void => {
      setPx(g, x, y, tone(ACORN, 3));
      setPx(g, x + 1, y, tone(ACORN, 3));
      setPx(g, x, y + 1, tone(ACORN, 0));
      setPx(g, x + 1, y + 1, tone(ACORN, 1));
    };
    for (let c = 0; c < crates; c++) {
      const ox = c * TILE_PX;
      shape(g, ox + 1, 4, 14, 11, () => true, (_x, y) => tone(WOOD, y < 2 ? 0 : 1), OUTLINE);
      for (let k = 0; k < 10; k++) acorn(ox + 2 + (k % 5) * 2.5, 6 + Math.floor(k / 5) * 4);
    }
    const loose = n % 10;
    for (let k = 0; k < loose; k++) acorn(crates * TILE_PX + 2 + (k % 4) * 3, 4 + Math.floor(k / 4) * 4);
    return g;
  }
  if (kind === 'rows') {
    // Macizo de tierra con las flores en filas de `per`.
    const rows = Math.round(n / per);
    shape(g, 0, 15 - rows * 5, W, rows * 5 + 1, () => true, () => tone(MATERIAL.tierra, 2), OUTLINE);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < per; c++) {
        const x = 2 + c * ((W - 4) / per);
        const y = 15 - rows * 5 + 1 + r * 5 + (asleep ? 1 : 0);
        shape(g, x, y, 3, 3, () => true, () => PETALS[r % PETALS.length] as number, null);
        setPx(g, x + 1, y + 1, asleep ? OUTLINE : GOLD);
      }
    }
    return g;
  }
  if (kind === 'loaves') {
    // Panes de pie, dos por casilla, cada uno partido en `per` trozos iguales.
    const loaves = Math.round(n / per);
    for (let l = 0; l < loaves; l++) {
      const x = 1 + l * 7 + Math.floor(l / 2) * 2;
      shape(g, x, 1, 6, 15, (px, py) => py >= 2 || Math.abs(px - 2.5) <= 2, (px) => tone(CRUST, px < 2 ? 0 : 1), OUTLINE);
      // Las rayas del corte: `per` trozos de alto igual.
      for (let c = 1; c < per; c++) {
        const y = 1 + Math.round((c * 15) / per);
        for (let px = x + 1; px < x + 5; px++) setPx(g, px, y, asleep ? tone(CRUST, 3) : OUTLINE);
      }
      if (!asleep) setPx(g, x + 1, 3, hex('#fff3c4'));
    }
    return g;
  }
  if (kind === 'mosaic') {
    // Baldosas de mosaico, cuatro por casilla en dos filas, azul y amarilla alternas (como un espejo).
    const blue = ramp('#daf4ff', '#92d4f7', '#53a8e4', '#3274b9');
    const gold = ramp('#fff8c6', '#ffe470', '#f3c435', '#c99b20');
    for (let i = 0; i < n; i++) {
      const tile = Math.floor(i / 4);
      const k = i % 4;
      const x = tile * TILE_PX + 1 + (k % 2) * 7;
      const y = k < 2 ? 9 : 2;
      const color = (k + Math.floor(k / 2)) % 2 === 0 ? blue : gold;
      shape(g, x, y, 6, 6, () => true, (px, py) => tone(color, asleep ? 3 : px === 0 || py === 0 ? 0 : 1), OUTLINE);
    }
    return g;
  }
  if (kind === 'bells') {
    // Campanitas doradas de la torre: cuatro por casilla, colgadas de una viga, de dos en dos.
    const gold = ramp('#fff3b0', '#f2c94c', '#c99b20', '#8a6a10');
    for (let x = 0; x < W; x++) setPx(g, x, 2, asleep ? tone(MATERIAL.piedra, 2) : tone(MATERIAL.corteza, 2));
    for (let i = 0; i < n; i++) {
      const x = 1 + i * 4;
      const c = gold;
      setPx(g, x + 1, 3, OUTLINE);
      shape(g, x, 4, 4, 7, (px, py) => py === 6 ? px >= 0 && px <= 3 : Math.abs(px - 1.5) <= 0.6 + py * 0.3, (px) => tone(c, asleep ? 3 : px < 2 ? 0 : 1), OUTLINE);
    }
    return g;
  }
  if (kind === 'pennants') {
    // Banderines de una guirnalda: cuatro por casilla colgando de un cordel, de colores alternos.
    const colors = [ramp('#ffe470', '#f3c435', '#c99b20', '#8a6a10'), ramp('#d8c8f6', '#b9a7e8', '#9482c8', '#6c5ca0'), ramp('#ff9fb4', '#e57a6a', '#b0453f', '#7a2a2a'), ramp('#b9e8c6', '#7fd09a', '#4fa86c', '#2f7044')];
    for (let x = 0; x < W; x++) setPx(g, x, 3 + (Math.abs((x % 8) - 4) > 2 ? 0 : 1), asleep ? tone(MATERIAL.piedra, 2) : OUTLINE);
    for (let i = 0; i < n; i++) {
      const x = 1 + i * 4;
      const c = colors[i % colors.length] as Ramp;
      shape(g, x, 4, 4, 9, (px, py) => Math.abs(px - 1.5) <= 2 - py / 4.5, (px) => tone(c, asleep ? 3 : px < 2 ? 0 : 1), OUTLINE);
    }
    return g;
  }
  if (kind === 'weights') {
    // Pesas de latón, de dos en dos y en dos pisos: cuatro por casilla, la más grande abajo.
    const brass = ramp('#ffe08a', '#e0b84a', '#b88a2a', '#7a5a1a');
    for (let i = 0; i < n; i++) {
      const tile = Math.floor(i / 4);
      const k = i % 4;
      const x = tile * TILE_PX + 1 + (k % 2) * 7;
      const y = k < 2 ? 9 : 2;
      shape(g, x, y, 6, 6, (px, py) => py >= 2 || Math.abs(px - 2.5) <= 1, (px) => tone(brass, asleep ? 2 : px < 2 ? 0 : 1), OUTLINE);
    }
    return g;
  }
  // Canales: dos por casilla, cada uno con `per` gotas.
  const channels = Math.round(n / per);
  for (let c = 0; c < channels; c++) {
    const x = 1 + c * 7 + Math.floor(c / 2) * 2;
    shape(g, x, 1, 6, 15, () => true, (px) => tone(MATERIAL.piedra, px < 1 ? 0 : 1), OUTLINE);
    for (let d = 0; d < per; d++) {
      const y = 13 - d * 3;
      setPx(g, x + 2, y, tone(MATERIAL.agua, 0));
      setPx(g, x + 3, y, tone(MATERIAL.agua, 1));
      setPx(g, x + 2, y + 1, tone(MATERIAL.agua, 1));
      setPx(g, x + 3, y + 1, tone(MATERIAL.agua, 2));
    }
  }
  return g;
}

/** «Zz» de lo que duerme bajo la manta del Borrón (9 × 9). */
export function drawSleepZ(): Grid {
  const g = newGrid(9, 9);
  const white = hex('#ffffff');
  for (const [x, y] of [[4, 0], [5, 0], [6, 0], [7, 0], [6, 1], [5, 2], [4, 3], [5, 3], [6, 3], [7, 3], [0, 5], [1, 5], [2, 5], [2, 6], [1, 7], [0, 8], [1, 8], [2, 8]] as const) setPx(g, x, y, white);
  // Contorno oscuro alrededor, para que se lea sobre cualquier suelo.
  const out = newGrid(9, 9);
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      if (getPx(g, x, y) !== EMPTY) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => getPx(g, x + (dx as number), y + (dy as number)) !== EMPTY);
      if (near) setPx(out, x, y, OUTLINE);
    }
  }
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (getPx(out, x, y) !== EMPTY) setPx(g, x, y, OUTLINE);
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
