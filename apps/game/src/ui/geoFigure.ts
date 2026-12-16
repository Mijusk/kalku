import type { ExerciseFigure, GeoFigure, GridPoint } from '@kalku/exercises';
import './geometry.css';

/**
 * Los dibujos de la geometría (Castillo de los Espejos, debate de cuatro del 15 dic):
 * figuras planas con contorno grueso y relleno plano, cuadrícula gris clara de casillas
 * de 28 px, eje vertical en discontinua amarilla (color faro) y la mitad que falta vacía,
 * nunca en fantasma. Sin números en los lados ni puntos en los vértices: contar es el
 * ejercicio. El recorrido sale del faro y llega a la barca con flechas; nunca se dice
 * derecha ni izquierda. SVG nítido (no pixelado) para que se pueda imprimir tal cual.
 */
const CELL = 34;
const SVG = 'http://www.w3.org/2000/svg';

export function geoFigure(figure: GeoFigure): HTMLElement {
  const box = document.createElement('div');
  box.className = `geo-figure geo-${figure.kind}`;
  box.setAttribute('aria-hidden', 'true');
  switch (figure.kind) {
    case 'shape':
      box.append(shape(figure.points));
      break;
    case 'grid':
      box.append(grid(figure.cols, figure.rows, figure.cells, figure.axis));
      break;
    case 'path':
      box.append(path(figure.cols, figure.rows, figure.from, figure.legs));
      break;
  }
  return box;
}

/** ¿Es un dibujo de geometría? */
export function isGeoFigure(figure: ExerciseFigure): figure is GeoFigure {
  return figure.kind === 'shape' || figure.kind === 'grid' || figure.kind === 'path';
}

function svg(width: number, height: number): SVGSVGElement {
  const node = document.createElementNS(SVG, 'svg');
  node.setAttribute('viewBox', `-4 -4 ${width + 8} ${height + 8}`);
  node.setAttribute('width', String(width + 8));
  node.setAttribute('height', String(height + 8));
  return node;
}

function add(parent: Element, tag: string, attrs: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent.append(node);
  return node;
}

function shape(points: readonly GridPoint[]): SVGSVGElement {
  const node = svg(140, 140);
  const scaled = points.map(([x, y]) => `${(x * 1.4).toFixed(1)},${(y * 1.4).toFixed(1)}`).join(' ');
  add(node, 'polygon', { points: scaled, class: 'geo-fill', 'stroke-linejoin': 'round' });
  return node;
}

function lines(node: SVGSVGElement, cols: number, rows: number): void {
  for (let x = 0; x <= cols; x++) add(node, 'line', { x1: x * CELL, y1: 0, x2: x * CELL, y2: rows * CELL, class: 'geo-line' });
  for (let y = 0; y <= rows; y++) add(node, 'line', { x1: 0, y1: y * CELL, x2: cols * CELL, y2: y * CELL, class: 'geo-line' });
}

function grid(cols: number, rows: number, cells: readonly GridPoint[], axis: number | undefined): SVGSVGElement {
  const node = svg(cols * CELL, rows * CELL);
  add(node, 'rect', { x: 0, y: 0, width: cols * CELL, height: rows * CELL, class: 'geo-paper' });
  lines(node, cols, rows);
  for (const [x, y] of cells) add(node, 'rect', { x: x * CELL, y: y * CELL, width: CELL, height: CELL, class: axis === undefined ? 'geo-cell' : 'geo-cell geo-cell-mirror' });
  if (axis === undefined) {
    // El borde de la figura, grueso: lo que se cuenta en el perímetro.
    const filled = new Set(cells.map(([x, y]) => `${x},${y}`));
    for (const [x, y] of cells) {
      const px = x * CELL;
      const py = y * CELL;
      if (!filled.has(`${x},${y - 1}`)) add(node, 'line', { x1: px, y1: py, x2: px + CELL, y2: py, class: 'geo-edge' });
      if (!filled.has(`${x},${y + 1}`)) add(node, 'line', { x1: px, y1: py + CELL, x2: px + CELL, y2: py + CELL, class: 'geo-edge' });
      if (!filled.has(`${x - 1},${y}`)) add(node, 'line', { x1: px, y1: py, x2: px, y2: py + CELL, class: 'geo-edge' });
      if (!filled.has(`${x + 1},${y}`)) add(node, 'line', { x1: px + CELL, y1: py, x2: px + CELL, y2: py + CELL, class: 'geo-edge' });
    }
  } else {
    add(node, 'line', { x1: axis * CELL, y1: -4, x2: axis * CELL, y2: rows * CELL + 4, class: 'geo-axis' });
  }
  return node;
}

function path(cols: number, rows: number, from: GridPoint, legs: readonly GridPoint[]): SVGSVGElement {
  const node = svg(cols * CELL, rows * CELL);
  add(node, 'rect', { x: 0, y: 0, width: cols * CELL, height: rows * CELL, class: 'geo-sea' });
  lines(node, cols, rows);
  const center = ([x, y]: GridPoint): [number, number] => [x * CELL + CELL / 2, y * CELL + CELL / 2];
  let at: GridPoint = from;
  const stops: GridPoint[] = [from];
  for (const [dx, dy] of legs) {
    at = [at[0] + dx, at[1] + dy];
    stops.push(at);
  }
  const marker = add(node, 'defs', {});
  const head = add(marker, 'marker', { id: 'geo-head', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 4, markerHeight: 4, orient: 'auto' });
  add(head, 'path', { d: 'M0,0 L10,5 L0,10 z', class: 'geo-head' });
  // Una flecha por tramo y una huella en cada casilla pisada (se cuentan las huellas, no la salida).
  for (let i = 1; i < stops.length; i++) {
    const [x1, y1] = center(stops[i - 1] as GridPoint);
    const [x2, y2] = center(stops[i] as GridPoint);
    add(node, 'line', { x1, y1, x2, y2, class: 'geo-route', 'marker-end': 'url(#geo-head)' });
  }
  let [fx, fy] = from;
  for (const [dx, dy] of legs) {
    const n = Math.abs(dx) + Math.abs(dy);
    for (let s = 1; s <= n; s++) {
      fx += Math.sign(dx);
      fy += Math.sign(dy);
      if (s === n && fx === at[0] && fy === at[1]) continue;
      const [cx, cy] = center([fx, fy]);
      add(node, 'circle', { cx, cy, r: 3.5, class: 'geo-step' });
    }
  }
  lighthouse(node, center(from));
  boat(node, center(at));
  return node;
}

/** El faro, en píxeles grandes: torre a rayas y la luz amarilla (dibujado a 1,6 para que se vea bien). */
function lighthouse(node: SVGSVGElement, [cx, cy]: [number, number]): void {
  const g = add(node, 'g', { transform: `translate(${cx} ${cy}) scale(1.6)` });
  add(g, 'rect', { x: -4, y: -6, width: 8, height: 16, class: 'geo-tower' });
  add(g, 'rect', { x: -4, y: -1, width: 8, height: 4, class: 'geo-tower-band' });
  add(g, 'rect', { x: -5, y: -10, width: 10, height: 5, class: 'geo-lamp' });
  add(g, 'rect', { x: -3, y: -12, width: 6, height: 2, class: 'geo-tower-band' });
}

/** La barca: casco marrón y vela blanca (a 1,6, como el faro). */
function boat(node: SVGSVGElement, [cx, cy]: [number, number]): void {
  const g = add(node, 'g', { transform: `translate(${cx} ${cy}) scale(1.6)` });
  add(g, 'path', { d: 'M-10,3 L10,3 L6,9 L-6,9 z', class: 'geo-hull' });
  add(g, 'path', { d: 'M0,-10 L0,2 L8,2 z', class: 'geo-sail' });
}
