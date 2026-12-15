import { pizarraBoss } from '@kalku/content';
import { clampDiplomas, DIPLOMAS, diplomaText, type DiplomaInfo } from '../diplomas';
import { spriteCanvas } from './spriteCanvas';
import { icon } from './icons';

function el(tag: string, className: string, content?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

/** Un diploma (medio A4 apaisado): título, línea para el nombre, lo que hizo la clase y la fecha. */
function renderDiploma(info: DiplomaInfo, picture: string): HTMLElement {
  const text = diplomaText(info);
  const root = el('article', 'diploma');
  const img = document.createElement('img');
  img.className = 'diploma-pic';
  img.src = picture;
  img.alt = '';
  const head = el('header', 'diploma-head');
  const star = (): HTMLElement => {
    const node = el('p', 'diploma-star');
    node.append(icon('star', 48));
    return node;
  };
  head.append(star(), el('h2', 'diploma-title', text.title), star());
  const name = el('div', 'diploma-name');
  name.append(el('span', 'diploma-line'), el('span', 'diploma-name-label', text.nameLabel));
  const body = el('div', 'diploma-body');
  body.append(name, el('p', 'diploma-text', text.body), el('p', 'diploma-result', text.result), el('p', 'diploma-skill', text.skill));
  const main = el('div', 'diploma-main');
  main.append(img, body);
  const foot = el('footer', 'diploma-foot');
  foot.append(el('p', 'diploma-date', text.footer), el('p', 'diploma-brand', 'Kalku'));
  root.append(head, main, foot);
  return root;
}

/** Hojas A4 con dos diplomas cada una. Fuera de la vista: solo el CSS de impresión las enseña. */
export function renderDiplomaSheets(info: DiplomaInfo, count: number): HTMLElement {
  const picture = spriteCanvas(pizarraBoss(info.boss).becomes, 'diploma-canvas').toDataURL('image/png');
  const root = el('div', 'diploma-sheets');
  const total = clampDiplomas(count);
  for (let i = 0; i < total; i += DIPLOMAS.perSheet) {
    const sheet = el('section', 'diploma-sheet');
    for (let j = i; j < Math.min(total, i + DIPLOMAS.perSheet); j++) sheet.append(renderDiploma(info, picture));
    root.append(sheet);
  }
  return root;
}

/** Monta las hojas, abre el diálogo de impresión del navegador y las quita al terminar. */
export function printDiplomas(info: DiplomaInfo, count: number): void {
  document.querySelectorAll('.diploma-sheets').forEach((e) => e.remove());
  const sheets = renderDiplomaSheets(info, count);
  document.body.append(sheets);
  document.body.classList.add('printing-diplomas');
  const cleanup = (): void => {
    sheets.remove();
    document.body.classList.remove('printing-diplomas');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}
