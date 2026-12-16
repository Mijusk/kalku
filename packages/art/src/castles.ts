import { hex, newGrid, setPx, shape, tone, type Grid, type Ramp } from './grid.js';
import { CREATURE_RAMPS, GOLD, MATERIAL, OUTLINE } from './palette.js';
import { TILE_PX } from './tiles.js';

/**
 * Fachadas de los castillos (hito 11), del tamaño exacto de sus casillas `M`
 * en el mapa: torres con tejado, muralla almenada, la puerta abajo en el
 * centro (encima de la casilla `R`) y la ventana del campanario, vacía hasta
 * que se gana el castillo y vuelve su campana. Luz desde arriba a la
 * izquierda, contorno oscuro y hiladas de piedra de 4 px.
 */
export type CastleStyle = 'sumas' | 'restas' | 'decenas' | 'tablas' | 'reparto' | 'molino' | 'mercado' | 'espejos' | 'nubes' | 'reloj';
export const CASTLE_STYLES: readonly CastleStyle[] = ['sumas', 'restas', 'decenas', 'tablas', 'reparto', 'molino', 'mercado', 'espejos', 'nubes', 'reloj'];

interface CastleLook {
  wall: Ramp;
  roof: Ramp;
  flag: Ramp;
  /** Cúpulas redondas en vez de tejados en punta (el palacio del Lago). */
  domes?: boolean;
  /** Un molino: torre redonda y cuatro aspas con lona (el Molino de los Trozos). */
  mill?: boolean;
  /** Una balanza: dos torres unidas arriba por el brazo, con un plato colgado de cada lado (el Castillo del Mercado). */
  balance?: boolean;
  /** Dos espejos iguales a cada lado del torreón, uno reflejo del otro (el Castillo de los Espejos). */
  mirrors?: boolean;
  /** Tres torres delante del torreón, bajas, medianas y altas, como las barras de un gráfico (el Observatorio de las Nubes). */
  bars?: boolean;
}

const ramp = (...colors: string[]): Ramp => colors.map(hex);

const LOOKS: Readonly<Record<CastleStyle, CastleLook>> = {
  sumas: { wall: MATERIAL.piedra, roof: MATERIAL.tejadoRojo, flag: CREATURE_RAMPS.amarillo },
  restas: { wall: ramp('#b2b8c0', '#848c96', '#5b636d', '#3e444c'), roof: MATERIAL.tejadoAzul, flag: CREATURE_RAMPS.azul },
  decenas: { wall: MATERIAL.pared, roof: MATERIAL.hoja, flag: CREATURE_RAMPS.verde },
  tablas: { wall: MATERIAL.piedra, roof: ramp('#ffffff', '#e6f0fa', '#b8cce8', '#8aa3c8'), flag: CREATURE_RAMPS.morado },
  reparto: { wall: MATERIAL.pared, roof: MATERIAL.agua, flag: CREATURE_RAMPS.azul, domes: true },
  molino: { wall: MATERIAL.pared, roof: MATERIAL.tejadoRojo, flag: CREATURE_RAMPS.amarillo, mill: true },
  mercado: { wall: MATERIAL.piedra, roof: ramp('#ffe08a', '#e0b84a', '#b88a2a', '#7a5a1a'), flag: CREATURE_RAMPS.morado, balance: true },
  espejos: { wall: ramp('#f6f8fb', '#d4d9e1', '#a6afbc', '#788291'), roof: ramp('#daf4ff', '#92d4f7', '#53a8e4', '#3274b9'), flag: CREATURE_RAMPS.amarillo, mirrors: true },
  nubes: { wall: ramp('#eef2f8', '#c9d3e6', '#9aa6c0', '#6b7896'), roof: ramp('#c8b8f0', '#9a86d8', '#7462b4', '#4e3f86'), flag: CREATURE_RAMPS.amarillo, bars: true },
  // La Torre del Reloj del pueblo (el final): piedra cálida, tejado teja y banderín dorado. En el mapa es el hito de Pradera.
  reloj: { wall: ramp('#efe2c8', '#d6c19c', '#b09a74', '#7c6a4e'), roof: ramp('#e8907a', '#c0563b', '#94402c', '#62281c'), flag: CREATURE_RAMPS.amarillo },
};

/** Cristal de espejo: azul claro arriba, más oscuro abajo, con un reflejo blanco en diagonal. */
const GLASS = ramp('#ffffff', '#daf4ff', '#92d4f7', '#53a8e4');

/**
 * Los dos espejos del Castillo de los Espejos: uno a cada lado del torreón, a
 * la misma distancia del centro, con el reflejo en diagonal dado la vuelta en
 * el de la derecha (simetría: el castillo entero es su propio reflejo).
 */
function drawMirrors(g: Grid, keepHalf: number, towerW: number): void {
  const W = g.width;
  const H = g.height;
  const cx = Math.floor(W / 2);
  const w = Math.max(6, cx - keepHalf - towerW - 4);
  const h = Math.max(10, Math.floor(H * 0.24));
  const y0 = Math.floor(H * 0.52);
  for (const side of [-1, 1] as const) {
    const x0 = side < 0 ? towerW + 2 : W - towerW - 2 - w;
    shape(
      g,
      x0,
      y0,
      w,
      h,
      (x, y) => !((x === 0 || x === w - 1) && (y === 0 || y === h - 1)),
      (x, y) => {
        const streak = side < 0 ? x + y : w - 1 - x + y;
        if (streak % 7 === 2 || streak % 7 === 3) return tone(GLASS, 0);
        return tone(GLASS, y < h / 3 ? 1 : y < (2 * h) / 3 ? 2 : 3);
      },
      OUTLINE,
    );
  }
}

/** Las barras del gráfico de Estela: azul noche, lavanda y dorado pálido, con rayas de cuadradito. */
const BARS = [ramp('#b9c6da', '#8fa0bf', '#6b7c9e', '#4a5878'), ramp('#d8c8f6', '#b9a7e8', '#9482c8', '#6c5ca0'), ramp('#fff3c4', '#f2d77a', '#d6b44a', '#a8862a')];

/**
 * Tres barras de gráfico a cada lado del portón (el Observatorio de las Nubes):
 * baja, mediana y alta, con una raya cada pocos píxeles para que se cuenten los
 * cuadraditos, como en las barras de los ejercicios.
 */
function drawBars(g: Grid, keepHalf: number, towerW: number): void {
  const W = g.width;
  const H = g.height;
  const cx = Math.floor(W / 2);
  const room = cx - keepHalf - towerW - 4;
  const bw = Math.max(3, Math.floor(room / 3) - 1);
  const base = H - 3;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 3; i++) {
      const h = Math.floor(H * (0.12 + i * 0.08));
      const k = side < 0 ? i : 2 - i;
      const x0 = side < 0 ? towerW + 2 + k * (bw + 1) : W - towerW - 2 - (k + 1) * (bw + 1) + 1;
      shape(g, x0, base - h, bw, h, () => true, (x, y) => ((h - y) % 5 === 0 ? tone(BARS[i] as Ramp, 3) : tone(BARS[i] as Ramp, x === 0 ? 0 : 1)), OUTLINE);
    }
  }
}

const DARK = hex('#24212a');

export function isCastleStyle(id: string | undefined): id is CastleStyle {
  return id !== undefined && (CASTLE_STYLES as readonly string[]).includes(id);
}

/** Piedra en hiladas de 4 px con juntas alternas; más clara a la izquierda. */
function masonry(wall: Ramp, x0: number, x1: number, top: number) {
  return (x: number, y: number): number => {
    const row = Math.floor((y - top) / 4);
    const joint = Math.floor(y - top) % 4 === 3 || (Math.floor(x) + (row % 2) * 4) % 8 === 0;
    const span = x1 - x0;
    const base = x < x0 + span * 0.3 ? 0 : x > x1 - span * 0.25 ? 2 : 1;
    return tone(wall, joint ? base + 1 : base);
  };
}

/** Un muro (o torre) con almenas arriba: de `x0` a `x1`, desde `top` hasta abajo del todo. */
function wall(g: Grid, look: CastleLook, x0: number, x1: number, top: number): void {
  shape(g, 0, 0, g.width, g.height,
    (x, y) => x >= x0 && x <= x1 && y <= g.height - 0.5 && (y >= top + 4 || (y >= top && Math.floor((x - x0) / 4) % 2 === 0)),
    masonry(look.wall, x0, x1, top), OUTLINE);
}

/** Tejado en punta (o cúpula) sobre una torre de `x0` a `x1`, con la base en `base`. Devuelve la punta. */
function roof(g: Grid, look: CastleLook, x0: number, x1: number, base: number, height: number): { x: number; y: number } {
  const cx = (x0 + x1 + 1) / 2;
  const half = (x1 - x0) / 2 + 2;
  const top = base - height;
  shape(g, 0, 0, g.width, g.height,
    (x, y) => {
      if (y < top || y > base) return false;
      const t = (y - top) / height;
      const w = look.domes ? half * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))) : 1 + t * (half - 1);
      return Math.abs(x - cx) <= w;
    },
    (x, y) => {
      const seam = !look.domes && Math.floor(y - top) % 3 === 2;
      const side = x < cx - half * 0.35 ? 0 : x > cx + half * 0.3 ? 2 : 1;
      return tone(look.roof, seam ? side + 1 : side);
    }, OUTLINE);
  return { x: Math.floor(cx), y: top };
}

/** Banderita en lo alto de un tejado. */
function flag(g: Grid, look: CastleLook, tip: { x: number; y: number }): void {
  for (let y = tip.y - 6; y <= tip.y; y++) setPx(g, tip.x, y, OUTLINE);
  for (let y = 0; y < 3; y++) for (let x = 1; x <= 4 - y; x++) setPx(g, tip.x + x, tip.y - 6 + y, tone(look.flag, x === 1 ? 1 : 2));
}

/** Ventana estrecha (aspillera). */
function slit(g: Grid, x: number, y: number): void {
  for (let dy = 0; dy < 4; dy++) setPx(g, x, y + dy, DARK);
}

/** Ventana en arco del campanario, con la campana dorada si ha vuelto. */
function belfry(g: Grid, cx: number, top: number, bell: boolean): void {
  shape(g, cx - 6, top, 12, 12,
    (x, y) => (y >= 4 ? x >= 1 && x <= 11 : Math.hypot(x - 6, y - 5) <= 5.2) && y <= 11.5,
    () => DARK, OUTLINE);
  if (!bell) return;
  const gold = CREATURE_RAMPS.amarillo;
  shape(g, cx - 4, top + 2, 8, 9,
    (x, y) => {
      if (y < 1) return Math.abs(x - 4) <= 1;
      const w = 1.5 + (y / 8) * 2.6;
      return Math.abs(x - 4) <= w && y <= 7.5;
    },
    (x) => tone(gold, x < 3 ? 0 : x > 5 ? 2 : 1), OUTLINE);
  setPx(g, cx, top + 10, GOLD);
}

/** Puerta abierta en arco, abajo en el centro: ocupa la casilla del medio (la `R` del mapa). */
function door(g: Grid, look: CastleLook, cx: number): void {
  const H = g.height;
  shape(g, cx - 7, H - 15, 14, 15,
    (x, y) => (y >= 6 ? x >= 1 && x <= 13 : Math.hypot(x - 7, y - 7) <= 6.5),
    () => DARK, OUTLINE);
  // Marco de piedra clara y escalón.
  for (let x = cx - 6; x <= cx + 5; x++) setPx(g, x, H - 1, tone(look.wall, 1));
  // Las hojas de madera abiertas a los lados.
  const wood = MATERIAL.corteza;
  for (let y = H - 10; y < H - 1; y++) {
    setPx(g, cx - 6, y, tone(wood, 0));
    setPx(g, cx + 5, y, tone(wood, 1));
  }
}

/**
 * Un aspa del molino: el palo de madera desde el eje y la lona a un lado, con
 * sus listones. Las cuatro iguales: un molino que corta justo (si están
 * torcidas, es cosa del Borrón, y eso se cuenta en la historia, no aquí).
 */
function sail(g: Grid, hub: { x: number; y: number }, dx: number, dy: number, length: number): void {
  const wood = MATERIAL.corteza;
  const cloth = ramp('#fbf3dc', '#eadcb6', '#cdbb8e', '#a8946a');
  for (let i = 3; i <= length; i++) {
    const x = Math.round(hub.x + dx * i);
    const y = Math.round(hub.y + dy * i);
    // La lona, a la derecha del palo (girando como las agujas del reloj).
    if (i >= 6) {
      for (let w = 1; w <= 5; w++) {
        const lx = Math.round(hub.x + dx * i - dy * w);
        const ly = Math.round(hub.y + dy * i + dx * w);
        const lath = i % 4 === 0 || w === 5;
        setPx(g, lx, ly, lath ? tone(wood, 1) : tone(cloth, w < 3 ? 0 : 1));
      }
    }
    setPx(g, x, y, tone(wood, 2));
  }
}

/** El Molino de los Trozos: torre redonda que se estrecha, tejado en cono, cuatro aspas y la puerta abajo. */
function drawMill(g: Grid, look: CastleLook, bell: boolean): Grid {
  const W = g.width;
  const H = g.height;
  const cx = Math.floor(W / 2);
  const top = Math.floor(H * 0.34);
  // La torre: más ancha abajo, como los molinos de verdad.
  shape(g, 0, 0, W, H,
    (x, y) => {
      if (y < top || y > H - 0.5) return false;
      const t = (y - top) / (H - top);
      return Math.abs(x - cx) <= W * 0.17 + t * W * 0.09;
    },
    masonry(look.wall, cx - W * 0.26, cx + W * 0.26, top), OUTLINE);
  const tip = roof(g, look, Math.floor(cx - W * 0.17), Math.ceil(cx + W * 0.17) - 1, top + 1, Math.floor(H * 0.2));
  flag(g, look, tip);
  belfry(g, cx, top + 14, bell);
  door(g, look, cx);
  // Las aspas, en aspa (X), por delante de la torre.
  const hub = { x: cx, y: top + 4 };
  const length = Math.min(Math.floor(W / 2) - 3, Math.floor(H * 0.42));
  const d = Math.SQRT1_2;
  for (const [dx, dy] of [[d, -d], [d, d], [-d, d], [-d, -d]] as const) sail(g, hub, dx, dy, length);
  shape(g, hub.x - 2, hub.y - 2, 5, 5, (x, y) => Math.hypot(x - 2, y - 2) <= 2.2, () => tone(MATERIAL.corteza, 0), OUTLINE);
  return g;
}

/**
 * El Castillo del Mercado: una balanza. Dos torres iguales con tejado de latón,
 * unidas arriba por el brazo de la balanza; en medio, el fiel con la campana, y
 * de cada punta del brazo cuelga un plato. Las dos torres a la misma altura: la
 * balanza está en equilibrio.
 */
function drawBalance(g: Grid, look: CastleLook, bell: boolean): Grid {
  const W = g.width;
  const H = g.height;
  const cx = Math.floor(W / 2);
  const towerW = Math.max(12, Math.floor(W * 0.2));
  const top = Math.floor(H * 0.4);
  // El cuerpo bajo, entre las torres, con la puerta.
  wall(g, look, towerW - 2, W - towerW + 1, Math.floor(H * 0.58));
  for (const [x0, x1] of [[2, towerW + 1], [W - towerW - 2, W - 3]] as const) {
    wall(g, look, x0, x1, top);
    const tip = roof(g, look, x0, x1, top + 1, Math.floor(H * 0.16));
    flag(g, look, tip);
    slit(g, Math.floor((x0 + x1) / 2), top + 10);
  }
  // El fiel: un pilar en el centro que sube hasta el brazo, con la campana.
  const beamY = Math.floor(H * 0.16);
  shape(g, cx - 5, beamY, 10, Math.floor(H * 0.58) - beamY + 2, () => true, masonry(look.wall, cx - 5, cx + 5, beamY), OUTLINE);
  belfry(g, cx, beamY + 4, bell);
  // El brazo de latón, de lado a lado, y los dos platos colgando de cadenas.
  const brass = look.roof;
  shape(g, 3, beamY - 2, W - 6, 4, () => true, (_x, y) => tone(brass, y < 1 ? 0 : 2), OUTLINE);
  for (const px of [6, W - 7]) {
    for (let y = beamY + 2; y < beamY + 8; y++) setPx(g, px, y, OUTLINE);
    shape(g, px - 5, beamY + 8, 11, 4, (x, y) => y <= 1 || Math.abs(x - 5) <= 5 - (y - 1) * 1.5, (x) => tone(brass, x < 4 ? 0 : 1), OUTLINE);
  }
  // Punta del fiel, dorada.
  shape(g, cx - 2, beamY - 6, 5, 5, (x, y) => Math.abs(x - 2) <= y / 2 + 0.5, () => GOLD, OUTLINE);
  door(g, look, cx);
  return g;
}

/** Dibuja la fachada de un castillo del tamaño de sus casillas (`width` × `height`). `bell`: ya ha vuelto su campana. */
export function drawCastle(style: CastleStyle, width: number, height: number, bell: boolean): Grid {
  const look = LOOKS[style];
  const W = width * TILE_PX;
  const H = height * TILE_PX;
  const g = newGrid(W, H);
  const cx = Math.floor(W / 2);
  if (look.mill) return drawMill(g, look, bell);
  if (look.balance) return drawBalance(g, look, bell);
  if (width <= 3) {
    // Una torre alta (la de las Restas): cuerpo, tejado, campanario y puerta.
    const x0 = 6;
    const x1 = W - 7;
    wall(g, look, x0, x1, 22);
    const tip = roof(g, look, x0, x1, 24, 20);
    flag(g, look, tip);
    belfry(g, cx, 32, bell);
    slit(g, x0 + 5, 50);
    slit(g, x1 - 5, 50);
    door(g, look, cx);
    return g;
  }
  // Un castillo ancho: muralla, dos torres a los lados y el torreón del centro.
  const towerW = Math.max(14, Math.floor(W * 0.22));
  wall(g, look, towerW - 2, W - towerW + 1, Math.floor(H * 0.45));
  for (const [x0, x1] of [[1, towerW], [W - towerW - 1, W - 2]] as const) {
    const top = Math.floor(H * 0.32);
    wall(g, look, x0, x1, top);
    const tip = roof(g, look, x0, x1, top + 1, Math.floor(H * 0.25));
    flag(g, look, tip);
    slit(g, Math.floor((x0 + x1) / 2), top + 12);
  }
  const keepHalf = Math.floor(W * 0.16);
  const keepTop = Math.floor(H * 0.12);
  wall(g, look, cx - keepHalf, cx + keepHalf - 1, keepTop);
  belfry(g, cx, keepTop + 6, bell);
  if (look.mirrors) drawMirrors(g, keepHalf, towerW);
  if (look.bars) drawBars(g, keepHalf, towerW);
  door(g, look, cx);
  return g;
}
