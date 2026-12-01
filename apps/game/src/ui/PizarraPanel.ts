import { drawMapSprite, gridToRgba, type MapSpriteId } from '@kalku/art';
import {
  defaultPizarraBoss,
  PIZARRA,
  PIZARRA_BOSSES,
  pizarraBoss,
  pizarraNames,
  type PizarraCard,
  type PizarraGame,
} from '@kalku/content';
import { getHint, SKILLS, type Exercise, type Locale } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { clampDiplomas, cleanClassName, DIPLOMAS } from '../diplomas';
import type { PizarraSetup } from '../pizarra';
import { button, checkRow } from './dom';
import './pizarra.css';

/** Dibujo de un personaje del mapa en un canvas HTML (pixel art escalado por CSS). */
export function spriteCanvas(id: MapSpriteId, className: string): HTMLCanvasElement {
  const grid = drawMapSprite(id);
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = grid.width;
  canvas.height = grid.height;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(grid.width, grid.height);
    image.data.set(gridToRgba(grid));
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}

export function bossName(region: string, locale: Locale): string {
  return pizarraNames(region).boss[locale];
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', content = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

/** Grupo de botones de los que solo uno está pulsado (minutos, jefe). */
function toggleGroup<T>(label: string, options: readonly { value: T; node: HTMLElement | string }[], current: T, onPick: (v: T) => void): HTMLElement {
  const group = el('div', 'pizarra-field');
  group.append(el('p', 'pizarra-label', label));
  const row = el('div', 'pizarra-toggles');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', label);
  const buttons: HTMLButtonElement[] = [];
  for (const option of options) {
    const b = el('button', 'btn pizarra-toggle');
    b.type = 'button';
    if (typeof option.node === 'string') b.textContent = option.node;
    else b.append(option.node);
    b.setAttribute('aria-pressed', String(option.value === current));
    b.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === b));
      onPick(option.value);
    });
    buttons.push(b);
    row.append(b);
  }
  group.append(row);
  return group;
}

export interface SetupCallbacks {
  /** `resume`: seguir con el jefe guardado (con los equipos y minutos de hoy). */
  onStart(setup: PizarraSetup, resume: boolean): void;
  onLocale(locale: Locale): void;
  onExit(): void;
}

/**
 * Preparar la partida, en una sola pantalla: habilidad, minutos, equipos, jefe y
 * sonido. Si hay un jefe a medias, primero se ofrece seguir con él.
 */
export function showPizarraSetup(root: HTMLElement, setup: PizarraSetup, saved: PizarraGame | null, callbacks: SetupCallbacks, resumeOnly = saved !== null): void {
  const { locale } = setup;
  const draft: PizarraSetup = { ...setup };
  const nodes: HTMLElement[] = [];
  const other: Locale = locale === 'es' ? 'ca' : 'es';
  const language = button('btn btn-small pizarra-language', tr('language', locale), () => callbacks.onLocale(other));
  language.lang = other;
  nodes.push(el('h1', 'pizarra-setup-title', tr('pizarraTitle', locale)), language);

  if (saved && resumeOnly) {
    // Seguir con el jefe guardado: solo equipos, minutos y sonido.
    const name = bossName(saved.boss, locale);
    const card = el('div', 'pizarra-resume');
    card.append(spriteCanvas(pizarraBoss(saved.boss).sprite, 'pizarra-resume-boss'));
    const info = el('div');
    info.append(
      el('p', 'pizarra-resume-title', trf('pizarraContinue', locale, { name })),
      el('p', 'panel-note', trf('pizarraContinueLeft', locale, { n: saved.hp })),
      el('p', 'panel-note', SKILLS.find((s) => s.id === saved.skill)?.name[locale] ?? ''),
    );
    card.append(info);
    nodes.push(card, minutesField(draft), teamsField(draft), soundField(draft));
    const go = button('btn btn-primary pizarra-go', tr('pizarraStart', locale), () => callbacks.onStart(draft, true));
    const fresh = button('btn btn-small', tr('pizarraNew', locale), () => showPizarraSetup(root, draft, saved, callbacks, false));
    nodes.push(go, fresh, button('btn btn-small', tr('pizarraExit', locale), () => callbacks.onExit()));
    root.replaceChildren(...nodes);
    go.focus();
    return;
  }

  nodes.push(el('p', 'pizarra-intro', tr('pizarraIntro', locale)));

  // Habilidad: lista por cursos, en el orden del currículo.
  const skillField = el('label', 'pizarra-field');
  skillField.append(el('span', 'pizarra-label', tr('pizarraSkill', locale)));
  const select = el('select', 'pizarra-select');
  const grades = new Map<string, HTMLOptGroupElement>();
  for (const skill of SKILLS) {
    let group = grades.get(skill.grade);
    if (!group) {
      group = el('optgroup');
      group.label = skill.grade;
      grades.set(skill.grade, group);
      select.append(group);
    }
    const option = el('option', '', skill.name[locale]);
    option.value = skill.id;
    option.selected = skill.id === draft.skill;
    group.append(option);
  }
  skillField.append(select);
  nodes.push(skillField, minutesField(draft), teamsField(draft));

  // Jefe: el de la región de la habilidad, salvo que el docente elija otro.
  const bossSlot = el('div');
  const renderBosses = (): void => {
    const current = draft.boss ?? defaultPizarraBoss(draft.skill);
    const options = PIZARRA_BOSSES.map((region) => {
      const node = el('span', 'pizarra-boss-option');
      node.append(spriteCanvas(pizarraBoss(region).sprite, 'pizarra-boss-pic'), el('span', '', bossName(region, locale)));
      return { value: region, node };
    });
    bossSlot.replaceChildren(toggleGroup(tr('pizarraBoss', locale), options, current, (v) => (draft.boss = v)));
  };
  select.addEventListener('change', () => {
    const picked = SKILLS.find((s) => s.id === select.value);
    if (picked) draft.skill = picked.id;
    draft.boss = null;
    renderBosses();
  });
  renderBosses();
  nodes.push(bossSlot, soundField(draft), el('p', 'panel-note pizarra-note', tr('pizarraNote', locale)));

  const go = button('btn btn-primary pizarra-go', tr('pizarraStart', locale), () => callbacks.onStart(draft, false));
  const back = saved
    ? button('btn btn-small', tr('back', locale), () => showPizarraSetup(root, draft, saved, callbacks, true))
    : button('btn btn-small', tr('pizarraExit', locale), () => callbacks.onExit());
  nodes.push(go, back);
  root.replaceChildren(...nodes);
  go.focus();

  function minutesField(d: PizarraSetup): HTMLElement {
    return toggleGroup(
      tr('pizarraMinutes', locale),
      PIZARRA.minutes.map((m) => ({ value: m as number, node: trf('pizarraMinutesN', locale, { n: m }) })),
      d.minutes,
      (v) => (d.minutes = v),
    );
  }

  function teamsField(d: PizarraSetup): HTMLElement {
    const field = el('div', 'pizarra-field');
    field.append(el('p', 'pizarra-label', tr('pizarraTeams', locale)));
    const row = el('div', 'pizarra-stepper');
    const value = el('output', 'pizarra-stepper-value', String(d.teams));
    value.setAttribute('aria-live', 'polite');
    const change = (delta: number): void => {
      d.teams = Math.min(PIZARRA.maxTeams, Math.max(PIZARRA.minTeams, d.teams + delta));
      value.textContent = String(d.teams);
    };
    const less = button('btn pizarra-step', '−', () => change(-1));
    less.setAttribute('aria-label', tr('pizarraTeamsLess', locale));
    const more = button('btn pizarra-step', '+', () => change(1));
    more.setAttribute('aria-label', tr('pizarraTeamsMore', locale));
    row.append(less, value, more);
    field.append(row);
    return field;
  }

  function soundField(d: PizarraSetup): HTMLElement {
    const { row, input } = checkRow('pizarra-sound', tr('pizarraSoundOn', locale));
    row.classList.add('pizarra-check');
    input.checked = d.sound;
    input.addEventListener('change', () => (d.sound = input.checked));
    return row;
  }
}

const STARS: Record<PizarraCard['level'], string> = { 1: '★', 2: '★★', 3: '★★★' };
const LEVEL_KEY = { 1: 'pizarraLevel1', 2: 'pizarraLevel2', 3: 'pizarraLevel3' } as const;

/** La cuenta en letra grande; con `reveal`, con la respuesta en su hueco y resaltada. */
function exerciseNode(ex: Exercise, locale: Locale, reveal: boolean): HTMLElement {
  if (ex.story) {
    const box = el('div', 'pizarra-story');
    box.append(el('p', 'pizarra-story-text', ex.story[locale]));
    if (reveal) {
      const answer = el('p', 'pizarra-answer-line');
      answer.append(el('span', 'pizarra-answer', String(ex.answer)));
      box.append(answer);
    }
    return box;
  }
  const line = el('p', 'pizarra-sum');
  const part = (key: 'a' | 'b' | 'c'): HTMLElement => {
    if (ex.hidden !== key) return el('span', '', String(ex[key]));
    return reveal ? el('span', 'pizarra-answer', String(ex.answer)) : el('span', 'pizarra-blank', '?');
  };
  line.append(part('a'), el('span', 'pizarra-op', ex.operator === '-' ? '−' : '+'), part('b'), el('span', 'pizarra-op', '='), part('c'));
  return line;
}

export interface TurnCallbacks {
  onReveal(): void;
  onHits(n: number): void;
  onStop(): void;
}

/**
 * Un turno: las tres cuentas en grande. Con `reveal`, las soluciones, «¿Cómo se
 * hace?» en cada una y los botones para marcar cuántos equipos acertaron.
 */
export function showPizarraTurn(root: HTMLElement, cards: readonly PizarraCard[], turn: number, teams: number, locale: Locale, reveal: boolean, callbacks: TurnCallbacks): void {
  const head = el('div', 'pizarra-head');
  head.append(el('p', 'pizarra-turn', trf('pizarraTurn', locale, { n: turn + 1 })), el('p', 'pizarra-choose', tr(reveal ? 'pizarraAsk' : 'pizarraChoose', locale)));
  const stop = button('btn btn-small pizarra-stop', tr('pizarraStop', locale), () => callbacks.onStop());
  head.append(stop);

  const grid = el('div', 'pizarra-cards');
  for (const card of cards) {
    const box = el('section', `pizarra-card pizarra-card-${card.level}`);
    const label = el('p', 'pizarra-level');
    label.append(el('span', 'pizarra-stars', STARS[card.level]), document.createTextNode(` ${tr(LEVEL_KEY[card.level], locale)}`));
    box.append(label, exerciseNode(card.exercise, locale, reveal));
    if (reveal) {
      const how = el('p', 'pizarra-how-text', getHint(card.exercise, 2, locale).text);
      how.hidden = true;
      const toggle = button('btn btn-small pizarra-how', tr('pizarraHow', locale), () => {
        how.hidden = !how.hidden;
        toggle.setAttribute('aria-expanded', String(!how.hidden));
      });
      toggle.setAttribute('aria-expanded', 'false');
      box.append(toggle, how);
    }
    grid.append(box);
  }

  const actions = el('div', 'pizarra-actions');
  if (!reveal) {
    const go = button('btn btn-primary pizarra-reveal', tr('pizarraReveal', locale), () => callbacks.onReveal());
    actions.append(go);
    root.replaceChildren(head, grid, actions);
    go.focus();
    return;
  }
  // Cuántos equipos acertaron: de 0 a todos. Ningún botón resta.
  const counts = el('div', 'pizarra-counts');
  counts.setAttribute('role', 'group');
  counts.setAttribute('aria-label', tr('pizarraAsk', locale));
  for (let n = 0; n <= teams; n++) {
    const b = button('btn pizarra-count', String(n), () => {
      // Mientras vuelan las chispas no se puede tocar nada (ni «Terminar por hoy»).
      root.querySelectorAll('button').forEach((x) => (x.disabled = true));
      callbacks.onHits(n);
    });
    counts.append(b);
  }
  actions.append(counts);
  root.replaceChildren(head, grid, actions);
  counts.querySelector<HTMLButtonElement>('button:last-child')?.focus();
}

export interface EndCallbacks {
  /** Salvado: otra partida. Guardado: cinco minutos más. */
  onAgain(): void;
  onExit(): void;
  /** Salvado: imprimir diplomas (#126). */
  onDiplomas?(): void;
}

/** Final del rato: el jefe se guarda para mañana o la clase lo ha salvado. */
export function showPizarraEnd(root: HTMLElement, game: PizarraGame, locale: Locale, callbacks: EndCallbacks): void {
  const name = bossName(game.boss, locale);
  const won = game.hp <= 0;
  const box = el('div', `pizarra-end${won ? ' pizarra-end-won' : ''}`);
  if (won) {
    const rescued = pizarraNames(game.boss).rescued[locale];
    box.append(el('p', 'pizarra-end-title', trf('pizarraWonTitle', locale, { name })), el('p', 'pizarra-end-text', trf('pizarraWonText', locale, { rescued })));
  } else {
    box.append(
      el('p', 'pizarra-end-title', tr('pizarraSavedTitle', locale)),
      el('p', 'pizarra-end-text', game.hp === 1 ? trf('pizarraSavedTextOne', locale, { name }) : trf('pizarraSavedText', locale, { name, n: game.hp })),
    );
  }
  const actions = el('div', 'pizarra-actions');
  const again = button(won ? 'btn' : 'btn btn-primary', tr(won ? 'pizarraAgain' : 'pizarraMore', locale), () => callbacks.onAgain());
  const { onDiplomas } = callbacks;
  const diplomas = won && onDiplomas ? button('btn btn-primary', tr('pizarraDiplomas', locale), () => onDiplomas()) : null;
  if (diplomas) actions.append(diplomas);
  actions.append(again, button('btn btn-small', tr('pizarraExit', locale), () => callbacks.onExit()));
  root.replaceChildren(box, actions);
  (diplomas ?? again).focus();
}

export interface DiplomaCallbacks {
  onPrint(count: number, className: string): void;
  onBack(): void;
}

/** Antes de imprimir: cuántos diplomas y, si se quiere, el nombre de la clase. Ningún nombre de niño. */
export function showDiplomaForm(root: HTMLElement, count: number, className: string, locale: Locale, callbacks: DiplomaCallbacks): void {
  let n = clampDiplomas(count);
  const form = el('div', 'pizarra-diploma-form');
  const countField = el('div', 'pizarra-field');
  countField.append(el('p', 'pizarra-label', tr('diplomaCount', locale)));
  const row = el('div', 'pizarra-stepper');
  const value = el('output', 'pizarra-stepper-value', String(n));
  value.setAttribute('aria-live', 'polite');
  const change = (delta: number): void => {
    n = clampDiplomas(n + delta);
    value.textContent = String(n);
  };
  const less = button('btn pizarra-step', '−', () => change(-1));
  less.setAttribute('aria-label', tr('diplomaLess', locale));
  const more = button('btn pizarra-step', '+', () => change(1));
  more.setAttribute('aria-label', tr('diplomaMore', locale));
  row.append(less, value, more);
  countField.append(row);

  const classField = el('label', 'pizarra-field');
  const input = el('input', 'nickname-input pizarra-class-input');
  input.value = className;
  input.maxLength = DIPLOMAS.classNameMax;
  input.autocomplete = 'off';
  classField.append(el('span', 'pizarra-label', tr('diplomaClass', locale)), input, el('span', 'panel-note', tr('diplomaClassHint', locale)));
  form.append(countField, classField);

  const actions = el('div', 'pizarra-actions');
  const print = button('btn btn-primary', tr('diplomaPrint', locale), () => callbacks.onPrint(n, cleanClassName(input.value)));
  actions.append(print, button('btn btn-small', tr('back', locale), () => callbacks.onBack()));
  root.replaceChildren(form, el('p', 'panel-note', tr('diplomaSheets', locale)), actions);
  print.focus();
}

/** Barra de arriba (en #game): quién es, su vida en grande y los minutos que quedan, discretos. */
export class PizarraTopBar {
  readonly root = el('div', 'pizarra-top');
  private readonly name = el('p', 'pizarra-top-name');
  private readonly fill = el('span', 'pizarra-bar-fill');
  private readonly left = el('p', 'pizarra-top-left');
  private readonly clock = el('p', 'pizarra-top-clock');

  constructor(host: HTMLElement) {
    const bar = el('div', 'pizarra-bar');
    bar.setAttribute('aria-hidden', 'true');
    bar.append(this.fill);
    const middle = el('div', 'pizarra-top-middle');
    middle.append(bar, this.left);
    this.root.append(this.name, middle, this.clock);
    this.root.hidden = true;
    host.append(this.root);
  }

  set(name: string, hp: number, maxHp: number, locale: Locale): void {
    this.root.hidden = false;
    this.name.textContent = name;
    const ratio = maxHp > 0 ? Math.max(0, hp / maxHp) : 0;
    this.fill.style.width = `${ratio * 100}%`;
    this.fill.dataset.low = String(ratio <= 0.3);
    this.left.textContent = hp === 1 ? tr('pizarraLeftOne', locale) : trf('pizarraLeft', locale, { n: hp });
    this.left.setAttribute('role', 'status');
  }

  setClock(text: string): void {
    this.clock.textContent = text;
  }

  hide(): void {
    this.root.hidden = true;
  }

  destroy(): void {
    this.root.remove();
  }
}

