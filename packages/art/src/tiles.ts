import { createRng, type Rng } from '@kalku/exercises';
import { MASK } from '@kalku/world';
import { light, newGrid, setPx, shape, tone, type Grid, type Ramp } from './grid.js';
import { FOAM, GOLD, MATERIAL, OUTLINE, WHITE } from './palette.js';

/** Lado de una casilla, en píxeles. */
export const TILE_PX = 16;

const G = MATERIAL.hierba;
const LAST = TILE_PX - 1;

/**
 * Hierba con pequeñas variaciones: motas claras y oscuras y unas matas.
 * `ground` es la escala del suelo del paisaje (#230): la hierba de siempre,
 * la del bosque espeso, la seca de la colina o la nieve de la cima.
 */
export function drawGrass(seed: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(seed), ground);
  return g;
}

/** Pinta el suelo de un paisaje (la hierba, por defecto) en toda la casilla. */
export function paintGrass(g: Grid, rng: Rng, ground: Ramp = G): void {
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const v = rng.next();
      setPx(g, x, y, v < 0.07 ? tone(ground, 0) : v < 0.2 ? tone(ground, 2) : tone(ground, 1));
    }
  }
  for (let i = 0; i < 2; i++) {
    const tx = rng.int(2, 13);
    const ty = rng.int(3, 13);
    setPx(g, tx, ty, tone(ground, 3));
    setPx(g, tx - 1, ty - 1, tone(ground, 2));
    setPx(g, tx + 1, ty - 1, tone(ground, 2));
    setPx(g, tx, ty - 1, tone(ground, 0));
  }
}

/** Hierba alta: dos filas de briznas inclinadas. */
export function drawTallGrass(seed: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  const rng = createRng(seed);
  paintGrass(g, rng, ground);
  for (const base of [8, 15]) {
    for (let bx = base === 8 ? 1 : 0; bx < TILE_PX; bx += 2) {
      const h = rng.int(3, 5);
      const lean = rng.chance(0.5) ? 0 : 1;
      for (let i = 0; i < h; i++) {
        const color = i === 0 ? tone(ground, 3) : i === h - 1 ? tone(ground, 0) : tone(ground, 2);
        setPx(g, bx + (i > h / 2 ? lean : 0), base - i, color);
      }
    }
  }
  return g;
}

/** Hierba con flores de colores. */
export function drawFlowers(seed: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  const rng = createRng(seed);
  paintGrass(g, rng, ground);
  const petals = [0xff9ed2, WHITE, GOLD];
  for (let i = 0; i < 3; i++) {
    const fx = rng.int(3, 12);
    const fy = rng.int(3, 12);
    const petal = rng.pick(petals);
    setPx(g, fx, fy + 1, tone(ground, 3));
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) setPx(g, fx + dx, fy + dy, petal);
    setPx(g, fx, fy, petal === GOLD ? 0xf08f2e : GOLD);
  }
  return g;
}

/** Hierba con una piedrecita (no estorba: se puede pisar). */
export function drawRock(seed: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(seed), ground);
  shape(
    g, 0, 0, TILE_PX, TILE_PX,
    (x, y) => ((x - 8) / 3.4) ** 2 + ((y - 11) / 2.4) ** 2 <= 1,
    (x, y, px, py) => tone(MATERIAL.piedra, light((x - 8) / 3.4, (y - 11) / 2.4, px, py)),
    OUTLINE,
  );
  return g;
}

/** Árbol con sombra en el suelo, tronco y copa redondeada con luz. */
export function drawTree(seed: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(seed), ground);
  for (let py = 12; py < 16; py++) {
    for (let px = 1; px < 16; px++) {
      const u = (px + 0.5 - 8.5) / 6.5;
      const v = (py + 0.5 - 14) / 2;
      if (u * u + v * v <= 1) setPx(g, px, py, tone(ground, 3));
    }
  }
  const bark = MATERIAL.corteza;
  shape(g, 0, 0, TILE_PX, TILE_PX, (x, y) => x >= 6.5 && x <= 9.5 && y >= 10 && y <= 15, (x) => (x < 8 ? tone(bark, 0) : tone(bark, 1)), OUTLINE);
  const blobs = [[8, 5.5, 5.6], [4.8, 8, 3.6], [11.2, 8, 3.6], [8, 9, 4]] as const;
  shape(
    g, 0, 0, TILE_PX, TILE_PX,
    (x, y) => blobs.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r),
    (x, y, px, py) => tone(MATERIAL.hoja, light((x - 8) / 7.2, (y - 7.4) / 6.4, px, py)),
    OUTLINE,
  );
  return g;
}

/**
 * Roca grande de los Montes (casilla `rock` del mapa): no se pisa, como un
 * árbol. Ocupa casi toda la casilla, con sombra en el suelo, luz desde arriba
 * a la izquierda, una grieta y un poco de nieve encima.
 */
export function drawBoulder(seed: number, ground: Ramp = G, top: 'snow' | 'bare' | 'moss' = 'snow'): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(seed), ground);
  for (let py = 11; py < 16; py++) {
    for (let px = 2; px < 16; px++) {
      const u = (px + 0.5 - 9.5) / 6.5;
      const v = (py + 0.5 - 13.6) / 2.2;
      if (u * u + v * v <= 1) setPx(g, px, py, tone(ground, 3));
    }
  }
  const stone = MATERIAL.piedra;
  const rx = 6.6;
  const ry = 5.9;
  shape(
    g, 0, 0, TILE_PX, TILE_PX,
    (x, y) => ((x - 8) / rx) ** 2 + ((y - 8) / ry) ** 2 <= 1,
    (x, y, px, py) => {
      const u = (x - 8) / rx;
      const v = (y - 8) / ry;
      // Encima, nieve (los Montes), musgo (el bosque) o nada.
      if (top === 'snow' && v < -0.55 && u < 0.45) return FOAM;
      if (top === 'moss' && v < -0.45 && u < 0.55) return tone(MATERIAL.hoja, v < -0.75 ? 1 : 2);
      return tone(stone, light(u, v, px, py));
    },
    OUTLINE,
  );
  for (const [x, y] of [[9, 7], [10, 8], [10, 9], [11, 10]] as const) setPx(g, x, y, tone(stone, 3));
  return g;
}

/** La casilla del jefe: hierba con un círculo de runas en el suelo. */
export function drawBossMark(seed: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(seed), ground);
  const runa = MATERIAL.runa;
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
      if (d > 6.2 && d <= 7.2) setPx(g, x, y, tone(runa, 2));
      else if (d > 7.2 && d <= 7.9) setPx(g, x, y, tone(runa, 3));
    }
  }
  // Estrella de cuatro puntas en el centro: más clara cuanto más cerca del centro.
  for (let i = 0; i < 8; i++) {
    const color = tone(runa, Math.abs(i - 3.5) > 2 ? 1 : 0);
    for (const k of [7, 8]) {
      setPx(g, k, 4 + i, color);
      setPx(g, 4 + i, k, color);
    }
  }
  return g;
}

/**
 * Distancia (en píxeles) de un punto de la casilla a la orilla, según la
 * máscara de vecinas de `@kalku/world` en modo 8. Un lado sin unir cuenta
 * como orilla; una esquina sin unir (con sus dos lados unidos) da una
 * esquina hacia dentro. Las esquinas hacia fuera se redondean.
 */
export function edgeDistance(mask: number, px: number, py: number): number {
  const has = (bit: number): boolean => (mask & bit) !== 0;
  const n = !has(MASK.N);
  const e = !has(MASK.E);
  const s = !has(MASK.S);
  const w = !has(MASK.W);
  let d = 99;
  if (n) d = Math.min(d, py);
  if (s) d = Math.min(d, LAST - py);
  if (w) d = Math.min(d, px);
  if (e) d = Math.min(d, LAST - px);
  if (!n && !e && !has(MASK.NE)) d = Math.min(d, Math.max(LAST - px, py));
  if (!n && !w && !has(MASK.NW)) d = Math.min(d, Math.max(px, py));
  if (!s && !e && !has(MASK.SE)) d = Math.min(d, Math.max(LAST - px, LAST - py));
  if (!s && !w && !has(MASK.SW)) d = Math.min(d, Math.max(px, LAST - py));
  const R = 5;
  const round = (cx: number, cy: number): number => R - Math.hypot(cx, cy);
  if (n && w && px < R && py < R) d = Math.min(d, round(R - px, R - py));
  if (n && e && px > LAST - R && py < R) d = Math.min(d, round(px - (LAST - R), R - py));
  if (s && w && px < R && py > LAST - R) d = Math.min(d, round(R - px, py - (LAST - R)));
  if (s && e && px > LAST - R && py > LAST - R) d = Math.min(d, round(px - (LAST - R), py - (LAST - R)));
  return d;
}

/** Fotogramas de la animación del agua. */
export const WATER_FRAMES = 3;

/**
 * Agua con orilla de arena y espuma. `mask` es la máscara de vecinas (modo 8);
 * `frame` (0–2) mueve las olas y la espuma.
 */
export function drawWater(mask: number, frame: number): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  const agua = MATERIAL.agua;
  const arena = MATERIAL.arena;
  const hsh = mask % 7;
  for (let py = 0; py < TILE_PX; py++) {
    for (let px = 0; px < TILE_PX; px++) {
      const d = edgeDistance(mask, px, py);
      let color: number;
      if (d < 1) color = tone(arena, 1);
      else if (d < 2) color = tone(arena, 0);
      else if (d < 3) color = (px + py + frame) % 3 === 0 ? tone(agua, 1) : FOAM;
      else if (d < 4) color = tone(agua, 1);
      else {
        color = tone(agua, 2);
        if ((py + hsh) % 6 === 2 && (px + frame * 2 + hsh * 3) % 11 < 3) color = tone(agua, 1);
        if ((py + hsh) % 6 === 3 && (px + frame * 2 + hsh * 3) % 11 === 1) color = tone(agua, 0);
        if (py > 11 && d > 5 && (px + py) % 4 === 0) color = tone(agua, 3);
      }
      setPx(g, px, py, color);
    }
  }
  return g;
}

/** Camino de tierra con borde irregular de hierba y alguna piedrecita. */
export function drawPath(mask: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  const rng = createRng(9000 + mask);
  const tierra = MATERIAL.tierra;
  for (let py = 0; py < TILE_PX; py++) {
    for (let px = 0; px < TILE_PX; px++) {
      const d = edgeDistance(mask, px, py);
      const v = rng.next();
      const width = 1 + ((px * 7 + py * 3 + mask) % 5 < 2 ? 1 : 0);
      let color: number;
      if (d < width) color = v < 0.5 ? tone(ground, 1) : tone(ground, 2);
      else if (d < width + 1) color = tone(tierra, 2);
      else color = v < 0.1 ? tone(tierra, 0) : v < 0.22 ? tone(tierra, 2) : tone(tierra, 1);
      setPx(g, px, py, color);
    }
  }
  for (let i = 0; i < 2; i++) {
    const px = rng.int(4, 11);
    const py = rng.int(4, 11);
    if (edgeDistance(mask, px, py) < 4) continue;
    setPx(g, px, py, tone(MATERIAL.piedra, 1));
    setPx(g, px + 1, py, tone(MATERIAL.piedra, 2));
    setPx(g, px, py + 1, tone(tierra, 3));
    setPx(g, px + 1, py + 1, tone(tierra, 3));
  }
  return g;
}

/** Lados de una casilla del barranco (#234): un bit por lado que da a lo bajo (N 1, E 2, S 4, O 8). */
export const CLIFF_SIDES = { N: 1, E: 2, S: 4, W: 8 } as const;

/** Variantes del borde del barranco: una por cada combinación de lados que dan a lo bajo. */
export const CLIFF_VARIANTS = 16;

/** Variantes del pie del barranco: con o sin punta a la izquierda (1) y a la derecha (2). */
export const CLIFF_FOOT_VARIANTS = 4;

/** Pinta un trozo de la cara del barranco, de la fila `y0` a la `y1` (sin contar), con vetas y piedras. */
function paintFace(g: Grid, y0: number, y1: number, seed: number, offset: number): void {
  const earth = MATERIAL.tierra;
  const rng = createRng(seed);
  for (let x = 0; x < TILE_PX; x++) {
    for (let y = y0; y < y1; y++) {
      const depth = y + offset;
      // Más oscura hacia el pie; una veta oscura cada pocas filas.
      const band = depth < 9 ? 1 : depth < 18 ? 2 : 3;
      const vein = depth % 6 === 0 && (x + depth) % 7 !== 0;
      setPx(g, x, y, vein ? tone(earth, 3) : tone(earth, band));
    }
  }
  for (let k = 0; k < 3; k++) {
    const px = rng.int(1, 13);
    const py = rng.int(y0 + 1, Math.max(y0 + 1, y1 - 2));
    setPx(g, px, py, tone(MATERIAL.piedra, 1));
    setPx(g, px + 1, py, tone(MATERIAL.piedra, 2));
    setPx(g, px, py + 1, tone(MATERIAL.piedra, 3));
    setPx(g, px + 1, py + 1, tone(MATERIAL.piedra, 3));
  }
}

/**
 * Borde del barranco (#234) visto desde arriba: lo alto es el suelo del
 * paisaje y, en cada lado que da a lo bajo, el borde de tierra con su
 * contorno. Hacia abajo de la pantalla empieza la cara (sigue en el pie, la
 * casilla de debajo); a los lados, una franja ancha (iluminada a la
 * izquierda, en sombra a la derecha); hacia arriba, el filo. Así se lee
 * «esto está más alto».
 */
export function drawCliff(lower: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(700 + lower), ground);
  const earth = MATERIAL.tierra;
  const has = (bit: number): boolean => (lower & bit) !== 0;
  if (has(CLIFF_SIDES.N)) {
    for (let x = 0; x < TILE_PX; x++) {
      setPx(g, x, 0, OUTLINE);
      setPx(g, x, 1, tone(earth, 3));
      setPx(g, x, 2, tone(earth, 2));
      setPx(g, x, 3, tone(earth, 2));
      setPx(g, x, 4, OUTLINE);
      setPx(g, x, 5, tone(ground, 0));
    }
  }
  if (has(CLIFF_SIDES.W)) {
    for (let y = 0; y < TILE_PX; y++) {
      setPx(g, 0, y, OUTLINE);
      for (let x = 1; x <= 5; x++) setPx(g, x, y, (y + x) % 6 === 0 ? tone(earth, 3) : tone(earth, x <= 2 ? 1 : 2));
      setPx(g, 6, y, OUTLINE);
      setPx(g, 7, y, tone(ground, 0));
    }
  }
  if (has(CLIFF_SIDES.E)) {
    for (let y = 0; y < TILE_PX; y++) {
      setPx(g, LAST, y, OUTLINE);
      for (let x = LAST - 5; x <= LAST - 1; x++) setPx(g, x, y, (y + x) % 6 === 0 ? tone(earth, 2) : tone(earth, x >= LAST - 2 ? 3 : 2));
      setPx(g, LAST - 6, y, OUTLINE);
      setPx(g, LAST - 7, y, tone(ground, 3));
    }
  }
  if (has(CLIFF_SIDES.S)) {
    // El filo claro, el contorno y la parte de arriba de la cara.
    for (let x = 0; x < TILE_PX; x++) {
      setPx(g, x, 5, tone(ground, 0));
      setPx(g, x, 6, OUTLINE);
    }
    paintFace(g, 7, TILE_PX, 760 + lower, 0);
    if (has(CLIFF_SIDES.W)) for (let y = 6; y < TILE_PX; y++) setPx(g, 0, y, OUTLINE);
    if (has(CLIFF_SIDES.E)) for (let y = 6; y < TILE_PX; y++) setPx(g, LAST, y, OUTLINE);
  }
  return g;
}

/**
 * Pie del barranco (#234): la parte de abajo de la cara, con el contorno al
 * pie y la sombra en el suelo de lo bajo. `ends` dice si acaba la cara a la
 * izquierda (1) o a la derecha (2), para cerrarla con su contorno.
 */
export function drawCliffFoot(ends: number, ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(790 + ends), ground);
  paintFace(g, 0, 11, 795 + ends, 9);
  for (let x = 0; x < TILE_PX; x++) {
    setPx(g, x, 11, OUTLINE);
    // Sombra de la pared en el suelo.
    setPx(g, x, 12, tone(ground, 3));
    if ((x + 1) % 3 !== 0) setPx(g, x, 13, tone(ground, 3));
  }
  if (ends & 1) for (let y = 0; y < 12; y++) setPx(g, 0, y, OUTLINE);
  if (ends & 2) for (let y = 0; y < 12; y++) setPx(g, LAST, y, OUTLINE);
  return g;
}

/** Hacia dónde se baja por una escalera, en el orden de sus dibujos. */
export const STAIRS_DOWN = ['south', 'east', 'west', 'north'] as const;

/**
 * Escalera del barranco (#234): peldaños de piedra clara con su sombra,
 * entre dos paredes de tierra, bien distinta del suelo y del camino. `down`
 * es hacia dónde se baja.
 */
export function drawStairs(down: (typeof STAIRS_DOWN)[number], ground: Ramp = G): Grid {
  const g = newGrid(TILE_PX, TILE_PX);
  paintGrass(g, createRng(780), ground);
  const stone = MATERIAL.piedra;
  const earth = MATERIAL.tierra;
  const vertical = down === 'south' || down === 'north';
  for (let py = 0; py < TILE_PX; py++) {
    for (let px = 0; px < TILE_PX; px++) {
      // `along`: cuánto se ha bajado (0 arriba del todo); `across`: de pared a pared.
      const along = down === 'south' ? py : down === 'north' ? LAST - py : down === 'east' ? px : LAST - px;
      const across = vertical ? px : py;
      let color: number;
      if (across === 0 || across === LAST) color = OUTLINE;
      else if (across === 1 || across === LAST - 1) color = tone(earth, across === 1 ? 1 : 3);
      else if (across === 2 || across === LAST - 2) color = tone(stone, 3);
      else {
        // Cada peldaño: huella clara y luego su sombra, más oscura cuanto más abajo.
        const step = along % 4;
        color = step === 0 ? OUTLINE : step === 1 ? tone(stone, 0) : step === 2 ? tone(stone, 1) : tone(stone, along > 10 ? 3 : 2);
      }
      setPx(g, px, py, color);
    }
  }
  return g;
}
