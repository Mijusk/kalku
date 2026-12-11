import { formatExercise, speakExercise, type Exercise, type Locale, type UniGuide, type UniPicture } from '@kalku/exercises';
import type { DuelButton } from '@kalku/content';
import { tr, trf } from '../i18n';
import { portraitCanvas } from './spriteCanvas';
import { hasVoice, onVoicesChanged, speak, stopSpeaking } from '../speech';
import { expectAnswer } from '../testHook';

/**
 * Panel de ejercicios en HTML, encima del canvas de Phaser.
 * Los números van en HTML (no en píxeles) para que se lean grandes y
 * nítidos, con teclado numérico en pantalla para tablets.
 */
export interface PanelCallbacks {
  onAction(action: DuelButton): void;
  onSubmit(answer: string): void;
  onHint(): void;
  onNext(): void;
  onOpenSettings(): void;
  /** Tocar mientras sale el golpe o contesta la criatura: se salta la espera. */
  onSkip?(): void;
  /** 🤝 Gastar un comodín: Uni la hace contigo. */
  onUni?(): void;
  /** Sin resolver: Uni enseña cómo se hace y el turno acaba sin efecto. */
  onShowHow?(): void;
  /** Visto cómo se hace: sigue el combate. */
  onHowDone?(): void;
  /** Cada toque del teclado de números (para el detector de toques al azar, #263). */
  onTap?(): void;
}

/** Comodines de Uni que quedan, para los puntos del botón (●●○ = quedan 2 de 3). */
export interface UniView {
  left: number;
  max: number;
}

/**
 * Las ayudas del panel de la cuenta (nunca más de 3 botones además del
 * teclado): «Pista» si queda alguna, «🤝 Uni» desde el primer fallo si quedan
 * comodines, y «Comprobar».
 */
export interface HelpView {
  hint: boolean;
  uni?: UniView;
}

/**
 * Un gesto del duelo tal como se pinta: icono, nombre, un número grande (el
 * daño de la carta) y una línea pequeña. `face` cambia el color de la cara
 * (la operación de la carta, el color del escudo, la Cadena o rescatar).
 */
export interface DuelChoice {
  id: DuelButton;
  icon: string;
  label: string;
  /** Número grande (el daño de una carta), si lo hay. */
  big?: string;
  detail: string;
  face: string;
  /** Marca pequeña en la esquina, por ejemplo «×1,5» en la debilidad o la estrella de la carta estrella. */
  badge?: string;
  /** Texto completo para el lector de pantalla. */
  aria: string;
}

export interface ActionsView {
  choices: DuelChoice[];
  /** Línea de abajo (por ejemplo, la respuesta revelada). */
  tag?: string;
  /** Lo que anuncia la criatura, repetido en el panel: qué hará y qué significa, en corto. */
  intent?: { title: string; note: string };
  /** Solo los botones, sin «¿Qué haces?» (de 5 a 8 años, #260). */
  plain?: boolean;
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
    this.root.addEventListener('pointerdown', this.skipListener);
    window.addEventListener('keydown', this.keyListener);
  }

  /** Quita el panel y deja de escuchar el teclado (al salir de la escena). */
  destroy(): void {
    window.removeEventListener('keydown', this.keyListener);
    this.root.removeEventListener('pointerdown', this.skipListener);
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
   * Los gestos del duelo (Escudo, cartas, Cadena y rescatar), con lo que
   * anuncia la criatura encima. Como mucho 3 de 5 a 8 años y 5 de 8 a 12.
   */
  showActions(options: ActionsView): void {
    this.root.dataset.state = 'actions';
    // El ejercicio ya no está en pantalla: que no se lea ni al cargar voces tarde.
    this.stopWatchingVoices?.();
    stopSpeaking();
    const grid = el('div', 'spell-grid');
    grid.dataset.count = String(options.choices.length);
    for (const choice of options.choices) {
      const node = gesture(choice, () => this.callbacks.onAction(choice.id));
      grid.append(node);
    }
    this.root.replaceChildren(
      ...(options.intent ? [intentLine(options.intent)] : []),
      ...(options.plain ? [] : [el('p', 'panel-title panel-actions-title', tr('chooseAction', this.locale))]),
      grid,
      ...(options.tag ? [el('p', 'panel-feedback', options.tag)] : []),
      button(tr('settings', this.locale), 'btn btn-small', () => this.callbacks.onOpenSettings()),
    );
  }

  /**
   * El Escudo: la cuenta y tres respuestas para tocar (sin teclado). Si falla
   * eligiendo, la escena pasa a `showExercise` para escribirla.
   */
  showChoices(exercise: Exercise, choices: readonly number[], tag?: string): void {
    this.answer = '';
    expectAnswer(exercise.answer);
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'choice';
    const line = this.exerciseLine(exercise);
    const row3 = el('div', 'choice-row');
    for (const n of choices) row3.append(button(String(n), 'btn btn-choice', () => this.callbacks.onSubmit(String(n))));
    this.root.replaceChildren(
      tag ? el('p', 'panel-tag', tag) : el('span'),
      line,
      el('p', 'panel-feedback', tr('shieldChoose', this.locale)),
      row3,
      button(tr('hint', this.locale), 'btn btn-small', () => this.callbacks.onHint()),
    );
  }

  /** La cuenta en grande y, si hay voz, el altavoz (se lee sola con la voz automática). */
  private exerciseLine(exercise: Exercise): HTMLElement {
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
    return exerciseLine;
  }

  showExercise(exercise: Exercise, tag?: string, chrome?: ExerciseChrome): void {
    this.answer = '';
    expectAnswer(exercise.answer);
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'exercise';
    const keypad = this.keypad();
    const exerciseLine = this.exerciseLine(exercise);

    this.root.replaceChildren(
      ...(chrome ? headerOf(chrome) : []),
      tag ? el('p', 'panel-tag', tag) : el('span'),
      exerciseLine,
      el('p', 'answer', ''),
      el('p', 'panel-feedback', ''),
      keypad,
      this.helpRow({ hint: true }),
      ...(chrome ? [button(chrome.skipLabel, 'btn btn-quiet', () => chrome.onSkip())] : []),
    );
    this.renderAnswer();
  }

  /** Teclado numérico en pantalla (teclas de 48 px como poco). */
  private keypad(): HTMLElement {
    const keypad = el('div', 'keypad');
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']) {
      const action = key === '⌫' ? () => this.erase() : key === '✓' ? () => this.submit() : () => this.type(key);
      keypad.append(button(key, key === '✓' ? 'key key-ok' : 'key', action, key === '⌫' ? tr('erase', this.locale) : undefined));
    }
    return keypad;
  }

  /** Los botones de debajo del teclado: pista, Uni y comprobar (como mucho 3). */
  private helpRow(help: HelpView): HTMLElement {
    const node = row(
      ...(help.hint ? [button(tr('hint', this.locale), 'btn btn-small', () => this.callbacks.onHint())] : []),
      ...(help.uni ? [this.uniButton(help.uni, tr('uniButton', this.locale), 'btn btn-small btn-uni')] : []),
      button(tr('check', this.locale), 'btn btn-primary', () => this.submit()),
    );
    node.classList.add('panel-help');
    return node;
  }

  /** Cambia las ayudas sin tocar la cuenta, lo escrito ni la pista que se ve. */
  setHelp(help: HelpView): void {
    this.root.querySelector('.panel-help')?.replaceWith(this.helpRow(help));
  }

  /** El botón de Uni: su cara, el nombre y un punto por comodín (los gastados, vacíos). */
  private uniButton(uni: UniView, label: string, className: string): HTMLButtonElement {
    const node = button('', className, () => this.callbacks.onUni?.(), trf('uniAria', this.locale, { n: uni.left, max: uni.max }));
    const dots = el('span', 'uni-dots', '●'.repeat(uni.left) + '○'.repeat(Math.max(0, uni.max - uni.left)));
    dots.setAttribute('aria-hidden', 'true');
    const name = el('span', 'uni-name', label);
    name.setAttribute('aria-hidden', 'true');
    node.append(portraitCanvas('uni', 'uni-face'), name, dots);
    return node;
  }

  /**
   * Tras el segundo fallo con comodines: «🤝 Con Uni» o «Ver cómo se hace».
   * Sin teclado: o se llama a Uni o se mira cómo se hace.
   */
  showStuck(exercise: Exercise, uni: UniView, tag?: string): void {
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'stuck';
    const feedback = el('p', 'panel-feedback', tr('uniStuck', this.locale));
    feedback.dataset.kind = 'info';
    this.root.replaceChildren(
      tag ? el('p', 'panel-tag', tag) : el('span'),
      this.exerciseLine(exercise),
      feedback,
      row(this.uniButton(uni, tr('uniWith', this.locale), 'btn btn-uni btn-uni-big'), button(tr('showHow', this.locale), 'btn btn-small', () => this.callbacks.onShowHow?.())),
    );
  }

  /**
   * «Uni la hace contigo»: los pasos de Uni (con dibujo si lo hay) y el último
   * paso con el hueco, donde se escribe con el teclado. Solo «Comprobar».
   */
  showUni(exercise: Exercise, guide: UniGuide, tag?: string): void {
    this.answer = '';
    expectAnswer(exercise.answer);
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'exercise';
    const keypad = this.keypad();
    // El último paso, grande, con el número del niño en el hueco.
    const ask = el('p', 'uni-ask');
    ask.append(document.createTextNode(guide.ask.slice(0, -1)), el('span', 'answer', ''));
    const feedback = el('p', 'panel-feedback', tr('uniYourTurn', this.locale));
    feedback.dataset.kind = 'info';
    this.root.replaceChildren(tag ? el('p', 'panel-tag', tag) : el('span'), this.uniBox(guide, tr('uniTitle', this.locale)), ask, feedback, keypad, this.helpRow({ hint: false }));
    this.renderAnswer();
    if (this.autoVoice && hasVoice(this.locale)) speak([...guide.steps, guide.ask.slice(0, -1)].join(' '), this.locale);
  }

  /**
   * «Ver cómo se hace»: Uni enseña los pasos y el número. El turno acaba sin
   * efecto, pero no se pierde nada.
   */
  showHow(exercise: Exercise, guide: UniGuide, tag?: string): void {
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'how';
    expectAnswer(undefined);
    const done = el('p', 'uni-ask uni-done', guide.done);
    const note = el('p', 'panel-feedback', tr('howNote', this.locale));
    note.dataset.kind = 'info';
    this.root.replaceChildren(
      tag ? el('p', 'panel-tag', tag) : el('span'),
      this.exerciseLine(exercise),
      this.uniBox(guide, tr('howTitle', this.locale)),
      done,
      note,
      button(tr('howNext', this.locale), 'btn btn-primary', () => this.callbacks.onHowDone?.()),
    );
    if (this.autoVoice && hasVoice(this.locale)) speak([...guide.steps, guide.done].join(' '), this.locale);
  }

  /** La caja de Uni: su cara y un título, los pasos en orden y el dibujo. */
  private uniBox(guide: UniGuide, title: string): HTMLElement {
    const box = el('div', 'uni-box');
    const head = el('p', 'uni-title');
    head.append(portraitCanvas('uni', 'uni-face'), el('span', '', title));
    const steps = el('ol', 'uni-steps');
    for (const step of guide.steps) steps.append(el('li', '', step));
    box.append(head, steps);
    if (guide.picture) box.append(uniPicture(guide.picture));
    return box;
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

  /** Mientras sale el golpe y contesta la criatura, tocar el panel se salta la espera. */
  private readonly skipListener = (): void => {
    if (this.root.dataset.state === 'casting') this.callbacks.onSkip?.();
  };

  /** `picture`: el dibujo de la pista (la cosa contable del castillo), debajo de la frase; sin él, se quita el que hubiera. */
  showFeedback(text: string, kind: 'good' | 'bad' | 'info', picture?: HTMLElement): void {
    const feedback = this.root.querySelector<HTMLElement>('.panel-feedback');
    if (!feedback) return;
    feedback.textContent = text;
    feedback.dataset.kind = kind;
    this.root.querySelector('.motif-hint')?.remove();
    if (picture) feedback.after(picture);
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

  /**
   * Una pregunta corta con dos o tres botones grandes (por ejemplo, descansar
   * a mitad de la prueba «a mi ritmo», #262). El primero es el principal.
   */
  showOffer(title: string, note: string, options: readonly { label: string; onPick(): void }[]): void {
    this.root.dataset.state = 'offer';
    this.stopWatchingVoices?.();
    stopSpeaking();
    const row = el('div', 'panel-offer');
    options.forEach((o, i) => row.append(button(o.label, i === 0 ? 'btn btn-primary' : 'btn', () => o.onPick())));
    this.root.replaceChildren(el('p', 'panel-title', title), ...(note ? [el('p', 'panel-feedback', note)] : []), row);
    if (this.autoVoice && hasVoice(this.locale)) speak(`${title}. ${note}`, this.locale);
  }

  private type(digit: string): void {
    if (this.root.dataset.state !== 'exercise') return;
    this.callbacks.onTap?.();
    if (this.answer.length >= 3) return;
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

/**
 * El dibujo de Uni en HTML (lo que se lee va en los pasos; el dibujo es de
 * adorno para el lector de pantalla). Recta: paradas y saltos, con «?» en la
 * del niño. Bloques: centenas, barras de diez y cubitos. Grupos: puntos.
 */
function uniPicture(p: UniPicture): HTMLElement {
  const node = el('div', `uni-picture uni-${p.kind}`);
  node.setAttribute('aria-hidden', 'true');
  if (p.kind === 'line') {
    p.stops.forEach((stop, i) => {
      if (i > 0) node.append(el('span', 'uni-jump', p.jumps[i - 1] ?? ''));
      node.append(el('span', stop === null ? 'uni-stop uni-stop-ask' : 'uni-stop', stop === null ? '?' : String(stop)));
    });
    return node;
  }
  if (p.kind === 'blocks') {
    for (const n of p.numbers) {
      const number = el('div', 'uni-number');
      const pieces = el('div', 'uni-pieces');
      const add = (count: number, className: string): void => {
        for (let i = 0; i < count; i += 1) pieces.append(el('span', className));
      };
      add(Math.floor(n / 100), 'uni-hundred');
      add(Math.floor(n / 10) % 10, 'uni-ten');
      add(n % 10, 'uni-unit');
      number.append(pieces, el('span', 'uni-caption', String(n)));
      node.append(number);
    }
    return node;
  }
  for (let g = 0; g < p.groups; g += 1) {
    const group = el('div', 'uni-group');
    for (let i = 0; i < p.each; i += 1) group.append(el('span', 'uni-dot'));
    node.append(group);
  }
  return node;
}

function row(...children: HTMLElement[]): HTMLElement {
  const node = el('div', 'row');
  node.append(...children);
  return node;
}

/** Botón de un gesto: icono y nombre, el número grande (si lo hay) y una línea pequeña. */
function gesture(choice: DuelChoice, onClick: () => void): HTMLButtonElement {
  const node = button('', `btn btn-spell btn-face-${choice.face}${choice.id === 'rescue' ? ' btn-rescue' : ''}`, onClick, choice.aria);
  node.dataset.gesture = choice.id;
  const top = el('span', 'spell-label', `${choice.icon} ${choice.label}`);
  top.setAttribute('aria-hidden', 'true');
  node.append(top);
  if (choice.big !== undefined) {
    const big = el('span', 'spell-big', choice.big);
    big.setAttribute('aria-hidden', 'true');
    node.append(big);
  }
  const small = el('small', '', choice.detail);
  small.setAttribute('aria-hidden', 'true');
  node.append(small);
  if (choice.badge) {
    const badge = el('span', 'spell-badge', choice.badge);
    badge.setAttribute('aria-hidden', 'true');
    node.append(badge);
  }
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
