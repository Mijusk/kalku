import Phaser from 'phaser';
import {
  clampTeams,
  hitPizarraBoss,
  LIVE,
  liveBossHp,
  liveBossLeft,
  newPizarraGame,
  pizarraBoss,
  pizarraPhase,
  pizarraTurn,
  resumePizarraGame,
  type PizarraCard,
  type PizarraGame,
} from '@kalku/content';
import { randomSeed, type Locale } from '@kalku/exercises';
import { mapSpriteKey } from '../art/textures';
import { playMusic, setAudioPrefs, sfx } from '../audio/sound';
import { appClassSessionBackend, type ClassSessionBackend } from '../classSession';
import { tr, trf } from '../i18n';
import { clampPlayers, liveClassFromUrl, loadPizarra, loadScenePick, savePizarra, saveScenePick, sceneFromUrl, type PizarraSave, type PizarraSetup } from '../pizarra';
import { playClassScene, showScenePicker } from '../ui/ClassScenePanel';
import { loadProgress } from '../progress';
import { toTeacherError } from '../teacher';
import { banner, clearFx, confetti, reducedMotion } from '../ui/fx';
import { printDiplomas } from '../ui/diplomaPrint';
import { bossName, PizarraTopBar, showDiplomaForm, showPizarraEnd, showPizarraLive, showPizarraSetup, showPizarraTurn, type LiveView } from '../ui/PizarraPanel';
import { ERROR_TEXT } from '../ui/teacherErrors';
import { burst, castSpell, drawBattleBackground, drawPlatform, ensureFxTextures } from './battleFx';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';

/** Dónde está el jefe y de qué tamaño, entero y encogido (como en el combate del jefe). */
const BOSS_AT = { x: GAME_WIDTH / 2, y: 128 } as const;
const BOSS_SCALE = [5, 4] as const;
const RESCUED_SCALE = 6;
/** Minutos de más al pulsar «Seguir 5 minutos más». */
const EXTRA_MINUTES = 5;

/** Un rato de clase con los aparatos de los niños (#127). */
interface LiveRun {
  backend: ClassSessionBackend;
  classId: string;
  /** Aciertos de la clase ya enseñados en la pizarra. */
  hits: number;
  /** Mientras pregunta o vuelan las chispas. */
  busy: boolean;
  done: boolean;
  view: LiveView;
  poll?: Phaser.Time.TimerEvent;
}

/**
 * Modo pizarra (#125): la clase entera contra un jefe en la pantalla del aula.
 * El jefe vive en el canvas; las cuentas, en HTML con letra muy grande para
 * leerlas desde el fondo de la clase. No toca la partida de ningún niño.
 * Con los aparatos de la clase (#127), los niños juegan cada uno en el suyo y el
 * jefe pierde vida con el total de aciertos que da el servidor.
 */
export class PizarraScene extends Phaser.Scene {
  private save!: PizarraSave;
  private match: PizarraGame | null = null;
  private cards: PizarraCard[] = [];
  private boss!: Phaser.GameObjects.Image;
  private top!: PizarraTopBar;
  private panel!: HTMLElement;
  /** Cuándo acaba el rato (ms). Al llegar, se termina el turno en curso y se cierra. */
  private endsAt = 0;
  private clock?: Phaser.Time.TimerEvent;
  private idle?: Phaser.Tweens.Tween;
  private backend: ClassSessionBackend | null = null;
  private live: LiveRun | null = null;
  private onKey = (e: KeyboardEvent): void => this.handleKey(e);
  /** Para la escena de clase en marcha (teclado y voz). */
  private stopScene: (() => void) | null = null;

  constructor() {
    super('pizarra');
  }

  private get locale(): Locale {
    return this.save.setup.locale;
  }

  create(): void {
    const params = new URLSearchParams(window.location.search);
    const lang = params.get('lang');
    const fallback: Locale = lang === 'ca' || lang === 'es' ? lang : loadProgress().locale;
    this.save = loadPizarra(localStorage, fallback);
    if (lang === 'ca' || lang === 'es') this.save.setup.locale = lang;
    // Desde «Mis clases»: con los aparatos de esa clase.
    const directo = liveClassFromUrl(window.location.search);
    if (directo) this.save.setup = { ...this.save.setup, mode: 'live', classId: directo };
    this.backend = appClassSessionBackend();
    this.live = null;
    this.match = null;
    this.cards = [];
    document.documentElement.lang = this.locale;
    // En clase, sin música; los efectos, según elija el docente.
    playMusic(undefined);
    setAudioPrefs({ sound: this.save.setup.sound, music: false });

    ensureFxTextures(this);
    drawBattleBackground(this, GAME_WIDTH, GAME_HEIGHT, 'dusk');
    drawPlatform(this, BOSS_AT.x, BOSS_AT.y + 78, 200);
    this.boss = this.add.image(BOSS_AT.x, BOSS_AT.y, mapSpriteKey('borron'), 0).setScale(BOSS_SCALE[0]).setVisible(false);

    const host = document.getElementById('game');
    const ui = document.getElementById('ui');
    if (!host || !ui) throw new Error('Faltan #game o #ui');
    document.querySelectorAll('#game .pizarra-top').forEach((e) => e.remove());
    this.top = new PizarraTopBar(host);
    ui.replaceChildren();
    this.panel = document.createElement('div');
    ui.append(this.panel);
    document.body.classList.add('pizarra-mode');
    document.addEventListener('keydown', this.onKey);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('keydown', this.onKey);
      document.body.classList.remove('pizarra-mode');
      this.top.destroy();
      clearFx();
      // De vuelta al juego, el sonido que tenga elegido el niño de este aparato.
      setAudioPrefs(loadProgress().settings);
      this.stopScene?.();
      this.stopScene = null;
    });
    // Desde la guía del camino de clase: esa escena, ya elegida (#269).
    const scene = sceneFromUrl(window.location.search);
    if (scene) {
      saveScenePick(localStorage, { ...loadScenePick(localStorage), ...scene });
      this.showScenes();
    } else this.showSetup();
  }

  /** Escena de clase (#269): elegir la escena del camino de clase y proyectarla con una sola voz. */
  private showScenes(): void {
    this.stopScene?.();
    this.stopScene = null;
    this.clock?.remove();
    this.top.hide();
    this.boss.setVisible(false);
    this.panel.className = 'settings pizarra-setup';
    showScenePicker(this.panel, this.locale, loadScenePick(localStorage), {
      onPlay: (pick) => {
        saveScenePick(localStorage, pick);
        this.panel.className = 'settings pizarra-setup class-scene';
        this.stopScene = playClassScene(this.panel, this.locale, pick, {
          onOther: () => this.showScenes(),
          onExit: () => this.showSetup(),
        });
      },
      onBack: () => this.showSetup(),
    });
  }

  /** Guarda lo elegido y el jefe a medias sin aparatos (el de un rato con aparatos no se guarda). */
  private persist(): void {
    savePizarra(localStorage, { game: this.save.game, setup: this.save.setup });
  }

  private showSetup(error = ''): void {
    this.stopScene?.();
    this.stopScene = null;
    this.clock?.remove();
    this.live = null;
    this.top.hide();
    this.boss.setVisible(false);
    this.panel.className = 'settings pizarra-setup';
    const resumeOnly = this.save.game !== null && this.save.setup.mode === 'offline';
    showPizarraSetup(this.panel, this.save.setup, this.save.game, {
      onStart: (setup, resume) => this.start(setup, resume),
      onLocale: (locale) => {
        this.save.setup.locale = locale;
        document.documentElement.lang = locale;
        this.persist();
        this.showSetup();
      },
      onExit: () => this.exit(),
      onScene: () => this.showScenes(),
    }, { resumeOnly, backend: this.backend, error });
  }

  private start(setup: PizarraSetup, resume: boolean): void {
    this.save.setup = { ...setup };
    setAudioPrefs({ sound: setup.sound, music: false });
    if (setup.mode === 'live' && !resume) {
      this.persist();
      void this.startLive(setup);
      return;
    }
    const saved = this.save.game;
    this.match = resume && saved
      ? resumePizarraGame(saved, setup)
      : newPizarraGame({ boss: setup.boss ?? '', skill: setup.skill, teams: setup.teams, minutes: setup.minutes }, randomSeed());
    this.save.game = this.match;
    this.persist();
    this.enter(this.match);
    this.nextTurn();
  }

  /** Llega el jefe: cae en su sitio y se dice su nombre. */
  private enter(game: PizarraGame): void {
    this.placeBoss(game);
    this.startClock(game.minutes);
    this.panel.className = 'panel pizarra-panel';
    sfx('door');
    if (!reducedMotion()) {
      this.boss.y = BOSS_AT.y - 220;
      this.tweens.add({ targets: this.boss, y: BOSS_AT.y, duration: 650, ease: 'Bounce.easeOut' });
    }
    banner(`${bossName(game.boss, this.locale)}!`, 'info', 1400);
  }

  // ---------- Con los aparatos de la clase (#127) ----------

  /** Empieza el rato en el servidor (los aparatos de los niños lo ven) y sale el jefe. */
  private async startLive(setup: PizarraSetup): Promise<void> {
    const { backend } = this;
    const classId = setup.classId;
    if (!backend || !classId) return this.showSetup(tr('pizarraLiveOffline', this.locale));
    try {
      await backend.start(classId, setup.skill, setup.minutes);
    } catch (e) {
      if (this.sys.isActive()) this.showSetup(tr(ERROR_TEXT[toTeacherError(e).code], this.locale));
      return;
    }
    if (!this.sys.isActive()) return;
    const players = clampPlayers(setup.players);
    const maxHp = liveBossHp(players, setup.minutes);
    const base = newPizarraGame({ boss: setup.boss ?? '', skill: setup.skill, teams: clampTeams(players), minutes: setup.minutes }, 0);
    // No es el jefe guardado sin aparatos: ese se queda como estaba.
    this.match = { ...base, maxHp, hp: maxHp };
    this.enter(this.match);
    const view = showPizarraLive(this.panel, setup.skill, this.locale, () => void this.endLive(true));
    const run: LiveRun = { backend, classId, hits: 0, busy: false, done: false, view };
    this.live = run;
    run.poll = this.time.addEvent({ delay: LIVE.pollSeconds * 1000, loop: true, callback: () => void this.pollLive() });
  }

  /** Pregunta el total de aciertos de la clase y lo convierte en chispas. */
  private async pollLive(): Promise<void> {
    const run = this.live;
    if (!run || run.done || run.busy) return;
    run.busy = true;
    try {
      const status = await run.backend.status(run.classId);
      if (this.live !== run || run.done) return;
      run.view.update(Math.max(run.hits, status.hits), false);
      await this.showLiveHits(run, status.hits);
      if (run.done) return;
      // Salvado (se termina el rato para todos) o se acabó el tiempo.
      if ((this.match?.hp ?? 0) <= 0) void this.endLive(true);
      else if (!status.active || this.endsAt <= Date.now()) void this.endLive(false);
    } catch {
      // Sin conexión: los golpes se cuentan cuando vuelva.
      if (this.live === run && !run.done) run.view.update(run.hits, true);
    } finally {
      run.busy = false;
    }
  }

  private async showLiveHits(run: LiveRun, total: number): Promise<void> {
    const game = this.match;
    if (!game || total <= run.hits) return;
    const after: PizarraGame = { ...game, hp: liveBossLeft(game.maxHp, total) };
    run.hits = total;
    this.match = after;
    const lost = game.hp - after.hp;
    if (lost <= 0) return;
    sfx('quest');
    await this.sparks(game.hp, lost, Math.min(lost, LIVE.maxSparks));
    if (pizarraPhase(game) === 0 && pizarraPhase(after) === 1) await this.shrink();
  }

  /** Se acaba el rato: por tiempo, porque el docente lo termina o porque lo han salvado. */
  private async endLive(stop: boolean): Promise<void> {
    const run = this.live;
    if (!run || run.done) return;
    run.done = true;
    run.poll?.remove();
    this.clock?.remove();
    // Que acaben antes las chispas que estuvieran volando.
    while (run.busy) await new Promise((resolve) => this.time.delayedCall(200, resolve));
    if (stop) {
      try {
        await run.backend.stop(run.classId);
      } catch {
        // Sin conexión: el rato se acaba solo a su hora en los aparatos.
      }
    }
    // Último recuento: los aciertos que han llegado justo al final.
    try {
      const status = await run.backend.status(run.classId);
      run.view.update(Math.max(run.hits, status.hits), false);
      await this.showLiveHits(run, status.hits);
    } catch {
      // Se queda con lo que ya había contado.
    }
    if (!this.sys.isActive() || this.live !== run) return;
    const game = this.match;
    if (!game) return;
    if (game.hp <= 0) return this.rescued();
    this.top.setClock('');
    sfx('quest');
    this.showEnd(game);
  }

  /** El jefe, del tamaño de su fase, respirando despacio. */
  private placeBoss(game: PizarraGame): void {
    const info = pizarraBoss(game.boss);
    this.idle?.stop();
    this.tweens.killTweensOf(this.boss);
    const scale = BOSS_SCALE[pizarraPhase(game) === 0 ? 0 : 1];
    this.boss.setTexture(mapSpriteKey(info.sprite), 0).setScale(scale).setPosition(BOSS_AT.x, BOSS_AT.y).setAngle(0).setVisible(true);
    this.breathe(scale);
    this.refreshTop();
  }

  private breathe(scale: number): void {
    this.idle?.stop();
    if (reducedMotion()) return;
    this.idle = this.tweens.add({ targets: this.boss, scaleY: scale * 1.04, scaleX: scale * 0.98, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private refreshTop(hp = this.match?.hp ?? 0): void {
    if (!this.match) return;
    this.top.set(bossName(this.match.boss, this.locale), hp, this.match.maxHp, this.locale);
  }

  private startClock(minutes: number): void {
    this.endsAt = Date.now() + minutes * 60_000;
    this.clock?.remove();
    this.tickClock();
    this.clock = this.time.addEvent({ delay: 5000, loop: true, callback: () => this.tickClock() });
  }

  private minutesLeft(): number {
    return Math.max(0, Math.ceil((this.endsAt - Date.now()) / 60_000));
  }

  private tickClock(): void {
    const left = this.endsAt - Date.now();
    // Con aparatos, a su hora se termina el rato (si no está contando chispas; si no, al acabar).
    if (this.live && !this.live.done && left <= 0 && !this.live.busy) {
      void this.endLive(false);
      return;
    }
    this.top.setClock(left <= 0 ? tr('pizarraLastTurn', this.locale) : trf('pizarraMinutesLeft', this.locale, { n: this.minutesLeft() }));
  }

  private nextTurn(): void {
    const game = this.match;
    if (!game) return;
    this.cards = pizarraTurn(game);
    this.showTurn(false);
  }

  private showTurn(reveal: boolean): void {
    const game = this.match;
    if (!game) return;
    showPizarraTurn(this.panel, this.cards, game.turn, game.teams, this.locale, reveal, {
      onReveal: () => {
        sfx('quest');
        this.showTurn(true);
      },
      onHits: (n) => void this.applyHits(n),
      onStop: () => this.finish(),
    });
  }

  /** Los equipos que acertaron lanzan su chispa, una detrás de otra. */
  private async applyHits(n: number): Promise<void> {
    const game = this.match;
    if (!game) return;
    const before = game;
    const after = hitPizarraBoss(game, n);
    this.match = after;
    this.save.game = after;
    this.persist();
    const hits = before.hp - after.hp;
    if (hits === 0) banner(tr('pizarraNoHits', this.locale), 'info', 1600);
    else banner(hits === 1 ? tr('pizarraOneHit', this.locale) : trf('pizarraHits', this.locale, { n: hits }), 'streak', 1600);
    await this.sparks(before.hp, hits);
    if (pizarraPhase(after) === 2) return this.rescued();
    if (pizarraPhase(before) === 0 && pizarraPhase(after) === 1) await this.shrink();
    if (this.endsAt <= Date.now()) return this.finish();
    this.nextTurn();
  }

  /**
   * Una chispa por acierto, desde abajo (donde están los equipos) hasta el jefe.
   * Con muchos aciertos de golpe (con aparatos), se ven `shown` y cada una vale varios.
   */
  private sparks(fromHp: number, hits: number, shown = hits): Promise<void> {
    if (hits <= 0 || shown <= 0) return new Promise((resolve) => this.time.delayedCall(700, resolve));
    const gap = Math.min(220, 2600 / shown);
    return new Promise((resolve) => {
      let landed = 0;
      for (let i = 0; i < shown; i++) {
        this.time.delayedCall(i * gap, () => {
          const x = 40 + ((i * 97) % (GAME_WIDTH - 80));
          sfx('spark');
          castSpell(this, { x, y: GAME_HEIGHT + 10 }, { x: BOSS_AT.x, y: BOSS_AT.y }, false, () => {
            landed += 1;
            sfx('enemyHit');
            burst(this, BOSS_AT.x, BOSS_AT.y, 'spark', 10);
            this.refreshTop(fromHp - Math.round((hits * landed) / shown));
            if (!reducedMotion()) this.tweens.add({ targets: this.boss, x: BOSS_AT.x + 5, duration: 50, yoyo: true, repeat: 1 });
            if (landed === shown) this.time.delayedCall(400, resolve);
          });
        });
      }
    });
  }

  private shrink(): Promise<void> {
    sfx('enemyHit');
    burst(this, BOSS_AT.x, BOSS_AT.y, 'puff', 30);
    banner(tr('pizarraShrinks', this.locale), 'info', 1600);
    const scale = BOSS_SCALE[1];
    this.idle?.stop();
    if (reducedMotion()) {
      this.boss.setScale(scale);
      return Promise.resolve();
    }
    this.cameras.main.shake(300, 0.01);
    return new Promise((resolve) => {
      this.tweens.add({
        targets: this.boss,
        scale,
        duration: 600,
        ease: 'Back.easeIn',
        onComplete: () => {
          this.breathe(scale);
          this.time.delayedCall(500, resolve);
        },
      });
    });
  }

  /** La clase lo ha salvado: se convierte en lo que era y hay fiesta. */
  private rescued(): void {
    const game = this.match;
    if (!game) return;
    this.clock?.remove();
    // Ya no hay vida que contar: el cartel de abajo dice en quién se ha convertido.
    this.top.hide();
    const info = pizarraBoss(game.boss);
    this.idle?.stop();
    sfx('win');
    confetti(140);
    burst(this, BOSS_AT.x, BOSS_AT.y, 'star', 40);
    this.boss.setTexture(mapSpriteKey(info.becomes), 0);
    if (!reducedMotion()) {
      this.boss.setScale(2);
      this.tweens.add({ targets: this.boss, scale: RESCUED_SCALE, y: BOSS_AT.y + 20, duration: 700, ease: 'Back.easeOut', onComplete: () => this.breathe(RESCUED_SCALE) });
    } else this.boss.setScale(RESCUED_SCALE);
    // Sin aparatos, el jefe salvado deja de estar guardado; con aparatos, el guardado no se toca.
    if (!this.live) {
      this.save.game = null;
      this.persist();
    }
    this.showEnd(game);
  }

  /** Se acabó el rato (o el docente termina): el jefe se guarda para mañana. */
  private finish(): void {
    const game = this.match;
    if (!game) return;
    this.clock?.remove();
    this.top.setClock('');
    this.persist();
    sfx('quest');
    this.showEnd(game);
  }

  private showEnd(game: PizarraGame): void {
    const liveHits = this.live ? this.live.hits : null;
    showPizarraEnd(this.panel, game, this.locale, {
      onAgain: () => {
        if (game.hp <= 0 || liveHits !== null) {
          if (liveHits === null) this.save.game = null;
          this.match = null;
          this.showSetup();
          return;
        }
        // Cinco minutos más con el mismo jefe.
        this.startClock(EXTRA_MINUTES);
        this.nextTurn();
      },
      onExit: () => this.exit(),
      onDiplomas: () => this.diplomaForm(game),
    }, liveHits);
  }

  /** Diplomas para la clase que ha salvado al jefe (#126). */
  private diplomaForm(game: PizarraGame): void {
    const { setup } = this.save;
    showDiplomaForm(this.panel, setup.diplomas, setup.className, this.locale, {
      onPrint: (count, className) => {
        this.save.setup = { ...this.save.setup, diplomas: count, className };
        this.persist();
        printDiplomas({ boss: game.boss, skill: game.skill, className, locale: this.locale, date: new Date() }, count);
      },
      onBack: () => this.showEnd(game),
    });
  }

  private exit(): void {
    // Sin `?pizarra` en la dirección: al volver a cargar, la portada del juego.
    const url = new URL(window.location.href);
    if (url.searchParams.has('pizarra')) {
      url.searchParams.delete('pizarra');
      window.history.replaceState(null, '', url.toString());
    }
    this.scene.start('title');
  }

  /** Con teclado (o mando de presentaciones): un número marca cuántos equipos acertaron. */
  private handleKey(e: KeyboardEvent): void {
    if (!/^[0-9]$/.test(e.key)) return;
    const target = [...this.panel.querySelectorAll<HTMLButtonElement>('.pizarra-count')].find((b) => b.textContent === e.key && !b.disabled);
    if (!target) return;
    e.preventDefault();
    target.click();
  }
}

