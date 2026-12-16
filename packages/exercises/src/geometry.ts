import type { Rng } from './rng.js';
import type { Exercise, GeoFigure, GridPoint, Hint, Locale, Localized, Operator } from './types.js';

/**
 * Geometría de 3.º a nivel de inicio (Castillo de los Espejos, debate de
 * cuatro del 15 dic: /mnt/project-files/castillo-espejos/debate/conclusiones.md).
 *
 * - `geo-sides`: lados y vértices de una figura plana (3 a 6), a veces girada.
 * - `geo-perimeter`: el borde de una figura en cuadrícula, contando palitos (≤ 18).
 * - `geo-symmetry`: cuántos cuadritos faltan para completar la mitad simétrica (eje vertical).
 * - `geo-path`: cuántas casillas hay del faro a la barca (≤ 10, 2 giros como mucho).
 *
 * Reglas del debate: todo numérico (tocar una de tres se aplaza), sin números
 * en el dibujo, nunca «derecha» ni «izquierda» en el enunciado (lateralidad a
 * los 8 años: el recorrido se cuenta, no se orienta), eje siempre vertical,
 * caras de los cuerpos y ángulos rectos para 4.º. La cuenta real va en
 * «a op b = c» con la respuesta en `c`; el enunciado se entiende sin dibujo
 * (papel y pizarra) y en el juego sale el dibujo con su pregunta corta.
 */

const L = (es: string, ca: string): Localized => ({ es, ca });
const t = (locale: Locale, es: string, ca: string): string => (locale === 'es' ? es : ca);

/** Lo que devuelve un generador de geometría, antes de ser `Exercise`. */
export interface GeoOperation {
  a: number;
  b: number;
  c: number;
  operator: Operator;
  story: Localized;
  ask: Localized;
  figure: GeoFigure;
}

/** Baraja con semilla (Fisher-Yates). */
function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

// ------------------------------------------------------------------ lados y vértices

const SHAPE_NAMES: Readonly<Record<number, Localized>> = {
  3: L('un triángulo', 'un triangle'),
  4: L('un cuadrado', 'un quadrat'),
  5: L('un pentágono', 'un pentàgon'),
  6: L('un hexágono', 'un hexàgon'),
};

/**
 * Los vértices de un polígono de `sides` lados en una caja de 0 a 100. Sin girar,
 * apoyado en un lado; girado, de punta (el cuadrado sigue siendo cuadrado: efecto
 * prototipo, Carme y Elena). Los triángulos, pentágonos y hexágonos pueden ser
 * irregulares; el cuadrado, nunca (si no, ya no se llamaría cuadrado).
 */
export function polygonPoints(sides: number, turn: number, squash: readonly number[] = []): GridPoint[] {
  const flat = Math.PI / 2 + Math.PI / sides;
  const points: [number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const angle = flat + (i * 2 * Math.PI) / sides + (turn * Math.PI) / 180;
    const r = 46 * (squash[i] ?? 1);
    points.push([Math.round(50 + r * Math.cos(angle)), Math.round(50 + r * Math.sin(angle))]);
  }
  return points;
}

/** Lados o vértices: «¿Cuántos lados tiene?». */
export function geoSides(rng: Rng): GeoOperation {
  const sides = rng.int(3, 6);
  const turned = rng.chance(0.45);
  const turn = turned ? rng.pick([20, 30, 45, 60]) : 0;
  const squash = sides === 4 ? [] : Array.from({ length: sides }, () => (rng.chance(0.4) ? 0.7 + rng.int(0, 3) / 10 : 1));
  const vertices = rng.chance(0.5);
  const name = SHAPE_NAMES[sides] as Localized;
  return {
    a: sides,
    b: 1,
    c: sides,
    operator: '*',
    figure: { kind: 'shape', points: polygonPoints(sides, turn, squash) },
    ask: vertices ? L('¿Cuántos vértices (esquinas) tiene?', 'Quants vèrtexs (cantonades) té?') : L('¿Cuántos lados tiene?', 'Quants costats té?'),
    story: vertices
      ? L(`Prisma ha dibujado ${name.es}${turned ? ' de punta' : ''}. ¿Cuántos vértices tiene?`, `En Prisma ha dibuixat ${name.ca}${turned ? ' de punta' : ''}. Quants vèrtexs té?`)
      : L(`Prisma ha dibujado ${name.es}${turned ? ' de punta' : ''}. ¿Cuántos lados tiene?`, `En Prisma ha dibuixat ${name.ca}${turned ? ' de punta' : ''}. Quants costats té?`),
  };
}

// ------------------------------------------------------------------ perímetro

/** Perímetro en palitos de una figura de cuadritos: cada lado de cuadrito que no toca a otro pintado. */
export function gridPerimeter(cells: readonly GridPoint[]): number {
  const key = (x: number, y: number): string => `${x},${y}`;
  const filled = new Set(cells.map(([x, y]) => key(x, y)));
  let edges = 0;
  for (const [x, y] of cells) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!filled.has(key(x + dx, y + dy))) edges++;
  }
  return edges;
}

/** El borde de un rectángulo (y, a veces, una L) en cuadrícula: «¿Cuántos palitos tiene el borde?». */
export function geoPerimeter(rng: Rng): GeoOperation {
  let w = rng.int(1, 5);
  let h = rng.int(1, 4);
  if (w * h < 2) w = 2;
  if (2 * (w + h) > 18) h = 9 - w;
  // La L: al rectángulo le falta la esquina de arriba (solo si cabe una esquina y sigue siendo una figura).
  const corner = w >= 2 && h >= 2 && rng.chance(0.35) ? { cw: rng.int(1, w - 1), ch: rng.int(1, h - 1) } : undefined;
  const cells: GridPoint[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (corner && x >= w - corner.cw && y < corner.ch) continue;
      cells.push([x + 1, y + 1]);
    }
  }
  const perimeter = gridPerimeter(cells);
  const ask = L('¿Cuántos palitos mide el borde?', 'Quants bastonets fa la vora?');
  const story = corner
    ? L(
        `Prisma pinta un rectángulo de ${w} cuadritos de largo y ${h} de alto, pero le quita la esquina de arriba (${corner.cw} de largo y ${corner.ch} de alto). ¿Cuántos lados de cuadrito tiene el borde?`,
        `En Prisma pinta un rectangle de ${w} quadrets de llarg i ${h} d’alt, però li treu la cantonada de dalt (${corner.cw} de llarg i ${corner.ch} d’alt). Quants costats de quadret té la vora?`,
      )
    : L(
        `Prisma pinta un rectángulo de ${w} cuadritos de largo y ${h} de alto. ¿Cuántos lados de cuadrito tiene el borde?`,
        `En Prisma pinta un rectangle de ${w} quadrets de llarg i ${h} d’alt. Quants costats de quadret té la vora?`,
      );
  return { a: 2 * w, b: 2 * h, c: perimeter, operator: '+', figure: { kind: 'grid', cols: w + 2, rows: h + 2, cells }, ask, story };
}

// ------------------------------------------------------------------ simetría

/** Completar la mitad simétrica (eje vertical): «¿Cuántos cuadritos faltan?». */
export function geoSymmetry(rng: Rng): GeoOperation {
  const half = rng.int(2, 3);
  const rows = rng.int(2, half === 2 ? 4 : 6);
  const cols = half * 2;
  const room: GridPoint[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < half; x++) room.push([x, y]);
  const most = Math.min(8, room.length);
  const left = shuffle(rng, room).slice(0, rng.int(2, most));
  const mirror = ([x, y]: GridPoint): GridPoint => [cols - 1 - x, y];
  // Al otro lado ya hay alguno en su sitio (nunca uno mal puesto): faltan de 1 a 8.
  const placed = shuffle(rng, left).slice(0, rng.int(0, left.length - 1)).map(mirror);
  const missing = left.length - placed.length;
  // Sin ninguno al otro lado, la cuenta es «faltan todos» (a × 1): los operandos nunca son 0.
  return {
    a: placed.length === 0 ? missing : left.length,
    b: placed.length === 0 ? 1 : placed.length,
    c: missing,
    operator: placed.length === 0 ? '*' : '-',
    figure: { kind: 'grid', cols, rows, cells: [...left, ...placed], axis: half },
    ask: L('¿Cuántos cuadritos faltan para que sea simétrica?', 'Quants quadrets falten perquè sigui simètrica?'),
    story:
      placed.length === 0
        ? L(
            `A un lado del espejo hay ${left.length} cuadritos pintados y al otro lado ninguno. ¿Cuántos hay que pintar para que sea simétrica?`,
            `A un costat del mirall hi ha ${left.length} quadrets pintats i a l’altre costat cap. Quants se n’han de pintar perquè sigui simètrica?`,
          )
        : L(
            `A un lado del espejo hay ${left.length} cuadritos pintados y al otro ya hay ${placed.length} en su sitio. ¿Cuántos faltan para que sea simétrica?`,
            `A un costat del mirall hi ha ${left.length} quadrets pintats i a l’altre ja n’hi ha ${placed.length} al seu lloc. Quants en falten perquè sigui simètrica?`,
          ),
  };
}

// ------------------------------------------------------------------ recorridos

const PATH_COLS = 7;
const PATH_ROWS = 5;

/** Un recorrido de 1 a 3 tramos rectos (2 giros como mucho), dentro de la cuadrícula y sin volver atrás. */
function buildPath(rng: Rng): { from: GridPoint; legs: GridPoint[] } {
  for (let attempt = 0; attempt < 60; attempt++) {
    const from: GridPoint = [rng.int(0, PATH_COLS - 1), rng.int(0, PATH_ROWS - 1)];
    const count = rng.int(1, 3);
    let [x, y] = from;
    let total = 0;
    let horizontal = rng.chance(0.5);
    const legs: GridPoint[] = [];
    for (let i = 0; i < count; i++) {
      const max = horizontal ? PATH_COLS - 1 : PATH_ROWS - 1;
      const pos = horizontal ? x : y;
      const options: number[] = [];
      for (let len = 1; len <= 5; len++) {
        if (total + len > 10) break;
        if (pos + len <= max) options.push(len);
        if (pos - len >= 0) options.push(-len);
      }
      if (options.length === 0) break;
      const step = rng.pick(options);
      legs.push(horizontal ? [step, 0] : [0, step]);
      if (horizontal) x += step;
      else y += step;
      total += Math.abs(step);
      horizontal = !horizontal;
    }
    if (legs.length > 0 && total >= 2) return { from, legs };
  }
  return { from: [0, 2], legs: [[3, 0]] };
}

/** Casillas de un recorrido: «¿Cuántas casillas anda del faro a la barca?». */
export function geoPath(rng: Rng): GeoOperation {
  const { from, legs } = buildPath(rng);
  const lengths = legs.map(([dx, dy]) => Math.abs(dx) + Math.abs(dy));
  const total = lengths.reduce((s, n) => s + n, 0);
  const first = lengths[0] ?? 0;
  const rest = lengths.slice(1);
  const said = (es: boolean): string => {
    const parts = rest.map((n, i) => (es ? `${i === 0 ? ', gira' : ', vuelve a girar'} y anda ${n}` : `${i === 0 ? ', gira' : ', torna a girar'} i camina ${n}`));
    return parts.join('');
  };
  // Un solo tramo: «a × 1» (los operandos nunca son 0).
  return {
    a: rest.length === 0 ? total : first,
    b: rest.length === 0 ? 1 : total - first,
    c: total,
    operator: rest.length === 0 ? '*' : '+',
    figure: { kind: 'path', cols: PATH_COLS, rows: PATH_ROWS, from, legs },
    ask: L('¿Cuántas casillas anda del faro a la barca?', 'Quantes caselles camina del far a la barca?'),
    story: L(
      `Albert sale del faro y anda ${first} ${first === 1 ? 'casilla' : 'casillas'}${said(true)} hasta la barca. ¿Cuántas casillas anda en total?`,
      `L’Albert surt del far i camina ${first} ${first === 1 ? 'casella' : 'caselles'}${said(false)} fins a la barca. Quantes caselles camina en total?`,
    ),
  };
}

// ------------------------------------------------------------------ pistas

/**
 * Pistas en 3 niveles, según el error típico del debate: el vértice de cierre
 * dos veces, contar cuadritos en vez de palitos (o las esquinas dos veces),
 * desplazar en vez de reflejar, contar la casilla de salida. Nunca dicen la
 * respuesta ni hablan de derecha o izquierda.
 */
export function geoHint(ex: Exercise, level: Hint['level'], locale: Locale): string {
  if (ex.skill === 'geo-sides') {
    if (level === 1) return t(locale, 'Pon el dedo en una esquina y da la vuelta entera a la figura.', 'Posa el dit en una cantonada i fes la volta sencera a la figura.');
    if (level === 2) return t(locale, 'Cuenta cada lado una sola vez: cuando vuelvas a la esquina del principio, para.', 'Compta cada costat un sol cop: quan tornis a la cantonada del principi, para.');
    return t(locale, 'Una figura cerrada tiene tantos vértices como lados.', 'Una figura tancada té tants vèrtexs com costats.');
  }
  if (ex.skill === 'geo-perimeter') {
    if (level === 1) return t(locale, 'El borde no son los cuadritos de dentro: son los palitos de fuera.', 'La vora no són els quadrets de dins: són els bastonets de fora.');
    if (level === 2) return t(locale, 'Recorre el borde con el dedo y cuenta un palito cada vez. En las esquinas no cuentes dos veces.', 'Recorre la vora amb el dit i compta un bastonet cada vegada. A les cantonades no comptis dues vegades.');
    return t(locale, `Arriba y abajo suman ${ex.a}; los dos lados de los costados, ${ex.b}.`, `A dalt i a baix sumen ${ex.a}; els dos costats dels laterals, ${ex.b}.`);
  }
  if (ex.skill === 'geo-symmetry') {
    if (level === 1) return t(locale, 'Imagina que doblas el papel por la línea: cada cuadrito tiene su gemelo al otro lado.', 'Imagina que dobles el paper per la ratlla: cada quadret té el seu bessó a l’altre costat.');
    if (level === 2) return t(locale, 'El gemelo está a la misma distancia de la línea, en la misma fila.', 'El bessó és a la mateixa distància de la ratlla, a la mateixa filera.');
    if (ex.operator === '*') return t(locale, 'Al otro lado no hay ninguno: cada cuadrito pintado necesita su gemelo.', 'A l’altre costat no n’hi ha cap: cada quadret pintat necessita el seu bessó.');
    return t(locale, `Hay ${ex.a} pintados a un lado. Al otro ya hay ${ex.b}. ¿Cuántos le faltan para tener ${ex.a}?`, `N’hi ha ${ex.a} de pintats a un costat. A l’altre ja n’hi ha ${ex.b}. Quants li’n falten per tenir-ne ${ex.a}?`);
  }
  // geo-path
  if (level === 1) return t(locale, 'La casilla del faro no se cuenta: cuenta cada paso que da.', 'La casella del far no es compta: compta cada pas que fa.');
  if (level === 2) return t(locale, 'Cuenta tramo a tramo: primero hasta el primer giro, luego el resto.', 'Compta tram a tram: primer fins al primer gir, després la resta.');
  if (ex.operator === '*') return t(locale, 'Es un solo tramo recto: cuenta las casillas desde la del faro (sin contarla) hasta la barca.', 'És un sol tram recte: compta les caselles des de la del far (sense comptar-la) fins a la barca.');
  return t(locale, `El primer tramo son ${ex.a}. Súmale lo que anda después.`, `El primer tram són ${ex.a}. Suma-hi el que camina després.`);
}

/** «Uni la hace contigo»: los pasos sin la respuesta. */
export function geoSteps(ex: Exercise, locale: Locale): { steps: string[]; head: string } {
  const head = t(locale, 'Lo hacemos juntos:', 'Ho fem junts:');
  return { head, steps: [geoHint(ex, 1, locale), geoHint(ex, 2, locale)] };
}
