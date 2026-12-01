import Phaser from 'phaser';
import {
  applyAnswer,
  builtValue,
  canPlace,
  createPuzzle,
  createRng,
  formatExercise,
  getHint,
  isSolved,
  levelForXp,
  nextPiece,
  pickSkill,
  randomSeed,
  riverTarget,
  scaleTilt,
  scoreAnswer,
  solution,
  xpForAnswer,
  type Hint,
  type PiecePuzzle,
  type Puzzle,
  type PuzzleFamily,
  type RiverPuzzle,
  type SkillId,
  type Slot,
} from '@kalku/exercises';
import { extraHearts, getRoom, HEART_PIECES, heartPieces, piecesTowardNext, ROOM_STEPS, type RoomDefinition } from '@kalku/content';
import { playMusic, sfx } from '../audio/sound';
import { createHeroTexture, HERO_KEY, mapSpriteKey } from '../art/textures';
import { tr, trf } from '../i18n';
import { addAnswerCoins } from '../items';
import { applyMissionEvent } from '../missions';
import { applyServerSkills, applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { exerciseView, sendAnswer } from '../sync';
import { CanvasTags, type CanvasTag } from '../ui/canvasTags';
import { banner, clearFx, confetti, reducedMotion } from '../ui/fx';
import { showLevelUp } from '../ui/LevelUp';
import { PuzzlePanel, type PieceButton } from '../ui/PuzzlePanel';
import { burst, drawBattleBackground, ensureFxTextures } from './battleFx';
import { GAME_HEIGHT as H, GAME_WIDTH as W } from './BattleScene';

/** Qué puzle lanzar. Sin familia, sale la que mejor le va a la cuenta que toca. */
export interface PuzzleSceneData {
  family?: PuzzleFamily;
  twist?: boolean;
  /** Habilidad fija (panel de desarrollo). Sin ella, la que toca según su nivel (`pickSkill`). */
  skill?: SkillId;
  /** Sala de una idea (#118): tres puzles seguidos (con ayuda, normal y con giro) y un trocito de corazón. */
  room?: string;
}

/** Intentos con «¡Listo!» o «¡Aquí!» antes de enseñar cómo se hace (no se pierde nada). */
const MAX_TRIES = 3;

const K = 0x1b2a1f;

/** Colores de las pesas: los mismos en el dibujo y en los botones. */
const WEIGHT_COLOR: Readonly<Record<number, number>> = { 10: 0xf4c542, 5: 0xc9d1d9, 4: 0x8fd3ff, 3: 0xff8fa3, 2: 0xc39bff, 1: 0x9be36b };
/** Ancho y alto de cada pesa en el platillo. */
const WEIGHT_SIZE: Readonly<Record<number, readonly [number, number]>> = {
  10: [28, 18],
  5: [22, 15],
  4: [20, 14],
  3: [18, 13],
  2: [16, 12],
  1: [13, 11],
};
/** Medio ancho de los platillos de la balanza. */
const PAN = 50;
const PLANK = 0xd69a55;
const PLANK_OLD = 0xa0703f;
const BAR = 0xf4c542;
const CUBE = 0x9be36b;
const LOADED = 0x8aa0b4;

// Puente: el hueco va de GAP_L a GAP_R y los tablones se apoyan en DECK_Y.
const GAP_L = 60;
const GAP_R = 420;
const DECK_Y = 158;
const DECK_H = 14;
// Balanza: eje y brazo.
const PIVOT_X = 240;
const PIVOT_Y = 84;
const ARM = 140;
const TILT = 0.16;
// Río: piedras del 0 al final entre LINE_L y LINE_R.
const LINE_L = 40;
const LINE_R = 440;
const STONE_Y = 200;
// Vagoneta.
const CART_X = 160;
const CART_W = 160;

const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

/**
 * Puzles de números (#117): el puente de tablones, la balanza, las piedras
 * del río y la vagoneta de la mina. El dibujo va en el canvas, los números y
 * los botones en HTML. La cuenta sale de `pickSkill` y `generateExercise` con
 * semilla, así que el servidor la corrige igual que en un combate. Sin reloj,
 * empezar de nuevo es gratis y nunca se queda bloqueado: si se atasca, Uni
 * ayuda y al final enseña cómo se hace. Un puzle resuelto suma dominio como un
 * acierto con ayuda; fallar no resta nada (solo se envían los aciertos).
 */
export class PuzzleScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private panel!: PuzzlePanel;
  private tags!: CanvasTags;
  private puzzle!: Puzzle;
  private slot: Slot = 'current';
  private family: PuzzleFamily | undefined;
  private twist = false;
  private skill: SkillId | undefined;
  private room: RoomDefinition | undefined;
  /** En una sala: qué puzle va (0, 1 o 2). */
  private step = 0;
  /** Piezas puestas, en orden (tablones, pesas, barras y cubos). */
  private placed: number[] = [];
  /** Río: piedras por las que ha pasado la rana (la última es donde está). */
  private path: number[] = [];
  private tries = 0;
  private hintLevel: 0 | Hint['level'] = 0;
  private busy = false;
  private draw!: Phaser.GameObjects.Graphics;
  private hero: Phaser.GameObjects.Image | undefined;
  private frog: Phaser.GameObjects.Image | undefined;
  private uni: Phaser.GameObjects.Image | undefined;
  private readonly beam = { angle: 0 };

  constructor() {
    super('puzzle');
  }

  init(data: PuzzleSceneData = {}): void {
    this.family = data.family;
    this.twist = data.twist ?? false;
    this.skill = data.skill;
    this.room = data.room === undefined ? undefined : getRoom(data.room);
    this.step = 0;
  }

  create(): void {
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    ensureFxTextures(this);
    if (!this.textures.exists(HERO_KEY)) createHeroTexture(this, this.progress.outfit);
    playMusic('story');
    clearFx();

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.panel = new PuzzlePanel(ui, {
      onPiece: (value) => this.onPiece(value),
      onUndo: () => this.undo(),
      onReset: () => this.reset(),
      onHint: () => this.showHint(),
      onConfirm: () => this.confirm(),
      onExit: () => this.leave(),
    });
    this.panel.setLocale(this.progress.locale);
    this.tags = new CanvasTags(W);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.panel.destroy();
      this.tags.destroy();
    });
    this.newPuzzle();
  }

  override update(): void {
    this.tags.layout();
  }

  /** Solo para desarrollo (`src/dev`): resuelve el puzle que hay en pantalla. */
  devSolve(): void {
    if (this.busy) return;
    const p = this.puzzle;
    if (p.family === 'river') {
      this.path = stonesBetween(p.start, riverTarget(p));
      this.placeFrog();
      this.render();
      this.solved(riverTarget(p));
      return;
    }
    this.placed = solution(p.answer, p.pieces);
    this.render();
    this.solved(p.answer);
  }

  // ---------------------------------------------------------------- puzle nuevo

  private newPuzzle(): void {
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.children.removeAll(true);
    this.tags.set([]);

    const pick = this.skill ? { skill: this.skill, slot: 'current' as const } : pickSkill(this.progress.profile, createRng(randomSeed()));
    this.slot = pick.slot;
    // En una sala, la familia y el giro los pone el paso; si la cuenta no encaja, sale la familia que le va.
    const family = this.room ? this.room.steps[this.step] : this.family;
    const twist = this.room ? this.step === ROOM_STEPS - 1 : this.twist;
    this.puzzle = createPuzzle(pick.skill, createRng(randomSeed()), { ...(family ? { family } : {}), twist });
    const p = this.puzzle;
    this.placed = [];
    this.path = p.family === 'river' ? [p.start] : [];
    this.tries = 0;
    this.hintLevel = 0;
    this.busy = false;
    this.beam.angle = 0;
    this.frog = undefined;

    switch (p.family) {
      case 'bridge':
        this.drawBridgeBack();
        break;
      case 'scale':
        this.drawScaleBack();
        break;
      case 'river':
        this.drawRiverBack(p);
        break;
      case 'cart':
        this.drawCartBack(p);
        break;
    }
    this.draw = this.add.graphics();
    if (p.family === 'river') {
      this.frog = this.add.image(stoneX(p, p.start), STONE_Y + 2, mapSpriteKey('frog')).setOrigin(0.5, 0.85).setScale(2).setDepth(5);
    }
    this.uni = this.add.image(0, 0, mapSpriteKey('uni')).setScale(2).setDepth(6).setVisible(false);

    const locale = this.progress.locale;
    this.panel.lock(false);
    this.panel.show({
      title: this.room ? this.room.name[locale] : tr(TITLE[p.family], locale),
      ...(this.room ? { step: { label: trf('roomStep', locale, { n: this.step + 1, total: ROOM_STEPS }), progress: this.step / ROOM_STEPS } } : {}),
      how: this.introText(),
      equation: formatExercise(p.exercise, '▢', this.progress.locale),
      pieces: this.pieceButtons(),
      ...(this.confirmLabel() ? { confirm: this.confirmLabel() } : {}),
      exitLabel: tr('backToMap', this.progress.locale),
    });
    this.render();
  }

  /** Lo primero que se lee: en una sala, la idea y la ayuda de Uni (1.º) o el aviso del giro (3.º). */
  private introText(): string {
    const room = this.room;
    const locale = this.progress.locale;
    if (!room) return this.howText();
    if (this.step === 0) {
      // El primero, con ayuda: la primera pista ya está dicha y la siguiente es Uni poniendo una pieza.
      this.hintLevel = 1;
      return `${room.idea[locale]} ${tr('roomAssisted', locale)} ${getHint(this.puzzle.exercise, 1, locale).text}`;
    }
    if (this.step === ROOM_STEPS - 1) return `${tr('roomTwist', locale)} ${this.howText()}`;
    return this.howText();
  }

  private howText(): string {
    const p = this.puzzle;
    const locale = this.progress.locale;
    let how: string;
    if (p.family === 'river') how = tr('puzzleRiverHow', locale);
    else if (p.family === 'bridge') how = tr('puzzleBridgeHow', locale);
    else if (p.family === 'scale') how = tr('puzzleScaleHow', locale);
    else how = tr(p.mode === 'build' ? 'puzzleCartBuild' : 'puzzleCartFill', locale);
    if (p.family === 'river' && p.labels === 'fives') how += ` ${tr('puzzleRiverFives', locale)}`;
    if (p.family !== 'river' && p.limit !== undefined) how += ` ${p.limit === 1 ? tr('puzzleLimitOne', locale) : trf('puzzleLimit', locale, { n: p.limit })}`;
    return how;
  }

  private confirmLabel(): string | undefined {
    const p = this.puzzle;
    if (p.family === 'river') return tr('puzzleHere', this.progress.locale);
    if (p.family === 'cart' && p.mode === 'build') return tr('puzzleReady', this.progress.locale);
    return undefined;
  }

  private pieceButtons(): PieceButton[] {
    const p = this.puzzle;
    const locale = this.progress.locale;
    if (p.family === 'river') {
      return [
        { value: -1, label: '← 1', aria: tr('puzzleHopBack', locale) },
        { value: 1, label: '1 →', aria: tr('puzzleHopForward', locale) },
      ];
    }
    if (p.family === 'cart') {
      return p.pieces.map((v) =>
        v === 10
          ? { value: 10, label: tr('puzzleBar', locale), aria: tr('puzzleBar', locale), swatch: { color: css(BAR), width: 30 } }
          : { value: v, label: tr('puzzleCube', locale), aria: tr('puzzleCube', locale), swatch: { color: css(CUBE), width: 8 } },
      );
    }
    const biggest = Math.max(...p.pieces);
    return p.pieces.map((v) => ({
      value: v,
      label: String(v),
      aria: trf(p.family === 'bridge' ? 'puzzlePlank' : 'puzzleWeight', locale, { n: v }),
      swatch:
        p.family === 'bridge'
          ? { color: css(PLANK), width: Math.max(4, Math.round((30 * v) / biggest)) }
          : { color: css(WEIGHT_COLOR[v] ?? 0xffffff), width: WEIGHT_SIZE[v]?.[0] ?? 10 },
    }));
  }

  // ---------------------------------------------------------------- acciones

  private onPiece(value: number): void {
    if (this.busy) return;
    const p = this.puzzle;
    const locale = this.progress.locale;
    if (p.family === 'river') return this.hop(value);
    if (p.limit !== undefined && this.placed.length >= p.limit) return this.panel.say(tr('puzzleNoMore', locale), 'bad');
    if (p.family === 'cart' && p.mode === 'build' && value === 10 && this.placed.filter((v) => v === 10).length >= 10) {
      return this.panel.say(tr('puzzleCartFull', locale), 'bad');
    }
    if (!canPlace(p, this.placed, value)) {
      this.panel.say(tr('puzzleNoFit', locale), 'bad');
      this.shake();
      return;
    }
    this.placed.push(value);
    sfx('step');
    this.regroup();
    this.render();
    this.checkAuto();
  }

  /** Vagoneta: 10 cubos se cambian solos por una barra (así se ve qué es «llevar»). */
  private regroup(): void {
    const p = this.puzzle;
    if (p.family !== 'cart' || p.mode !== 'build') return;
    if (this.placed.filter((v) => v === 1).length < 10) return;
    let removed = 0;
    this.placed = this.placed.filter((v) => (v === 1 && removed < 10 ? (removed++, false) : true));
    this.placed.push(10);
    this.panel.say(tr('puzzleRegroup', this.progress.locale), 'good');
    sfx('spark');
    if (!reducedMotion()) burst(this, CART_X + 120, 170, 'star', 12);
  }

  private hop(step: number): void {
    const p = this.puzzle as RiverPuzzle;
    const at = this.frogAt();
    const to = at + step;
    if (to < 0 || to > p.length) return this.shake();
    // Volver a la piedra de antes deshace el salto (no dibuja un arco de ida y vuelta).
    if (this.path.length > 1 && this.path[this.path.length - 2] === to) this.path.pop();
    else this.path.push(to);
    sfx('step');
    this.placeFrog(at);
    this.render();
  }

  private undo(): void {
    if (this.busy) return;
    if (this.puzzle.family === 'river') {
      if (this.path.length <= 1) return;
      const at = this.frogAt();
      this.path.pop();
      this.placeFrog(at);
    } else {
      this.placed.pop();
    }
    this.render();
  }

  private reset(): void {
    if (this.busy) return;
    const p = this.puzzle;
    if (p.family === 'river') {
      const at = this.frogAt();
      this.path = [p.start];
      this.placeFrog(at);
    } else {
      this.placed = [];
    }
    this.panel.say(this.howText(), 'info');
    this.render();
  }

  /** «¡Listo!» (vagoneta) o «¡Aquí!» (río). */
  private confirm(): void {
    if (this.busy) return;
    const p = this.puzzle;
    const locale = this.progress.locale;
    const given = p.family === 'river' ? this.frogAt() : builtValue(this.placed);
    if (isSolved(p, given)) return this.solved(given);
    this.tries += 1;
    sfx('wrong');
    if (this.tries >= MAX_TRIES) return this.reveal();
    let why: string;
    if (p.family === 'river') {
      why = tr('puzzleRiverWrong', locale);
      const at = this.frogAt();
      this.path = [p.start];
      this.placeFrog(at);
      this.render();
    } else {
      why = tr(given < p.answer ? 'puzzleTooLight' : 'puzzleTooHeavy', locale);
    }
    this.showHint(why);
  }

  /** El puente, la balanza y la vagoneta con el total a la vista se resuelven solos al completarlos. */
  private checkAuto(): void {
    const p = this.puzzle;
    if (p.family === 'river' || (p.family === 'cart' && p.mode === 'build')) return;
    const built = builtValue(this.placed);
    if (isSolved(p, built)) this.solved(built);
  }

  // ---------------------------------------------------------------- pistas

  /** Pista 1: una frase. Pista 2: Uni pone (o quita) una pieza. Pista 3: enseña cómo se hace y sale otro. */
  private showHint(prefix?: string): void {
    if (this.busy) return;
    const p = this.puzzle;
    const locale = this.progress.locale;
    this.hintLevel = Math.min(3, this.hintLevel + 1) as Hint['level'];
    if (this.hintLevel === 3) return this.reveal();
    const hint = getHint(p.exercise, this.hintLevel, locale).text;
    if (this.hintLevel === 1) {
      this.panel.say(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
      return;
    }
    let did: string;
    if (p.family === 'river') {
      const at = this.frogAt();
      this.path = [p.start, p.start + Math.sign(p.jump)];
      this.placeFrog(at);
      did = tr('puzzleUniHops', locale);
      this.showUni(stoneX(p, p.start), STONE_Y - 46);
    } else {
      const next = nextPiece(p, this.placed);
      if (next === undefined) {
        this.placed.pop();
        did = tr('puzzleUniRemoves', locale);
      } else {
        this.placed.push(next);
        this.regroup();
        did = tr('puzzleUniPlaces', locale);
      }
      this.showUni(...this.uniSpot(p));
    }
    sfx('spark');
    this.panel.say(`${prefix ? `${prefix} ` : ''}${did} ${hint}`, 'info');
    this.render();
    this.checkAuto();
  }

  /** Dónde aparece Uni al ayudar: junto a lo que está construyendo el niño. */
  private uniSpot(p: PiecePuzzle): [number, number] {
    if (p.family === 'bridge') return [GAP_L + ((GAP_R - GAP_L) * Math.min(builtValue(this.placed) + p.known, p.whole)) / p.whole, DECK_Y - 34];
    if (p.family === 'scale') return [PIVOT_X + ARM, PIVOT_Y + 10];
    return [CART_X + CART_W / 2, 100];
  }

  private showUni(x: number, y: number): void {
    const uni = this.uni;
    if (!uni) return;
    this.tweens.killTweensOf(uni);
    uni.setPosition(x, y).setVisible(true).setAlpha(1);
    if (reducedMotion()) {
      this.time.delayedCall(1600, () => uni.setVisible(false));
      return;
    }
    burst(this, x, y, 'spark', 8);
    this.tweens.add({ targets: uni, y: y - 6, duration: 300, yoyo: true, repeat: 2 });
    this.tweens.add({ targets: uni, alpha: 0, delay: 1600, duration: 300, onComplete: () => uni.setVisible(false) });
  }

  /** Enseña la solución (sin premio, sin quitar nada) y pone otro puzle de la misma familia. */
  private reveal(): void {
    const p = this.puzzle;
    const locale = this.progress.locale;
    this.busy = true;
    this.panel.lock(true);
    if (p.family === 'river') {
      const at = this.frogAt();
      this.path = stonesBetween(p.start, riverTarget(p));
      this.placeFrog(at);
    } else {
      this.placed = solution(p.answer, p.pieces);
    }
    this.render();
    this.panel.setEquation(formatExercise(p.exercise, String(p.answer), locale));
    this.panel.say(tr('puzzleReveal', locale), 'info');
    this.time.delayedCall(3200, () => {
      // Mismo tipo de puzle, con otra cuenta (en una sala, el mismo paso).
      if (!this.room) this.family = p.family;
      this.newPuzzle();
    });
  }

  // ---------------------------------------------------------------- resuelto

  private solved(given: number): void {
    const p = this.puzzle;
    const ex = p.exercise;
    const locale = this.progress.locale;
    this.busy = true;
    this.panel.lock(true);

    // Como un acierto con ayuda (+5 de dominio): el dibujo ya ayuda a contar.
    const score = scoreAnswer({ correct: true, difficulty: ex.difficulty, streak: 0, helped: true, elapsedMs: undefined });
    const earned = addAnswerCoins(this.progress, score.total, this.progress.profile[ex.skill], this.slot);
    for (const m of applyMissionEvent(this.progress, { type: 'answer', correct: true, operator: ex.operator === '-' ? '-' : '+', strong: false })) {
      banner(`${tr('missionDone', locale)} +${m.reward} ${tr('coins', locale)}`, 'win', 2200);
    }
    const before = levelForXp(this.progress.xp);
    this.progress.xp += xpForAnswer({ correct: true, difficulty: ex.difficulty, helped: true });
    this.progress.profile = applyAnswer(this.progress.profile, ex.skill, { correct: true, helped: true, slot: this.slot });
    saveProgress(this.progress);
    const progress = this.progress;
    void sendAnswer(progress, {
      kind: 'answer',
      skill: ex.skill,
      seed: String(p.seed),
      given,
      exercise: exerciseView(ex),
      helped: true,
      slot: this.slot,
      hintsUsed: this.hintLevel,
    }).then((skills) => {
      if (skills) applyServerSkills(progress, skills);
    });
    if (levelForXp(this.progress.xp) > before) {
      const ui = document.getElementById('ui');
      if (ui) showLevelUp(ui, levelForXp(this.progress.xp), locale, this.progress.settings.autoVoice);
    }

    const filled = formatExercise(ex, String(p.answer), locale);
    sfx('correct');
    this.panel.setEquation(filled);
    this.panel.say(tr(DONE[p.family], locale), 'good');
    this.celebrate();
    const room = this.room;
    const last = this.step >= ROOM_STEPS - 1;
    this.time.delayedCall(reducedMotion() ? 600 : 1500, () => {
      if (room && last) return this.finishRoom(room);
      const next = room
        ? { label: tr('roomNext', locale), primary: true, onClick: () => this.nextStep() }
        : { label: tr('puzzleAnother', locale), onClick: () => this.newPuzzle() };
      this.panel.showSolved(tr('puzzleSolved', locale), filled, `+${earned.coins} ${tr('coins', locale)}`, [
        ...(room ? [{ label: tr('backToMap', locale), onClick: () => this.leave() }] : []),
        next,
        ...(room ? [] : [{ label: tr('backToMap', locale), primary: true, onClick: () => this.leave() }]),
      ]);
    });
  }

  private nextStep(): void {
    this.step += 1;
    this.newPuzzle();
  }

  /** Sala terminada: un trocito de corazón (solo la primera vez) y, cada 4, un corazón más. */
  private finishRoom(room: RoomDefinition): void {
    const locale = this.progress.locale;
    const already = this.progress.roomsDone.includes(room.id);
    const before = heartPieces(this.progress.roomsDone);
    if (!already) {
      this.progress.roomsDone = [...this.progress.roomsDone, room.id];
      if (!this.progress.roomsSeen.includes(room.id)) this.progress.roomsSeen = [...this.progress.roomsSeen, room.id];
      saveProgress(this.progress);
    }
    const after = heartPieces(this.progress.roomsDone);
    const toward = piecesTowardNext(after);
    const full = { filled: HEART_PIECES.perHeart, total: HEART_PIECES.perHeart };
    let hearts: { filled: number; total: number; fresh: number | undefined };
    let lines: string[];
    if (already) {
      hearts = { ...(toward ? { filled: toward.have, total: toward.need } : full), fresh: undefined };
      lines = [tr('roomAgain', locale)];
    } else if (extraHearts(after) > extraHearts(before)) {
      hearts = { ...full, fresh: HEART_PIECES.perHeart - 1 };
      lines = [tr('roomPiece', locale), tr('roomNewHeart', locale)];
    } else if (toward) {
      hearts = { filled: toward.have, total: toward.need, fresh: toward.have - 1 };
      lines = [tr('roomPiece', locale), trf('roomPieces', locale, { have: toward.have, need: toward.need })];
    } else {
      hearts = { ...full, fresh: undefined };
      lines = [tr('roomPiece', locale), tr('roomAllHearts', locale)];
    }
    sfx(already ? 'correct' : 'levelUp');
    if (!already) confetti(90);
    this.panel.showRoomDone(tr('roomDone', locale), hearts, lines, tr('backToMap', locale), () => this.leave());
  }

  private celebrate(): void {
    const p = this.puzzle;
    confetti(50);
    if (reducedMotion()) return;
    if (p.family === 'bridge' && this.hero) {
      const hero = this.hero;
      this.tweens.add({ targets: hero, x: GAP_R + 34, duration: 1100, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: hero, y: hero.y - 4, duration: 140, yoyo: true, repeat: 7 });
      this.time.delayedCall(1100, () => burst(this, GAP_R + 34, DECK_Y - 20, 'star', 16));
    } else if (p.family === 'scale') {
      burst(this, PIVOT_X, PIVOT_Y, 'star', 20);
    } else if (p.family === 'river' && this.frog) {
      burst(this, this.frog.x, this.frog.y - 10, 'star', 16);
      this.tweens.add({ targets: this.frog, y: this.frog.y - 24, duration: 200, yoyo: true, repeat: 2 });
    } else if (p.family === 'cart') {
      burst(this, CART_X + CART_W / 2, 160, 'star', 16);
      this.tweens.add({ targets: this.draw, x: W, delay: 300, duration: 1100, ease: 'Sine.easeIn' });
    }
  }

  private leave(): void {
    this.scene.start('world');
  }

  // ---------------------------------------------------------------- dibujo

  private render(): void {
    const p = this.puzzle;
    switch (p.family) {
      case 'bridge':
        this.renderBridge(p);
        break;
      case 'scale':
        this.renderScale(p);
        break;
      case 'river':
        this.renderRiver(p);
        break;
      case 'cart':
        this.renderCart(p);
        break;
    }
    this.panel.setPlaced(this.placedText());
  }

  private placedText(): string {
    const p = this.puzzle;
    const locale = this.progress.locale;
    if (p.family === 'river') return '';
    if (p.family === 'cart') {
      const bars = this.placed.filter((v) => v === 10).length;
      return trf('puzzleBarsCubes', locale, { bars, cubes: this.placed.length - bars });
    }
    return this.placed.length ? `${tr('puzzlePlaced', locale)} ${this.placed.join(' + ')}` : '';
  }

  /** Un meneo corto: «eso no cabe». */
  private shake(): void {
    sfx('hit');
    if (reducedMotion()) return;
    this.cameras.main.shake(140, 0.004);
  }

  private placeHero(x: number, y: number): void {
    this.hero = this.add.image(x, y, HERO_KEY, 0).setOrigin(0.5, 1).setScale(2).setDepth(4);
  }

  // Puente -----------------------------------------------------------------

  private drawBridgeBack(): void {
    drawBattleBackground(this, W, H, 'day');
    const g = this.add.graphics().setDepth(-5);
    // El barranco y el agua del fondo.
    g.fillStyle(0x4a3527).fillRect(GAP_L, DECK_Y - 1, GAP_R - GAP_L, H - DECK_Y + 1);
    g.fillStyle(0x3a291e).fillRect(GAP_L + 8, DECK_Y + 12, GAP_R - GAP_L - 16, H - DECK_Y);
    g.fillStyle(0x3b7fc4).fillRect(GAP_L, 240, GAP_R - GAP_L, H - 240);
    g.fillStyle(0x6fb0e6);
    for (let x = GAP_L + 6; x < GAP_R - 12; x += 22) g.fillRect(x, 246 + ((x / 22) % 2 < 1 ? 0 : 8), 10, 2);
    g.fillStyle(0x6b4a2f).fillRect(GAP_L - 4, DECK_Y, 4, H - DECK_Y).fillRect(GAP_R, DECK_Y, 4, H - DECK_Y);
    // Postes y cuerda.
    for (const x of [GAP_L - 12, GAP_R + 6]) {
      g.fillStyle(K).fillRect(x - 1, 124, 8, DECK_Y - 124);
      g.fillStyle(0x8a5a2b).fillRect(x, 125, 6, DECK_Y - 126);
      g.fillStyle(0xc98a4b).fillRect(x, 125, 2, DECK_Y - 126);
    }
    const from = GAP_L - 9;
    const to = GAP_R + 9;
    g.fillStyle(0xe8d3a0);
    for (let x = from; x <= to; x += 2) g.fillRect(x, 128 + Math.round(10 * Math.sin((Math.PI * (x - from)) / (to - from))), 2, 2);
    // Corchete del total, encima del hueco.
    g.fillStyle(K).fillRect(GAP_L, 104, GAP_R - GAP_L, 2).fillRect(GAP_L, 98, 2, 12).fillRect(GAP_R - 2, 98, 2, 12);
    this.placeHero(30, DECK_Y);
  }

  private renderBridge(p: PiecePuzzle): void {
    const g = this.draw.clear();
    const u = (GAP_R - GAP_L) / p.whole;
    const xAt = (v: number): number => Math.round(GAP_L + v * u);
    const tags: CanvasTag[] = [{ id: 'total', text: String(p.whole), x: (GAP_L + GAP_R) / 2, y: 105 }];
    plank(g, xAt(0), xAt(p.known), PLANK_OLD);
    if (p.known > 0) tags.push({ id: 'known', text: String(p.known), x: (xAt(0) + xAt(p.known)) / 2, y: DECK_Y + 26 });
    let at = p.known;
    this.placed.forEach((piece, i) => {
      const x0 = xAt(at);
      const x1 = xAt(at + piece);
      plank(g, x0, x1, PLANK);
      if (x1 - x0 >= 22) tags.push({ id: `p${i}`, text: String(piece), x: (x0 + x1) / 2, y: DECK_Y + 26, kind: 'small' });
      at += piece;
    });
    if (at < p.whole) {
      // El hueco que falta: borde de rayas amarillas.
      const x0 = xAt(at);
      g.fillStyle(0xf4c542);
      for (let x = x0; x < GAP_R; x += 6) {
        const w = Math.min(3, GAP_R - x);
        g.fillRect(x, DECK_Y, w, 2).fillRect(x, DECK_Y + DECK_H - 2, w, 2);
      }
      g.fillRect(x0, DECK_Y, 2, DECK_H);
      tags.push({ id: 'missing', text: '?', x: (x0 + GAP_R) / 2, y: DECK_Y + 26, kind: 'missing' });
    }
    this.tags.set(tags);
  }

  // Balanza ----------------------------------------------------------------

  private drawScaleBack(): void {
    drawBattleBackground(this, W, H, 'day');
    const g = this.add.graphics().setDepth(-5);
    g.fillStyle(K).fillRect(PIVOT_X - 44, 222, 88, 14).fillRect(PIVOT_X - 6, PIVOT_Y, 12, 140);
    g.fillStyle(0x8a5a2b).fillRect(PIVOT_X - 43, 223, 86, 12).fillRect(PIVOT_X - 5, PIVOT_Y + 1, 10, 138);
    g.fillStyle(0xc98a4b).fillRect(PIVOT_X - 43, 223, 86, 3).fillRect(PIVOT_X - 5, PIVOT_Y + 1, 3, 138);
    this.placeHero(60, 230);
  }

  private renderScale(p: PiecePuzzle): void {
    const target = scaleTilt(p, this.placed) * TILT;
    this.tweens.killTweensOf(this.beam);
    if (reducedMotion() || Math.abs(target - this.beam.angle) < 0.001) {
      this.beam.angle = target;
      this.drawScale(p);
      return;
    }
    this.drawScale(p);
    this.tweens.add({ targets: this.beam, angle: target, duration: 360, ease: 'Back.easeOut', onUpdate: () => this.drawScale(p) });
  }

  private drawScale(p: PiecePuzzle): void {
    const g = this.draw.clear();
    const a = this.beam.angle;
    const left = { x: PIVOT_X - ARM * Math.cos(a), y: PIVOT_Y - ARM * Math.sin(a) };
    const right = { x: PIVOT_X + ARM * Math.cos(a), y: PIVOT_Y + ARM * Math.sin(a) };
    g.lineStyle(9, K).lineBetween(left.x, left.y, right.x, right.y);
    g.lineStyle(5, 0xc98a4b).lineBetween(left.x, left.y, right.x, right.y);
    g.fillStyle(K).fillCircle(PIVOT_X, PIVOT_Y, 7);
    g.fillStyle(0xf4c542).fillCircle(PIVOT_X, PIVOT_Y, 5);
    const tags: CanvasTag[] = [];
    for (const [end, side] of [[left, 'l'], [right, 'r']] as const) {
      const panY = Math.round(end.y + 66);
      const x = Math.round(end.x);
      g.lineStyle(1, K).lineBetween(end.x, end.y, x - PAN + 4, panY).lineBetween(end.x, end.y, x + PAN - 4, panY);
      g.fillStyle(K).fillRect(x - PAN, panY, PAN * 2, 6);
      g.fillStyle(0xb0b8bf).fillRect(x - PAN + 1, panY + 1, PAN * 2 - 2, 4);
      g.fillStyle(0xe0e6ea).fillRect(x - PAN + 1, panY + 1, PAN * 2 - 2, 1);
      if (side === 'l') {
        // Las dos partes que se saben: sacos con su número.
        const [a1, a2] = p.parts;
        const w1 = 22 + Math.min(a1, 20);
        const w2 = 22 + Math.min(a2, 20);
        let sx = x - Math.round((w1 + w2 + 4) / 2);
        for (const [value, w, id] of [[a1, w1, 'a'], [a2, w2, 'b']] as const) {
          sack(g, sx, panY - 24, w, 24);
          tags.push({ id, text: String(value), x: sx + w / 2, y: panY - 12 });
          sx += w + 4;
        }
      } else {
        // Las pesas que pone el niño, en filas de abajo arriba.
        // Las pesas grandes primero; con totales de más de 20, más pequeñas para que quepan.
        const compact = p.answer > 20;
        let cx = x - PAN + 2;
        let rowY = panY;
        let rowH = 0;
        for (const v of [...this.placed].sort((m, n) => n - m)) {
          const [w, h] = compact ? (v === 10 ? [18, 13] : [9, 9]) : (WEIGHT_SIZE[v] ?? [10, 8]);
          if (cx + w > x + PAN - 2) {
            cx = x - PAN + 2;
            rowY -= rowH + 1;
            rowH = 0;
          }
          weight(g, cx, rowY - h, w, h, WEIGHT_COLOR[v] ?? 0xffffff);
          cx += w + 1;
          rowH = Math.max(rowH, h);
        }
      }
    }
    this.tags.set(tags);
  }

  // Río --------------------------------------------------------------------

  private drawRiverBack(p: RiverPuzzle): void {
    drawBattleBackground(this, W, H, 'day');
    const g = this.add.graphics().setDepth(-5);
    g.fillStyle(0x2f6aa8).fillRect(0, 168, W, 66);
    g.fillStyle(0x3b7fc4).fillRect(0, 172, W, 58);
    g.fillStyle(0x6fb0e6);
    for (let x = 8; x < W; x += 26) g.fillRect(x, 180 + ((x / 26) % 2 < 1 ? 0 : 34), 12, 2);
    // Orillas.
    g.fillStyle(0x4f9a35).fillRect(0, 166, 26, 70).fillRect(W - 26, 166, 26, 70);
    g.fillStyle(0x6cc04a).fillRect(0, 166, 24, 4).fillRect(W - 24, 166, 24, 4);
    // Piedras: cada 5, una con musgo para contar de 5 en 5.
    const big = p.length === 10;
    const sw = big ? 22 : 14;
    const sh = big ? 10 : 8;
    for (let i = 0; i <= p.length; i++) {
      const x = stoneX(p, i);
      g.fillStyle(K).fillEllipse(x, STONE_Y, sw + 3, sh + 3);
      g.fillStyle(i % 5 === 0 ? 0x7f9a7a : 0x9aa3a8).fillEllipse(x, STONE_Y, sw, sh);
      g.fillStyle(i % 5 === 0 ? 0xa8c2a0 : 0xc8ced2).fillEllipse(x - sw * 0.15, STONE_Y - sh * 0.2, sw * 0.5, sh * 0.4);
    }
    this.placeHero(14, 172);
  }

  private renderRiver(p: RiverPuzzle): void {
    const g = this.draw.clear();
    const big = p.length === 10;
    g.lineStyle(2, 0xf4c542).strokeEllipse(stoneX(p, p.start), STONE_Y, (big ? 22 : 14) + 8, (big ? 10 : 8) + 8);
    // Un arco por salto: amarillo hacia delante, rosa hacia atrás.
    for (let i = 1; i < this.path.length; i++) {
      const from = this.path[i - 1] ?? 0;
      const to = this.path[i] ?? 0;
      const x0 = stoneX(p, from);
      const x1 = stoneX(p, to);
      g.lineStyle(2, to > from ? 0xf4c542 : 0xff8fa3);
      g.beginPath();
      g.moveTo(x0, STONE_Y - 6);
      for (let s = 1; s <= 10; s++) {
        const t = s / 10;
        g.lineTo(x0 + (x1 - x0) * t, STONE_Y - 6 - 16 * Math.sin(Math.PI * t));
      }
      g.strokePath();
    }
    const tags: CanvasTag[] = [];
    for (let i = 0; i <= p.length; i++) {
      if (i !== p.start && p.labels === 'fives' && i % 5 !== 0) continue;
      tags.push({ id: `s${i}`, text: String(i), x: stoneX(p, i), y: STONE_Y + 16, kind: i === p.start ? 'start' : 'small' });
    }
    this.tags.set(tags);
  }

  private frogAt(): number {
    return this.path[this.path.length - 1] ?? 0;
  }

  /** Lleva la rana a su piedra, con un saltito si viene de otra. */
  private placeFrog(from?: number): void {
    const p = this.puzzle;
    const frog = this.frog;
    if (p.family !== 'river' || !frog) return;
    const x = stoneX(p, this.frogAt());
    this.tweens.killTweensOf(frog);
    if (reducedMotion() || from === undefined || from === this.frogAt()) {
      frog.setPosition(x, STONE_Y + 2);
      return;
    }
    const x0 = frog.x;
    const hop = { t: 0 };
    this.tweens.add({
      targets: hop,
      t: 1,
      duration: Math.min(600, 160 + 60 * Math.abs(this.frogAt() - from)),
      onUpdate: () => frog.setPosition(x0 + (x - x0) * hop.t, STONE_Y + 2 - 18 * Math.sin(Math.PI * hop.t)),
      onComplete: () => frog.setPosition(x, STONE_Y + 2),
    });
  }

  // Vagoneta ---------------------------------------------------------------

  private drawCartBack(p: PiecePuzzle): void {
    drawBattleBackground(this, W, H, 'cave');
    const g = this.add.graphics().setDepth(-5);
    g.fillStyle(0x5a4030);
    for (let x = 0; x < W; x += 16) g.fillRect(x, 248, 10, 6);
    g.fillStyle(K).fillRect(0, 244, W, 5);
    g.fillStyle(0xa0a8b0).fillRect(0, 244, W, 2);
    if (p.mode === 'complete') {
      // Cartel con lo que tiene que llevar la vagoneta.
      g.fillStyle(K).fillRect(409, 122, 8, 122).fillRect(368, 100, 94, 40);
      g.fillStyle(0x8a5a2b).fillRect(410, 123, 6, 120);
      g.fillStyle(0xc98a4b).fillRect(370, 102, 90, 36);
      g.fillStyle(0xe8b878).fillRect(370, 102, 90, 3);
    }
    this.placeHero(116, 244);
  }

  private renderCart(p: PiecePuzzle): void {
    const g = this.draw.clear();
    // La vagoneta.
    g.fillStyle(K).fillRect(CART_X - 2, 196, CART_W + 4, 42);
    g.fillStyle(0x7a6a5a).fillRect(CART_X, 198, CART_W, 38);
    g.fillStyle(0x5a4a3a).fillRect(CART_X, 208, CART_W, 3).fillRect(CART_X, 226, CART_W, 3);
    g.fillStyle(0xa09080).fillRect(CART_X, 198, CART_W, 3);
    for (const wx of [CART_X + 28, CART_X + CART_W - 28]) {
      g.fillStyle(K).fillCircle(wx, 240, 9);
      g.fillStyle(0x6b6f7a).fillCircle(wx, 240, 7);
      g.fillStyle(K).fillCircle(wx, 240, 2);
    }
    // Lo que ya estaba cargado (gris) y lo que carga el niño (en color).
    const loaded = p.mode === 'complete' ? p.known : 0;
    const bars = [...Array<number>(Math.floor(loaded / 10)).fill(LOADED), ...this.placed.filter((v) => v === 10).map(() => BAR)];
    const cubes = [...Array<number>(loaded % 10).fill(LOADED), ...this.placed.filter((v) => v === 1).map(() => CUBE)];
    bars.forEach((color, i) => {
      const y = 189 - i * 9;
      g.fillStyle(K).fillRect(CART_X + 8, y, 82, 9);
      g.fillStyle(color).fillRect(CART_X + 9, y + 1, 80, 7);
      g.fillStyle(K, 0.35);
      for (let j = 1; j < 10; j++) g.fillRect(CART_X + 9 + j * 8, y + 1, 1, 7);
    });
    cubes.forEach((color, i) => {
      const x = CART_X + 100 + (i % 4) * 10;
      const y = 189 - Math.floor(i / 4) * 10;
      g.fillStyle(K).fillRect(x, y, 10, 10);
      g.fillStyle(color).fillRect(x + 1, y + 1, 8, 8);
      g.fillStyle(0xffffff, 0.35).fillRect(x + 1, y + 1, 8, 2);
    });
    const tags: CanvasTag[] = p.mode === 'complete' ? [{ id: 'sign', text: String(p.whole), x: 415, y: 120, kind: 'sign' }] : [];
    if (loaded > 0) tags.push({ id: 'loaded', text: String(loaded), x: CART_X + CART_W / 2, y: 222 });
    this.tags.set(tags);
  }
}

const TITLE = { bridge: 'puzzleBridge', scale: 'puzzleScale', river: 'puzzleRiver', cart: 'puzzleCart' } as const;
const DONE = { bridge: 'puzzleBridgeDone', scale: 'puzzleBalanced', river: 'puzzleFrogDone', cart: 'puzzleCartDone' } as const;

function stoneX(p: RiverPuzzle, i: number): number {
  return LINE_L + (i * (LINE_R - LINE_L)) / p.length;
}

/** Piedras de `from` a `to`, las dos incluidas, en el orden en que salta la rana. */
function stonesBetween(from: number, to: number): number[] {
  const step = to >= from ? 1 : -1;
  const out: number[] = [];
  for (let i = from; i !== to + step; i += step) out.push(i);
  return out;
}

function plank(g: Phaser.GameObjects.Graphics, x0: number, x1: number, color: number): void {
  const w = x1 - x0;
  if (w <= 0) return;
  g.fillStyle(K).fillRect(x0, DECK_Y, w, DECK_H);
  if (w <= 2) return;
  g.fillStyle(color).fillRect(x0 + 1, DECK_Y + 1, w - 2, DECK_H - 2);
  g.fillStyle(0xffffff, 0.3).fillRect(x0 + 1, DECK_Y + 1, w - 2, 3);
  g.fillStyle(0x000000, 0.15).fillRect(x0 + 1, DECK_Y + DECK_H - 4, w - 2, 3);
  if (w >= 10) g.fillStyle(K, 0.7).fillRect(x0 + 3, DECK_Y + 6, 2, 2).fillRect(x1 - 5, DECK_Y + 6, 2, 2);
}

function sack(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
  g.fillStyle(K).fillRect(x, y, w, h);
  g.fillStyle(0xa77bd1).fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(0xffffff, 0.3).fillRect(x + 1, y + 1, w - 2, 3);
  g.fillStyle(K).fillRect(x + w / 2 - 3, y - 3, 6, 3);
}

function weight(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(K).fillRect(x, y, w, h);
  g.fillStyle(color).fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(0xffffff, 0.4).fillRect(x + 1, y + 1, w - 2, 2);
}
