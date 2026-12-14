import Phaser from 'phaser';
import { currentStep } from '@kalku/content';
import { playMusic } from '../audio/sound';
import { mapSpriteKey } from '../art/textures';
import { applyStoryEvent, playScenes } from '../storyFlow';
import { drawBattleBackground } from './battleFx';
import { paintLid } from './entryArt';
import { GAME_HEIGHT, GAME_WIDTH } from './BattleScene';
import {
  applyPlacement,
  checkAnswer,
  createRng,
  generateExercise,
  getHint,
  nextPlacementSkill,
  placementResult,
  placementLength,
  placementLengthFor,
  randomSeed,
  recordPlacement,
  placementStartFor,
  startPlacement,
  type Exercise,
  type Hint,
  type PlacementAnswer,
  type PlacementState,
} from '@kalku/exercises';
import { tr } from '../i18n';
import { applyServerSkills, applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { exerciseView, sendAnswer } from '../sync';
import { ExercisePanel } from '../ui/ExercisePanel';
import { SettingsPanel } from '../ui/SettingsPanel';
import { voiceOn } from '../ownPace';

/** Intentos por ejercicio antes de enseñar la respuesta y seguir. */
const MAX_TRIES = 3;

interface Question {
  exercise: Exercise;
  seed: number;
  given: number | undefined;
  tries: number;
  hintLevel: 0 | Hint['level'];
}

/**
 * Prueba de nivel de la primera vez (#36). Se presenta como un juego, sin
 * notas ni tiempo. Fallar da la pista de siempre y no quita nada. Al
 * terminar da dominio inicial a las habilidades, sin gemas ni monedas.
 */
export class PlacementScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  /** Lo que se manda al servidor al terminar la prueba: él la repite para dar el dominio. */
  private answers: PlacementAnswer[] = [];
  private panel!: ExercisePanel;
  private state!: PlacementState;
  private question: Question | undefined;
  private busy = false;
  private finished = false;
  /** Dónde empezó la prueba (se manda al servidor para repetirla igual). */
  private start = 0;
  /** La tapa de Tecla que se va pintando (Lucía: por cuenta hecha, no por acierto). */
  private lid: Phaser.GameObjects.Graphics | undefined;

  private paintLid(painted = this.state.asked): void {
    const lid = this.lid;
    if (!lid) return;
    lid.clear();
    paintLid(lid, 240, 120, 34, painted, placementLength(this.state));
  }

  constructor() {
    super('placement');
  }

  create(): void {
    this.progress = loadProgress();
    this.answers = [];
    // Empieza cerca de su curso, con dos de calentamiento (revisión del 13 dic: 5.º sumaba hasta 20).
    this.start = placementStartFor(this.progress.grade);
    // Más corta tras el primer minuto: 6 en Brote y 8 en Aventura (debate de la entrada, 13 dic).
    this.state = startPlacement(this.start, placementLengthFor(this.progress.grade));
    this.question = undefined;
    this.busy = false;
    this.finished = false;
    applySettings(this.progress.settings);

    // Entrenamiento en el pueblo: el personaje y la abuela Tecla.
    drawBattleBackground(this, GAME_WIDTH, GAME_HEIGHT);
    this.add.image(150, 150, 'hero', 0).setScale(5);
    this.add.image(330, 140, mapSpriteKey('tecla')).setScale(5).setFlipX(true);
    // La tapa de olla de Tecla, entre los dos: cada cuenta hecha pinta un gajo de azul.
    this.lid = this.add.graphics();
    this.paintLid();
    playMusic('story');
    const inStory = currentStep(this.progress.story)?.kind === 'training';

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.panel = new ExercisePanel(ui, {
      onAction: () => undefined,
      onSubmit: (answer) => this.submit(answer),
      onHint: () => this.showNextHint(),
      onNext: () => this.leave(),
      onOpenSettings: () => this.openSettings(),
    });
    this.panel.setLocale(this.progress.locale);
    this.panel.setAutoVoice(voiceOn(this.progress));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.panel.destroy());
    if (inStory) void playScenes(['tecla-training']).then(() => this.askNext());
    else this.askNext();
  }

  private askNext(): void {
    const skill = nextPlacementSkill(this.state);
    if (!skill) return this.finish(false);
    const seed = randomSeed();
    const exercise = generateExercise(skill, createRng(seed));
    this.question = { exercise, seed, given: undefined, tries: 0, hintLevel: 0 };
    this.busy = false;
    this.presentQuestion(exercise);
  }

  private presentQuestion(exercise: Exercise): void {
    const locale = this.progress.locale;
    const total = placementLength(this.state);
    this.panel.showExercise(exercise, undefined, {
      title: tr('trainingTitle', locale),
      progressLabel: `${tr('trainingLid', locale)} · ${this.state.asked} / ${total}`,
      progress: this.state.asked / total,
      skipLabel: tr('placementSkip', locale),
      onSkip: () => {
        if (!this.busy) this.finish(true);
      },
    });
  }

  private settingsOpen = false;

  private openSettings(): void {
    const ui = document.getElementById('ui');
    if (!ui || this.settingsOpen || this.busy) return;
    this.settingsOpen = true;
    new SettingsPanel(ui, this.progress, {
      onChange: () => {
        applySettings(this.progress.settings);
        saveProgress(this.progress);
        this.panel.setLocale(this.progress.locale);
        this.panel.setAutoVoice(voiceOn(this.progress));
      },
      onClose: () => {
        this.settingsOpen = false;
        // Mismo ejercicio, con el idioma nuevo.
        if (this.question) this.presentQuestion(this.question.exercise);
      },
      onDeleted: () => {
        // Datos borrados: de vuelta a la pantalla de apodo, como un niño nuevo.
        this.settingsOpen = false;
        this.scene.start('nickname');
      },
    }, { inBattle: true });
  }

  private submit(answer: string): void {
    const q = this.question;
    if (!q || this.busy) return;
    const locale = this.progress.locale;
    const result = checkAnswer(q.exercise, answer);
    if (result.status === 'invalid') {
      this.panel.showFeedback(tr('invalid', locale), 'info');
      return;
    }
    q.given = result.value;
    if (result.status === 'correct') {
      this.panel.showFeedback(tr('correct', locale), 'good');
      // Cuenta como acierto solo sin fallos ni pistas; no hay tiempo de por medio.
      return this.record(q.tries === 0 && q.hintLevel === 0);
    }
    q.tries += 1;
    this.panel.clearAnswer();
    if (q.tries >= MAX_TRIES) {
      this.panel.showFeedback(`${tr('reveal', locale)} ${q.exercise.answer}. ${tr('trainingMiss', locale)}`, 'info');
      return this.record(false);
    }
    this.showNextHint(tr('wrong', locale));
  }

  private showNextHint(prefix?: string): void {
    const q = this.question;
    if (!q || this.busy) return;
    q.hintLevel = Math.min(3, q.hintLevel + 1) as Hint['level'];
    const hint = getHint(q.exercise, q.hintLevel, this.progress.locale).text;
    this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
  }

  private record(correct: boolean): void {
    this.busy = true;
    const q = this.question;
    if (q?.given !== undefined) {
      this.answers.push({
        skill: q.exercise.skill,
        seed: String(q.seed),
        given: q.given,
        exercise: exerciseView(q.exercise),
        helped: q.tries > 0 || q.hintLevel > 0,
        hintsUsed: q.hintLevel,
      });
    }
    this.state = recordPlacement(this.state, correct);
    this.paintLid();
    this.time.delayedCall(800, () => this.askNext());
  }

  /** `skipped`: «Ahora no», todo queda en 0. */
  private finish(skipped: boolean): void {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    if (!skipped) this.progress.profile = applyPlacement(this.progress.profile, placementResult(this.state));
    this.progress.placementDone = true;
    saveProgress(this.progress);
    if (!skipped) this.reportPlacement();
    // Si la prueba acaba antes (el nivel ya está claro), Tecla termina de pintar la tapa: siempre se entrega entera.
    this.paintLid(placementLength(this.state));
    const locale = this.progress.locale;
    if (skipped) return this.leave();
    this.panel.showResult(tr('placementDone', locale), '', tr('placementGo', locale));
  }

  /** El servidor repite la prueba con las respuestas y manda sobre el dominio inicial; sin red se queda el local. */
  private reportPlacement(): void {
    const progress = this.progress;
    void sendAnswer(progress, { kind: 'placement', answers: this.answers, start: this.start, length: placementLength(this.state) }).then((skills) => {
      if (skills) applyServerSkills(progress, skills);
    });
  }

  private leave(): void {
    // En la historia: la abuela cuenta qué toca y empieza el primer rescate.
    const outcome = applyStoryEvent({ type: 'trained' });
    if (outcome.scenes.length > 0) void playScenes(outcome.scenes).then(() => this.scene.start('world'));
    else this.scene.start('world');
  }
}
