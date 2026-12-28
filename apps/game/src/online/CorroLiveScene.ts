import Phaser from 'phaser';
import { corroKeyRound, CORRO, corroOptions, corroSum, dateKey, enterCorro, spendCorroLens, type CorroGesture } from '@kalku/content';
import { createRng, randomSeed, type Rng } from '@kalku/exercises';
import type { DuelView } from '@kalku/online';
import { heroArt, HERO_KEY, mateTexture } from '../art/textures';
import { playMusic, sfx } from '../audio/sound';
import { loadCorro, saveCorro } from '../corroStore';
import { tr, trf, type StringKey } from '../i18n';
import { voiceOn } from '../ownPace';
import { ownGrade, ownNick, recordAnswer } from '../pairTable';
import { applySettings, loadProgress, type PlayerProgress } from '../progress';
import { CorroPanel } from '../scenes/corroPanel';
import { CorroStage } from '../scenes/corroStage';
import type { CorroSceneData } from '../scenes/CorroScene';
import { askView, chooseView, endView, gestureGlyph, LENS_GLYPH, revealView, roundPhrase, rulesView, waitView, type ChooseView, type EndView } from '../ui/corroViews';
import { banner, clearFx, confetti } from '../ui/fx';
import { LIVE_KEY } from './key';
import type { LiveClass } from './liveClass';
import { lookKey, mateOutfit } from './look';

/** Pausa corta antes de enseñar los gestos (ms). */
const PACE = 700;
/** Con quién se apunta el duelo de hoy en este aparato: nunca se guarda con quién se ha jugado. */
const LIVE_RIVAL = 'en-directo';

/**
 * El Corro con otro aparato. La sala lleva el duelo (`packages/online/src/duel.ts`)
 * y cada vez manda la vista entera; aquí se pinta lo que toque según la última
 * y según lo que este aparato ya ha hecho. Así un corte, un mensaje repetido o
 * recargar el juego se arreglan solos.
 *
 * Mi gesto y «ya está» son lo único que sale: la cuenta se hace y se queda
 * aquí. Mientras se espera no se dice a quién, ni qué está haciendo el otro.
 */
export class CorroLiveScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private live!: LiveClass;
  private view!: DuelView;
  private names!: [string, string];
  private rng: Rng = createRng(1);
  private panel!: CorroPanel;
  private stage!: CorroStage;
  private status!: HTMLElement;
  /** El duelo que se está pintando. */
  private n: number | undefined;
  /** Rondas ya enseñadas aquí. */
  private seen = 0;
  /** Lo último que he elegido, por si la sala no se enteró. */
  private sent: { round: number; gesture: CorroGesture; lens: boolean; again: boolean } | undefined;
  /** La última ronda con la cuenta hecha. */
  private done = -1;
  private lensOn = false;
  /** Lo que hay en el panel, para no pintarlo dos veces. */
  private shown = '';
  /** Una pantalla que espera a que el niño toque (las reglas, los gestos, «¿Lo dejamos?»): la sala no la quita. */
  private held = false;
  private finished = false;

  constructor() {
    super('corro-live');
  }

  create(): void {
    const live = this.registry.get(LIVE_KEY) as LiveClass | undefined;
    if (!live?.duel) return void this.scene.start('world');
    this.live = live;
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    this.rng = createRng(randomSeed());
    // Phaser reutiliza la escena: la vez anterior se quedó parada al salir.
    this.n = undefined;
    this.held = false;
    this.panel = new CorroPanel({
      locale: () => this.progress.locale,
      voice: () => voiceOn(this.progress),
      // En clase, el otro puede estar en la mesa de al lado.
      secret: () => true,
      record: (_seat, answer) => {
        const me = { grade: ownGrade(this.progress), profile: this.progress.profile };
        this.progress = recordAnswer({ progress: this.progress, players: [me, me], partner: undefined }, 0, answer).progress;
      },
    });
    this.stage = new CorroStage(this, this.progress.locale, HERO_KEY);
    this.status = document.createElement('p');
    this.status.className = 'corro-status';
    this.status.setAttribute('role', 'status');
    this.status.hidden = true;
    document.getElementById('game')?.append(this.status);
    const off = live.on((e) => {
      if (e.t === 'duel') this.sync();
      else if (e.t === 'flags') {
        this.describe();
        // Lo que se mandó justo al parar o al cortarse puede no haber llegado.
        if (live.duel?.n === this.n && live.duel) this.repeat(live.duel);
      }
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      off();
      clearFx();
      this.status.remove();
      this.panel.destroy();
    });
    playMusic('battle');
    const first = loadCorro().mine.day === '';
    this.begin(live.duel);
    if (!first) return this.sync();
    // La primera vez en este aparato, antes que nada, cómo se juega. La sala espera.
    this.held = true;
    this.describe();
    this.panel.show('corro-rules', rulesView(() => this.release(), this.progress.locale));
  }

  private get locale(): 'es' | 'ca' {
    return this.progress.locale;
  }

  /** Un duelo nuevo (o el mismo, al volver a cargar el juego a medias). */
  private begin(v: DuelView): void {
    const fresh = v.round === 0 && v.pick === undefined;
    this.n = v.n;
    this.view = v;
    this.seen = v.history.length;
    this.sent = undefined;
    this.done = -1;
    this.lensOn = false;
    this.shown = '';
    this.finished = false;
    this.names = [this.live.nick || ownNick() || tr('mapYou', this.locale), v.rival.nick];
    const { look } = v.rival;
    this.stage.setRival(mateTexture(this, lookKey(look), heroArt(mateOutfit(look), look.shoes ? [look.shoes] : [])));
    this.stage.reset(this.names);
    this.stage.focus(undefined);
    this.stage.resume(this.names, v.history, v.tiles);
    this.mood();
    if (!fresh) return;
    sfx('quest');
    const saved = loadCorro();
    saveCorro({ ...saved, mine: enterCorro(saved.mine, dateKey(new Date()), LIVE_RIVAL) });
  }

  private mood(): void {
    if (this.view.round === CORRO.rounds - 1 && this.view.turn !== 'end') this.stage.setMood('dusk');
  }

  /** El niño ha tocado: se vuelve a lo que diga la sala. */
  private release(): void {
    this.held = false;
    this.shown = '';
    this.sync();
  }

  // ——— Lo que dice la sala ———

  private sync(): void {
    const v = this.live.duel;
    if (!v) return this.leave();
    if (v.n !== this.n) {
      this.held = false;
      this.begin(v);
    }
    this.view = v;
    this.describe();
    this.repeat(v);
    // Una cuenta empezada se acaba siempre, aunque el otro ya no esté: cuenta para lo que aprende.
    if (this.held || this.panel.busy) return;
    if (v.history.length > this.seen) return this.reveal(v);
    if (v.turn === 'end') return v.over === 'done' ? this.finish(v) : this.stopped(v);
    if (v.turn === 'look' || (v.turn === 'choose' && this.already(v))) return this.look();
    if (v.turn === 'choose') return this.choose(v);
    if (v.turn === 'sum' && this.done < v.round) return this.sum(v);
    this.wait();
  }

  /** Ya he elegido en esta ronda y la sala aún no lo sabe. */
  private already(v: DuelView): boolean {
    return this.sent?.round === v.round && this.sent.again === (v.crossed !== undefined);
  }

  /** Lo que ya he hecho y se perdió en un corte, otra vez. La sala no hace caso de lo repetido. */
  private repeat(v: DuelView): void {
    if (v.turn === 'choose' && this.sent && this.already(v)) this.live.pick(v.round, this.sent.gesture, this.sent);
    else if (v.turn === 'sum' && this.done === v.round) this.live.ready(v.round);
  }

  /** La conexión, la mía o la del otro. Va aparte: lo que se está haciendo sigue igual. */
  private describe(): void {
    const { live, locale } = this;
    const v = live.duel;
    const text =
      !v || v.turn === 'end' ? ''
      : live.status !== 'on' ? tr('corroLiveOffline', locale)
      : v.away ? trf('corroLiveAway', locale, { name: v.rival.nick })
      : '';
    this.status.hidden = text === '';
    if (this.status.textContent !== text) this.status.textContent = text;
  }

  private show(state: string, key: string, nodes: () => HTMLElement[]): void {
    if (this.shown === key) return;
    this.shown = key;
    this.panel.show(state, nodes());
  }

  // ——— La ronda ———

  private choose(v: DuelView): void {
    const { locale } = this;
    const again = v.crossed !== undefined;
    const last = v.round === CORRO.rounds - 1;
    if (again) this.spendLens();
    const lens = this.lensFor(v, again, last);
    if (!lens?.use) this.lensOn = false;
    this.show('corro-choose', `choose-${v.round}-${v.crossed ?? ''}-${this.lensOn}`, () =>
      chooseView(
        {
          rival: v.rival.nick,
          mine: v.hands[0],
          theirs: v.hands[1],
          crossed: v.crossed,
          last,
          ...(lens ? { lens } : {}),
          onPick: (gesture) => this.pick(v.round, gesture, again),
          onLeave: () => this.askLeave(),
        },
        locale,
      ),
    );
  }

  private lensFor(v: DuelView, again: boolean, last: boolean): ChooseView['lens'] {
    const { locale } = this;
    if (again) return { note: tr('corroLiveSwap', locale) };
    if (!v.lens || !loadCorro().mine.lens) return undefined;
    if (last) return { note: tr('corroLensLast', locale) };
    // Con un solo gesto distinto en la mano, el otro no tiene nada que tachar.
    if (corroOptions(v.hands[1]).length < 2) return undefined;
    const use = (): void => {
      this.lensOn = !this.lensOn;
      sfx('spark');
      this.sync();
    };
    return this.lensOn ? { use, label: tr('corroLiveLensOff', locale), note: tr('corroLiveLensOn', locale) } : { use };
  }

  /** La Lupa se gasta cuando ha mirado, no al pedirla. */
  private spendLens(): void {
    const saved = loadCorro();
    if (!saved.mine.lens) return;
    sfx('spark');
    saveCorro({ ...saved, mine: spendCorroLens(saved.mine) });
  }

  private pick(round: number, gesture: CorroGesture, again: boolean): void {
    const lens = this.lensOn && !again;
    this.lensOn = false;
    this.sent = { round, gesture, lens, again };
    this.live.pick(round, gesture, { lens, again });
    // Sin Lupa no hay nada que esperar: la cuenta, ya.
    if (lens) this.look();
    else this.sum(this.view);
  }

  private look(): void {
    const { locale } = this;
    this.show('corro-wait', 'look', () => waitView({ title: tr('corroLiveLook', locale), note: tr('corroLiveLookNote', locale), glyph: LENS_GLYPH, onLeave: () => this.askLeave() }, locale));
  }

  private sum(v: DuelView): void {
    if (v.kept) banner(tr('corroLiveKept', this.locale), 'tip', 2600, 'normal', LENS_GLYPH);
    this.shown = 'sum';
    this.panel.startSum(0, corroSum(this.progress.profile, this.rng), () => {
      this.done = v.round;
      this.live.ready(v.round);
      const now = this.live.duel;
      // La sala aún no ha contestado: se espera sin volver a mandarlo.
      if (now?.n === v.n && now.turn === 'sum') this.wait();
      else this.sync();
    });
  }

  private wait(): void {
    const { locale } = this;
    const gesture = this.view.pick ?? this.sent?.gesture ?? 'shield';
    this.show('corro-wait', 'wait', () => waitView({ title: tr('corroLiveWait', locale), note: tr('corroLiveWaitNote', locale), glyph: gestureGlyph(gesture), onLeave: () => this.askLeave() }, locale));
  }

  private reveal(v: DuelView): void {
    const { locale, names } = this;
    this.held = true;
    this.shown = '';
    this.seen = v.history.length;
    this.panel.say(tr('corroTogether', locale), 'info');
    this.time.delayedCall(PACE, () => {
      const round = v.history.at(-1);
      if (!round) return this.release();
      this.stage.reveal(names, v.history, v.tiles);
      const next = tr(v.history.length >= CORRO.rounds ? 'corroSee' : 'corroNext', locale);
      this.panel.show('corro-reveal-state', revealView({ round, names, next, onNext: () => this.next() }, locale));
    });
  }

  private next(): void {
    const v = this.live.duel ?? this.view;
    if (v.turn !== 'end') {
      this.stage.round(this.names, v.tiles, v.round);
      if (v.round === CORRO.rounds - 1) {
        sfx('rise');
        this.stage.setMood('dusk');
      }
    }
    this.release();
  }

  // ——— El final ———

  private finish(v: DuelView): void {
    const { locale } = this;
    const name = v.rival.nick;
    const [mine, theirs] = v.tiles;
    const winner = mine === theirs ? 'tie' : mine > theirs ? 0 : 1;
    // Quien ha pintado menos no ve confeti: sonaría a burla.
    const quiet = winner === 1;
    if (!this.finished) {
      this.finished = true;
      sfx(quiet ? 'bells' : 'win');
      if (!quiet) confetti(70);
      this.stage.finale(winner, quiet);
    }
    const key = corroKeyRound(v, quiet ? 0 : undefined);
    const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
    const play = key
      ? trf(quiet ? 'corroYourBest' : 'corroKeyRound', locale, { n: v.history.indexOf(key) + 1, name: this.names[key.winner ?? 0], play: lower(roundPhrase(key, locale)) })
      : tr(quiet ? 'corroPlayedAll' : 'corroAllSame', locale);
    const [asked, wants] = v.again ?? [false, false];
    const note =
      v.gone ? trf('corroLiveGone', locale, { name })
      : v.left <= 0 ? tr('corroEnough', locale)
      : asked ? trf('corroLiveAsked', locale, { name })
      : wants ? trf('corroLiveWants', locale, { name })
      : v.left === 1 ? tr('corroOneLeft', locale)
      : undefined;
    const rematch: EndView['actions'] = v.left > 0 && !v.gone && !asked ? [{ label: tr('corroRematch', locale), icon: 'repeat', cls: 'corro-rematch', onPick: () => this.live.rematch() }] : [];
    this.show('corro-end', `end-${v.left}-${v.gone}-${asked}-${wants}`, () =>
      endView(
        {
          title: winner === 'tie' ? tr('corroTie', locale) : winner === 0 ? tr('corroWinNora', locale) : trf('corroLiveLose', locale, { name }),
          tiles: v.tiles,
          names: this.names,
          play,
          ...(note ? { note } : {}),
          actions: [...rematch, { label: tr('corroTrain', locale), icon: LENS_GLYPH, cls: 'corro-train', onPick: () => this.leave(true) }],
          back: { label: tr('backToMap', locale), onPick: () => this.leave() },
        },
        locale,
      ),
    );
  }

  /** El duelo se ha quedado a medias: nadie gana ni pierde. */
  private stopped(v: DuelView): void {
    const { locale } = this;
    const title: StringKey = v.over === 'left' ? 'corroLiveLeft' : v.over === 'closed' ? 'corroLiveClosed' : 'corroLiveCut';
    this.show('corro-ask', 'stopped', () =>
      askView(trf(title, locale, { name: v.rival.nick }), tr('corroLiveStop', locale), [
        { label: tr('backToMap', locale), onPick: () => this.leave() },
        { label: tr('corroTrain', locale), onPick: () => this.leave(true) },
      ]),
    );
  }

  private askLeave(): void {
    const { locale } = this;
    this.held = true;
    this.shown = '';
    this.panel.show(
      'corro-ask',
      askView(tr('corroLeaveTitle', locale), tr('corroLeaveNote', locale), [
        { label: tr('corroLeaveStay', locale), onPick: () => this.release() },
        { label: tr('corroLeaveGo', locale), onPick: () => this.leave() },
      ]),
    );
  }

  private leave(train = false): void {
    // Con el duelo ya soltado, lo que llegue de la sala no pinta nada aquí.
    this.held = true;
    this.live.quit();
    sfx('door');
    if (train) this.scene.start('corro', { from: 'world', train: true } satisfies CorroSceneData);
    else this.scene.start('world');
  }
}
