import { fractionWords, type Exercise, type FractionFigure, type Locale } from '@kalku/exercises';
import './fractions.css';

/**
 * Los dibujos de las fracciones (Molino de los Trozos, debate del 15 dic):
 * barras de trozos iguales y panecillos en grupos. Nunca llevan números dentro,
 * porque contar los trozos es el ejercicio. Pintado en dorado trigo y sin
 * pintar en crema punteada: se distingue también sin color.
 */
export function fractionFigure(figure: FractionFigure): HTMLElement {
  if (figure.kind === 'bar') return bar(figure.parts, figure.shaded);
  if (figure.kind === 'bars') {
    const box = el('div', 'frac-bars');
    // La de arriba con un trozo pintado; la de abajo, también (en un reparto) o vacía (cuántos caben).
    box.append(bar(figure.parts[0], [0]), bar(figure.parts[1], [0]));
    return box;
  }
  const box = el('div', 'frac-groups');
  for (let g = 0; g < figure.groups; g++) {
    const group = el('div', g < figure.taken ? 'frac-group frac-group-taken' : 'frac-group');
    for (let i = 0; i < figure.each; i++) group.append(el('span', 'frac-bun'));
    box.append(group);
  }
  return box;
}

function bar(parts: number, shaded: readonly number[]): HTMLElement {
  const node = el('div', 'frac-bar');
  node.style.setProperty('--parts', String(parts));
  for (let i = 0; i < parts; i++) node.append(el('span', shaded.includes(i) ? 'frac-part frac-part-on' : 'frac-part'));
  return node;
}

/**
 * La fracción escrita al leer una barra: el número de arriba sobre el de abajo,
 * con raya horizontal, y su nombre debajo («tres cuartos»). El hueco es lo que
 * se pregunta.
 */
export function fractionNumber(exercise: Exercise, locale: Locale): HTMLElement | undefined {
  const figure = exercise.figure;
  if (exercise.skill !== 'frac-read' || figure?.kind !== 'bar') return undefined;
  const top = figure.shaded.length;
  const askedParts = exercise.answer === figure.parts;
  const box = el('div', 'frac-number');
  const stack = el('div', 'frac-stack');
  stack.append(el('span', 'frac-top', askedParts ? String(top) : '▢'), el('span', 'frac-line'), el('span', 'frac-bottom', askedParts ? '▢' : String(figure.parts)));
  box.append(stack);
  // El nombre solo cuando no da la respuesta: con el número de abajo oculto, «tres cuartos» la diría.
  if (!askedParts) box.append(el('span', 'frac-word', fractionWords(2, figure.parts, locale).replace(/^\S+\s/, '')));
  box.setAttribute('aria-hidden', 'true');
  return box;
}

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}
