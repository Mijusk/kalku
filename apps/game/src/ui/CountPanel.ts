import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr, trf } from '../i18n';
import './count.css';
import { expectAnswer } from '../testHook';

export interface CountPanelOptions {
  /** «¿Cuántas setas rojas hay alrededor de Olma?» */
  question: string;
  locale: Locale;
  /** Cuántas hay (la respuesta). */
  answer: number;
  /** Están en filas de 5 (para la pista). */
  groups: boolean;
}

/**
 * Encargo de contar (#147): la pregunta arriba, el teclado de números abajo
 * y el mapa en medio, para ir contando mientras se escribe. Sin tiempo. Si
 * no es, «cuenta otra vez», si hay más o menos, una pista y otra vez: nunca
 * se pierde nada. La promesa dice si ha acertado.
 *
 * `onOpen` recibe las dos partes ya puestas, para mover la cámara al hueco que dejan.
 */
export function openCountPanel(container: HTMLElement, options: CountPanelOptions, onOpen?: (parts: readonly HTMLElement[]) => void): Promise<boolean> {
  const { locale } = options;
  return new Promise((resolve) => {
    const root = el('div', 'count-panel');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', options.question);
    expectAnswer(options.answer);
    root.addEventListener('pointerdown', (e) => e.stopPropagation());

    const top = el('div', 'count-part count-top');
    const question = el('p', 'count-question', options.question);
    const typed = el('span', 'answer count-typed', ' ');
    typed.setAttribute('aria-live', 'polite');
    const feedback = el('p', 'panel-feedback count-feedback');
    feedback.setAttribute('role', 'status');
    top.append(question, typed, feedback);

    const bottom = el('div', 'count-part count-bottom');
    const keys = el('div', 'keypad');
    let value = '';
    let done = false;
    const render = (): void => {
      typed.textContent = value || ' ';
    };
    const close = (right: boolean): void => {
      document.removeEventListener('keydown', onKey);
      container.classList.remove('is-counting');
      root.remove();
      resolve(right);
    };
    const submit = (): void => {
      if (done || value === '') return;
      const n = Number(value);
      if (n === options.answer) {
        done = true;
        sfx('correct');
        feedback.textContent = tr('countRight', locale);
        feedback.dataset.kind = 'good';
        keys.querySelectorAll('button').forEach((b) => b.setAttribute('disabled', ''));
        window.setTimeout(() => close(true), 900);
        return;
      }
      sfx('wrong');
      const side = trf(n < options.answer ? 'countMore' : 'countLess', locale, { n });
      feedback.textContent = `${side} ${tr(options.groups ? 'countHintGroups' : 'countHintStep', locale)}`;
      feedback.dataset.kind = 'bad';
      value = '';
      render();
    };
    const type = (digit: string): void => {
      if (done || value.length >= 2) return;
      value = value === '0' ? digit : value + digit;
      render();
    };
    const erase = (): void => {
      value = value.slice(0, -1);
      render();
    };
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']) {
      const action = key === '⌫' ? erase : key === '✓' ? submit : () => type(key);
      keys.append(button(key, key === '✓' ? 'key key-ok' : 'key', action, key === '⌫' ? tr('erase', locale) : key === '✓' ? tr('countSay', locale) : undefined));
    }
    const later = button(tr('sparkLater', locale), 'btn btn-quiet', () => close(false));
    bottom.append(keys, later);
    const onKey = (e: KeyboardEvent): void => {
      if (/^[0-9]$/.test(e.key)) type(e.key);
      else if (e.key === 'Backspace') erase();
      else if (e.key === 'Enter') submit();
      else if (e.key === 'Escape') close(false);
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);

    root.append(top, bottom);
    // Mientras se cuenta, la tarjeta del encargo se esconde: la pregunta ya dice lo mismo.
    container.classList.add('is-counting');
    container.append(root);
    onOpen?.([top, bottom]);
    keys.querySelector<HTMLElement>('button')?.focus();
  });
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(label: string, className: string, onClick: () => void, ariaLabel?: string): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.textContent = label;
  if (ariaLabel) node.setAttribute('aria-label', ariaLabel);
  node.addEventListener('click', onClick);
  return node;
}
