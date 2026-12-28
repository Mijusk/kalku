import { DUEL, type CorroSeat, type CorroSum } from '@kalku/content';
import { checkAnswer, createRng, generateExercise, getHint, uniGuide, type Exercise, type Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr } from '../i18n';
import type { TableAnswer } from '../pairTable';
import { ExercisePanel, type ExerciseChrome } from '../ui/ExercisePanel';
import '../ui/corro.css';

/** Una cuenta en curso: cuántos fallos, pistas y si la hace Uni. */
interface SumTurn {
  seat: CorroSeat;
  sum: CorroSum;
  exercise: Exercise;
  tries: number;
  hintLevel: 0 | 1 | 2;
  uni: boolean;
  uniMisses: number;
  given?: number;
  chrome?: ExerciseChrome;
  /** `solved`: la ha resuelto (con ayuda o sin ella). */
  onEnd(solved: boolean): void;
}

export interface CorroPanelOptions {
  locale(): Locale;
  /** Leer la cuenta sola. `training`: es de «Entrenar 5», no de un duelo. */
  voice(training: boolean): boolean;
  /** Nada suena distinto si se falla: quien está al lado no tiene por qué saberlo. */
  secret(training: boolean): boolean;
  /** Guarda la respuesta: dominio y XP de quien la ha hecho, y nada más. */
  record(seat: CorroSeat, answer: TableAnswer): void;
}

/** El panel del Corro: sus pantallas y la cuenta de cada ronda. Lo usan el duelo en un aparato y el de dos por la red. */
export class CorroPanel {
  private readonly panel: ExercisePanel;
  private turn: SumTurn | undefined;

  constructor(private readonly o: CorroPanelOptions) {
    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.panel = new ExercisePanel(ui, {
      onAction: () => undefined,
      onSubmit: (answer) => this.submit(answer),
      onHint: () => this.nextHint(),
      onNext: () => undefined,
      onOpenSettings: () => undefined,
      onUni: () => this.callUni(),
      onShowHow: () => this.showHow(),
      onHowDone: () => this.endSum(false),
    });
    this.panel.setLocale(o.locale());
    ui.querySelector('.panel')?.classList.add('corro-panel');
  }

  destroy(): void {
    this.panel.destroy();
  }

  /** Hay una cuenta a medias. */
  get busy(): boolean {
    return this.turn !== undefined;
  }

  /** Deja la cuenta a medias, sin contarla. */
  cancel(): void {
    this.turn = undefined;
  }

  show(state: string, nodes: HTMLElement[]): void {
    this.panel.showNodes(state, ...nodes);
    // Solo se enfoca un botón si no hay nada que decidir; al elegir gesto o al acabar, el título: un Intro de más
    // sacaba el Escudo o empezaba la revancha. En el fotograma siguiente, para que el Intro de la cuenta no lo pulse.
    requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLElement>('#ui .panel');
      const one = ['corro-pass', 'corro-rules', 'corro-reveal-state'].includes(state) ? panel?.querySelector<HTMLElement>('.btn-primary') : undefined;
      const title = panel?.querySelector<HTMLElement>('.panel-title');
      if (title) title.tabIndex = -1;
      (one ?? title)?.focus({ preventScroll: true });
    });
  }

  /** Un aviso grande y corto entre dos pantallas. */
  say(text: string, kind: 'good' | 'info' = 'good'): void {
    this.panel.showCasting(text, kind);
  }

  // ——— La cuenta ———

  private get training(): boolean {
    return this.turn?.chrome !== undefined;
  }

  private get secret(): boolean {
    return this.o.secret(this.training);
  }

  startSum(seat: CorroSeat, sum: CorroSum, onEnd: (solved: boolean) => void, chrome?: ExerciseChrome): void {
    const exercise = generateExercise(sum.skill, createRng(sum.seed));
    this.turn = { seat, sum, exercise, tries: 0, hintLevel: 0, uni: false, uniMisses: 0, onEnd, ...(chrome ? { chrome } : {}) };
    this.panel.setAutoVoice(this.o.voice(this.training));
    this.panel.showExercise(exercise, chrome ? undefined : tr('corroSumTag', this.o.locale()), chrome);
  }

  private submit(answer: string): void {
    const turn = this.turn;
    if (!turn) return;
    const locale = this.o.locale();
    const result = checkAnswer(turn.exercise, answer);
    if (result.status === 'invalid') return this.panel.showFeedback(tr('invalid', locale), 'info');
    turn.given = result.value;
    if (result.status === 'correct') return this.endSum(true);
    turn.tries += 1;
    sfx(this.secret ? 'tap' : 'wrong');
    this.panel.clearAnswer();
    if (turn.uni) {
      turn.uniMisses += 1;
      return turn.uniMisses >= DUEL.uniMisses ? this.showHow() : this.panel.showFeedback(tr('uniMiss', locale), 'bad');
    }
    // Uni siempre puede: aquí ayudar no cambia el duelo, así que no hay comodines que contar.
    if (turn.tries >= DUEL.freeTries) return this.panel.showStuck(turn.exercise, { left: 0, max: 0 }, undefined, turn.chrome ? undefined : `${tr('uniStuck', locale)} ${tr('corroHowDuel', locale)}`);
    this.nextHint(tr('wrong', locale));
  }

  private nextHint(prefix?: string): void {
    const turn = this.turn;
    if (!turn || turn.uni) return;
    turn.hintLevel = turn.hintLevel === 0 ? 1 : 2;
    const hint = getHint(turn.exercise, turn.hintLevel, this.o.locale()).text;
    this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
  }

  private callUni(): void {
    const turn = this.turn;
    if (!turn) return;
    turn.uni = true;
    sfx(this.secret ? 'tap' : 'quest');
    this.panel.showUni(turn.exercise, uniGuide(turn.exercise, this.o.locale()));
  }

  private showHow(): void {
    const turn = this.turn;
    const locale = this.o.locale();
    if (turn) this.panel.showHow(turn.exercise, uniGuide(turn.exercise, locale), undefined, tr(turn.chrome ? 'corroHowTrain' : 'corroHowDuel', locale));
  }

  /** Acaba la cuenta: cuenta para el dominio y la XP de quien la ha hecho, y nada más. El gesto sale igual. */
  private endSum(correct: boolean): void {
    const turn = this.turn;
    if (!turn) return;
    const quiet = this.secret;
    this.turn = undefined;
    this.o.record(turn.seat, {
      exercise: turn.exercise,
      seed: turn.sum.seed,
      slot: turn.sum.slot,
      given: turn.given,
      hintsUsed: turn.uni ? 3 : turn.hintLevel,
      correct,
      helped: turn.tries > 0 || turn.hintLevel > 0 || turn.uni,
    });
    sfx(correct && !quiet ? 'correct' : 'tap');
    turn.onEnd(correct);
  }
}
