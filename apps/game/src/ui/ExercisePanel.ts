import { choiceWords, formatExercise, isChanceExercise, isChoiceExercise, speakExercise, type Exercise, type Locale, type UniGuide, type UniPicture } from '@kalku/exercises';
import { lidIconUrl, type LidKind } from './lidIcon';
import type { DuelButton } from '@kalku/content';
import { tr, trf } from '../i18n';
import { portraitCanvas } from './spriteCanvas';
import { hasVoice, onVoicesChanged, speak, stopSpeaking } from '../speech';
import { expectAnswer, expectChoice } from '../testHook';
import { leave } from './transitions';
import { glyph, iconButton, keypadKeys, pips, richText, richTextPlain, type Glyph } from './icons';
import { plainText } from '../iconText';
import { fractionFigure, fractionNumber } from './fractionFigure';
import { isMeasureFigure, measureFigure, unitBlank } from './measureFigure';
import { isTimeFigure, timeFigure } from './timeFigure';
import { dataFigure, isDataFigure } from './dataFigure';
import { geoFigure, isGeoFigure } from './geoFigure';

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
  /** Gastar un comodín: Uni la hace contigo. */
  onUni?(): void;
  /** Sin resolver: Uni enseña cómo se hace y el turno acaba sin efecto. */
  onShowHow?(): void;
  /** Visto cómo se hace: sigue el combate. */
  onHowDone?(): void;
  /** Cada toque del teclado de números (para el detector de toques al azar, #263). */
  onTap?(): void;
  /** Una opción de la manía (su valor, como texto). */
  onManiaPick?(value: string): void;
  /** Tocar una piedra del rescate (su posición). */
  onStone?(index: number): void;
  /** Comprobar las piedras tocadas. */
  onStonesCheck?(): void;
}

/**
 * La manía de la criatura tal como se pinta (#216). `figure` es lo que se ve
 * encima de los botones: la recta de Sumus, la serie de Multiplus, los trozos
 * de Repartus o la historia de Problemus. Con `typed`, en vez de opciones va
 * el teclado (tras fallar eligiendo un número: no se adivina probando).
 */
export interface ManiaView {
  title: string;
  ask: string;
  figure?: ManiaFigure;
  /** Cómo van los botones: en la recta, nubes 2×2, en fila u operaciones. */
  layout: 'line' | 'clouds' | 'row' | 'ops';
  options: ManiaOption[];
  typed: boolean;
  feedback?: { text: string; kind: 'bad' | 'info' };
  /** El `value` de la opción buena: solo para el enganche de los jugadores simulados (`testHook.ts`), nunca se pinta. */
  right?: string;
}

export type ManiaFigure =
  | { kind: 'series'; numbers: number[] }
  | { kind: 'pieces'; whole: number; parts: number }
  | { kind: 'story'; text: string };

export interface ManiaOption {
  label: string;
  value: string;
  /** Una opción ya descartada (se ve tachada y no se puede tocar). */
  off?: boolean;
  /** Ya tocada en su orden (Tachones). */
  done?: boolean;
  /** Número pequeño encima (el nombre de la operación, por ejemplo). */
  small?: string;
  /** Icono pequeño encima, en pixel art (la manía, por ejemplo). */
  smallIcon?: Glyph;
  aria?: string;
}

/** El rescate exacto (#215): la chispa justa y las piedras para tocar. */
export interface StonesView {
  title: string;
  ask: string;
  /** La frase larga solo se oye: el título ya la dice (H27). */
  askHidden?: boolean;
  stones: { label: string; picked: boolean; glow: boolean }[];
  /** Lo que llevan las piedras tocadas («8 + 5 = 13»), o vacío. */
  sum: string;
  feedback?: { text: string; kind: 'bad' | 'info' | 'good' };
  /** Botón de Uni (desde el segundo fallo, si quedan comodines). */
  uni?: UniView;
  /** «Ver cómo se hace» (desde el segundo fallo). */
  how: boolean;
}

/** Comodines de Uni que quedan, para los puntos del botón (dos llenos y uno vacío = quedan 2 de 3). */
export interface UniView {
  left: number;
  max: number;
}

/**
 * Las ayudas del panel de la cuenta (nunca más de 3 botones además del
 * teclado): «Pista» si queda alguna, «Uni» desde el primer fallo si quedan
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
  /** Icono en pixel art del gesto (o ninguno). */
  icon?: Glyph;
  label: string;
  /** Número grande (el daño de una carta), si lo hay. */
  big?: string;
  detail: string;
  face: string;
  /** Marca pequeña en la esquina, por ejemplo «×1,5» en la debilidad. */
  badge?: string;
  /** Marca con icono en la esquina (la estrella de la carta estrella, el lápiz del Trazo). */
  badgeIcon?: Glyph;
  /** Texto completo para el lector de pantalla. */
  aria: string;
  /** En el Escudo: la tapa de Tecla dibujada en vez del icono (su color es el del Escudo; `empty`, el hueco de la entrada). */
  lid?: LidKind;
}

export interface ActionsView {
  choices: DuelChoice[];
  /** Línea de abajo (por ejemplo, la respuesta revelada). */
  tag?: string;
  /** Lo que anuncia la criatura, repetido en el panel: qué hará y qué significa, en corto. */
  intent?: { title: string; note: string };
  /** Solo los botones, sin «¿Qué haces?» (de 5 a 8 años, #260). */
  plain?: boolean;
  /** Texto del botón pequeño de abajo (por defecto «Ajustes»; en pareja, «Parar»). */
  menuLabel?: string;
  /**
   * `false`: sin botón pequeño debajo de las cartas. El combate lleva Ajustes en un engranaje
   * arriba a la derecha (H12, 20 dic 2026): los niños que iban tocando cartas acababan en Ajustes.
   */
  menu?: boolean;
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
  /** El ejercicio de ahora es de azar (tres palabras en vez del teclado). */
  private chance = false;
  /** Cifras que caben en la respuesta: 3, y 4 en la medida (1.000 g, 2.000 ml). */
  private maxDigits = 3;
  private locale: Locale = 'es';
  private autoVoice = false;
  private stopWatchingVoices: (() => void) | undefined;
  /** De dónde sale el número que vuela hasta la criatura (la respuesta o el botón tocado, #213). */
  private fromRect: DOMRect | undefined;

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
    leave(this.root);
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
      const node = gesture(choice, () => this.callbacks.onAction(choice.id), this.locale);
      grid.append(node);
    }
    this.root.replaceChildren(
      ...(options.intent ? [intentLine(options.intent, this.locale)] : []),
      ...(options.plain ? [] : [el('p', 'panel-title panel-actions-title', tr('chooseAction', this.locale))]),
      grid,
      ...(options.tag ? [el('p', 'panel-feedback', options.tag)] : []),
      ...(options.menu === false ? [] : [button(options.menuLabel ?? tr('settings', this.locale), 'btn btn-small', () => this.callbacks.onOpenSettings())]),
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
    // El azar y los cuartos ya se contestan tocando: las tres palabras o frases, no tres números.
    const row3 = isChoiceExercise(exercise) ? this.chanceRow(exercise) : el('div', 'choice-row');
    for (const n of isChoiceExercise(exercise) ? [] : choices) {
      const node = button(String(n), 'btn btn-choice', () => {
        this.fromRect = node.getBoundingClientRect();
        this.callbacks.onSubmit(String(n));
      });
      row3.append(node);
    }
    this.root.replaceChildren(
      tag ? richText(el('p', 'panel-tag'), tag, this.locale) : el('span'),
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
    if (exercise.figure && isTimeFigure(exercise.figure)) {
      // La hora (Torre del Reloj): el reloj o el calendario, la pregunta corta y la casilla con lo que va
      // delante («8:▢») o detrás («▢:30», «▢ min»). Los cuartos, sin casilla: se toca la frase.
      const box = el('div', 'frac-figure');
      const blank = el('p', 'msr-blank');
      if (exercise.lead) blank.append(el('span', 'msr-unit', exercise.lead));
      blank.append(el('span', 'msr-box', '▢'));
      if (exercise.unit) blank.append(el('span', 'msr-unit', exercise.unit));
      blank.setAttribute('aria-hidden', 'true');
      box.append(timeFigure(exercise.figure, this.locale), el('p', 'exercise exercise-story', (exercise.ask ?? exercise.story)?.[this.locale] ?? shown), ...(isChoiceExercise(exercise) ? [] : [blank]));
      exerciseLine.append(box);
    } else if (exercise.unit) {
      // Medida (Castillo del Mercado): el dibujo si lo hay, la pregunta corta y la casilla con su unidad («▢ cm»).
      const box = el('div', 'frac-figure');
      const figure = exercise.figure && isMeasureFigure(exercise.figure) ? [measureFigure(exercise.figure, this.locale)] : [];
      box.append(...figure, el('p', 'exercise exercise-story', (exercise.ask ?? exercise.story)?.[this.locale] ?? shown), unitBlank(exercise.unit, exercise.lead));
      exerciseLine.append(box);
    } else if (exercise.figure && isDataFigure(exercise.figure)) {
      // Datos (Observatorio de las Nubes): el dibujo, la pregunta corta y la casilla (el azar, sin casilla: se toca la palabra).
      const box = el('div', 'frac-figure');
      const blank = el('p', 'msr-blank');
      blank.append(el('span', 'msr-box', '▢'));
      blank.setAttribute('aria-hidden', 'true');
      box.append(dataFigure(exercise.figure, this.locale), el('p', 'exercise exercise-story', (exercise.ask ?? exercise.story)?.[this.locale] ?? shown), ...(isChanceExercise(exercise) ? [] : [blank]));
      exerciseLine.append(box);
    } else if (exercise.figure && isGeoFigure(exercise.figure)) {
      // Geometría (Castillo de los Espejos): el dibujo, la pregunta corta y la casilla.
      const box = el('div', 'frac-figure');
      const blank = el('p', 'msr-blank');
      blank.append(el('span', 'msr-box', '▢'));
      blank.setAttribute('aria-hidden', 'true');
      box.append(geoFigure(exercise.figure), el('p', 'exercise exercise-story', (exercise.ask ?? exercise.story)?.[this.locale] ?? shown), blank);
      exerciseLine.append(box);
    } else if (exercise.figure && !isMeasureFigure(exercise.figure)) {
      // Fracciones: el dibujo, la pregunta corta y, al leer una barra, la fracción con su hueco.
      const box = el('div', 'frac-figure');
      const number = fractionNumber(exercise, this.locale);
      box.append(fractionFigure(exercise.figure), el('p', 'exercise exercise-story', (exercise.ask ?? exercise.story)?.[this.locale] ?? shown), ...(number ? [number] : []));
      exerciseLine.append(box);
    } else if (!exercise.story && !isChoiceExercise(exercise) && shown.split('▢').length === 2) {
      // Lo que escribe el niño va DENTRO de la cajita de la cuenta («5 + 2 = [7]»), no en otra
      // raya debajo: así parecía otra cuenta (16 dic, captura de Luis en el móvil).
      const [before = '', after = ''] = shown.split('▢');
      const line = el('p', equationClass(shown));
      line.append(document.createTextNode(before), el('span', 'answer eq-blank', ''), document.createTextNode(after));
      exerciseLine.append(line);
    } else exerciseLine.append(el('p', exercise.story ? 'exercise exercise-story' : equationClass(shown), shown));
    // El altavoz solo aparece si el navegador tiene voz en este idioma (a veces carga tarde).
    // Si la voz llega tarde y la voz automática está activa, se lee una sola vez, al aparecer el botón.
    const showSpeaker = (): void => {
      if (exerciseLine.querySelector('.btn-speaker') || !hasVoice(this.locale)) return;
      exerciseLine.append(iconButton('sound', 'btn-speaker', () => speak(text, this.locale), tr('listen', this.locale)));
      if (this.autoVoice) speak(text, this.locale);
    };
    showSpeaker();
    this.stopWatchingVoices = onVoicesChanged(showSpeaker);
    return exerciseLine;
  }

  showExercise(exercise: Exercise, tag?: string, chrome?: ExerciseChrome): void {
    this.answer = '';
    this.maxDigits = exercise.unit ? 4 : 3;
    expectAnswer(exercise.answer);
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'exercise';
    this.chance = isChoiceExercise(exercise);
    const keypad = this.chance ? this.chanceRow(exercise) : this.keypad();
    const exerciseLine = this.exerciseLine(exercise);
    // La casilla de un dibujo («▢ cm», «8:▢») también recibe lo que se escribe.
    const boxes = exerciseLine.querySelectorAll<HTMLElement>('.msr-box');
    if (!this.chance && !exerciseLine.querySelector('.answer') && boxes.length === 1 && boxes[0]) {
      boxes[0].className = 'msr-box answer eq-blank';
      boxes[0].textContent = '';
    }
    const inLine = exerciseLine.querySelector('.answer') !== null;

    this.root.replaceChildren(
      ...(chrome ? headerOf(chrome) : []),
      tag ? richText(el('p', 'panel-tag'), tag, this.locale) : el('span'),
      exerciseLine,
      // En el azar no se escribe: no hay raya de respuesta.
      ...(this.chance || inLine ? [] : [el('p', 'answer', '')]),
      el('p', 'panel-feedback', ''),
      keypad,
      this.helpRow({ hint: true }),
      ...(chrome ? [button(chrome.skipLabel, 'btn btn-quiet', () => chrome.onSkip())] : []),
    );
    this.renderAnswer();
  }

  /**
   * El azar (debate del Observatorio, 15 dic): tres botones grandes, siempre en
   * el mismo orden, con icono y palabra. Los cuartos de la Torre del Reloj: tres
   * frases, una debajo de otra, sin icono. Cuenta el primer toque: tocar ya contesta.
   */
  private chanceRow(exercise: Exercise): HTMLElement {
    const chance = isChanceExercise(exercise);
    const row = el('div', chance ? 'chance-row' : 'chance-row chance-phrases');
    const icons = ['check', 'maybe', 'close'] as const;
    (choiceWords(exercise) ?? []).forEach((word, i) => {
      const node = button(word[this.locale], 'btn btn-chance', () => {
        if (this.root.dataset.state !== 'exercise' && this.root.dataset.state !== 'choice') return;
        this.callbacks.onTap?.();
        this.fromRect = node.getBoundingClientRect();
        this.callbacks.onSubmit(String(i + 1));
      });
      node.dataset.value = String(i + 1);
      if (chance) node.prepend(glyph(icons[i] ?? 'check', 36));
      row.append(node);
    });
    return row;
  }

  /** Teclado numérico en pantalla (teclas de 48 px como poco). */
  private keypad(): HTMLElement {
    const keypad = el('div', 'keypad');
    keypad.append(...keypadKeys((d) => this.type(d), () => this.erase(), () => this.submit(), { erase: tr('erase', this.locale), ok: tr('check', this.locale) }));
    return keypad;
  }

  /**
   * Los botones de debajo del teclado: pista y Uni. Comprobar es la tecla de la marca
   * del teclado; antes había también un botón «Comprobar» que hacía lo mismo
   * (revisión del 13 dic: dos botones para una cosa).
   */
  private helpRow(help: HelpView): HTMLElement {
    const node = row(
      ...(help.hint ? [button(tr('hint', this.locale), 'btn btn-small', () => this.callbacks.onHint())] : []),
      ...(help.uni ? [this.uniButton(help.uni, tr('uniButton', this.locale), 'btn btn-small btn-uni')] : []),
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
    const node = button('', className, () => this.callbacks.onUni?.(), uni.max > 0 ? trf('uniAria', this.locale, { n: uni.left, max: uni.max }) : label);
    const dots = el('span', 'uni-dots');
    dots.append(...pips('pip', uni.left, uni.max, 24));
    dots.setAttribute('aria-hidden', 'true');
    const name = el('span', 'uni-name', label);
    name.setAttribute('aria-hidden', 'true');
    node.append(portraitCanvas('uni', 'uni-face'), name, dots);
    return node;
  }

  /**
   * Tras el segundo fallo con comodines: «Con Uni» o «Ver cómo se hace».
   * Sin teclado: o se llama a Uni o se mira cómo se hace. Con `max: 0`, Uni no
   * gasta comodín (el Corro) y no se pinta ninguno.
   */
  showStuck(exercise: Exercise, uni: UniView, tag?: string, noteText = tr('uniStuck', this.locale)): void {
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'stuck';
    const feedback = el('p', 'panel-feedback', noteText);
    feedback.dataset.kind = 'info';
    this.root.replaceChildren(
      tag ? richText(el('p', 'panel-tag'), tag, this.locale) : el('span'),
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
    this.root.replaceChildren(tag ? richText(el('p', 'panel-tag'), tag, this.locale) : el('span'), this.uniBox(guide, tr('uniTitle', this.locale)), ask, feedback, keypad, this.helpRow({ hint: false }));
    this.renderAnswer();
    if (this.autoVoice && hasVoice(this.locale)) speak([...guide.steps, guide.ask.slice(0, -1)].join(' '), this.locale);
  }

  /**
   * «Ver cómo se hace»: Uni enseña los pasos y el número. El turno acaba sin
   * efecto, pero no se pierde nada (`noteText`, si en esa pantalla pasa otra cosa).
   */
  showHow(exercise: Exercise, guide: UniGuide, tag?: string, noteText = tr('howNote', this.locale)): void {
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'how';
    expectAnswer(undefined);
    const done = el('p', 'uni-ask uni-done', guide.done);
    const note = el('p', 'panel-feedback', noteText);
    note.dataset.kind = 'info';
    this.root.replaceChildren(
      tag ? richText(el('p', 'panel-tag'), tag, this.locale) : el('span'),
      this.exerciseLine(exercise),
      this.uniBox(guide, tr('howTitle', this.locale)),
      done,
      note,
      button(tr('howNext', this.locale), 'btn btn-primary', () => this.callbacks.onHowDone?.()),
    );
    // La cuenta de arriba, ya con su número: si no, nadie decía cuánto da.
    const blank = this.root.querySelector('.eq-blank');
    if (blank) blank.textContent = String(exercise.answer);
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
   * De dónde sale el número que vuela (lo último que se contestó), y se
   * olvida. Hay que pedirlo antes de `showCasting`, que quita el teclado.
   */
  takeAnswerRect(): DOMRect | undefined {
    const rect = this.fromRect;
    this.fromRect = undefined;
    return rect && rect.width > 0 ? rect : undefined;
  }

  /**
   * La manía de la criatura (#216): su pregunta, lo que se ve (recta, serie,
   * trozos o historia) y los botones; o el teclado, si ya se escribe.
   */
  showMania(view: ManiaView): void {
    this.answer = '';
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = view.typed ? 'exercise' : 'mania';
    const right = view.options.find((o) => view.right !== undefined && o.value === view.right);
    expectAnswer(view.typed && view.right !== undefined && view.right !== '' && Number.isFinite(Number(view.right)) ? Number(view.right) : undefined);
    expectChoice(view.typed || !right ? undefined : (right.aria ?? right.label));
    const head = richText(el('p', 'panel-tag mania-title'), view.title, this.locale);
    const ask = el('p', 'mania-ask', view.ask);
    const parts: HTMLElement[] = [head];
    if (view.figure) parts.push(maniaFigure(view.figure));
    parts.push(ask);
    if (view.typed) {
      parts.push(el('p', 'answer', ''));
    } else {
      const grid = el('div', `mania-options mania-${view.layout}`);
      grid.dataset.count = String(view.options.length);
      for (const o of view.options) {
        const node = button('', `btn mania-option${o.off ? ' mania-off' : ''}${o.done ? ' mania-done' : ''}`, () => {
          this.fromRect = node.getBoundingClientRect();
          this.callbacks.onManiaPick?.(o.value);
        }, o.aria ?? o.label);
        if (o.small || o.smallIcon) {
          const small = el('small', '', o.small ?? '');
          if (o.smallIcon) small.append(glyph(o.smallIcon, 24));
          small.setAttribute('aria-hidden', 'true');
          node.append(small);
        }
        const big = el('span', 'mania-big', o.label);
        big.setAttribute('aria-hidden', 'true');
        node.append(big);
        node.disabled = o.off === true || o.done === true;
        grid.append(node);
      }
      parts.push(grid);
    }
    const feedback = el('p', 'panel-feedback', '');
    if (view.feedback) setFeedback(feedback, view.feedback.text, view.feedback.kind, this.locale);
    parts.push(feedback);
    if (view.typed) parts.push(this.keypad(), this.helpRow({ hint: false }));
    this.root.replaceChildren(...parts);
    this.renderAnswer();
    if (this.autoVoice && hasVoice(this.locale)) speak(view.figure?.kind === 'story' ? `${view.figure.text} ${view.ask}` : view.ask, this.locale);
  }

  /**
   * El rescate exacto (#215): la chispa justa y las piedras. Tocar una piedra
   * la coge o la suelta; «Comprobar» mira si da justo.
   */
  showStones(view: StonesView): void {
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.dataset.state = 'stones';
    expectAnswer(undefined);
    const stones = el('div', 'spark-stones');
    stones.dataset.count = String(view.stones.length);
    view.stones.forEach((s, i) => {
      const node = button(s.label, `btn spark-stone${s.picked ? ' spark-picked' : ''}${s.glow ? ' spark-glow' : ''}`, () => {
        this.fromRect = node.getBoundingClientRect();
        this.callbacks.onStone?.(i);
      }, `${trf('stoneAria', this.locale, { n: i + 1 })}: ${s.label}`);
      node.setAttribute('aria-pressed', String(s.picked));
      stones.append(node);
    });
    const feedback = el('p', 'panel-feedback', '');
    setFeedback(feedback, view.feedback?.text ?? (view.askHidden ? ' ' : view.ask), view.feedback?.kind ?? 'info', this.locale);
    const sum = el('p', 'spark-sum', view.sum || ' ');
    sum.setAttribute('aria-live', 'polite');
    const help = row(
      ...(view.uni ? [this.uniButton(view.uni, tr('uniButton', this.locale), 'btn btn-small btn-uni')] : []),
      ...(view.how ? [button(tr('showHow', this.locale), 'btn btn-small', () => this.callbacks.onShowHow?.())] : []),
      button(tr('check', this.locale), 'btn btn-primary', () => this.callbacks.onStonesCheck?.()),
    );
    help.classList.add('panel-help');
    this.root.replaceChildren(richText(el('p', 'panel-tag spark-title'), view.title, this.locale), stones, sum, feedback, help);
    if (this.autoVoice && hasVoice(this.locale)) speak(`${view.title}. ${view.ask}`, this.locale);
  }

  /**
   * Tras acertar: quita el teclado y deja solo el mensaje, para que el combate
   * se vea grande mientras sale el hechizo.
   */
  showCasting(text: string, kind: 'good' | 'info' | 'saved' = 'good', solved?: string): void {
    this.root.dataset.state = 'casting';
    this.stopWatchingVoices?.();
    stopSpeaking();
    const feedback = el('p', 'panel-feedback panel-feedback-big', text);
    feedback.dataset.kind = kind;
    // `solved`: la cuenta resuelta se queda a la vista, pequeña y en tinta (acta de los 3 primeros minutos).
    this.root.replaceChildren(...(solved ? [el('p', 'panel-solved', solved)] : []), feedback);
  }

  /** Mientras sale el golpe y contesta la criatura, tocar el panel se salta la espera. */
  private readonly skipListener = (): void => {
    if (this.root.dataset.state === 'casting') this.callbacks.onSkip?.();
  };

  /** `picture`: el dibujo de la pista (la cosa contable del castillo), debajo de la frase; sin él, se quita el que hubiera. */
  showFeedback(text: string, kind: 'good' | 'bad' | 'info', picture?: HTMLElement): void {
    const feedback = this.root.querySelector<HTMLElement>('.panel-feedback');
    if (!feedback) return;
    setFeedback(feedback, text, kind, this.locale);
    this.root.querySelector('.motif-hint')?.remove();
    if (picture) feedback.after(picture);
  }

  clearAnswer(): void {
    this.answer = '';
    this.renderAnswer();
  }

  /** `exam`: estrellas de la prueba del jefe y un ánimo (#136), en su propia línea. */
  showResult(title: string, detail: string, buttonLabel: string = tr('nextBattle', this.locale), exam?: { stars: string; note: string }, summary?: string): void {
    this.root.dataset.state = 'result';
    this.stopWatchingVoices?.();
    stopSpeaking();
    this.root.replaceChildren(
      el('p', 'panel-title', title),
      ...(summary ? [this.summaryLine(summary)] : []),
      el('p', 'panel-feedback', detail),
      ...(exam ? [richText(el('p', 'exam-stars'), exam.stars, this.locale, 36), el('p', 'panel-feedback exam-note', exam.note)] : []),
      button(buttonLabel, 'btn btn-primary', () => this.callbacks.onNext()),
    );
  }

  /** El resumen del combate (#213), con el altavoz si hay voz: Uni lo lee. */
  private summaryLine(summary: string): HTMLElement {
    const line = el('p', 'panel-summary');
    line.append(el('span', '', summary));
    if (hasVoice(this.locale)) line.append(iconButton('sound', 'btn-speaker', () => speak(summary, this.locale), tr('summaryListen', this.locale)));
    return line;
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

  /** Contenido propio de una escena en el mismo panel (elegir gesto y enseñarlo en el Corro). `state` cambia el estilo. */
  showNodes(state: string, ...nodes: HTMLElement[]): void {
    this.stopWatchingVoices?.();
    stopSpeaking();
    expectAnswer(undefined);
    this.root.dataset.state = state;
    this.root.replaceChildren(...nodes);
    this.root.scrollTop = 0;
  }

  private type(digit: string): void {
    if (this.root.dataset.state !== 'exercise') return;
    this.callbacks.onTap?.();
    if (this.answer.length >= this.maxDigits) return;
    this.answer += digit;
    this.renderAnswer();
  }

  private erase(): void {
    this.answer = this.answer.slice(0, -1);
    this.renderAnswer();
  }

  private submit(): void {
    if (this.root.dataset.state !== 'exercise') return;
    this.fromRect = this.root.querySelector('.answer')?.getBoundingClientRect();
    this.callbacks.onSubmit(this.answer);
  }

  private renderAnswer(): void {
    const answer = this.root.querySelector<HTMLElement>('.answer');
    if (answer) answer.textContent = this.answer || '\u00a0';
  }

  private onKey(e: KeyboardEvent): void {
    if (this.root.dataset.state !== 'exercise') return;
    // El azar: 1, 2 o 3 en el teclado del ordenador tocan la palabra de ese sitio.
    if (this.chance) {
      if (/^[1-3]$/.test(e.key)) this.root.querySelector<HTMLButtonElement>(`.btn-chance[data-value="${e.key}"]`)?.click();
      return;
    }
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
  return [richTextPlain(el('p', 'panel-title'), chrome.title), bar, el('p', 'panel-progress', chrome.progressLabel)];
}

function intentLine(intent: { title: string; note: string }, locale: Locale): HTMLElement {
  const node = el('p', 'panel-intent');
  node.append(richText(el('strong', ''), intent.title, locale), richText(el('span', ''), intent.note, locale));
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

/** Lo que se ve de la manía encima de los botones: la serie, los trozos iguales o la historia. */
function maniaFigure(f: ManiaFigure): HTMLElement {
  if (f.kind === 'story') return el('p', 'mania-story', f.text);
  if (f.kind === 'series') {
    const node = el('p', 'mania-series');
    for (const n of f.numbers) node.append(el('span', 'mania-term', String(n)));
    node.append(el('span', 'mania-term mania-ask-term', '?'));
    return node;
  }
  const node = el('div', 'mania-pieces');
  node.setAttribute('aria-hidden', 'true');
  const whole = el('span', 'mania-whole', String(f.whole));
  const bar = el('div', 'mania-bar');
  for (let i = 0; i < f.parts; i += 1) bar.append(el('span', 'mania-piece', '?'));
  node.append(whole, bar);
  return node;
}

function row(...children: HTMLElement[]): HTMLElement {
  const node = el('div', 'row');
  node.append(...children);
  return node;
}

/** Desde cuántas letras el nombre de un gesto es largo para una carta estrecha («× Multiplicar» tiene 13). */
const LONG_LABEL = 11;

/** Botón de un gesto: icono y nombre, el número grande (si lo hay) y una línea pequeña. */
function gesture(choice: DuelChoice, onClick: () => void, locale: Locale): HTMLButtonElement {
  const node = button('', `btn btn-spell btn-face-${choice.face}${choice.id === 'rescue' ? ' btn-rescue' : ''}`, onClick, plainText(choice.aria, locale));
  node.dataset.gesture = choice.id;
  const lid = choice.lid ? lidIconUrl(choice.lid) : undefined;
  // «× Multiplicar» no cabe en una línea con tres cartas por fila: el CSS le ajusta la letra (23 dic).
  const top = el('span', `spell-label${choice.label.length > LONG_LABEL ? ' spell-label-long' : ''}`, choice.label);
  if (!lid && choice.icon) {
    top.prepend(glyph(choice.icon, 24));
    top.classList.add('has-icon');
  }
  top.setAttribute('aria-hidden', 'true');
  if (lid) {
    const img = document.createElement('img');
    img.className = `spell-lid spell-lid-${choice.lid}`;
    img.src = lid;
    img.alt = '';
    top.prepend(img);
  }
  node.append(top);
  if (choice.big !== undefined) {
    const big = el('span', 'spell-big', choice.big);
    big.setAttribute('aria-hidden', 'true');
    node.append(big);
  }
  const small = richTextPlain(el('small', ''), choice.detail);
  small.removeAttribute('aria-label');
  small.setAttribute('aria-hidden', 'true');
  node.append(small);
  if (choice.badge || choice.badgeIcon) {
    const badge = el('span', 'spell-badge', choice.badge ?? '');
    if (choice.badgeIcon) badge.append(glyph(choice.badgeIcon, 24));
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

/**
 * Escribe un mensaje del panel. Un fallo («Todavía no.» + la pista) va en dos
 * líneas, en tinta y en una caja ámbar, nunca en rojo: el rojo es del Borrón y
 * de los corazones (acta de los 3 primeros minutos, 17 dic 2026).
 */
export function setFeedback(feedback: HTMLElement, text: string, kind: string, locale: Locale): void {
  feedback.dataset.kind = kind;
  const verdict = tr('wrong', locale);
  if (kind === 'bad' && text.startsWith(verdict) && text.length > verdict.length) {
    const strong = document.createElement('strong');
    strong.className = 'feedback-verdict';
    strong.textContent = verdict;
    const rest = document.createElement('span');
    rest.className = 'feedback-hint';
    rest.textContent = text.slice(verdict.length).trim();
    feedback.replaceChildren(strong, rest);
    return;
  }
  feedback.textContent = text;
}
