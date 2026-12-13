import Phaser from 'phaser';
import { characterName, easierSkill, extraHearts, getCastle, getFurniture, heartPieces, HOME, maxHearts, outfitPieces, type CastleDefinition, type Outfit, type SceneId } from '@kalku/content';
import { TILE_PX, type MapSpriteId } from '@kalku/art';
import {
  applyAnswer,
  checkAnswer,
  createRng,
  currentSkill,
  generateExercise,
  getHint,
  levelForXp,
  pickSkill,
  randomSeed,
  xpForAnswer,
  type Exercise,
  type Hint,
  type Slot,
} from '@kalku/exercises';
import { playMusic, sfx } from '../audio/sound';
import { characterTexture, createHeroTexture, furnitureTexture, HERO_KEY, HOME_MARK_TEXTURE, mapSpriteKey, roomTexture } from '../art/textures';
import { tr, trf } from '../i18n';
import { applyServerSkills, applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { exerciseView, sendAnswer } from '../sync';
import { ExercisePanel } from '../ui/ExercisePanel';
import { banner, clearFx, confetti, reducedMotion } from '../ui/fx';
import { showLevelUp } from '../ui/LevelUp';
import { burst, drawBattleBackground, ensureFxTextures } from './battleFx';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import { playScenes } from '../storyFlow';
import type { EncounterData } from '../worldState';
import { voiceOn } from '../ownPace';

/**
 * Con `doorman`, la cura es la del portero de un castillo antes del duelo con
 * el Guardián (acta del Guardián, 10 dic, tema 2): la misma cuenta y la misma
 * animación que Olivia, y al acabar empieza el duelo (`battle`), después de los
 * diálogos del trono (`scenes`). No se puede salir curado sin entrar al trono.
 */
export interface RestSceneData {
  doorman?: { castle: string; battle: EncounterData; scenes: readonly SceneId[] };
}

/** Intentos antes de enseñar la respuesta y poner otra cuenta (no se pierde nada). */
const MAX_TRIES = 3;
const WALL_ROWS = 2;
const SCALE = 2.5;
const NURSE_KEY = 'nurse-olivia';

/**
 * Olivia, la enfermera de la casa del corazón: un personaje propio, hecho con
 * las mismas piezas que el del niño (pelo largo, ropa verde y diadema).
 */
const NURSE_OUTFIT: Outfit = {
  back: 'sin-capa',
  body: 'piel-3',
  hair: 'pelo-largo',
  clothes: 'ropa-verde',
  accessory: 'nada',
  hat: 'diadema-estrella',
};

/**
 * La casa del corazón (hay una en cada región, con un corazón en el tejado):
 * se llega andando, la enfermera pide una cuenta y, al acertarla, cura todos
 * los corazones con una animación. Fallar da pista y otra oportunidad; tras
 * tres intentos se enseña la respuesta y sale otra, sin perder nada.
 *
 * También la usa el portero del castillo antes del Guardián (`RestSceneData`).
 */
export class RestScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private panel!: ExercisePanel;
  private hero!: Phaser.GameObjects.Image;
  private nurse!: Phaser.GameObjects.Image;
  private heartsBox: HTMLElement | undefined;
  private exercise: Exercise | undefined;
  private slot: Slot = 'current';
  private seed = 0;
  private tries = 0;
  private hintLevel: 0 | Hint['level'] = 0;
  private busy = false;
  private max = 6;
  /** El portero del castillo y el duelo que empieza después (sin dato, la casa de Olivia). */
  private doorman: { castle: CastleDefinition; battle: EncounterData; scenes: readonly SceneId[] } | undefined;

  constructor() {
    super('rest');
  }

  create(data: RestSceneData = {}): void {
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    this.busy = false;
    this.max = maxHearts(this.progress.band, extraHearts(heartPieces(this.progress.roomsDone)));
    const castle = data.doorman ? getCastle(data.doorman.castle) : undefined;
    this.doorman = castle && data.doorman ? { castle, battle: data.doorman.battle, scenes: data.doorman.scenes } : undefined;
    ensureFxTextures(this);
    playMusic(this.doorman ? 'story' : 'world');
    clearFx();
    if (this.doorman) this.drawDoor(this.doorman.castle);
    else this.drawRoom();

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
    this.heartsBox = document.createElement('div');
    this.heartsBox.className = 'world-hearts rest-hearts';
    // Un div solo puede llevar aria-label con un rol: se lee como una imagen («♥ 2 de 7»).
    this.heartsBox.setAttribute('role', 'img');
    ui.append(this.heartsBox);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.panel.destroy();
      this.heartsBox?.remove();
    });
    this.drawHearts(this.left());
    // Con todos los corazones el portero no pide nada (el castillo ya lo mira antes): directo al duelo.
    if (this.doorman && this.left() >= this.max) return void this.startDuel();
    if (this.left() >= this.max) {
      const locale = this.progress.locale;
      this.panel.showResult(tr('restTitle', locale), tr('restFull', locale), tr('restEnter', locale));
      return;
    }
    this.ask();
  }

  /** Una sala con una cama al fondo, la enfermera y el niño. */
  private drawRoom(): void {
    this.cameras.main.setBackgroundColor('#3a2a1c');
    const cell = TILE_PX * SCALE;
    const originX = Math.round((GAME_WIDTH - HOME.width * cell) / 2);
    const originY = Math.round((GAME_HEIGHT - (HOME.height + WALL_ROWS) * cell) / 2);
    this.add.image(originX, originY, roomTexture(this, HOME.width, HOME.height, WALL_ROWS)).setOrigin(0).setScale(SCALE);
    const bed = getFurniture('cama');
    if (bed) {
      this.add
        .image(originX + 7 * cell, originY + (WALL_ROWS + 1) * cell, furnitureTexture(this, bed))
        .setOrigin(0, 1)
        .setScale(SCALE);
    }
    const floorY = originY + (WALL_ROWS + 2.6) * cell;
    const nurseArt = outfitPieces(NURSE_OUTFIT).map((p) => p.art);
    this.nurse = this.add.image(GAME_WIDTH / 2 + 70, floorY, characterTexture(this, NURSE_KEY, nurseArt)).setScale(5).setDepth(50);
    createHeroTexture(this, this.progress.outfit);
    this.hero = this.add.image(GAME_WIDTH / 2 - 90, floorY, HERO_KEY, 0).setScale(5).setDepth(50);
    // Un corazón flotando sobre la enfermera: aquí te curan.
    const mark = this.add.image(this.nurse.x, this.nurse.y - 55, HOME_MARK_TEXTURE).setScale(3).setDepth(51);
    if (!reducedMotion()) this.tweens.add({ targets: mark, y: mark.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** La puerta del salón del trono, con el portero del castillo y el niño. */
  private drawDoor(castle: CastleDefinition): void {
    drawBattleBackground(this, GAME_WIDTH, GAME_HEIGHT, 'cave');
    const floorY = GAME_HEIGHT - 70;
    this.nurse = this.add.image(GAME_WIDTH / 2 + 70, floorY, mapSpriteKey(castle.doorman as MapSpriteId)).setScale(4).setDepth(50);
    createHeroTexture(this, this.progress.outfit);
    this.hero = this.add.image(GAME_WIDTH / 2 - 90, floorY, HERO_KEY, 0).setScale(5).setDepth(50);
    const mark = this.add.image(this.nurse.x, this.nurse.y - 55, HOME_MARK_TEXTURE).setScale(3).setDepth(51);
    if (!reducedMotion()) this.tweens.add({ targets: mark, y: mark.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Corazones que tiene ahora (`null` en la partida = llenos). */
  private left(): number {
    return Math.min(this.max, this.progress.hearts ?? this.max);
  }

  private drawHearts(shown: number): void {
    if (!this.heartsBox) return;
    this.heartsBox.setAttribute('aria-label', trf('restProgress', this.progress.locale, { n: shown, max: this.max }));
    this.heartsBox.innerHTML = Array.from({ length: this.max }, (_, i) => `<span class="heart${i < shown ? '' : ' heart-lost'}" aria-hidden="true">♥</span>`).join('');
  }

  private ask(): void {
    // Red de corazones: Olivia pide una cuenta fácil (la habilidad anterior a la
    // suya), para que curarse nunca sea otro muro. El portero de un castillo
    // sigue pidiendo una de su nivel, con la mezcla de los combates.
    this.seed = randomSeed();
    if (this.doorman) {
      const pick = pickSkill(this.progress.profile, createRng(randomSeed()));
      this.slot = pick.slot;
      this.exercise = generateExercise(pick.skill, createRng(this.seed));
    } else {
      const skill = easierSkill(this.progress.profile, currentSkill(this.progress.profile));
      this.slot = 'review';
      this.exercise = generateExercise(skill, createRng(this.seed));
    }
    this.tries = 0;
    this.hintLevel = 0;
    this.busy = false;
    const locale = this.progress.locale;
    const doorman = this.doorman;
    this.panel.showExercise(this.exercise, undefined, {
      title: doorman ? doorman.castle.name[locale] : tr('restTitle', locale),
      progressLabel: doorman ? trf('doormanAsk', locale, { name: characterName(doorman.castle.doorman)[locale] }) : tr('restAsk', locale),
      progress: this.left() / this.max,
      skipLabel: tr(doorman ? 'back' : 'restLeave', locale),
      onSkip: () => this.leave(),
    });
  }

  /** Solo para desarrollo (`src/dev`): resuelve la cuenta que hay en pantalla. */
  devSolve(): void {
    if (this.exercise && !this.busy) this.submit(String(this.exercise.answer));
  }

  private submit(answer: string): void {
    const ex = this.exercise;
    if (!ex || this.busy) return;
    const locale = this.progress.locale;
    const result = checkAnswer(ex, answer);
    if (result.status === 'invalid') {
      this.panel.showFeedback(tr('invalid', locale), 'info');
      return;
    }
    if (result.status === 'correct') return this.heal(ex, result.value);
    this.tries += 1;
    sfx('wrong');
    this.panel.clearAnswer();
    if (this.tries >= MAX_TRIES) {
      this.record(ex, false, result.value);
      this.panel.showFeedback(`${tr('reveal', locale)} ${ex.answer}. ${tr('restAnother', locale)}`, 'info');
      this.busy = true;
      this.time.delayedCall(2200, () => this.ask());
      return;
    }
    this.showHint(tr('wrong', locale));
  }

  private showHint(prefix?: string): void {
    const ex = this.exercise;
    if (!ex || this.busy) return;
    this.hintLevel = Math.min(3, this.hintLevel + 1) as Hint['level'];
    const hint = getHint(ex, this.hintLevel, this.progress.locale).text;
    this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
  }

  /** Guarda el intento en el dominio y lo manda al servidor, como en los combates. */
  private record(ex: Exercise, correct: boolean, given: number | undefined): void {
    const helped = this.tries > 0 || this.hintLevel > 0;
    this.progress.profile = applyAnswer(this.progress.profile, ex.skill, { correct, helped, slot: this.slot });
    saveProgress(this.progress);
    if (given === undefined) return;
    const progress = this.progress;
    void sendAnswer(progress, {
      kind: 'answer',
      skill: ex.skill,
      seed: String(this.seed),
      given,
      exercise: exerciseView(ex),
      helped,
      slot: this.slot,
      hintsUsed: this.hintLevel,
    }).then((skills) => {
      if (skills) applyServerSkills(progress, skills);
    });
  }

  /** Acierto: la enfermera le cura todos los corazones, uno a uno, con una animación. */
  private heal(ex: Exercise, given: number | undefined): void {
    this.busy = true;
    const locale = this.progress.locale;
    const helped = this.tries > 0 || this.hintLevel > 0;
    const from = this.left();
    const before = levelForXp(this.progress.xp);
    this.progress.xp += xpForAnswer({ correct: true, difficulty: ex.difficulty, helped });
    // El portero cura justo al empezar el duelo (`startDuel`): no se sale del castillo curado sin entrar al trono.
    if (!this.doorman) this.progress.hearts = null;
    this.record(ex, true, given);
    if (levelForXp(this.progress.xp) > before) {
      const ui = document.getElementById('ui');
      if (ui) showLevelUp(ui, levelForXp(this.progress.xp), locale, voiceOn(this.progress));
    }
    sfx('correct');
    this.panel.showCasting(tr('correct', locale));

    const missing = this.max - from;
    const still = reducedMotion();
    const step = still ? 120 : 380;
    for (let i = 0; i < missing; i++) {
      this.time.delayedCall(400 + i * step, () => {
        sfx('tap');
        this.drawHearts(from + i + 1);
        if (still) return;
        // Un corazón sale de la enfermera y vuela hasta el niño.
        const heart = this.add.image(this.nurse.x, this.nurse.y - 40, HOME_MARK_TEXTURE).setScale(3).setDepth(60);
        this.tweens.add({
          targets: heart,
          x: this.hero.x,
          y: this.hero.y - 30,
          scale: 4.5,
          duration: 420,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            burst(this, this.hero.x, this.hero.y - 30, 'spark', 8);
            heart.destroy();
          },
        });
      });
    }
    this.time.delayedCall(400 + missing * step + 300, () => {
      sfx('quest');
      if (!still) {
        confetti(40);
        this.tweens.add({ targets: this.hero, y: this.hero.y - 16, duration: 160, yoyo: true, repeat: 1 });
      }
      if (this.doorman) {
        banner(tr('doormanReady', locale), 'win', 1800);
        this.time.delayedCall(still ? 600 : 1400, () => void this.startDuel());
        return;
      }
      banner(tr('heartsRested', locale), 'win', 1800);
      this.panel.showResult(tr('heartsRested', locale), tr('restDone', locale), tr('restEnter', locale));
    });
  }

  /** Tras el portero: todos los corazones, los diálogos del trono (la primera vez) y el duelo con el Guardián. */
  private async startDuel(): Promise<void> {
    const doorman = this.doorman;
    if (!doorman || !this.scene.isActive()) return;
    this.progress.hearts = null;
    saveProgress(this.progress);
    if (doorman.scenes.length > 0) await playScenes(doorman.scenes);
    if (!this.scene.isActive()) return;
    this.scene.start('battle', doorman.battle);
  }

  private leave(): void {
    if (this.doorman) this.scene.start('castle', { castle: this.doorman.castle.id, back: true });
    else this.scene.start('world');
  }
}
