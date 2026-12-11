import { characterName, medalJoin, medalWhole, tryMedal, type MedalDefinition, type MedalOp, type MedalsState } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr, trf, type StringKey } from '../i18n';
import './medals.css';
import { leave } from './transitions';

/** Qué tiene que dar la medalla entera y cómo pensarlo, según la cuenta. */
const GOAL: Readonly<Record<MedalOp, StringKey>> = { '+': 'medalGoalSum', '×': 'medalGoalMul', '÷': 'medalGoalDiv' };
const HINT: Readonly<Record<MedalOp, StringKey>> = { '+': 'medalHintSum', '×': 'medalHintMul', '÷': 'medalHintDiv' };

export interface MedalPanelOptions {
  medal: MedalDefinition;
  /** Mitades que lleva el niño (de cualquier región). */
  bag: readonly MedalDefinition[];
  locale: Locale;
  /** Se llama al encajar, con el estado nuevo, para guardarlo. */
  onFit: (state: MedalsState) => void;
  /** Estado de las medallas ahora mismo. */
  state: MedalsState;
}

/**
 * Hablar con quien guarda media medalla (#146): su mitad con un número, la
 * cuenta que tiene que salir y un botón por cada mitad de la mochila. Sin
 * tiempo y sin perder nada: la que no encaja se apaga, dice cuánto da y por
 * qué no vale, y se puede volver luego. La promesa dice si ha encajado.
 */
export function openMedalPanel(container: HTMLElement, options: MedalPanelOptions): Promise<boolean> {
  const { medal, bag, locale } = options;
  return new Promise((resolve) => {
    const root = el('div', 'settings medal-panel');
    root.setAttribute('role', 'dialog');
    const name = characterName(medal.npc)[locale];
    root.setAttribute('aria-label', trf('medalTitle', locale, { npc: name }));
    // Tocar el panel no debe mover al personaje.
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    const close = (fits: boolean): void => {
      leave(root);
      resolve(fits);
    };

    const whole = medalWhole(medal);
    const title = el('p', 'panel-title medal-title', trf('medalTitle', locale, { npc: name }));
    const slot = el('span', 'medal-piece medal-piece-mine is-empty', '?');
    const pieces = el('div', 'medal-pieces');
    pieces.setAttribute('aria-hidden', 'true');
    pieces.append(el('span', 'medal-piece medal-piece-theirs', String(medal.theirs)), slot);
    const sum = el('p', 'medal-equation');
    const blank = el('span', 'medal-blank', '?');
    sum.append(document.createTextNode(`${medal.theirs} ${medal.op} `), blank, document.createTextNode(` = ${whole}`));
    const goal = el('p', 'medal-goal', trf(GOAL[medal.op], locale, { whole, theirs: medal.theirs }));
    const feedback = el('p', 'panel-feedback');
    feedback.setAttribute('role', 'status');
    const answers = el('div', 'row medal-answers');
    const later = button(tr('sparkLater', locale), 'btn btn-quiet', () => close(false));

    if (bag.length === 0) {
      const empty = el('p', 'panel-feedback', tr('medalEmpty', locale));
      empty.dataset.kind = 'info';
      const ok = button(tr('medalOk', locale), 'btn btn-primary', () => close(false));
      root.append(title, pieces, sum, goal, empty, ok);
      container.append(root);
      ok.focus();
      return;
    }

    const finish = (half: MedalDefinition, state: MedalsState): void => {
      sfx('correct');
      options.onFit(state);
      slot.textContent = String(half.mine);
      slot.classList.remove('is-empty');
      blank.textContent = String(half.mine);
      blank.classList.add('is-filled');
      pieces.classList.add('is-joined');
      const done = el('p', 'panel-feedback', `${tr('medalFits', locale)} ${medal.name[locale]}`);
      done.dataset.kind = 'good';
      const reward = el('p', 'panel-feedback', tr(medal.reward.kind === 'chest' ? 'medalRewardChest' : 'medalRewardCreature', locale));
      reward.dataset.kind = 'info';
      const go = button(tr('sparkContinue', locale), 'btn btn-primary', () => close(true));
      root.replaceChildren(el('p', 'panel-title medal-title', medal.name[locale]), pieces, sum, done, reward, go);
      go.focus();
    };

    const left = new Set(bag.map((h) => h.id));
    for (const half of bag) {
      const b = button(String(half.mine), 'btn btn-spark-choice medal-choice', () => {
        const result = tryMedal(options.state, medal.id, half.id);
        if (result.fits) {
          finish(half, result.state);
          return;
        }
        sfx('wrong');
        b.disabled = true;
        left.delete(half.id);
        const got = medalJoin(medal, half.mine);
        // Al dividir puede no salir justo (24 ÷ 5): se dice así, sin decimales.
        const why = Number.isInteger(got)
          ? trf(got > whole ? 'medalTooMuch' : 'medalTooLittle', locale, { a: medal.theirs, op: medal.op, b: half.mine, n: got, whole })
          : trf('medalNotExact', locale, { a: medal.theirs, b: half.mine });
        const how = trf(HINT[medal.op], locale, { theirs: medal.theirs, whole });
        // Si ya no le queda ninguna que probar, la suya sigue escondida por el mapa.
        feedback.textContent = left.size === 0 ? `${tr('medalWrong', locale)} ${why} ${tr('medalNoneFits', locale)}` : `${tr('medalWrong', locale)} ${why} ${how}`;
        feedback.dataset.kind = 'bad';
        answers.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus();
      }, trf('medalChoiceLabel', locale, { n: half.mine }));
      answers.append(b);
    }
    root.append(title, pieces, sum, goal, el('p', 'medal-question', tr('medalPick', locale)), answers, feedback, later);
    container.append(root);
    answers.querySelector<HTMLElement>('button')?.focus();
  });
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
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
