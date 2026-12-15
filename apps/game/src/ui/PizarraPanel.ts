import {
  defaultPizarraBoss,
  PIZARRA,
  PIZARRA_BOSSES,
  pizarraBoss,
  pizarraNames,
  type PizarraCard,
  type PizarraGame,
} from '@kalku/content';
import { answerText, getHint, getSkill, operatorSign, remainderWords, SKILLS, type Exercise, type Locale, type SkillId } from '@kalku/exercises';
import type { ClassSessionBackend } from '../classSession';
import { tr, trf, type StringKey } from '../i18n';
import { clampDiplomas, cleanClassName, DIPLOMAS } from '../diplomas';
import { clampPlayers, type PizarraMode, type PizarraSetup } from '../pizarra';
import { button, checkRow } from './dom';
import { spriteCanvas } from './spriteCanvas';
import { icon, pips } from './icons';
import './pizarra.css';

export { spriteCanvas };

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
export function toggleGroup<T>(label: string, options: readonly { value: T; node: HTMLElement | string }[], current: T, onPick: (v: T) => void): HTMLElement {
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
  /** Escena de clase (#269): la escena de la semana del camino de clase. */
  onScene?(): void;
}

export interface SetupOptions {
  /** Con un jefe guardado, primero se ofrece seguir con él. */
  resumeOnly?: boolean;
  /** Clase en directo (#127): el servidor del docente (`null` sin conexión configurada). */
  backend?: ClassSessionBackend | null;
  /** Por qué no se pudo empezar la última vez. */
  error?: string;
}

/** Botones − y + con el número en medio (equipos, niños, diplomas). */
function stepper(label: string, value: number, clamp: (n: number) => number, labels: { less: string; more: string }, onChange: (n: number) => void): { field: HTMLElement; set(n: number): void } {
  let n = clamp(value);
  const field = el('div', 'pizarra-field');
  field.append(el('p', 'pizarra-label', label));
  const row = el('div', 'pizarra-stepper');
  const out = el('output', 'pizarra-stepper-value', String(n));
  out.setAttribute('aria-live', 'polite');
  const set = (next: number): void => {
    n = clamp(next);
    out.textContent = String(n);
    onChange(n);
  };
  const less = button('btn pizarra-step', '−', () => set(n - 1));
  less.setAttribute('aria-label', labels.less);
  const more = button('btn pizarra-step', '+', () => set(n + 1));
  more.setAttribute('aria-label', labels.more);
  row.append(less, out, more);
  field.append(row);
  return { field, set };
}

/**
 * Preparar la partida, en una sola pantalla: sin aparatos (equipos en papel) o
 * con los aparatos de la clase, habilidad, minutos, equipos o niños, jefe y
 * sonido. Si hay un jefe a medias, primero se ofrece seguir con él.
 */
export function showPizarraSetup(root: HTMLElement, setup: PizarraSetup, saved: PizarraGame | null, callbacks: SetupCallbacks, options: SetupOptions = {}): void {
  const { locale } = setup;
  const { resumeOnly = saved !== null, backend = null, error = '' } = options;
  const draft: PizarraSetup = { ...setup };
  const nodes: HTMLElement[] = [];
  const other: Locale = locale === 'es' ? 'ca' : 'es';
  const language = button('btn btn-small pizarra-language', tr('language', locale), () => callbacks.onLocale(other));
  language.lang = other;
  nodes.push(el('h1', 'pizarra-setup-title', tr('pizarraTitle', locale)), language);
  const { onScene } = callbacks;
  if (onScene) nodes.push(button('btn pizarra-scene-button', tr('pizarraSceneButton', locale), () => onScene()));
  const again = (more: SetupOptions): void => showPizarraSetup(root, draft, saved, callbacks, { backend, ...more });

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
    const go = button('btn btn-primary pizarra-go', tr('pizarraStart', locale), () => callbacks.onStart({ ...draft, mode: 'offline' }, true));
    const fresh = button('btn btn-small', tr('pizarraNew', locale), () => again({ resumeOnly: false }));
    nodes.push(go, fresh, button('btn btn-small', tr('pizarraExit', locale), () => callbacks.onExit()));
    root.replaceChildren(...nodes);
    focusTop(root, go);
    return;
  }

  // Sin aparatos (equipos en papel) o con los aparatos de la clase (#127).
  const live = draft.mode === 'live';
  const modes: { value: PizarraMode; node: string }[] = [
    { value: 'offline', node: tr('pizarraModeOffline', locale) },
    { value: 'live', node: tr('pizarraModeLive', locale) },
  ];
  nodes.push(
    toggleGroup(tr('pizarraMode', locale), modes, draft.mode, (mode) => {
      draft.mode = mode;
      again({ resumeOnly: false });
    }),
    el('p', 'pizarra-intro', tr(live ? 'pizarraLiveIntro' : 'pizarraIntro', locale)),
  );
  const liveSlot = el('div', 'pizarra-live-setup');
  if (live) nodes.push(liveSlot);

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
  nodes.push(skillField, minutesField(draft));
  if (!live) nodes.push(teamsField(draft));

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
  nodes.push(bossSlot, soundField(draft));
  if (!live) nodes.push(el('p', 'panel-note pizarra-note', tr('pizarraNote', locale)));
  if (error) {
    const problem = el('p', 'panel-feedback pizarra-error', error);
    problem.setAttribute('role', 'alert');
    problem.dataset.kind = 'bad';
    nodes.push(problem);
  }

  const go = button('btn btn-primary pizarra-go', tr('pizarraStart', locale), () => {
    // Con aparatos, empezar pregunta al servidor: un solo toque.
    if (live) go.disabled = true;
    callbacks.onStart(draft, false);
  });
  const back = saved
    ? button('btn btn-small', tr('back', locale), () => again({ resumeOnly: true }))
    : button('btn btn-small', tr('pizarraExit', locale), () => callbacks.onExit());
  nodes.push(go, back);
  root.replaceChildren(...nodes);
  if (live) {
    // Hasta saber qué clase, no se puede empezar.
    go.disabled = true;
    void fillLive();
  } else focusTop(root, go);

  /** Con aparatos: hace falta la sesión del docente y una clase suya. */
  async function fillLive(): Promise<void> {
    const note = (key: StringKey, withLink = false): void => {
      const nodes: HTMLElement[] = [el('p', 'panel-note pizarra-note', tr(key, locale))];
      if (withLink) nodes.push(button('btn btn-small', tr('pizarraLiveGoLogin', locale), () => window.location.assign(`/docentes.html?lang=${locale}`)));
      liveSlot.replaceChildren(...nodes);
    };
    if (!backend) return note('pizarraLiveOffline');
    note('pizarraLiveLoading');
    try {
      if (!(await backend.signedIn())) return note('pizarraLiveLogin', true);
      const classes = await backend.listClasses();
      if (!liveSlot.isConnected) return;
      const first = classes[0];
      if (!first) return note('pizarraLiveNoClasses', true);
      if (!classes.some((c) => c.id === draft.classId)) draft.classId = first.id;

      const classField = el('label', 'pizarra-field');
      const pick = el('select', 'pizarra-select');
      for (const c of classes) {
        const option = el('option', '', c.name);
        option.value = c.id;
        option.selected = c.id === draft.classId;
        pick.append(option);
      }
      classField.append(el('span', 'pizarra-label', tr('pizarraLiveClass', locale)), pick);
      const players = stepper(tr('pizarraLivePlayers', locale), draft.players, clampPlayers, { less: tr('pizarraPlayersLess', locale), more: tr('pizarraPlayersMore', locale) }, (n) => (draft.players = n));
      // Por defecto, todos los alumnos de la clase (el docente lo baja si faltan).
      const countStudents = async (id: string): Promise<void> => {
        try {
          const status = await backend.status(id);
          if (draft.classId === id && status.students > 0) players.set(status.students);
        } catch {
          // Sin el total, se queda el número de antes.
        }
      };
      pick.addEventListener('change', () => {
        draft.classId = pick.value;
        void countStudents(pick.value);
      });
      liveSlot.replaceChildren(classField, players.field);
      go.disabled = false;
      void countStudents(draft.classId ?? first.id);
    } catch {
      if (liveSlot.isConnected) note('pizarraLiveOffline');
    }
  }

  function minutesField(d: PizarraSetup): HTMLElement {
    return toggleGroup(
      tr('pizarraMinutes', locale),
      PIZARRA.minutes.map((m) => ({ value: m as number, node: trf('pizarraMinutesN', locale, { n: m }) })),
      d.minutes,
      (v) => (d.minutes = v),
    );
  }

  function teamsField(d: PizarraSetup): HTMLElement {
    const clamp = (n: number): number => Math.min(PIZARRA.maxTeams, Math.max(PIZARRA.minTeams, n));
    return stepper(tr('pizarraTeams', locale), d.teams, clamp, { less: tr('pizarraTeamsLess', locale), more: tr('pizarraTeamsMore', locale) }, (n) => (d.teams = n)).field;
  }

  function soundField(d: PizarraSetup): HTMLElement {
    const { row, input } = checkRow('pizarra-sound', tr('pizarraSoundOn', locale));
    row.classList.add('pizarra-check');
    input.checked = d.sound;
    input.addEventListener('change', () => (d.sound = input.checked));
    return row;
  }
}

const LEVEL_KEY = { 1: 'pizarraLevel1', 2: 'pizarraLevel2', 3: 'pizarraLevel3' } as const;

/** La cuenta en letra grande; con `reveal`, con la respuesta en su hueco y resaltada. */
function exerciseNode(ex: Exercise, locale: Locale, reveal: boolean): HTMLElement {
  if (ex.story) {
    const box = el('div', 'pizarra-story');
    box.append(el('p', 'pizarra-story-text', ex.story[locale]));
    if (reveal) {
      const answer = el('p', 'pizarra-answer-line');
      answer.append(el('span', 'pizarra-answer', answerText(ex, locale)));
      box.append(answer);
    }
    return box;
  }
  const line = el('p', 'pizarra-sum');
  const part = (key: 'a' | 'b' | 'c' | 'r'): HTMLElement => {
    if (ex.hidden !== key) return el('span', '', String(ex[key] ?? ''));
    return reveal ? el('span', 'pizarra-answer', String(ex.answer)) : el('span', 'pizarra-blank', '?');
  };
  line.append(part('a'), el('span', 'pizarra-op', operatorSign(ex.operator)), part('b'), el('span', 'pizarra-op', '='), part('c'));
  // Dividir con resto: «23 ÷ 5 = 4» y, debajo, «y sobran 3» (en una línea no cabe en la tarjeta).
  if (ex.r !== undefined) {
    line.classList.add('pizarra-sum-rest');
    const rest = el('span', 'pizarra-rest');
    rest.append(el('span', 'pizarra-op', remainderWords(ex, locale)), part('r'));
    line.append(rest);
  }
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
    const stars = el('span', 'pizarra-stars');
    stars.setAttribute('aria-hidden', 'true');
    stars.append(...pips('star', card.level, card.level, 36));
    label.append(stars, document.createTextNode(` ${tr(LEVEL_KEY[card.level], locale)}`));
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
    focusTop(root, go);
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

/**
 * Final del rato: la clase ha salvado al jefe o se guarda para mañana. Con
 * aparatos (`liveHits`), no se guarda: se dice cuántos golpes le ha dado la clase.
 */
export function showPizarraEnd(root: HTMLElement, game: PizarraGame, locale: Locale, callbacks: EndCallbacks, liveHits: number | null = null): void {
  const name = bossName(game.boss, locale);
  const won = game.hp <= 0;
  const box = el('div', `pizarra-end${won ? ' pizarra-end-won' : ''}`);
  if (won) {
    const rescued = pizarraNames(game.boss).rescued[locale];
    box.append(el('p', 'pizarra-end-title', trf('pizarraWonTitle', locale, { name })), el('p', 'pizarra-end-text', trf('pizarraWonText', locale, { rescued })));
  } else if (liveHits !== null) {
    box.append(
      el('p', 'pizarra-end-title', tr('pizarraSavedTitle', locale)),
      el('p', 'pizarra-end-text', liveHits === 1 ? trf('pizarraLiveEndTextOne', locale, { name }) : trf('pizarraLiveEndText', locale, { name, n: liveHits })),
    );
  } else {
    box.append(
      el('p', 'pizarra-end-title', tr('pizarraSavedTitle', locale)),
      el('p', 'pizarra-end-text', game.hp === 1 ? trf('pizarraSavedTextOne', locale, { name }) : trf('pizarraSavedText', locale, { name, n: game.hp })),
    );
  }
  const actions = el('div', 'pizarra-actions');
  const more = !won && liveHits === null;
  const again = button(won ? 'btn' : 'btn btn-primary', tr(more ? 'pizarraMore' : 'pizarraAgain', locale), () => callbacks.onAgain());
  const { onDiplomas } = callbacks;
  const diplomas = won && onDiplomas ? button('btn btn-primary', tr('pizarraDiplomas', locale), () => onDiplomas()) : null;
  if (diplomas) actions.append(diplomas);
  actions.append(again, button('btn btn-small', tr('pizarraExit', locale), () => callbacks.onExit()));
  // Con aparatos se ha usado la cuenta del docente en este ordenador (#129).
  const extra = liveHits !== null ? [el('p', 'panel-note pizarra-note', tr('pizarraLiveSignOut', locale))] : [];
  root.replaceChildren(box, actions, ...extra);
  (diplomas ?? again).focus();
}

export interface LiveView {
  /** Total de aciertos de la clase y si se ha perdido la conexión. */
  update(hits: number, waiting: boolean): void;
}

/**
 * Con aparatos (#127): los niños juegan en su aparato; la pizarra solo dice qué
 * se trabaja y el total de golpes de toda la clase. Nunca quién ni cuántos cada uno.
 */
export function showPizarraLive(root: HTMLElement, skill: SkillId, locale: Locale, onStop: () => void): LiveView {
  const head = el('p', 'pizarra-live-play', trf('pizarraLivePlay', locale, { skill: getSkill(skill).name[locale] }));
  const count = el('p', 'pizarra-live-hits');
  count.setAttribute('role', 'status');
  const waiting = el('p', 'panel-note pizarra-note', tr('pizarraLiveWaiting', locale));
  waiting.hidden = true;
  const stop = button('btn pizarra-stop', tr('pizarraLiveStop', locale), () => {
    stop.disabled = true;
    onStop();
  });
  const actions = el('div', 'pizarra-actions');
  actions.append(stop);
  root.replaceChildren(head, count, waiting, actions);
  const view: LiveView = {
    update(hits, offline) {
      count.textContent = trf('pizarraLiveHits', locale, { n: hits });
      waiting.hidden = !offline;
    },
  };
  view.update(0, false);
  return view;
}

export interface DiplomaCallbacks {
  onPrint(count: number, className: string): void;
  onBack(): void;
}

/** Antes de imprimir: cuántos diplomas y, si se quiere, el nombre de la clase. Ningún nombre de niño. */
export function showDiplomaForm(root: HTMLElement, count: number, className: string, locale: Locale, callbacks: DiplomaCallbacks): void {
  let n = clampDiplomas(count);
  const form = el('div', 'pizarra-diploma-form');
  const countField = stepper(tr('diplomaCount', locale), n, clampDiplomas, { less: tr('diplomaLess', locale), more: tr('diplomaMore', locale) }, (v) => (n = v)).field;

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


/**
 * Pone el foco en «¡Empezar!» sin bajar la página: el docente tiene que ver
 * el principio (en la revisión del 13 dic la pizarra cargaba desplazada abajo).
 */
function focusTop(root: HTMLElement, el: HTMLElement): void {
  el.focus({ preventScroll: true });
  root.scrollTop = 0;
  root.parentElement?.scrollTo({ top: 0 });
  window.scrollTo({ top: 0 });
}
