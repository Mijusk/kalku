import Phaser from 'phaser';
import { characterName, COLD_OPEN_BOSS_HP, COLD_OPEN_GROWTH, coldOpenStrikes, CREATURES, type ColdOpenStrike, type SceneId } from '@kalku/content';
import { checkAnswer, createRng, generateExercise, getHint, randomSeed, type Exercise, type Hint } from '@kalku/exercises';
import { playMusic, sfx } from '../audio/sound';
import { buildingTexture, mapSpriteKey } from '../art/textures';
import { tr } from '../i18n';
import { applySettings, loadProgress, type PlayerProgress } from '../progress';
import { applyStoryEvent, goToStory, playScenes } from '../storyFlow';
import { ExercisePanel } from '../ui/ExercisePanel';
import { banner, floatText, reducedMotion } from '../ui/fx';
import { burst, castSpell, drawBattleBackground, ensureFxTextures, FX_TEXTURES } from './battleFx';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';

/** Intentos por cuenta antes de enseñar la respuesta (la chispa sale igual: aquí no se puede fallar). */
const MAX_TRIES = 3;

/** Dónde está cada uno en el duelo (coordenadas del juego). */
const HERO = { x: 120, y: 200 };
const UNI = { x: 168, y: 150 };
const BORRON = { x: 345, y: 118 };
const BORRON_SCALE = 4;

/**
 * El primer minuto (docs/HISTORIA.md, «La noche del Borrón»). Dos viñetas
 * y, enseguida, el niño se planta delante del Gran Borrón: Uni le pide una
 * chispa, resuelve la cuenta, la chispa le da… y el Borrón se la come y
 * crece. Un Rayo, lo mismo. Entonces lo borra todo, la abuela Tecla le
 * rescata y le dice que ha acertado, pero que hace falta entrenar. Es una
 * derrota de guion: no cuenta para el dominio, no quita nada y fallar solo
 * da una pista. Se puede saltar entero y solo sale una vez.
 */
export class PrologueScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private panel: Phaser.GameObjects.Container | undefined;
  private grey: Phaser.FX.ColorMatrix | undefined;
  private borron: Phaser.GameObjects.Image | undefined;
  private hero: Phaser.GameObjects.Image | undefined;
  private uni: Phaser.GameObjects.Image | undefined;
  private bossBar: HTMLElement | undefined;
  private exercisePanel: ExercisePanel | undefined;
  private borronScale = BORRON_SCALE;
  private eating: Phaser.Time.TimerEvent | undefined;
  private finished = false;

  constructor() {
    super('prologue');
  }

  create(): void {
    this.progress = loadProgress();
    this.finished = false;
    this.borronScale = BORRON_SCALE;
    applySettings(this.progress.settings);
    document.getElementById('ui')?.replaceChildren();
    ensureFxTextures(this);
    playMusic('story');
    this.grey = this.cameras.main.postFX?.addColorMatrix();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.bossBar?.remove();
      this.bossBar = undefined;
      this.exercisePanel?.destroy();
      this.exercisePanel = undefined;
    });
    this.showPanel((panel) => this.kalku(panel));
    void this.play();
  }

  /** El guion entero. Si se toca «Saltar» en cualquier globo, se acaba ahí. */
  private async play(): Promise<void> {
    if (!(await this.say('prologue', (i) => i === 1 && this.showPanel((panel) => this.borronArrives(panel))))) return;
    this.showPanel((panel) => this.duel(panel));
    playMusic('boss');
    const [first, second] = coldOpenStrikes(this.progress.grade, this.progress.band);
    const exercises = [first, second].map((s) => generateExercise(s.skill, createRng(randomSeed()))) as [Exercise, Exercise];
    // El panel de la cuenta sale ya con su sitio reservado y se queda todo el duelo: nada se mueve al escribir o enviar.
    this.openExercisePanel(exercises);
    if (!(await this.say('cold-open-wake'))) return;
    await this.strike(first, exercises[0]);
    if (!(await this.say('cold-open-hit'))) return;
    await this.strike(second, exercises[1]);
    if (!(await this.say('cold-open-eaten'))) return;
    await this.eraseEverything();
    playMusic('story');
    if (!(await this.say('cold-open-rescue', (i) => this.rescueBeat(i)))) return;
    this.done();
  }

  /** Enseña una escena. Devuelve false si el niño ha saltado el prólogo. */
  private async say(id: SceneId, onLine?: (index: number) => void): Promise<boolean> {
    if (this.finished) return false;
    await playScenes([id], { skippable: true, onLine, onSkip: () => this.done() });
    return !this.finished;
  }

  private done(): void {
    if (this.finished) return;
    this.finished = true;
    applyStoryEvent({ type: 'prologueSeen' });
    void goToStory(this);
  }

  // ── Viñetas ──────────────────────────────────────────────────────────

  private showPanel(draw: (panel: Phaser.GameObjects.Container) => void): void {
    const old = this.panel;
    const panel = this.add.container(0, 0);
    this.panel = panel;
    this.grey?.reset();
    draw(panel);
    if (!old) return;
    if (reducedMotion()) old.destroy();
    else {
      panel.setAlpha(0);
      this.tweens.add({ targets: panel, alpha: 1, duration: 350 });
      this.tweens.add({ targets: old, alpha: 0, duration: 350, onComplete: () => old.destroy() });
    }
  }

  /** El pueblo con sus casas. */
  private town(panel: Phaser.GameObjects.Container, mood: 'day' | 'dusk', borronSide = false): void {
    panel.add(drawBattleBackground(this, GAME_WIDTH, GAME_HEIGHT, mood));
    const house = buildingTexture(this, { kind: 'house', width: 3, height: 2 });
    const shop = buildingTexture(this, { kind: 'shop', width: 3, height: 2 });
    panel.add([
      this.add.image(70, 150, house).setScale(2),
      this.add.image(190, 140, shop).setScale(2),
    ]);
    // En el duelo, el Borrón ocupa la derecha: ahí no hay casa (se la ha comido).
    if (!borronSide) panel.add(this.add.image(330, 150, house).setScale(2));
  }

  /** Kalku de día: criaturas contentas y números (estrellas) en el cielo. */
  private kalku(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'day');
    panel.add(this.add.circle(420, 40, 18, 0xffd84a).setStrokeStyle(3, 0xe8a020));
    CREATURES.slice(0, 4).forEach((c, i) => {
      const img = this.add.image(90 + i * 95, 222, c.sprite, 0).setScale(1.5);
      panel.add(img);
      if (!reducedMotion()) this.tweens.add({ targets: img, y: 212, duration: 300 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    for (let i = 0; i < 9; i++) {
      const star = this.add.image(40 + i * 48, 40 + (i % 3) * 18, FX_TEXTURES.star).setScale(2);
      panel.add(star);
      if (!reducedMotion()) this.tweens.add({ targets: star, y: star.y - 8, duration: 700 + i * 60, yoyo: true, repeat: -1 });
    }
  }

  /** Cae el Borrón y se traga los números. */
  private borronArrives(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'dusk');
    const borron = this.add.image(GAME_WIDTH / 2, -60, mapSpriteKey('borron')).setScale(4);
    panel.add(borron);
    sfx('door');
    if (reducedMotion()) borron.setY(80);
    else {
      this.tweens.add({ targets: borron, y: 80, duration: 900, ease: 'Bounce.easeOut' });
      this.tweens.add({ targets: borron, scaleX: 4.3, duration: 500, yoyo: true, repeat: -1, delay: 900 });
      this.cameras.main.shake(400, 0.006);
    }
    for (let i = 0; i < 10; i++) {
      const star = this.add.image(30 + i * 45, 200 - (i % 4) * 25, FX_TEXTURES.star).setScale(2);
      panel.add(star);
      if (!reducedMotion()) {
        this.tweens.add({ targets: star, x: GAME_WIDTH / 2, y: 100, scale: 0, duration: 900, delay: 900 + i * 180, ease: 'Quad.easeIn' });
      }
    }
  }

  /** El duelo: noche, el Borrón comiendo, el niño (aún a oscuras) y Uni brillando a su lado. */
  private duel(panel: Phaser.GameObjects.Container): void {
    this.town(panel, 'dusk', true);
    panel.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0a1030, 0.45).setOrigin(0));
    for (let i = 0; i < 24; i++) panel.add(this.add.rectangle((i * 83) % GAME_WIDTH, (i * 37) % 90, 2, 2, 0xffffff, 0.8));

    // El niño, de espaldas a la luz: todavía no se le ve («con tanto gris casi no te veo»).
    const glow = this.add.circle(HERO.x, HERO.y - 6, 46, 0xffe48a, 0.18);
    this.hero = this.add.image(HERO.x, HERO.y, 'hero', 0).setScale(4).setTint(0x3c4766);
    this.uni = this.add.image(UNI.x, UNI.y, mapSpriteKey('uni')).setScale(3);
    const uniGlow = this.add.circle(UNI.x, UNI.y, 18, 0xfff3b0, 0.35);
    this.borron = this.add.image(BORRON.x, BORRON.y, mapSpriteKey('borron')).setScale(this.borronScale);
    panel.add([glow, uniGlow, this.hero, this.uni, this.borron]);
    if (!reducedMotion()) {
      this.tweens.add({ targets: [this.uni, uniGlow], y: UNI.y - 8, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: uniGlow, scale: 1.3, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 });
      this.tweens.add({ targets: this.borron, y: BORRON.y - 6, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // Mientras tanto, el Borrón sigue comiéndose los números del pueblo.
      this.eating = this.time.addEvent({
        delay: 650,
        loop: true,
        callback: () => {
          if (!this.borron?.active || this.finished) return;
          const from = { x: 20 + ((this.time.now / 7) % 260), y: 150 + ((this.time.now / 13) % 40) };
          const star = this.add.image(from.x, from.y, FX_TEXTURES.star).setScale(1.5).setDepth(2);
          this.tweens.add({ targets: star, x: this.borron.x, y: this.borron.y + 10, scale: 0, duration: 800, ease: 'Quad.easeIn', onComplete: () => star.destroy() });
        },
      });
    }
    this.showBossBar();
  }

  // ── Vida del Borrón (HTML, letra clara) ─────────────────────────────

  private showBossBar(): void {
    this.bossBar?.remove();
    const bar = document.createElement('div');
    bar.className = 'cold-boss';
    bar.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'cold-boss-name';
    name.textContent = characterName('borron')[this.progress.locale];
    const track = document.createElement('span');
    track.className = 'cold-boss-track';
    const fill = document.createElement('span');
    fill.className = 'cold-boss-fill';
    track.append(fill);
    const hp = document.createElement('span');
    hp.className = 'cold-boss-hp';
    bar.append(name, track, hp);
    document.getElementById('game')?.append(bar);
    this.bossBar = bar;
    this.setBossHp(COLD_OPEN_BOSS_HP);
  }

  private setBossHp(hp: number, eating = false): void {
    const bar = this.bossBar;
    if (!bar) return;
    const fill = bar.querySelector<HTMLElement>('.cold-boss-fill');
    const label = bar.querySelector<HTMLElement>('.cold-boss-hp');
    if (fill) fill.style.width = `${(hp / COLD_OPEN_BOSS_HP) * 100}%`;
    if (label) label.textContent = `${hp} / ${COLD_OPEN_BOSS_HP}`;
    bar.classList.toggle('cold-boss-eating', eating);
  }

  // ── Las dos chispas ──────────────────────────────────────────────────

  /** Callbacks del panel: los pone la cuenta que está en pantalla. */
  private onSubmit: (answer: string) => void = () => undefined;
  private onHint: () => void = () => undefined;

  /** Crea el panel del duelo y le reserva el sitio de la cuenta más grande, sin enseñarla aún. */
  private openExercisePanel(exercises: readonly Exercise[]): void {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const panel = new ExercisePanel(ui, {
      onAction: () => undefined,
      onSubmit: (answer) => this.onSubmit(answer),
      onHint: () => this.onHint(),
      onNext: () => undefined,
      onOpenSettings: () => undefined,
    });
    panel.setLocale(this.progress.locale);
    panel.setAutoVoice(this.progress.settings.autoVoice);
    for (const exercise of exercises) panel.reserve(exercise, tr('coldOpenSpark', this.progress.locale));
    this.exercisePanel = panel;
  }

  /** Una cuenta y su chispa. Se resuelve cuando el Borrón ya se la ha comido. */
  private strike(strike: ColdOpenStrike, exercise: Exercise): Promise<void> {
    return new Promise((resolve) => {
      const panel = this.exercisePanel;
      if (this.finished || !panel) return resolve();
      let tries = 0;
      let hintLevel: 0 | Hint['level'] = 0;
      let busy = false;
      const locale = this.progress.locale;
      const fire = (): void => {
        busy = true;
        sfx('correct');
        panel.showCasting(tr('coldOpenGood', locale));
        this.time.delayedCall(450, () => this.launch(strike, resolve));
      };
      const hint = (prefix?: string): void => {
        if (busy) return;
        hintLevel = Math.min(3, hintLevel + 1) as Hint['level'];
        const text = getHint(exercise, hintLevel, locale).text;
        panel.showFeedback(prefix ? `${prefix} ${text}` : text, prefix ? 'bad' : 'info');
      };
      this.onHint = () => hint();
      this.onSubmit = (answer) => {
        if (busy) return;
        const result = checkAnswer(exercise, answer);
        if (result.status === 'invalid') return panel.showFeedback(tr('invalid', locale), 'info');
        if (result.status === 'correct') return fire();
        tries += 1;
        panel.clearAnswer();
        // Aquí no se puede fallar: a la tercera se enseña la respuesta y la chispa sale igual.
        if (tries >= MAX_TRIES) {
          busy = true;
          panel.showFeedback(`${tr('reveal', locale)} ${exercise.answer}.`, 'info');
          this.time.delayedCall(1400, () => {
            busy = false;
            fire();
          });
          return;
        }
        hint(tr('wrong', locale));
      };
      panel.showExercise(exercise, tr(strike.strong ? 'coldOpenBolt' : 'coldOpenSpark', locale));
    });
  }

  /** La chispa vuela, le da… y el Borrón se la come y crece. */
  private launch(strike: ColdOpenStrike, resolve: () => void): void {
    const borron = this.borron;
    if (!borron || this.finished) return resolve();
    const locale = this.progress.locale;
    sfx(strike.strong ? 'bolt' : 'spark');
    this.hero?.setY(HERO.y - 6);
    this.time.delayedCall(120, () => this.hero?.setY(HERO.y));
    castSpell(this, { x: HERO.x + 20, y: HERO.y - 30 }, { x: borron.x, y: borron.y }, strike.strong, () => {
      sfx('hit');
      burst(this, borron.x, borron.y, 'spark', strike.strong ? 26 : 16);
      if (!reducedMotion()) this.cameras.main.shake(strike.strong ? 300 : 180, strike.strong ? 0.012 : 0.006);
      borron.setTintFill(0xffffff);
      this.time.delayedCall(90, () => borron.clearTint());
      floatText(borron.x, borron.y - 60, `−${strike.damage}`, strike.strong ? 'big' : 'damage', GAME_WIDTH);
      this.setBossHp(COLD_OPEN_BOSS_HP - strike.damage);
      // Un momento después: ¡ÑAM! Se la come, se cura entera y se hace más grande.
      this.time.delayedCall(900, () => {
        if (this.finished) return resolve();
        sfx('enemyHit');
        banner(tr('coldOpenNom', locale), 'streak', 1300);
        this.setBossHp(COLD_OPEN_BOSS_HP, true);
        this.borronScale *= COLD_OPEN_GROWTH;
        const grow = (): void => {
          floatText(GAME_WIDTH / 2 + 20, borron.y + 50, tr('coldOpenBigger', locale), 'big', GAME_WIDTH);
          this.time.delayedCall(700, resolve);
        };
        if (reducedMotion()) {
          borron.setScale(this.borronScale);
          grow();
        } else {
          this.tweens.add({ targets: borron, scale: this.borronScale, duration: 500, ease: 'Back.easeOut', onComplete: grow });
        }
      });
    });
  }

  // ── Lo borra todo ───────────────────────────────────────────────────

  /** El Borrón coge aire y una ola gris de goma lo borra todo hasta dejar la pantalla en blanco. */
  private eraseEverything(): Promise<void> {
    return new Promise((resolve) => {
      const borron = this.borron;
      const panel = this.panel;
      if (!borron || !panel || this.finished) return resolve();
      this.bossBar?.remove();
      this.bossBar = undefined;
      this.eating?.remove();
      // La ola se lo lleva todo, también el panel: la escena se queda a pantalla completa.
      this.exercisePanel?.destroy();
      this.exercisePanel = undefined;
      // Uni se pone delante del niño.
      if (this.uni) this.tweens.add({ targets: this.uni, x: HERO.x + 34, y: HERO.y - 40, duration: 300 });
      const white = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xffffff, 0).setOrigin(0).setDepth(30);
      panel.add(white);
      if (reducedMotion()) {
        white.setFillStyle(0xffffff, 1);
        this.time.delayedCall(300, resolve);
        return;
      }
      sfx('door');
      this.tweens.add({
        targets: borron,
        scale: this.borronScale * 1.3,
        duration: 700,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.cameras.main.shake(900, 0.02);
          // La ola de goma: una cortina gris que barre de derecha a izquierda soltando virutas.
          const wave = this.add.rectangle(GAME_WIDTH, 0, GAME_WIDTH + 80, GAME_HEIGHT, 0xd9d4cf, 1).setOrigin(0).setDepth(25);
          panel.add(wave);
          const crumbs = this.time.addEvent({ delay: 70, repeat: 12, callback: () => burst(this, wave.x, 40 + ((this.time.now / 3) % 200), 'puff', 6) });
          this.tweens.add({
            targets: wave,
            x: -80,
            duration: 1100,
            ease: 'Sine.easeIn',
            onComplete: () => {
              crumbs.remove();
              this.tweens.add({ targets: white, fillAlpha: 1, duration: 500, onComplete: () => resolve() });
            },
          });
        },
      });
    });
  }

  /** El rescate: la luz del ábaco de Tecla, el Borrón huye y, al final, el pueblo gris por la mañana. */
  private rescueBeat(index: number): void {
    if (index === 0) {
      this.showPanel((panel) => {
        this.town(panel, 'dusk', true);
        panel.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0a1030, 0.45).setOrigin(0));
        const ring = this.add.circle(150, 170, 10, 0xffe48a, 0.6);
        const hero = this.add.image(HERO.x - 20, HERO.y, 'hero', 0).setScale(4).setTint(0x3c4766);
        const tecla = this.add.image(190, 190, mapSpriteKey('tecla')).setScale(4);
        const uni = this.add.image(HERO.x + 16, HERO.y - 50, mapSpriteKey('uni')).setScale(3);
        this.borron = this.add.image(BORRON.x, BORRON.y, mapSpriteKey('borron')).setScale(this.borronScale);
        panel.add([ring, hero, tecla, uni, this.borron]);
        if (reducedMotion()) return;
        sfx('levelUp');
        this.tweens.add({ targets: ring, radius: 260, alpha: 0, duration: 1100, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: this.borron, scale: BORRON_SCALE, x: BORRON.x + 30, duration: 900, ease: 'Quad.easeOut' });
      });
    } else if (index === 1 && this.borron && !reducedMotion()) {
      // «¡Volveré!»: se va volando.
      this.tweens.add({ targets: this.borron, x: GAME_WIDTH + 140, y: -80, scale: 2, duration: 1600, ease: 'Quad.easeIn', delay: 400 });
    } else if (index === 1) {
      this.borron?.setVisible(false);
    } else if (index === 4) {
      // A la mañana siguiente: el pueblo gris y las criaturas asustadas.
      this.showPanel((panel) => {
        this.town(panel, 'day');
        CREATURES.slice(0, 3).forEach((c, i) => {
          const img = this.add.image(110 + i * 130, 236, c.sprite, 0).setScale(1.5);
          panel.add(img);
          if (!reducedMotion()) this.tweens.add({ targets: img, x: img.x + 2, duration: 60, yoyo: true, repeat: -1 });
        });
        const grass = this.add.graphics();
        grass.fillStyle(0x3f8a2c);
        for (let x = 0; x < GAME_WIDTH; x += 6) grass.fillTriangle(x, 270, x + 3, 236 + ((x * 7) % 10), x + 6, 270);
        panel.add(grass);
      });
      this.grey?.grayscale(0.9);
    }
  }
}
