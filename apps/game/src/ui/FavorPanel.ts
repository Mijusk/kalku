import { characterName, FAVOR_LINKS, favorAnswer, favorText, type Band, type FavorLink } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr, trf } from '../i18n';
import './count.css';
import { expectAnswer } from '../testHook';
import { leave } from './transitions';

export interface FavorPanelOptions {
  link: FavorLink;
  index: number;
  band: Band;
  locale: Locale;
  /** Al acertar, para guardar. */
  onRight: () => void;
}

/**
 * Un eslabón de la cadena de favores (#148): lo que dice el vecino, su
 * problema en letra grande y el teclado de números. Sin tiempo; si no es,
 * una pista y otra vez, sin perder nada. La promesa dice si ha acertado.
 */
export function openFavorPanel(container: HTMLElement, options: FavorPanelOptions): Promise<boolean> {
  const { link, band, locale } = options;
  return new Promise((resolve) => {
    const root = el('div', 'settings favor-panel');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', tr('favorsTitle', locale));
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    const close = (right: boolean): void => {
      document.removeEventListener('keydown', onKey);
      leave(root);
      resolve(right);
    };

    const title = el('p', 'panel-title', `🔗 ${tr('favorsTitle', locale)} · ${options.index + 1}/${FAVOR_LINKS.length}`);
    const who = el('p', 'favor-who', characterName(link.npc)[locale]);
    const intro = el('p', 'favor-intro', favorText(link.intro, link, band, locale));
    const problem = el('p', 'favor-problem', favorText(link.problem, link, band, locale));
    const typed = el('span', 'answer count-typed', ' ');
    typed.setAttribute('aria-live', 'polite');
    const feedback = el('p', 'panel-feedback count-feedback');
    feedback.setAttribute('role', 'status');
    const keys = el('div', 'keypad');
    const answer = favorAnswer(link, band);
    expectAnswer(answer);
    let value = '';
    let done = false;
    const render = (): void => {
      typed.textContent = value || ' ';
    };
    const finish = (): void => {
      done = true;
      sfx('correct');
      options.onRight();
      const thanks = el('p', 'panel-feedback', favorText(link.thanks, link, band, locale));
      thanks.dataset.kind = 'good';
      const go = button(tr('sparkContinue', locale), 'btn btn-primary', () => close(true));
      root.replaceChildren(title, who, problem, el('p', 'answer favor-solved', String(answer)), thanks, go);
      go.focus();
    };
    const submit = (): void => {
      if (done || value === '') return;
      if (Number(value) === answer) {
        finish();
        return;
      }
      sfx('wrong');
      feedback.textContent = `${tr('favorWrong', locale)} ${favorText(link.hint, link, band, locale)}`;
      feedback.dataset.kind = 'bad';
      value = '';
      render();
    };
    const type = (digit: string): void => {
      if (done || value.length >= 3) return;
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
    const onKey = (e: KeyboardEvent): void => {
      if (done) return;
      if (/^[0-9]$/.test(e.key)) type(e.key);
      else if (e.key === 'Backspace') erase();
      else if (e.key === 'Enter') submit();
      else if (e.key === 'Escape') close(false);
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    const later = button(tr('sparkLater', locale), 'btn btn-quiet', () => close(false));
    root.append(title, who, intro, problem, typed, feedback, keys, later);
    container.append(root);
    keys.querySelector<HTMLElement>('button')?.focus();
  });
}

/** El texto de la tarjeta: a quién hay que ir (y dónde, si es en otra región), o que espera a que se abra. */
export function favorCardText(link: FavorLink, waiting: boolean, here: boolean, regionName: string, locale: Locale): string {
  if (waiting) return trf('favorsWaiting', locale, { region: regionName });
  return here ? link.objective[locale] : `${link.objective[locale]} · ${regionName}`;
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
