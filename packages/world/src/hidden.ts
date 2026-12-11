import { BORDER_SOLID, borderRing } from './border.js';
import { isWalkable } from './pieces.js';
import { walkOpen } from './posts.js';
import type { HiddenKind, HiddenSpec, PlacedHidden, Point, TileKind } from './types.js';

/**
 * Secretos escondidos (#238, acta del debate del mapa, tema 5): solo los
 * encuentra quien busca (sobre todo de 8 a 12 años, con la pista de la
 * veleta). Ninguno hace falta para acabar.
 *
 * - Árbol hueco, mirador y cascada: un claro de 3 × 3 escondido dentro de un
 *   bosque o un roquedal macizo, con un cofre en medio. Se entra por una sola
 *   casilla que parece un árbol (hueco), un matorral (el sendero del mirador)
 *   o una roca con agua cayendo (la cascada). Se ve el claro, pero no por
 *   dónde se entra: «lo veo y no llego» hasta que se encuentra el paso.
 * - Túnel: dos bocas en la roca o al pie de un barranco. Al entrar por una se
 *   sale por la otra, que andando queda lejos (un atajo con misterio).
 *
 * Todo con la misma semilla: el mismo sitio para todos.
 */

/** Casillas del claro escondido: 3 × 3. Con su anillo de bosque o roca alrededor, un bloque de 5 × 5. */
const POCKET = 1;
const BLOCK = POCKET + 1;

/** Casillas libres entre un secreto escondido y los sitios de la historia, los lugares y los atajos. */
export const HIDDEN_GAP = 4;

/** Distancia en el mapa (en cruz) entre las dos bocas de un túnel. */
export const TUNNEL_SPAN = { min: 6, max: 18 } as const;

/** Lo que tiene que ahorrar un túnel: andando, por fuera, al menos esto más que la distancia entre sus bocas. */
export const TUNNEL_SAVING = 24;

/** Lo lejos que puede estar el charco de la cascada de su paso (en cuadro). */
const FALL_REACH = 2;

/** Lo lejos que puede quedar un secreto del sitio que piden los datos (en cruz). */
const NEAR = 24;

/** Lo que necesita `placeHidden` del mapa. */
export interface HiddenGuard {
  readonly width: number;
  readonly height: number;
  /** Casillas que no se tocan (piezas, caminos de salida, atajos y lo que haya alrededor de los sitios de la historia). */
  readonly fixed: Uint8Array;
  /** Desde dónde se tiene que poder llegar al secreto (la entrada). */
  readonly start: number;
  readonly levels?: ArrayLike<number>;
}

/** De qué tiene que estar hecho el bloque del claro escondido. */
function solid(kind: TileKind | undefined): kind is 'tree' | 'rock' {
  return kind === 'tree' || kind === 'rock';
}

/** Si la casilla por la que se entra vale para esta clase de secreto. */
function passageFits(kind: HiddenKind, tiles: readonly TileKind[], i: number, width: number, height: number, block: ReadonlySet<number>): boolean {
  const t = tiles[i];
  if (kind === 'hollowTree') return t === 'tree';
  if (kind === 'lookout') return t === 'tree' || t === 'rock';
  // La cascada: una roca o un árbol con agua cerca (fuera del bloque), por la que cae el agua al charco.
  const x = i % width;
  const y = (i - x) / width;
  for (let dy = -FALL_REACH; dy <= FALL_REACH; dy++) {
    for (let dx = -FALL_REACH; dx <= FALL_REACH; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (!block.has(n) && tiles[n] === 'water') return true;
    }
  }
  return false;
}

/**
 * Coloca un secreto escondido lo más cerca posible de `near` (en casillas del
 * mapa) y lo talla en `tiles`: el claro y su paso (o las bocas del túnel)
 * pasan a hierba. Devuelve undefined si no cabe en ningún sitio.
 */
export function placeHidden(tiles: TileKind[], spec: HiddenSpec, near: Point, guard: HiddenGuard): PlacedHidden | undefined {
  const { width, height, fixed } = guard;
  const open = new Uint8Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) open[i] = isWalkable(tiles[i]) ? 1 : 0;
  const reach = walkOpen(open, width, height, [guard.start]);
  const toPoint = (i: number): Point => ({ x: i % width, y: Math.floor(i / width) });
  const far = (i: number): number => Math.abs((i % width) - near.x) + Math.abs(Math.floor(i / width) - near.y);
  if (spec.kind === 'tunnel') return placeTunnel(tiles, spec, guard, open, reach, far, toPoint);

  let best: { center: number; passage: number; outside: number; score: number } | undefined;
  for (let y = BLOCK; y < height - BLOCK; y++) {
    for (let x = BLOCK; x < width - BLOCK; x++) {
      const center = y * width + x;
      // Solo cerca del sitio que piden los datos: así la pista de la veleta cae en su cuadro.
      const score = far(center);
      if (score > NEAR || (best && score >= best.score)) continue;
      // El claro, dentro de la parte que se puede pisar (no en los anillos de fuera del borde).
      if (borderRing(x - POCKET, y - POCKET, width, height) < BORDER_SOLID || borderRing(x + POCKET, y + POCKET, width, height) < BORDER_SOLID) continue;
      if (!solid(tiles[center])) continue;
      const block = new Set<number>();
      let ok = true;
      for (let dy = -BLOCK; dy <= BLOCK && ok; dy++) {
        for (let dx = -BLOCK; dx <= BLOCK; dx++) {
          const i = (y + dy) * width + x + dx;
          if (fixed[i] || !solid(tiles[i])) {
            ok = false;
            break;
          }
          block.add(i);
        }
      }
      if (!ok) continue;
      // El paso: en medio de un lado del anillo, con una casilla que se pisa (y a la que se llega) delante.
      for (const [dx, dy] of [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ] as const) {
        const passage = (y + dy * BLOCK) * width + x + dx * BLOCK;
        const outside = (y + dy * (BLOCK + 1)) * width + x + dx * (BLOCK + 1);
        if (!open[outside] || (reach[outside] ?? -1) < 0 || fixed[outside]) continue;
        if (!passageFits(spec.kind, tiles, passage, width, height, block)) continue;
        best = { center, passage, outside, score };
        break;
      }
    }
  }
  if (!best) return undefined;
  const cx = best.center % width;
  const cy = (best.center - cx) / width;
  // El anillo, todo de una cosa (la que más haya): árboles o rocas, sin ninguno suelto.
  const ring: number[] = [];
  for (let dy = -BLOCK; dy <= BLOCK; dy++) for (let dx = -BLOCK; dx <= BLOCK; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === BLOCK) ring.push((cy + dy) * width + cx + dx);
  const trees = ring.filter((i) => tiles[i] === 'tree').length;
  const kind: TileKind = spec.kind === 'hollowTree' || trees * 2 >= ring.length ? 'tree' : 'rock';
  for (const i of ring) tiles[i] = kind;
  // Lo que se tocaba con el anillo y era de la otra cosa podría quedar suelto: pasa a ser como el anillo.
  for (const i of ring) {
    for (const n of [i - width, i + width, i - 1, i + 1]) {
      const t = tiles[n];
      if (fixed[n] || (t !== 'tree' && t !== 'rock') || t === kind) continue;
      if (![n - width, n + width, n - 1, n + 1].some((m) => tiles[m] === t)) tiles[n] = kind;
    }
  }
  const pocket: Point[] = [];
  for (let dy = -POCKET; dy <= POCKET; dy++) {
    for (let dx = -POCKET; dx <= POCKET; dx++) {
      tiles[(cy + dy) * width + cx + dx] = 'grass';
      pocket.push({ x: cx + dx, y: cy + dy });
    }
  }
  const disguise = tiles[best.passage] ?? 'tree';
  tiles[best.passage] = 'grass';
  return {
    id: spec.id,
    kind: spec.kind,
    passage: [toPoint(best.passage)],
    disguise,
    pocket,
    chest: toPoint(best.center),
    exits: [toPoint(best.outside)],
  };
}

/** Las dos bocas de un túnel: en la roca, en un barranco o entre los árboles (una madriguera), cada una con una sola casilla que se pisa delante. */
function placeTunnel(
  tiles: TileKind[],
  spec: HiddenSpec,
  guard: HiddenGuard,
  open: Uint8Array,
  reach: Int32Array,
  far: (i: number) => number,
  toPoint: (i: number) => Point,
): PlacedHidden | undefined {
  const { width, height, fixed } = guard;
  /** Una boca: roca, barranco o árbol, con una sola vecina que se pisa (a la que se llega) y nada más alrededor que se pise. */
  const mouths: { cell: number; outside: number }[] = [];
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if ((t !== 'rock' && t !== 'cliff' && t !== 'tree') || fixed[i]) continue;
    const x = i % width;
    const y = (i - x) / width;
    if (borderRing(x, y, width, height) < BORDER_SOLID) continue;
    const around = [y > 0 ? i - width : -1, y < height - 1 ? i + width : -1, x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1];
    const walk = around.filter((n) => n >= 0 && open[n] === 1);
    if (walk.length !== 1) continue;
    const outside = walk[0] as number;
    if ((reach[outside] ?? -1) < 0 || fixed[outside]) continue;
    // Abrir la boca no puede dejar suelto un árbol, una roca o agua de al lado (que solo se tocaba con ella).
    const loosens = around.some((n) => {
      const k = tiles[n];
      return n >= 0 && (k === 'tree' || k === 'rock' || k === 'water') && ![n - width, n + width, n - 1, n + 1].some((m) => m !== i && tiles[m] === k);
    });
    if (loosens) continue;
    mouths.push({ cell: i, outside });
  }
  // Mejor en la roca o en el barranco que entre los árboles; y cuanto más cerca del sitio que piden los datos, mejor.
  const treeMouth = (m: { cell: number }): number => (tiles[m.cell] === 'tree' ? 1 : 0);
  mouths.sort((a, b) => treeMouth(a) - treeMouth(b) || far(a.cell) - far(b.cell) || a.cell - b.cell);
  for (const a of mouths.filter((m) => far(m.cell) <= NEAR).slice(0, 30)) {
    const dist = walkOpen(open, width, height, [a.outside]);
    const ax = a.cell % width;
    const ay = (a.cell - ax) / width;
    let best: { m: (typeof mouths)[number]; gain: number } | undefined;
    for (const b of mouths) {
      const span = Math.abs((b.cell % width) - ax) + Math.abs(Math.floor(b.cell / width) - ay);
      if (span < TUNNEL_SPAN.min || span > TUNNEL_SPAN.max || b.outside === a.outside) continue;
      const gain = (dist[b.outside] ?? -1) - span;
      if ((dist[b.outside] ?? -1) < 0 || gain < TUNNEL_SAVING) continue;
      if (!best || gain > best.gain) best = { m: b, gain };
    }
    if (!best) continue;
    const b = best.m;
    const disguise = tiles[a.cell] ?? 'rock';
    tiles[a.cell] = 'grass';
    tiles[b.cell] = 'grass';
    return {
      id: spec.id,
      kind: 'tunnel',
      passage: [toPoint(a.cell), toPoint(b.cell)],
      disguise,
      pocket: [],
      exits: [toPoint(a.outside), toPoint(b.outside)],
    };
  }
  return undefined;
}
