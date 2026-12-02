import { formatExercise, speakExercise, type Exercise, type Locale } from '@kalku/exercises';
import type { SpellId } from '@kalku/content';
import { tr } from '../i18n';
import { hasVoice, onVoicesChanged, speak, stopSpeaking } from '../speech';
import { expectAnswer } from '../testHook';

/**
 * Panel de ejercicios en HTML, encima del canvas de Phaser.
 * Los números van en HTML (no en píxeles) para que se lean grandes y
 * nítidos, con teclado numérico en pantalla para tablets.
 */
export interface PanelCallbacks {
  onAction(action: SpellId | 'rescue'): void;
  onSubmit(answer: string): void;
  onHint(): void;
  onNext(): void;
  onOpenSettings(): void;
}

/** Un hechizo del duelo tal como se pinta: icono, nombre y qué hará ahora. */
export interface SpellChoice {
  id: SpellId;
  icon: string;
  label: string;
  detail: string;
  /** Pista para los de 5–8 años: el hechizo que mejor contesta (con una bombilla). */
  suggested?: boolean;
  /** No se puede lanzar ahora (se recarga, o el escudo ya está puesto). */
  disabled?: boolean;
  /** Marca pequeña en la esquina, por ejemplo «×2» en la debilidad. */
  badge?: string;
}

export interface ActionsView {
  spells: SpellChoice[];
  canRescue?: boolean;
  /** Línea de abajo (por ejemplo, la respuesta revelada). */
  tag?: string;
  /** Lo que anuncia la criatura, repetido en el panel para leerlo con calma: qué hará y qué significa. */
  intent?: { title: string; note: string };
  /** Nota pequeña debajo de los hechizos (por ejemplo, por qué uno se recarga). */
  note?: string;
}

/** Cabecera opcional del ejercicio (la usa la prueba de nivel). */
export interface ExerciseChrome {
  title: string;
  /** Texto de la barra de avance, por ejemplo «Ejercicio 3 / 10». */
  progressLabel: string;
  /** 0–1. */
  progress: number;
  skipLabel: string;
  onSkip(): void;
}

export class ExercisePanel {
  private readonly keyListener = (e: KeyboardEvent): void => this.onKey(e);

  private readonly root: HTMLElement;
  private answer = '';
  private locale: Locale = 'es';
  private autoVoice = false;
  private stopWatchingVoices: (() => void) | undefined;

  constructor(container: HTMLElement, private readonly callbacks: PanelCallbacks) {
    this.root = document.createElement('div');
    this.root.className = 'panel';
    container.append(this.root);
    window.addEventListener('keydown', this.keyListener);
  }

  /** Quita el panel y deja de escuchar el teclado (al salir de la escena). */
  destroy(): void {
    window.removeEventListener('keydown', this.keyListener);
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.remove();
  }

  setLocale(locale: Locale): void {
    this.locale = locale;
  }

  /** «Voz automática» de Ajustes: si está activa (y hay voz), el ejercicio se lee solo al aparecer. */
  setAutoVoice(autoVoice: boolean): void {
    this.autoVoice = autoVoice;
  }

  /**
   * Los hechizos del duelo, con lo que anuncia la criatura encima. Cada botón
   * dice en pequeño qué hará ahora (su daño, «¡doble!» o «no le hace nada»).
   */
  showActions(options: ActionsView): void {
    this.root.dataset.state = 'actions';
    // El ejercicio ya no está en pantalla: que no se lea ni al cargar voces tarde.
    this.stopWatchingVoices?.();
    stopSpeaking();
    const grid = el('div', 'spell-grid');
    for (const choice of options.spells) {
      const node = spell(choice.icon, choice.label, choice.detail, `btn btn-spell btn-spell-${choice.id}`, () => this.callbacks.onAction(choice.id));
      if (choice.suggested) {
        node.dataset.suggested = 'true';
        node.prepend(el('span', 'spell-idea', '💡'));
      }
      if (choice.badge) node.append(el('span', 'spell-badge', choice.badge));
      if (choice.disabled) node.disabled = true;
      grid.append(node);
    }
    this.root.replaceChildren(
      ...(options.intent ? [intentLine(options.intent)] : []),
      el('p', 'panel-title panel-actions-title', tr('chooseAction', this.locale)),
      grid,
      ...(options.note ? [el('p', 'spell-note', options.note)] : []),
      ...(options.canRescue ? [button(tr('rescue', this.locale), 'btn btn-rescue', () => this.callbacks.onAction('rescue'))] : []),
      options.tag ? el('p', 'panel-feedback', options.tag) : el('span'),
      button(tr('settings', this.locale), 'btn btn-small', () => this.callbacks.onOpenSettings()),
    );
  }

  showExercise(exercise: Exercise, tag?: string, chrome?: ExerciseChrome): void {
    this.answer = '';
    expectAnswer(exercise.answer);
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'exercise';
    const keypad = el('div', 'keypad');
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']) {
      const action =
        key === '⌫' ? () => this.erase() : key === '✓' ? () => this.submit() : () => this.type(key);
      keypad.append(button(key, key === '✓' ? 'key key-ok' : 'key', action, key === '⌫' ? tr('erase', this.locale) : undefined));
    }
    const text = speakExercise(exercise, this.locale);
    const exerciseLine = el('div', 'exercise-line');
    const shown = formatExercise(exercise, '▢', this.locale);
    exerciseLine.append(el('p', exercise.story ? 'exercise exercise-story' : equationClass(shown), shown));
    // El altavoz solo aparece si el navegador tiene voz en este idioma (a veces carga tarde).
    // Si la voz llega tarde y la voz automática está activa, se lee una sola vez, al aparecer el botón.
    const showSpeaker = (): void => {
      if (exerciseLine.querySelector('.btn-speaker') || !hasVoice(this.locale)) return;
      exerciseLine.append(button('🔊', 'btn-speaker', () => speak(text, this.locale), tr('listen', this.locale)));
      if (this.autoVoice) speak(text, this.locale);
    };
    showSpeaker();
    this.stopWatchingVoices = onVoicesChanged(showSpeaker);

    this.root.replaceChildren(
      ...(chrome ? headerOf(chrome) : []),
      tag ? el('p', 'panel-tag', tag) : el('span'),
      exerciseLine,
      el('p', 'answer', ''),
      el('p', 'panel-feedback', ''),
      keypad,
      row(
        button(tr('hint', this.locale), 'btn btn-small', () => this.callbacks.onHint()),
        button(tr('check', this.locale), 'btn btn-primary', () => this.submit()),
      ),
      ...(chrome ? [button(chrome.skipLabel, 'btn btn-quiet', () => chrome.onSkip())] : []),
    );
    this.renderAnswer();
  }

  /**
   * Tras acertar: quita el teclado y deja solo el mensaje, para que el combate
   * se vea grande mientras sale el hechizo.
   */
  showCasting(text: string): void {
    this.root.dataset.state = 'casting';
    this.stopWatchingVoices?.();
    stopSpeaking();
    const feedback = el('p', 'panel-feedback panel-feedback-big', text);
    feedback.dataset.kind = 'good';
    this.root.replaceChildren(feedback);
  }

  showFeedback(text: string, kind: 'good' | 'bad' | 'info'): void {
    const feedback = this.root.querySelector<HTMLElement>('.panel-feedback');
    if (!feedback) return;
    feedback.textContent = text;
    feedback.dataset.kind = kind;
  }

  clearAnswer(): void {
    this.answer = '';
    this.renderAnswer();
  }

  /** `exam`: estrellas de la prueba del jefe y un ánimo (#136), en su propia línea. */
  showResult(title: string, detail: string, buttonLabel: string = tr('nextBattle', this.locale), exam?: { stars: string; note: string }): void {
    this.root.dataset.state = 'result';
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.replaceChildren(
      el('p', 'panel-title', title),
      el('p', 'panel-feedback', detail),
      ...(exam ? [el('p', 'exam-stars', exam.stars), el('p', 'panel-feedback exam-note', exam.note)] : []),
      button(buttonLabel, 'btn btn-primary', () => this.callbacks.onNext()),
    );
  }

  private type(digit: string): void {
    if (this.root.dataset.state !== 'exercise' || this.answer.length >= 3) return;
    this.answer += digit;
    this.renderAnswer();
  }

  private erase(): void {
    this.answer = this.answer.slice(0, -1);
    this.renderAnswer();
  }

  private submit(): void {
    if (this.root.dataset.state !== 'exercise') return;
    this.callbacks.onSubmit(this.answer);
  }

  private renderAnswer(): void {
    const answer = this.root.querySelector<HTMLElement>('.answer');
    if (answer) answer.textContent = this.answer || ' ';
  }

  private onKey(e: KeyboardEvent): void {
    if (this.root.dataset.state !== 'exercise') return;
    if (/^\d$/.test(e.key)) this.type(e.key);
    else if (e.key === 'Backspace') this.erase();
    else if (e.key === 'Enter') this.submit();
  }
}

/**
 * Clase de una cuenta en grande. Las largas (dividir con resto: «65 ÷ 9 = ▢ y
 * sobran 2») van algo más pequeñas y pueden partirse en dos líneas, para que
 * quepan en el panel del móvil.
 */
export function equationClass(text: string): string {
  return text.length > 13 ? 'exercise exercise-long' : 'exercise';
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function headerOf(chrome: ExerciseChrome): HTMLElement[] {
  const bar = el('div', 'progress-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', chrome.progressLabel);
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', String(Math.round(chrome.progress * 100)));
  const fill = el('span');
  fill.style.width = `${Math.round(chrome.progress * 100)}%`;
  bar.append(fill);
  return [el('p', 'panel-title', chrome.title), bar, el('p', 'panel-progress', chrome.progressLabel)];
}

function intentLine(intent: { title: string; note: string }): HTMLElement {
  const node = el('p', 'panel-intent');
  node.append(el('strong', '', intent.title), el('span', '', intent.note));
  return node;
}

function row(...children: HTMLElement[]): HTMLElement {
  const node = el('div', 'row');
  node.append(...children);
  return node;
}

/** Botón de hechizo: icono y nombre grandes, y debajo una línea pequeña (fácil / reto). */
function spell(icon: string, label: string, detail: string, className: string, onClick: () => void): HTMLButtonElement {
  const node = button('', className, onClick, `${label} (${detail})`);
  const top = el('span', 'spell-label', `${icon} ${label}`);
  top.setAttribute('aria-hidden', 'true');
  const small = el('small', '', detail);
  small.setAttribute('aria-hidden', 'true');
  node.append(top, small);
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
