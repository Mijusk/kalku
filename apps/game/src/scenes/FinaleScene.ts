import Phaser from 'phaser';
import { BELLS_TOTAL } from '@kalku/content';
import { checkAnswer, type Exercise } from '@kalku/exercises';
import type { MapSpriteId } from '@kalku/art';
import { playMusic, sfx } from '../audio/sound';
import { createHeroTexture, HERO_KEY, landmarkTexture, mapSpriteKey } from '../art/textures';
import { tr } from '../i18n';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { ExercisePanel } from '../ui/ExercisePanel';
import { banner, clearFx, confetti, reducedMotion } from '../ui/fx';
import { burst, drawBattleBackground, ensureFxTextures } from './battleFx';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import { playScenes } from '../storyFlow';
import { voiceOn } from '../ownPace';

/**
 * Los tres sitios donde el niño pone él mismo el Cero (debate de la Torre del Reloj, 15 dic, tema D):
 * un número con el hueco en las centenas, la hora en punto y otra hora en punto. Sin nota y sin dominio
 * (`custom`): es la parte de la historia en la que el Cero descubre que hace falta.
 */
export const ZERO_SPOTS: readonly Exercise[] = [
  {
    id: 'cero-numero',
    skill: 'time-hour',
    format: 'missing',
    operator: '+',
    a: 1025,
    b: 0,
    c: 1025,
    hidden: 'b',
    answer: 0,
    custom: true,
    difficulty: 1,
    lead: '1',
    unit: '25',
    story: { es: 'Mil veinticinco: ¿qué número falta en el hueco?', ca: 'Mil vint-i-cinc: quin número falta al forat?' },
    hint: { es: 'No hay centenas: en su sitio va el que guarda el sitio.', ca: 'No hi ha centenes: al seu lloc hi va el que guarda el lloc.' },
  },
  {
    id: 'cero-tres',
    skill: 'time-hour',
    format: 'missing',
    operator: '+',
    a: 3,
    b: 0,
    c: 3,
    hidden: 'b',
    answer: 0,
    custom: true,
    difficulty: 1,
    lead: '3:',
    unit: '0',
    figure: { kind: 'clock', hour: 3, minute: 0 },
    story: { es: 'Las tres en punto. ¿Qué número falta?', ca: 'Les tres en punt. Quin número falta?' },
    hint: { es: 'En punto no ha pasado ningún minuto.', ca: 'En punt no ha passat cap minut.' },
  },
  {
    id: 'cero-doce',
    skill: 'time-hour',
    format: 'missing',
    operator: '+',
    a: 12,
    b: 0,
    c: 12,
    hidden: 'b',
    answer: 0,
    custom: true,
    difficulty: 1,
    lead: '12:0',
    unit: '',
    figure: { kind: 'clock', hour: 12, minute: 0 },
    story: { es: 'Las doce en punto. ¿Qué número falta?', ca: 'Les dotze en punt. Quin número falta?' },
    hint: { es: 'Cero minutos: las dos cifras de los minutos son iguales.', ca: 'Zero minuts: les dues xifres dels minuts són iguals.' },
  },
];

/**
 * El final de 3.º (debate del 15 dic, temas D y E): después de la revancha con el
 * Borrón en la Torre del Reloj. El Cero se presenta, el niño le enseña tres sitios
 * donde hace falta, el Cero toca la décima campana y Tecla le nombra Trotamundos.
 * Si se cierra a medias, vuelve a salir al entrar en el mapa (`trotamundos`).
 */
export class FinaleScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private panel!: ExercisePanel;
  private zero!: Phaser.GameObjects.Image;
  private hero!: Phaser.GameObjects.Image;
  private tower!: Phaser.GameObjects.Image;
  private spot = 0;
  private tries = 0;
  private busy = false;

  constructor() {
    super('finale');
  }

  create(): void {
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    this.spot = 0;
    this.tries = 0;
    this.busy = true;
    ensureFxTextures(this);
    playMusic('story');
    clearFx();
    this.draw(BELLS_TOTAL - 1);

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.panel = new ExercisePanel(ui, {
      onAction: () => undefined,
      onSubmit: (answer) => this.submit(answer),
      onHint: () => this.showHint(),
      onNext: () => this.leave(),
      onOpenSettings: () => undefined,
    });
    this.panel.setLocale(this.progress.locale);
    this.panel.setAutoVoice(voiceOn(this.progress));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.panel.destroy());
    void this.start();
  }

  /** La torre de la Pradera al fondo, con sus campanas; el niño y el Cero delante. */
  private draw(bells: number): void {
    drawBattleBackground(this, GAME_WIDTH, GAME_HEIGHT, 'dusk');
    const floorY = GAME_HEIGHT - 70;
    this.tower = this.add.image(GAME_WIDTH / 2, floorY - 40, landmarkTexture(this, 'torre-reloj', bells)).setOrigin(0.5, 1).setDepth(10);
    // Entera, con la esfera y las campanas: tan grande como quepa (hasta ×4) sin salirse por arriba.
    this.tower.setScale(Math.min(4, Math.floor(((floorY - 40 - 16) / this.tower.height) * 2) / 2));
    createHeroTexture(this, this.progress.outfit);
    this.hero = this.add.image(GAME_WIDTH / 2 - 110, floorY, HERO_KEY, 0).setScale(5).setDepth(50);
    this.zero = this.add.image(GAME_WIDTH / 2 + 110, floorY - 10, mapSpriteKey('cero' as MapSpriteId)).setScale(5).setDepth(50);
    if (!reducedMotion()) this.tweens.add({ targets: this.zero, y: this.zero.y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private async start(): Promise<void> {
    await playScenes(['zero-meets']);
    if (!this.scene.isActive()) return;
    this.ask();
  }

  private ask(): void {
    const ex = ZERO_SPOTS[this.spot];
    if (!ex) return void this.ringTenth();
    this.tries = 0;
    this.busy = false;
    const locale = this.progress.locale;
    this.panel.showExercise(ex, undefined, {
      title: tr('finaleTitle', locale),
      progressLabel: tr('finaleAsk', locale),
      progress: this.spot / ZERO_SPOTS.length,
      // Sin nota: si no sale, Uni lo pone y se sigue (nunca se queda atascado en el final).
      skipLabel: tr('finaleSkip', locale),
      onSkip: () => {
        if (this.busy) return;
        this.busy = true;
        this.panel.showFeedback(`${tr('reveal', locale)} 0.`, 'info');
        this.time.delayedCall(1500, () => this.found());
      },
    });
  }

  /** Solo para desarrollo (`src/dev`): pone el cero que falta. */
  devSolve(): void {
    const ex = ZERO_SPOTS[this.spot];
    if (ex && !this.busy) this.submit(String(ex.answer));
  }

  private submit(answer: string): void {
    const ex = ZERO_SPOTS[this.spot];
    if (!ex || this.busy) return;
    const locale = this.progress.locale;
    const result = checkAnswer(ex, answer);
    if (result.status === 'invalid') {
      this.panel.showFeedback(tr('invalid', locale), 'info');
      return;
    }
    if (result.status === 'wrong') {
      // Sin nota: tras dos intentos, Uni lo dice y se pasa al siguiente sitio igual.
      this.tries += 1;
      sfx('wrong');
      this.panel.clearAnswer();
      if (this.tries >= 2) {
        this.panel.showFeedback(`${tr('reveal', locale)} 0.`, 'info');
        this.busy = true;
        this.time.delayedCall(1800, () => this.found());
        return;
      }
      this.showHint(tr('wrong', locale));
      return;
    }
    this.busy = true;
    sfx('correct');
    this.panel.showCasting(tr('finaleFound', locale));
    this.time.delayedCall(900, () => this.found());
  }

  /** El Cero se pone en su sitio: da un saltito y suelta chispas. */
  private found(): void {
    if (!this.scene.isActive()) return;
    burst(this, this.zero.x, this.zero.y - 20, 'spark', 14);
    if (!reducedMotion()) this.tweens.add({ targets: this.zero, scale: 6, duration: 180, yoyo: true });
    this.spot += 1;
    this.time.delayedCall(700, () => this.ask());
  }

  private showHint(prefix?: string): void {
    const ex = ZERO_SPOTS[this.spot];
    if (!ex?.hint || this.busy) return;
    const hint = ex.hint[this.progress.locale];
    this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
  }

  /** El Cero pide perdón, sube y toca la décima campana: la torre se dibuja con las diez. */
  private async ringTenth(): Promise<void> {
    this.busy = true;
    this.panel.showCasting(tr('finaleFound', this.progress.locale));
    await playScenes(['zero-place']);
    if (!this.scene.isActive()) return;
    const still = reducedMotion();
    if (!still) {
      await new Promise<void>((resolve) =>
        this.tweens.add({ targets: this.zero, x: this.tower.x, y: this.tower.y - this.tower.displayHeight * 0.7, scale: 3, duration: 1200, ease: 'Sine.easeInOut', onComplete: () => resolve() }),
      );
    }
    this.tower.setTexture(landmarkTexture(this, 'torre-reloj', BELLS_TOTAL));
    sfx('bells');
    confetti(140);
    burst(this, this.tower.x, this.tower.y - this.tower.displayHeight * 0.7, 'star', 40);
    banner(tr('finaleBell', this.progress.locale), 'win', 3200);
    await new Promise<void>((resolve) => this.time.delayedCall(still ? 1200 : 3000, resolve));
    if (!this.scene.isActive()) return;
    await playScenes(['trotamundos']);
    if (!this.scene.isActive()) return;
    this.progress = loadProgress();
    this.progress.trotamundos = true;
    saveProgress(this.progress);
    sfx('levelUp');
    confetti(80);
    const locale = this.progress.locale;
    this.panel.showResult(tr('finaleNamed', locale), tr('finaleNamedDetail', locale), tr('savedMore', locale));
  }

  private leave(): void {
    this.scene.start('world');
  }
}
