import Phaser from 'phaser';
import {
  applyAnswer,
  createPick,
  createRng,
  isPickSolved,
  levelForXp,
  pickHint,
  pickSkill,
  pickSolutions,
  pickSum,
  randomSeed,
  scoreAnswer,
  xpForAnswer,
  type PickLook,
  type PickPuzzle,
  type Rng,
  type Slot,
} from '@kalku/exercises';
import { currentStep, getShortcut, SECRETS, storyIn, TOOLS, type SecretDefinition, type ShortcutDefinition } from '@kalku/content';
import type { MapSpriteId } from '@kalku/art';
import { playMusic, sfx } from '../audio/sound';
import { createHeroTexture, HERO_KEY, mapSpriteKey } from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { addAnswerCoins, earnedSince, wardrobeOf, earnedCoinsText } from '../items';
import { applyMissionEvent } from '../missions';
import { applyServerSkills, applySettings, healOnLevelUp, loadProgress, openShortcutSaved, saveProgress, type PlayerProgress } from '../progress';
import { applyStoryEvent, playScenes } from '../storyFlow';
import { exerciseView, sendAnswer } from '../sync';
import { banner, clearFx, confetti, reducedMotion } from '../ui/fx';
import { showLevelUp } from '../ui/LevelUp';
import { showNewItems } from '../ui/itemToast';
import { PuzzlePanel } from '../ui/PuzzlePanel';
import { PENDING_OUTCOME_KEY } from '../worldState';
import { expectAnswer } from '../testHook';
import { burst, drawBattleBackground, ensureFxTextures } from './battleFx';
import { GAME_HEIGHT as H, GAME_WIDTH as W } from './BattleScene';
import { voiceOn } from '../ownPace';

/**
 * Para qué es el puzle de elegir piezas (#197): el paso `pick` de la historia
 * (los huecos del puente de Bruno, las zarzas de Trufa…), un secreto de una
 * herramienta de elegir (tablón, Trufa, mazo, cuerda) o un atajo con sello (#237).
 */
export type PickSceneData = { kind: 'story' } | { kind: 'secret'; id: string } | { kind: 'shortcut'; id: string };

/** Intentos con «¡Listo!» antes de que Uni enseñe una forma (no se pierde nada). */
const MAX_TRIES = 3;

const K = 0x1b2a1f;

/** Cómo se ve cada puzle: título, frase, color de las piezas y nombre de una pieza para el lector de pantalla. */
const LOOKS: Readonly<Record<PickLook, { title: StringKey; ask: StringKey; color: number; css: string }>> = {
  planks: { title: 'pickTitlePlanks', ask: 'pickAskPlanks', color: 0xa8763f, css: '#a8763f' },
  brambles: { title: 'pickTitleBrambles', ask: 'pickAskBrambles', color: 0x3f7a3a, css: '#3f7a3a' },
  sacks: { title: 'pickTitleSacks', ask: 'pickAskSacks', color: 0xe4c98a, css: '#e4c98a' },
  blocks: { title: 'pickTitleBlocks', ask: 'pickAskBlocks', color: 0xb2b8c0, css: '#b2b8c0' },
  rope: { title: 'pickTitleRope', ask: 'pickAskRope', color: 0xd9b26f, css: '#d9b26f' },
  tiles: { title: 'pickTitleTiles', ask: 'pickAskTiles', color: 0x9fd6ee, css: '#9fd6ee' },
  gusts: { title: 'pickTitleGusts', ask: 'pickAskGusts', color: 0xdcecf8, css: '#dcecf8' },
};

/** La caja del dibujo donde se ven las piezas elegidas llenando el hueco. */
const SLOT = { x: 150, y: 70, w: 180, h: 26 } as const;

/**
 * Puzle de elegir piezas (#197): hay que juntar justo un número con las
 * piezas que hay, y suele haber varias formas buenas. Los números van en el
 * panel HTML en letra grande; en el canvas, el hueco que se va llenando.
 * Resuelto cuenta como un acierto con ayuda; fallar no quita nada.
 */
export class PickScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private panel!: PuzzlePanel;
  private mode: PickSceneData = { kind: 'story' };
  private secret: SecretDefinition | undefined;
  private shortcut: ShortcutDefinition | undefined;
  private look: PickLook = 'planks';
  private npc: MapSpriteId | undefined;
  private puzzle!: PickPuzzle;
  private slot: Slot = 'current';
  private chosen: number[] = [];
  private hinted: number | undefined;
  private tries = 0;
  private hintLevel: 0 | 1 | 2 | 3 = 0;
  private busy = false;
  private rng!: Rng;
  private draw!: Phaser.GameObjects.Graphics;

  constructor() {
    super('pick');
  }

  init(data: Partial<PickSceneData> = {}): void {
    const id = 'id' in data && typeof data.id === 'string' ? data.id : undefined;
    this.mode = data.kind === 'secret' && id ? { kind: 'secret', id } : data.kind === 'shortcut' && id ? { kind: 'shortcut', id } : { kind: 'story' };
  }

  create(): void {
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    ensureFxTextures(this);
    if (!this.textures.exists(HERO_KEY)) createHeroTexture(this, this.progress.outfit);
    playMusic('story');
    clearFx();
    this.rng = createRng(randomSeed());
    this.secret = this.mode.kind === 'secret' ? SECRETS.find((s) => this.mode.kind === 'secret' && s.id === this.mode.id) : undefined;
    this.shortcut = this.mode.kind === 'shortcut' ? getShortcut(this.mode.id) : undefined;
    const step = this.storyStep();
    if (this.mode.kind === 'story' && !step) return void this.scene.start('world');
    if (this.mode.kind === 'shortcut' && !this.shortcut) return void this.scene.start('world');
    const tool = this.secret ? (this.secret.tool ?? 'plank') : this.shortcut?.tool;
    this.look = (tool ? TOOLS[tool].look : step?.look) ?? 'planks';
    this.npc = step?.npc as MapSpriteId | undefined;

    drawBattleBackground(this, W, H, 'day');
    if (this.npc) this.add.image(80, 170, mapSpriteKey(this.npc)).setScale(4);
    else if (this.secret || this.shortcut) this.add.image(80, 170, mapSpriteKey('uni')).setScale(3);
    this.add.image(410, 175, HERO_KEY, 0).setScale(3).setFlipX(true);
    this.draw = this.add.graphics();

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.panel = new PuzzlePanel(ui, {
      onPiece: (index) => this.toggle(index),
      onUndo: () => this.undo(),
      onReset: () => this.clear(),
      onHint: () => this.showHint(),
      onConfirm: () => this.confirm(),
      onExit: () => this.leave(),
    });
    this.panel.setLocale(this.progress.locale);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.panel.destroy());
    this.newPuzzle();
  }

  /** El paso `pick` de la historia en la región donde está (o nada, si es un secreto). */
  private storyStep(): ReturnType<typeof currentStep> {
    if (this.mode.kind !== 'story') return undefined;
    const step = currentStep(storyIn(this.progress.story, this.progress.at));
    return step?.kind === 'pick' ? step : undefined;
  }

  /** Cuántos van de cuántos (solo en la historia). */
  private counter(): { done: number; need: number } | undefined {
    const step = this.storyStep();
    if (!step) return undefined;
    return { done: storyIn(this.progress.story, this.progress.at).count, need: step.count ?? 1 };
  }

  /** Solo para desarrollo y la prueba automática: resuelve el puzle que hay en pantalla. */
  devSolve(): void {
    if (this.busy) return;
    const solution = pickHint(this.puzzle, [], 3);
    if (solution.level !== 3) return;
    this.chosen = solution.solution;
    this.refresh();
    this.confirm();
  }

  private newPuzzle(): void {
    const counter = this.counter();
    // El último de la historia, con giro: solo hay una forma.
    const twist = counter !== undefined && counter.done >= counter.need - 1 && counter.need > 1;
    const pick = pickSkill(this.progress.profile, this.rng);
    this.slot = pick.slot;
    this.puzzle = createPick(pick.skill, this.rng, twist);
    this.chosen = [];
    this.hinted = undefined;
    this.tries = 0;
    this.hintLevel = 0;
    this.busy = false;
    expectAnswer(this.puzzle.target);
    const locale = this.progress.locale;
    const look = LOOKS[this.look];
    const n = this.puzzle.target;
    this.panel.show({
      title: tr(look.title, locale),
      ...(counter ? { step: { label: trf('pickStep', locale, { n: counter.done + 1, total: counter.need }), progress: counter.done / counter.need } } : {}),
      // Solo se avisa cuando hay una única forma; que valgan varias ya se ve al resolverlo («También valía…»).
      how: `${trf(look.ask, locale, { n })}${this.puzzle.twist ? ` ${tr('pickTwist', locale)}` : ''}`,
      equation: `▢ + ▢ = ${n}`,
      pieces: this.puzzle.pieces.map((value, i) => ({
        value: i,
        label: String(value),
        aria: String(value),
        swatch: { color: look.css, width: Math.min(60, 8 + value * 3) },
      })),
      confirm: tr('pickReady', locale),
      exitLabel: tr('backToMap', locale),
    });
    this.refresh();
  }

  private toggle(index: number): void {
    if (this.busy) return;
    sfx('step');
    this.chosen = this.chosen.includes(index) ? this.chosen.filter((i) => i !== index) : [...this.chosen, index];
    this.hinted = undefined;
    this.refresh();
  }

  private undo(): void {
    if (this.busy || this.chosen.length === 0) return;
    this.chosen = this.chosen.slice(0, -1);
    this.refresh();
  }

  private clear(): void {
    if (this.busy) return;
    this.chosen = [];
    this.hinted = undefined;
    this.refresh();
  }

  /** Lo elegido en el panel (la cuenta que se va formando) y en el dibujo. */
  private refresh(): void {
    const locale = this.progress.locale;
    const sum = pickSum(this.puzzle, this.chosen);
    const values = this.chosen.map((i) => this.puzzle.pieces[i] ?? 0);
    this.panel.setPressed(this.chosen, this.hinted);
    this.panel.setEquation(values.length > 0 ? `${values.join(' + ')} = ${sum}` : `▢ + ▢ = ${this.puzzle.target}`);
    this.panel.setPlaced(trf('pickSum', locale, { sum, n: this.puzzle.target }));
    this.render();
  }

  /** El hueco que hay que llenar y las piezas elegidas, cada una de su largo (lo que se pasa, en rojo). */
  private render(): void {
    const g = this.draw;
    g.clear();
    const target = this.puzzle.target;
    const unit = SLOT.w / Math.max(1, target);
    g.lineStyle(2, K, 1).fillStyle(0x000000, 0.18).fillRect(SLOT.x, SLOT.y, SLOT.w, SLOT.h).strokeRect(SLOT.x, SLOT.y, SLOT.w, SLOT.h);
    let x = SLOT.x;
    for (const i of this.chosen) {
      const w = (this.puzzle.pieces[i] ?? 0) * unit;
      const over = x + w > SLOT.x + SLOT.w + 0.5;
      g.fillStyle(over ? 0xe04848 : LOOKS[this.look].color, 1).fillRect(x, SLOT.y + 3, Math.max(2, w - 2), SLOT.h - 6);
      g.lineStyle(2, K, 1).strokeRect(x, SLOT.y + 3, Math.max(2, w - 2), SLOT.h - 6);
      x += w;
    }
    // Las dos orillas (o los dos lados del muro) a los lados del hueco.
    g.fillStyle(0x7d5a32, 1).fillRect(SLOT.x - 14, SLOT.y - 4, 12, SLOT.h + 8).fillRect(SLOT.x + SLOT.w + 2, SLOT.y - 4, 12, SLOT.h + 8);
    g.lineStyle(2, K, 1).strokeRect(SLOT.x - 14, SLOT.y - 4, 12, SLOT.h + 8).strokeRect(SLOT.x + SLOT.w + 2, SLOT.y - 4, 12, SLOT.h + 8);
  }

  private showHint(): void {
    if (this.busy) return;
    const locale = this.progress.locale;
    this.hintLevel = Math.min(3, this.hintLevel + 1) as 1 | 2 | 3;
    const hint = pickHint(this.puzzle, this.chosen, this.hintLevel);
    if (hint.level === 1) {
      this.panel.say(hint.over ? trf('pickHintOver', locale, { n: hint.missing }) : trf('pickHintMissing', locale, { n: hint.missing }), 'info');
    } else if (hint.level === 2) {
      this.hinted = hint.piece;
      this.panel.say(tr('pickHintPiece', locale), 'info');
      this.refresh();
    } else {
      this.chosen = hint.solution;
      this.hinted = undefined;
      this.panel.say(tr('pickHintSolution', locale), 'info');
      this.refresh();
    }
  }

  private confirm(): void {
    if (this.busy) return;
    const locale = this.progress.locale;
    if (isPickSolved(this.puzzle, this.chosen)) return void this.solved();
    const sum = pickSum(this.puzzle, this.chosen);
    this.tries += 1;
    sfx('wrong');
    if (this.tries >= MAX_TRIES) {
      // Uni enseña una forma (se gana igual al tocar «¡Listo!»: no se pierde nada).
      this.hintLevel = 2;
      this.showHint();
      return;
    }
    this.panel.say(trf(sum > this.puzzle.target ? 'pickWrongOver' : 'pickWrongUnder', locale, { sum }), 'bad');
  }

  private solved(): void {
    const p = this.puzzle;
    const ex = p.exercise;
    const locale = this.progress.locale;
    this.busy = true;
    this.panel.lock(true);
    // Como un acierto con ayuda (+5 de dominio): las piezas ya ayudan a contar.
    const score = scoreAnswer({ correct: true, difficulty: ex.difficulty, streak: 0, helped: true, elapsedMs: undefined });
    const wardrobeBefore = wardrobeOf(this.progress);
    const earned = addAnswerCoins(this.progress, score.total, this.progress.profile[ex.skill], this.slot);
    for (const m of applyMissionEvent(this.progress, { type: 'answer', correct: true, operator: ex.operator, strong: false })) {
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
      given: pickSum(p, this.chosen),
      exercise: exerciseView(ex),
      helped: true,
      slot: this.slot,
      hintsUsed: this.hintLevel,
    }).then((skills) => {
      if (skills) applyServerSkills(progress, skills);
    });
    showNewItems(earnedSince(wardrobeBefore, this.progress), this.progress);
    if (levelForXp(this.progress.xp) > before) {
      // Subir de nivel fuera del combate cura 1 corazón (acta del Guardián, tema 3).
      const healed = healOnLevelUp(this.progress);
      const ui = document.getElementById('ui');
      if (ui) showLevelUp(ui, levelForXp(this.progress.xp), locale, voiceOn(this.progress), healed);
    }
    sfx('correct');
    confetti(40);
    if (!reducedMotion()) burst(this, SLOT.x + SLOT.w / 2, SLOT.y + SLOT.h / 2, 'star', 18);

    // Con varias formas buenas, se enseña otra: así se ve que no hay una sola respuesta.
    const mine = this.chosen.map((i) => p.pieces[i] ?? 0).sort((a, b) => b - a).join('+');
    const other = p.twist ? undefined : pickSolutions(p.target, p.pieces).find((way) => way.join('+') !== mine);
    const lines = [earnedCoinsText(earned.coins, locale), ...(other ? [trf('pickOtherWay', locale, { way: other.join(' + ') })] : [])].filter(Boolean);
    const equation = `${this.chosen.map((i) => p.pieces[i] ?? 0).join(' + ')} = ${p.target}`;
    this.time.delayedCall(reducedMotion() ? 400 : 1100, () => void this.afterSolved(equation, lines.join(' · ')));
  }

  /** Lo que pasa al resolverlo: el secreto da su tesoro; en la historia, el siguiente hueco o el final del paso. */
  private async afterSolved(equation: string, detail: string): Promise<void> {
    const locale = this.progress.locale;
    const back = { label: tr('backToMap', locale), primary: true, onClick: () => this.leave() };
    if (this.shortcut) {
      // El atajo queda abierto para siempre (#237): al volver al mapa ya se pisa.
      openShortcutSaved(this.shortcut.id);
      this.progress = loadProgress();
      this.panel.showSolved(trf('pickDone', locale, { n: this.puzzle.target }), equation, `${detail} · ${tr('shortcutOpened', locale)} ${this.shortcut.name[locale]}`, [back]);
      return;
    }
    if (this.secret) {
      const secret = this.secret;
      const progress = loadProgress();
      if (!progress.treasures.includes(secret.treasure.id)) {
        const before = wardrobeOf(progress);
        progress.treasures = [...progress.treasures, secret.treasure.id];
        saveProgress(progress);
        showNewItems(earnedSince(before, progress), progress);
      }
      this.progress = loadProgress();
      this.panel.showSolved(trf('pickDone', locale, { n: this.puzzle.target }), equation, `${detail} · ${tr('pickSecretFound', locale)} ${secret.treasure.name[locale]}`, [back]);
      return;
    }
    const stepBefore = this.progress.story.step;
    const outcome = applyStoryEvent({ type: 'picked' });
    this.progress = loadProgress();
    if (outcome.state.step !== stepBefore) {
      // Paso terminado: el mapa enseña el final (diálogo, la herramienta, la zona que se abre).
      this.registry.set(PENDING_OUTCOME_KEY, outcome);
      this.panel.showSolved(trf('pickDone', locale, { n: this.puzzle.target }), equation, detail, [back]);
      return;
    }
    // A mitad del paso: los diálogos que tocan ahora (un Tachón, el giro) y el siguiente.
    if (outcome.scenes.length > 0) await playScenes(outcome.scenes);
    if (!this.scene.isActive()) return;
    this.panel.showSolved(trf('pickDone', locale, { n: this.puzzle.target }), equation, detail, [
      { label: tr('backToMap', locale), onClick: () => this.leave() },
      { label: tr('roomNext', locale), primary: true, onClick: () => this.newPuzzle() },
    ]);
  }

  private leave(): void {
    this.scene.start('world');
  }
}
