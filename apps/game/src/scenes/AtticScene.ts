import Phaser from 'phaser';
import { ATTIC, ATTIC_GAMES, EYE, pathTop, atticMark, atticSeed, atticStep, atticToday, dayAfter, markKey, noteDrift, noteScore, startAttempt, triesLeft, type AtticGame, type AtticPick, type AtticState } from '@kalku/content';
import { randomSeed } from '@kalku/exercises';
import { atticDay, atticNow, saveAttic } from '../atticStore';
import { playMusic, sfx } from '../audio/sound';
import { tr, trf } from '../i18n';
import { voiceOn } from '../ownPace';
import { applySettings, loadProgress, type PlayerProgress } from '../progress';
import { hasVoice, speak, stopSpeaking } from '../speech';
import '../ui/attic.css';
import { EyePlay } from '../ui/attic/EyePlay';
import { GhostPlay } from '../ui/attic/GhostPlay';
import { PathPlay } from '../ui/attic/PathPlay';
import { btn, el, GAME_NAME, GAME_UNIT, pickName, twistName, type Play, type PlayContext } from '../ui/attic/play';
import { clearFx, confetti } from '../ui/fx';
import { pips } from '../ui/icons';
import { atticGameSize, AtticStage } from './atticStage';
import { ensureFxTextures } from './battleFx';
import { fitGameView } from './battleLayout';

/** Lo que dura el «espera»: más que un doble toque, menos de lo que se nota. */
const SETTLE_MS = 400;

/**
 * El Desván de Tecla / Les golfes de la Tecla: los minijuegos (debate del 28
 * dic 2026). Cada día Tecla destapa un trasto, el mismo para toda la clase, con
 * tres intentos que cuentan para la marca de cada uno. Los que ya se han jugado
 * se pueden practicar sin marca. Sin reloj, sin premios y sin comparar con
 * nadie; todo se queda en el aparato (`atticStore.ts`).
 */
export class AtticScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  /** El día de esta visita (si pasa la medianoche dentro, sigue siendo el mismo). */
  private day = '';
  private root!: HTMLElement;
  private stage!: AtticStage;
  private play: Play | undefined;
  /** Hasta cuándo se ignora el botón grande: la pantalla acaba de cambiar. */
  private settleUntil = 0;

  constructor() {
    super('attic');
  }

  create(): void {
    this.progress = loadProgress();
    this.day = atticDay();
    applySettings(this.progress.settings);
    ensureFxTextures(this);
    playMusic('story');
    clearFx();
    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    this.root = el('div', 'panel attic-panel');
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', tr('atticName', this.progress.locale));
    this.root.addEventListener('pointerdown', (e) => e.stopPropagation());
    // Un doble toque en «Siguiente» no se salta la pantalla que sale.
    this.root.addEventListener(
      'click',
      (e) => {
        if (performance.now() >= this.settleUntil || !(e.target instanceof Element) || !e.target.closest('.attic-actions .btn, .attic-main')) return;
        e.stopPropagation();
        e.preventDefault();
      },
      true,
    );
    ui.replaceChildren(this.root);
    this.stage = new AtticStage(this, this.progress.outfit);
    fitGameView(this, document.getElementById('game'), (size) => this.stage.layout(size), (w, h) => atticGameSize(w, h, window.innerWidth < window.innerHeight));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.endPlay();
      this.stage.destroy();
      stopSpeaking();
      this.root.remove();
    });
    this.lobby();
    // Lo primero que se ve: Tecla quita la sábana del trasto de hoy.
    const today = atticToday(this.day).game;
    if (!atticNow(this.day).opened.includes(today)) {
      this.stage.lobby(today, ATTIC_GAMES.filter((g) => !atticNow(this.day).opened.includes(g)));
      this.time.delayedCall(700, () => {
        if (this.play) return;
        sfx('chest');
        this.stage.uncover(today);
      });
    }
  }

  override update(): void {
    this.stage.placeSigns();
  }

  private get locale(): PlayerProgress['locale'] {
    return this.progress.locale;
  }

  private step(state: AtticState, pick: AtticPick): number {
    return pick.game === 'ghost' ? 0 : atticStep(state, pick.game, this.progress.grade, this.progress.band);
  }

  /** La última versión que ha salido de un juego: la de practicar. */
  private latest(game: AtticGame): AtticPick {
    for (let back = 0; back < ATTIC_GAMES.length; back++) {
      const pick = atticToday(dayAfter(this.day, -back));
      if (pick.game === game) return pick;
    }
    return atticToday(this.day);
  }

  private settle(): void {
    this.settleUntil = performance.now() + SETTLE_MS;
  }

  /** Lo más que se puede sacar (El Número Fantasma no tiene tope que enseñar). */
  private top(pick: AtticPick, step: number): number | undefined {
    return pick.game === 'path' ? pathTop(step) : pick.game === 'eye' ? EYE.shots * 5 : undefined;
  }

  private units(game: AtticGame, n: number): string {
    return trf(GAME_UNIT[game], this.locale, { n });
  }

  private say(text: string): void {
    if ((this.progress.band === 'young' || voiceOn(this.progress)) && hasVoice(this.locale)) speak(text, this.locale);
  }

  private endPlay(): void {
    this.play?.destroy();
    this.play = undefined;
  }

  // ——— La sala ———

  private lobby(): void {
    this.endPlay();
    const { locale } = this;
    const state = atticNow(this.day);
    const today = atticToday(this.day);
    const left = triesLeft(state, this.day);
    this.stage.lobby(today.game, ATTIC_GAMES.filter((g) => g !== today.game && !state.opened.includes(g)));

    const head = el('div', 'attic-head');
    head.append(el('p', 'panel-title attic-name', tr('atticName', locale)), btn(tr('backToMap', locale), 'btn btn-small attic-back', () => this.exit()));
    const parts: HTMLElement[] = [head];
    if (state.opened.length === 0) {
      parts.push(el('p', 'attic-intro', tr('atticIntro', locale)));
      this.say(tr('atticIntro', locale));
    }
    const card = el('section', 'attic-today');
    card.append(el('p', 'attic-tag', tr('atticTodayTag', locale)), el('h2', 'attic-today-name', tr(GAME_NAME[today.game], locale)), el('p', 'attic-today-twist', twistName(today, locale)));
    card.append(this.markLine(state, today));
    if (left > 0) {
      const tries = el('p', 'attic-tries');
      tries.append(...pips('pip', left, ATTIC.tries, 24), el('span', '', left === 1 ? tr('atticTriesOne', locale) : trf('atticTriesLeft', locale, { n: left })));
      card.append(tries, btn(tr('atticPlay', locale), 'btn btn-primary attic-main', () => this.startPlay(today, true)));
    } else {
      card.append(el('p', 'attic-tries', tr('atticTriesNone', locale)), btn(tr('atticPractice', locale), 'btn attic-main', () => this.startPlay(today, false)));
    }
    parts.push(card);
    if (left === 0) parts.push(el('p', 'attic-tomorrow', tr('atticTomorrow', locale)));

    const others = el('ul', 'attic-others');
    for (const game of ATTIC_GAMES.filter((g) => g !== today.game)) {
      const row = el('li', 'attic-other');
      const open = state.opened.includes(game);
      const text = el('span', 'attic-other-text');
      if (open) text.append(el('strong', '', tr(GAME_NAME[game], locale)), el('span', '', twistName(this.latest(game), locale)));
      else text.append(el('span', '', tr('atticCovered', locale)));
      row.append(text);
      if (open) {
        const b = btn(tr('atticPractice', locale), 'btn btn-small', () => this.startPlay(this.latest(game), false));
        b.setAttribute('aria-label', `${tr('atticPractice', locale)}: ${tr(GAME_NAME[game], locale)}`);
        row.append(b);
      }
      others.append(row);
    }
    parts.push(others);
    if (left === 0 || state.opened.some((g) => g !== today.game)) parts.push(el('p', 'attic-note', tr('atticPracticeNote', locale)));
    const marks = this.marks(state);
    if (marks) parts.push(marks);
    this.root.replaceChildren(...parts);
    this.root.dataset.view = 'lobby';
    delete this.root.dataset.game;
    this.root.scrollTop = 0;
    this.root.querySelector<HTMLElement>('.attic-today .btn')?.focus({ preventScroll: true });
  }

  /** Su marca en el juego de hoy. Si el escalón ha cambiado, la de antes no se pierde: se dice. */
  private markLine(state: AtticState, pick: AtticPick): HTMLElement {
    const { locale } = this;
    const now = atticMark(state, pick, this.step(state, pick));
    const before = bestMark(state, pick);
    const text = now !== undefined ? trf(before !== undefined && before > now ? 'atticMarkHere' : 'atticMark', locale, { mark: this.units(pick.game, now) }) : before !== undefined ? trf('atticMarkStep', locale, { mark: this.units(pick.game, before) }) : tr('atticMarkNone', locale);
    return el('p', 'attic-mark', text);
  }

  private marks(state: AtticState): HTMLElement | undefined {
    const { locale } = this;
    const list = el('ul', 'attic-marks-list');
    for (let n = 0; n < 12; n++) {
      const pick = atticToday(dayAfter('1970-01-01', n));
      const mark = bestMark(state, pick);
      if (mark === undefined) continue;
      const row = el('li', '');
      row.append(el('span', '', pickName(pick, locale)), el('strong', '', this.units(pick.game, mark)));
      list.append(row);
    }
    if (list.childElementCount === 0) return undefined;
    const box = el('details', 'attic-marks');
    box.append(el('summary', '', tr('atticMarks', locale)), el('p', 'attic-note', tr('atticMarksNote', locale)), list);
    return box;
  }

  // ——— Un intento ———

  private startPlay(pick: AtticPick, counts: boolean): void {
    this.endPlay();
    sfx('door');
    const before = atticNow(this.day);
    const real = counts && triesLeft(before, this.day) > 0;
    const state = startAttempt(before, this.day, pick.game, real);
    saveAttic(state);
    const step = this.step(state, pick);
    const mark = atticMark(state, pick, step);
    this.stage.play(pick.game);
    this.root.dataset.view = 'play';
    this.root.dataset.game = pick.game;
    this.root.scrollTop = 0;
    const { locale } = this;
    const ctx: PlayContext = {
      root: this.root,
      locale,
      stage: this.stage,
      seed: real ? atticSeed(this.day, pick, state.tries) : randomSeed(),
      step,
      grade: this.progress.grade ?? (this.progress.band === 'young' ? 1 : 3),
      mark,
      say: (text) => this.say(text),
      listen: hasVoice(locale) ? (text) => void speak(text, locale) : undefined,
      onScore: (score) => {
        if (real) saveAttic(noteScore(atticNow(this.day), pick, step, score));
      },
      onDone: (score, vote) => {
        if (real && pick.game !== 'ghost') saveAttic(noteDrift(atticNow(this.day), pick.game, vote));
        this.result(pick, step, real, score, mark);
      },
      settle: () => this.settle(),
      onLeave: () => {
        if (real) this.askLeave(pick);
        else this.lobby();
      },
    };
    this.play = pick.game === 'ghost' ? new GhostPlay(ctx, pick.twist) : pick.game === 'path' ? new PathPlay(ctx, pick.twist) : new EyePlay(ctx, pick.twist);
  }

  /** «Dejarlo» en un intento que cuenta: lo dice antes, y lo hecho se queda. */
  private askLeave(pick: AtticPick): void {
    if (this.root.querySelector('.attic-ask')) return;
    const { locale } = this;
    const from = document.activeElement;
    const ask = el('div', 'attic-ask');
    ask.setAttribute('role', 'dialog');
    ask.setAttribute('aria-modal', 'true');
    ask.setAttribute('aria-label', tr('atticLeaveTitle', locale));
    const close = (): void => {
      ask.remove();
      if (from instanceof HTMLElement) from.focus({ preventScroll: true });
    };
    const stay = btn(tr('atticLeaveStay', locale), 'btn btn-primary attic-main', close);
    const box = el('div', 'attic-ask-box');
    box.append(el('p', 'attic-question', tr('atticLeaveTitle', locale)), el('p', 'attic-note', tr('atticLeaveNote', locale)), stay, btn(tr('atticLeave', locale), 'btn', () => {
      // Si lo deja porque se atasca, mañana le toca un escalón más fácil.
      if (pick.game !== 'ghost' && this.play?.struggling) saveAttic(noteDrift(atticNow(this.day), pick.game, -1));
      this.lobby();
    }));
    ask.append(box);
    ask.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
    this.root.append(ask);
    stay.focus({ preventScroll: true });
  }

  // ——— Cómo ha ido ———

  private result(pick: AtticPick, step: number, counted: boolean, score: number, before: number | undefined): void {
    this.endPlay();
    const { locale } = this;
    const { game } = pick;
    const done = { ghost: score > 0 ? 'atticGhostResult' : 'atticGhostResultNone', path: 'atticPathResult', eye: 'atticEyeResult' } as const;
    const left = triesLeft(atticNow(this.day), this.day);
    const better = counted && score > (before ?? 0);
    const parts: HTMLElement[] = [el('p', 'panel-title attic-name', pickName(pick, locale))];
    const top = this.top(pick, step);
    const full = top !== undefined && score >= top;
    const verdict = full ? 'atticMarkTop' : !counted ? 'atticPracticeDone' : better ? (before === undefined ? 'atticMarkFirst' : 'atticMarkNew') : before !== undefined && score === before ? 'atticMarkSame' : 'atticTryDone';
    parts.push(el('p', 'attic-verdict', tr(verdict, locale)), el('p', 'attic-score', trf(done[game], locale, { n: score, max: top ?? 0 })));
    if (counted && !better && before !== undefined && score < before) parts.push(el('p', 'attic-note', trf('atticMarkKept', locale, { mark: this.units(game, before) })));
    const actions = el('div', 'attic-actions attic-end');
    // Con el máximo no se ofrece gastar otro intento: no hay nada más que ganar.
    if (counted && left > 0 && !full) {
      parts.push(el('p', 'attic-tries', left === 1 ? tr('atticTriesOne', locale) : trf('atticTriesLeft', locale, { n: left })));
      actions.append(btn(tr('atticAgain', locale), 'btn btn-primary attic-main', () => this.startPlay(pick, true)));
    } else {
      if (counted && left === 0) parts.push(el('p', 'attic-tries', tr('atticTriesNone', locale)), el('p', 'attic-tomorrow', tr('atticTomorrow', locale)));
      actions.append(btn(tr(counted ? 'atticPractice' : 'atticPracticeAgain', locale), 'btn attic-main', () => this.startPlay(pick, false)));
    }
    actions.append(btn(tr('atticBack', locale), 'btn', () => this.lobby()));
    parts.push(actions);
    this.root.replaceChildren(...parts);
    this.root.dataset.view = 'result';
    this.settle();
    delete this.root.dataset.game;
    this.root.scrollTop = 0;
    if (game === 'ghost') this.stage.showGhosts([{ wear: 'none' }], 'happy');
    this.stage.cheer(better);
    if (better) {
      sfx('win');
      confetti(50);
    } else sfx('quest');
    this.say(`${tr(verdict, locale)} ${trf(done[game], locale, { n: score, max: top ?? 0 })}`);
    actions.querySelector<HTMLElement>('.btn')?.focus({ preventScroll: true });
  }

  private exit(): void {
    sfx('door');
    this.scene.start('world');
  }
}

/** La mejor marca de una versión en cualquier escalón (la que se enseña en «Mis marcas»). */
function bestMark(state: AtticState, pick: AtticPick): number | undefined {
  const all = Array.from({ length: ATTIC.steps }, (_, step) => state.marks[markKey(pick, step)] ?? 0);
  const best = Math.max(...all);
  return best > 0 ? best : undefined;
}
