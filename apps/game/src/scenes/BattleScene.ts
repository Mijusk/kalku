import Phaser from 'phaser';
import { showGemCelebration } from '../ui/gemCelebration';
import { CREATURE_FRAMES } from '@kalku/art';
import {
  applyAnswer,
  challengeSkill,
  checkAnswer,
  createRng,
  currentSkill,
  generateExercise,
  getHint,
  getSkill,
  isMastered,
  levelForXp,
  masteredSkills,
  operatorSign,
  pickSkill,
  randomSeed,
  scoreAnswer,
  xpForAnswer,
  type Exercise,
  type Hint,
  type Rng,
  type SkillId,
  type Slot,
} from '@kalku/exercises';
import {
  addToCollection,
  canRescue,
  classSessionSkill,
  countEncounter,
  CREATURES,
  damageMultiplier,
  getCreature,
  isPerfect,
  outOfHearts,
  perfectBonus,
  scoreHit,
  shouldShowWeaknessHint,
  startHearts,
  extraHearts,
  heartPieces,
  takeHit,
  type HeartsState,
  weakOperator,
  type CreatureDefinition,
  EXPLORER_RANKS,
  recordStudy,
  castSpell as castDuelSpell,
  counterSpell,
  DUEL,
  endTurn,
  nextIntent,
  raiseShield,
  spellsFor,
  spellSlot,
  useShield,
  type IntentId,
  type SpellId,
} from '@kalku/content';
import { currentDayTime, currentWeather } from '../sky';
import { endEncounter, regionSpec } from '@kalku/world';
import { ANIMATION_MS } from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { applyServerSkills, applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { exerciseView, sendAnswer } from '../sync';
import { playMusic, sfx } from '../audio/sound';
import { applyMissionEvent } from '../missions';
import { ExercisePanel, type SpellChoice } from '../ui/ExercisePanel';
import { banner, clearFx, confetti, floatText, reducedMotion } from '../ui/fx';
import { burst, castSpell, drawBattleBackground, drawPlatform, ensureFxTextures } from './battleFx';
import { Hud } from '../ui/Hud';
import { showLevelUp } from '../ui/LevelUp';
import { showNewItems } from '../ui/itemToast';
import { addAnswerCoins, earnedSince, wardrobeOf } from '../items';
import { SettingsPanel } from '../ui/SettingsPanel';
import { BATTLE_RESULT_KEY, WORLD_STATE_KEY, type BattleResult, type EncounterData, type StoryBattle, type WorldState } from '../worldState';
import { characterName, CREATURES as ALL_CREATURES, regionStory, shinySprite, type BossInfo } from '@kalku/content';
import { mapSpriteKey } from '../art/textures';
import { playScenes } from '../storyFlow';
import { activeClassExam, activeSessionSkill, markClassExamDone } from '../classSession';
import { bestExam, CURRICULUM_BLOCKS, examHighlights, examQueue, gradeExam, type ExamAnswer, type ExamResult } from '@kalku/content';

/** Prueba del jefe en curso (#136): las primeras preguntas salen de una cola fija. */
interface BossExam {
  /** Del jefe, o la prueba de clase que lanza el docente (se hace en un combate normal). */
  kind: 'boss' | 'class';
  id: string;
  region: string;
  queue: SkillId[];
  /** Cuántas preguntas de la cola ya han salido. */
  asked: number;
  answers: ExamAnswer[];
}

export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;

/** Ajustes del combate de prueba. Se afinarán en el piloto. */
const BATTLE = {
  enemyHp: 40,
  /** Daño de la chispa del amigo que ayuda contra el jefe. El de los hechizos está en `DUEL` (@kalku/content). */
  sparkDamage: 8,
  /** Intentos antes de enseñar la respuesta y pasar turno. */
  maxTries: 3,
} as const;

/** Icono y nombre de cada hechizo del duelo. */
const SPELL_ICON: Record<SpellId, string> = { chispa: '✨', rayo: '⚡', escudo: '🛡️', enredo: '🌿' };
const SPELL_NAME: Record<SpellId, StringKey> = { chispa: 'quickAttack', rayo: 'strongAttack', escudo: 'shieldSpell', enredo: 'vineSpell' };
/** Lo que anuncia la criatura (bocadillo) y qué significa (panel). */
const INTENT_TEXT: Record<IntentId, StringKey> = { attack: 'intentAttack', charge: 'intentCharge', smash: 'intentSmash', heal: 'intentHeal', hide: 'intentHide' };
const INTENT_NOTE: Record<IntentId, StringKey> = {
  attack: 'intentAttackNote',
  charge: 'intentChargeNote',
  smash: 'intentSmashNote',
  heal: 'intentHealNote',
  hide: 'intentHideNote',
};

interface Fighter {
  sprite: Phaser.GameObjects.Image;
  hp: number;
  maxHp: number;
  bar: Phaser.GameObjects.Graphics;
  /** Dónde está quieto (las animaciones vuelven aquí). */
  home: { x: number; y: number };
}

/** El Gran Borrón: tres fases, cada una más pequeño. */
const BOSS = { phaseHp: 32, scales: [4, 3.2, 2.5] } as const;

/** Combates perdidos seguidos (en esta sesión): con varios, el siguiente da un corazón más sin avisar. */
const LOSS_STREAK_KEY = 'kalku:combates-perdidos';

/** Posiciones del personaje y la criatura en el combate. */
const HERO_AT = { x: 120, y: 196 };
const ENEMY_AT = { x: 360, y: 148 };

interface Turn {
  exercise: Exercise;
  slot: Slot;
  /** Hechizo elegido (sin él, es el ejercicio de rescate). */
  spell: SpellId | undefined;
  strong: boolean;
  /** Ejercicio de rescate: si se acierta, la criatura entra en la colección y el combate termina. */
  rescue: boolean;
  /** Semilla del ejercicio: el servidor lo regenera con ella para corregirlo. */
  seed: number;
  /** Lo último que respondió el niño. */
  given: number | undefined;
  tries: number;
  hintLevel: 0 | Hint['level'];
  startedAt: number;
  /** Número de pregunta de la prueba del jefe, si lo es. */
  examIndex: number | undefined;
}

/**
 * Combate por turnos («Leer al bicho», ver `duel.ts` en @kalku/content):
 * encima de la criatura se ve lo que hará; el niño elige hechizo (Chispa,
 * Rayo, Escudo y, de 8 a 12 años, Enredo), resuelve el ejercicio y, si
 * acierta, el hechizo hace su efecto.
 * Fallar nunca quita monedas: da una pista y otra oportunidad. El primer
 * fallo de cada cuenta sí cuesta un corazón (la criatura ataca); sin
 * corazones, la criatura se escapa (ver `hearts.ts` en @kalku/content).
 */
export class BattleScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private rng!: Rng;
  private panel!: ExercisePanel;
  private hud!: Hud;
  private player!: Fighter;
  /** La criatura que le acompaña (Colección): anima, pero no hace nada en el combate salvo ayudar contra el jefe como cualquier amigo. */
  private buddy: Phaser.GameObjects.Image | undefined;
  private enemy!: Fighter;
  private turn: Turn | undefined;
  private streak = 0;
  /** Lo que ha pasado en el combate para la ficha de estudio (#145). */
  private studyHits = { strong: false, weak: false };
  /** El aviso del límite diario de Cifras sale una vez por combate. */
  private capNoticeShown = false;
  private busy = false;
  /** Con datos, el combate viene del mapa: vuelve a él al terminar. Sin datos es el combate de prueba. */
  private encounter: EncounterData | undefined;
  private creature: CreatureDefinition | undefined;
  /** Si en este combate se enseña el cartel de debilidad (los primeros encuentros con la familia). */
  private showWeakness = false;
  private weaknessLabel: HTMLElement | undefined;
  private nameLabel: HTMLElement | undefined;
  /** Corazones del niño en este combate (HTML, abajo a la izquierda). */
  private hearts!: HeartsState;
  private heartsLabel: HTMLElement | undefined;
  /** Burbuja azul alrededor del personaje mientras tiene escudo. */
  private shieldBubble: Phaser.GameObjects.Ellipse | undefined;
  /** Duelo «Leer al bicho»: lo que anuncia la criatura en este turno. */
  private intent: IntentId = 'attack';
  /** El Enredo le ha frenado el plan de este turno. */
  private intentStopped = false;
  /** El golpe fuerte de este turno ya ha caído (por un fallo). */
  private smashLanded = false;
  /** Turnos de la criatura en esta fase (el jefe sigue un patrón). */
  private intentTurn = 0;
  private intentLabel: HTMLElement | undefined;

  constructor() {
    super('battle');
  }

  create(data?: EncounterData): void {
    this.encounter = data?.data ? data : undefined;
    this.storyBattle = this.encounter?.story;
    this.boss = this.storyBattle?.where === 'boss';
    this.tutorial = this.storyBattle?.where === 'first' ? { tip: false, hit: false, rescue: false } : undefined;
    this.bossPhase = 0;
    this.won = false;
    this.exam = undefined;
    if (this.boss) {
      const region = loadProgress().at;
      const queue = examQueue(region, randomSeed());
      if (queue.length > 0) this.exam = { kind: 'boss', id: crypto.randomUUID(), region, queue, asked: 0, answers: [] };
    } else if (!this.tutorial) {
      // Prueba de clase: el siguiente combate normal empieza con la prueba que lanzó el docente, una vez por rato.
      const region = activeClassExam();
      const queue = region ? examQueue(region, randomSeed()) : [];
      if (region && queue.length > 0) this.exam = { kind: 'class', id: crypto.randomUUID(), region, queue, asked: 0, answers: [] };
    }
    // El jefe no es una criatura: no se rescata ni sale en la colección.
    this.creature = this.encounter && !this.boss ? getCreature(this.encounter.data.creature) : undefined;
    this.turn = undefined;
    this.streak = 0;
    this.capNoticeShown = false;
    this.rescuedNow = undefined;
    this.studyHits = { strong: false, weak: false };
    this.revealed = undefined;
    this.settingsOpen = false;
    this.progress = loadProgress();
    this.rng = createRng(randomSeed());
    applySettings(this.progress.settings);

    ensureFxTextures(this);
    drawBattleBackground(this, GAME_WIDTH, GAME_HEIGHT, this.boss ? 'dusk' : this.storyBattle?.where === 'crystal' ? 'cave' : 'day');
    drawPlatform(this, HERO_AT.x, HERO_AT.y + 30, 96);
    drawPlatform(this, ENEMY_AT.x, ENEMY_AT.y + 62, 140);
    // El personaje no tiene barra: su vida son los corazones.
    this.player = this.createFighter('hero', HERO_AT.x, HERO_AT.y, 4, 1, false);
    this.shieldBubble = this.add.ellipse(HERO_AT.x, HERO_AT.y - 4, 92, 120, 0x7fc8ff, 0.22).setStrokeStyle(2, 0xbfe6ff, 0.9).setVisible(false).setDepth(3);
    this.enemy = this.createFighter(
      this.creatureTexture ?? CREATURES[0]?.sprite ?? 'hero',
      ENEMY_AT.x,
      ENEMY_AT.y,
      4,
      this.creature?.hp ?? BATTLE.enemyHp,
    );
    // El borrón: la criatura empieza gris y recupera el color a medida que se le devuelve la chispa.
    this.grey = this.enemy.sprite.preFX?.addColorMatrix();
    this.animateEnemy();
    this.animateHeroIdle();
    this.createBuddy();
    playMusic(this.boss ? 'boss' : 'battle');
    clearFx();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      clearFx();
      // Las etiquetas HTML del combate no deben quedarse en el mapa ni en los acertijos.
      this.nameLabel?.remove();
      this.weaknessLabel?.remove();
      this.heartsLabel?.remove();
      this.intentLabel?.remove();
    });

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.hud = new Hud(ui);
    this.panel = new ExercisePanel(ui, {
      onAction: (a) => this.startTurn(a),
      onSubmit: (answer) => this.submit(answer),
      onHint: () => this.showNextHint(),
      onNext: () => (this.encounter ? this.returnToWorld() : this.startBattle()),
      onOpenSettings: () => this.openSettings(),
    });
    this.panel.setLocale(this.progress.locale);
    this.panel.setAutoVoice(this.progress.settings.autoVoice);
    document.querySelectorAll('#game .creature-name, #game .creature-weakness, #game .battle-hearts, #game .battle-intent').forEach((e) => e.remove());
    this.nameLabel = this.createLabel('creature-name');
    this.weaknessLabel = this.createLabel('creature-weakness');
    this.heartsLabel = this.createLabel('battle-hearts');
    this.intentLabel = this.createLabel('battle-intent');
    this.intentLabel.setAttribute('aria-live', 'polite');
    const onResize = (): void => this.placeIntent();
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    window.addEventListener('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      window.removeEventListener('resize', onResize);
    });
    this.startBattle();
  }

  private createLabel(className: string): HTMLElement {
    const el = document.createElement('div');
    el.className = className;
    // Dentro de #game (el área del combate), no de #ui: en horizontal #ui es el panel de ejercicios.
    document.getElementById('game')?.append(el);
    return el;
  }

  /** Nombre de la criatura y, los primeros encuentros, su debilidad. Texto HTML, no pixel. */
  private refreshCreatureLabels(): void {
    const locale = this.progress.locale;
    const creature = this.creature;
    if (this.nameLabel) this.nameLabel.textContent = this.boss ? characterName(this.bossInfo.character)[locale] : creature ? creature.name[locale] : '';
    if (!this.weaknessLabel) return;
    const weak = creature ? weakOperator(creature) : undefined;
    if (creature && weak && this.showWeakness) {
      const key = weak === '+' ? 'weakToAdd' : weak === '-' ? 'weakToSub' : weak === '*' ? 'weakToMult' : 'weakToDiv';
      this.weaknessLabel.textContent = `${operatorSign(weak)} ${tr(key, locale)}`;
    } else {
      this.weaknessLabel.textContent = '';
    }
  }

  private createFighter(texture: string, x: number, y: number, scale: number, hp: number, withBar = true): Fighter {
    const sprite = this.add.image(x, y, texture, 0).setScale(scale);
    const bar = this.add.graphics().setDepth(5);
    const fighter = { sprite, hp, maxHp: hp, bar, home: { x, y } };
    if (withBar) this.drawBar(fighter);
    return fighter;
  }

  /** Corazones (llenos y vacíos) y el escudo, en HTML para que se vean claros. */
  private refreshHearts(): void {
    const el = this.heartsLabel;
    const h = this.hearts;
    this.shieldBubble?.setVisible(h.shield);
    if (!el) return;
    const locale = this.progress.locale;
    const icons = Array.from({ length: h.max }, (_, i) => `<span class="heart${i < h.hearts ? '' : ' heart-lost'}" aria-hidden="true">♥</span>`);
    if (h.shield) icons.push('<span class="heart-shield" aria-hidden="true"></span>');
    el.innerHTML = icons.join('');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `${trf('heartsLabel', locale, { n: h.hearts, max: h.max })}${h.shield ? `, ${tr('shieldLabel', locale)}` : ''}`);
  }

  /** El corazón que se acaba de perder late y se vacía. */
  private pulseLostHeart(): void {
    const lost = this.heartsLabel?.querySelectorAll('.heart')[this.hearts.hearts];
    lost?.classList.add('heart-pop');
  }

  /** Filtro gris de la criatura (WebGL). Sin WebGL no hay filtro y la criatura se ve en color. */
  private grey: Phaser.FX.ColorMatrix | undefined;

  /** Cuanto menos borrón le queda (menos vida), más color recupera. */
  private refreshGrey(): void {
    if (!this.grey) return;
    const ratio = this.enemy.maxHp > 0 ? this.enemy.hp / this.enemy.maxHp : 0;
    this.grey.reset();
    this.grey.grayscale(0.85 * ratio);
  }

  /** El personaje respira: sube y baja un poco. */
  private animateHeroIdle(): void {
    if (reducedMotion()) return;
    this.tweens.add({ targets: this.player.sprite, scaleY: 4.15, scaleX: 3.9, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Entrada del combate: el personaje llega andando y la criatura cae dando un bote. */
  private playIntro(): void {
    const name = this.boss ? characterName(this.bossInfo.character)[this.progress.locale] : this.creature?.name[this.progress.locale];
    if (name) banner(this.shiny ? `${name} ${tr('shinyTag', this.progress.locale)}` : `${name}!`, this.shiny ? 'streak' : 'info', 1400);
    if (this.shiny) this.time.delayedCall(700, () => burst(this, this.enemy.home.x, this.enemy.home.y, 'star', 24));
    if (reducedMotion()) return;
    const hero = this.player.sprite;
    const enemy = this.enemy.sprite;
    hero.x = this.player.home.x - 160;
    this.tweens.add({ targets: hero, x: this.player.home.x, duration: 450, ease: 'Quad.easeOut' });
    enemy.y = this.enemy.home.y - 220;
    this.tweens.add({ targets: enemy, y: this.enemy.home.y, duration: 650, ease: 'Bounce.easeOut', delay: 150 });
    this.cameras.main.fadeIn(250, 255, 255, 255);
  }

  /** La criatura respira y parpadea (fotogramas del generador); con «reducir movimiento» se queda quieta. */
  private animateEnemy(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    this.time.addEvent({
      delay: ANIMATION_MS,
      loop: true,
      callback: () => {
        frame = (frame + 1) % CREATURE_FRAMES;
        if (this.creature) this.enemy.sprite.setFrame(frame);
      },
    });
  }

  /** Las barras de vida siguen a cada luchador cuando salta o se encoge. */
  override update(): void {
    if (this.enemy) this.drawBar(this.enemy);
    if (this.shieldBubble?.visible && this.player) this.shieldBubble.setPosition(this.player.sprite.x, this.player.sprite.y - 4);
  }

  private drawBar(f: Fighter): void {
    const width = 64;
    const x = f.sprite.x - width / 2;
    const y = f.sprite.y - f.sprite.displayHeight / 2 - 12;
    const ratio = Math.max(0, f.hp / f.maxHp);
    f.bar.clear();
    f.bar.fillStyle(0x1b2a1f, 1).fillRect(x - 1, y - 1, width + 2, 8);
    f.bar.fillStyle(ratio > 0.3 ? 0x5fd35f : 0xe05a47, 1).fillRect(x, y, width * ratio, 6);
  }

  private startBattle(): void {
    // Combate de prueba (?combate): una criatura cualquiera. Desde el mapa, la del encuentro.
    if (!this.encounter) this.creature = this.rng.pick(CREATURES);
    this.tweens.killTweensOf(this.enemy.sprite);
    this.enemy.sprite
      .setTexture(this.boss ? mapSpriteKey(this.bossInfo.sprite) : (this.creatureTexture ?? 'hero'), 0)
      .setAlpha(1)
      .setAngle(0)
      .setScale(this.boss ? BOSS.scales[0] ?? 4 : 4)
      .setPosition(this.enemy.home.x, this.enemy.home.y);
    this.enemy.bar.setVisible(true);
    this.enemy.maxHp = this.boss ? BOSS.phaseHp : (this.creature?.hp ?? BATTLE.enemyHp);
    this.countEncounter();
    if (this.exam?.kind === 'class') banner(tr('classExamBanner', this.progress.locale), 'info', 2600);
    this.refreshCreatureLabels();
    this.enemy.hp = this.enemy.maxHp;
    // Contra el jefe hay un corazón más; tras perder dos seguidos, otro (sin avisar).
    // Los trocitos de corazón de las salas (#118) dan corazones de más en todos los combates.
    const extra = extraHearts(heartPieces(this.progress.roomsDone));
    this.hearts = startHearts(this.progress.band, this.boss, (this.registry.get(LOSS_STREAK_KEY) as number | undefined) ?? 0, extra);
    this.refreshHearts();
    this.drawBar(this.enemy);
    this.refreshGrey();
    this.turn = undefined;
    this.rescuedNow = undefined;
    this.studyHits = { strong: false, weak: false };
    this.revealed = undefined;
    this.busy = false;
    this.intentTurn = 0;
    this.chooseIntent(undefined);
    this.refreshHud();
    this.playIntro();
    this.showActions();
    if (this.tutorial && !this.tutorial.tip) {
      this.tutorial.tip = true;
      this.time.delayedCall(1300, () => void playScenes(['first-battle-tip']));
    }
  }

  /** Muestra los hechizos; «Rescatar» solo si a la criatura le queda poca vida y no es un jefe. */
  private showActions(): void {
    const rescuable = this.creature !== undefined && !this.classExamRunning() && canRescue(this.creature, this.enemy.hp, this.enemy.maxHp);
    if (rescuable && this.tutorial && !this.tutorial.rescue) {
      this.tutorial.rescue = true;
      void playScenes(['first-battle-rescue']);
    }
    // El texto se monta aquí, con el idioma de ahora: si el niño cambia el idioma en los ajustes, también cambia.
    const locale = this.progress.locale;
    const reveal = this.revealed === undefined ? undefined : `${tr('reveal', locale)} ${this.revealed}.`;
    this.refreshIntent();
    this.panel.showActions({
      spells: this.spellChoices(),
      canRescue: rescuable,
      tag: reveal,
      intent: this.tutorial ? undefined : { title: tr(INTENT_TEXT[this.intent], locale), note: tr(INTENT_NOTE[this.intent], locale) },
    });
    // El panel cambia el tamaño del combate: el bocadillo se recoloca cuando el canvas ya se ha ajustado.
    requestAnimationFrame(() => this.placeIntent());
  }

  /** Hechizos de su edad, cada uno con lo que hará ahora contra lo que anuncia la criatura. */
  private spellChoices(): SpellChoice[] {
    const locale = this.progress.locale;
    const spells = this.tutorial ? (['chispa', 'rayo'] as SpellId[]) : spellsFor(this.progress.band);
    const weak = 1;
    // Pista con bombilla solo para los de 5–8 años, y solo cuando conviene algo distinto de la Chispa.
    const idea = this.progress.band === 'young' && !this.tutorial ? counterSpell(this.intent, spells) : undefined;
    return spells.map((id) => {
      const out = castDuelSpell(id, this.intent, weak);
      const detail =
        id === 'escudo'
          ? tr(this.intent === 'smash' ? 'spellShieldBounce' : this.hearts.shield ? 'spellShieldHave' : 'spellShield', locale)
          : out.dodged
            ? tr('spellHidden', locale)
            : id === 'enredo'
              ? trf('spellVine', locale, { n: out.damage })
              : trf(id === 'rayo' ? 'spellChallenge' : 'spellDamage', locale, { n: out.damage });
      return { id, icon: SPELL_ICON[id], label: tr(SPELL_NAME[id], locale), detail, suggested: idea !== undefined && idea !== 'chispa' && idea === id };
    });
  }

  /** Decide lo que anuncia la criatura en el turno que empieza. */
  private chooseIntent(previous: IntentId | undefined): void {
    this.intent = nextIntent(
      {
        band: this.progress.band,
        who: this.boss ? 'boss' : (this.creature?.family ?? 'sumus'),
        previous,
        stopped: this.intentStopped,
        hurt: this.enemy.hp < this.enemy.maxHp,
        turn: this.intentTurn,
        phase: this.bossPhase,
        tutorial: this.tutorial !== undefined,
      },
      this.rng,
    );
    this.intentTurn += 1;
    this.intentStopped = false;
    this.smashLanded = false;
    this.refreshIntent();
  }

  /** El bocadillo encima de la criatura (HTML, letra clara). */
  private refreshIntent(): void {
    const label = this.intentLabel;
    if (!label) return;
    label.textContent = this.tutorial ? '' : tr(INTENT_TEXT[this.intent], this.progress.locale);
    label.dataset.intent = this.intent;
    // Se vuelve a pintar para que salte un poco al cambiar.
    label.style.animation = 'none';
    void label.offsetWidth;
    label.style.animation = '';
    this.placeIntent();
  }

  /** Coloca el bocadillo sobre la cabeza de la criatura, siga el canvas donde siga (se escala con la ventana). */
  private placeIntent(): void {
    const label = this.intentLabel;
    const canvas = this.game.canvas;
    const box = label?.parentElement;
    if (!label || !box) return;
    const c = canvas.getBoundingClientRect();
    const g = box.getBoundingClientRect();
    const x = c.left - g.left + (ENEMY_AT.x / GAME_WIDTH) * c.width;
    const y = c.top - g.top + ((ENEMY_AT.y - 72) / GAME_HEIGHT) * c.height;
    label.style.left = `${Math.round(x)}px`;
    label.style.top = `${Math.round(y)}px`;
  }

  /** Cuenta el encuentro una sola vez por combate, al empezar, y decide si sale el cartel. */
  private countEncounter(): void {
    const creature = this.creature;
    if (!creature) {
      this.showWeakness = false;
      return;
    }
    this.progress.encounters = countEncounter(this.progress.encounters, creature.family);
    saveProgress(this.progress);
    this.showWeakness = shouldShowWeaknessHint(this.progress.encounters[creature.family] ?? 0);
    this.refreshCreatureLabels();
  }

  private startTurn(action: SpellId | 'rescue'): void {
    if (this.busy) return;
    this.revealed = undefined;
    const spell = action === 'rescue' ? undefined : action;
    const strong = spell === 'rayo';
    const rescue = action === 'rescue';
    // Escudo: un repaso de algo que ya domina (si aún no domina nada, lo de siempre).
    const review = spell && spellSlot(spell) === 'review' ? this.reviewSkill() : undefined;
    // Por si el botón llega tarde: el rescate se vuelve a comprobar con la vida actual.
    if (rescue && (this.classExamRunning() || !(this.creature && canRescue(this.creature, this.enemy.hp, this.enemy.maxHp)))) return;
    const profile = this.progress.profile;
    const fromCreature = this.encounter?.data;
    const session = activeSessionSkill();
    const exam = this.exam;
    const examSkill = exam && !rescue ? exam.queue[exam.asked] : undefined;
    const examIndex = examSkill && exam ? exam.asked : undefined;
    if (exam && examSkill) exam.asked += 1;
    const pick = examSkill
      ? // Prueba del jefe: la habilidad toca por la cola, sea chispa o rayo (el rayo solo hace más daño).
        { skill: examSkill, slot: 'current' as const }
      : rescue && this.creature
      ? // La invitada de un evento no tiene habilidad propia: se rescata con lo que le toca al niño.
        { skill: this.creature.guest !== undefined && fromCreature ? fromCreature.skill : this.creature.skill, slot: fromCreature?.slot ?? ('current' as const) }
      : strong
      ? { skill: challengeSkill(profile) ?? currentSkill(profile), slot: 'challenge' as const }
      : review
        ? { skill: review, slot: 'review' as const }
      : session
        ? // Rato de clase (#127): la habilidad del docente, si es de su nivel.
          { skill: classSessionSkill(profile, session), slot: 'current' as const }
      : fromCreature
        ? { skill: fromCreature.skill, slot: fromCreature.slot }
        : pickSkill(profile, this.rng);
    // Cada ejercicio sale de su propia semilla, para que el servidor pueda regenerarlo.
    const seed = randomSeed();
    const exercise = generateExercise(pick.skill, createRng(seed));
    this.turn = { exercise, slot: pick.slot, spell, strong, rescue, seed, given: undefined, tries: 0, hintLevel: 0, startedAt: performance.now(), examIndex };

    const locale = this.progress.locale;
    const tag = pick.slot === 'challenge' ? tr('challenge', locale) : pick.slot === 'review' ? tr('review', locale) : undefined;
    this.panel.showExercise(exercise, tag);
  }

  /** Una habilidad ya dominada (distinta de la de ahora) para el Escudo, o ninguna. */
  private reviewSkill(): SkillId | undefined {
    const current = currentSkill(this.progress.profile);
    const review = masteredSkills(this.progress.profile).filter((s) => s !== current);
    return review.length > 0 ? this.rng.pick(review) : undefined;
  }

  private submit(answer: string): void {
    const turn = this.turn;
    if (!turn || this.busy) return;
    const locale = this.progress.locale;
    const result = checkAnswer(turn.exercise, answer);

    if (result.status === 'invalid') {
      this.panel.showFeedback(tr('invalid', locale), 'info');
      return;
    }

    turn.given = result.value;
    if (result.status === 'correct') {
      this.finishTurn(true);
      return;
    }

    turn.tries += 1;
    this.panel.clearAnswer();
    // Solo el primer fallo de cada cuenta cuesta: luego llegan las pistas, como siempre.
    if (turn.tries === 1) this.creatureStrikes();
    else this.taunt();
    if (outOfHearts(this.hearts)) {
      // Sin corazones: se enseña la respuesta y la criatura se escapa al acabar el turno.
      this.panel.showFeedback(`${tr('reveal', locale)} ${turn.exercise.answer}.`, 'info');
      this.finishTurn(false);
      return;
    }
    if (turn.tries >= BATTLE.maxTries) {
      const reveal = `${tr('reveal', locale)} ${turn.exercise.answer}.`;
      this.panel.showFeedback(reveal, 'info');
      // Se queda en el panel de acciones hasta que el niño elija otra cosa, también tras los ajustes.
      this.revealed = turn.exercise.answer;
      this.finishTurn(false);
      return;
    }
    // Cada fallo trae la siguiente pista automáticamente.
    this.showNextHint(tr('wrong', locale));
  }

  private showNextHint(prefix?: string): void {
    const turn = this.turn;
    if (!turn || this.busy) return;
    const level = Math.min(3, turn.hintLevel + 1) as Hint['level'];
    turn.hintLevel = level;
    const hint = getHint(turn.exercise, level, this.progress.locale).text;
    this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
  }

  private finishTurn(correct: boolean): void {
    const turn = this.turn;
    if (!turn) return;
    this.busy = true;
    const helped = turn.tries > 0 || turn.hintLevel > 0;
    const skill = turn.exercise.skill;
    // Para la nota solo cuenta acertar a la primera sin pista. El tiempo no se mira.
    if (turn.examIndex !== undefined) this.exam?.answers.push({ skill, firstTry: correct && !helped });

    const skillBefore = this.progress.profile[skill];
    const wasMastered = isMastered(skillBefore);
    const wardrobeBefore = wardrobeOf(this.progress);
    this.progress.profile = applyAnswer(this.progress.profile, skill, { correct, helped, slot: turn.slot });
    const score = scoreAnswer({
      correct,
      difficulty: turn.exercise.difficulty,
      streak: this.streak,
      helped,
      // Sin tiempo no se mide: no hay bonus de rapidez, pero los puntos no bajan.
      elapsedMs: this.progress.settings.timed ? performance.now() - turn.startedAt : undefined,
    });
    this.streak = correct ? this.streak + 1 : 0;
    if (correct) {
      const scored = scoreHit(this.hearts);
      this.hearts = scored.state;
      if (scored.gotShield) {
        this.time.delayedCall(900, () => banner(tr('shieldGot', this.progress.locale), 'streak', 1800));
        this.refreshHearts();
      }
    }
    // Límite diario: lo ya dominado da Cifras hasta un tope; lo que cuesta, un extra (#13).
    const earned = addAnswerCoins(this.progress, score.total, skillBefore, turn.slot);
    if (earned.capped && !this.capNoticeShown) {
      this.capNoticeShown = true;
      banner(tr('coinCapReached', this.progress.locale), 'info', 2600);
    }
    // Misiones del día: acertar (fallar no cuenta ni resta).
    const missionsDone = applyMissionEvent(this.progress, { type: 'answer', correct, operator: turn.exercise.operator, strong: turn.strong });
    for (const m of missionsDone) banner(`${tr('missionDone', this.progress.locale)} +${m.reward} ${tr('coins', this.progress.locale)}`, 'win', 2200);
    // La XP solo sube (fallar da 0) y no mira el tiempo ni la racha; el nivel sale de ella.
    const levelBefore = levelForXp(this.progress.xp);
    this.progress.xp += xpForAnswer({ correct, difficulty: turn.exercise.difficulty, helped });
    const levelAfter = levelForXp(this.progress.xp);

    const locale = this.progress.locale;
    if (correct) {
      const operator = turn.exercise.operator;
      const weak = this.creature ? damageMultiplier(this.creature, operator) : 1;
      // Lo que hace el hechizo contra lo que anuncia la criatura (duelo «Leer al bicho»).
      const spell = castDuelSpell(turn.spell ?? 'chispa', this.intent, weak);
      const damage = spell.damage;
      if (spell.stopped) this.intentStopped = true;
      if (spell.shield) {
        this.hearts = raiseShield(this.hearts);
        this.refreshHearts();
      }
      if (this.creature && !turn.rescue) {
        if (turn.strong) this.studyHits.strong = true;
        if (weak > 1 && damage > 0) this.studyHits.weak = true;
      }
      const weakNote = weak > 1 && damage > 0 && this.showWeakness ? ` · ${tr(operator === '+' ? 'weakHitAdd' : operator === '-' ? 'weakHitSub' : operator === '*' ? 'weakHitMult' : 'weakHitDiv', locale)}` : '';
      // Sin teclado, para que el hechizo se vea grande.
      this.panel.showCasting(`${tr('correct', locale)} +${earned.coins} ${tr('coins', locale)}${earned.bonus > 0 ? ` (${trf('coinEffortBonus', locale, { n: earned.bonus })})` : ''}${weakNote}`);
      if (turn.rescue && this.creature) {
        // Rescatar no hace daño ni da ventaja: solo guarda la criatura (sin duplicar) y termina el combate.
        const had = this.progress.collection.some((e) => e.id === this.creature?.id);
        this.progress.collection = addToCollection(this.progress.collection, this.creature.id, new Date().toISOString().slice(0, 10), this.shiny);
        this.rescuedNow = had ? 'again' : 'new';
        if (this.shiny) this.time.delayedCall(1200, () => banner(tr('shinyRescued', locale), 'win', 2400));
      } else if (spell.shield) {
        // Escudo: no sale hacia la criatura; la burbuja aparece alrededor del personaje.
        this.time.delayedCall(200, () => {
          sfx('quest');
          this.heroCast();
          floatText(this.player.home.x, this.player.home.y - 60, tr('duelShieldUp', locale), 'info', GAME_WIDTH);
          burst(this, this.player.home.x, this.player.home.y, 'star', 10);
        });
      } else {
        // Un momento para que el combate crezca al quitar el teclado, y sale el hechizo.
        this.time.delayedCall(200, () => {
          sfx(turn.strong ? 'bolt' : 'spark');
          this.heroCast();
          castSpell(this, { x: this.player.home.x + 30, y: this.player.home.y - 20 }, this.enemy.home, turn.strong, () => {
            if (spell.dodged) {
              floatText(this.enemy.home.x, this.enemy.home.y - 50, tr('duelHidden', locale), 'info', GAME_WIDTH);
              burst(this, this.enemy.home.x, this.enemy.home.y, 'puff', 10);
              return;
            }
            this.hit(this.enemy, damage, turn.strong);
            if (spell.stopped) floatText(this.enemy.home.x, this.enemy.home.y - 80, tr('duelStopped', locale), 'info', GAME_WIDTH);
          });
        });
      }
      sfx('correct');
      this.buddyCheer();
      if (this.streak >= 3) banner(`${tr('streak', locale)} ×${this.streak}!`, 'streak', 1100);
    }
    // La gema se gana al cruzar el umbral jugando: lo que da la prueba de nivel no cuenta.
    if (!wasMastered && isMastered(this.progress.profile[skill]) && !this.progress.gems.includes(skill)) {
      this.progress.gems.push(skill);
      this.panel.showFeedback(`${tr('gem', locale)} ${getSkill(skill).name[locale]}`, 'good');
      showGemCelebration(getSkill(skill), locale);
    }
    saveProgress(this.progress);
    this.refreshHud();
    showNewItems(earnedSince(wardrobeBefore, this.progress), this.progress);
    if (levelAfter > levelBefore) {
      const ui = document.getElementById('ui');
      if (ui) showLevelUp(ui, levelAfter, locale, this.progress.settings.autoVoice);
    }
    this.reportAnswer(turn, helped);

    // Se espera a que llegue el hechizo antes de seguir; luego la criatura hace lo que anunció.
    this.time.delayedCall(correct && !turn.rescue ? 1400 : 900, () => {
      if (this.boss && this.enemy.hp <= 0 && this.bossPhase < BOSS.scales.length - 1) return void this.nextBossPhase();
      if (this.rescuedNow || this.enemy.hp <= 0) return this.endBattle(true);
      if (outOfHearts(this.hearts)) return this.endBattle(false);
      this.creatureActs(() => this.afterCreatureActs(correct));
    });
  }

  /**
   * El final del turno del duelo: un golpe fuerte que no ha caído rebota en el
   * escudo o se esquiva, y si iba a curarse (y no se ha enredado), se cura.
   * Nunca quita corazones: eso solo lo hace un fallo.
   */
  private creatureActs(done: () => void): void {
    const locale = this.progress.locale;
    const end = endTurn(this.intent, { stopped: this.intentStopped, shield: this.hearts.shield, smashLanded: this.smashLanded });
    const enemy = this.enemy;
    if (end.bounce > 0) {
      this.hearts = useShield(this.hearts);
      this.refreshHearts();
      sfx('hit');
      const land = (): void => {
        floatText(this.player.home.x, this.player.home.y - 40, tr('duelBounce', locale), 'info', GAME_WIDTH);
        burst(this, this.player.home.x + 30, this.player.home.y, 'star', 12);
        this.hit(enemy, end.bounce, true);
      };
      if (reducedMotion()) land();
      else
        this.tweens.add({
          targets: enemy.sprite,
          x: enemy.home.x - 70,
          y: enemy.home.y + 20,
          duration: 180,
          yoyo: true,
          ease: 'Quad.easeIn',
          onYoyo: land,
          onComplete: () => enemy.sprite.setPosition(enemy.home.x, enemy.home.y),
        });
      this.time.delayedCall(1000, done);
      return;
    }
    if (end.dodgedSmash) {
      floatText(this.player.home.x, this.player.home.y - 40, tr('duelDodged', locale), 'info', GAME_WIDTH);
      if (!reducedMotion()) this.tweens.add({ targets: this.player.sprite, y: this.player.home.y - 18, duration: 140, yoyo: true, onComplete: () => this.player.sprite.setY(this.player.home.y) });
      this.time.delayedCall(700, done);
      return;
    }
    if (end.heal > 0 && enemy.hp > 0) {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + end.heal);
      this.drawBar(enemy);
      this.refreshGrey();
      sfx('quest');
      floatText(enemy.home.x, enemy.home.y - 50, `+${end.heal}`, 'info', GAME_WIDTH);
      burst(this, enemy.home.x, enemy.home.y, 'star', 8);
      this.time.delayedCall(800, done);
      return;
    }
    done();
  }

  /** Tras lo que hace la criatura: fin del combate o el siguiente turno, con lo que anuncia ahora. */
  private afterCreatureActs(correct: boolean): void {
    if (this.boss && this.enemy.hp <= 0 && this.bossPhase < BOSS.scales.length - 1) return void this.nextBossPhase();
    if (this.enemy.hp <= 0) return this.endBattle(true);
    this.chooseIntent(this.intent);
    if (this.tutorial && !this.tutorial.hit && correct) {
      this.tutorial.hit = true;
      void playScenes(['first-battle-hit']);
    }
    this.busy = false;
    this.turn = undefined;
    this.showActions();
  }

  /**
   * Manda la respuesta al servidor, que la corrige con la misma lógica y manda sobre el dominio.
   * La copia local ya se aplicó para que se vea al instante; sin red o con error se queda tal cual.
   */
  private reportAnswer(turn: Turn, helped: boolean): void {
    if (turn.given === undefined) return;
    const progress = this.progress;
    void sendAnswer(progress, {
      kind: 'answer',
      skill: turn.exercise.skill,
      seed: String(turn.seed),
      given: turn.given,
      exercise: exerciseView(turn.exercise),
      helped,
      slot: turn.slot,
      hintsUsed: turn.hintLevel,
      ...(turn.examIndex !== undefined && this.exam ? { exam: { id: this.exam.id, region: this.exam.region, index: turn.examIndex } } : {}),
    }).then((skills) => {
      if (!skills) return;
      applyServerSkills(progress, skills);
      if (this.scene.isActive()) this.refreshHud();
    });
  }

  private hit(target: Fighter, damage: number, strong = false): void {
    // Durante la prueba de clase la criatura aguanta hasta la última pregunta.
    const floor = target === this.enemy && this.classExamRunning() ? 1 : 0;
    target.hp = Math.max(Math.min(floor, target.hp), target.hp - damage);
    this.drawBar(target);
    const isEnemy = target === this.enemy;
    floatText(target.home.x, target.home.y - (isEnemy ? 50 : 30), `-${damage}`, strong ? 'big' : 'damage', GAME_WIDTH);
    if (isEnemy) {
      sfx('hit');
      this.refreshGrey();
      burst(this, target.home.x, target.home.y, 'spark', strong ? 22 : 12);
      // Se le cae un poco de borrón.
      burst(this, target.home.x, target.home.y - 20, 'puff', 6);
      if (strong && !reducedMotion()) this.cameras.main.shake(180, 0.012);
    } else {
      sfx('enemyHit');
    }
    if (reducedMotion()) return;
    const sprite = target.sprite;
    sprite.setTintFill(0xffffff);
    this.time.delayedCall(90, () => sprite.clearTint());
    this.tweens.add({ targets: sprite, x: target.home.x + (isEnemy ? 8 : -6), duration: 50, yoyo: true, repeat: 2, onComplete: () => sprite.setX(target.home.x) });
  }

  /** El personaje da un saltito al lanzar el hechizo. */
  /** El compañero, detrás del personaje y algo más pequeño. */
  private createBuddy(): void {
    this.buddy = undefined;
    const chosen = this.progress.companion;
    if (!chosen) return;
    const def = ALL_CREATURES.find((c) => c.id === chosen.id);
    if (!def) return;
    const key = chosen.shiny ? shinySprite(def.sprite) : def.sprite;
    if (!this.textures.exists(key)) return;
    this.buddy = this.add.image(HERO_AT.x - 66, HERO_AT.y + 16, key, 0).setScale(1.6).setDepth(-0.5);
    if (reducedMotion()) return;
    let frame = 0;
    const buddy = this.buddy;
    this.time.addEvent({ delay: 340, loop: true, callback: () => buddy.setFrame((frame = (frame + 1) % 8)) });
  }

  /** Al acertar, el compañero da un salto de alegría. Solo es ánimo: no cambia el daño. */
  private buddyCheer(): void {
    const buddy = this.buddy;
    if (!buddy || reducedMotion()) return;
    const y = HERO_AT.y + 16;
    this.tweens.add({ targets: buddy, y: y - 18, duration: 160, yoyo: true, repeat: 1, ease: 'Quad.easeOut', onComplete: () => buddy.setY(y) });
  }

  private heroCast(): void {
    if (reducedMotion()) return;
    const hero = this.player.sprite;
    this.tweens.add({ targets: hero, y: this.player.home.y - 14, duration: 140, yoyo: true, ease: 'Quad.easeOut', onComplete: () => hero.setY(this.player.home.y) });
  }

  /** Al fallar, la criatura se ríe dando botes: una burla amable, nunca un castigo. */
  private taunt(): void {
    sfx('wrong');
    if (reducedMotion()) return;
    const enemy = this.enemy.sprite;
    this.tweens.add({ targets: enemy, y: this.enemy.home.y - 10, duration: 120, yoyo: true, repeat: 1, onComplete: () => enemy.setY(this.enemy.home.y) });
  }

  /**
   * Tras un fallo, la criatura se lanza contra el personaje: el escudo para el
   * golpe; si no, se pierde un corazón. En el primer combate (el tutorial)
   * nunca se baja de un corazón.
   */
  private creatureStrikes(): void {
    const locale = this.progress.locale;
    const before = this.hearts;
    // El golpe fuerte (duelo) quita 2; si el escudo lo para, rebota y le hace daño a ella.
    const smash = this.intent === 'smash' && !this.smashLanded;
    if (this.intent === 'smash') this.smashLanded = true;
    const { state, blocked } = takeHit(before, smash ? DUEL.missHearts.smash : 1);
    // En el primer combate y durante la prueba de clase (que tiene que llegar a las 12) no se baja de un corazón.
    const floor = this.tutorial !== undefined || this.classExamRunning();
    this.hearts = floor && !blocked && state.hearts < 1 ? { ...state, hearts: 1 } : state;
    const lost = this.hearts.hearts < before.hearts;
    const land = (): void => {
      burst(this, this.player.home.x, this.player.home.y, 'puff', 10);
      if (blocked) {
        sfx('hit');
        floatText(this.player.home.x, this.player.home.y - 40, tr(smash ? 'duelBounce' : 'shieldBlock', locale), 'info', GAME_WIDTH);
        if (smash) this.time.delayedCall(250, () => this.hit(this.enemy, DUEL.bounce, true));
      } else {
        sfx('enemyHit');
        const gone = before.hearts - this.hearts.hearts;
        if (lost) floatText(this.player.home.x, this.player.home.y - 40, gone > 1 ? `−${gone}♥` : '−♥', 'damage', GAME_WIDTH);
        this.heroHurt();
      }
      this.refreshHearts();
      if (lost) this.pulseLostHeart();
      if (lost && this.hearts.hearts === 1) banner(tr('lastHeart', locale), 'info', 1600);
    };
    sfx('wrong');
    const enemy = this.enemy.sprite;
    if (reducedMotion()) return land();
    this.tweens.add({
      targets: enemy,
      x: this.enemy.home.x - 70,
      y: this.enemy.home.y + 20,
      duration: 180,
      yoyo: true,
      ease: 'Quad.easeIn',
      onYoyo: land,
      onComplete: () => enemy.setPosition(this.enemy.home.x, this.enemy.home.y),
    });
  }

  /** El personaje recibe el golpe: parpadea y se echa un poco atrás. */
  private heroHurt(): void {
    if (reducedMotion()) return;
    const sprite = this.player.sprite;
    sprite.setTintFill(0xffffff);
    this.time.delayedCall(90, () => sprite.clearTint());
    this.tweens.add({ targets: sprite, x: this.player.home.x - 8, duration: 60, yoyo: true, repeat: 2, onComplete: () => sprite.setX(this.player.home.x) });
    this.cameras.main.shake(140, 0.006);
  }

  /** Sin corazones: la criatura se ríe, da un salto y se va corriendo. */
  private creatureEscapes(): void {
    sfx('wrong');
    burst(this, this.enemy.home.x, this.enemy.home.y, 'puff', 14);
    // Su barra no se va corriendo con ella.
    this.enemy.bar.setVisible(false);
    const enemy = this.enemy.sprite;
    if (reducedMotion()) {
      enemy.setAlpha(0);
      return;
    }
    this.tweens.chain({
      targets: enemy,
      tweens: [
        { y: this.enemy.home.y - 24, duration: 160, yoyo: true, repeat: 1, ease: 'Quad.easeOut' },
        { x: GAME_WIDTH + 100, duration: 700, ease: 'Quad.easeIn' },
      ],
    });
  }

  /** Victoria: la criatura recupera todo el color, salta de alegría, estrellas y confeti. */
  private celebrate(rescued: boolean): void {
    const locale = this.progress.locale;
    const name = this.creature?.name[locale];
    sfx(rescued ? 'rescue' : 'win');
    this.grey?.reset();
    banner(name ? `${name} ${tr('shine', locale)}` : tr('victory', locale), 'win', 2400);
    confetti();
    const enemy = this.enemy.sprite;
    burst(this, this.enemy.home.x, this.enemy.home.y, 'star', 24);
    if (reducedMotion()) return;
    this.tweens.add({ targets: enemy, y: this.enemy.home.y - 26, duration: 220, yoyo: true, repeat: 2, ease: 'Quad.easeOut' });
    this.time.delayedCall(1400, () => {
      // Se va contenta dando saltos (o se queda a tu lado si la has rescatado).
      if (rescued) this.tweens.add({ targets: enemy, x: this.player.home.x + 70, y: this.player.home.y + 10, scale: 2, duration: 700, ease: 'Sine.easeInOut' });
      else this.tweens.add({ targets: enemy, x: GAME_WIDTH + 80, y: this.enemy.home.y - 30, duration: 900, ease: 'Sine.easeIn' });
    });
  }

  /** Apunta el combate en la ficha de estudio (#145) y lo cuenta con carteles después de la celebración. */
  private noteStudy(): void {
    if (!this.creature) return;
    const locale = this.progress.locale;
    const companion = this.progress.companion?.id;
    const out = recordStudy(this.progress.study, {
      creature: this.creature.id,
      rescued: this.rescuedNow !== undefined,
      strong: this.studyHits.strong,
      weak: this.studyHits.weak,
      weather: currentWeather(this.progress.at),
      dayTime: currentDayTime(),
      ...(companion ? { companion } : {}),
    });
    this.progress.study = out.state;
    saveProgress(this.progress);
    const messages: string[] = [];
    for (const id of out.completed) messages.push(trf('studyComplete', locale, { name: getCreature(id).name[locale] }));
    if (out.completed.length === 0) {
      const first = out.newTasks[0];
      if (first) messages.push(trf('studyTaskDone', locale, { name: getCreature(first.creature).name[locale] }));
    }
    if (out.rankUp !== undefined) messages.push(trf('studyRankUp', locale, { rank: EXPLORER_RANKS[out.rankUp]?.name[locale] ?? '' }));
    // Después del cartel de la victoria (y del de «sin perder corazones», si lo hay).
    const start = isPerfect(this.hearts) ? 5000 : 2700;
    messages.forEach((m, i) => this.time.delayedCall(start + i * 2300, () => banner(m, 'win', 2100)));
  }

  /** Ganar sin perder ningún corazón: unas Cifras de más y un cartel. */
  private rewardPerfect(): void {
    if (!isPerfect(this.hearts)) return;
    const bonus = perfectBonus(this.boss);
    this.progress.coins += bonus;
    saveProgress(this.progress);
    this.refreshHud();
    const locale = this.progress.locale;
    this.heartsLabel?.classList.add('hearts-perfect');
    this.time.delayedCall(this.boss ? 3200 : 2600, () => banner(trf('perfectBattle', locale, { n: bonus }), 'streak', 2200));
  }

  /** Nombre de quien se enfrenta al niño (criatura o jefe). */
  private get enemyName(): string {
    const locale = this.progress.locale;
    return this.boss ? characterName(this.bossInfo.character)[locale] : (this.creature?.name[locale] ?? tr('creatureFallback', locale));
  }

  /** Brillante: solo cambia el dibujo (#101). La vida, el daño y los ejercicios son los de siempre. */
  private get shiny(): boolean {
    return !this.boss && this.encounter?.data.shiny === true;
  }

  private get creatureTexture(): string | undefined {
    if (!this.creature) return undefined;
    return this.shiny ? shinySprite(this.creature.sprite) : this.creature.sprite;
  }

  /** Solo para desarrollo (`src/dev`): gana el combate de un toque, sin contar respuestas. */
  devWin(): void {
    if (this.busy || this.enemy.hp <= 0) return;
    this.busy = true;
    this.turn = undefined;
    if (this.boss) this.bossPhase = BOSS.scales.length - 1;
    this.hit(this.enemy, this.enemy.hp);
    this.time.delayedCall(400, () => this.endBattle(true));
  }

  private endBattle(won: boolean): void {
    const locale = this.progress.locale;
    this.won = won;
    if (won) this.rewardPerfect();
    const exam = this.finishExam();
    if (won && this.boss) return this.bossDefeated(exam);
    if (won) this.celebrate(this.rescuedNow !== undefined);
    if (won) this.noteStudy();
    else this.creatureEscapes();
    // Perder seguidas cuenta para el corazón de más; ganar lo pone a cero.
    const losses = (this.registry.get(LOSS_STREAK_KEY) as number | undefined) ?? 0;
    this.registry.set(LOSS_STREAK_KEY, won ? 0 : losses + 1);
    // Perder no quita nada: ni monedas ni dominio. La criatura solo se escapa.
    const rescued = this.rescuedNow;
    const coins = `${this.progress.coins} ${tr('coins', locale)}`;
    this.panel.showResult(
      rescued ? tr('rescued', locale) : won ? tr('victory', locale) : trf('escaped', locale, { name: this.enemyName }),
      rescued ? `${tr(rescued === 'new' ? 'rescuedNew' : 'rescuedAgain', locale)} ${coins}` : won ? coins : `${tr('escapedNote', locale)} ${coins}`,
      this.encounter ? tr('backToMap', locale) : tr('nextBattle', locale),
      exam,
    );
  }

  /** Vuelve al mapa, a la casilla donde saltó el combate. Ganar o perder da igual: no se quita nada. */
  private returnToWorld(): void {
    const encounter = this.encounter;
    const world = this.registry.get(WORLD_STATE_KEY) as WorldState | undefined;
    // Las criaturas del mapa se van al acabar; los combates de la historia (−1) no son del mapa.
    if (encounter && world && encounter.wandererId >= 0) {
      world.wildlife = endEncounter(regionSpec(this.progress.at).wildlife, world.wildlife, encounter.wandererId);
    }
    if (this.won) {
      for (const m of applyMissionEvent(this.progress, { type: 'battleWon', rescued: this.rescuedNow !== undefined, guest: this.creature?.guest !== undefined })) {
        banner(`${tr('missionDone', this.progress.locale)} +${m.reward} ${tr('coins', this.progress.locale)}`, 'win', 2200);
      }
      saveProgress(this.progress);
    }
    if (encounter) {
      const result: BattleResult = { won: this.won, rescued: this.rescuedNow !== undefined, story: encounter.story ?? { where: 'wild' } };
      this.registry.set(BATTLE_RESULT_KEY, result);
    }
    this.scene.start('world');
  }

  /** Combate de la historia (primer rescate, cristal, jefe) o undefined. */
  private storyBattle: StoryBattle | undefined;
  private boss = false;
  private bossPhase = 0;
  /** Prueba del jefe en curso, o undefined (#136). */
  private exam: BossExam | undefined;
  private won = false;
  /** Explicaciones de Uni en el primer combate (cada una sale una vez). */
  private tutorial: { tip: boolean; hit: boolean; rescue: boolean } | undefined;

  /** El Borrón se encoge y empieza otra fase; un amigo rescatado ayuda con una chispa. */
  private async nextBossPhase(): Promise<void> {
    this.bossPhase += 1;
    const scale = BOSS.scales[this.bossPhase] ?? 2.5;
    sfx('enemyHit');
    burst(this, this.enemy.home.x, this.enemy.home.y, 'puff', 30);
    if (!reducedMotion()) {
      this.cameras.main.shake(300, 0.01);
      this.tweens.add({ targets: this.enemy.sprite, scale, duration: 600, ease: 'Back.easeIn' });
    } else this.enemy.sprite.setScale(scale);
    if (this.bossPhase === 1) await playScenes([this.bossInfo.shrinks]);
    this.enemy.hp = this.enemy.maxHp;
    this.drawBar(this.enemy);
    this.refreshGrey();
    await this.friendHelps();
    // Fase nueva, patrón nuevo: empieza desde su primer paso.
    this.intentTurn = 0;
    this.chooseIntent(undefined);
    this.busy = false;
    this.turn = undefined;
    this.showActions();
  }

  /** Una criatura rescatada sale a ayudar: lanza una chispa sin ejercicio (se la ganó el niño al rescatarla). */
  private friendHelps(): Promise<void> {
    // Si hay compañero, es él quien sale a ayudar (el mismo que ya está al lado, sin duplicarlo).
    const ids = this.progress.companion ? [this.progress.companion.id] : this.progress.collection.map((c) => c.id);
    const friend = ALL_CREATURES.find((c) => c.id === ids[(this.bossPhase - 1) % Math.max(1, ids.length)]);
    if (!friend) return Promise.resolve();
    const locale = this.progress.locale;
    banner(`${friend.name[locale]} ${tr('friendHelps', locale)}`, 'info', 1600);
    const own = this.buddy;
    const sprite = own ?? this.add.image(this.player.home.x - 60, this.player.home.y + 10, friend.sprite, 0).setScale(2);
    return new Promise((resolve) => {
      this.time.delayedCall(600, () => {
        sfx('spark');
        castSpell(this, { x: sprite.x, y: sprite.y - 10 }, this.enemy.home, false, () => {
          this.hit(this.enemy, BATTLE.sparkDamage);
          this.time.delayedCall(500, () => {
            if (sprite !== own) sprite.destroy();
            resolve();
          });
        });
      });
    });
  }

  /** El jefe de la región donde está el niño (Gran Borrón, Gran Enredo…). */
  private get bossInfo(): BossInfo {
    return regionStory(this.progress.at).boss;
  }

  /** Fin del jefe: se encoge del todo y se convierte en lo que era (Borroncito, Ovillo). */
  /**
   * Cierra la prueba del jefe: guarda la mejor marca (nunca baja) y devuelve el
   * texto amable para el niño (estrellas y un ánimo, sin números), o undefined.
   */
  private finishExam(): { stars: string; note: string } | undefined {
    const exam = this.exam;
    this.exam = undefined;
    if (!exam) return undefined;
    if (exam.kind === 'class') markClassExamDone();
    const result = gradeExam(exam.answers);
    if (!result) return undefined;
    const before = this.progress.exams[exam.region];
    const best = bestExam(before, { stars: result.stars, percent: result.percent, date: new Date().toISOString().slice(0, 10) });
    this.progress.exams = { ...this.progress.exams, [exam.region]: best };
    saveProgress(this.progress);
    return this.examText(result, before !== undefined && best !== before, exam.kind);
  }

  /** La prueba de clase sigue: aún faltan respuestas de la cola. */
  private classExamRunning(): boolean {
    const exam = this.exam;
    return exam?.kind === 'class' && exam.answers.length < exam.queue.length;
  }

  private examText(result: ExamResult, record: boolean, kind: BossExam['kind']): { stars: string; note: string } {
    const locale = this.progress.locale;
    const stars = `${tr(kind === 'class' ? 'classExamStars' : 'examStars', locale)} ${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)}`;
    const { best, toPractise } = examHighlights(result);
    const name = (block: string): string => CURRICULUM_BLOCKS.find((b) => b.id === block)?.name[locale] ?? block;
    const parts: string[] = [];
    if (record) parts.push(tr('examRecord', locale));
    if (best) parts.push(trf('examBest', locale, { block: name(best) }));
    if (toPractise) parts.push(trf('examPractise', locale, { block: name(toPractise).toLowerCase() }));
    return { stars, note: parts.join(' ') };
  }

  private bossDefeated(exam?: { stars: string; note: string }): void {
    const locale = this.progress.locale;
    sfx('win');
    confetti(120);
    burst(this, this.enemy.home.x, this.enemy.home.y, 'star', 40);
    banner(tr('bossDone', locale), 'win', 3000);
    this.enemy.sprite.setTexture(mapSpriteKey(this.bossInfo.becomes));
    this.grey?.reset();
    if (!reducedMotion()) this.tweens.add({ targets: this.enemy.sprite, scale: 4, y: this.enemy.home.y + 20, duration: 600, ease: 'Back.easeOut' });
    this.panel.showResult(tr('bossDone', locale), `${this.progress.coins} ${tr('coins', locale)}`, tr('backToMap', locale), exam);
  }

  private settingsOpen = false;
  /** Si en este combate se ha rescatado a la criatura: nueva en la colección o ya la tenía. */
  private rescuedNow: 'new' | 'again' | undefined;
  /** Respuesta revelada tras agotar los intentos; se muestra en las acciones hasta el siguiente turno. */
  private revealed: number | undefined;

  private openSettings(): void {
    const ui = document.getElementById('ui');
    if (!ui || this.settingsOpen) return;
    this.settingsOpen = true;
    new SettingsPanel(ui, this.progress, {
      onChange: () => {
        // Cada cambio se aplica y se guarda al instante.
        applySettings(this.progress.settings);
        saveProgress(this.progress);
        this.panel.setLocale(this.progress.locale);
        this.panel.setAutoVoice(this.progress.settings.autoVoice);
        this.refreshCreatureLabels();
        this.refreshHud();
      },
      onClose: () => {
        this.settingsOpen = false;
        this.showActions();
      },
      onDeleted: () => {
        // Datos borrados: de vuelta a la pantalla de apodo, como un niño nuevo.
        this.settingsOpen = false;
        this.scene.start('nickname');
      },
    });
  }

  private refreshHud(): void {
    const skill = currentSkill(this.progress.profile);
    this.hud.update({
      locale: this.progress.locale,
      coins: this.progress.coins,
      xp: this.progress.xp,
      gems: this.progress.gems.length,
      skillName: getSkill(skill).name[this.progress.locale],
      mastery: this.progress.profile[skill].mastery,
    });
  }
}
