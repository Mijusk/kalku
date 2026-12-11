import { orderNext, sparkAnswerOk, type SparkPuzzle, type SparkStone } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr, trf } from '../i18n';
import './sparks.css';
import { leave } from './transitions';

/**
 * Acertijo de una chispita perdida (#119): un secreto de 30 segundos, en HTML
 * con letra grande y botones de 52 px o más. Sin tiempo y sin perder nada: la
 * opción mala se apaga y sale una pista, y se puede salir y volver luego.
 *
 * `onSolved` se llama al acertar, para guardar, y devuelve cuántas chispitas
 * le quedan para cambiar. La promesa dice si la ha recogido.
 */
export function openSparkPanel(container: HTMLElement, puzzle: SparkPuzzle, locale: Locale, onSolved: () => number): Promise<boolean> {
  return new Promise((resolve) => {
    const root = el('div', 'settings spark-panel');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', tr('sparkTitle', locale));
    // Tocar el panel no debe mover al personaje.
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    const close = (solved: boolean): void => {
      leave(root);
      resolve(solved);
    };

    const title = el('p', 'panel-title spark-title');
    title.append(sparkIcon(), document.createTextNode(tr('sparkTitle', locale)));
    const feedback = el('p', 'panel-feedback');
    feedback.setAttribute('role', 'status');
    const answers = el('div', 'row spark-answers');
    let visual: HTMLElement;

    const finish = (): void => {
      sfx('correct');
      const have = onSolved();
      const done = el('p', 'panel-feedback', have === 1 ? tr('sparkHaveOne', locale) : trf('sparkHave', locale, { n: have }));
      done.dataset.kind = 'good';
      const tecla = el('p', 'panel-feedback', tr('sparkTecla', locale));
      tecla.dataset.kind = 'info';
      const go = button(tr('sparkContinue', locale), 'btn btn-primary', () => close(true));
      root.replaceChildren(el('p', 'panel-title spark-got', tr('sparkGot', locale)), sparkIcon('spark-icon-big'), visual, done, tecla, go);
      root.querySelectorAll('button:not(.btn-primary)').forEach((b) => b.setAttribute('disabled', ''));
      go.focus();
    };
    const miss = (hint: string): void => {
      sfx('wrong');
      feedback.textContent = `${tr('sparkWrong', locale)} ${hint}`;
      feedback.dataset.kind = 'bad';
    };
    /** Botones de respuesta: la buena recoge la chispita; la mala se apaga. */
    const choices = (list: readonly number[], hint: string, onRight?: () => void): void => {
      for (const n of list) {
        const b = button(String(n), 'btn btn-spark-choice', () => {
          if (sparkAnswerOk(puzzle, n)) {
            onRight?.();
            finish();
          } else {
            b.disabled = true;
            miss(hint);
          }
        });
        answers.append(b);
      }
    };

    let question: string;
    switch (puzzle.template) {
      case 'count': {
        const dots = puzzle.tier <= 1;
        question = tr(dots ? 'sparkCount' : 'sparkCountBlocks', locale);
        visual = dots ? tenFrames(puzzle.value) : blocks(puzzle.value, locale);
        choices(puzzle.choices, tr(dots ? 'sparkHintCountDots' : 'sparkHintCountBlocks', locale));
        break;
      }
      case 'odd': {
        question = tr('sparkOdd', locale);
        visual = el('div', 'spark-stones');
        puzzle.stones.forEach((stone, i) => {
          const b = button('', 'spark-stone', () => {
            if (sparkAnswerOk(puzzle, i)) {
              b.classList.add('is-right');
              finish();
            } else {
              b.disabled = true;
              miss(tr('sparkHintOdd', locale));
            }
          }, stoneText(stone));
          if (puzzle.tier === 0) b.append(stoneDots(stone));
          else b.textContent = stoneText(stone);
          visual.append(b);
        });
        break;
      }
      case 'series': {
        question = tr('sparkSeries', locale);
        visual = el('div', 'spark-series');
        const cells = puzzle.numbers.map((n, i) => {
          const hole = i === puzzle.hole;
          const cell = el('span', hole ? 'spark-number is-hole' : 'spark-number', hole ? '?' : String(n));
          visual.append(cell);
          return cell;
        });
        const rule = puzzle.rule;
        const hint = rule.kind === 'double' ? tr('sparkHintDouble', locale) : trf(rule.step > 0 ? 'sparkHintUp' : 'sparkHintDown', locale, { n: Math.abs(rule.step) });
        choices(puzzle.choices, hint, () => {
          const cell = cells[puzzle.hole];
          if (cell) {
            cell.textContent = String(puzzle.answer);
            cell.classList.add('is-filled');
          }
        });
        break;
      }
      case 'order': {
        question = tr('sparkOrder', locale);
        visual = el('div', 'spark-slots');
        const slots = puzzle.numbers.map(() => {
          const slot = el('span', 'spark-slot');
          visual.append(slot);
          return slot;
        });
        const tapped: number[] = [];
        for (const n of puzzle.numbers) {
          const b = button(String(n), 'btn btn-spark-choice', () => {
            if (orderNext(puzzle, tapped) !== n) {
              miss(tr('sparkHintOrder', locale));
              return;
            }
            const slot = slots[tapped.length];
            if (slot) {
              slot.textContent = String(n);
              slot.classList.add('is-filled');
            }
            tapped.push(n);
            b.disabled = true;
            sfx('tap');
            feedback.textContent = '';
            if (orderNext(puzzle, tapped) === undefined) finish();
          });
          answers.append(b);
        }
        break;
      }
      case 'plates': {
        question = tr('sparkPlates', locale);
        visual = el('div', 'spark-plates');
        for (const n of [puzzle.left, puzzle.right]) visual.append(plate(n, puzzle.tier <= 1, locale));
        choices(puzzle.choices, tr('sparkHintPlates', locale));
        break;
      }
    }

    const later = button(tr('sparkLater', locale), 'btn btn-quiet', () => close(false));
    root.append(title, el('p', 'spark-question', question), visual, answers, feedback, later);
    container.append(root);
    root.querySelector<HTMLElement>('.spark-stone, .btn-spark-choice')?.focus();
  });
}

/** «3 + 4», «12 − 5», «2 × 6» o «7». */
export function stoneText(stone: SparkStone): string {
  return stone.op === undefined ? String(stone.a) : `${stone.a} ${stone.op} ${stone.b ?? ''}`;
}

/** Puntos en marcos de diez (2 filas de 5): se ve de un vistazo cuántos faltan para 10. */
function tenFrames(value: number): HTMLElement {
  const box = el('div', 'spark-frames');
  box.setAttribute('aria-hidden', 'true');
  for (let start = 0; start < value; start += 10) {
    const frame = el('div', 'spark-frame');
    for (let i = 0; i < 10; i++) frame.append(el('span', start + i < value ? 'spark-dot' : 'spark-dot is-empty'));
    box.append(frame);
  }
  return box;
}

/** Bloques de base diez: cuadrados de 100, barras de 10 y cubitos de 1. */
function blocks(value: number, locale: Locale): HTMLElement {
  const wrap = el('div', 'spark-blocks-wrap');
  const box = el('div', 'spark-blocks');
  box.setAttribute('aria-hidden', 'true');
  const groups: [number, string][] = [
    [Math.floor(value / 100), 'spark-hundred'],
    [Math.floor(value / 10) % 10, 'spark-ten'],
    [value % 10, 'spark-one'],
  ];
  for (const [n, cls] of groups) {
    if (n === 0) continue;
    const group = el('div', `spark-group spark-group-${cls}`);
    for (let i = 0; i < n; i++) group.append(el('span', cls));
    box.append(group);
  }
  wrap.append(box, el('p', 'spark-legend', tr('sparkBlocksLegend', locale)));
  return wrap;
}

/** Para los más pequeños: la piedra en puntos, cada sumando de un color. */
function stoneDots(stone: SparkStone): HTMLElement {
  const box = el('span', 'spark-stone-dots');
  box.setAttribute('aria-hidden', 'true');
  const parts = stone.op === '+' && stone.b !== undefined ? [stone.a, stone.b] : [stone.value];
  parts.forEach((n, i) => {
    const group = el('span', `spark-dotgroup spark-dotgroup-${i}`);
    for (let k = 0; k < n; k++) group.append(el('span', 'spark-dot'));
    box.append(group);
  });
  return box;
}

/** Un plato con sus galletas (hasta 10, dibujadas) o con el número. */
function plate(n: number, cookies: boolean, locale: Locale): HTMLElement {
  const box = el('div', 'spark-plate');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', trf('sparkPlateLabel', locale, { n }));
  if (cookies) {
    const pile = el('div', 'spark-cookies');
    for (let i = 0; i < n; i++) pile.append(el('span', 'spark-cookie'));
    box.append(pile);
  } else {
    box.append(el('span', 'spark-plate-number', String(n)), el('span', 'spark-plate-label', trf('sparkPlateLabel', locale, { n: '' }).trim()));
  }
  return box;
}

/** La estrellita de las chispitas en CSS (sin imágenes). */
export function sparkIcon(className = ''): HTMLElement {
  const icon = el('span', `spark-icon ${className}`.trim());
  icon.setAttribute('aria-hidden', 'true');
  return icon;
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
  if (label) node.textContent = label;
  if (ariaLabel) node.setAttribute('aria-label', ariaLabel);
  node.addEventListener('click', onClick);
  return node;
}
