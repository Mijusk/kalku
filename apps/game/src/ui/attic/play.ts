import type { AtticPick } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import type { AtticStage } from '../../scenes/atticStage';
import { tr, trf, type StringKey } from '../../i18n';
import { iconButton, pips } from '../icons';

/** Lo que recibe cada juego del Desván para pintarse en el panel. */
export interface PlayContext {
  readonly root: HTMLElement;
  readonly locale: Locale;
  readonly stage: AtticStage;
  readonly seed: number;
  /** Escalón (0–6) en El Camino Justo y A Ojo. */
  readonly step: number;
  /** Curso (0–6) y marca de antes, para el largo con el que empieza El Número Fantasma. */
  readonly grade: number;
  readonly mark: number | undefined;
  /** Lee en voz alta si la voz está encendida (`voiceOn`) o de 5 a 8 años. */
  say(text: string): void;
  /** Lee en voz alta porque el niño lo ha pedido; `undefined` si no hay voz en su idioma. */
  readonly listen: ((text: string) => void) | undefined;
  /** Lo conseguido hasta ahora en el intento. Se guarda en cada ronda. */
  onScore(score: number): void;
  /** El intento ha terminado; `vote` mueve el escalón de mañana. */
  onDone(score: number, vote: -1 | 0 | 1): void;
  onLeave(): void;
  /** Avisa de que la pantalla acaba de cambiar: un doble toque no se come lo que sale. */
  settle(): void;
}

export interface Play {
  destroy(): void;
  /** Si lo deja ahora, ¿se estaba atascando? Entonces mañana, un escalón más fácil. */
  readonly struggling?: boolean;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function btn(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** Cabecera de un juego: su nombre, por qué ronda va, «Escuchar» (lee lo que hay que hacer) y «Dejarlo». */
export function playHead(ctx: PlayContext, title: string, round: number, rounds: number, read?: () => string): HTMLElement {
  const head = el('div', 'attic-head');
  const count = el('span', 'attic-round');
  count.setAttribute('role', 'img');
  count.setAttribute('aria-label', trf('atticRound', ctx.locale, { n: Math.min(round + 1, rounds), max: rounds }));
  count.append(...pips('pip', Math.min(round + 1, rounds), rounds, 24));
  const { listen } = ctx;
  head.append(el('p', 'attic-title', title), count);
  if (listen && read) head.append(iconButton('sound', 'btn-speaker', () => listen(read()), tr('atticListen', ctx.locale), 24));
  head.append(iconButton('close', 'btn btn-small attic-leave', () => ctx.onLeave(), tr('atticLeave', ctx.locale), 24));
  return head;
}

/** Línea de lo que dice el juego tras cada respuesta. */
export function feedbackLine(): HTMLParagraphElement {
  const p = el('p', 'panel-feedback attic-feedback');
  p.setAttribute('role', 'status');
  return p;
}

export function tell(p: HTMLElement, text: string, kind: 'good' | 'info' | 'soft' = 'info'): void {
  p.textContent = text;
  p.dataset.kind = kind;
}

export const GAME_NAME: Readonly<Record<AtticPick['game'], StringKey>> = { ghost: 'atticGhost', path: 'atticPath', eye: 'atticEye' };
export const GAME_UNIT: Readonly<Record<AtticPick['game'], StringKey>> = { ghost: 'atticGhostUnit', path: 'atticPathUnit', eye: 'atticEyeUnit' };
const RULES: Readonly<Record<string, StringKey>> = {
  'ghost:same': 'atticGhostSame',
  'ghost:back': 'atticGhostBack',
  'ghost:pair': 'atticGhostPair',
  'ghost:sorted': 'atticGhostSorted',
  'path:free': 'atticPathFree',
  'path:shore': 'atticPathShore',
  'path:zero': 'atticPathZero',
  'path:truffle': 'atticPathTruffle',
  'eye:place': 'atticEyePlace',
  'eye:read': 'atticEyeRead',
  'eye:far': 'atticEyeFar',
  'eye:sum': 'atticEyeSum',
};
/** La regla de una versión, en una frase. */
export const ruleKey = (pick: AtticPick): StringKey => RULES[`${pick.game}:${pick.twist}`] ?? 'atticName';

const TWISTS: Readonly<Record<AtticPick['twist'], StringKey>> = {
  same: 'atticTwistSame',
  back: 'atticTwistBack',
  pair: 'atticTwistPair',
  sorted: 'atticTwistSorted',
  free: 'atticTwistFree',
  shore: 'atticTwistShore',
  zero: 'atticTwistZero',
  truffle: 'atticTwistTruffle',
  place: 'atticTwistPlace',
  read: 'atticTwistRead',
  far: 'atticTwistFar',
  sum: 'atticTwistSum',
};

/** Nombre corto del juego y su versión: «El Camino Justo · Cruzar el río». */
export const pickName = (pick: AtticPick, locale: Locale): string => `${tr(GAME_NAME[pick.game], locale)} · ${tr(TWISTS[pick.twist], locale)}`;
export const twistName = (pick: AtticPick, locale: Locale): string => tr(TWISTS[pick.twist], locale);
