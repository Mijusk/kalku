import Phaser from 'phaser';
import {
  CORRO,
  corroDone,
  corroKeyRound,
  corroLastRound,
  corroOther,
  corroSum,
  corroView,
  corroWinner,
  dateKey,
  DUEL,
  duelsLeft,
  duelsToday,
  enterCorro,
  gradeStartProfile,
  lensTargets,
  NEW_TRAINING,
  noraHabit,
  noraPick,
  outfitArt,
  pickCorro,
  readyCorro,
  revealCorro,
  spendCorroLens,
  startCorro,
  textSeed,
  trainCorro,
  useCorroLens,
  type CorroGesture,
  type CorroSeat,
  type CorroState,
  type CorroSum,
  type CorroTraining,
  type NoraHabit,
  type PairPlayer,
} from '@kalku/content';
import { checkAnswer, createRng, currentSkill, generateExercise, getHint, randomSeed, uniGuide, type Exercise, type Rng } from '@kalku/exercises';
import { characterTexture, HERO_KEY, mapSpriteKey } from '../art/textures';
import { playMusic, sfx } from '../audio/sound';
import { loadCorro, partnerTraining, saveCorro, type CorroStore } from '../corroStore';
import { tr, trf } from '../i18n';
import { voiceOn } from '../ownPace';
import { closeClassPartner, ownGrade, ownNick, PARTNER_KEY, PARTNER_OUTFIT, partnerName, partnerPlayer, recordAnswer, watchPartner, withPartnerSkills, type Partner } from '../pairTable';
import { applySettings, loadProgress, type PlayerProgress } from '../progress';
import type { ServerSkills } from '../sync';
import { askView, chooseView, endView, LENS_GLYPH, lobbyView, noraTrick, passView, revealView, roundPhrase, rulesView } from '../ui/corroViews';
import { ExercisePanel, type ExerciseChrome } from '../ui/ExercisePanel';
import { banner, clearFx, confetti } from '../ui/fx';
import { CorroStage } from './corroStage';
import '../ui/corro.css';

export interface CorroSceneData {
  /** Con quién se juega en este aparato (ya elegido en `PairScene`). Sin dato, la entrada del Corro. */
  partner?: Partner;
  /** Adónde se vuelve al salir. */
  from?: 'world' | 'home';
}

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

/** Derrotas seguidas con el mismo rival. Solo en memoria: no se guarda ni se enseña. */
interface Streak {
  rival: string;
  seat: CorroSeat;
  n: number;
}
const STREAK_KEY = 'corro-streak';
const NORA = 'nora';
/** Pausa corta tras una cuenta o antes de enseñar los gestos (ms). */
const PACE = 700;

/**
 * El Corro / La Rotllana: la arena de batallas (debate del 28 dic 2026),
 * en su versión sin red: contra Nora o dos en el mismo aparato. Las reglas
 * están en `corro.ts`; aquí se pinta y se cuenta. Gana quien piensa mejor qué
 * gesto saca: nadie ve si el otro ha fallado, ni cuánto tarda. Cada uno hace
 * cuentas de su nivel y se lleva su dominio y su XP, gane quien gane.
 */
export class CorroScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private partner: Partner | undefined;
  private players!: [PairPlayer, PairPlayer];
  private names!: [string, string];
  private state!: CorroState;
  private rng: Rng = createRng(1);
  private habit: NoraHabit = 'copycat';
  private saved!: CorroStore;
  /** Lo entrenado por un invitado o un compañero de clase: solo mientras dura la partida. */
  private guestTraining: CorroTraining = NEW_TRAINING;
  private turn: SumTurn | undefined;
  private panel!: ExercisePanel;
  private stage!: CorroStage;
  private from: 'world' | 'home' = 'home';
  /** Se va a otra escena con el compañero: su sesión de clase no se cierra aquí. */
  private handedOver = false;

  constructor() {
    super('corro');
  }

  create(data: CorroSceneData = {}): void {
    // Phaser guarda los datos para la próxima vez que se abra sin ellos: aquí se usan una vez, para no repetir compañero.
    this.sys.settings.data = {};
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    this.partner = data.partner;
    this.from = data.from ?? 'home';
    this.handedOver = false;
    this.turn = undefined;
    this.guestTraining = NEW_TRAINING;
    this.saved = loadCorro();
    this.rng = createRng(randomSeed());
    this.habit = noraHabit(textSeed(`nora:${this.day}`));
    this.players = [{ grade: ownGrade(this.progress), profile: this.progress.profile }, gradeStartProfile3()];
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
    this.panel.setLocale(this.locale);
    this.panel.setAutoVoice(voiceOn(this.progress));
    ui.querySelector('.panel')?.classList.add('corro-panel');
    this.stage = new CorroStage(this, this.locale, HERO_KEY);
    watchPartner(this, { partner: () => this.partner, onSkills: (skills) => this.serverSkills(skills), onIdle: () => this.idle() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // Salga como salga de la escena, la sesión del compañero de clase no se queda abierta.
      if (!this.handedOver) void closeClassPartner(this.partner);
      clearFx();
      this.panel.destroy();
    });
    playMusic('battle');
    const { partner } = this;
    const play = (): void => (partner ? this.startPairDuel(partner) : this.lobby());
    // La primera vez en este aparato, antes que nada, cómo se juega.
    if (this.saved.mine.day === '') this.show('corro-rules', rulesView(play, this.locale));
    else play();
  }

  private get locale(): 'es' | 'ca' {
    return this.progress.locale;
  }

  private get day(): string {
    return dateKey(new Date());
  }

  private get rivalId(): string {
    const p = this.partner;
    if (!p) return NORA;
    // De un compañero de clase no se apunta quién es: solo una marca que no dice nada, y se borra al salir de la clase.
    return p.kind === 'saved' ? p.saved.id : p.kind === 'class' ? `clase-${textSeed(p.student.id)}` : 'invitado';
  }

  // ——— La entrada ———

  private lobby(): void {
    this.partner = undefined;
    this.turn = undefined;
    this.stage.setRival(mapSpriteKey('nora'));
    this.stage.reset();
    this.stage.focus(undefined);
    const locale = this.locale;
    const left = duelsLeft(this.saved.mine, this.day, NORA);
    this.show(
      'corro-lobby',
      lobbyView(
        {
          training: this.saved.mine,
          ...(left > 0 ? {} : { noraNote: this.enoughNote() }),
          onNora: () => this.startNoraDuel(),
          onPair: () => this.scene.start('pair', { versus: true, from: this.from }),
          onTrain: () => this.train(0),
          onRules: () => this.show('corro-rules', rulesView(() => this.lobby(), locale)),
          onBack: () => this.leave(),
          backLabel: tr(this.from === 'world' ? 'backToMap' : 'pairHome', locale),
        },
        locale,
      ),
    );
  }

  /** Por qué hoy no quedan duelos con este rival, en positivo. */
  private enoughNote(): string {
    const total = Object.values(duelsToday(this.saved.mine, this.day)).reduce((a, b) => a + b, 0);
    return tr(total >= CORRO.perDay ? 'corroEnoughDay' : this.partner ? 'corroEnough' : 'corroEnoughNora', this.locale);
  }

  private show(state: string, nodes: HTMLElement[]): void {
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

  private leave(): void {
    const partner = this.partner;
    sfx('door');
    if (partner?.kind === 'class') {
      this.show('corro-wait', askView(tr('pairStop', this.locale), tr('pairClassSaving', this.locale), []));
      void closeClassPartner(partner).then((r) => {
        this.scene.start(this.from);
        if (r && r.lost > 0) window.setTimeout(() => banner(tr('pairClassLost', this.locale), 'info', 3600), 700);
      });
      return;
    }
    this.scene.start(this.from);
  }

  private idle(): void {
    const partner = this.partner;
    void closeClassPartner(partner).then(() => {
      if (this.partner !== partner || !this.scene.isActive()) return;
      this.lobby();
      banner(tr('pairClassIdle', this.locale), 'info', 3200);
    });
  }

  private serverSkills(skills: ServerSkills | null): void {
    if (this.partner?.kind === 'class') this.players = withPartnerSkills(this.players, skills);
  }

  // ——— El duelo ———

  private startNoraDuel(): void {
    this.partner = undefined;
    this.names = [ownNick() || tr('mapYou', this.locale), 'Nora'];
    this.stage.setRival(mapSpriteKey('nora'));
    this.begin([this.saved.mine.lens, false]);
  }

  private startPairDuel(partner: Partner): void {
    this.partner = partner;
    this.players = [{ grade: ownGrade(this.progress), profile: loadProgress().profile }, partnerPlayer(partner)];
    this.names = [ownNick() || 'A', partnerName(partner, this.locale)];
    this.stage.setRival(characterTexture(this, PARTNER_KEY, outfitArt(PARTNER_OUTFIT)));
    this.begin([this.saved.mine.lens, this.trainingOf(1).lens]);
  }

  private begin(lens: readonly [boolean, boolean]): void {
    const day = this.day;
    if (duelsLeft(this.saved.mine, day, this.rivalId) <= 0) return this.noMore();
    this.saved = { ...this.saved, mine: enterCorro(this.saved.mine, day, this.rivalId) };
    saveCorro(this.saved);
    this.state = startCorro({ lens, first: this.rng.chance(0.5) ? 0 : 1 });
    this.stage.reset(this.names);
    sfx('quest');
    this.nextRound();
  }

  private noMore(): void {
    const locale = this.locale;
    this.stage.reset();
    this.show('corro-ask', askView(tr('corroName', locale), this.enoughNote(), this.partner ? [
      { label: tr('corroTogetherBoss', locale), onPick: () => this.toBoss() },
      { label: tr('corroTrain', locale), onPick: () => this.askTrain() },
      { label: tr('pairHome', locale), onPick: () => this.leave() },
    ] : [
      { label: tr('corroTrain', locale), onPick: () => this.askTrain() },
      { label: tr('corroBack', locale), onPick: () => this.lobby() },
    ]));
  }

  private nextRound(): void {
    if (corroDone(this.state)) return this.finish();
    this.stage.round(this.names, this.state.tiles, this.state.round);
    if (corroLastRound(this.state)) {
      sfx('rise');
      this.stage.setMood('dusk');
    }
    if (this.partner) return this.pass(this.state.first);
    // Nora elige la primera, sin mirar: solo ve lo que ve el niño.
    this.state = readyCorro(pickCorro(this.state, 1, noraPick(this.state, 1, this.habit, this.rng)), 1);
    this.choose(0);
  }

  /** Dos en un aparato: antes de cada turno, el aparato cambia de manos. */
  private pass(seat: CorroSeat): void {
    this.stage.focus(seat);
    if (this.partner?.kind === 'class') void this.partner.sender.retry().then((skills) => this.serverSkills(skills));
    this.show('corro-pass', passView(this.names[seat], this.names[corroOther(seat)], seat, () => this.choose(seat), this.locale));
  }

  private choose(seat: CorroSeat): void {
    const locale = this.locale;
    const view = corroView(this.state, seat);
    const last = corroLastRound(this.state);
    const targets = lensTargets(this.state, seat);
    const lens = !this.state.lens[seat]
      ? undefined
      : targets.length > 0
        ? {
            use: (): void => {
              this.state = useCorroLens(this.state, seat, this.rng);
              this.setTraining(seat, spendCorroLens(this.trainingOf(seat)));
              sfx('spark');
              this.choose(seat);
            },
          }
        : { note: tr(last ? 'corroLensLast' : 'corroLensFirst', locale) };
    if (!this.partner) this.stage.focus(undefined);
    this.show(
      'corro-choose',
      chooseView(
        {
          ...(this.partner ? { name: this.names[seat] } : { note: tr('corroNoraReady', locale) }),
          // En catalán, Nora lleva artículo; los apodos, no.
          rival: !this.partner && locale === 'ca' ? 'la Nora' : this.names[corroOther(seat)],
          mine: this.state.hands[seat],
          theirs: view.hand,
          crossed: view.crossed,
          last,
          ...(lens ? { lens } : {}),
          onPick: (g) => this.pick(seat, g),
          onLeave: () => this.askLeave(() => this.choose(seat)),
        },
        locale,
      ),
    );
  }

  private pick(seat: CorroSeat, gesture: CorroGesture): void {
    this.state = pickCorro(this.state, seat, gesture);
    this.startSum(seat, corroSum(this.players[seat].profile, this.rng), () => {
      this.state = readyCorro(this.state, seat);
      const other = corroOther(seat);
      if (!this.state.ready[other]) return this.pass(other);
      this.panel.showCasting(tr('corroTogether', this.locale), 'info');
      this.time.delayedCall(PACE, () => this.reveal());
    });
  }

  private reveal(): void {
    this.state = revealCorro(this.state);
    const round = this.state.history.at(-1);
    if (!round) return;
    const locale = this.locale;
    this.stage.reveal(this.names, this.state.history, this.state.tiles);
    this.show('corro-reveal-state', revealView({ round, names: this.names, next: tr(corroDone(this.state) ? 'corroSee' : 'corroNext', locale), onNext: () => this.nextRound() }, locale));
  }

  /** Irse no es perder: el duelo ya contaba como uno de los de hoy. */
  private askLeave(stay: () => void): void {
    const locale = this.locale;
    this.show('corro-ask', askView(tr('corroLeaveTitle', locale), tr('corroLeaveNote', locale), [
      { label: tr('corroLeaveStay', locale), onPick: stay },
      { label: tr('corroLeaveGo', locale), onPick: () => (this.partner ? this.leave() : this.lobby()) },
    ]));
  }

  private finish(): void {
    const winner = corroWinner(this.state);
    if (winner === undefined) return;
    const locale = this.locale;
    const pair = this.partner !== undefined;
    // Si gana Nora no hay fiesta: el confeti y la música de ganar sonaban a burla.
    const quiet = winner === 1 && !pair;
    sfx(quiet ? 'bells' : 'win');
    if (!quiet) confetti(70);
    this.stage.finale(winner, quiet);
    const loser: CorroSeat | undefined = winner === 'tie' ? undefined : corroOther(winner);
    const streak = this.noteStreak(loser);
    const title = winner === 'tie' ? tr('corroTie', locale) : pair ? trf('corroWinPair', locale, { name: this.names[winner] }) : tr(winner === 0 ? 'corroWinNora' : 'corroLoseNora', locale);
    // Contra Nora, si ha pintado más ella, se cuenta la mejor jugada del niño; si no, la que decidió.
    const key = corroKeyRound(this.state, quiet ? 0 : undefined);
    const play = key
      ? trf(quiet ? 'corroYourBest' : 'corroKeyRound', locale, { n: this.state.history.indexOf(key) + 1, name: this.names[key.winner ?? 0], play: lower(roundPhrase(key, locale)) })
      : tr(quiet ? 'corroPlayedAll' : 'corroAllSame', locale);
    const stuck = streak >= CORRO.consoleAfter;
    const left = duelsLeft(this.saved.mine, this.day, this.rivalId);
    // Nora juega cada día con una costumbre: se dice que la tiene, y a la segunda derrota seguida la cuenta ella.
    const nora = pair ? [] : stuck ? [noraTrick(this.habit, locale)] : left > 0 ? [tr('corroTrickHunt', locale)] : [];
    const notes = [...nora, ...(left > 1 ? [] : [left === 1 ? tr(pair ? 'corroOneLeft' : 'corroOneLeftNora', locale) : this.enoughNote()])];
    this.show(
      'corro-end',
      endView(
        {
          title,
          tiles: this.state.tiles,
          names: this.names,
          play,
          ...(notes.length > 0 ? { note: notes.join(' ') } : {}),
          actions: [
            ...(stuck && pair ? [{ label: tr('corroTogetherBoss', locale), icon: 'pair' as const, cls: 'corro-boss', onPick: () => this.toBoss() }] : []),
            ...(left > 0 ? [{ label: tr('corroRematch', locale), icon: 'repeat' as const, cls: 'corro-rematch', onPick: () => this.rematch() }] : []),
            { label: tr('corroTrain', locale), icon: LENS_GLYPH, cls: 'corro-train', onPick: () => this.askTrain() },
          ],
          back: pair ? { label: tr(this.from === 'world' ? 'backToMap' : 'pairHome', locale), onPick: () => this.leave() } : { label: tr('corroBack', locale), onPick: () => this.lobby() },
        },
        locale,
      ),
    );
  }

  /** Apunta (solo en memoria) si el mismo ha vuelto a quedarse con menos losas con este rival. */
  private noteStreak(loser: CorroSeat | undefined): number {
    // Contra Nora solo se mira al niño.
    const seat = loser === 1 && !this.partner ? undefined : loser;
    if (seat === undefined) {
      this.registry.remove(STREAK_KEY);
      return 0;
    }
    const old = this.registry.get(STREAK_KEY) as Streak | undefined;
    const n = old && old.rival === this.rivalId && old.seat === seat ? old.n + 1 : 1;
    this.registry.set(STREAK_KEY, { rival: this.rivalId, seat, n } satisfies Streak);
    return n;
  }

  private rematch(): void {
    this.progress = loadProgress();
    if (this.partner) this.startPairDuel(this.partner);
    else this.startNoraDuel();
  }

  /** Los dos juntos contra el jefe de pareja, con el mismo compañero. */
  private toBoss(): void {
    const partner = this.partner;
    if (!partner) return;
    this.registry.remove(STREAK_KEY);
    this.handedOver = true;
    this.scene.start('pair', { partner });
  }

  // ——— Entrenar ———

  private trainingOf(seat: CorroSeat): CorroTraining {
    if (seat === 0) return this.saved.mine;
    return this.partner?.kind === 'saved' ? partnerTraining(this.saved, this.partner.saved.id) : this.guestTraining;
  }

  private setTraining(seat: CorroSeat, training: CorroTraining): void {
    const { training: n, lens } = training;
    if (seat === 0) this.saved = { ...this.saved, mine: { ...this.saved.mine, training: n, lens } };
    else if (this.partner?.kind === 'saved') this.saved = { ...this.saved, partners: { ...this.saved.partners, [this.partner.saved.id]: { training: n, lens } } };
    else {
      this.guestTraining = { training: n, lens };
      return;
    }
    saveCorro(this.saved);
  }

  /** Si son dos, primero quién entrena. */
  private askTrain(): void {
    if (!this.partner) return this.train(0);
    this.show('corro-ask', askView(tr('corroTrainWho', this.locale), '', ([0, 1] as const).map((seat) => ({ label: this.names[seat], onPick: () => this.train(seat) }))));
  }

  /** Cinco cuentas de lo que está aprendiendo (o las que falten para la Lupa). */
  private train(seat: CorroSeat): void {
    this.stage.reset();
    this.stage.focus(this.partner ? seat : undefined);
    const start = this.trainingOf(seat);
    this.trainStep(seat, start.lens ? 0 : start.training, start.lens);
  }

  private trainStep(seat: CorroSeat, done: number, hadLens: boolean): void {
    const locale = this.locale;
    if (done >= CORRO.lensAt) return this.trainEnd(seat, hadLens);
    const skill = currentSkill(this.players[seat].profile);
    const chrome: ExerciseChrome = {
      title: this.partner ? trf('corroTrainTitleName', locale, { name: this.names[seat] }) : tr(hadLens ? 'corroTrainFree' : 'corroTrainTitle', locale),
      progressLabel: `${done} / ${CORRO.lensAt}`,
      progress: done / CORRO.lensAt,
      skipLabel: tr('corroTrainStop', locale),
      onSkip: () => {
        this.turn = undefined;
        this.afterTrain();
      },
    };
    this.startSum(
      seat,
      { skill, slot: 'current', seed: randomSeed() },
      (solved) => {
        if (!solved) return this.trainStep(seat, done, hadLens);
        this.setTraining(seat, trainCorro(this.trainingOf(seat)).saved);
        this.stage.hop(this.stage.hero(seat));
        if (done + 1 >= CORRO.lensAt) return this.trainStep(seat, done + 1, hadLens);
        this.panel.showCasting(tr('corroTrainGood', locale));
        this.time.delayedCall(PACE, () => this.trainStep(seat, done + 1, hadLens));
      },
      chrome,
    );
  }

  private trainEnd(seat: CorroSeat, hadLens: boolean): void {
    const locale = this.locale;
    sfx('win');
    if (!hadLens) {
      banner(tr('corroLensGot', locale), 'win', 1800, 'normal', LENS_GLYPH);
      this.stage.finale(seat);
    }
    this.afterTrain(tr(hadLens ? 'corroTrainDone' : 'corroLensGot', locale), tr(hadLens ? 'corroTrainDoneNote' : 'corroLensGotNote', locale));
  }

  private afterTrain(title = tr('corroName', this.locale), note = ''): void {
    const locale = this.locale;
    // El dominio de la partida ha cambiado: se lee otra vez.
    this.progress = loadProgress();
    if (!this.partner && title === tr('corroName', locale)) return this.lobby();
    const left = duelsLeft(this.saved.mine, this.day, this.rivalId);
    const play = left > 0 ? [{ label: tr(this.partner ? 'corroRematch' : 'corroPlayNora', locale), onPick: () => this.rematch() }] : [];
    this.show('corro-ask', askView(title, note, [...play, this.partner ? { label: tr(this.from === 'world' ? 'backToMap' : 'pairHome', locale), onPick: () => this.leave() } : { label: tr('corroBack', locale), onPick: () => this.lobby() }]));
  }

  // ——— La cuenta ———

  /** En un duelo de dos, cómo le va la cuenta al otro es secreto (entrenando, no). */
  private get secret(): boolean {
    return this.partner !== undefined && !this.turn?.chrome;
  }

  private startSum(seat: CorroSeat, sum: CorroSum, onEnd: (solved: boolean) => void, chrome?: ExerciseChrome): void {
    const exercise = generateExercise(sum.skill, createRng(sum.seed));
    this.turn = { seat, sum, exercise, tries: 0, hintLevel: 0, uni: false, uniMisses: 0, onEnd, ...(chrome ? { chrome } : {}) };
    // Dos en un aparato: nada suena distinto ni se lee solo, para que quien espera no sepa cómo va la cuenta.
    this.panel.setAutoVoice(voiceOn(this.progress) && !this.secret);
    this.panel.showExercise(exercise, chrome ? undefined : tr('corroSumTag', this.locale), chrome);
  }

  private submit(answer: string): void {
    const turn = this.turn;
    if (!turn) return;
    const result = checkAnswer(turn.exercise, answer);
    if (result.status === 'invalid') return this.panel.showFeedback(tr('invalid', this.locale), 'info');
    turn.given = result.value;
    if (result.status === 'correct') return this.endSum(true);
    turn.tries += 1;
    sfx(this.secret ? 'tap' : 'wrong');
    this.panel.clearAnswer();
    if (turn.uni) {
      turn.uniMisses += 1;
      return turn.uniMisses >= DUEL.uniMisses ? this.showHow() : this.panel.showFeedback(tr('uniMiss', this.locale), 'bad');
    }
    // Uni siempre puede: aquí ayudar no cambia el duelo, así que no hay comodines que contar.
    if (turn.tries >= DUEL.freeTries) return this.panel.showStuck(turn.exercise, { left: 0, max: 0 }, undefined, turn.chrome ? undefined : `${tr('uniStuck', this.locale)} ${tr('corroHowDuel', this.locale)}`);
    this.nextHint(tr('wrong', this.locale));
  }

  private nextHint(prefix?: string): void {
    const turn = this.turn;
    if (!turn || turn.uni) return;
    turn.hintLevel = turn.hintLevel === 0 ? 1 : 2;
    const hint = getHint(turn.exercise, turn.hintLevel, this.locale).text;
    this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
  }

  private callUni(): void {
    const turn = this.turn;
    if (!turn) return;
    turn.uni = true;
    sfx(this.secret ? 'tap' : 'quest');
    this.panel.showUni(turn.exercise, uniGuide(turn.exercise, this.locale));
  }

  private showHow(): void {
    const turn = this.turn;
    if (turn) this.panel.showHow(turn.exercise, uniGuide(turn.exercise, this.locale), undefined, tr(turn.chrome ? 'corroHowTrain' : 'corroHowDuel', this.locale));
  }

  /** Acaba la cuenta: cuenta para el dominio y la XP de quien la ha hecho, y nada más. El gesto sale igual. */
  private endSum(correct: boolean): void {
    const turn = this.turn;
    if (!turn) return;
    this.turn = undefined;
    const quiet = this.secret;
    const out = recordAnswer(
      { progress: this.progress, players: this.players, partner: this.partner },
      turn.seat,
      { exercise: turn.exercise, seed: turn.sum.seed, slot: turn.sum.slot, given: turn.given, hintsUsed: turn.uni ? 3 : turn.hintLevel, correct, helped: turn.tries > 0 || turn.hintLevel > 0 || turn.uni },
      (skills) => this.serverSkills(skills),
    );
    this.progress = out.progress;
    this.players = out.players;
    this.partner = out.partner;
    sfx(correct && !quiet ? 'correct' : 'tap');
    turn.onEnd(correct);
  }
}

/** Nora no hace cuentas: solo ocupa su sitio en la mesa. */
function gradeStartProfile3(): PairPlayer {
  return { grade: CORRO.fromGrade, profile: gradeStartProfile(CORRO.fromGrade) };
}

/** En mitad de una frase, el artículo va en minúscula. */
function lower(phrase: string): string {
  return phrase.charAt(0).toLowerCase() + phrase.slice(1);
}
