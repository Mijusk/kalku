import Phaser from 'phaser';
import { castleHintPicture } from '../ui/motifHint';
import { showGemCelebration } from '../ui/gemCelebration';
import { closeSceneDialog, dialogOpen } from '../ui/DialogBox';
import { CREATURE_FRAMES } from '@kalku/art';
import {
  answerText,
  digitalTime,
  applyAnswer,
  checkAnswer,
  createRng,
  currentSkill,
  generateExercise,
  getHint,
  getSkill,
  isMastered,
  levelForXp,
  operatorSign,
  randomSeed,
  scoreAnswer,
  uniGuide,
  xpForAnswer,
  type Exercise,
  type Hint,
  type Locale,
  type Operator,
  type Rng,
  type SkillId,
  type Slot,
} from '@kalku/exercises';
import {
  CALM,
  easierSkill,
  isFrustrated,
  noteCorrect,
  noteMiss,
  noteTap,
  type FrustrationState,
  recordRescue,
  rescuesOf,
  shinyDue,
  SHINY_RESCUES,
  chooseCompanion,
  companionStrike,
  companionStrikeDue,
  companionStrikes,
  growthOf,
  growthStage,
  type GrowthBattle,
  canRescue,
  classSessionSkill,
  countEncounter,
  CREATURES,
  getCreature,
  outOfHearts,
  perfectBonus,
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
  canIdle,
  cardEffect,
  firstHitScene,
  cardExercise,
  challengeDamage,
  knowledgeLevel,
  levelUpHeal,
  healSaved,
  chainCuts,
  chainLinks,
  chargeMeter,
  creatureAction,
  dealCards,
  resultCards,
  DUEL,
  duelButtons,
  duelKit,
  gestureGain,
  guardableOperators,
  healHeart,
  helpState,
  idleAfter,
  linkDamage,
  meterFull,
  meterSize,
  nextIntent,
  forecastIntent,
  nextPhaseWildcards,
  raiseShield,
  rescuableDamage,
  shieldChoices,
  spendMeter,
  spendWildcard,
  startWildcards,
  upgradeOfCastle,
  useShield,
  wildcardsLeft,
  type Card,
  type CardIcon,
  type ChainLink,
  type DuelButton,
  type DuelKit,
  type Intent,
  type IntentContext,
  type IntentId,
  type MeterState,
  type Parry,
  type WildcardBattle,
  type Wildcards,
  afterHeartsLost,
  afterParry,
  buttonHeal,
  cardBonus,
  chainStun,
  chalkBonus,
  countComboMisses,
  drumBeats,
  drumPower,
  drumRhythm,
  dropLinks,
  duelGear,
  endBattleGear,
  endTurnGear,
  findCombo,
  GADGET_FX,
  gadgetLevel,
  gadgetsOwned,
  gearBounce,
  gearLinkDamage,
  gearParry,
  getBigGadget,
  getCombo,
  kitWithGear,
  knotRefund,
  nextPhaseGadgets,
  NO_GEAR,
  parryGain,
  rescueGain,
  rescueRatio,
  reserveSize,
  shieldTwist,
  startGadgetBattle,
  uniComboHints,
  useShare,
  withSpecial,
  writeChalk,
  winRematch,
  type ComboId,
  type DuelGear,
  type GadgetBattle,
  type ShieldTwist,
  afterFree,
  afterQuestion,
  battleTally,
  checkMania,
  createMania,
  createRescueSpark,
  creatureMania,
  creatureMood,
  FAMILY_REACTION,
  GUARDIAN_ROUND_START,
  guardianStep,
  HIT_FEEL,
  isSparkExact,
  MANIA_ICON,
  maniaHit,
  maniaTypes,
  nextGuardianPhase,
  orderStep,
  questionParry,
  sparkHint,
  sparkSolutions,
  sparkValue,
  streakNote,
  type CreatureMood,
  type GuardianRound,
  type GuardianStep,
  type ManiaChallenge,
  type ManiaId,
  type RescueSpark,
  type TallyEntry,
} from '@kalku/content';
import { announceGadgets } from '../gadgetNews';
import { makeCard, exerciseSeed } from '@kalku/content';
import { notePlacement, placementCardSkill } from '../placementRest';
import { climbFloor, EMPTY_METER, loseFloor, summitPrize, TOWER, towerCards, towerHp, towerIntent, towerToday, towerWildcards } from '@kalku/content';
import { TOWER_RULE_ICON, towerRuleText } from '../towerText';
import { corroOpen, trainMine } from '../corroStore';
import { LENS_GLYPH } from '../ui/corroViews';
import { currentDayTime, currentWeather } from '../sky';
import { endEncounter, regionSpec } from '@kalku/world';
import { ANIMATION_MS, creatureStageTexture } from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { applyServerSkills, applySettings, loadProgress, saveProgress, SHIELD_LEARNED, type PlayerProgress } from '../progress';
import { exerciseView, sendAnswer } from '../sync';
import { playMusic, sfx, sfxNote, type TuneId } from '../audio/sound';
import { applyMissionEvent } from '../missions';
import { ExercisePanel, type DuelChoice, type ManiaOption, type ManiaView, type UniView } from '../ui/ExercisePanel';
import { hasVoice, speak } from '../speech';
import { noteSessionAnswer, noteSessionRescue } from '../session';
import { banner, clearFx, confetti, floatGlyph, floatText, reducedMotion } from '../ui/fx';
import { glyph, glyphHtml, heartRow, icon, iconButton, iconHtml, richText, type Glyph } from '../ui/icons';
import { flushGrowthNews, growCompanion, queueGrowthNews } from '../growthNews';
import { burst, castSpell, drawBattleBackground, drawPlatform, ensureFxTextures, FX_TEXTURES } from './battleFx';
import { battleGameSize, battleLayout, fitGameView, SHORT_BATTLE } from './battleLayout';
import { Hud } from '../ui/Hud';
import { showLevelUp } from '../ui/LevelUp';
import { showNewItems } from '../ui/itemToast';
import { addAnswerCoins, earnedSince, wardrobeOf } from '../items';
import { SettingsPanel } from '../ui/SettingsPanel';
import { BATTLE_RESULT_KEY, CASTLE_RESULT_KEY, PENDING_OUTCOME_KEY, TOWER_METER_KEY, TOWER_RESULT_KEY, WORLD_STATE_KEY, type BattleResult, type CastleResult, type EncounterData, type StoryBattle, type TowerBattle, type TowerMeter, type TowerResult, type WorldState } from '../worldState';
import { characterName, CREATURES as ALL_CREATURES, regionStory, shinySprite, type BossInfo } from '@kalku/content';
import { mapSpriteKey } from '../art/textures';
import { playScenes } from '../storyFlow';
import { activeClassExam, activeSessionSkill, activeWeekFocus, markClassExamDone } from '../classSession';
import { bestExam, CURRICULUM_BLOCKS, EXAM_HALF, examHighlights, examQueue, examQueueAtLevel, examQueueForChild, gradeExam, type ExamAnswer, type ExamResult } from '@kalku/content';
import { examExercise, examQuestionSeed } from '@kalku/content';
import { castleExamQueueAtLevel, castleExamQueueForChild, castleProgress, getCastle, GUARDIAN, guardianLosses, guardianSmash, loseGuardian, rematchQueue, winCastle, type CastleDefinition } from '@kalku/content';
import type { MapSpriteId } from '@kalku/art';
import { applyStoryEvent } from '../storyFlow';
import { ownPaceOn, voiceOn } from '../ownPace';
import { plainText, stripIconMarks } from '../iconText';

/** Prueba del jefe en curso (#136): las primeras preguntas salen de una cola fija. */
interface BossExam {
  /**
   * Del jefe, la prueba de clase que lanza el docente (se hace en un combate
   * normal), la del Guardián de un castillo, o la revancha con él (sin nota).
   */
  kind: 'boss' | 'class' | 'castle' | 'rematch';
  id: string;
  region: string;
  queue: SkillId[];
  /** Cuántas preguntas de la cola ya han salido. */
  asked: number;
  answers: ExamAnswer[];
  /**
   * Semilla de la prueba del castillo (#266): cada pregunta del Guardián sale de
   * ella (`examExercise`), igual que en el Guardián en papel con el mismo código.
   */
  seed?: number;
}

export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;

/** Ajustes del combate de prueba. Se afinarán en el piloto. */
const BATTLE = {
  enemyHp: 40,
  /** Daño de la chispa del amigo que ayuda contra el jefe. El de las cartas y la Cadena está en `DUEL` (@kalku/content). */
  sparkDamage: 8,
} as const;

/** Icono y nombre de cada carta (la operación de su cuenta). */
/** Tamaño del compañero en el combate según su forma (#177). */
const BUDDY_SCALE = { 1: 1.6, 2: 1.8, 3: 2 } as const;

/** El signo de la operación que llevan las cartas, en letra redonda (el mismo de la cuenta). */
const OP_ICON: Record<Operator, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' };
/** Lo que se ve en la carta: el signo de su operación, o un icono en pixel art (pensar, artilugios). */
const CARD_SIGN: Partial<Record<CardIcon, string>> = { add: '+', sub: '−', mult: '×', div: '÷' };
const CARD_ICON: Partial<Record<CardIcon, Glyph>> = { think: 'bulb', chalk: { gadget: 'varita' }, lens: { gadget: 'lupa' }, drum: { gadget: 'tambor' } };
const CARD_NAME: Record<CardIcon, StringKey> = {
  add: 'spellAdd',
  sub: 'spellSub',
  mult: 'spellMult',
  div: 'spellDiv',
  think: 'spellThink',
  chalk: 'spellChalk',
  lens: 'spellLens',
  drum: 'spellDrum',
};
/** Lo que anuncia la criatura (bocadillo) y qué significa (panel), en corto. La guardia dice de qué operación. */
const INTENT_TEXT: Record<Exclude<IntentId, 'guard' | 'mania'>, StringKey> = { attack: 'intentAttack', charge: 'intentCharge', smash: 'intentSmash', rest: 'intentRest', stun: 'intentStun' };
/** El anuncio de cada manía (#216): «¡Va a saltar!», «Se va a esconder»… */
const MANIA_TEXT: Record<ManiaId, StringKey> = {
  jump: 'intentManiaJump',
  hide: 'intentManiaHide',
  grow: 'intentManiaGrow',
  split: 'intentManiaSplit',
  story: 'intentManiaStory',
  order: 'intentManiaOrder',
};
/** El nombre de cada operación en los botones de la manía de Problemus. */
const OPERATOR_NAME: Record<Operator, StringKey> = { '+': 'spellAdd', '-': 'spellSub', '*': 'spellMult', '/': 'spellDiv' };
/** Lo que sale volando al acertar: el número, la palabra en el azar (seguro, puede salir, imposible) o la hora («8:45») en los cuartos. */
function shownAnswer(exercise: Exercise, given: string | number | undefined, locale: Locale): string {
  const value = given === undefined ? exercise.answer : Number(given);
  if (!Number.isFinite(value)) return String(given);
  const figure = exercise.figure;
  const chosen = figure?.kind === 'clock' ? figure.choices?.[value - 1] : undefined;
  if (chosen) return digitalTime(chosen[0], chosen[1]);
  return answerText({ skill: exercise.skill, answer: value, figure }, locale);
}

/** Previsión de las cartas: lo que hará en el turno siguiente, en corto. */
const FORECAST_TEXT: Partial<Record<IntentId, StringKey>> = { attack: 'forecastAttack', charge: 'forecastCharge', smash: 'forecastSmash', rest: 'forecastRest', guard: 'forecastGuard' };
const GUARD_TEXT: Record<Operator, StringKey> = { '+': 'intentGuardAdd', '-': 'intentGuardSub', '*': 'intentGuardMult', '/': 'intentGuardDiv' };
const INTENT_NOTE: Record<IntentId, StringKey> = {
  attack: 'intentAttackNote',
  charge: 'intentChargeNote',
  smash: 'intentSmashNote',
  rest: 'intentRestNote',
  guard: 'intentGuardNote',
  stun: 'intentStunNote',
  mania: 'intentManiaNote',
};
/** Cuánto se espera tras el golpe del niño y tras el de la criatura (ms). Tocar se lo salta. */
const PACE = { cast: 650, creature: 650, chainLink: 450 } as const;
/** Eslabones de la Cadena; los que vienen detrás son las gotas del Aguacero. */
const CHAIN_LINKS = 3;
/** Lo que se lee en la carta de cada artilugio de la Mano. */
const SPECIAL_DETAIL: Record<NonNullable<Card['special']>, StringKey> = { chalk: 'cardChalk', lens: 'cardLens', drum: 'cardDrum' };

interface Fighter {
  sprite: Phaser.GameObjects.Image;
  hp: number;
  maxHp: number;
  bar: Phaser.GameObjects.Graphics;
  /** Dónde está quieto (las animaciones vuelven aquí). */
  home: { x: number; y: number };
}

/** Color de la burbuja según el escudo: azul, rojo o dorado. */
/** Combates contados en los que el Escudo late cuando viene un golpe. */
const EARLY_SHIELD_FIGHTS = 6;

const SHIELD_COLOR: Record<DuelKit['shield'], number> = { blue: 0x7fc8ff, red: 0xff7a6b, gold: 0xffd23f };

/** El Vigía de la torre se ve más grande que una criatura (#181). */
const TOWER_TOP_SCALE = 5;

/** El Gran Borrón: tres fases, cada una más pequeño. */
const BOSS = { scales: [4, 3.2, 2.5] } as const;
/** El Guardián de un castillo (dibujo de 16 px, más ampliado): una fase por `GUARDIAN.phases`. */
const GUARDIAN_SCALES = [7, 6] as const;

/** Posiciones del personaje y la criatura en 480 × 270; con otra forma de pantalla, ver `battleLayout` (#265). */
const HERO_AT = { x: 120, y: 196 };
const ENEMY_AT = { x: 360, y: 148 };

type Gesture = 'shield' | 'card' | 'chain' | 'question';

interface Turn {
  gesture: Gesture;
  exercise: Exercise;
  slot: Slot;
  /** La carta elegida (solo con `card`). */
  card: Card | undefined;
  /** Es un reto (carta de reto o el último eslabón de la Cadena): para misiones y la ficha de estudio. */
  strong: boolean;
  /** Escudo eligiendo entre 3; tras el primer fallo se escribe (undefined). */
  choices: number[] | undefined;
  /** Se ha elegido entre 3 (aunque luego se escribiera): para el dominio cuenta como con ayuda. */
  chose: boolean;
  /** Semilla del ejercicio: el servidor lo regenera con ella para corregirlo. */
  seed: number;
  /** Lo último que respondió el niño. */
  given: number | undefined;
  tries: number;
  /** Pistas gratis dadas (en el combate, la 1 y la 2; la 3 es parte de Uni). */
  hintLevel: 0 | Hint['level'];
  /** Se ha llamado a Uni (se ha gastado un comodín): la hace con él. */
  uni: boolean;
  /** Fallos con Uni: a los `DUEL.uniMisses`, Uni enseña cómo se hace. */
  uniMisses: number;
  startedAt: number;
  /** Número de pregunta de la prueba del jefe, si lo es. */
  examIndex: number | undefined;
  /** Es la carta de la escalera de nivel que sigue tras el entrenamiento con Tecla (`placementRest.ts`). */
  ladder?: boolean;
  /** Etiqueta de la cuenta (reto, repaso, eslabón de la Cadena) para volver a pintarla igual. */
  tag: string | undefined;
  /** El Escudo de este turno es la goma (una resta) o el reparto del Paraguas. */
  twist?: ShieldTwist;
  /** La cuenta tranquila del detector de frustración (#263): si sale, llega una victoria fácil. */
  easy?: boolean;
  /** Pregunta del Guardián con su defensa ya rota (de remate, #217): no rebota nada. */
  finisher?: boolean;
}

/** La manía de este turno mientras se contesta (#216). No es una cuenta: no toca dominio, XP ni Cifras. */
interface ManiaTurn {
  challenge: ManiaChallenge;
  misses: number;
  /** Tras fallar eligiendo un número, se escribe. */
  typed: boolean;
  /** Opciones ya descartadas (nubes, operaciones). */
  off: string[];
  /** Tachones: los números ya tocados en orden. */
  tapped: number[];
}

/** El rescate exacto en curso (#215): las piedras y las tocadas. */
interface SparkTurn {
  spark: RescueSpark;
  picked: number[];
  misses: number;
  /** Se ha llamado a Uni: brillan las piedras de una forma buena. */
  uni: boolean;
}

/**
 * Combate por turnos (duelo de tres gestos, ver `duel.ts` en @kalku/content):
 * encima de la criatura se ve lo que hará; el niño elige un gesto (Escudo,
 * una de las dos cartas que reparte el motor o la Cadena si el Chispómetro
 * está lleno), resuelve la cuenta y el gesto hace su efecto. Luego la criatura
 * hace lo que anunció: solo quita corazones si ataca y no se ha parado.
 * Fallar nunca quita nada: da una pista y otra oportunidad, y la pista no
 * quita daño. Tras dos fallos, Uni la hace contigo (si quedan comodines)
 * o enseña cómo se hace y el turno acaba sin efecto. Sin corazones, la
 * criatura se escapa (ver `hearts.ts`).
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
  /** Burbuja alrededor del personaje mientras para el golpe (del color de su escudo). */
  private shieldBubble: Phaser.GameObjects.Ellipse | undefined;
  /** Lo que anuncia la criatura en este turno. */
  private intent: Intent = { id: 'attack' };
  /** Previsión de las cartas (Observatorio de las Nubes): lo que hará en el turno siguiente, si se sabe seguro. */
  private forecast: IntentId | undefined;
  /** Las cartas de este turno (las reparte el motor). */
  private cards: Card[] = [];
  /** Mejoras de los botones según los castillos ganados (#214). */
  private kit!: DuelKit;
  /** Chispómetro: se guarda entre combates y nunca baja dentro de uno (#212). */
  private meter!: MeterState;
  private meterLabel: HTMLElement | undefined;
  /** La Cadena (o el redoble del tambor) en marcha: sus cuentas, por cuál va y si todas han salido a la primera. */
  private chain: { links: ChainLink[]; index: number; kind: 'chain' | 'drum'; allFirst: boolean } | undefined;
  /** Los artilugios que lleva en este combate (mochila, niveles y combos). */
  private gear: DuelGear = NO_GEAR;
  /** Lo que llevan los artilugios dentro del combate (tiza, goma, gotas, combos que han salido…). */
  private gadgets: GadgetBattle = startGadgetBattle(NO_GEAR);
  /** La goma se acaba de preparar en este turno de la criatura: vale para el turno siguiente. */
  private gomaFresh = false;
  /** Borrón y Cuenta Nueva: su siguiente anuncio es descansar. */
  private restNext = false;
  /** Cómo se ha parado el golpe de este turno (solo dura este turno). */
  private parry: Parry | undefined;
  /** La Cadena de este turno le corta la carga. */
  private cut = false;
  /** Turnos que la Cadena la deja aturdida (1, o 2 con el Eslabón de hierro; el tope de turnos sin actuar manda). */
  private stunLeft = 0;
  /** Turnos seguidos que lleva la criatura sin actuar (nunca más de `DUEL.maxIdle`). */
  private idle = 0;
  /** Corazones recuperados en este combate (rescatar, Escudo dorado), con tope. */
  private healed = 0;
  /** La espera que se puede saltar tocando (el golpe o la respuesta de la criatura). */
  private pending: { timer: Phaser.Time.TimerEvent; run: () => void } | undefined;
  /** Si en este combate ha perdido algún corazón (para el combate perfecto: el jefe rellena corazones). */
  private lostHeart = false;
  /** Turnos de la criatura en esta fase (el jefe sigue un patrón). */
  private intentTurn = 0;
  /** Comodines de Uni que quedan (se rellenan en cada combate y en cada fase del jefe). */
  private wildcards: Wildcards = { left: 0, extra: 0 };
  /** Los puntos del botón de Uni: cuántos había al empezar la fase. */
  private wildcardsMax = 0;
  private intentLabel: HTMLElement | undefined;
  /** Detector de frustración (#263): solo en memoria, nunca se guarda. */
  private frustration: FrustrationState = CALM;
  /** Cuándo fue el último fallo (para medir si el siguiente es rápido). */
  private lastMissAt = 0;
  /** Ya ha saltado el detector en este combate (una vez por combate basta). */
  private calmed = false;
  /** La manía que se está contestando (#216). */
  private maniaTurn: ManiaTurn | undefined;
  /** El rescate exacto que se está construyendo (#215). */
  private sparkTurn: SparkTurn | undefined;
  /** Por dónde va el duelo con el Guardián (#217): fase, preguntas hechas y desde el último turno libre. */
  private round: GuardianRound = GUARDIAN_ROUND_START;
  /** Ya se ha dicho que fallar su pregunta no quita corazones. */
  private questionNoted = false;
  /** Las cuentas del combate, para el resumen del final (#213). */
  private tally: TallyEntry[] = [];
  /** Cómo está la criatura: entera, tocada o a punto (#213). */
  private mood: CreatureMood = 'whole';

  constructor() {
    super('battle');
  }

  create(data?: EncounterData): void {
    this.encounter = data?.data ? data : undefined;
    this.storyBattle = this.encounter?.story;
    this.tower = this.encounter?.tower;
    this.lastSolved = undefined;
    this.guardian = this.storyBattle?.where === 'guardian' ? getCastle(this.storyBattle.castle) : undefined;
    this.toWorld = false;
    this.boss = this.storyBattle?.where === 'boss' || this.guardian !== undefined;
    this.tutorial = this.storyBattle?.where === 'first' ? { tip: false, hit: false, rescue: false } : undefined;
    this.unparried = 0;
    this.shieldReminders = 0;
    this.shieldReminded = false;
    this.bossPhase = 0;
    this.won = false;
    this.exam = undefined;
    this.halfOffered = false;
    this.passOffered = false;
    this.passed = false;
    this.rested = false;
    this.missionsLater = [];
    this.round = GUARDIAN_ROUND_START;
    this.questionNoted = false;
    const saved = loadProgress();
    // «A mi ritmo» (#262): la prueba sale de lo que ya ha practicado (a su nivel) y el informe del adulto lo dice.
    this.ownPace = ownPaceOn(saved);
    const profile = saved.profile;
    if (this.guardian) {
      // La prueba del castillo (#200) o, con el castillo ya ganado, la revancha sin nota.
      const id = this.guardian.id;
      const rematch = this.storyBattle?.rematch === true;
      const half = this.ownPace && !rematch && saved.examHalf?.castle === id ? saved.examHalf : null;
      if (half) {
        // La segunda mitad: se sigue por la pregunta 7, con el Guardián ya en su segunda fase.
        this.exam = { kind: 'castle', id: half.id, region: id, queue: [...half.queue], asked: half.answers.length, answers: [...half.answers] };
        this.halfOffered = true;
        this.bossPhase = Math.min(1, GUARDIAN.phases - 1);
        this.round = { phase: this.bossPhase, asked: half.answers.length, sinceFree: 0 };
      } else {
        const seed = randomSeed();
        const queue = rematch ? rematchQueue(saved.castles, id, seed) : this.ownPace ? castleExamQueueAtLevel(id, profile, seed) : castleExamQueueForChild(id, profile, seed);
        if (queue.length > 0) this.exam = { kind: rematch ? 'rematch' : 'castle', id: crypto.randomUUID(), region: id, queue, asked: 0, answers: [], ...(rematch ? {} : { seed }) };
      }
    } else if (this.boss) {
      const region = saved.at;
      const queue = this.ownPace ? examQueueAtLevel(region, profile, randomSeed()) : examQueueForChild(region, profile, randomSeed());
      if (queue.length > 0) this.exam = { kind: 'boss', id: crypto.randomUUID(), region, queue, asked: 0, answers: [] };
    } else if (!this.tutorial && !this.tower) {
      // Prueba de clase: el siguiente combate normal empieza con la prueba que lanzó el docente, una vez por rato.
      const region = activeClassExam();
      const queue = region ? (this.ownPace ? examQueueAtLevel(region, profile, randomSeed()) : examQueue(region, randomSeed())) : [];
      if (region && queue.length > 0) this.exam = { kind: 'class', id: crypto.randomUUID(), region, queue, asked: 0, answers: [] };
    }
    // El jefe no es una criatura: no se rescata ni sale en la colección.
    this.creature = this.encounter && !this.boss ? getCreature(this.encounter.data.creature) : undefined;
    this.turn = undefined;
    this.streak = 0;
    this.spinning = false;
    this.resolvedHere = 0;
    this.buddyStrikes = 0;
    this.rescuedNow = undefined;
    this.studyHits = { strong: false, weak: false };
    this.settingsOpen = false;
    this.progress = loadProgress();
    this.rng = createRng(randomSeed());
    applySettings(this.progress.settings);

    ensureFxTextures(this);
    const indoors = this.storyBattle?.where === 'crystal' || this.storyBattle?.where === 'castle' || this.guardian !== undefined;
    // El fondo y las tarimas se pintan en `relayout`, con la forma del hueco de la pantalla (#265).
    this.bgMood = this.boss && !this.guardian ? 'dusk' : indoors ? 'cave' : 'day';
    this.backdrop = undefined;
    this.platforms = [];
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
    playMusic(this.battleTune());
    clearFx();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      clearFx();
      // Las etiquetas HTML del combate no deben quedarse en el mapa ni en los acertijos.
      this.nameLabel?.remove();
      this.weaknessLabel?.remove();
      this.heartsLabel?.remove();
      this.intentLabel?.remove();
      this.meterLabel?.remove();
      this.gearButton?.remove();
    });

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.hud = new Hud(ui);
    // Brote (#260): sin nivel, Cifras, diamantes ni dominio durante el combate.
    this.hud.setHidden(this.young);
    this.panel = new ExercisePanel(ui, {
      onAction: (a) => this.startTurn(a),
      onSubmit: (answer) => this.submit(answer),
      onHint: () => this.showNextHint(),
      onNext: () => (this.encounter ? this.returnToWorld() : this.startBattle()),
      onOpenSettings: () => this.openSettings(),
      onSkip: () => this.skipWait(),
      onUni: () => this.callUni(),
      onTap: () => this.noteKeyTap(),
      onShowHow: () => this.showHow(),
      onHowDone: () => this.howDone(),
      onManiaPick: (value) => this.pickMania(value),
      onStone: (i) => this.toggleStone(i),
      onStonesCheck: () => this.checkStones(),
    });
    // Tocar el combate mientras sale el golpe o contesta la criatura se salta la espera.
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => this.skipWait());
    this.panel.setLocale(this.progress.locale);
    this.panel.setAutoVoice(voiceOn(this.progress));
    document.querySelectorAll('#game .creature-name, #game .creature-weakness, #game .battle-hearts, #game .battle-intent, #game .battle-meter').forEach((e) => e.remove());
    this.nameLabel = this.createLabel('creature-name');
    this.weaknessLabel = this.createLabel('creature-weakness');
    this.heartsLabel = this.createLabel('battle-hearts');
    this.intentLabel = this.createLabel('battle-intent');
    this.meterLabel = this.createLabel('battle-meter');
    this.intentLabel.setAttribute('aria-live', 'polite');
    this.keepLabelsApart(this.meterLabel, '--meter-end');
    this.keepLabelsApart(this.heartsLabel, '--hearts-end');
    // Mientras el niño resuelve, el aviso del golpe se encoge a un estallido quieto junto a la criatura (debate del
    // 20 dic 2026): sin número ni rojo encima mientras piensa, que funciona como una cuenta atrás aunque no haya reloj.
    this.solving = false;
    // Ajustes, en un engranaje arriba a la derecha del combate (H12, 20 dic 2026): debajo de las cartas se tocaba sin
    // querer. Solo sale mientras se elige carta; abrir Ajustes a media cuenta la perdería.
    document.querySelectorAll('#game .battle-gear').forEach((e) => e.remove());
    this.gearButton = iconButton('gear', 'btn battle-gear', () => this.openSettings(), tr('settings', this.progress.locale));
    this.gearButton.hidden = true;
    document.getElementById('game')?.append(this.gearButton);
    const panelRoot = ui.querySelector('.panel');
    if (panelRoot) {
      const watch = new MutationObserver(() => {
        if (this.gearButton) this.gearButton.hidden = this.settingsOpen || panelRoot.getAttribute('data-state') !== 'actions';
        const now = panelRoot.getAttribute('data-state') === 'exercise';
        if (now === this.solving) return;
        this.solving = now;
        this.refreshIntent();
      });
      watch.observe(panelRoot, { attributes: true, attributeFilter: ['data-state'] });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => watch.disconnect());
    }
    // El combate llena su hueco, sin bandas (#265): se recoloca al girar el móvil o al cambiar el panel.
    fitGameView(this, document.getElementById('game'), () => this.relayout(), (w, h) => battleGameSize(w, h, window.innerWidth < window.innerHeight));
    const onResize = (): void => this.placeIntent();
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    window.addEventListener('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      window.removeEventListener('resize', onResize);
      // El remate a cámara lenta no se queda puesto para el combate siguiente.
      this.tweens.timeScale = 1;
      document.getElementById('game')?.classList.remove('battle-short');
      this.moodTimer?.remove(false);
      this.moodTimer = undefined;
    });
    this.startBattle();
  }

  /**
   * Apunta en `#game` dónde acaba un marcador de la izquierda, para que el nombre y la
   * debilidad de la criatura (a la derecha, en la misma fila) no se monten encima (23 dic 2026).
   */
  private keepLabelsApart(el: HTMLElement, name: '--meter-end' | '--hearts-end'): void {
    const game = document.getElementById('game');
    if (!game || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => game.style.setProperty(name, `${el.offsetLeft + el.offsetWidth}px`));
    watch.observe(el, { box: 'border-box' });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      watch.disconnect();
      game.style.removeProperty(name);
    });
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
    // Brote (#260): sin nombre ni debilidad escritos al lado; el nombre ya sale en el cartel de entrada.
    if (this.young) {
      if (this.nameLabel) this.nameLabel.textContent = '';
      if (this.weaknessLabel) this.weaknessLabel.textContent = '';
      return;
    }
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
    const color = SHIELD_COLOR[this.kit.shield];
    this.shieldBubble?.setVisible(h.shield).setFillStyle(color, 0.22).setStrokeStyle(2, color, 0.9);
    if (!el) return;
    const locale = this.progress.locale;
    const icons: HTMLElement[] = heartRow(h.hearts, h.max);
    if (h.shield) {
      const shield = glyph({ icon: 'shield', tint: this.kit.shield }, 24);
      shield.classList.add('heart-shield-icon');
      icons.push(shield);
    }
    el.replaceChildren(...icons);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `${trf('heartsLabel', locale, { n: h.hearts, max: h.max })}${h.shield ? `, ${tr('shieldLabel', locale)}` : ''}`);
  }

  /**
   * El Chispómetro (HTML, encima de los corazones): una casilla por gesto
   * acertado a la primera y, con la reserva, las bolas del ábaco.
   */
  private refreshMeter(): void {
    const el = this.meterLabel;
    if (!el) return;
    const band = this.progress.band;
    const size = meterSize(band);
    const m = this.meter;
    const cells = Array.from({ length: size }, (_, i) => `<span class="meter-cell${i + 1 <= m.sparks ? ' meter-on' : i < m.sparks ? ' meter-half' : ''}"></span>`).join('');
    const beads = this.kit.reserve ? `<span class="meter-abacus">${Array.from({ length: reserveSize(band, this.kit) }, (_, i) => `<span class="meter-bead${i < m.reserve ? ' meter-on' : ''}"></span>`).join('')}</span>` : '';
    // Lo que llevan los artilugios: el Trazo de la tiza y las gotas del cubo.
    const g = this.gadgets;
    const trazo = g.trazo > 0 ? `<span class="meter-gadget">${iconHtml('pencil')} +${Math.min(g.trazo, GADGET_FX.trazo.max)}</span>` : '';
    const drops = g.drops > 0 ? `<span class="meter-gadget">${iconHtml('drop').repeat(g.drops)}</span>` : '';
    // En el jefe y el Guardián, los puntos de Uni también salen aquí: ahí sí se planea («uno para cada mitad»).
    const uni = this.boss ? this.uniView() : undefined;
    const dots = uni ? `<span class="meter-uni">${glyphHtml({ portrait: 'uni' }, 24)} ${iconHtml('pip').repeat(uni.left)}${iconHtml('pip', { off: true }).repeat(uni.max - uni.left)}</span>` : '';
    el.innerHTML = `<span class="meter-icon" aria-hidden="true">${iconHtml('bolt')}</span>${cells}${beads}${trazo}${drops}${dots}`;
    el.classList.toggle('meter-full', meterFull(m, band));
    el.setAttribute('role', 'img');
    const locale = this.progress.locale;
    const parts = [
      trf('meterLabel', locale, { n: String(m.sparks).replace('.', ','), max: size }),
      ...(this.kit.reserve ? [trf('meterReserve', locale, { n: m.reserve })] : []),
      ...(g.trazo > 0 ? [trf('chalkLabel', locale, { n: Math.min(g.trazo, GADGET_FX.trazo.max) })] : []),
      ...(g.drops > 0 ? [trf('dropsLabel', locale, { n: g.drops })] : []),
      ...(uni ? [trf('wildcardsLabel', locale, { n: uni.left })] : []),
    ];
    el.setAttribute('aria-label', parts.join(', '));
  }

  /** Suma casillas al Chispómetro (nunca baja) y lo guarda: pasa al combate siguiente. */
  private charge(gain: number): void {
    if (gain <= 0) return;
    const wasFull = meterFull(this.meter, this.progress.band);
    this.meter = chargeMeter(this.meter, this.progress.band, gain, this.kit);
    this.saveMeter();
    // La primera casilla del Chispómetro en el primer combate: entonces se explica la Cadena.
    // Después de «¡Recupera el color!» y sin pisar otro globo (si hay uno, a la siguiente casilla).
    if (this.tutorial && this.tutorial.hit && !this.tutorial.chain && !dialogOpen()) {
      this.tutorial.chain = true;
      void playScenes(['first-battle-chain'], { inScene: true });
    }
    if (!wasFull && meterFull(this.meter, this.progress.band)) banner(tr('chainReady', this.progress.locale), 'streak', 1200);
  }

  private saveMeter(): void {
    if (this.tower) {
      const saved: TowerMeter = { day: this.tower.day, meter: this.meter };
      this.registry.set(TOWER_METER_KEY, saved);
    } else {
      this.progress.meter = this.meter;
      saveProgress(this.progress);
    }
    this.refreshMeter();
  }

  /** El Chispómetro de la torre de hoy (vacío al entrar). */
  private towerMeter(): MeterState {
    const saved = this.registry.get(TOWER_METER_KEY) as TowerMeter | undefined;
    return saved && saved.day === this.tower?.day ? saved.meter : EMPTY_METER;
  }

  /** La regla del piso en una línea (icono y frase corta), para el cartel del principio. */
  private towerRuleLine(): string {
    const rule = this.tower?.rule;
    const locale = this.progress.locale;
    if (rule === undefined) return tr('towerRuleNone', locale);
    return `{icon:${TOWER_RULE_ICON[rule]}} ${tr(towerRuleText(rule, this.young), locale)}`;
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
    // Sin destello blanco (debate de transiciones, 11 dic): la cortina de la escena ya hace la entrada.
  }

  /** La criatura respira y parpadea (fotogramas del generador); con «reducir movimiento» se queda quieta. */
  private animateEnemy(): void {
    if (reducedMotion()) return;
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
    // El jefe de la región sigue donde se quedó si la última vez se escapó (debate del 15 dic).
    const left = this.regionBossLeft();
    if (left) this.bossPhase = Math.min(left.phase, this.bossScales.length - 1);
    this.enemy.sprite
      .setTexture(this.boss ? mapSpriteKey(this.bossInfo.sprite) : (this.creatureTexture ?? 'hero'), 0)
      .setAlpha(1)
      .setFlipX(false)
      .setAngle(0)
      .setScale(this.boss ? this.bossScales[this.bossPhase] ?? 4 : this.tower?.rule === 'top' ? TOWER_TOP_SCALE : 4)
      .setPosition(this.enemy.home.x, this.enemy.home.y);
    this.enemy.bar.setVisible(true);
    this.enemy.maxHp = this.guardian ? GUARDIAN.phaseHp : this.boss ? DUEL.bossPhaseHp : this.tower ? towerHp(this.progress.band, this.tower.rule) : (this.creature?.hp ?? BATTLE.enemyHp);
    this.countEncounter();
    if (this.exam?.kind === 'class') banner(tr('classExamBanner', this.progress.locale), 'tip', 2600);
    if (this.exam?.kind === 'castle') banner(tr(this.exam.asked > 0 ? 'ownPaceHalfBack' : 'castleExamBanner', this.progress.locale), 'tip', 2400);
    if (this.exam?.kind === 'rematch') banner(tr('castleRematchBanner', this.progress.locale), 'tip', 2400);
    this.refreshCreatureLabels();
    this.enemy.hp = left ? Math.max(1, Math.min(left.hp, this.enemy.maxHp)) : this.enemy.maxHp;
    // Las mejoras de los castillos ganados, el reto con Saber (#223) y el Chispómetro que quedó del combate anterior.
    // Los artilugios de la mochila (#gadgets): niveles, combos y lo que cambian del kit (la Bola de ábaco).
    this.gear = duelGear({ pack: this.progress.backpack, band: this.progress.band, profile: this.progress.profile, shinyKept: this.progress.gadgetsShiny });
    this.kit = kitWithGear(duelKit(this.progress.castles, this.progress.knowledge), this.gear);
    // Torre (#181), Escudo prestado: el Escudo devuelve el golpe aunque aún sea azul.
    if (this.tower?.rule === 'mirror' && this.kit.shield === 'blue') this.kit = { ...this.kit, shield: 'red' };
    // En la torre, el Chispómetro es el suyo: pasa de piso a piso y se vacía al salir (Cadena lista: lleno).
    const savedMeter = this.tower ? this.towerMeter() : this.progress.meter;
    // Sin ábaco no hay reserva que valga, aunque la traiga un guardado raro; y nunca más bolas de las que caben.
    this.meter = this.kit.reserve ? { ...savedMeter, reserve: Math.min(savedMeter.reserve, reserveSize(this.progress.band, this.kit)) } : { ...savedMeter, reserve: 0 };
    if (this.tower?.rule === 'chainReady') this.meter = { ...this.meter, sparks: meterSize(this.progress.band) };
    // Pizarra Llena: la tiza del combate anterior sigue escrita.
    this.gadgets = startGadgetBattle(this.gear, { chalk: this.progress.chalk });
    this.gomaFresh = false;
    this.restNext = false;
    // Los corazones se guardan entre combates (se llenan en casa). Los trocitos de corazón (#118) suben el máximo.
    const extra = extraHearts(heartPieces(this.progress.roomsDone));
    const start = startHearts(this.progress.band, this.progress.hearts ?? undefined, extra);
    // El mapa no deja luchar sin corazones; por si acaso (combate de prueba), nunca se empieza con 0.
    this.hearts = start.hearts > 0 ? start : { ...start, hearts: 1 };
    // La torre tiene corazones propios, llenos en cada piso: los guardados no se tocan (#181).
    if (this.tower) this.hearts = { hearts: TOWER.hearts[this.progress.band], max: TOWER.hearts[this.progress.band], shield: false };
    this.refreshHearts();
    this.drawBar(this.enemy);
    this.refreshGrey();
    this.turn = undefined;
    this.maniaTurn = undefined;
    this.sparkTurn = undefined;
    this.tally = [];
    this.mood = 'whole';
    this.watchMood();
    this.rescuedNow = undefined;
    this.studyHits = { strong: false, weak: false };
    this.busy = false;
    this.lostHeart = false;
    this.frustration = CALM;
    this.lastMissAt = 0;
    this.calmed = false;
    this.intentTurn = 0;
    this.chain = undefined;
    this.parry = undefined;
    this.cut = false;
    this.stunLeft = 0;
    this.idle = 0;
    this.healed = 0;
    this.savedHeal = 0;
    this.smashTaken = false;
    // El golpe fuerte del Guardián: 2 más los corazones de más que se esperan en su castillo, y baja 1 por derrota (acta del Guardián).
    this.smashPower = this.guardian ? guardianSmash(this.guardian, guardianLosses(this.progress.castles, this.guardian.id)) : DUEL.hits.smash;
    this.pending = undefined;
    this.startWildcards();
    this.refreshMeter();
    this.chooseIntent(undefined, false);
    this.cards = this.dealCards();
    this.refreshHud();
    this.playIntro();
    this.showActions();
    this.announceStartGadgets();
    if (this.tower) this.time.delayedCall(700, () => banner(this.towerRuleLine(), 'tip', 2600));
    if (this.tutorial && !this.tutorial.tip) {
      const tutorial = this.tutorial;
      tutorial.tip = true;
      // Un gesto cada vez, cuando hace falta (remates de la entrada, 14 dic): si ya anuncia un golpe, primero el Escudo.
      this.time.delayedCall(1300, () => {
        if (this.teachFocus() === 'shield' && !tutorial.shieldTold) {
          tutorial.shieldTold = true;
          void playScenes(['first-battle-shield'], { inScene: true });
        } else void playScenes(['first-battle-tip'], { inScene: true });
      });
    }
  }

  /** ¿Se puede rescatar ahora? Con poca vida, si no es un jefe ni hay prueba de clase. */
  private get rescuable(): boolean {
    return this.creature !== undefined && !this.tower && !this.classExamRunning() && canRescue(this.creature, this.enemy.hp, this.enemy.maxHp, rescueRatio(this.gear));
  }

  /** Los botones del turno: Escudo, cartas, Cadena y rescatar (3 como mucho de 5 a 8 años, 5 de 8 a 12). */
  private get buttons(): DuelButton[] {
    const forced = this.forcedSkill() !== undefined;
    return duelButtons({ band: this.progress.band, cards: this.cards.length, chainReady: !forced && meterFull(this.meter, this.progress.band), rescue: this.rescuable, mania: this.intent.id === 'mania' });
  }

  /** Muestra los gestos del turno con lo que anuncia la criatura encima. */
  private showActions(): void {
    // El Guardián (#217): sus preguntas son su ataque; entre ellas, turnos libres con los gestos de siempre.
    if (this.guardianFlow) {
      const step = this.guardianStepNow();
      if (step === 'question' || step === 'finisher') return this.askQuestion(step);
      if (step === 'phaseDone') return this.guardianPhaseDone();
    }
    if (this.rescuable && this.tutorial && !this.tutorial.rescue) {
      this.tutorial.rescue = true;
      void playScenes(['first-battle-rescue'], { inScene: true });
    }
    // El texto se monta aquí, con el idioma de ahora: si el niño cambia el idioma en los ajustes, también cambia.
    const locale = this.progress.locale;
    this.refreshIntent();
    const focus = this.teachFocus();
    if (focus === 'shield' && this.tutorial?.tip && !this.tutorial.shieldTold && !dialogOpen()) {
      this.tutorial.shieldTold = true;
      void playScenes(['first-battle-shield'], { inScene: true });
    }
    // Brote (#260): el aviso sale una vez, en el bocadillo de la criatura; el panel solo tiene los botones.
    this.panel.showActions({
      menu: false,
      choices: this.buttons.map((b) => this.shieldGlow(this.taught(this.choiceOf(b), focus), focus)),
      ...(this.young ? { plain: true } : { intent: { title: this.intentTitle(), note: trf(INTENT_NOTE[this.intent.id], locale, { n: this.smashPower }) } }),
    });
    if (this.gearButton) {
      this.gearButton.hidden = this.settingsOpen;
      this.gearButton.setAttribute('aria-label', tr('settings', locale));
      this.gearButton.title = tr('settings', locale);
    }
    this.speakIntent();
    // El panel cambia el tamaño del combate: el bocadillo se recoloca cuando el canvas ya se ha ajustado.
    requestAnimationFrame(() => this.placeIntent());
  }

  /** Con la voz automática, el compañero dice lo que va a hacer la criatura (sin el icono). */
  private speakIntent(): void {
    const locale = this.progress.locale;
    if (!voiceOn(this.progress) || !hasVoice(locale)) return;
    speak(stripIconMarks(this.intentTitle()), locale);
  }

  /**
   * Habilidad obligada en este turno: la pregunta que toca de la prueba (del
   * jefe o de clase) o la del rato de clase. Entonces hay una sola carta, el
   * Escudo se escribe y no hay Cadena: la nota no cambia.
   */
  private forcedSkill(): SkillId | undefined {
    // Con el Guardián, la prueba va en sus preguntas: los turnos libres no tienen nota (#217).
    if (this.guardianFlow) return undefined;
    const exam = this.exam;
    const examSkill = exam ? exam.queue[exam.asked] : undefined;
    if (examSkill) return examSkill;
    const session = activeSessionSkill();
    return session ? classSessionSkill(this.progress.profile, session) : undefined;
  }

  /** Reparte las cartas del turno (o la de la prueba). */
  private dealCards(): Card[] {
    const forced = this.forcedSkill();
    // Torre (#181): la regla del piso puede cambiar el reparto (una carta, repaso, reto, eco), nunca la habilidad.
    const ruled = this.tower && !forced ? towerCards(this.tower.rule, this.progress.profile, this.rng, this.lastSolved) : undefined;
    // Una carta: solo la de lo que aprende, sin la del artilugio.
    if (ruled && this.tower?.rule === 'oneCard') return ruled;
    // Sin pregunta obligada, «lo de esta semana» del docente (a su nivel) va en el sitio de lo que aprende.
    const focus = forced ? undefined : activeWeekFocus(this.progress.profile);
    const dealt = ruled ?? dealCards(this.progress.profile, this.rng, forced ? { forced } : focus ? { focus } : {});
    // La escalera de nivel sigue a escondidas en la primera carta (debate del entrenamiento, 14 dic): nunca en pruebas ni en la torre.
    const ladderSkill = forced || this.tower ? undefined : placementCardSkill(this.progress);
    this.ladderCard = ladderSkill ? makeCard(ladderSkill, 'current', exerciseSeed(this.rng)) : undefined;
    const dealtCards = this.ladderCard ? [this.ladderCard, ...dealt.slice(1)] : dealt;
    // H25: el primer turno de los primeros combates libres pide el resultado, nunca el número que falta.
    const firstTurn = !forced && !this.tower && !this.tutorial && this.intentTurn <= 1 && this.earlyFights();
    const cards = firstTurn ? resultCards(dealtCards, this.rng) : dealtCards;
    if (firstTurn && this.ladderCard && cards[0] !== dealtCards[0]) this.ladderCard = cards[0];
    // La carta del artilugio de la Mano sale en el sitio de la segunda (nunca en una pregunta con nota).
    const out = withSpecial(cards, { gear: this.gear, state: this.gadgets, turn: Math.max(0, this.intentTurn - 1), forced: forced !== undefined, profile: this.progress.profile, rng: this.rng });
    this.gadgets = out.state;
    return out.cards;
  }

  /**
   * Red de corazones: en los primeros combates (el del prólogo y los cinco
   * siguientes) el Escudo late cuando la criatura anuncia un golpe, para que
   * el niño aprenda que parar el golpe es lo que guarda los corazones.
   */
  private earlyFights(): boolean {
    if (this.tutorial) return true;
    const seen = Object.values(this.progress.encounters ?? {}).reduce((sum: number, n) => sum + (n ?? 0), 0);
    return seen <= EARLY_SHIELD_FIGHTS;
  }

  /** La debilidad de la criatura (el jefe y los Problemus no tienen). */
  private get weakTo(): Operator | undefined {
    return this.creature ? weakOperator(this.creature) : undefined;
  }

  /**
   * En el primer combate, el gesto que toca aprender ahora (remates de la
   * entrada, 14 dic): rescatar si se puede; el Escudo la primera vez que
   * anuncia un golpe; si no, la carta; la Cadena cuando aparece. Uno cada vez.
   */
  private teachFocus(): DuelButton | undefined {
    const t = this.tutorial;
    if (!t) return undefined;
    const used = t.used ?? {};
    const buttons = this.buttons;
    if (buttons.includes('rescue')) return 'rescue';
    if (!used.shield && DUEL.hits[this.intent.id] > 0 && buttons.includes('shield')) return 'shield';
    if (!used.card && buttons.includes('card0')) return 'card0';
    if (!used.chain && buttons.includes('chain')) return 'chain';
    return undefined;
  }

  /**
   * Fuera del primer combate, el Escudo late cuando la criatura avisa de un golpe hasta que el niño ha
   * parado tres (debate del 15 dic: quien no lo entendía perdía todos los corazones contra el jefe), y
   * también después de que Uni lo recuerde. Los demás botones no se apagan.
   */
  private shieldGlow(choice: DuelChoice, focus: DuelButton | undefined): DuelChoice {
    if (focus || choice.id !== 'shield' || this.tutorial || DUEL.hits[this.intent.id] <= 0) return choice;
    if (this.progress.shieldParries >= SHIELD_LEARNED && !this.shieldReminded) return choice;
    return choice.face.includes('btn-face-pulse') ? choice : { ...choice, face: `${choice.face} btn-face-pulse` };
  }

  /** El botón que se aprende late; los demás se apagan un poco (sin dejar de funcionar). */
  private taught(choice: DuelChoice, focus: DuelButton | undefined): DuelChoice {
    if (!focus) return choice;
    if (choice.id === focus) return choice.face.includes('btn-face-pulse') ? choice : { ...choice, face: `${choice.face} btn-face-pulse` };
    return { ...choice, face: `${choice.face} btn-face-dim` };
  }

  /** Cómo se pinta cada botón: icono, número grande y una línea corta. Las mejoras se ven en la cara. */
  private choiceOf(button: DuelButton): DuelChoice {
    const locale = this.progress.locale;
    if (button === 'shield') {
      const hits = DUEL.hits[this.intent.id] > 0;
      const returns = this.kit.shield !== 'blue';
      const n = this.intent.id === 'smash' ? DUEL.bounce.smash : DUEL.bounce.attack;
      // La goma (recupera el corazón) o el reparto del Paraguas se dicen en la cara.
      const twist = this.shieldTwistNow().twist;
      const detail =
        twist === 'goma'
          ? tr('shieldGoma', locale)
          : twist === 'share'
            ? tr('shieldShare', locale)
            : !hits
              ? tr('shieldIdle', locale)
              : this.kit.shield === 'gold' && this.intent.id === 'smash'
                ? trf('shieldHeals', locale, { n })
                : returns
                  ? trf('shieldReturns', locale, { n })
                  : tr('shieldBlocks', locale);
      const label = tr('shieldSpell', locale);
      return { id: button, icon: twist === 'goma' ? { gadget: 'goma' } : twist === 'share' ? { gadget: 'paraguas' } : { icon: 'shield', tint: this.kit.shield }, ...(twist ? {} : { lid: this.kit.shield }), label, detail, face: `shield-${this.kit.shield}${twist ? ` btn-face-${twist}` : ''}${hits && !this.hearts.shield && this.earlyFights() ? ' btn-face-pulse' : ''}`, aria: `${label} (${detail})` };
    }
    if (button === 'chain') {
      const label = tr('chainSpell', locale);
      const detail = this.kit.chain.join(' · ');
      return { id: button, icon: 'bolt', label, detail, face: 'chain', aria: `${label} (${detail})` };
    }
    if (button === 'mania') {
      const label = tr('maniaSpell', locale);
      const icon: Glyph = this.creature ? MANIA_ICON[creatureMania(this.creature)] : 'sparkle';
      const detail = tr('maniaDetail', locale);
      return { id: button, icon, label, big: String(DUEL.mania.hit), detail, face: 'mania', aria: `${label}: ${DUEL.mania.hit} (${detail})` };
    }
    if (button === 'rescue') {
      const label = tr('rescue', locale);
      return { id: button, icon: { icon: 'heart', tint: 'gold' }, label, detail: `+1 ${tr('heartWord', locale)}`, face: 'rescue', aria: label };
    }
    const index = button === 'card0' ? 0 : 1;
    const card = this.cards[index] as Card;
    const other = this.cards[1 - index];
    const effect = cardEffect(card, { weakTo: this.weakTo, intent: this.intent.id, guard: this.intent.guard }, this.kit);
    const label = tr(CARD_NAME[card.icon], locale);
    // Si las dos cartas son de lo que aprende, se dice cuál pide el resultado y cuál el número que falta.
    const twin = other !== undefined && other.slot === 'current' && card.slot === 'current' && card.special === undefined && other.special === undefined;
    // Lo que suma la tiza ya escrita se ve en el número (acertar siempre lo da).
    const trazo = chalkBonus(this.gadgets, this.gear, { damage: effect.damage }).bonus;
    const detail = effect.guarded
      ? tr('cardGuarded', locale)
      : card.special
        ? tr(SPECIAL_DETAIL[card.special], locale)
        : twin
        ? // En Brote, nada: «resultado» y «el que falta» son palabras de cuaderno que un niño de 6 no entiende (menos texto, 22 dic 2026).
          this.young ? '' : tr(card.format === 'missing' ? 'cardMissing' : 'cardResult', locale)
        : card.slot === 'review'
          ? tr('cardReview', locale)
          : card.slot === 'challenge'
            ? tr('cardChallenge', locale)
            : '';
    const star = card.slot === 'challenge' && this.kit.starCard;
    // La carta fuerte contra esta criatura (debate del 20 dic 2026, H22): borde dorado y «Fuerte», nunca «×1,5»,
    // que en un juego de mates se lee como una cuenta.
    const badge = effect.weak ? tr('cardStrong', locale) : undefined;
    const badgeIcon: Glyph | undefined = effect.weak ? undefined : star ? 'star' : trazo > 0 ? 'pencil' : undefined;
    const sign = CARD_SIGN[card.icon];
    const cardIcon = CARD_ICON[card.icon];
    // El tambor son tres golpes: «3×5». En Brote, ningún número de daño: de 1 a 3 marcas de golpe.
    const brote = this.progress.band === 'young';
    const big = brote ? undefined : card.special === 'drum' ? `3×${drumPower(this.gear)}` : String(effect.damage + trazo);
    const marks = card.special === 'drum' ? 3 : effect.weak ? 2 : 1;
    const shown = brote && !effect.guarded ? `${'{icon:boom}'.repeat(marks)}${detail ? ` ${detail}` : ''}` : detail;
    const faces = [card.icon, star ? 'btn-face-star' : card.special ? 'btn-face-gadget' : '', effect.weak ? 'btn-face-strong' : ''].filter(Boolean).join(' ');
    return {
      id: button,
      ...(cardIcon ? { icon: cardIcon } : {}),
      label: sign ? `${sign} ${label}` : label,
      ...(big !== undefined ? { big } : {}),
      detail: shown,
      face: faces,
      ...(badge ? { badge } : {}),
      ...(badgeIcon ? { badgeIcon } : {}),
      aria: `${label}${big !== undefined ? `: ${big}` : ''}${twin && !effect.guarded && !card.special ? ` (${tr(card.format === 'missing' ? 'cardMissing' : 'cardResult', locale)})` : detail ? ` (${detail})` : ''}`,
    };
  }

  /** La cuenta del Escudo este turno. En una prueba con nota es la de la prueba: solo la goma sigue curando. */
  private shieldTwistNow(): { twist: ShieldTwist; skill: SkillId | undefined } {
    const out = shieldTwist(this.gadgets, this.gear, this.progress.profile);
    if (this.forcedSkill() === undefined) return out;
    return { twist: out.twist === 'goma' ? 'goma' : undefined, skill: undefined };
  }

  /** Cambia lo que llevan los artilugios: el combo que sale se celebra (y, la primera vez, se apunta en el cuaderno). */
  private setGadgets(next: GadgetBattle): void {
    const before = this.gadgets.fired;
    this.gadgets = next;
    for (const id of next.fired) if (!before.includes(id)) this.comboFired(id);
    this.refreshMeter();
  }

  private comboFired(id: ComboId): void {
    const combo = getCombo(id);
    if (!combo) return;
    const locale = this.progress.locale;
    const first = !this.progress.tricks.found.includes(id);
    this.progress.tricks = findCombo(this.progress.tricks, id);
    saveProgress(this.progress);
    sfx('quest');
    const text = first ? trf('comboFound', locale, { name: combo.name[locale] }) : combo.name[locale];
    this.time.delayedCall(first ? 500 : 200, () => banner(text, 'streak', first ? 2600 : 1600, 'normal', 'sparkle'));
  }

  /** Al empezar: la tiza que quedó escrita (Pizarra Llena) y, si un combo lleva tres combates sin salir, la pista de Uni. */
  private announceStartGadgets(): void {
    this.refreshMeter();
    if (this.tutorial) return;
    if (this.gadgets.fired.includes('pizarra-llena')) this.time.delayedCall(this.exam ? 2600 : 900, () => this.comboFired('pizarra-llena'));
    const hint = uniComboHints(this.progress.tricks, this.gear.combos)[0];
    const combo = hint ? getCombo(hint) : undefined;
    if (combo) this.time.delayedCall(this.exam ? 5200 : 4000, () => this.sayWildcards(combo.uniHint[this.progress.locale]));
  }

  /**
   * Lo que dejan los artilugios al acabar: la Esponja de Aina, la tiza que
   * sigue escrita (Pizarra Llena) y los combos que se llevaban sin salir
   * (a los tres, Uni da una pista).
   */
  private endGadgets(won: boolean): void {
    const end = endBattleGear(this.gadgets, this.gear, { won, lostHeart: this.lostHeart });
    this.charge(end.meterGain);
    this.progress.chalk = end.chalk;
    this.progress.tricks = countComboMisses(this.progress.tricks, this.gear.combos, this.gadgets.fired);
    saveProgress(this.progress);
  }

  /** «¡Has conseguido…!» con los artilugios nuevos (el castillo, la revancha, el álbum…), después de los carteles. */
  private announceLater(ms: number): void {
    this.time.delayedCall(ms, () => {
      if (this.scene.isActive()) void announceGadgets(this.progress, { bike: false });
    });
  }

  /** Decide lo que anuncia la criatura en el turno que empieza. */
  private chooseIntent(previous: IntentId | undefined, stunned: boolean): void {
    const forced = this.forcedSkill();
    const ctx: IntentContext = {
      band: this.progress.band,
      who: this.guardian ? 'guardian' : this.boss ? 'boss' : (this.creature?.family ?? 'sumus'),
      previous,
      turn: this.intentTurn,
      phase: this.bossPhase,
      tutorial: this.tutorial !== undefined,
      guardable: guardableOperators(this.progress.profile, forced),
      weakTo: this.weakTo,
      idle: this.idle,
      stunned,
      // Las manías (#216): solo las criaturas, nunca en una prueba ni en el rato de clase.
      mania: this.creature !== undefined && !this.boss && forced === undefined,
    };
    this.intent = nextIntent(ctx, this.rng);
    if (this.tower) this.applyTowerIntent(previous, stunned, forced);
    // En la Torre del día la regla del piso cambia los turnos: ahí no hay previsión segura.
    this.forecast = this.kit.forecast && !this.tower ? forecastIntent(ctx, this.intent.id) : undefined;
    this.intentTurn += 1;
    this.refreshIntent();
  }

  /**
   * Torre (#181): la regla del piso decide lo que anuncia en ciertos turnos
   * (dormilona, golpe fuerte, con escudo, manía ya y el patrón del Vigía).
   * Nunca más turnos sin actuar de los que se puede, ni una guardia sin nada
   * de qué protegerse, ni una manía si no tiene.
   */
  private applyTowerIntent(previous: IntentId | undefined, stunned: boolean, forced: SkillId | undefined): void {
    if (stunned || previous === 'charge') return;
    const want = towerIntent(this.tower?.rule, this.intentTurn);
    if (want === undefined) return;
    if (want === 'rest' && !canIdle(this.idle)) return;
    if (want === 'guard') {
      const ops = guardableOperators(this.progress.profile, forced);
      if (ops.length === 0) return;
      const weak = this.weakTo;
      this.intent = { id: 'guard', guard: weak !== undefined && ops.includes(weak) ? weak : this.rng.pick(ops) };
      return;
    }
    if (want === 'mania' && (this.creature === undefined || forced !== undefined)) return;
    this.intent = { id: want };
  }

  /** Lo que anuncia, en una línea («Va a atacar», «Se protege de las restas»…). */
  private intentTitle(): string {
    const intent = this.intent;
    const locale = this.progress.locale;
    if (intent.id === 'guard') return tr(GUARD_TEXT[intent.guard ?? '+'], locale);
    if (intent.id === 'mania') return tr(MANIA_TEXT[this.creature ? creatureMania(this.creature) : 'jump'], locale);
    // La revancha: el Gran Borrón anuncia el mismo golpe del primer minuto (debate de la entrada, 13 dic).
    if (intent.id === 'smash' && this.borronRematch()) return tr('borronSmash', locale);
    return tr(INTENT_TEXT[intent.id], locale);
  }

  private clearIntent(): void {
    if (!this.intentLabel) return;
    this.intentLabel.textContent = '';
    this.intentLabel.removeAttribute('aria-label');
  }

  /** Lo que quita el anuncio si no se para, en corto («−1» y un corazón), o nada si este turno no ataca. */
  private intentCost(): string | undefined {
    const id = this.intent.id;
    if (id === 'attack' || id === 'guard' || id === 'mania') return '−1';
    if (id === 'smash') return `−${this.smashPower}`;
    return undefined;
  }

  /** El niño está resolviendo una cuenta (el panel enseña un ejercicio). */
  private solving = false;
  /** El engranaje de Ajustes, arriba a la derecha del combate (H12). */
  private gearButton: HTMLButtonElement | undefined;

  /** El bocadillo encima de la criatura (HTML, letra clara). */
  private refreshIntent(): void {
    const label = this.intentLabel;
    if (!label) return;
    label.dataset.intent = this.intent.id;
    const mini = this.solving && this.intentCost() !== undefined;
    label.classList.toggle('intent-mini', mini);
    label.removeAttribute('aria-label');
    if (mini) {
      // El lector de pantalla sigue oyendo el aviso: va en el texto alternativo del estallido (un div no admite aria-label).
      const boom = icon('boom', 24);
      boom.alt = plainText(this.intentTitle(), this.progress.locale);
      label.replaceChildren(boom);
      this.placeIntent();
      return;
    }
    richText(label, this.intentTitle(), this.progress.locale);
    // Brote (#260): el bocadillo dice también lo que pasa si no se para («−1» y un corazón), porque el panel ya no lo repite.
    if (this.young) {
      const cost = this.intentCost();
      if (cost) {
        const small = document.createElement('span');
        small.className = 'battle-intent-cost';
        small.textContent = cost;
        small.append(icon('heart', 24));
        label.append(small);
        label.setAttribute('aria-label', plainText(`${this.intentTitle()}. ${trf(INTENT_NOTE[this.intent.id], this.progress.locale, { n: this.smashPower })}`, this.progress.locale));
      }
    }
    // Previsión de las cartas: lo de después, en pequeño, como el parte del tiempo.
    const next = this.forecast ? FORECAST_TEXT[this.forecast] : undefined;
    if (next) {
      const small = document.createElement('span');
      small.className = 'battle-intent-forecast';
      richText(small, tr(next, this.progress.locale), this.progress.locale);
      label.append(small);
    }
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
    const at = this.enemy?.home ?? ENEMY_AT;
    const x = c.left - g.left + (at.x / this.scale.width) * c.width;
    // Encima de la barra de vida, sin taparla (22 dic): la barra va a media criatura + 12 por encima.
    const barTop = at.y - (this.enemy?.sprite.displayHeight ?? 128) / 2 - 14;
    const y = c.top - g.top + ((barTop - 4) / this.scale.height) * c.height;
    // Que no se meta debajo del marcador de arriba (en vertical, con el teclado abierto, el combate es bajito).
    const hud = document.querySelector<HTMLElement>('.hud:not([hidden])')?.getBoundingClientRect();
    // Ni por encima del borde de arriba (móvil girado: se cortaba «Va a atacar») ni por los lados.
    const minTop = hud && hud.height > 0 ? hud.bottom - g.top + 4 + label.offsetHeight : label.offsetHeight + 4;
    const half = label.offsetWidth / 2 + 4;
    const top = Math.max(y, minTop);
    // Ni debajo del engranaje de Ajustes (móvil girado, H12): si le llega a la altura, se aparta a la izquierda.
    const gear = this.gearButton && !this.gearButton.hidden ? this.gearButton.getBoundingClientRect() : undefined;
    const right = gear && top - label.offsetHeight < gear.bottom - g.top + 4 ? gear.left - g.left - 4 : g.width;
    const left = Math.min(Math.max(x, half), Math.max(half, right - half));
    label.style.left = `${Math.round(left)}px`;
    label.style.top = `${Math.round(top)}px`;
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

  private startTurn(action: DuelButton): void {
    if (this.busy || this.turn || this.maniaTurn || this.sparkTurn) return;
    // Por si el botón llega tarde: tiene que estar en pantalla ahora.
    if (!this.buttons.includes(action)) return;
    this.parry = undefined;
    this.cut = false;
    if (this.tutorial) {
      const used = (this.tutorial.used ??= {});
      if (action === 'shield') used.shield = true;
      else if (action === 'chain') used.chain = true;
      else if (action === 'card0' || action === 'card1') used.card = true;
    }
    if (action === 'chain') return this.startChain();
    if (action === 'mania') return this.startMania();
    if (action === 'rescue') return this.startSpark();
    const locale = this.progress.locale;
    const exam = this.exam;
    const forced = this.forcedSkill();
    // Con prueba, cada gesto (carta o Escudo) es la pregunta que toca.
    const examSkill = exam && forced ? exam.queue[exam.asked] : undefined;
    const examIndex = examSkill && exam ? exam.asked : undefined;
    if (exam && examSkill) exam.asked += 1;
    if (action === 'shield') {
      const profile = this.progress.profile;
      // La goma (una resta) o el reparto del Paraguas. En una prueba con nota la cuenta es la de la prueba: la goma cura igual.
      const twist = this.shieldTwistNow();
      if (twist.twist === 'share') this.gadgets = useShare(this.gadgets);
      const skill = forced ?? twist.skill ?? activeWeekFocus(profile) ?? currentSkill(profile);
      const slot: Slot = forced || skill === currentSkill(profile) ? 'current' : 'review';
      const seed = randomSeed();
      const exercise = generateExercise(skill, createRng(seed));
      // En una prueba con nota se escribe, para que elegir entre 3 no cambie la nota.
      const choices = forced ? undefined : shieldChoices(exercise.answer, this.rng);
      const tag = twist.twist === 'goma' ? tr('gomaTag', locale) : twist.twist === 'share' ? tr('shareTag', locale) : undefined;
      this.beginTurn({ gesture: 'shield', exercise, slot, card: undefined, strong: false, choices, seed, examIndex, tag, twist: twist.twist });
      if (choices) this.panel.showChoices(exercise, choices, tag);
      else this.panel.showExercise(exercise, tag);
      return;
    }
    const card = this.cards[action === 'card0' ? 0 : 1];
    if (!card) return;
    // El tambor: tres cuentas seguidas de la misma tabla.
    if (card.special === 'drum') return this.startDrum(card);
    const exercise = cardExercise(card);
    const tag = card.slot === 'challenge' ? tr('challenge', locale) : card.slot === 'review' ? tr('review', locale) : undefined;
    this.beginTurn({ gesture: 'card', exercise, slot: card.slot, card, strong: card.slot === 'challenge', choices: undefined, seed: card.seed, examIndex, tag, ladder: card === this.ladderCard });
    this.panel.showExercise(exercise, tag);
  }

  private beginTurn(t: Omit<Turn, 'given' | 'tries' | 'hintLevel' | 'startedAt' | 'chose' | 'uni' | 'uniMisses'>): void {
    this.turn = { ...t, chose: t.choices !== undefined, given: undefined, tries: 0, hintLevel: 0, uni: false, uniMisses: 0, startedAt: performance.now() };
  }

  /** Cadena: tres cuentas seguidas. El Chispómetro se gasta entero (el ábaco rellena hasta la mitad). */
  private startChain(): void {
    const band = this.progress.band;
    const links = chainLinks(this.progress.profile, this.rng, this.kit);
    // Aguacero: cada gota del cubo es un eslabón más (un reparto que pega 5).
    const drops = dropLinks(this.gadgets, this.progress.profile, this.rng);
    this.gadgets = drops.state;
    this.chain = { links: [...links, ...drops.links], index: 0, kind: 'chain', allFirst: true };
    this.meter = spendMeter(this.meter, band);
    // Nudo de marinero: soltarla mientras carga devuelve una casilla (sin pasar de la mitad).
    const refund = knotRefund(this.gear, this.intent.id);
    if (refund > 0) {
      const half = Math.floor(meterSize(band) / 2);
      this.meter = { ...this.meter, sparks: Math.max(this.meter.sparks, Math.min(half, this.meter.sparks + refund)) };
    }
    this.saveMeter();
    sfx('bolt');
    this.cut = chainCuts(this.intent.id);
    this.startLink();
  }

  /** El tambor: tres redobles de la misma tabla con el otro factor seguido. No gasta el Chispómetro ni aturde. */
  private startDrum(card: Card): void {
    this.chain = { links: drumBeats(card, this.gear), index: 0, kind: 'drum', allFirst: true };
    sfx('quest');
    this.startLink();
  }

  private startLink(): void {
    const chain = this.chain;
    const link = chain?.links[chain.index];
    if (!chain || !link) return;
    const exercise = cardExercise(link);
    this.busy = false;
    const locale = this.progress.locale;
    const tag =
      chain.kind === 'drum'
        ? drumRhythm(chain.links, chain.index)
        : chain.index >= CHAIN_LINKS
          ? `{icon:drop} ${tr('dropLink', locale)}`
          : `{icon:bolt} ${trf('chainLink', locale, { n: chain.index + 1 })}`;
    this.beginTurn({ gesture: 'chain', exercise, slot: link.slot, card: undefined, strong: link.slot === 'challenge', choices: undefined, seed: link.seed, examIndex: undefined, tag });
    this.panel.showExercise(exercise, tag);
  }

  private submit(answer: string): void {
    if (this.maniaTurn) return this.submitMania(answer);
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
      // Si Uni seguía diciendo «mira la pista», ya no hace falta: se va al acertar (H28).
      closeSceneDialog();
      this.finishTurn(true);
      return;
    }

    turn.tries += 1;
    this.panel.clearAnswer();
    // Detector de frustración (#263): tres fallos rápidos seguidos. Ser lento nunca cuenta.
    const now = performance.now();
    this.frustration = noteMiss(this.frustration, now - Math.max(turn.startedAt, this.lastMissAt));
    this.lastMissAt = now;
    if (this.canCalm(turn) && isFrustrated(this.frustration)) {
      sfx('wrong');
      return this.calmDown(turn);
    }
    // Fallar no quita corazones: el «uy» del juego, la criatura hace su gracia sin mirar al niño, y llegan la pista y otra oportunidad.
    sfx('wrong');
    this.creatureGag();
    // Con Uni: otra vez el último paso; si tampoco sale, Uni enseña cómo se hace (nadie se queda atascado).
    if (turn.uni) {
      turn.uniMisses += 1;
      if (turn.uniMisses >= DUEL.uniMisses) return this.showHow();
      this.panel.showFeedback(tr('uniMiss', locale), 'bad');
      return;
    }
    const help = this.help(turn);
    // Gastados los intentos gratis: Uni (si quedan comodines) o ver cómo se hace, que sin comodines se abre solo.
    if (help.stuck) {
      if (help.uni) return this.panel.showStuck(turn.exercise, this.uniView(), turn.tag);
      return this.showHow();
    }
    // El Escudo: si falla eligiendo, desaparecen las opciones y la escribe (no se adivina probando las tres).
    if (turn.choices) {
      turn.choices = undefined;
      this.panel.showExercise(turn.exercise, turn.tag);
    }
    // Cada fallo trae la siguiente pista automáticamente.
    this.showNextHint(tr('wrong', locale));
    // El primer fallo del primer combate: Uni cuenta entonces que fallar no quita nada (cada regla cuando aparece).
    if (this.tutorial && !this.tutorial.miss && !dialogOpen()) {
      this.tutorial.miss = true;
      void playScenes(['first-battle-miss'], { inScene: true });
    }
  }

  /**
   * ¿Puede saltar aquí el detector de frustración? No en el jefe, el Guardián
   * ni las pruebas (la nota tiene que ser de verdad, y ahí ya están Uni y «ver
   * cómo se hace»), ni con Uni, en la Cadena o al rescatar. Una vez por combate.
   */
  private canCalm(turn: Turn): boolean {
    return !this.calmed && !this.boss && !this.exam && this.forcedSkill() === undefined && !turn.uni && !turn.easy && (turn.gesture === 'card' || turn.gesture === 'shield');
  }

  /** Toques del teclado: muchos en poco tiempo son toques al azar (#263). */
  private noteKeyTap(): void {
    const turn = this.turn;
    if (!turn || this.busy) return;
    this.frustration = noteTap(this.frustration, performance.now());
    if (this.canCalm(turn) && isFrustrated(this.frustration)) this.calmDown(turn);
  }

  /**
   * Salta el detector: Uni baja la dificultad. La cuenta pasa a una más fácil
   * (una habilidad que ya domina), con tres botones; si sale, victoria fácil.
   * No se guarda nada de esto: la respuesta cuenta como una de repaso, sin más.
   */
  private calmDown(turn: Turn): void {
    const locale = this.progress.locale;
    this.calmed = true;
    this.frustration = CALM;
    const skill = easierSkill(this.progress.profile, turn.exercise.skill);
    const seed = randomSeed();
    const exercise = generateExercise(skill, createRng(seed));
    const choices = shieldChoices(exercise.answer, this.rng);
    const tag = tr('calmTag', locale);
    this.turn = { ...turn, exercise, seed, slot: 'review', strong: false, choices, chose: true, given: undefined, tries: 0, hintLevel: 0, startedAt: performance.now(), examIndex: undefined, tag, easy: true };
    this.panel.showChoices(exercise, choices, tag);
    this.panel.showFeedback(tr('calmUni', locale), 'info');
    if (voiceOn(this.progress) && hasVoice(locale)) speak(tr('calmUni', locale), locale);
  }

  /**
   * La victoria fácil: la criatura se queda con la chispa casi llena (a punto de
   * rescatar) y descansa el turno que viene. Sin carteles de premio.
   */
  private easyWin(): void {
    const target = Math.max(1, Math.floor(this.enemy.maxHp * 0.2));
    const dealt = this.damageEnemy(Math.max(0, this.enemy.hp - target));
    this.restNext = true;
    this.turn = undefined;
    this.time.delayedCall(150, () => {
      sfx('bolt');
      this.heroCast();
      castSpell(this, { x: this.player.home.x + 30, y: this.player.home.y - 20 }, this.enemy.home, true, () => {
        if (dealt > 0) this.hitFx(this.enemy, dealt, true);
      });
    });
    this.wait(PACE.cast, () => this.afterPlayer());
  }

  /** Lo que se puede pedir ahora en la cuenta (ver `helpState` en `duel.ts`). */
  private help(turn: Turn): ReturnType<typeof helpState> {
    // En la pregunta del Guardián no sale Uni (#217): tras dos fallos, «ver cómo se hace», sin gastar nada.
    const wildcards = turn.gesture === 'question' ? 0 : wildcardsLeft(this.wildcards);
    return helpState({ tries: turn.tries, hintLevel: turn.hintLevel, wildcards, uni: turn.uni });
  }

  /** Los puntos del botón de Uni. */
  private uniView(): UniView {
    const left = wildcardsLeft(this.wildcards);
    return { left, max: Math.max(left, this.wildcardsMax) };
  }

  /** Pinta las ayudas de la cuenta: pista (1 y 2), Uni desde el primer fallo y comprobar. */
  private refreshHelp(): void {
    const turn = this.turn;
    if (!turn || turn.uni || turn.choices) return;
    const help = this.help(turn);
    this.panel.setHelp({ hint: help.hint !== undefined, ...(help.uni ? { uni: this.uniView() } : {}) });
  }

  /** Pistas gratis: la 1 y la 2 (cada fallo trae la siguiente). La 3 es parte de Uni. */
  private showNextHint(prefix?: string): void {
    const turn = this.turn;
    if (!turn || this.busy || turn.uni) return;
    const next = this.help(turn).hint;
    if (next !== undefined) {
      turn.hintLevel = next;
      const hint = getHint(turn.exercise, next, this.progress.locale).text;
      // En un castillo (llave o Guardián), la pista dibuja su cosa contable (acta del 10 dic, punto 6).
      const picture = castleHintPicture(this.storyBattle?.castle, turn.exercise, next, this.progress.band, this.progress.locale);
      this.panel.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info', picture);
    } else if (prefix) {
      this.panel.showFeedback(prefix, 'bad');
    }
    this.refreshHelp();
  }

  /** Comodines del combate: según la edad y el tipo de combate, más los de la revancha del Guardián. */
  private startWildcards(): void {
    // Las derrotas solo cuentan con un Guardián aún sin ganar (`guardianLosses` da 0 si ya se ganó).
    const losses = this.guardian ? guardianLosses(this.progress.castles, this.guardian.id) : 0;
    this.wildcards = this.tower ? { left: towerWildcards(this.progress.band, this.tower.losses), extra: 0 } : startWildcards({ band: this.progress.band, battle: this.wildcardBattle, losses });
    this.wildcardsMax = wildcardsLeft(this.wildcards);
    this.refreshMeter();
    // Uni lo dice una vez al empezar (y lo lee con la voz automática). En el primer combate lo explica él en el diálogo.
    if (this.tutorial) return;
    const n = this.wildcardsMax;
    // Brote (#260): el cartel de los comodines no sale al empezar; Uni ya se ofrece al primer fallo.
    if (this.young) return;
    this.time.delayedCall(this.exam ? 2700 : 1600, () => this.sayWildcards(n === 1 ? tr('wildcardsStartOne', this.progress.locale) : trf('wildcardsStart', this.progress.locale, { n })));
  }

  /** Qué combate es para los comodines: jefe o Guardián (por fases), de clase o normal. */
  private get wildcardBattle(): WildcardBattle {
    if (this.boss) return 'boss';
    return this.exam?.kind === 'class' || activeSessionSkill() !== undefined ? 'classroom' : 'normal';
  }

  private sayWildcards(text: string): void {
    if (!this.scene.isActive()) return;
    banner(text, 'tip', 2200, 'normal', { portrait: 'uni' });
    if (voiceOn(this.progress) && hasVoice(this.progress.locale)) speak(text, this.progress.locale);
  }

  /** Gasta un comodín (solo al pulsarlo): Uni hace la cuenta paso a paso y el niño escribe el último número. */
  private callUni(): void {
    if (this.sparkTurn) return this.sparkUni();
    const turn = this.turn;
    if (!turn || this.busy || !this.help(turn).uni) return;
    this.wildcards = spendWildcard(this.wildcards);
    turn.uni = true;
    turn.choices = undefined;
    sfx('quest');
    this.refreshMeter();
    this.panel.showUni(turn.exercise, uniGuide(turn.exercise, this.progress.locale), turn.tag);
  }

  /**
   * Sin resolver: Uni enseña cómo se hace (los pasos y el número) y, al
   * tocar «Entendido», el turno acaba sin efecto. No se pierde nada ganado.
   */
  private showHow(): void {
    if (this.sparkTurn) return this.sparkHow();
    const turn = this.turn;
    if (!turn || this.busy) return;
    this.panel.showHow(turn.exercise, uniGuide(turn.exercise, this.progress.locale), turn.tag);
  }

  private howDone(): void {
    if (!this.turn || this.busy) return;
    // Vienen cartas nuevas: si el globo de Uni sigue abierto, hablaría de las de antes.
    closeSceneDialog();
    // Sin resolver ni con Uni no se pierde nada: los corazones solo se pierden por no parar el golpe (10 dic, Luis).
    this.finishTurn(false);
  }

  /**
   * Lo que cuenta fuera del combate (igual para todos los gestos): dominio,
   * Cifras, XP, misiones, gemas y la respuesta al servidor. Elegir entre 3
   * cuenta para el dominio como acertar con ayuda (nunca igual que escribir).
   */
  private recordAnswer(turn: Turn, correct: boolean): void {
    // Con Uni (también tras «Ver cómo se hace») siempre es con ayuda: dominio +5, y nunca cuenta para la nota.
    const helped = turn.tries > 0 || turn.hintLevel > 0 || turn.chose || turn.uni;
    const skill = turn.exercise.skill;
    // Para la nota solo cuenta acertar a la primera sin pista. El tiempo no se mira.
    if (turn.examIndex !== undefined) this.exam?.answers.push({ skill, firstTry: correct && !helped });
    this.tally.push({ skill, solved: correct, firstTry: correct && !helped });
    // Eco (torre): la carta siguiente puede empezar por este resultado.
    if (correct) this.lastSolved = turn.exercise.answer;

    const skillBefore = this.progress.profile[skill];
    const wasMastered = isMastered(skillBefore);
    const wardrobeBefore = wardrobeOf(this.progress);
    this.progress.profile = applyAnswer(this.progress.profile, skill, { correct, helped, slot: turn.slot });
    // La escalera cuenta solo a la primera y sin ayuda; al completarse da el dominio inicial (nunca baja nada).
    if (turn.ladder) {
      const answer = turn.given === undefined ? undefined : { skill, seed: String(turn.seed), given: turn.given, exercise: exerciseView(turn.exercise), helped, hintsUsed: turn.hintLevel };
      notePlacement(this.progress, answer, correct && !helped);
    }
    // Las cuentas de lo que aprende, con ayuda o sin ella, también entrenan para la Lupa del Corro.
    if (correct && turn.slot === 'current' && corroOpen(this.progress) && trainMine()) banner(tr('corroLensBattle', this.progress.locale), 'tip', 1600, 'normal', LENS_GLYPH);
    // Saber guarda la mejor marca de habilidades dominadas: nunca baja y sube el golpe del reto (#223).
    this.progress.knowledge = knowledgeLevel(this.progress.knowledge, this.progress.profile);
    this.kit = { ...this.kit, challenge: challengeDamage(this.progress.knowledge) };
    const score = scoreAnswer({
      correct,
      difficulty: turn.exercise.difficulty,
      streak: this.streak,
      helped,
      // Sin tiempo no se mide: no hay bonus de rapidez, pero los puntos no bajan.
      elapsedMs: this.progress.settings.timed ? performance.now() - turn.startedAt : undefined,
    });
    this.streak = correct ? this.streak + 1 : 0;
    // Cuentas resueltas en este combate: hacen crecer a la compañera y deciden cuándo echa una mano (#177).
    if (correct) this.resolvedHere += 1;
    noteSessionAnswer(correct);
    // Límite diario: lo ya dominado da Cifras hasta un tope; lo que cuesta, un extra (#13).
    const earned = addAnswerCoins(this.progress, score.total, skillBefore, turn.slot);
    this.lastEarned = earned.coins;
    // De 5 a 8 años (#260), nada de Cifras en mitad del combate: el tope ni se dice y las misiones se cuentan al salir.
    // Una vez por sesión y en positivo (debate del 15 dic), no en cada combate.
    if (earned.capped && !capNoticeSeen && !this.young) {
      capNoticeSeen = true;
      banner(tr('coinCapReached', this.progress.locale), 'tip', 2600);
    }
    // Misiones del día: acertar (fallar no cuenta ni resta).
    const missionsDone = applyMissionEvent(this.progress, { type: 'answer', correct, operator: turn.exercise.operator, strong: turn.strong });
    for (const m of missionsDone) {
      const text = `${tr('missionDone', this.progress.locale)} +${m.reward} ${tr('coins', this.progress.locale)}`;
      if (this.young) this.missionsLater.push(text);
      else banner(text, 'win', 2200);
    }
    // La XP solo sube (fallar da 0) y no mira el tiempo ni la racha; el nivel sale de ella.
    const levelBefore = levelForXp(this.progress.xp);
    this.progress.xp += xpForAnswer({ correct, difficulty: turn.exercise.difficulty, helped });
    const levelAfter = levelForXp(this.progress.xp);
    const locale = this.progress.locale;
    // La gema se gana al cruzar el umbral jugando: lo que da la prueba de nivel no cuenta.
    if (!wasMastered && isMastered(this.progress.profile[skill]) && !this.progress.gems.includes(skill)) {
      this.progress.gems.push(skill);
      showGemCelebration(getSkill(skill), locale);
    }
    saveProgress(this.progress);
    this.refreshHud();
    showNewItems(earnedSince(wardrobeBefore, this.progress), this.progress);
    if (levelAfter > levelBefore) {
      const ui = document.getElementById('ui');
      if (ui) showLevelUp(ui, levelAfter, locale, voiceOn(this.progress));
      // Subir de nivel cura 1 corazón (#225): en un combate normal, dentro del tope por combate; en el jefe, el
      // Guardián o una prueba se guarda y se da al acabar, gane o pierda (acta del Guardián, tema 3).
      const heal = levelUpHeal(this.hearts, this.healed, { boss: this.boss, exam: this.exam !== undefined });
      this.savedHeal += heal.saved;
      this.applyHeal(heal);
    }
    this.reportAnswer(turn, helped);
  }

  /** Cifras de la última respuesta (para el mensaje corto tras acertar). */
  private lastEarned = 0;

  private finishTurn(correct: boolean): void {
    const turn = this.turn;
    if (!turn) return;
    this.busy = true;
    // A la primera y sin pista (eligiendo bien, en el Escudo): carga el Chispómetro, rebota y cura.
    const firstTry = correct && turn.tries === 0 && turn.hintLevel === 0;
    if (correct) this.frustration = noteCorrect();
    this.recordAnswer(turn, correct);
    const locale = this.progress.locale;
    if (correct) {
      // Corto: sin frases largas ni Cifras (#213). El número que vuela ya dice lo que ha pasado.
      this.flyFrom = this.panel.takeAnswerRect();
      this.panel.showCasting(tr('correct', locale));
      sfx('correct');
      this.buddyCheer();
      if (this.streak >= 3 && !this.young) banner(`${tr('streak', locale)} ×${this.streak}!`, 'streak', 1100, 'small');
      // Tres seguidas (y seis, nueve…): ataque especial, solo de verse y oírse (#178). Sin reloj.
      if (this.streak % 3 === 0) this.specialFx();
    }
    if (turn.easy && correct) return this.easyWin();
    if (turn.gesture === 'chain') return this.finishLink(turn, correct);
    if (turn.gesture === 'question') return this.finishQuestion(turn, correct, firstTry);
    if (turn.gesture === 'shield') {
      // Para el golpe de este turno si sale, aunque sea escribiendo o con pista (entonces sin rebote ni cura).
      if (correct) {
        // Hebilla: si solo falló eligiendo, devuelve como a la primera.
        this.parry = gearParry({ kind: this.kit.shield, firstTry, ...(this.kit.light ? { light: true } : {}) }, this.gear, { tries: turn.tries, chose: turn.chose });
        this.hearts = raiseShield(this.hearts);
        this.refreshHearts();
        const wasFull = meterFull(this.meter, this.progress.band);
        const gain = parryGain(this.gadgets, this.gear, { firstTry, base: gestureGain({ gesture: 'shield', slot: turn.slot, firstTry }, this.kit) });
        // La goma devuelve el corazón (dentro del tope); el Aguacero echa una gota; Borrón y Cuenta Nueva le borra el plan.
        const after = afterParry(this.gadgets, this.gear, { firstTry, meterFull: wasFull });
        this.setGadgets(after.state);
        if (after.gomaHeal) this.healOne();
        if (after.restNext) this.restNext = true;
        this.charge(gain);
        this.time.delayedCall(150, () => {
          sfx('quest');
          this.heroCast();
          floatText(this.player.home.x, this.player.home.y - 60, tr('duelShieldUp', locale), 'info', this.gameWidth);
          burst(this, this.player.home.x, this.player.home.y, 'star', 10);
        });
      }
      this.turn = undefined;
      return this.wait(correct ? PACE.cast : 400, () => this.creatureTurn());
    }
    // Una carta: su daño contra lo que anuncia la criatura. Con pista, el mismo.
    const card = turn.card;
    if (correct && card) {
      const effect = cardEffect(card, { weakTo: this.weakTo, intent: this.intent.id, guard: this.intent.guard }, this.kit);
      if (this.creature) {
        if (turn.strong) this.studyHits.strong = true;
        if (effect.weak && effect.damage > 0) this.studyHits.weak = true;
      }
      this.charge(gestureGain({ gesture: 'card', slot: card.slot, firstTry }, this.kit));
      const strong = turn.strong || effect.weak || card.special !== undefined;
      // Lo que suman los pequeños y el Trazo de la tiza (solo suman: el único multiplicador es la debilidad).
      const bonus = cardBonus(this.gadgets, this.gear, { firstTry, star: card.slot === 'challenge' && this.kit.starCard, damage: effect.damage });
      const chalk = chalkBonus(bonus.state, this.gear, { damage: effect.damage });
      this.setGadgets(card.special === 'chalk' ? writeChalk(chalk.state) : chalk.state);
      const dealt = this.damageEnemy(effect.damage + bonus.bonus + chalk.bonus);
      if (card.special === 'chalk') this.time.delayedCall(700, () => floatText(this.player.home.x, this.player.home.y - 70, tr('chalkWritten', locale), 'info', this.gameWidth));
      // El número de la respuesta vuela hasta la criatura y se convierte en el golpe (#213).
      sfx(strong ? 'bolt' : 'spark');
      const weak = effect.weak && effect.damage > 0 ? this.weakTo : undefined;
      this.landHit(dealt, { firstTry, strong, weak, label: shownAnswer(turn.exercise, turn.given, this.progress.locale) }, () => {
        if (!effect.guarded) return false;
        floatText(this.enemy.home.x, this.enemy.home.y - 50, tr('duelGuarded', locale), 'info', this.gameWidth);
        burst(this, this.enemy.home.x, this.enemy.home.y, 'puff', 10);
        return true;
      });
    } else if (card) {
      // La primera carta (Pluma de Aina) se gasta acierte o no.
      this.gadgets = cardBonus(this.gadgets, this.gear, { firstTry: false, star: false, damage: 0 }).state;
    }
    this.turn = undefined;
    this.wait(correct ? PACE.cast : 400, () => this.afterPlayer());
  }

  /** Un eslabón de la Cadena: pega lo suyo (la mitad con ayuda, nada si no sale) y sigue con el siguiente. */
  private finishLink(turn: Turn, correct: boolean): void {
    const chain = this.chain;
    const link = chain?.links[chain.index];
    if (!chain || !link) return;
    const helped = turn.tries > 0 || turn.hintLevel > 0 || turn.uni;
    if (!correct || helped) chain.allFirst = false;
    // Con el Cubo de Remo, con ayuda pega entero; la tiza suma a cada eslabón y a cada redoble.
    const base = gearLinkDamage(link, { solved: correct, helped }, this.gear);
    const chalk = chalkBonus(this.gadgets, this.gear, { damage: base });
    this.setGadgets(chalk.state);
    const dealt = this.damageEnemy(base + chalk.bonus);
    if (turn.strong && correct && this.creature) this.studyHits.strong = true;
    const big = chain.index === chain.links.length - 1;
    sfx(big ? 'bolt' : 'spark');
    if (correct) this.landHit(dealt, { firstTry: correct && !helped, strong: big, label: shownAnswer(turn.exercise, turn.given, this.progress.locale) });
    this.turn = undefined;
    chain.index += 1;
    const done = chain.index >= chain.links.length;
    const last = done || this.enemy.hp <= 0;
    if (!last) return this.wait(PACE.chainLink, () => this.startLink());
    this.chain = undefined;
    if (chain.kind === 'drum') {
      // El tambor llena una casilla si los tres redobles salen a la primera. No aturde ni corta la carga.
      if (done && chain.allFirst) this.charge(1);
    } else {
      // Fin de la Cadena: aturde a la criatura el turno que viene (dos con el Eslabón de hierro) y le corta la carga.
      this.stunLeft = chainStun(this.gear);
    }
    this.wait(PACE.cast, () => this.afterPlayer());
  }

  /** Fondo del combate: de día, al atardecer (el jefe) o en una cueva o un castillo. */
  private bgMood: 'day' | 'dusk' | 'cave' = 'day';
  private backdrop: Phaser.GameObjects.Graphics | undefined;
  private platforms: Phaser.GameObjects.Graphics[] = [];

  /**
   * Recoloca el combate con la forma del juego de ahora (#265): fondo,
   * tarimas, luchadores, compañero y bocadillo. Los luchadores se mueven lo
   * mismo que su sitio, para que una animación a medias (la criatura que se va)
   * no vuelva de golpe.
   */
  private relayout(): void {
    if (!this.player || !this.enemy) return;
    const size = { width: this.scale.width, height: this.scale.height };
    const l = battleLayout(size);
    this.backdrop?.destroy();
    for (const p of this.platforms) p.destroy();
    this.backdrop = drawBattleBackground(this, size.width, size.height, this.bgMood, l.horizon);
    this.platforms = [drawPlatform(this, l.hero.x, l.hero.y + 30, l.heroPlatform), drawPlatform(this, l.enemy.x, l.enemy.y + 62, l.enemyPlatform)];
    const move = (f: Fighter, to: { x: number; y: number }): void => {
      f.sprite.setPosition(f.sprite.x + to.x - f.home.x, f.sprite.y + to.y - f.home.y);
      f.home.x = to.x;
      f.home.y = to.y;
    };
    move(this.player, l.hero);
    move(this.enemy, l.enemy);
    this.buddy?.setPosition(l.buddy.x, l.buddy.y);
    this.drawBar(this.enemy);
    // Con el teclado abierto en vertical, el combate es bajito: solo quedan los corazones abajo.
    document.getElementById('game')?.classList.toggle('battle-short', size.height < SHORT_BATTLE);
    this.placeIntent();
  }

  /** Ancho del mundo del combate (cambia con la pantalla, #265). */
  private get gameWidth(): number {
    return this.scale.width;
  }

  // ——— Sentir el golpe (#213) ———

  /** De dónde sale el número que vuela: lo último que se contestó (se recoge antes de quitar el teclado). */
  private flyFrom: DOMRect | undefined;

  /** Un punto del combate en la pantalla (para el número que vuela). */
  private screenPoint(gameX: number, gameY: number): { x: number; y: number } | undefined {
    const c = this.game.canvas.getBoundingClientRect();
    if (c.width === 0) return undefined;
    return { x: c.left + (gameX / this.scale.width) * c.width, y: c.top + (gameY / this.scale.height) * c.height };
  }

  /**
   * El golpe del niño: el número de su respuesta vuela desde el panel hasta la
   * criatura y allí se convierte en el daño. A la primera, brilla en dorado,
   * suena una nota más alta (sube con la racha) y el golpe se congela un
   * instante. Los números ya están puestos: esto solo es lo que se ve.
   * `guarded` pinta otra cosa al llegar (se protege) y devuelve true si lo ha hecho.
   */
  private landHit(dealt: number, o: { firstTry: boolean; strong: boolean; weak?: Operator; label: string }, guarded?: () => boolean): void {
    const from = this.flyFrom;
    this.flyFrom = undefined;
    this.heroCast();
    const land = (): void => {
      if (!this.scene.isActive()) return;
      if (guarded?.()) return;
      if (o.firstTry) sfxNote(streakNote(this.streak));
      if (dealt > 0) this.hitFx(this.enemy, dealt, o.strong, o.firstTry);
      if (dealt > 0 && o.weak) this.weakFx(o.weak);
      if (!o.firstTry || reducedMotion()) return;
      // Destello y un parón cortito: el golpe a la primera se siente.
      this.cameras.main.flash(90, 255, 236, 160);
      this.tweens.pauseAll();
      window.setTimeout(() => this.tweens.resumeAll(), HIT_FEEL.hitStop);
    };
    this.flyNumber(from, o.label, o.firstTry, land);
  }

  /** El número que vuela (HTML, letra clara) del panel a la criatura. Sin animaciones, llega al momento. */
  private flyNumber(from: DOMRect | undefined, text: string, gold: boolean, land: () => void): void {
    const to = this.screenPoint(this.enemy.home.x, this.enemy.home.y - 30);
    if (!from || !to || reducedMotion() || typeof document.body.animate !== 'function') return land();
    const node = document.createElement('div');
    node.className = `fx-fly${gold ? ' fx-fly-gold' : ''}`;
    node.textContent = text;
    // Sin número (la nube que escondía la manía): vuela un brillo.
    if (text === '') node.append(glyph('sparkle', 36));
    node.setAttribute('aria-hidden', 'true');
    const x = from.left + from.width / 2;
    const y = from.top + from.height / 2;
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    document.body.append(node);
    const anim = node.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)' },
        { transform: `translate(calc(-50% + ${Math.round((to.x - x) * 0.5)}px), calc(-50% + ${Math.round((to.y - y) * 0.5 - 40)}px)) scale(1.25)`, offset: 0.5 },
        { transform: `translate(calc(-50% + ${Math.round(to.x - x)}px), calc(-50% + ${Math.round(to.y - y)}px)) scale(0.7)` },
      ],
      { duration: HIT_FEEL.fly, easing: 'ease-in' },
    );
    anim.onfinish = () => {
      node.remove();
      land();
    };
  }

  /** Cada familia encaja el golpe a su manera: Sumus bota, Restus se agacha, Multiplus se infla… */
  private react(kind: (typeof FAMILY_REACTION)[keyof typeof FAMILY_REACTION]): void {
    const sprite = this.enemy.sprite;
    const home = this.enemy.home;
    const base = 4;
    this.tweens.killTweensOf(sprite);
    sprite.setPosition(home.x, home.y).setScale(base).setAngle(0);
    if (kind === 'bounce') this.tweens.add({ targets: sprite, y: home.y - 16, duration: 120, yoyo: true, ease: 'Quad.easeOut', onComplete: () => sprite.setY(home.y) });
    else if (kind === 'duck') this.tweens.add({ targets: sprite, scaleY: base * 0.78, y: home.y + 8, duration: 120, yoyo: true, onComplete: () => sprite.setScale(base).setY(home.y) });
    else if (kind === 'puff') this.tweens.add({ targets: sprite, scale: base * 1.14, duration: 130, yoyo: true, onComplete: () => sprite.setScale(base) });
    else if (kind === 'wobble') this.tweens.add({ targets: sprite, angle: 10, duration: 80, yoyo: true, repeat: 1, onComplete: () => sprite.setAngle(0) });
    else {
      this.time.delayedCall(90, () => sprite.setFlipX(true));
      this.time.delayedCall(220, () => sprite.setFlipX(false));
      this.tweens.add({ targets: sprite, y: home.y - 8, duration: 110, yoyo: true, onComplete: () => sprite.setY(home.y) });
    }
  }

  /** Mira si la criatura ha pasado de entera a tocada o a punto, y lo enseña una vez. */
  private updateMood(): void {
    const mood = creatureMood(this.enemy.hp, this.enemy.maxHp);
    if (mood === this.mood) return;
    this.mood = mood;
    if (this.enemy.hp <= 0) return;
    const at = this.enemy.home;
    if (mood === 'faint') floatGlyph(at.x + 34, at.y - 56, ['dizzy'], 'info', this.gameWidth);
  }

  private moodTimer: Phaser.Time.TimerEvent | undefined;

  /**
   * Los tres estados de la criatura (#213): entera respira como siempre;
   * tocada se tambalea de vez en cuando; a punto se marea (estrellitas) y se
   * agacha. Nunca mira al niño ni se burla. Sin animaciones, nada.
   */
  private watchMood(): void {
    this.moodTimer?.remove(false);
    this.moodTimer = undefined;
    if (reducedMotion()) return;
    this.moodTimer = this.time.addEvent({
      delay: 1700,
      loop: true,
      callback: () => {
        const sprite = this.enemy.sprite;
        if (this.enemy.hp <= 0 || this.busy || this.tweens.isTweening(sprite)) return;
        const home = this.enemy.home;
        if (this.mood === 'hurt') this.tweens.add({ targets: sprite, angle: -5, duration: 260, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => sprite.setAngle(0) });
        if (this.mood === 'faint') {
          burst(this, home.x, home.y - 52, 'star', 3);
          this.tweens.add({ targets: sprite, y: home.y + 6, angle: 6, duration: 420, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => sprite.setAngle(0).setY(home.y) });
        }
      },
    });
  }

  /** El remate: medio segundo a cámara lenta, un destello y la criatura recupera el color. */
  private finisherFx(): void {
    this.grey?.reset();
    burst(this, this.enemy.home.x, this.enemy.home.y, 'star', 18);
    if (reducedMotion()) return;
    this.cameras.main.flash(160, 255, 255, 255);
    this.tweens.timeScale = HIT_FEEL.finisher.speed;
    window.setTimeout(() => {
      this.tweens.timeScale = 1;
    }, HIT_FEEL.finisher.ms);
  }

  /** El resumen del combate (#213): cuántas ha resuelto y cuántas a la primera; de 8 a 12, también lo que más ha salido. */
  private summaryText(): string | undefined {
    const t = battleTally(this.tally);
    if (t.solved === 0) return undefined;
    const locale = this.progress.locale;
    const line = t.solved === 1 ? trf('summaryLineOne', locale, { first: t.firstTry }) : trf('summaryLine', locale, { solved: t.solved, first: t.firstTry });
    // En el primer combate, una sola frase: lo que ha hecho (menos texto, 22 dic 2026).
    if (this.young || this.tutorial || !t.top) return line;
    const name = getSkill(t.top).name[locale];
    return `${line} ${trf('summaryTop', locale, { skill: name.charAt(0).toLowerCase() + name.slice(1) })}`;
  }

  /** Uni lee el resumen en voz alta (con la voz automática; si no, con el altavoz del panel). */
  private sayTally(summary: string | undefined): void {
    if (!summary || !voiceOn(this.progress) || !hasVoice(this.progress.locale)) return;
    this.time.delayedCall(1200, () => {
      if (this.scene.isActive()) speak(summary, this.progress.locale);
    });
  }

  // ——— Manías (#216) ———

  /** Empieza la manía del turno: el formato de su familia, con números del nivel del niño. */
  private startMania(): void {
    const creature = this.creature;
    if (!creature) return;
    const challenge = createMania(creatureMania(creature), this.progress.profile, randomSeed(), this.progress.band);
    this.maniaTurn = { challenge, misses: 0, typed: false, off: [], tapped: [] };
    this.showMania();
  }

  /** Pinta la manía: su pregunta, lo que se ve y los botones (o el teclado, tras fallar eligiendo). */
  private showMania(feedback?: ManiaView['feedback']): void {
    const m = this.maniaTurn;
    const creature = this.creature;
    if (!m || !creature) return;
    const locale = this.progress.locale;
    const c = m.challenge;
    const title = tr(MANIA_TEXT[creatureMania(creature)], locale);
    const pick = (n: number, extra: Partial<ManiaOption> = {}): ManiaOption => ({ label: String(n), value: String(n), off: m.off.includes(String(n)), ...extra });
    const base = { title, typed: m.typed, ...(feedback ? { feedback } : {}) };
    let view: ManiaView;
    switch (c.kind) {
      case 'jump':
        view = { ...base, ask: trf('maniaJumpAsk', locale, { from: c.from, jump: c.jump }), layout: 'line', options: [{ label: String(c.from), value: '', done: true, smallIcon: 'trick' }, ...c.marks.map((n) => pick(n))] };
        break;
      case 'hide':
        view = { ...base, ask: tr('maniaHideAsk', locale), layout: 'clouds', options: c.clouds.map((cloud, i) => ({ label: cloud.text, value: String(i), off: m.off.includes(String(i)) })) };
        break;
      case 'grow':
        view = { ...base, ask: tr('maniaGrowAsk', locale), figure: { kind: 'series', numbers: c.series }, layout: 'row', options: c.options.map((n) => pick(n)) };
        break;
      case 'split':
        view = { ...base, ask: trf('maniaSplitAsk', locale, { parts: c.parts }), figure: { kind: 'pieces', whole: c.whole, parts: c.parts }, layout: 'row', options: c.options.map((n) => pick(n)) };
        break;
      case 'story':
        view = {
          ...base,
          ask: tr('maniaStoryAsk', locale),
          figure: { kind: 'story', text: c.story[locale] },
          layout: 'ops',
          options: c.options.map((op) => ({ label: operatorSign(op), value: op, off: m.off.includes(op), small: tr(OPERATOR_NAME[op], locale), aria: tr(OPERATOR_NAME[op], locale) })),
        };
        break;
      case 'order':
        view = { ...base, ask: tr('maniaOrderAsk', locale), layout: 'row', options: c.numbers.map((n) => pick(n, { done: m.tapped.includes(n) })) };
        break;
    }
    // Para los jugadores simulados (solo en desarrollo): cuál es la buena; en Tachones, la siguiente.
    const right = c.kind === 'order' ? c.answer[m.tapped.length] : c.answer;
    if (right !== undefined) view.right = String(right);
    this.panel.showMania(view);
  }

  /** La pista de la manía tras un fallo: qué mirar, nunca la respuesta. */
  private maniaHint(c: ManiaChallenge): string {
    const locale = this.progress.locale;
    switch (c.kind) {
      case 'jump':
        return trf('maniaHintJump', locale, { from: c.from, jump: c.jump });
      case 'hide':
        return trf('maniaHintHide', locale, { value: c.value });
      case 'grow':
        return trf('maniaHintGrow', locale, { step: c.step });
      case 'split':
        return trf('maniaHintSplit', locale, { parts: c.parts, whole: c.whole });
      case 'story':
        return tr('maniaHintStory', locale);
      case 'order':
        return tr('maniaHintOrder', locale);
    }
  }

  /** Toca una opción de la manía. */
  private pickMania(value: string): void {
    const m = this.maniaTurn;
    if (!m || this.busy || value === '') return;
    const c = m.challenge;
    if (c.kind === 'order') {
      const n = Number(value);
      if (!orderStep(c, m.tapped, n)) return this.maniaMiss(value);
      m.tapped.push(n);
      if (m.tapped.length === c.answer.length) return this.finishMania(true, value);
      return this.showMania();
    }
    const given = c.kind === 'story' ? (value as Operator) : Number(value);
    if (checkMania(c, given)) return this.finishMania(true, c.kind === 'hide' ? '' : value);
    this.maniaMiss(value);
  }

  /** La manía escrita con el teclado (tras fallar eligiendo un número). */
  private submitMania(answer: string): void {
    const m = this.maniaTurn;
    if (!m || this.busy) return;
    const n = Number.parseInt(answer, 10);
    if (!Number.isFinite(n)) return this.panel.showFeedback(tr('invalid', this.progress.locale), 'info');
    if (checkMania(m.challenge, n)) return this.finishMania(true, String(n));
    this.maniaMiss(String(n));
  }

  /** Un fallo en la manía: el «uy», la gracia de la criatura, la pista y otra oportunidad (hasta `DUEL.mania.tries`). */
  private maniaMiss(value: string): void {
    const m = this.maniaTurn;
    if (!m) return;
    const locale = this.progress.locale;
    m.misses += 1;
    sfx('wrong');
    this.creatureGag();
    if (m.misses >= DUEL.mania.tries) return this.finishMania(false, '');
    const switching = maniaTypes(m.challenge) && !m.typed;
    // Un número: se escribe (no se adivina probando). Nubes y operaciones: la tocada se tacha.
    if (maniaTypes(m.challenge)) m.typed = true;
    else if (m.challenge.kind !== 'order') m.off.push(value);
    const hint = this.maniaHint(m.challenge);
    this.showMania({ text: `${tr('wrong', locale)} ${hint}${switching ? ` ${tr('maniaTypeIt', locale)}` : ''}`, kind: 'bad' });
  }

  /**
   * Fin de la manía. Pillada: para su golpe, le pega `DUEL.mania.hit` y, a la
   * primera, carga el Chispómetro. Si no, su golpe llega (−1 corazón, como un ataque
   * sin parar). No toca dominio, XP ni Cifras.
   */
  private finishMania(solved: boolean, label: string): void {
    const m = this.maniaTurn;
    if (!m) return;
    this.maniaTurn = undefined;
    this.busy = true;
    const locale = this.progress.locale;
    const firstTry = solved && m.misses === 0;
    if (solved) {
      this.flyFrom = this.panel.takeAnswerRect();
      this.parry = { kind: 'blue', firstTry };
      const dealt = this.damageEnemy(maniaHit({ solved }));
      this.charge(gestureGain({ gesture: 'mania', slot: 'current', firstTry }, this.kit));
      this.panel.showCasting(tr('maniaCaught', locale));
      sfx('correct');
      this.buddyCheer();
      this.landHit(dealt, { firstTry, strong: firstTry, label });
    } else {
      this.panel.showCasting(tr('maniaMissed', locale), 'info');
    }
    this.wait(solved ? PACE.cast : 700, () => (this.enemy.hp <= 0 ? this.afterPlayer() : this.creatureTurn()));
  }

  // ——— Rescate exacto (#215) ———

  /** Empieza el rescate: su chispa justa y las piedras (4 de 5 a 8 años, 5 de 8 a 12). */
  private startSpark(): void {
    if (!this.creature) return;
    const spark = createRescueSpark(this.progress.profile, randomSeed(), this.progress.band);
    this.sparkTurn = { spark, picked: [], misses: 0, uni: false };
    this.showSpark();
  }

  private showSpark(feedback?: { text: string; kind: 'bad' | 'info' | 'good' }): void {
    const t = this.sparkTurn;
    if (!t) return;
    const locale = this.progress.locale;
    const sp = t.spark;
    const glow = t.uni ? (sparkSolutions(sp)[0] ?? []) : [];
    const values = t.picked.map((i) => sp.stones[i] ?? 0);
    const sign = sp.op === '+' ? ' + ' : ' × ';
    const sum = values.length >= 2 ? `${values.join(sign)} = ${sparkValue(sp, t.picked) ?? 0}` : values.length === 1 ? String(values[0]) : '';
    // El título ya es la instrucción («Junta 8: toca 2 piedras», H27); la frase larga solo se oye.
    const ask = sp.op === '*' ? trf('rescueAskMult', locale, { target: sp.target }) : trf(sp.max === 3 ? 'rescueAskAdd3' : 'rescueAskAdd2', locale, { target: sp.target });
    const title = trf(sp.op === '*' ? 'rescueTitleMult' : sp.max === 3 ? 'rescueTitleAdd3' : 'rescueTitleAdd2', locale, { target: sp.target });
    // Tras dos fallos: Uni (si quedan comodines) enseña las piedras, o se mira cómo sale.
    const stuck = t.misses >= DUEL.freeTries && !t.uni;
    this.panel.showStones({
      title,
      ask,
      askHidden: true,
      stones: sp.stones.map((n, i) => ({ label: String(n), picked: t.picked.includes(i), glow: glow.includes(i) })),
      sum,
      ...(feedback ? { feedback } : {}),
      ...(stuck && wildcardsLeft(this.wildcards) > 0 ? { uni: this.uniView() } : {}),
      how: stuck,
    });
  }

  /** Coge o suelta una piedra (como mucho las que se pueden juntar). */
  private toggleStone(i: number): void {
    const t = this.sparkTurn;
    if (!t || this.busy) return;
    if (t.picked.includes(i)) t.picked = t.picked.filter((p) => p !== i);
    else if (t.picked.length < t.spark.max) t.picked = [...t.picked, i];
    this.showSpark();
  }

  /** Comprueba las piedras: justo, rescate; si no, cuánto falta o sobra, y otra oportunidad. */
  private checkStones(): void {
    const t = this.sparkTurn;
    if (!t || this.busy) return;
    const locale = this.progress.locale;
    const sp = t.spark;
    if (isSparkExact(sp, t.picked)) return this.finishSpark(true);
    const hint = sparkHint(sp, t.picked);
    if (hint.kind === 'pick') return this.showSpark({ text: tr(hint.n === 1 ? 'rescuePickOne' : 'rescuePickTwo', locale), kind: 'info' });
    t.misses += 1;
    sfx('wrong');
    this.creatureGag();
    const text =
      sp.op === '*'
        ? trf('rescueMultMiss', locale, { value: sparkValue(sp, t.picked) ?? 0, target: sp.target })
        : trf(hint.kind === 'more' ? 'rescueMore' : 'rescueLess', locale, { n: hint.n });
    this.showSpark({ text: `${tr('wrong', locale)} ${text}`, kind: 'bad' });
  }

  /** Uni enseña las piedras de una forma buena (gasta un comodín); el niño las toca y comprueba. */
  private sparkUni(): void {
    const t = this.sparkTurn;
    if (!t || this.busy || wildcardsLeft(this.wildcards) <= 0) return;
    this.wildcards = spendWildcard(this.wildcards);
    t.uni = true;
    t.picked = [];
    sfx('quest');
    this.refreshMeter();
    this.showSpark({ text: tr('rescueUni', this.progress.locale), kind: 'info' });
  }

  /** «Ver cómo se hace»: se enseña una forma buena y el turno acaba sin efecto (no se pierde nada). */
  private sparkHow(): void {
    const t = this.sparkTurn;
    if (!t || this.busy) return;
    const locale = this.progress.locale;
    const sp = t.spark;
    const way = sparkSolutions(sp)[0] ?? [];
    const text = `${way.map((i) => sp.stones[i] ?? 0).join(sp.op === '+' ? ' + ' : ' × ')} = ${sp.target}`;
    this.panel.showOffer(tr('rescueHowTitle', locale), text, [{ label: tr('howNext', locale), onPick: () => this.finishSpark(false) }]);
  }

  /** Fin del rescate. Justo: la criatura entra en la colección, +1 corazón (con tope) y se acaba el combate. No toca dominio. */
  private finishSpark(solved: boolean): void {
    const t = this.sparkTurn;
    const creature = this.creature;
    if (!t || !creature) return;
    this.sparkTurn = undefined;
    this.busy = true;
    const locale = this.progress.locale;
    if (!solved) return this.wait(400, () => this.creatureTurn());
    this.panel.showCasting(tr('correct', locale));
    sfx('correct');
    this.buddyCheer();
    // Rescatar no hace daño: guarda la criatura (sin duplicar), da un corazón (con tope) y termina el combate.
    const had = this.progress.collection.some((e) => e.id === creature.id);
    this.progress.collection = recordRescue(this.progress.collection, creature.id, new Date().toISOString().slice(0, 10), this.shiny);
    // A los SHINY_RESCUES rescates, la próxima de su especie saldrá brillante (#180).
    const entry = this.progress.collection.find((e) => e.id === creature.id);
    const nowDue = !this.shiny && shinyDue(entry) && rescuesOf(entry) === SHINY_RESCUES;
    this.rescuedNow = had ? 'again' : 'new';
    // Sin compañera, la primera criatura que rescata se viene con él (#177).
    if (!this.progress.companion) {
      this.progress.companion = chooseCompanion(this.progress.collection, creature.id) ?? null;
      if (this.progress.companion) this.time.delayedCall(1800, () => banner(trf('companionAuto', locale, { name: creature.name[locale] }), 'info', 2400));
    }
    noteSessionRescue();
    this.healOne();
    // Lazo de Olivia: rescatar llena una casilla.
    this.charge(rescueGain(this.gear));
    if (this.shiny) this.time.delayedCall(1200, () => banner(tr('shinyRescued', locale), 'win', 2400));
    else if (nowDue) this.time.delayedCall(1200, () => banner(trf('shinyEarned', locale, { n: SHINY_RESCUES, name: creature.name[locale] }), 'win', 2800));
    saveProgress(this.progress);
    this.time.delayedCall(PACE.cast, () => this.endBattle(true));
  }

  // ——— El Guardián ataca con su prueba (#217) ———

  /** El duelo con el Guardián va por preguntas (prueba del castillo o revancha). */
  private get guardianFlow(): boolean {
    return this.guardian !== undefined && (this.exam?.kind === 'castle' || this.exam?.kind === 'rematch');
  }

  private guardianStepNow(): GuardianStep {
    return guardianStep(this.round, { band: this.progress.band, hp: this.enemy.hp, questions: this.exam?.queue.length ?? 0, phases: this.bossScales.length });
  }

  /** El Guardián lanza su pregunta: en el panel, solo la cuenta y el teclado (sin Uni). */
  private askQuestion(step: Extract<GuardianStep, 'question' | 'finisher'>): void {
    const exam = this.exam;
    const skill = exam?.queue[exam.asked];
    if (!exam || !skill) return;
    const locale = this.progress.locale;
    const examIndex = exam.asked;
    exam.asked += 1;
    // Con semilla de prueba, la pregunta es la misma que la del Guardián en papel con ese código (#266).
    const seed = exam.seed !== undefined ? examQuestionSeed(exam.seed, examIndex) : randomSeed();
    const exercise = exam.seed !== undefined ? examExercise(skill, exam.seed, examIndex) : generateExercise(skill, createRng(seed));
    const tag = trf('guardianQuestionTag', locale, { n: examIndex + 1, max: exam.queue.length });
    this.beginTurn({ gesture: 'question', exercise, slot: 'current', card: undefined, strong: false, choices: undefined, seed, examIndex, tag, finisher: step === 'finisher' });
    const label = this.intentLabel;
    if (label) {
      richText(label, tr(step === 'finisher' ? 'guardianFinisher' : 'guardianAsks', locale), locale);
      label.dataset.intent = step;
      label.removeAttribute('aria-label');
      requestAnimationFrame(() => this.placeIntent());
    }
    this.panel.showExercise(exercise, tag);
    // La primera vez se dice que fallarla no quita nada.
    if (!this.questionNoted && step === 'question') {
      this.questionNoted = true;
      this.panel.showFeedback(tr('guardianAsksNote', locale), 'info');
    }
  }

  /**
   * Contestada su pregunta. A la primera, parada perfecta: campana y le
   * rebotan `GUARDIAN_DUEL.perfectBounce`. Con ayuda, la para sin campana.
   * Sin resolver, nada: nunca quita corazones. La de remate no rebota.
   */
  private finishQuestion(turn: Turn, correct: boolean, firstTry: boolean): void {
    const locale = this.progress.locale;
    this.round = afterQuestion(this.round);
    this.turn = undefined;
    if (!turn.finisher) {
      const out = questionParry({ solved: correct, firstTry });
      if (out.bell) {
        const dealt = this.damageEnemy(out.bounce);
        sfx('bells');
        floatText(this.player.home.x, this.player.home.y - 60, tr('guardianPerfect', locale), 'info', this.gameWidth);
        this.landHit(dealt, { firstTry: true, strong: true, label: shownAnswer(turn.exercise, turn.given, this.progress.locale) });
      } else if (out.blocked) {
        floatText(this.player.home.x, this.player.home.y - 60, tr('shieldBlock', locale), 'info', this.gameWidth);
        burst(this, this.player.home.x, this.player.home.y, 'star', 8);
      }
    } else if (correct) {
      // De remate: el número vuela y el Guardián, aturdido, suelta estrellas.
      this.landHit(0, { firstTry, strong: true, label: shownAnswer(turn.exercise, turn.given, this.progress.locale) }, () => {
        burst(this, this.enemy.home.x, this.enemy.home.y - 30, 'star', 14);
        floatGlyph(this.enemy.home.x + 30, this.enemy.home.y - 60, ['dizzy'], 'info', this.gameWidth);
        return true;
      });
    }
    this.wait(correct ? PACE.cast : 400, () => this.guardianNext());
  }

  /** Lo que sigue tras su pregunta o con su defensa rota: «a mi ritmo», otra pregunta, turno libre o fin de fase. */
  private guardianNext(): void {
    this.busy = false;
    this.turn = undefined;
    if (this.offerOwnPace()) return;
    this.showActions();
  }

  /** Se le ha roto la defensa en un turno libre: se acaba el turno (sin su golpe) y siguen las preguntas de remate. */
  private guardianBroken(): void {
    this.round = afterFree(this.round);
    this.parry = undefined;
    this.cut = false;
    if (this.hearts.shield) this.hearts = useShield(this.hearts);
    this.refreshHearts();
    this.clearIntent();
    this.guardianNext();
  }

  /** Acabadas las preguntas de la fase y rota su defensa: fase siguiente o castillo ganado. */
  private guardianPhaseDone(): void {
    if (this.bossPhase < this.bossScales.length - 1) {
      this.round = nextGuardianPhase(this.round);
      this.busy = true;
      void this.nextBossPhase();
      return;
    }
    this.busy = true;
    this.endBattle(true);
  }

  /** Después del gesto del niño: fin de fase o de combate, o contesta la criatura. */
  private afterPlayer(): void {
    // Al Guardián rota la defensa en un turno libre: quedan sus preguntas de remate (o la fase se acaba).
    if (this.guardianFlow && this.enemy.hp <= 0) return this.guardianBroken();
    if (this.boss && this.enemy.hp <= 0 && this.bossPhase < this.bossScales.length - 1) return void this.nextBossPhase();
    if (this.enemy.hp <= 0) return this.endBattle(true);
    this.creatureTurn();
  }

  /**
   * Una espera que se puede saltar tocando (el golpe que vuela, lo que hace la
   * criatura). Los números ya están puestos: saltar solo adelanta lo que se ve.
   */
  private wait(ms: number, run: () => void): void {
    this.pending?.timer.remove(false);
    const timer = this.time.delayedCall(ms, () => {
      this.pending = undefined;
      run();
    });
    this.pending = { timer, run };
  }

  private skipWait(): void {
    const pending = this.pending;
    if (!pending) return;
    this.pending = undefined;
    pending.timer.remove(false);
    pending.run();
  }

  /**
   * El turno de la criatura (menos de 1,5 s y se salta tocando): hace lo que
   * anunció. Si ataca y no se ha parado, se pierden corazones; con el Escudo
   * rojo o dorado, parar a la primera le devuelve el golpe. Aturdida o con la
   * carga cortada, no hace nada.
   */
  private creatureTurn(): void {
    // Antes de que actúe la criatura, el compañero echa una mano si le toca (#177).
    if (this.buddyStrike(() => this.creatureTurn())) return;
    const locale = this.progress.locale;
    const enemy = this.enemy;
    const raw = creatureAction(this.intent.id, this.parry, this.cut, this.smashPower);
    // Remache y tiza reluciente: el escudo devuelve más (solo si ya devolvía algo).
    const bounced = gearBounce(raw, this.gadgets, this.gear);
    this.setGadgets(bounced.state);
    const act = { ...raw, bounce: bounced.bounce };
    // Botón de la abuela Tecla: con 1 corazón, parar a la primera cura 1 corazón (dentro del tope de 1 por combate).
    const button = buttonHeal(this.gear, { hearts: this.hearts.hearts, firstTry: this.parry?.firstTry === true, blocked: act.blocked }) ? 1 : 0;
    // Le han dado el golpe fuerte del Guardián sin parar: si pierde, Uni se lo recuerda en el trono.
    if (this.guardian && this.intent.id === 'smash' && act.hearts > 0) this.smashTaken = true;
    if (act.hearts > 0 || act.blocked) {
      this.creatureStrikes(act.hearts, act.bounce, act.heal + button);
      return this.wait(PACE.creature, () => this.afterCreatureActs());
    }
    if (this.cut && chainCuts(this.intent.id)) {
      floatText(enemy.home.x, enemy.home.y - 60, tr('chainCut', locale), 'info', this.gameWidth);
      burst(this, enemy.home.x, enemy.home.y, 'puff', 10);
    } else if (this.intent.id === 'charge') {
      sfx('quest');
      floatText(enemy.home.x, enemy.home.y - 60, tr('duelCharging', locale), 'info', this.gameWidth);
      burst(this, enemy.home.x, enemy.home.y, 'star', 10);
      if (!reducedMotion()) this.tweens.add({ targets: enemy.sprite, scaleX: enemy.sprite.scaleX * 1.08, scaleY: enemy.sprite.scaleY * 1.08, duration: 120, yoyo: true });
    } else if (this.intent.id === 'stun') {
      floatGlyph(enemy.home.x + 30, enemy.home.y - 60, ['dizzy'], 'info', this.gameWidth);
    } else {
      floatText(enemy.home.x + 30, enemy.home.y - 60, tr('duelRest', locale), 'info', this.gameWidth);
    }
    this.wait(450, () => this.afterCreatureActs());
  }

  /** Tras lo que hace la criatura: fin del combate o el siguiente turno, con lo que anuncia ahora y cartas nuevas. */
  private afterCreatureActs(): void {
    if (this.guardianFlow && this.enemy.hp <= 0) return this.guardianBroken();
    if (this.guardianFlow) this.round = afterFree(this.round);
    if (this.boss && this.enemy.hp <= 0 && this.bossPhase < this.bossScales.length - 1) return void this.nextBossPhase();
    if (this.enemy.hp <= 0) return this.endBattle(true);
    if (outOfHearts(this.hearts)) return this.endBattle(false);
    // El escudo solo dura este turno.
    const hadParry = this.parry !== undefined;
    this.parry = undefined;
    if (this.hearts.shield) this.hearts = useShield(this.hearts);
    this.refreshHearts();
    // La goma solo dura el turno siguiente al golpe: si no se ha usado, se gasta.
    if (this.gomaFresh) this.gomaFresh = false;
    else this.gadgets = endTurnGear(this.gadgets, true);
    // Nunca más de 2 turnos seguidos sin actuar (descansar o aturdida).
    this.idle = idleAfter(this.idle, this.intent.id);
    const stunned = this.stunLeft > 0 && canIdle(this.idle);
    if (stunned) floatText(this.enemy.home.x, this.enemy.home.y - 70, tr('chainStun', this.progress.locale), 'big', this.gameWidth);
    const previous: IntentId = this.cut && chainCuts(this.intent.id) ? 'stun' : this.intent.id;
    this.stunLeft = stunned ? this.stunLeft - 1 : 0;
    this.cut = false;
    this.chooseIntent(previous, stunned);
    // Borrón y Cuenta Nueva: la goma le ha borrado el plan y descansa (dentro del tope de turnos sin actuar).
    const rest = this.restNext && !stunned && canIdle(this.idle);
    this.restNext = false;
    if (rest) {
      this.intent = { id: 'rest' };
      this.refreshIntent();
    }
    // Las cartas pueden cambiar (una gema nueva, la prueba que sigue): se reparten con lo de ahora.
    this.cards = this.dealCards();
    if (this.tutorial && !this.tutorial.hit && (this.enemy.hp < this.enemy.maxHp || hadParry)) {
      this.tutorial.hit = true;
      // Las cartas del turno que empieza ya están repartidas: Uni habla de las que se ven.
      const shown = this.cards.filter((_, i) => this.buttons.includes(i === 0 ? 'card0' : 'card1'));
      void playScenes([firstHitScene(shown, { weakTo: this.weakTo, intent: this.intent.id, guard: this.intent.guard })], { inScene: true });
    }
    this.busy = false;
    this.turn = undefined;
    if (this.offerOwnPace()) return;
    this.showActions();
  }

  /**
   * «A mi ritmo» (#262), solo en la prueba del castillo: a la sexta respuesta,
   * descansar o seguir; con las doce hechas y el Guardián aún en pie, pasar
   * (el Guardián no bloquea). Devuelve si ha sacado una pregunta.
   */
  private offerOwnPace(): boolean {
    const exam = this.exam;
    if (!this.ownPace || !this.guardian || exam?.kind !== 'castle') return false;
    const locale = this.progress.locale;
    if (!this.halfOffered && exam.answers.length === EXAM_HALF) {
      this.halfOffered = true;
      this.panel.showOffer(tr('ownPaceHalfDone', locale), '', [
        { label: tr('ownPaceHalfGo', locale), onPick: () => this.showActions() },
        { label: tr('ownPaceHalfRest', locale), onPick: () => this.restAtHalf() },
      ]);
      return true;
    }
    if (!this.passOffered && exam.answers.length >= exam.queue.length) {
      this.passOffered = true;
      this.panel.showOffer(tr('ownPacePassAsk', locale), tr('ownPacePassNote', locale), [
        { label: tr('ownPacePassYes', locale), onPick: () => this.passGuardian() },
        { label: tr('ownPacePassStay', locale), onPick: () => this.showActions() },
      ]);
      return true;
    }
    return false;
  }

  /** Descansar a mitad: se guarda lo hecho (sin tiempo) y se vuelve al trono. No cuenta como derrota. */
  private restAtHalf(): void {
    const exam = this.exam;
    const castle = this.guardian;
    if (!exam || !castle) return;
    this.progress.examHalf = { id: exam.id, castle: castle.id, queue: [...exam.queue], answers: exam.answers.slice(0, EXAM_HALF) };
    this.progress.hearts = this.hearts.hearts;
    saveProgress(this.progress);
    this.exam = undefined;
    this.rested = true;
    this.clearIntent();
    this.won = false;
    const locale = this.progress.locale;
    this.panel.showResult(tr('ownPaceHalfRest', locale), tr('ownPaceHalfSaved', locale), tr('castleBackToCastle', locale));
  }

  /** Hecha toda la prueba: el Guardián le deja pasar y el castillo queda ganado, como si hubiera ganado el duelo. */
  private passGuardian(): void {
    if (this.busy) return;
    this.busy = true;
    this.passed = true;
    this.bossPhase = this.bossScales.length - 1;
    this.enemy.hp = 0;
    this.drawBar(this.enemy);
    this.endBattle(true);
  }

  /** Al acabar el jefe, el Guardián o una prueba: el corazón guardado al subir de nivel dentro, gane o pierda. */
  private giveSavedHeal(): void {
    const saved = this.savedHeal;
    this.savedHeal = 0;
    if (saved > 0) this.applyHeal(healSaved(this.hearts, saved));
  }

  /** Recupera un corazón (rescatar, Escudo dorado), como mucho uno por combate. */
  private healOne(): void {
    this.applyHeal(healHeart(this.hearts, this.healed));
  }

  /** Pone el corazón recuperado (si lo hay), lo guarda y lo enseña. */
  private applyHeal(out: { state: HeartsState; healed: number }): void {
    if (out.healed === 0) return;
    this.healed += out.healed;
    this.hearts = out.state;
    if (!this.tower) {
      this.progress.hearts = this.hearts.hearts;
      saveProgress(this.progress);
    }
    this.refreshHearts();
    floatText(this.player.home.x, this.player.home.y - 70, tr('duelHealed', this.progress.locale), 'heal', this.gameWidth);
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
      // Uni hace lo que antes era la pista 3.
      hintsUsed: turn.uni ? 3 : turn.hintLevel,
      ...(turn.examIndex !== undefined && this.exam && this.exam.kind !== 'rematch' ? { exam: { id: this.exam.id, region: this.exam.region, index: turn.examIndex } } : {}),
    }).then((skills) => {
      if (!skills) return;
      applyServerSkills(progress, skills);
      if (this.scene.isActive()) this.refreshHud();
    });
  }

  /**
   * Quita vida a la criatura al momento (los números van antes que la
   * animación, para poder saltársela tocando) y devuelve lo que le ha quitado.
   */
  private damageEnemy(damage: number): number {
    const target = this.enemy;
    if (damage <= 0 || target.hp <= 0) return 0;
    // Durante la prueba de clase la criatura aguanta hasta la última pregunta.
    const floor = this.classExamRunning() ? 1 : 0;
    // Una criatura que se puede rescatar no pasa de golpe a 0: siempre queda la ocasión de rescatarla.
    const real = this.creature ? rescuableDamage(target.hp, target.maxHp, damage) : damage;
    const before = target.hp;
    target.hp = Math.max(Math.min(floor, target.hp), target.hp - real);
    return before - target.hp;
  }

  /** Quita vida y lo enseña (el amigo que ayuda contra el jefe y el atajo de desarrollo). */
  private hit(target: Fighter, damage: number, strong = false): void {
    this.hitFx(target, this.damageEnemy(damage), strong);
  }

  /** Lo que se ve de un golpe: el número que salta, chispas y la sacudida. */
  private hitFx(target: Fighter, damage: number, strong = false, gold = false): void {
    this.drawBar(target);
    const isEnemy = target === this.enemy;
    floatText(target.home.x, target.home.y - (isEnemy ? 50 : 30), `-${damage}`, gold ? 'gold' : strong ? 'big' : 'damage', this.gameWidth);
    if (isEnemy) {
      sfx('hit');
      this.refreshGrey();
      burst(this, target.home.x, target.home.y, 'spark', strong || gold ? 22 : 12);
      // Se le cae un poco de borrón.
      burst(this, target.home.x, target.home.y - 20, 'puff', 6);
      if (strong && !reducedMotion()) this.cameras.main.shake(180, 0.012);
      this.updateMood();
      if (target.hp <= 0) this.finisherFx();
    } else {
      sfx('enemyHit');
    }
    if (reducedMotion()) return;
    const sprite = target.sprite;
    sprite.setTintFill(0xffffff);
    this.time.delayedCall(90, () => sprite.clearTint());
    // Cada familia encaja el golpe a su manera (#213); el jefe y el Guardián, con la sacudida de siempre.
    if (isEnemy && this.creature && target.hp > 0) return this.react(FAMILY_REACTION[this.creature.family]);
    this.tweens.add({ targets: sprite, x: target.home.x + (isEnemy ? 8 : -6), duration: 50, yoyo: true, repeat: 2, onComplete: () => sprite.setX(target.home.x) });
  }

  /** El compañero, detrás del personaje y algo más pequeño. */
  private createBuddy(): void {
    this.buddy = undefined;
    const chosen = this.progress.companion;
    if (!chosen) return;
    const def = ALL_CREATURES.find((c) => c.id === chosen.id);
    if (!def) return;
    // En su forma (#177): más grande y con su pañuelo o su medalla.
    const stage = growthStage(growthOf(this.progress.collection, chosen.id));
    const key = creatureStageTexture(this, chosen.id, stage, chosen.shiny);
    if (!key || !this.textures.exists(key)) return;
    const at = battleLayout({ width: this.scale.width, height: this.scale.height }).buddy;
    this.buddy = this.add.image(at.x, at.y, key, 0).setScale(BUDDY_SCALE[stage]).setDepth(-0.5);
    if (reducedMotion()) return;
    let frame = 0;
    const buddy = this.buddy;
    this.time.addEvent({ delay: 340, loop: true, callback: () => buddy.setFrame((frame = (frame + 1) % 8)) });
  }

  /** Al acertar, el compañero da un salto de alegría (es ánimo; su ayuda va aparte, en `buddyStrike`). */
  private buddyCheer(): void {
    const buddy = this.buddy;
    if (!buddy || reducedMotion() || this.tweens.isTweening(buddy)) return;
    const y = buddy.y;
    this.tweens.add({ targets: buddy, y: y - 18, duration: 160, yoyo: true, repeat: 1, ease: 'Quad.easeOut', onComplete: () => buddy.setY(y) });
  }

  /** Qué combate es, para la ayuda del compañero: solo pega en los del mapa (#177). */
  private get growthBattle(): GrowthBattle {
    if (this.tower) return 'tower';
    if (this.guardian) return 'guardian';
    if (this.boss) return 'boss';
    if (this.exam !== undefined || this.forcedSkill() !== undefined) return 'exam';
    return 'wild';
  }

  /**
   * La ayuda del compañero (#177): tras la 3.ª y la 6.ª cuenta resuelta, antes
   * de que actúe la criatura, salta hacia ella y le quita 3, 4 o 5 según su
   * forma. Nunca remata ni se multiplica. Se salta tocando, como lo demás.
   */
  private buddyStrike(then: () => void): boolean {
    const chosen = this.progress.companion;
    const buddy = this.buddy;
    if (!chosen || !buddy || !this.creature || !companionStrikes(this.growthBattle)) return false;
    if (!companionStrikeDue(this.resolvedHere, this.buddyStrikes)) return false;
    this.buddyStrikes += 1;
    const stage = growthStage(growthOf(this.progress.collection, chosen.id));
    const dealt = this.damageEnemy(companionStrike(stage, this.enemy.hp));
    if (dealt <= 0) return false;
    const locale = this.progress.locale;
    const name = getCreature(chosen.id).name[locale];
    const home = { x: buddy.x, y: buddy.y };
    const land = (): void => {
      if (!this.scene.isActive()) return;
      sfx('hit');
      this.drawBar(this.enemy);
      this.refreshGrey();
      this.updateMood();
      // De 5 a 8 años, sin números (debate de #177): solo el nombre y unas estrellas.
      if (this.young) floatGlyph(this.enemy.home.x, this.enemy.home.y - 50, ['sparkle'], 'damage', this.gameWidth);
      else floatText(this.enemy.home.x, this.enemy.home.y - 50, `-${dealt}`, 'damage', this.gameWidth);
      // Debajo de la compañera: arriba se cruzaría con lo que anuncia la criatura.
      floatText(buddy.x + 20, home.y + 34, trf('buddyHelps', locale, { name }), 'info', this.gameWidth);
      burst(this, this.enemy.home.x, this.enemy.home.y, 'star', 8);
    };
    sfx('spark');
    if (reducedMotion()) {
      land();
      this.wait(500, then);
      return true;
    }
    this.tweens.add({
      targets: buddy,
      x: home.x + (this.enemy.home.x - home.x) * 0.45,
      y: home.y - 30,
      duration: 260,
      ease: 'Quad.easeOut',
      yoyo: true,
      onYoyo: land,
      onComplete: () => buddy.setPosition(home.x, home.y),
    });
    this.wait(900, then);
    return true;
  }

  /** El personaje da un saltito al lanzar. */
  private heroCast(): void {
    if (reducedMotion()) return;
    const hero = this.player.sprite;
    // Si está dando la vuelta del ataque especial, que no se pisen.
    if (this.spinning) return;
    this.tweens.add({ targets: hero, y: this.player.home.y - 14, duration: 140, yoyo: true, ease: 'Quad.easeOut', onComplete: () => hero.setY(this.player.home.y) });
  }

  /**
   * Golpe a su debilidad (#178): además del número, el signo de la operación
   * con «×1,5» en azul, un anillo de estrellas y un sonido que sube. El daño
   * ya está puesto; esto solo se ve y se oye.
   */
  private weakFx(op: Operator): void {
    const home = this.enemy.home;
    sfx('super');
    // A la izquierda de la criatura, donde no pisa el número ni lo que anuncia.
    floatText(home.x - 96, home.y - 20, `${OP_ICON[op]} ${tr('strongHit', this.progress.locale)}`, 'weak', this.gameWidth);
    if (reducedMotion()) return;
    this.starRing(home.x, home.y - 10, 10, 70);
  }

  /**
   * Ataque especial al acertar tres seguidas (#178): el personaje da una
   * vuelta en el aire, le sale un anillo de estrellas y suena un arpegio.
   * Con «menos movimiento», solo las estrellitas de texto y el sonido.
   */
  private specialFx(): void {
    const home = this.player.home;
    sfx('special');
    floatGlyph(home.x, home.y - 92, ['star', 'star', 'star'], 'info', this.gameWidth);
    if (reducedMotion()) return;
    const hero = this.player.sprite;
    this.spinning = true;
    hero.setPosition(home.x, home.y).setAngle(0);
    this.tweens.add({ targets: hero, y: home.y - 26, duration: 220, yoyo: true, ease: 'Quad.easeOut', onComplete: () => hero.setY(home.y) });
    this.tweens.add({
      targets: hero,
      angle: 360,
      duration: 440,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        hero.setAngle(0);
        this.spinning = false;
      },
    });
    this.starRing(home.x, home.y - 10, 8, 56);
  }

  /** Estrellas que salen en corro desde un punto y se apagan girando. */
  private starRing(x: number, y: number, count: number, radius: number): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const star = this.add.image(x, y, FX_TEXTURES.star).setScale(2).setDepth(21);
      this.tweens.add({
        targets: star,
        x: x + Math.cos(a) * radius,
        y: y + Math.sin(a) * radius * 0.7,
        angle: 180,
        alpha: 0,
        scale: 1,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  /** El personaje está dando la vuelta del ataque especial. */
  private spinning = false;
  /** Cuentas resueltas en este combate (#177). */
  private resolvedHere = 0;
  /** Veces que ha echado una mano el compañero en este combate (#177). */
  private buddyStrikes = 0;

  /** La música del combate: la del jefe sube en su última fase (#178). */
  private battleTune(): TuneId {
    if (!this.boss) return 'battle';
    return this.bossScales.length > 1 && this.bossPhase >= this.bossScales.length - 1 ? 'bossFinal' : 'boss';
  }

  /**
   * Al fallar, la criatura hace su gracia (#258): estornuda, da una vuelta sobre
   * sí misma o mira al cielo. Nunca va hacia el niño ni le habla del fallo: no
   * hay burla amable para un niño ansioso. Sin sonido propio (el «uy» es del juego).
   */
  private creatureGag(): void {
    if (reducedMotion()) return;
    const enemy = this.enemy.sprite;
    const home = this.enemy.home;
    const base = this.boss ? (this.bossScales[this.bossPhase] ?? 4) : 4;
    this.tweens.killTweensOf(enemy);
    enemy.setPosition(home.x, home.y).setAngle(0).setScale(base).setFlipX(false);
    const gag = this.rng.int(0, 2);
    if (gag === 0) {
      // Estornudo: se encoge, se estira y suelta una nubecita hacia arriba.
      this.tweens.chain({
        targets: enemy,
        tweens: [
          { scaleY: base * 0.86, scaleX: base * 1.08, duration: 160, ease: 'Quad.easeOut' },
          { scaleY: base * 1.06, scaleX: base * 0.96, duration: 90, ease: 'Quad.easeIn', onComplete: () => burst(this, home.x + 18, home.y - 30, 'puff', 6) },
          { scaleY: base, scaleX: base, duration: 160 },
        ],
      });
    } else if (gag === 1) {
      // Una vuelta sobre sí misma, como si buscara algo.
      this.time.delayedCall(120, () => enemy.setFlipX(true));
      this.time.delayedCall(360, () => enemy.setFlipX(false));
      this.tweens.add({ targets: enemy, y: home.y - 6, duration: 120, yoyo: true, repeat: 1, onComplete: () => enemy.setY(home.y) });
    } else {
      // Mira al cielo una chispa que pasa volando y se balancea.
      burst(this, home.x - 30, home.y - 70, 'star', 4);
      this.tweens.add({ targets: enemy, angle: -6, duration: 220, yoyo: true, repeat: 1, ease: 'Sine.easeInOut', onComplete: () => enemy.setAngle(0) });
    }
  }

  /**
   * Lleva la cuenta del Escudo: los golpes parados se guardan (hasta 3) y, si se pierden corazones sin
   * parar, Uni lo recuerda (la primera vez mientras aún no lo domina; luego, tras dos golpes seguidos),
   * como mucho dos veces por combate.
   */
  private noteShield(blocked: boolean, lost: boolean): void {
    if (blocked) {
      this.unparried = 0;
      if (this.progress.shieldParries < SHIELD_LEARNED) {
        this.progress.shieldParries += 1;
        if (!this.tower) saveProgress(this.progress);
      }
      return;
    }
    if (!lost || this.tutorial) return;
    this.unparried += 1;
    const learning = this.progress.shieldParries < SHIELD_LEARNED;
    if (this.shieldReminders >= 2 || (!learning && this.unparried < 2)) return;
    this.shieldReminders += 1;
    this.shieldReminded = true;
    this.unparried = 0;
    this.time.delayedCall(700, () => {
      if (this.scene.isActive() && !dialogOpen()) void playScenes(['shield-remind'], { inScene: true });
    });
  }

  /**
   * La criatura se lanza contra el personaje: si se ha parado (`hearts` 0),
   * el escudo rojo o dorado le devuelve `bounce` y el dorado cura `heal`; si
   * no, se pierden `hearts` corazones. En el primer combate (el tutorial) y durante
   * la prueba de clase nunca se baja de un corazón.
   */
  private creatureStrikes(hearts: number, bounce: number, heal: number): void {
    const locale = this.progress.locale;
    const before = this.hearts;
    const blocked = hearts === 0;
    // «A mi ritmo» (#262): el golpe se ve, pero no quita corazones.
    const spared = !blocked && this.ownPace;
    const state = blocked || spared ? before : takeHit({ ...before, shield: false }, hearts).state;
    const floor = this.tutorial !== undefined || this.classExamRunning();
    this.hearts = floor && !blocked && state.hearts < 1 ? { ...state, hearts: 1 } : state;
    const lost = this.hearts.hearts < before.hearts;
    this.noteShield(blocked, lost);
    if (lost) {
      this.lostHeart = true;
      // La primera vez que se pierde un corazón, el Escudo del turno siguiente sale de goma.
      const gadgets = afterHeartsLost(this.gadgets, this.gear, before.hearts - this.hearts.hearts);
      if (gadgets.goma === 'armed' && this.gadgets.goma !== 'armed') {
        this.gomaFresh = true;
        this.time.delayedCall(900, () => banner(tr('gomaReady', locale), 'tip', 1800));
      }
      this.gadgets = gadgets;
      // Se guardan al momento: cerrar el juego a mitad de combate no los devuelve. Los de la torre no se guardan.
      if (!this.tower) {
        this.progress.hearts = this.hearts.hearts;
        saveProgress(this.progress);
      }
    }
    // Lo que devuelve el escudo rojo o dorado se le quita ya; la animación llega después.
    const returned = bounce > 0 ? this.damageEnemy(bounce) : 0;
    if (heal > 0) this.healOne();
    // El tween mueve x e y: su onYoyo llega una vez por cada una. El golpe cae solo una vez.
    let landed = false;
    const land = (): void => {
      if (landed) return;
      landed = true;
      burst(this, this.player.home.x, this.player.home.y, 'puff', 10);
      if (blocked) {
        sfx('hit');
        // El golpe que borró la pantalla la primera noche, parado con la tapa: «¡Esta vez sí!».
        const rematch = this.intent.id === 'smash' && this.borronRematch();
        floatText(this.player.home.x, this.player.home.y - 40, tr(rematch ? 'borronBlocked' : bounce > 0 ? 'duelBounce' : this.intent.id === 'mania' ? 'maniaCaught' : 'shieldBlock', locale), rematch ? 'big' : 'info', this.gameWidth);
        if (returned > 0) this.time.delayedCall(200, () => this.hitFx(this.enemy, returned, true));
      } else {
        sfx('enemyHit');
        const gone = before.hearts - this.hearts.hearts;
        if (lost) floatGlyph(this.player.home.x, this.player.home.y - 40, ['heart'], 'damage', this.gameWidth, gone > 1 ? `−${gone}` : '−');
        else if (spared) floatText(this.player.home.x, this.player.home.y - 40, tr('ownPaceNoHeart', locale), 'info', this.gameWidth);
        this.heroHurt();
      }
      this.refreshHearts();
      if (lost) this.pulseLostHeart();
      if (lost && this.hearts.hearts === 1) banner(tr('lastHeart', locale), 'tip', 1600);
    };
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

  /** Sin corazones: la criatura se da la vuelta y se va trotando a su casa. Sin risa (#258). */
  private creatureEscapes(): void {
    sfx('door');
    burst(this, this.enemy.home.x, this.enemy.home.y, 'puff', 14);
    // Su barra no se va corriendo con ella.
    this.enemy.bar.setVisible(false);
    const enemy = this.enemy.sprite;
    if (reducedMotion()) {
      enemy.setAlpha(0);
      return;
    }
    enemy.setFlipX(true);
    this.tweens.add({ targets: enemy, x: this.scale.width + 100, duration: 1100, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: enemy, y: this.enemy.home.y - 6, duration: 140, yoyo: true, repeat: 3 });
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
      else this.tweens.add({ targets: enemy, x: this.scale.width + 80, y: this.enemy.home.y - 30, duration: 900, ease: 'Sine.easeIn' });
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
    const start = this.perfect ? 5000 : 2700;
    messages.forEach((m, i) => this.time.delayedCall(start + i * 2300, () => banner(m, 'win', 2100)));
  }

  /** Ganar sin perder ningún corazón: unas Cifras de más y un cartel. */
  /** Sin perder ningún corazón en todo el combate (aunque no se empezara con todos). */
  private get perfect(): boolean {
    return !this.lostHeart;
  }

  private rewardPerfect(): void {
    // En la torre no hay Cifras por piso (acta de la torre, tema 5).
    if (!this.perfect || this.tower) return;
    const bonus = perfectBonus(this.boss);
    this.progress.coins += bonus;
    saveProgress(this.progress);
    this.refreshHud();
    const locale = this.progress.locale;
    this.heartsLabel?.classList.add('hearts-perfect');
    // Brote: ganar el castillo es un solo momento; las Cifras del combate perfecto se suman sin cartel.
    if (this.young && this.guardian) return;
    this.time.delayedCall(this.boss ? 3200 : 2600, () => banner(trf('perfectBattle', locale, { n: bonus }), 'streak', 2200));
  }

  /** Nombre de quien se enfrenta al niño (criatura o jefe). */
  private get enemyName(): string {
    const locale = this.progress.locale;
    if (this.tower?.rule === 'top') return tr('towerTop', locale);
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
    if (this.boss) this.bossPhase = this.bossScales.length - 1;
    this.hit(this.enemy, this.enemy.hp);
    this.time.delayedCall(400, () => this.endBattle(true));
  }

  private endBattle(won: boolean): void {
    const locale = this.progress.locale;
    this.won = won;
    // La compañera crece con las cuentas resueltas, gane o pierda (#177). «¡Ha crecido!» sale al acabar:
    // en un combate normal, tras los carteles; en el jefe y el Guardián, al volver al mapa o al castillo.
    const growth = growCompanion(this.progress, this.resolvedHere);
    if (growth) {
      saveProgress(this.progress);
      queueGrowthNews(this.progress, growth);
      if (!this.boss) this.time.delayedCall(won ? (this.perfect ? 7400 : 5200) : 2600, () => flushGrowthNews());
    }
    // Acabado el combate, la criatura ya no anuncia nada: fuera el bocadillo.
    this.clearIntent();
    if (won) this.rewardPerfect();
    this.giveSavedHeal();
    this.endGadgets(won);
    const exam = this.finishExam();
    this.moodTimer?.remove(false);
    this.moodTimer = undefined;
    const together = growth && !this.young && !this.tutorial && this.progress.companion ? trf('growthTogether', locale, { name: getCreature(growth.id).name[locale], n: growth.after - growth.before }) : undefined;
    const summary = [this.summaryText(), together].filter((x) => x !== undefined).join(' ') || undefined;
    this.sayTally(summary);
    if (this.tower) return this.towerFloorDone(this.tower, won, summary);
    if (won && this.guardian) return this.guardianDefeated(this.guardian, exam, summary);
    this.rememberRegionBoss(won);
    if (won && this.boss) return this.bossDefeated(exam, summary);
    if (won) this.celebrate(this.rescuedNow !== undefined);
    if (won) this.noteStudy();
    else this.creatureEscapes();
    // Una página del álbum o una ficha de estudio completa también traen artilugio.
    if (won) this.announceLater(this.perfect ? 7000 : 4800);
    // Perder con un Guardián aún sin ganar: la revancha trae un comodín más (hasta 3). Ya ganado, no se apunta nada.
    if (!won && this.guardian) {
      this.progress.castles = loseGuardian(this.progress.castles, this.guardian.id);
      saveProgress(this.progress);
    }
    // Perder no quita nada: ni monedas ni dominio. La criatura solo se escapa.
    const rescued = this.rescuedNow;
    const coins = `${this.progress.coins} ${tr('coins', locale)}`;
    this.panel.showResult(
      rescued ? tr('rescued', locale) : won ? tr('victory', locale) : trf('escaped', locale, { name: this.enemyName }),
      rescued ? `${tr(rescued === 'new' ? 'rescuedNew' : 'rescuedAgain', locale)} ${coins}` : won ? coins : `${tr('escapedNote', locale)} ${coins}`,
      this.backToCastle ? tr('castleBackToCastle', locale) : this.encounter ? tr('backToMap', locale) : tr('nextBattle', locale),
      exam,
      summary,
    );
  }

  /**
   * Piso de la torre acabado (#181): ganado, se sube uno (y arriba, el regalo de
   * la cumbre); perdido, se queda en el mismo piso para probar otra vez. Nada
   * más cambia: ni corazones guardados, ni Cifras, ni dominio.
   */
  private towerFloorDone(tower: TowerBattle, won: boolean, summary: string | undefined): void {
    const locale = this.progress.locale;
    const before = towerToday(this.progress.tower, tower.day);
    // Si ya se había subido este piso (otro aparato, una vuelta atrás), no se cuenta dos veces.
    const fresh = before.floor === tower.floor - 1;
    const result: TowerResult = { day: tower.day, floor: tower.floor, won };
    if (fresh) {
      this.progress.tower = won ? climbFloor(before) : loseFloor(before);
      if (won && tower.floor === TOWER.floors) {
        const prize = summitPrize(this.progress.owned);
        this.progress.owned = prize.owned;
        this.progress.coins += prize.coins;
        this.progress.towerSummits += 1;
        result.summit = { ...(prize.piece ? { piece: prize.piece.id } : {}), coins: prize.coins };
      }
      saveProgress(this.progress);
    }
    this.registry.set(TOWER_RESULT_KEY, result);
    if (won) this.celebrate(false);
    else this.creatureEscapes();
    const title = won ? trf('towerFloorWon', locale, { n: tower.floor }) : tr('towerFloorLost', locale);
    const note = won ? (tower.floor === TOWER.floors ? tr('towerSummitNote', locale) : tr('towerFloorWonNote', locale)) : tr('towerFloorLostNote', locale);
    this.panel.showResult(title, note, tr('towerBack', locale), undefined, summary);
  }

  /** Se vuelve al plano del castillo (una llave, la revancha, repetir la prueba o el Guardián sin ganar). */
  private get backToCastle(): boolean {
    const where = this.storyBattle?.where;
    return where === 'castle' || (where === 'guardian' && !this.toWorld);
  }

  /**
   * Ganado el Guardián (#200, #201): el castillo queda ganado para siempre (sello,
   * poder y campana) y, si era su paso de la historia, el mapa enseña el final.
   */
  private guardianDefeated(castle: CastleDefinition, exam?: { stars: string; note: string }, summary?: string): void {
    const locale = this.progress.locale;
    sfx('win');
    confetti(120);
    burst(this, this.enemy.home.x, this.enemy.home.y, 'star', 40);
    const title = tr(this.passed ? 'ownPacePass' : 'castleGuardianDone', locale);
    banner(title, 'win', 3000);
    // La primera vez, el castillo mejora un botón del duelo (#214): se dice con un cartel.
    // Brote (#260): ganar el castillo es un solo momento con una cosa en la mano (el sello y su poder); la mejora,
    // los artilugios y las estrellas de la prueba se enseñan luego en casa.
    const young = this.young;
    const upgrade = young || castleProgress(this.progress.castles, castle.id).won ? undefined : upgradeOfCastle(castle.id);
    if (upgrade) this.time.delayedCall(3200, () => banner(trf('upgradeNew', locale, { name: upgrade.name[locale] }), 'streak', 2600));
    this.progress.castles = winCastle(this.progress.castles, castle.id);
    // La revancha ganada trae el pequeño de ese castillo (debate de la mochila, tema 2).
    if (this.storyBattle?.rematch) this.progress.castles = winRematch(this.progress.castles, castle.id);
    saveProgress(this.progress);
    // El artilugio del castillo (o de la revancha), después de los carteles de la victoria y de la mejora.
    if (!young) this.announceLater(upgrade ? 6000 : 3400);
    if (!this.storyBattle?.rematch && !this.storyBattle?.retest) {
      const outcome = applyStoryEvent({ type: 'castleWon', castle: castle.id }, this.progress);
      this.progress = loadProgress();
      if (outcome.changed) {
        this.registry.set(PENDING_OUTCOME_KEY, outcome);
        this.toWorld = true;
      }
    }
    if (!reducedMotion()) this.tweens.add({ targets: this.enemy.sprite, angle: -8, duration: 200, yoyo: true, repeat: 2 });
    const detail = young
      ? `${trf('castleInHand', locale, { seal: castle.seal.name[locale], power: castle.seal.powerLine[locale] })} ${tr('homeLater', locale)}`
      : this.passed
        ? tr('ownPacePassNote', locale)
        : `${this.progress.coins} ${tr('coins', locale)}`;
    this.panel.showResult(title, detail, tr(this.toWorld ? 'backToMap' : 'castleBackToCastle', locale), young ? undefined : exam, summary);
  }

  /** Vuelve al mapa, a la casilla donde saltó el combate. Ganar o perder da igual: no se quita nada. */
  private returnToWorld(): void {
    const encounter = this.encounter;
    const world = this.registry.get(WORLD_STATE_KEY) as WorldState | undefined;
    // Las criaturas del mapa se van al acabar; los combates de la historia (−1) no son del mapa.
    if (encounter && world && encounter.wandererId >= 0) {
      world.wildlife = endEncounter(regionSpec(this.progress.at).wildlife, world.wildlife, encounter.wandererId);
    }
    const later = this.missionsLater;
    this.missionsLater = [];
    if (this.won) {
      for (const m of applyMissionEvent(this.progress, { type: 'battleWon', rescued: this.rescuedNow !== undefined, guest: this.creature?.guest !== undefined })) {
        later.push(`${tr('missionDone', this.progress.locale)} +${m.reward} ${tr('coins', this.progress.locale)}`);
      }
      saveProgress(this.progress);
    }
    later.forEach((text, i) => setTimeout(() => banner(text, 'win', 2200), i * 2400));
    if (this.tower) {
      this.scene.start('tower', { day: this.tower.day });
      return;
    }
    const castle = this.storyBattle?.castle;
    if (this.backToCastle && castle) {
      const result: CastleResult = {
        castle,
        won: this.won,
        ...(this.storyBattle?.room ? { room: this.storyBattle.room } : {}),
        ...(this.guardian && !this.won && !this.rested && this.smashTaken ? { smashTaken: true } : {}),
      };
      this.registry.set(CASTLE_RESULT_KEY, result);
      this.scene.start('castle', { castle });
      return;
    }
    if (encounter) {
      const result: BattleResult = { won: this.won, rescued: this.rescuedNow !== undefined, story: encounter.story ?? { where: 'wild' } };
      this.registry.set(BATTLE_RESULT_KEY, result);
    }
    this.scene.start('world');
  }

  /** Combate de la historia (primer rescate, cristal, jefe) o undefined. */
  private storyBattle: StoryBattle | undefined;
  /** Piso de la Torre del día (#181), o undefined. */
  private tower: TowerBattle | undefined;
  /** Resultado de la última cuenta acertada (para Eco en la torre). */
  private lastSolved: number | undefined;
  private boss = false;
  /** El castillo del Guardián, si el combate es contra él (cuenta como jefe: dos fases y prueba). */
  private guardian: CastleDefinition | undefined;
  /** Lo que quita el golpe fuerte en este combate (el del Guardián sale de `guardianSmash`). */
  private smashPower: number = DUEL.hits.smash;
  /** Corazones guardados al subir de nivel en el jefe, el Guardián o una prueba: se dan al acabar. */
  private savedHeal = 0;
  /** El Guardián ha dado su golpe fuerte sin que se parara (para el consejo de Uni si se pierde). */
  private smashTaken = false;
  /** Ganado el Guardián en su paso de la historia: se vuelve al mapa para ver el final. */
  private toWorld = false;

  /** Tamaños del jefe en cada fase (el Borrón se encoge en tres; el Guardián, en dos). */
  private get bossScales(): readonly number[] {
    return this.guardian ? GUARDIAN_SCALES.slice(0, GUARDIAN.phases) : BOSS.scales;
  }
  private bossPhase = 0;
  /** Prueba del jefe en curso, o undefined (#136). */
  private exam: BossExam | undefined;
  /** Misiones cumplidas en el combate de 5 a 8 años: se cuentan al volver al mapa (#260). */
  private missionsLater: string[] = [];

  /** De 5 a 8 años (Brote): la pantalla del combate se queda en lo justo (#260). */
  private get young(): boolean {
    return this.progress.band === 'young';
  }

  /** «A mi ritmo» (#262): la partida lo tiene encendido (familia o docente). */
  private ownPace = false;
  /** Ya se ha ofrecido descansar a mitad (o es la segunda mitad). */
  private halfOffered = false;
  /** Ya se ha ofrecido pasar con la prueba hecha. */
  private passOffered = false;
  /** El Guardián le ha dejado pasar («a mi ritmo»). */
  private passed = false;
  /** Ha descansado a mitad de la prueba: vuelve al trono sin contar derrota. */
  private rested = false;
  private won = false;
  /** Explicaciones de Uni en el primer combate (cada una sale una vez). */
  /** La carta de la escalera de nivel de este turno, si la hay. */
  private ladderCard: Card | undefined;
  /** Golpes seguidos sin parar, recordatorios de Uni en este combate y si ya ha recordado el Escudo. */
  private unparried = 0;
  private shieldReminders = 0;
  private shieldReminded = false;
  private tutorial: { tip: boolean; hit: boolean; rescue: boolean; miss?: boolean; chain?: boolean; shieldTold?: boolean; used?: { card?: boolean; shield?: boolean; chain?: boolean } } | undefined;

  /** El Borrón se encoge y empieza otra fase; un amigo rescatado ayuda con una chispa. */
  private async nextBossPhase(): Promise<void> {
    this.bossPhase += 1;
    const scale = BOSS.scales[this.bossPhase] ?? 2.5;
    sfx('enemyHit');
    // Última fase: la música sube un tono y va más deprisa, con un aviso que sube (#178).
    if (this.battleTune() === 'bossFinal') {
      this.time.delayedCall(350, () => sfx('rise'));
      playMusic('bossFinal');
    }
    burst(this, this.enemy.home.x, this.enemy.home.y, 'puff', 30);
    if (!reducedMotion()) {
      this.cameras.main.shake(300, 0.01);
      this.tweens.add({ targets: this.enemy.sprite, scale, duration: 600, ease: 'Back.easeIn' });
    } else this.enemy.sprite.setScale(scale);
    if (this.bossPhase === 1) await playScenes([this.bossInfo.shrinks]);
    this.enemy.hp = this.enemy.maxHp;
    this.mood = 'whole';
    this.drawBar(this.enemy);
    this.refreshGrey();
    // Contra el Guardián no sale ningún amigo: el duelo es solo tuyo (y está ajustado para eso).
    if (!this.guardian) await this.friendHelps();
    // Fase nueva, patrón nuevo, desde su primer paso. Los corazones no se rellenan; el comodín de la fase, sí.
    this.wildcards = nextPhaseWildcards(this.wildcards, this.progress.band, this.wildcardBattle);
    this.wildcardsMax = wildcardsLeft(this.wildcards);
    this.refreshMeter();
    this.sayWildcards(tr('wildcardsPhase', this.progress.locale));
    this.intentTurn = 0;
    this.idle = 0;
    this.parry = undefined;
    this.cut = false;
    this.stunLeft = 0;
    this.restNext = false;
    // La carta del artilugio vuelve a salir en la fase nueva.
    this.gadgets = nextPhaseGadgets(this.gadgets);
    if (this.hearts.shield) this.hearts = useShield(this.hearts);
    this.refreshHearts();
    this.chooseIntent(undefined, false);
    this.cards = this.dealCards();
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
    banner(`${friend.name[locale]} ${tr('friendHelps', locale)}`, 'tip', 1600);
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
  /** ¿Es el combate contra el Gran Borrón (la revancha del primer minuto)? */
  private borronRematch(): boolean {
    return this.boss && !this.guardian && this.bossInfo.character === 'borron';
  }

  /** Lo que le quedaba al jefe de esta región (no los Guardianes, que tienen su revancha y su media prueba). */
  private regionBossLeft(): { phase: number; hp: number } | undefined {
    if (!this.boss || this.guardian || this.storyBattle?.where !== 'boss') return undefined;
    const left = this.progress.bossLeft;
    return left && left.region === regionStory(this.progress.at).id ? left : undefined;
  }

  /** Al acabar con el jefe de una región: si se escapa, se apunta lo que le queda; si se le gana, se olvida. */
  private rememberRegionBoss(won: boolean): void {
    if (!this.boss || this.guardian || this.storyBattle?.where !== 'boss') return;
    this.progress.bossLeft = won ? null : { region: regionStory(this.progress.at).id, phase: this.bossPhase, hp: Math.max(1, this.enemy.hp) };
    saveProgress(this.progress);
  }

  private get bossInfo(): BossInfo {
    const castle = this.guardian;
    if (castle) {
      const sprite = castle.guardian as MapSpriteId;
      return { character: castle.guardian, sprite, becomes: sprite, appears: castle.scenes.throne, shrinks: castle.scenes.phase };
    }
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
    // La mitad guardada ya no hace falta: la prueba se ha acabado (con las dos mitades o de una vez).
    if (exam.kind === 'castle' && this.progress.examHalf?.castle === exam.region) this.progress.examHalf = null;
    // La revancha no tiene nota ni puede bajar nada.
    if (exam.kind === 'rematch') return undefined;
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
    const stars = `${tr(kind === 'class' ? 'classExamStars' : 'examStars', locale)} ${'{icon:star}'.repeat(result.stars)}${'{icon:star:off}'.repeat(3 - result.stars)}`;
    const { best, toPractise } = examHighlights(result);
    const name = (block: string): string => CURRICULUM_BLOCKS.find((b) => b.id === block)?.name[locale] ?? block;
    const parts: string[] = [];
    if (record) parts.push(tr('examRecord', locale));
    if (best) parts.push(trf('examBest', locale, { block: name(best) }));
    if (toPractise) parts.push(trf('examPractise', locale, { block: name(toPractise).toLowerCase() }));
    return { stars, note: parts.join(' ') };
  }

  private bossDefeated(exam?: { stars: string; note: string }, summary?: string): void {
    const locale = this.progress.locale;
    sfx('win');
    confetti(120);
    burst(this, this.enemy.home.x, this.enemy.home.y, 'star', 40);
    banner(tr('bossDone', locale), 'win', 3000);
    this.enemy.sprite.setTexture(mapSpriteKey(this.bossInfo.becomes));
    this.grey?.reset();
    if (!reducedMotion()) this.tweens.add({ targets: this.enemy.sprite, scale: 4, y: this.enemy.home.y + 20, duration: 600, ease: 'Back.easeOut' });
    this.panel.showResult(tr('bossDone', locale), `${this.progress.coins} ${tr('coins', locale)}`, tr('backToMap', locale), exam, summary);
  }

  private settingsOpen = false;
  /** Si en este combate se ha rescatado a la criatura: nueva en la colección o ya la tenía. */
  private rescuedNow: 'new' | 'again' | undefined;

  private openSettings(): void {
    const ui = document.getElementById('ui');
    if (!ui || this.settingsOpen) return;
    this.settingsOpen = true;
    if (this.gearButton) this.gearButton.hidden = true;
    new SettingsPanel(ui, this.progress, {
      onChange: () => {
        // Cada cambio se aplica y se guarda al instante.
        applySettings(this.progress.settings);
        saveProgress(this.progress);
        this.panel.setLocale(this.progress.locale);
        this.panel.setAutoVoice(voiceOn(this.progress));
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
    }, { inBattle: true });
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

/** El aviso del tope de Cifras ya ha salido en esta sesión. */
let capNoticeSeen = false;

