import { GHOST, ghostAnswer, ghostChunks, ghostDone, ghostRound, newGhostRun, type GhostRound, type GhostRun, type GhostTwist } from '@kalku/content';
import { sfx } from '../../audio/sound';
import { tr, trf, type StringKey } from '../../i18n';
import type { StageGhost } from '../../scenes/atticStage';
import { expectAttic } from '../../testHook';
import { iconButton, keypadKeys } from '../icons';
import { btn, el, feedbackLine, playHead, ruleKey, tell, type Play, type PlayContext } from './play';

/**
 * El Número Fantasma: el fantasma enseña su número en un cartel, se esconde
 * cuando el niño dice «¡Ya lo tengo!» y se escribe de memoria. Nada se va por
 * tiempo.
 */
export class GhostPlay implements Play {
  private run: GhostRun;
  private typed = '';
  private phase: 'look' | 'type' | 'end' = 'look';
  private boxes: HTMLElement | undefined;
  private readonly onKey = (e: KeyboardEvent): void => this.key(e);

  constructor(
    private readonly ctx: PlayContext,
    private readonly twist: GhostTwist,
  ) {
    this.run = newGhostRun(twist, ctx.seed, ctx.grade, ctx.mark);
    window.addEventListener('keydown', this.onKey);
    this.look();
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    expectAttic(undefined);
  }

  private get round(): GhostRound {
    return ghostRound(this.run);
  }

  private spoken(text: string): string {
    return [...text].join(', ');
  }

  private ghosts(signs: boolean): StageGhost[] {
    const { shown } = this.round;
    const { locale } = this.ctx;
    return shown.map((n, i) => {
      const text = this.run.again ? ghostChunks(n).join(' ') : n;
      return { wear: shown.length === 1 ? 'none' : i === 0 ? 'hat' : 'scarf', ...(signs ? { sign: text, label: trf('atticGhostSign', locale, { n: this.spoken(n) }) } : {}) };
    });
  }

  /** Se ve el número: sin reloj, hasta que él dice que lo tiene. */
  private look(): void {
    const { ctx, twist, run } = this;
    const { locale } = ctx;
    const pair = twist === 'pair';
    this.phase = 'look';
    this.typed = '';
    ctx.stage.showGhosts(this.ghosts(true), 'hold');
    const rule = el('p', 'attic-rule', tr(ruleKey({ game: 'ghost', twist }), locale));
    const feedback = feedbackLine();
    tell(feedback, run.again ? tr('atticGhostMiss', locale) : tr('atticGhostLook', locale), run.again ? 'soft' : 'info');
    const go = btn(tr(pair ? 'atticGhostGotPair' : 'atticGhostGot', locale), 'btn btn-primary attic-main', () => this.write());
    const actions = el('div', 'attic-actions');
    actions.append(go);
    const { listen } = ctx;
    if (listen) {
      const read = (): string => this.round.shown.map((n, i) => (pair ? `${tr(i === 0 ? 'atticGhostHat' : 'atticGhostScarf', locale)}: ${this.spoken(n)}` : this.spoken(n))).join('. ');
      actions.append(iconButton('sound', 'btn-speaker', () => listen(read()), tr('atticListen', locale)));
    }
    ctx.root.replaceChildren(playHead(ctx, tr('atticGhost', locale), run.round, GHOST.rounds), rule, feedback, actions);
    go.focus({ preventScroll: true });
    if (run.round === 0 && !run.again) ctx.say(tr(ruleKey({ game: 'ghost', twist }), locale));
    expectAttic({ game: 'ghost', phase: 'look' });
  }

  private question(): StringKey {
    if (this.twist === 'back') return 'atticGhostWriteBack';
    if (this.twist === 'sorted') return 'atticGhostWriteSorted';
    if (this.twist === 'pair') return this.round.ask === 0 ? 'atticGhostWriteHat' : 'atticGhostWriteScarf';
    return 'atticGhostWrite';
  }

  private write(): void {
    const { ctx } = this;
    const { locale } = ctx;
    this.phase = 'type';
    sfx('talk');
    ctx.stage.showGhosts(this.ghosts(false), 'hide');
    const question = tr(this.question(), locale);
    this.boxes = el('div', 'attic-boxes');
    this.boxes.setAttribute('role', 'status');
    const keypad = el('div', 'keypad attic-keypad');
    keypad.append(...keypadKeys((d) => this.type(d), () => this.erase(), () => this.check(), { erase: tr('erase', locale), ok: tr('check', locale) }));
    ctx.root.replaceChildren(playHead(ctx, tr('atticGhost', locale), this.run.round, GHOST.rounds), el('p', 'attic-question', question), this.boxes, keypad);
    this.paint();
    ctx.say(question);
    expectAttic({ game: 'ghost', phase: 'type', answer: this.round.answer });
  }

  /** Una casilla por cifra: así sabe cuántas eran. */
  private paint(): void {
    const n = this.round.answer.length;
    this.boxes?.replaceChildren(...Array.from({ length: n }, (_, i) => el('span', i === this.typed.length ? 'attic-box is-next' : 'attic-box', this.typed[i] ?? '')));
    this.boxes?.style.setProperty('--n', String(n));
    this.boxes?.setAttribute('aria-label', this.typed === '' ? trf('atticGhostUnit', this.ctx.locale, { n }) : this.spoken(this.typed));
  }

  private type(digit: string): void {
    if (this.phase !== 'type' || this.typed.length >= this.round.answer.length) return;
    sfx('tap');
    this.typed += digit;
    this.paint();
  }

  private erase(): void {
    if (this.phase !== 'type') return;
    this.typed = this.typed.slice(0, -1);
    this.paint();
  }

  private key(e: KeyboardEvent): void {
    if (this.phase !== 'type' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.attic-ask')) return;
    if (/^\d$/.test(e.key)) this.type(e.key);
    else if (e.key === 'Backspace') this.erase();
    else if (e.key === 'Enter') this.check();
    else return;
    e.preventDefault();
  }

  private check(): void {
    if (this.phase !== 'type') return;
    const { answer } = this.round;
    // A medio escribir no cuenta como fallo: la casilla vacía parpadea.
    if (this.typed.length < answer.length) {
      this.boxes?.classList.remove('is-short');
      void this.boxes?.offsetWidth;
      this.boxes?.classList.add('is-short');
      return;
    }
    const right = this.typed === answer;
    const before = this.run;
    const wears = this.ghosts(false);
    this.run = ghostAnswer(this.run, right);
    if (!right && !before.again) {
      sfx('wrong');
      this.look();
      return;
    }
    this.phase = 'end';
    const { ctx } = this;
    const { locale } = ctx;
    if (right) {
      sfx('correct');
      ctx.onScore(this.run.best);
    } else sfx('wrong');
    const signs = ghostRound(before).shown;
    ctx.stage.showGhosts(wears.map((w, i) => ({ ...w, sign: signs[i], label: trf('atticGhostSign', locale, { n: this.spoken(signs[i] ?? '') }) })), right ? 'happy' : 'idle');
    if (right) ctx.stage.cheer();
    this.boxes?.classList.add(right ? 'is-right' : 'is-other');
    const feedback = feedbackLine();
    tell(feedback, right ? tr('atticGhostRight', locale) : trf(this.run.length < before.length && !ghostDone(this.run) ? 'atticGhostWas' : 'atticGhostWasSame', locale, { n: answer }), right ? 'good' : 'soft');
    const done = ghostDone(this.run);
    const next = btn(tr(done ? 'atticSee' : 'atticNext', locale), 'btn btn-primary attic-main', () => (done ? ctx.onDone(this.run.best, 0) : this.look()));
    ctx.root.replaceChildren(playHead(ctx, tr('atticGhost', locale), before.round, GHOST.rounds), ...(this.boxes ? [this.boxes] : []), feedback, next);
    next.focus({ preventScroll: true });
    expectAttic(undefined);
  }
}
