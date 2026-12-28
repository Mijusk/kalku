import { drawSlab } from '@kalku/art';
import { CORRO, CORRO_GESTURES, type CorroGesture, type CorroHand, type CorroRound, type CorroSeat, type NoraHabit } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr, trf, type StringKey } from '../i18n';
import { lidGrid } from './lidIcon';
import { glyph, pips, withIcon, type Glyph } from './icons';

/** Lo que se ve en el panel del Corro (`CorroScene`): elegir gesto, pasar el aparato, enseñar y acabar. Solo pinta. */

/** El color y el dibujo de cada jugador: rombos ámbar y rayas azules (se distinguen también sin ver los colores). */
export const SEAT_SLAB: readonly [Glyph, Glyph] = [
  { art: 'slab-amber', draw: () => drawSlab('amber') },
  { art: 'slab-blue', draw: () => drawSlab('blue') },
];
/** El icono del Corro: una losa pintada. */
export const CORRO_GLYPH: Glyph = SEAT_SLAB[0];
export const LENS_GLYPH: Glyph = { gadget: 'lupa' };
/**
 * El dibujo de cada gesto. El Escudo es la tapa de Tecla, como en el combate
 * (el icono del escudo, tan pequeño, parecía un corazón azul).
 */
export function gestureGlyph(g: CorroGesture, spent = false): Glyph {
  if (g === 'shield') return spent ? { art: 'lid-spent', draw: () => lidGrid('spent') } : { art: 'lid-blue', draw: () => lidGrid('blue') };
  const icon = g === 'card' ? 'card' : 'link';
  return spent ? { icon, off: true } : icon;
}

/** La tapa mide 14 px y los iconos 12: se pide un tamaño más para que se vean igual de grandes. */
function gestureImage(g: CorroGesture, size: 24 | 36 | 48, spent = false): HTMLImageElement {
  return glyph(gestureGlyph(g, spent), g !== 'shield' ? size : size === 24 ? 36 : 48);
}

/** Lo que queda de un gesto: los gastados, en gris. */
function gestureRow(g: CorroGesture, left: number, size: 24 | 36): HTMLImageElement[] {
  return Array.from({ length: CORRO.each }, (_, i) => {
    const img = gestureImage(g, size, i >= left);
    if (i >= left) img.classList.add('corro-spent');
    return img;
  });
}

const NAME: Readonly<Record<CorroGesture, StringKey>> = { shield: 'corroGestureShield', card: 'corroGestureCard', chain: 'corroGestureChain' };
const BEATS: Readonly<Record<CorroGesture, StringKey>> = { shield: 'corroBeatShield', card: 'corroBeatCard', chain: 'corroBeatChain' };
const WINS: Readonly<Record<CorroGesture, StringKey>> = { shield: 'corroWinsShield', card: 'corroWinsCard', chain: 'corroWinsChain' };
const TRICK: Readonly<Record<NoraHabit, StringKey>> = {
  'keep-shield': 'corroTrickShield',
  'keep-card': 'corroTrickCard',
  'keep-chain': 'corroTrickChain',
  copycat: 'corroTrickCopy',
  'never-twice': 'corroTrickTwice',
};

export function gestureName(g: CorroGesture, locale: Locale): string {
  return tr(NAME[g], locale);
}

export function noraTrick(habit: NoraHabit, locale: Locale): string {
  return trf('corroNoraTrick', locale, { trick: tr(TRICK[habit], locale) });
}

/** «El Escudo frena las Cartas», o que han sacado lo mismo. */
export function roundPhrase(round: CorroRound, locale: Locale): string {
  return round.winner === undefined ? tr('corroSame', locale) : tr(WINS[round.picks[round.winner]], locale);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = className;
  if (text) e.textContent = text;
  return e;
}

function button(text: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', () => {
    sfx('tap');
    onClick();
  });
  return b;
}

/** Cuentas para la próxima Lupa (o la Lupa, si ya la tiene). */
export function lensLine(o: { training: number; lens: boolean }, locale: Locale): HTMLElement {
  const line = el('p', 'corro-lens-line');
  line.append(glyph(LENS_GLYPH, 24));
  if (o.lens) {
    line.append(el('span', '', tr('corroLensHave', locale)));
    return line;
  }
  const dots = el('span', 'corro-lens-pips');
  dots.append(...pips('pip', o.training, CORRO.lensAt, 24));
  line.append(dots, el('span', '', `${o.training}/${CORRO.lensAt}`));
  line.setAttribute('role', 'img');
  line.setAttribute('aria-label', trf('corroLensPips', locale, { n: o.training, max: CORRO.lensAt }));
  return line;
}

/** Quién gana a quién, siempre con el mismo dibujo. */
function triangle(locale: Locale): HTMLElement {
  const list = el('ul', 'corro-beats');
  for (const g of CORRO_GESTURES) {
    const li = el('li', `corro-beat corro-face-${g}`);
    li.append(gestureImage(g, 24), el('span', '', tr(WINS[g], locale)));
    list.append(li);
  }
  return list;
}

export interface LobbyView {
  training: { training: number; lens: boolean };
  /** Sin duelos con Nora por hoy: lo dice en vez del botón. */
  noraNote?: string;
  onNora(): void;
  onPair(): void;
  onTrain(): void;
  onRules(): void;
  onBack(): void;
  backLabel: string;
}

export function lobbyView(v: LobbyView, locale: Locale): HTMLElement[] {
  const actions = el('div', 'corro-actions corro-lobby-actions');
  if (v.noraNote === undefined) actions.append(withIcon(button(tr('corroPlayNora', locale), 'btn btn-primary corro-nora', v.onNora), { portrait: 'nora' }, 36));
  actions.append(withIcon(button(tr('corroPlayPair', locale), 'btn corro-pair', v.onPair), 'pair', 24), withIcon(button(tr('corroTrain', locale), 'btn corro-train', v.onTrain), LENS_GLYPH, 24));
  const foot = el('div', 'corro-foot');
  foot.append(button(tr('corroHow', locale), 'btn btn-small corro-how', v.onRules), button(v.backLabel, 'btn btn-small', v.onBack));
  return [
    el('h1', 'panel-title', tr('corroName', locale)),
    v.noraNote === undefined ? el('p', 'corro-text', tr('corroIntro', locale)) : el('p', 'corro-note', v.noraNote),
    lensLine(v.training, locale),
    ...(v.training.lens ? [] : [el('p', 'corro-text corro-small', tr('corroLensNote', locale))]),
    actions,
    foot,
  ];
}

/** Las reglas, en tres frases y el dibujo de quién gana a quién. Salen solas la primera vez. */
export function rulesView(onDone: () => void, locale: Locale): HTMLElement[] {
  return [
    el('p', 'panel-title', tr('corroHow', locale)),
    el('p', 'corro-text', tr('corroRulePick', locale)),
    triangle(locale),
    el('p', 'corro-text', tr('corroRuleTiles', locale)),
    el('p', 'corro-text corro-small', tr('corroRuleSlow', locale)),
    button(tr('corroRulesOk', locale), 'btn btn-primary corro-rules-ok', onDone),
  ];
}

/** Lo que le queda a alguien: los seis gestos, apagados los gastados y con un aspa el que ha tachado la Lupa. */
export function handRow(hand: CorroHand, crossed: CorroGesture | undefined, locale: Locale): HTMLElement {
  const row = el('span', 'corro-hand');
  for (const g of CORRO_GESTURES) {
    const group = el('span', `corro-hand-group${crossed === g ? ' corro-crossed' : ''}`);
    group.append(...gestureRow(g, hand[g], 24));
    group.setAttribute('role', 'img');
    group.setAttribute('aria-label', trf('corroHandAria', locale, { gesture: gestureName(g, locale), n: hand[g] }));
    row.append(group);
  }
  return row;
}

export interface ChooseView {
  /** Nombre de quien elige, si son dos en el aparato. */
  name?: string;
  rival: string;
  mine: CorroHand;
  theirs: CorroHand;
  crossed: CorroGesture | undefined;
  /** Línea de encima: «Nora ya ha elegido el suyo», «Última ronda: vale doble». */
  note?: string;
  last: boolean;
  /** La Lupa: se puede usar (`use`), y lo que hay que saber de ella ahora (`note`). Sin dato: no la tiene. */
  lens?: { use?: () => void; label?: string; note?: string };
  onPick(g: CorroGesture): void;
  onLeave(): void;
}

export function chooseView(v: ChooseView, locale: Locale): HTMLElement[] {
  const rival = el('div', 'corro-rival');
  rival.append(el('span', 'corro-rival-name', trf('corroRivalHas', locale, { name: v.rival })), handRow(v.theirs, v.crossed, locale));
  const grid = el('div', 'corro-picks');
  for (const g of CORRO_GESTURES) {
    const n = v.mine[g];
    const left = n === 0 ? tr('corroLeftNone', locale) : n === 1 ? tr('corroLeftOne', locale) : trf('corroLeftN', locale, { n });
    const b = button('', `btn corro-pick corro-face-${g}`, () => v.onPick(g));
    b.dataset.gesture = g;
    b.disabled = n === 0;
    b.setAttribute('aria-label', `${gestureName(g, locale)}: ${tr(BEATS[g], locale)}, ${left}`);
    const cards = el('span', 'corro-pick-left');
    cards.append(...gestureRow(g, n, 36));
    b.append(cards, el('strong', '', gestureName(g, locale)), el('span', 'corro-pick-beats', tr(BEATS[g], locale)));
    for (const c of b.children) c.setAttribute('aria-hidden', 'true');
    grid.append(b);
  }
  const title = v.name === undefined ? tr('corroChoose', locale) : trf('corroChooseName', locale, { name: v.name });
  const out: HTMLElement[] = [...(v.last ? [el('p', 'corro-last', tr('corroLast', locale))] : []), el('p', 'panel-title', title), rival];
  if (v.crossed !== undefined) out.push(withIcon(el('p', 'corro-lens-says', trf('corroLensSays', locale, { name: v.rival, gesture: gestureName(v.crossed, locale) })), LENS_GLYPH, 24));
  else if (v.note !== undefined) out.push(el('p', 'corro-text corro-small corro-ready', v.note));
  out.push(grid);
  if (v.lens?.note !== undefined) out.push(withIcon(el('p', 'corro-text corro-small corro-lens-wait', v.lens.note), LENS_GLYPH, 24));
  const foot = el('div', 'corro-foot');
  if (v.lens?.use) foot.append(withIcon(button(v.lens.label ?? tr('corroLensUse', locale), 'btn corro-lens-use', v.lens.use), LENS_GLYPH, 24));
  foot.append(button(tr('corroLeave', locale), 'btn btn-small btn-quiet', v.onLeave));
  out.push(foot);
  return out;
}

/** «Le toca a Ana. Leo, no mires»: el aparato cambia de manos sin prisa. */
export function passView(name: string, other: string, seat: CorroSeat, onGo: () => void, locale: Locale): HTMLElement[] {
  const slab = glyph(SEAT_SLAB[seat], 64);
  slab.classList.add('corro-pass-slab');
  return [slab, el('p', 'panel-title corro-pass-title', trf('corroPassTitle', locale, { name })), el('p', 'corro-text', trf('corroPassNote', locale, { other })), button(trf('corroPassGo', locale, { name }), 'btn btn-primary corro-pass', onGo)];
}

/** Los dos gestos a la vez y lo que pinta cada uno. */
export function revealView(o: { round: CorroRound; names: readonly [string, string]; next: string; onNext(): void }, locale: Locale): HTMLElement[] {
  const row = el('div', 'corro-reveal');
  for (const seat of [0, 1] as const) {
    const g = o.round.picks[seat];
    const card = el('div', `corro-shown corro-face-${g}`);
    if (o.round.winner === seat) card.dataset.won = '';
    const tiles = el('span', 'corro-shown-tiles');
    tiles.append(glyph(SEAT_SLAB[seat], 24), el('b', '', `+${o.round.tiles[seat]}`));
    tiles.setAttribute('role', 'img');
    tiles.setAttribute('aria-label', trf('corroPaints', locale, { name: o.names[seat], n: o.round.tiles[seat] }));
    card.append(el('span', 'corro-shown-name', o.names[seat]), gestureImage(g, 48), el('strong', '', gestureName(g, locale)), tiles);
    row.append(card);
  }
  const phrase = el('p', 'corro-phrase', roundPhrase(o.round, locale));
  phrase.setAttribute('role', 'status');
  return [row, phrase, button(o.next, 'btn btn-primary corro-next', o.onNext)];
}

export interface EndView {
  title: string;
  /** Losas de cada uno, sin decir «has perdido». */
  tiles: readonly [number, number];
  names: readonly [string, string];
  play?: string;
  note?: string;
  /** Botones iguales (Revancha y Entrenar 5) y, si toca, el de jugar juntos. */
  actions: readonly { label: string; icon?: Glyph; cls: string; onPick(): void }[];
  back: { label: string; onPick(): void };
}

export function endView(v: EndView, locale: Locale): HTMLElement[] {
  const score = el('div', 'corro-end-score');
  for (const seat of [0, 1] as const) {
    const side = el('span', 'corro-end-side');
    side.append(glyph(SEAT_SLAB[seat], 36), el('b', '', String(v.tiles[seat])), el('span', '', v.names[seat]));
    side.setAttribute('role', 'img');
    side.setAttribute('aria-label', trf('corroTiles', locale, { name: v.names[seat], n: v.tiles[seat] }));
    score.append(side);
  }
  const actions = el('div', 'corro-actions corro-end-actions');
  for (const a of v.actions) {
    const b = button(a.label, `btn btn-primary ${a.cls}`, a.onPick);
    actions.append(a.icon ? withIcon(b, a.icon, 24) : b);
  }
  return [
    el('p', 'panel-title corro-end-title', v.title),
    score,
    ...(v.play ? [el('p', 'corro-text', v.play)] : []),
    ...(v.note ? [el('p', 'corro-note', v.note)] : []),
    actions,
    button(v.back.label, 'btn btn-small', v.back.onPick),
  ];
}

/** Una pregunta con dos salidas o más; la primera es la principal. */
export function askView(title: string, note: string, options: readonly { label: string; onPick(): void }[]): HTMLElement[] {
  const actions = el('div', 'corro-actions');
  options.forEach((o, i) => actions.append(button(o.label, i === 0 ? 'btn btn-primary' : 'btn', o.onPick)));
  return [el('p', 'panel-title', title), ...(note ? [el('p', 'corro-text', note)] : []), actions];
}

/** Con otro aparato: hay que esperar. Nunca dice a quién se espera ni por qué. */
export function waitView(o: { title: string; note: string; glyph: Glyph; onLeave(): void }, locale: Locale): HTMLElement[] {
  const img = glyph(o.glyph, 48);
  img.classList.add('corro-wait-glyph');
  return [img, el('p', 'panel-title', o.title), el('p', 'corro-text', o.note), button(tr('corroLeave', locale), 'btn btn-small btn-quiet', o.onLeave)];
}
