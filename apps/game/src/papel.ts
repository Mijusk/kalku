import { CASTLES, getCastle, paperExam, PAPER_MODELS, parsePaperCode, type PaperExam } from '@kalku/content';
import { getSkill, randomSeed, type Locale } from '@kalku/exercises';
import { tr } from './i18n';
import { codeFromSeed, paperUrl, parsePaperQuery, type LetterCopies, type PaperKind, type PaperQuery } from './paper';
import { pickPrivacyLocale, readStoredProgress } from './privacyLocale';
import { examSheet, keySheet, letterSheet, routeSheet } from './ui/paperSheets';
import './papel.css';

/**
 * Página `/papel` (#266, #268, #269): Guardián en papel, carta a casa y camino
 * de clase. Entrada propia, sin Phaser y sin cuenta: no lee ni guarda nada de
 * ningún niño. Lo elegido va en el enlace (código de hoja, castillo, copias).
 */

const root = document.getElementById('paper');

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', content?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function button(className: string, label: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** Un campo con su etiqueta visible. */
function labelled(label: string, control: HTMLElement): HTMLLabelElement {
  const wrap = el('label', 'paper-field');
  wrap.append(el('span', 'paper-label', label), control);
  return wrap;
}

let locale: Locale = pickPrivacyLocale(location.search, readStoredProgress(), navigator.languages ?? []);
let query: PaperQuery = parsePaperQuery(location.search, locale);

/** Cambia lo elegido: el enlace de la barra y la página. */
function go(next: Partial<PaperQuery>, nextLocale: Locale = locale): void {
  query = { ...query, ...next };
  locale = nextLocale;
  history.replaceState(null, '', paperUrl(query, locale));
  render();
}

/** Las hojas caben en la pantalla del móvil sin cambiar su tamaño de impresión. */
let shown: HTMLElement | null = null;
function fitSheets(): void {
  if (!shown) return;
  const width = shown.clientWidth || window.innerWidth;
  shown.style.setProperty('--paper-zoom', String(Math.min(1, (width - 8) / 794)));
}
window.addEventListener('resize', fitSheets);

function topBar(): HTMLElement {
  const bar = el('header', 'paper-bar no-print');
  const back = el('a', 'btn', tr('paperBack', locale));
  back.href = query.from === 'juego' ? '/' : `/docentes.html?lang=${locale}`;
  const langs = el('div', 'paper-langs');
  for (const [code, name] of [['es', 'Castellano'], ['ca', 'Català']] as const) {
    const b = button('btn', name, () => go({}, code));
    b.lang = code;
    b.setAttribute('aria-pressed', String(code === locale));
    langs.append(b);
  }
  bar.append(back, langs);
  return bar;
}

function castleSelect(): HTMLElement {
  const select = el('select', 'paper-select');
  for (const c of CASTLES) {
    const option = el('option', '', c.name[locale]);
    option.value = c.id;
    option.selected = c.id === query.castle;
    select.append(option);
  }
  select.addEventListener('change', () => go({ castle: select.value, atLevel: [] }));
  return labelled(tr('paperCastle', locale), select);
}

function printButton(): HTMLButtonElement {
  return button('btn btn-primary', `🖨️ ${tr('paperPrint', locale)}`, () => window.print());
}

function menu(): HTMLElement[] {
  const cards: [PaperKind, string, string][] = [
    ['guardian', tr('paperGuardianCard', locale), tr('paperGuardianCardText', locale)],
    ['carta', tr('paperLetterCard', locale), tr('paperLetterCardText', locale)],
    ['camino', tr('paperRouteCard', locale), tr('paperRouteCardText', locale)],
  ];
  const list = el('div', 'paper-menu');
  for (const [kind, title, text] of cards) {
    const card = button('paper-card', '', () => go({ kind }));
    card.append(el('span', 'paper-card-title', title), el('span', 'paper-card-text', text));
    list.append(card);
  }
  return [el('h1', 'paper-h1', tr('paperMenuTitle', locale)), el('p', 'paper-note', tr('paperMenuIntro', locale)), list];
}

function guardianControls(): { controls: HTMLElement[]; sheets: HTMLElement[] } {
  const castle = getCastle(query.castle);
  const code = query.code ?? codeFromSeed(randomSeed());
  if (query.code === null) {
    query = { ...query, code };
    history.replaceState(null, '', paperUrl(query, locale));
  }
  const input = el('input', 'paper-input');
  input.inputMode = 'numeric';
  input.maxLength = 4;
  input.value = String(code);
  const feedback = el('p', 'paper-feedback');
  feedback.setAttribute('role', 'status');
  input.addEventListener('change', () => {
    const next = parsePaperCode(input.value);
    if (next === null) feedback.textContent = tr('paperCodeBad', locale);
    else go({ code: next });
  });
  const codeRow = el('div', 'paper-row');
  codeRow.append(labelled(tr('paperCode', locale), input), button('btn', tr('paperNewCode', locale), () => go({ code: codeFromSeed(randomSeed()) })));

  const only = el('input');
  only.type = 'checkbox';
  only.id = 'paper-only-a';
  only.checked = query.onlyA;
  only.addEventListener('change', () => go({ onlyA: only.checked }));
  const onlyRow = el('label', 'paper-check');
  onlyRow.htmlFor = only.id;
  onlyRow.append(only, el('span', '', tr('paperOnlyA', locale)));

  const level = el('fieldset', 'paper-fieldset');
  level.append(el('legend', '', tr('paperAtLevel', locale)));
  for (const skill of castle?.skills ?? []) {
    const box = el('input');
    box.type = 'checkbox';
    box.id = `paper-skill-${skill}`;
    box.checked = query.atLevel.includes(skill);
    box.addEventListener('change', () => {
      const set = new Set(query.atLevel);
      if (box.checked) set.add(skill);
      else set.delete(skill);
      go({ atLevel: (castle?.skills ?? []).filter((s) => set.has(s)) });
    });
    const row = el('label', 'paper-check');
    row.htmlFor = box.id;
    row.append(box, el('span', '', getSkill(skill).name[locale]));
    level.append(row);
  }
  level.append(el('p', 'paper-note', tr('paperAtLevelHelp', locale)));

  const models = query.onlyA ? PAPER_MODELS.slice(0, 1) : PAPER_MODELS;
  const exams = models.map((m) => paperExam(query.castle, code, m, query.atLevel)).filter((e): e is PaperExam => e !== undefined);
  return {
    controls: [el('h1', 'paper-h1', tr('paperGuardianCard', locale)), castleSelect(), codeRow, el('p', 'paper-note', tr('paperCodeHelp', locale)), feedback, onlyRow, level, printButton()],
    sheets: [...exams.map((e) => examSheet(e, locale)), keySheet(exams, locale)],
  };
}

function letterControls(): { controls: HTMLElement[]; sheets: HTMLElement[] } {
  const castle = getCastle(query.castle);
  const select = el('select', 'paper-select');
  const options: [LetterCopies, string][] = [
    ['ca', tr('paperCopiesCa', locale)],
    ['es', tr('paperCopiesEs', locale)],
    ['both', tr('paperCopiesBoth', locale)],
  ];
  for (const [value, label] of options) {
    const o = el('option', '', label);
    o.value = value;
    o.selected = value === query.copies;
    select.append(o);
  }
  select.addEventListener('change', () => go({ copies: select.value as LetterCopies }));
  return {
    controls: [el('h1', 'paper-h1', tr('paperLetterCard', locale)), el('p', 'paper-note', tr('paperLetterHelp', locale)), castleSelect(), labelled(tr('paperCopies', locale), select), printButton()],
    sheets: castle ? [letterSheet(castle, query.copies, locale)] : [],
  };
}

function routeControls(): { controls: HTMLElement[]; sheets: HTMLElement[] } {
  const castle = getCastle(query.castle);
  return {
    controls: [el('h1', 'paper-h1', tr('paperRouteCard', locale)), castleSelect(), printButton()],
    sheets: castle ? [routeSheet(castle, locale)] : [],
  };
}

function render(): void {
  if (!root) return;
  document.documentElement.lang = locale;
  document.title = tr('paperPageTitle', locale);
  if (!query.kind) {
    shown = null;
    root.replaceChildren(topBar(), ...menu());
    return;
  }
  const { controls, sheets } = query.kind === 'guardian' ? guardianControls() : query.kind === 'carta' ? letterControls() : routeControls();
  const panel = el('section', 'paper-controls no-print');
  panel.append(...controls, button('btn btn-small', tr('paperOther', locale), () => go({ kind: null })));
  const wrap = el('div', 'paper-sheets');
  wrap.append(...sheets);
  root.replaceChildren(topBar(), panel, el('p', 'paper-note no-print', tr('paperPreview', locale)), wrap);
  shown = wrap;
  fitSheets();
}

render();
