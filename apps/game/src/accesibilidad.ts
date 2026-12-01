import type { Locale } from '@kalku/exercises';
import { ACCESSIBILITY_DATE, ACCESSIBILITY_SECTIONS, ACCESSIBILITY_TEXT, type Localized } from '@kalku/content';
import { pickPrivacyLocale, readStoredProgress } from './privacyLocale';
import './privacidad.css';

// Declaración de accesibilidad (#154). Página propia sin Phaser, con el mismo estilo que /privacidad.
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text: string, href: string): HTMLAnchorElement {
  const a = el('a', text, 'btn');
  a.href = href;
  return a;
}

function render(root: HTMLElement, locale: Locale): void {
  const t = (text: Localized) => text[locale];
  document.documentElement.lang = locale;
  document.title = `Kalku · ${t(ACCESSIBILITY_TEXT.title)}`;

  const switcher = el('div', undefined, 'lang');
  switcher.setAttribute('role', 'group');
  switcher.setAttribute('aria-label', t(ACCESSIBILITY_TEXT.language));
  for (const [code, label] of [['es', 'Castellano'], ['ca', 'Català']] as const) {
    const b = el('button', label, 'btn');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(code === locale));
    b.addEventListener('click', () => render(root, code));
    switcher.append(b);
  }

  const bar = el('div', undefined, 'bar');
  bar.append(link(t(ACCESSIBILITY_TEXT.back), '/'), link(t(ACCESSIBILITY_TEXT.privacy), `/privacidad.html?lang=${locale}`), switcher);
  const children: HTMLElement[] = [
    bar,
    el('h1', t(ACCESSIBILITY_TEXT.title)),
    el('p', `${t(ACCESSIBILITY_TEXT.date)}: ${ACCESSIBILITY_DATE}`, 'meta'),
  ];
  for (const section of ACCESSIBILITY_SECTIONS) {
    const s = el('section');
    s.id = section.id;
    s.append(el('h2', t(section.heading)));
    for (const p of section.paragraphs) s.append(el('p', t(p)));
    if (section.items) {
      const list = el('ul');
      for (const item of section.items) list.append(el('li', t(item)));
      s.append(list);
    }
    children.push(s);
  }
  root.replaceChildren(...children);
}

const root = document.getElementById('accessibility');
if (root) render(root, pickPrivacyLocale(location.search, readStoredProgress(), navigator.languages ?? []));
