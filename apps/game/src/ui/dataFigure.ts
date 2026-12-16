import { DATA_ITEMS, type DataFigure, type DataItem, type DataRow, type ExerciseFigure, type Locale } from '@kalku/exercises';
import './data.css';

/**
 * Los dibujos de los datos (Observatorio de las Nubes, debate de cuatro del 15 dic):
 * sobre papel claro, barras verticales anchas que salen de un 0 marcado, rejilla gris
 * clara con un número en cada raya y sin el número encima de la barra (leerlo es el
 * ejercicio). La barra va hecha de cuadraditos que se pueden contar. Debajo de cada
 * barra, el dibujo y el nombre: el color nunca es la única pista (cada criatura tiene
 * también su trama). Palitos gruesos con hueco entre grupos, pictograma en casillas
 * fijas (un dibujo vale 1) y tabla de dos columnas con filas alternas. SVG nítido,
 * para que se pueda imprimir tal cual.
 */
const SVG = 'http://www.w3.org/2000/svg';

/** Color y trama de cada criatura del cielo (las noches van todas en azul noche). */
const LOOK: Readonly<Record<DataItem, { fill: string; pattern: 'plain' | 'dots' | 'stripes' | 'waves' }>> = {
  cloud: { fill: '#b9c6da', pattern: 'plain' },
  star: { fill: '#f2c94c', pattern: 'dots' },
  kite: { fill: '#e57a6a', pattern: 'stripes' },
  moon: { fill: '#b9a7e8', pattern: 'waves' },
  'night-1': { fill: '#7c8fc9', pattern: 'plain' },
  'night-2': { fill: '#7c8fc9', pattern: 'plain' },
  'night-3': { fill: '#7c8fc9', pattern: 'plain' },
};

export function dataFigure(figure: DataFigure, locale: Locale): HTMLElement {
  const box = document.createElement('div');
  box.className = `data-figure data-${figure.kind}`;
  box.setAttribute('aria-hidden', 'true');
  switch (figure.kind) {
    case 'tally':
      box.append(tally(figure.count));
      break;
    case 'dice':
      box.append(dice(figure.rolls));
      break;
    case 'chart':
      box.append(chart(figure.rows, locale));
      break;
    case 'pictogram':
      box.append(pictogram(figure.rows, locale));
      break;
    case 'table':
      box.append(table(figure.rows, locale));
      break;
    case 'jar':
      box.append(jar(figure.jar, figure.ask, locale));
      break;
  }
  return box;
}

/** ¿Es un dibujo de datos? */
export function isDataFigure(figure: ExerciseFigure): figure is DataFigure {
  return figure.kind === 'tally' || figure.kind === 'dice' || figure.kind === 'chart' || figure.kind === 'pictogram' || figure.kind === 'table' || figure.kind === 'jar';
}

function svg(width: number, height: number): SVGSVGElement {
  const node = document.createElementNS(SVG, 'svg');
  node.setAttribute('viewBox', `0 0 ${width} ${height}`);
  node.setAttribute('width', String(width));
  node.setAttribute('height', String(height));
  defs(node);
  return node;
}

function add(parent: Element, tag: string, attrs: Record<string, string | number>, text?: string): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

/** Las tramas (puntos, rayas, ondas) que acompañan al color. */
function defs(node: SVGSVGElement): void {
  const d = add(node, 'defs', {});
  const dots = add(d, 'pattern', { id: 'data-dots', width: 8, height: 8, patternUnits: 'userSpaceOnUse' });
  add(dots, 'circle', { cx: 4, cy: 4, r: 1.4, fill: 'rgba(42,42,53,0.35)' });
  const stripes = add(d, 'pattern', { id: 'data-stripes', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
  add(stripes, 'rect', { x: 0, y: 0, width: 3, height: 8, fill: 'rgba(42,42,53,0.22)' });
  const waves = add(d, 'pattern', { id: 'data-waves', width: 10, height: 6, patternUnits: 'userSpaceOnUse' });
  add(waves, 'path', { d: 'M0,4 Q2.5,1 5,4 T10,4', fill: 'none', stroke: 'rgba(42,42,53,0.3)', 'stroke-width': 1.2 });
}

/** Un rectángulo con el color de la criatura y, encima, su trama. */
function swatch(parent: Element, item: DataItem, x: number, y: number, w: number, h: number): void {
  const look = LOOK[item];
  add(parent, 'rect', { x, y, width: w, height: h, fill: look.fill, class: 'data-block' });
  if (look.pattern !== 'plain') add(parent, 'rect', { x, y, width: w, height: h, fill: `url(#data-${look.pattern})`, class: 'data-block-pattern' });
}

/** El dibujo pequeño de cada criatura del cielo (o la luna con el número de la noche), centrado en (cx, cy). */
function icon(parent: Element, item: DataItem, cx: number, cy: number, size = 22): void {
  const g = add(parent, 'g', { transform: `translate(${cx} ${cy}) scale(${size / 22})`, class: 'data-icon' });
  const ink = 'var(--ink, #2a2a35)';
  const fill = LOOK[item].fill;
  switch (item) {
    case 'cloud':
      add(g, 'path', { d: 'M-9,5 a5,5 0 0 1 0,-9 a6,6 0 0 1 11,-2 a5,5 0 0 1 7,4 a4,4 0 0 1 0,7 z', fill, stroke: ink, 'stroke-width': 1.6 });
      break;
    case 'star':
      add(g, 'polygon', { points: '0,-10 3,-3 10,-3 4.5,1.5 6.5,9 0,4.5 -6.5,9 -4.5,1.5 -10,-3 -3,-3', fill, stroke: ink, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
      break;
    case 'kite':
      add(g, 'polygon', { points: '0,-10 7,-2 0,8 -7,-2', fill, stroke: ink, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
      add(g, 'path', { d: 'M0,8 q3,3 0,5 q-3,2 0,4', fill: 'none', stroke: ink, 'stroke-width': 1.4 });
      break;
    case 'moon':
      add(g, 'path', { d: 'M2,-9 a9,9 0 1 0 0,18 a4,9 0 0 1 0,-18 z', fill, stroke: ink, 'stroke-width': 1.6 });
      break;
    default:
      add(g, 'circle', { cx: 0, cy: 0, r: 10, fill: '#2f3a66', stroke: ink, 'stroke-width': 1.6 });
      add(g, 'text', { x: 0, y: 5, 'text-anchor': 'middle', class: 'data-night-number' }, item.slice(-1));
  }
}

/** El nombre corto debajo de la barra o al lado de la fila. */
function label(item: DataItem, locale: Locale): string {
  if (item.startsWith('night-')) return `${locale === 'es' ? 'Noche' : 'Nit'} ${item.slice(-1)}`;
  const n = DATA_ITEMS[item].name[locale];
  return n.charAt(0).toUpperCase() + n.slice(1);
}

// ------------------------------------------------------------------ palitos

/** Palitos en grupos de cinco: cuatro de pie y el quinto en diagonal, con aire entre grupos. */
function tally(count: number): SVGSVGElement {
  const groups = Math.ceil(count / 5);
  const GROUP = 46;
  const GAP = 16;
  const width = groups * GROUP + (groups - 1) * GAP + 16;
  const node = svg(width, 70);
  add(node, 'rect', { x: 0, y: 0, width, height: 70, rx: 8, class: 'data-paper' });
  for (let i = 0; i < count; i++) {
    const g = Math.floor(i / 5);
    const k = i % 5;
    const left = 8 + g * (GROUP + GAP);
    // Un poco de temblor fijo, como hecho a mano (siempre igual para el mismo dibujo).
    const wob = ((i * 7) % 3) - 1;
    if (k < 4) add(node, 'line', { x1: left + 6 + k * 10 + wob, y1: 14, x2: left + 6 + k * 10 - wob, y2: 56, class: 'data-tally' });
    else add(node, 'line', { x1: left, y1: 50, x2: left + 44, y2: 20, class: 'data-tally' });
  }
  return node;
}

// ------------------------------------------------------------------ dado

const PIPS: Readonly<Record<number, readonly [number, number][]>> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Las caras del dado de cada tirada, en dos filas como mucho. */
function dice(rolls: readonly number[]): SVGSVGElement {
  const perRow = Math.ceil(rolls.length / 2);
  const SIZE = 30;
  const GAP = 8;
  const width = perRow * (SIZE + GAP) + GAP;
  const height = Math.ceil(rolls.length / perRow) * (SIZE + GAP) + GAP;
  const node = svg(width, height);
  rolls.forEach((face, i) => {
    const x = GAP + (i % perRow) * (SIZE + GAP);
    const y = GAP + Math.floor(i / perRow) * (SIZE + GAP);
    add(node, 'rect', { x, y, width: SIZE, height: SIZE, rx: 6, class: 'data-die' });
    for (const [px, py] of PIPS[face] ?? []) add(node, 'circle', { cx: x + SIZE / 2 + px * 8, cy: y + SIZE / 2 + py * 8, r: 2.8, class: 'data-pip' });
  });
  return node;
}

// ------------------------------------------------------------------ barras

/** Gráfico de barras de 1 en 1: rejilla con un número en cada raya, barras de cuadraditos desde el 0. */
function chart(rows: readonly DataRow[], locale: Locale): SVGSVGElement {
  const top = Math.max(5, ...rows.map((r) => r.value));
  const UNIT = top > 8 ? 15 : 18;
  const BAR = 42;
  const GAP = 28;
  const AXIS = 28;
  const plotTop = 10;
  const plotH = top * UNIT;
  const width = AXIS + rows.length * (BAR + GAP) + 6;
  const height = plotTop + plotH + 56;
  const node = svg(width, height);
  add(node, 'rect', { x: 0, y: 0, width, height, rx: 8, class: 'data-paper' });
  const base = plotTop + plotH;
  for (let v = 0; v <= top; v++) {
    const y = base - v * UNIT;
    add(node, 'line', { x1: AXIS, y1: y, x2: width - 4, y2: y, class: v === 0 ? 'data-zero' : 'data-grid' });
    add(node, 'text', { x: AXIS - 6, y: y + 4.5, 'text-anchor': 'end', class: 'data-axis' }, String(v));
  }
  rows.forEach((row, i) => {
    const x = AXIS + GAP / 2 + i * (BAR + GAP);
    for (let v = 0; v < row.value; v++) swatch(node, row.item, x, base - (v + 1) * UNIT, BAR, UNIT);
    add(node, 'rect', { x, y: base - row.value * UNIT, width: BAR, height: row.value * UNIT, class: 'data-bar-edge' });
    icon(node, row.item, x + BAR / 2, base + 17);
    add(node, 'text', { x: x + BAR / 2, y: base + 44, 'text-anchor': 'middle', class: 'data-label' }, label(row.item, locale));
  });
  return node;
}

// ------------------------------------------------------------------ pictograma

/** Un dibujo por cada una, en casillas fijas para que lo largo se pueda comparar. */
function pictogram(rows: readonly DataRow[], locale: Locale): SVGSVGElement {
  const CELL = 26;
  const NAME = 96;
  const most = Math.max(...rows.map((r) => r.value));
  const width = NAME + most * CELL + 12;
  const height = rows.length * (CELL + 8) + 30;
  const node = svg(width, height);
  add(node, 'rect', { x: 0, y: 0, width, height, rx: 8, class: 'data-paper' });
  rows.forEach((row, i) => {
    const y = 8 + i * (CELL + 8);
    if (i % 2 === 1) add(node, 'rect', { x: 4, y: y - 3, width: width - 8, height: CELL + 6, rx: 4, class: 'data-stripe' });
    add(node, 'text', { x: 8, y: y + CELL / 2 + 5, class: 'data-label data-label-left' }, label(row.item, locale));
    for (let v = 0; v < row.value; v++) icon(node, row.item, NAME + v * CELL + CELL / 2, y + CELL / 2, 20);
  });
  // La leyenda: cada dibujo vale 1.
  const legendY = height - 10;
  icon(node, rows[0]?.item ?? 'star', 18, legendY - 5, 14);
  add(node, 'text', { x: 30, y: legendY, class: 'data-legend' }, '= 1');
  return node;
}

// ------------------------------------------------------------------ tabla

/** Tabla de dos columnas: qué (dibujo y nombre) y cuántas. */
function table(rows: readonly DataRow[], locale: Locale): SVGSVGElement {
  const ROW = 32;
  const width = 220;
  const height = (rows.length + 1) * ROW + 8;
  const node = svg(width, height);
  add(node, 'rect', { x: 0, y: 0, width, height, rx: 8, class: 'data-paper' });
  add(node, 'text', { x: 14, y: 22, class: 'data-head' }, locale === 'es' ? 'Qué' : 'Què');
  add(node, 'text', { x: 166, y: 22, 'text-anchor': 'middle', class: 'data-head' }, locale === 'es' ? 'Cuántas' : 'Quantes');
  add(node, 'line', { x1: 8, y1: ROW, x2: width - 8, y2: ROW, class: 'data-zero' });
  add(node, 'line', { x1: 124, y1: 6, x2: 124, y2: height - 6, class: 'data-grid' });
  rows.forEach((row, i) => {
    const y = ROW + 4 + i * ROW;
    if (i % 2 === 1) add(node, 'rect', { x: 6, y, width: width - 12, height: ROW, class: 'data-stripe' });
    icon(node, row.item, 22, y + ROW / 2, 18);
    add(node, 'text', { x: 38, y: y + ROW / 2 + 5, class: 'data-label data-label-left' }, label(row.item, locale));
    add(node, 'text', { x: 166, y: y + ROW / 2 + 6, 'text-anchor': 'middle', class: 'data-number' }, String(row.value));
  });
  return node;
}

// ------------------------------------------------------------------ el tarro (azar)

/**
 * El tarro de Estela, abierto y entero a la vista (debate del 15 dic): todo lo
 * que hay dentro se ve y se puede contar; nunca se saca nada. Debajo, la
 * criatura por la que se pregunta, con su nombre, en un recuadro aparte.
 */
function jar(rows: readonly DataRow[], asked: DataItem, locale: Locale): SVGSVGElement {
  const items = rows.flatMap((r) => Array.from({ length: r.value }, () => r.item));
  const cols = 4;
  const lines = Math.ceil(items.length / cols);
  const W = 260;
  const cell = 34;
  const top = 26;
  const glassH = lines * cell + 26;
  const H = top + glassH + 62;
  const node = svg(W, H);
  add(node, 'rect', { x: 0, y: 0, width: W, height: H, rx: 10, class: 'data-paper' });
  const x0 = (W - cols * cell) / 2;
  // El cristal: abierto arriba (el borde de la boca), redondeado abajo.
  add(node, 'path', { d: `M${x0 - 14},${top} L${x0 - 14},${top + glassH - 16} Q${x0 - 14},${top + glassH} ${x0 + 2},${top + glassH} L${x0 + cols * cell - 2},${top + glassH} Q${x0 + cols * cell + 14},${top + glassH} ${x0 + cols * cell + 14},${top + glassH - 16} L${x0 + cols * cell + 14},${top}`, class: 'data-jar' });
  add(node, 'line', { x1: x0 - 22, y1: top, x2: x0 + cols * cell + 22, y2: top, class: 'data-jar-lip' });
  items.forEach((item, i) => icon(node, item, x0 + (i % cols) * cell + cell / 2, top + 14 + Math.floor(i / cols) * cell + cell / 2, 26));
  // Por qué se pregunta: el dibujo y su nombre.
  const y = top + glassH + 14;
  add(node, 'rect', { x: W / 2 - 80, y, width: 160, height: 38, rx: 8, class: 'data-ask-box' });
  icon(node, asked, W / 2 - 52, y + 19, 24);
  const one = DATA_ITEMS[asked].name[locale];
  add(node, 'text', { x: W / 2 - 30, y: y + 25, class: 'data-ask-text' }, `¿${one.charAt(0).toUpperCase()}${one.slice(1)}?`);
  return node;
}

