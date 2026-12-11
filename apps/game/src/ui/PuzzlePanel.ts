import type { Locale } from '@kalku/exercises';
import { tr } from '../i18n';
import { equationClass } from './ExercisePanel';
import { leave } from './transitions';

/**
 * Panel en HTML de los puzles de números (#117): la cuenta en grande, las
 * piezas que se pueden poner y los botones de siempre (quitar, empezar de
 * nuevo, pista, salir). El dibujo va en el canvas; aquí, solo letra clara y
 * botones grandes (al menos 48 px).
 */
export interface PuzzlePanelCallbacks {
  /** Pieza tocada: su valor (en el río, −1 o 1: un salto). */
  onPiece(value: number): void;
  onUndo(): void;
  onReset(): void;
  onHint(): void;
  /** «¡Listo!» o «¡Aquí!», en los puzles que no se resuelven solos. */
  onConfirm(): void;
  onExit(): void;
  /** Número escrito con el teclado y «✓» (piedras de saltos, #140). */
  onNumber?(value: number): void;
}

export interface PieceButton {
  value: number;
  /** Lo que se lee en el botón («5», «← 1», «Barra · 10»). */
  label: string;
  /** Para lectores de pantalla («Tablón de 5»). */
  aria: string;
  /** Muestra de la pieza (color y largo en px), como en el dibujo. */
  swatch?: { color: string; width: number };
}

export interface PuzzleView {
  title: string;
  /** En una sala: «Puzle 1 de 3» y cuánto lleva (0–1). */
  step?: { label: string; progress: number };
  /** Qué hay que hacer, en una frase corta. */
  how: string;
  /** La cuenta con el hueco («7 + ▢ = 12»). */
  equation: string;
  pieces: readonly PieceButton[];
  /** Texto del botón de confirmar; sin él, el puzle se resuelve solo. */
  confirm?: string;
  /** Teclado de números (piedras de saltos): lo que se pregunta («Siguiente piedra:»). Sin él, no hay teclado. */
  keypad?: string;
  exitLabel: string;
}

export interface SolvedButton {
  label: string;
  primary?: boolean;
  onClick(): void;
}

export class PuzzlePanel {
  private readonly root: HTMLElement;
  private locale: Locale = 'es';
  private equation: HTMLElement | undefined;
  private placed: HTMLElement | undefined;
  private feedback: HTMLElement | undefined;
  private prompt: HTMLElement | undefined;
  private typedEl: HTMLElement | undefined;
  /** Lo escrito con el teclado (como mucho 3 cifras). */
  private typed = '';
  private readonly keyListener = (e: KeyboardEvent): void => this.onKey(e);

  constructor(container: HTMLElement, private readonly callbacks: PuzzlePanelCallbacks) {
    this.root = document.createElement('div');
    this.root.className = 'panel puzzle-panel';
    container.append(this.root);
    window.addEventListener('keydown', this.keyListener);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.keyListener);
    leave(this.root);
  }

  setLocale(locale: Locale): void {
    this.locale = locale;
  }

  show(view: PuzzleView): void {
    this.root.dataset.state = 'puzzle';
    this.equation = el('p', `${equationClass(view.equation)} puzzle-equation`, view.equation);
    this.placed = el('p', 'puzzle-placed', '');
    this.feedback = el('p', 'panel-feedback', view.how);
    this.feedback.setAttribute('role', 'status');
    this.feedback.dataset.kind = 'info';

    const pieces = el('div', 'row puzzle-pieces');
    for (const piece of view.pieces) {
      const b = button(piece.label, 'btn btn-piece', () => this.callbacks.onPiece(piece.value), piece.aria);
      if (piece.swatch) {
        const sw = el('span', 'piece-swatch');
        sw.style.background = piece.swatch.color;
        sw.style.width = `${piece.swatch.width}px`;
        sw.setAttribute('aria-hidden', 'true');
        b.prepend(sw);
      }
      pieces.append(b);
    }

    this.typed = '';
    this.prompt = undefined;
    this.typedEl = undefined;
    const keypad: HTMLElement[] = [];
    if (view.keypad !== undefined) {
      // Teclado como el del combate: el número va en letra grande, nunca en el dibujo.
      this.prompt = el('span', 'puzzle-prompt', view.keypad);
      this.typedEl = el('span', 'answer puzzle-typed', ' ');
      this.typedEl.setAttribute('aria-live', 'polite');
      const ask = el('p', 'puzzle-ask');
      ask.append(this.prompt, this.typedEl);
      const keys = el('div', 'keypad');
      for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']) {
        const action = key === '⌫' ? () => this.erase() : key === '✓' ? () => this.submit() : () => this.type(key);
        keys.append(button(key, key === '✓' ? 'key key-ok' : 'key', action, key === '⌫' ? tr('erase', this.locale) : undefined));
      }
      keypad.push(ask, keys);
    }

    // Con teclado (piedras), no hay piezas puestas que enseñar y el salto va antes de la pregunta.
    if (view.keypad !== undefined) this.placed = undefined;
    this.root.replaceChildren(
      el('p', 'panel-title', view.title),
      ...(view.step ? stepBar(view.step) : []),
      this.equation,
      ...(this.placed ? [this.placed] : []),
      this.feedback,
      ...(view.pieces.length > 0 ? [pieces] : []),
      ...keypad,
      row(
        button(tr('puzzleUndo', this.locale), 'btn btn-small', () => this.callbacks.onUndo()),
        button(tr('puzzleReset', this.locale), 'btn btn-small', () => this.callbacks.onReset()),
        button(tr('hint', this.locale), 'btn btn-small', () => this.callbacks.onHint()),
      ),
      ...(view.confirm ? [button(view.confirm, 'btn btn-primary', () => this.callbacks.onConfirm())] : []),
      button(view.exitLabel, 'btn btn-quiet', () => this.callbacks.onExit()),
    );
  }

  /** Cambia la pregunta del teclado («¿Cuántos saltos?») y borra lo escrito. */
  setPrompt(text: string): void {
    if (this.prompt) this.prompt.textContent = text;
    this.clearTyped();
  }

  clearTyped(): void {
    this.typed = '';
    this.renderTyped();
  }

  private type(digit: string): void {
    if (!this.typedEl || this.typed.length >= 3) return;
    this.typed = this.typed === '0' ? digit : this.typed + digit;
    this.renderTyped();
  }

  private erase(): void {
    this.typed = this.typed.slice(0, -1);
    this.renderTyped();
  }

  private submit(): void {
    if (!this.typedEl || this.typed === '' || this.root.hasAttribute('inert')) return;
    this.callbacks.onNumber?.(Number(this.typed));
  }

  private renderTyped(): void {
    if (this.typedEl) this.typedEl.textContent = this.typed || ' ';
  }

  /** Teclado físico: cifras, borrar e Intro, solo con el teclado de números en pantalla. */
  private onKey(e: KeyboardEvent): void {
    if (!this.typedEl || this.root.dataset.state !== 'puzzle' || this.root.hasAttribute('inert')) return;
    if (/^[0-9]$/.test(e.key)) this.type(e.key);
    else if (e.key === 'Backspace') this.erase();
    else if (e.key === 'Enter') this.submit();
    else return;
    e.preventDefault();
  }

  /**
   * Puzle de elegir piezas (#197): qué piezas están elegidas (por su valor,
   * que ahí es la posición) y cuál señala Uni como pista.
   */
  setPressed(chosen: readonly number[], hinted?: number): void {
    this.root.querySelectorAll<HTMLButtonElement>('.btn-piece').forEach((b, i) => {
      b.setAttribute('aria-pressed', chosen.includes(i) ? 'true' : 'false');
      b.classList.toggle('btn-piece-hint', hinted === i);
    });
  }

  /** Lo que lleva puesto («Has puesto: 10 + 2 + 1»). Vacío si no hay nada. */
  setPlaced(text: string): void {
    if (this.placed) this.placed.textContent = text || ' ';
  }

  setEquation(text: string): void {
    if (!this.equation) return;
    this.equation.textContent = text;
    this.equation.className = `${equationClass(text)} puzzle-equation`;
  }

  say(text: string, kind: 'good' | 'bad' | 'info'): void {
    if (!this.feedback) return;
    this.feedback.textContent = text;
    this.feedback.dataset.kind = kind;
  }

  /** Mientras se ve una animación (Uni ayudando, la respuesta…), sin tocar nada. */
  lock(locked: boolean): void {
    this.root.toggleAttribute('inert', locked);
    this.root.classList.toggle('puzzle-locked', locked);
  }

  /** Resuelto: la cuenta completa en grande, lo ganado y qué hacer ahora. */
  showSolved(title: string, equation: string, detail: string, buttons: readonly SolvedButton[]): void {
    this.root.dataset.state = 'result';
    this.typedEl = undefined;
    this.lock(false);
    const feedback = el('p', 'panel-feedback', detail);
    feedback.dataset.kind = 'good';
    this.root.replaceChildren(
      el('p', 'panel-title', title),
      el('p', `${equationClass(equation)} puzzle-equation puzzle-equation-done`, equation),
      feedback,
      row(...buttons.map((b) => button(b.label, b.primary ? 'btn btn-primary' : 'btn', () => b.onClick()))),
    );
    this.root.querySelector<HTMLElement>('.btn-primary')?.focus();
  }

  /**
   * Sala terminada: los trocitos de corazón (el nuevo da un saltito), qué ha
   * ganado y el botón para volver al mapa.
   */
  showRoomDone(title: string, hearts: { filled: number; total: number; fresh: number | undefined }, lines: readonly string[], buttonLabel: string, onClick: () => void): void {
    this.root.dataset.state = 'result';
    this.typedEl = undefined;
    this.lock(false);
    const heartsRow = el('div', 'room-hearts');
    heartsRow.setAttribute('role', 'img');
    heartsRow.setAttribute('aria-label', `${hearts.filled} / ${hearts.total}`);
    for (let i = 0; i < hearts.total; i++) {
      const heart = el('span', i < hearts.filled ? 'heart' : 'heart heart-lost', '♥');
      if (i === hearts.fresh) heart.classList.add('heart-pop');
      heartsRow.append(heart);
    }
    const texts = lines.map((line, i) => {
      const p = el('p', 'panel-feedback', line);
      p.dataset.kind = i === 0 ? 'good' : 'info';
      return p;
    });
    this.root.replaceChildren(el('p', 'panel-title', title), heartsRow, ...texts, button(buttonLabel, 'btn btn-primary', onClick));
    this.root.querySelector<HTMLElement>('.btn-primary')?.focus();
  }
}

function stepBar(step: { label: string; progress: number }): HTMLElement[] {
  const bar = el('div', 'progress-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', step.label);
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', String(Math.round(step.progress * 100)));
  const fill = el('span');
  fill.style.width = `${Math.round(step.progress * 100)}%`;
  bar.append(fill);
  return [bar, el('p', 'panel-progress', step.label)];
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function row(...children: HTMLElement[]): HTMLElement {
  const node = el('div', 'row');
  node.append(...children);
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
