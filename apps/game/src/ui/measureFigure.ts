import { thousands, type ExerciseFigure, type Locale, type MeasureFigure } from '@kalku/exercises';
import './measures.css';

/**
 * Los dibujos de la medida (Castillo del Mercado, debate de cuatro del 15 dic):
 * regla de madera con el objeto desde el 0, balanza en equilibrio con pesas
 * etiquetadas (las de gramos pequeñas y de latón), jarra cilíndrica con una
 * raya cada 100 ml y el agua justo en una raya, y el precio con los billetes
 * con los que pagan. Formas planas en HTML/CSS con contorno oscuro; los
 * números, en letra clara. Un color por magnitud: longitud azul, masa latón,
 * capacidad turquesa, euros dorado. Los billetes no se parecen a las Cifras
 * del juego (son euros de la tendera, no del niño).
 */
export function measureFigure(figure: MeasureFigure, locale: Locale): HTMLElement {
  switch (figure.kind) {
    case 'ruler':
      return ruler(figure.length, figure.max);
    case 'scale':
      return scale(figure.weights);
    case 'jug':
      return jug(figure.ml, figure.max);
    case 'change':
      return change(figure.price, figure.paid, locale);
  }
}

function ruler(length: number, max: number): HTMLElement {
  const box = el('div', 'msr-ruler');
  box.style.setProperty('--max', String(max));
  const thing = el('div', 'msr-ruler-thing');
  thing.style.setProperty('--len', String(length));
  const stick = el('div', 'msr-ruler-stick');
  for (let cm = 0; cm <= max; cm++) {
    const tick = el('span', cm % 5 === 0 ? 'msr-tick msr-tick-big' : 'msr-tick');
    tick.style.setProperty('--at', String(cm));
    tick.append(el('span', 'msr-tick-n', String(cm)));
    stick.append(tick);
  }
  box.append(thing, stick);
  return box;
}

function scale(weights: readonly number[]): HTMLElement {
  const box = el('div', 'msr-scale');
  const beam = el('div', 'msr-beam');
  const left = el('div', 'msr-pan');
  left.append(el('span', 'msr-fruit'), el('span', 'msr-fruit'), el('span', 'msr-fruit'));
  const right = el('div', 'msr-pan');
  for (const w of weights) {
    const weight = el('span', w >= 1000 ? 'msr-weight msr-weight-kg' : 'msr-weight', w >= 1000 ? `${w / 1000} kg` : `${w} g`);
    weight.style.setProperty('--size', String(Math.round(18 + Math.sqrt(w) * 0.9)));
    right.append(weight);
  }
  beam.append(left, el('span', 'msr-pivot'), right);
  box.append(beam, el('div', 'msr-stand'));
  return box;
}

function jug(ml: number, max: number): HTMLElement {
  const box = el('div', 'msr-jug');
  const glass = el('div', 'msr-glass');
  const water = el('div', 'msr-water');
  water.style.height = `${(ml / max) * 100}%`;
  glass.append(water);
  const marks = el('div', 'msr-marks');
  for (let v = 100; v <= max; v += 100) {
    const mark = el('span', 'msr-mark');
    mark.style.bottom = `${(v / max) * 100}%`;
    // Número solo en el medio litro y en el litro: el resto de rayas se cuentan (de 100 en 100).
    if (v === 500 || v === max) mark.append(el('span', 'msr-mark-n', v === 1000 ? '1 L' : `${v} ml`));
    marks.append(mark);
  }
  glass.append(marks);
  box.append(glass, el('span', 'msr-handle'));
  return box;
}

function change(price: number, paid: readonly number[], locale: Locale): HTMLElement {
  const box = el('div', 'msr-change');
  const tag = el('div', 'msr-tag');
  tag.append(el('span', 'msr-tag-word', locale === 'es' ? 'cuesta' : 'costa'), el('span', 'msr-tag-price', `${thousands(price)} €`));
  const tray = el('div', 'msr-tray');
  tray.append(el('span', 'msr-tag-word', locale === 'es' ? 'pagan' : 'paguen'));
  for (const v of paid) tray.append(el('span', `msr-note msr-note-${v}`, `${v} €`));
  box.append(tag, tray);
  return box;
}

/** ¿Es un dibujo de medida (y no de fracciones)? */
export function isMeasureFigure(figure: ExerciseFigure): figure is MeasureFigure {
  return figure.kind === 'ruler' || figure.kind === 'scale' || figure.kind === 'jug' || figure.kind === 'change';
}

/** «▢ cm»: la casilla con su unidad escrita al lado, siempre (debate). */
export function unitBlank(unit: string, lead?: string): HTMLElement {
  const line = el('p', 'msr-blank');
  // `lead`: lo que va delante de la casilla («1▢25» del Cero, en el final).
  if (lead) line.append(el('span', 'msr-unit', lead));
  line.append(el('span', 'msr-box', '▢'), el('span', 'msr-unit', unit));
  line.setAttribute('aria-hidden', 'true');
  return line;
}

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}
