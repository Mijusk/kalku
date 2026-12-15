import Phaser from 'phaser';
import {
  BASE_KIT,
  cardEffect,
  cardExercise,
  chainLinks,
  dealCards,
  DEFAULT_OUTFIT,
  DUEL,
  gradeStartProfile,
  hitPairBoss,
  linkDamage,
  outfitPieces,
  PAIR,
  pairAnswer,
  pairBoss,
  pairChainReady,
  pairCreatureTurn,
  pairIntent,
  shieldChoices,
  chargePair,
  spendPairChain,
  startPair,
  type Card,
  type CardIcon,
  type ChainLink,
  type CreatureDefinition,
  type DuelButton,
  type Intent,
  type IntentId,
  type PairPlayer,
  type PairState,
  type Parry,
  type Seat,
} from '@kalku/content';
import { checkAnswer, createRng, currentSkill, generateExercise, getHint, levelForXp, randomSeed, uniGuide, xpForAnswer, type Exercise, type Rng, type Slot } from '@kalku/exercises';
import { playMusic, sfx } from '../audio/sound';
import { characterTexture, HERO_KEY } from '../art/textures';
import { activeClassId, CLASS_STUDENT_KEY, isClassDevice } from '../classDevice';
import { supabaseClassLoginBackend, type ClassStudentName } from '../classLogin';
import { createPartnerSender, enterPairPartner, PAIR_CLASS, registerPartner, unregisterPartner, withServerSkills, type CloseResult, type PartnerSender } from '../pairClass';
import { createPartnerClient } from '../supabase';
import { ClassLoginPanel } from '../ui/ClassLoginPanel';
import { tr, trf, type StringKey } from '../i18n';
import { NICKNAMES } from '../nickname';
import { addPairProfile, loadPairProfiles, savePairProfile, type PairProfile } from '../pairProfiles';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { appBackend, exerciseView, NICKNAME_KEY, sendAnswer, supabaseBackend } from '../sync';
import { ExercisePanel, type DuelChoice } from '../ui/ExercisePanel';
import { banner, clearFx, confetti, floatText, reducedMotion } from '../ui/fx';
import { burst, drawBattleBackground, drawPlatform, ensureFxTextures } from './battleFx';
import { battleGameSize, battleLayout, fitGameView } from './battleLayout';
import { GRADE_NAMES } from './GradeScene';
import '../ui/pair.css';
import { heartRow, icon, pips, richText } from '../ui/icons';

/**
 * El compañero: un perfil guardado en el aparato, un invitado (no se guarda nada) o,
 * en un aparato de clase, un alumno con su tarjeta y su sesión en memoria (#274).
 */
type Partner =
  | { kind: 'saved'; saved: PairProfile }
  | { kind: 'guest'; nick: number; grade: number }
  | { kind: 'class'; student: ClassStudentName; grade: number; profile: PairPlayer['profile']; sender: PartnerSender };

/** Al reiniciar la escena: volver a pedir el animal del mismo alumno de clase («¿Sigue …?»). */
interface PairSceneData {
  again?: ClassStudentName;
  idle?: boolean;
}

/** Un gesto en curso: la cuenta, cuántos fallos lleva, si eligió entre 3, si llamó a Uni. */
interface PairTurn {
  gesture: 'shield' | 'card' | 'chain';
  exercise: Exercise;
  seed: number;
  slot: Slot;
  card?: Card;
  choices?: number[];
  chose: boolean;
  tries: number;
  hintLevel: 0 | 1 | 2;
  uni: boolean;
  uniMisses: number;
  given?: number;
}

const INTENT_TEXT: Record<Exclude<IntentId, 'guard' | 'mania'>, StringKey> = { attack: 'intentAttack', charge: 'intentCharge', smash: 'intentSmash', rest: 'intentRest', stun: 'intentStun' };
/** El signo de la operación de la carta, en letra redonda. */
const CARD_SIGN: Partial<Record<CardIcon, string>> = { add: '+', sub: '−', mult: '×', div: '÷' };
const CARD_NAME: Record<CardIcon, StringKey> = { add: 'spellAdd', sub: 'spellSub', mult: 'spellMult', div: 'spellDiv', think: 'spellThink', chalk: 'spellChalk', lens: 'spellLens', drum: 'spellDrum' };
/** Colores de cada lado (el panel se tiñe con el de quien tiene el turno). */
const SEAT_CLASS = ['pair-seat-a', 'pair-seat-b'] as const;
/** El compañero se dibuja con otro atuendo, para distinguirlos de un vistazo. */
const PARTNER_OUTFIT = { ...DEFAULT_OUTFIT, body: 'piel-3', hair: 'pelo-largo', clothes: 'ropa-verde' };
const PARTNER_KEY = 'pair-partner';
const PACE = 650;

/**
 * Dos jugadores en el mismo aparato (#182; acta del 11 dic): primero se elige
 * con quién se juega y luego, por turnos completos, los dos contra un jefe de
 * pareja. Las reglas están en `pairDuel.ts`; aquí solo se pinta y se cuenta.
 * Nada de la historia, del álbum ni de las Cifras: cada uno se lleva su
 * dominio y su XP. Lo del compañero nunca va al servidor.
 */
export class PairScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private partner: Partner | undefined;
  private players!: [PairPlayer, PairPlayer];
  private names!: [string, string];
  private state!: PairState;
  private intent: Intent = { id: 'attack' };
  private rng: Rng = createRng(1);
  private boss!: CreatureDefinition;
  private cards: Card[] = [];
  private turn: PairTurn | undefined;
  private chain: { links: ChainLink[]; index: number } | undefined;
  private parry: Parry | undefined;
  private cut = false;
  private busy = false;
  /** Comodines de Uni de cada uno: los del jefe, uno por fase. */
  private uni: [number, number] = [1, 1];
  private xp: [number, number] = [0, 0];
  private panel: ExercisePanel | undefined;
  private heroes: Phaser.GameObjects.Image[] = [];
  private enemy: Phaser.GameObjects.Image | undefined;
  private backdrop: Phaser.GameObjects.Graphics | undefined;
  private platforms: Phaser.GameObjects.Graphics[] = [];
  private labels: { hearts?: HTMLElement; boss?: HTMLElement; intent?: HTMLElement; meter?: HTMLElement; turn?: HTMLElement; hint?: HTMLButtonElement } = {};
  private login: ClassLoginPanel | undefined;
  /** Último toque (para parar la partida de clase tras 15 minutos sin nadie). */
  private lastTouch = 0;

  constructor() {
    super('pair');
  }

  create(data: PairSceneData = {}): void {
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    this.partner = undefined;
    this.turn = undefined;
    this.chain = undefined;
    this.busy = false;
    this.cameras.main.setBackgroundColor('#1b2a1f');
    this.lastTouch = Date.now();
    const touched = (): void => {
      this.lastTouch = Date.now();
    };
    const online = (): void => {
      if (this.partner?.kind === 'class') void this.partner.sender.retry().then((skills) => this.serverSkills(skills));
    };
    window.addEventListener('pointerdown', touched, true);
    window.addEventListener('keydown', touched, true);
    window.addEventListener('online', online);
    // Pareja de clase: sin nadie tocando 15 minutos, se para y se cierra la sesión del segundo.
    this.time.addEvent({ delay: 30_000, loop: true, callback: () => this.checkIdle() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('pointerdown', touched, true);
      window.removeEventListener('keydown', touched, true);
      window.removeEventListener('online', online);
      this.login?.destroy();
      this.login = undefined;
      // Salga como salga de la escena, la sesión del segundo no se queda abierta.
      void this.closePartner();
      clearFx();
      this.panel?.destroy();
      this.panel = undefined;
      for (const el of Object.values(this.labels)) el?.remove();
      this.labels = {};
      document.getElementById('game')?.classList.remove('pair-game');
    });
    if (data.idle) banner(tr('pairClassIdle', this.progress.locale), 'info', 3200);
    if (data.again) {
      const classId = activeClassId(sessionStorage);
      if (classId) return this.enterClassPartner(classId, data.again);
    }
    this.showSetup();
  }

  private get locale(): 'es' | 'ca' {
    return this.progress.locale;
  }

  // ——— Elegir con quién se juega ———

  private showSetup(): void {
    const ui = document.getElementById('ui');
    if (!ui) return;
    ui.replaceChildren();
    const locale = this.locale;
    const root = document.createElement('div');
    root.className = 'settings pair-setup';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-labelledby', 'pair-title');
    const title = el('h1', 'panel-title', tr('pairTitle', locale));
    title.id = 'pair-title';
    const intro = el('p', 'pair-intro', tr('pairIntro', locale));
    const who = el('h2', 'pair-who', tr('pairWho', locale));
    const list = el('div', 'pair-list');
    const classDevice = isClassDevice(window.location.search, sessionStorage);
    const classId = classDevice ? activeClassId(sessionStorage) : null;
    const saved = classDevice ? [] : loadPairProfiles();
    for (const p of saved) {
      const b = button(`${NICKNAMES[p.nick]?.[locale] ?? '?'} · ${GRADE_NAMES[locale][p.grade] ?? ''}`, 'btn pair-partner', () => {
        this.partner = { kind: 'saved', saved: p };
        this.startDuel();
      });
      list.append(b);
    }
    const note = el('p', 'pair-note', classId ? tr('pairClassNote', locale) : classDevice ? tr('pairClassDevice', locale) : saved.length >= PAIR.maxProfiles ? tr('pairFull', locale) : '');
    // En clase (#274): el compañero entra con su tarjeta y lo que aprende es suyo.
    if (classId) list.append(button(tr('pairClassEnter', locale), 'btn btn-primary pair-class', () => this.enterClassPartner(classId)));
    if (!classDevice && saved.length < PAIR.maxProfiles) list.append(button(tr('pairNew', locale), 'btn btn-primary pair-new', () => this.pickNew(root, false)));
    list.append(button(tr('pairGuest', locale), 'btn pair-guest', () => this.pickNew(root, true)));
    const back = button(tr('pairBack', locale), 'btn', () => this.scene.start('home'));
    root.append(title, intro, who, list, note, back);
    ui.append(root);
    (list.querySelector('button') as HTMLButtonElement | null)?.focus();
  }

  /** Alguien nuevo: apodo de la lista (nunca escrito) y curso. El invitado solo elige curso. */
  private pickNew(root: HTMLElement, guest: boolean): void {
    const locale = this.locale;
    let nick: number | undefined = guest ? this.freeNick() : undefined;
    const render = (): void => {
      root.replaceChildren();
      const title = el('h1', 'panel-title', tr('pairTitle', locale));
      if (nick === undefined) {
        const grid = el('div', 'pair-grid');
        NICKNAMES.forEach((n, i) => {
          if (i === this.mainNickIndex()) return;
          grid.append(
            button(n[locale], 'btn pair-nick', () => {
              nick = i;
              render();
            }),
          );
        });
        root.append(title, el('h2', 'pair-who', tr('pairPickName', locale)), grid, button(tr('pairBack', locale), 'btn', () => this.showSetup()));
        return;
      }
      const grid = el('div', 'pair-grid');
      GRADE_NAMES[locale].forEach((name, grade) => {
        grid.append(
          button(name, 'btn pair-grade', () => {
            const chosen = nick ?? 0;
            if (guest) this.partner = { kind: 'guest', nick: chosen, grade };
            else {
              const made = addPairProfile({ nick: chosen, grade, profile: gradeStartProfile(grade) });
              this.partner = made ? { kind: 'saved', saved: made } : { kind: 'guest', nick: chosen, grade };
            }
            this.startDuel();
          }),
        );
      });
      root.append(title, el('h2', 'pair-who', tr('pairPickGrade', locale)), grid, button(tr('pairBack', locale), 'btn', () => this.showSetup()));
    };
    render();
  }

  /**
   * Pareja de clase (#274): el segundo toca su apodo y su animal (o escribe su código).
   * Su sesión va en un cliente solo en memoria; la del primero no se toca.
   */
  private enterClassPartner(classId: string, again?: ClassStudentName): void {
    const ui = document.getElementById('ui');
    if (!ui) return;
    ui.replaceChildren();
    const root = document.createElement('div');
    root.className = 'settings pair-setup';
    root.setAttribute('role', 'dialog');
    ui.append(root);
    const client = createPartnerClient();
    if (!client) {
      root.append(el('p', 'panel-feedback', tr('pairClassOffline', this.locale)), button(tr('pairBack', this.locale), 'btn', () => this.showSetup()));
      return;
    }
    const login = supabaseClassLoginBackend(client, { pair: true });
    const backend = supabaseBackend(client);
    let firstStudent: string | null = null;
    try {
      firstStudent = sessionStorage.getItem(CLASS_STUDENT_KEY);
    } catch {
      firstStudent = null;
    }
    this.login?.destroy();
    this.login = new ClassLoginPanel(root, this.locale, {
      backend: login,
      classId,
      exclude: firstStudent,
      student: again,
      texts: { pickName: 'pairClassPickName', hello: 'pairClassAnimal', errors: { self: 'pairClassSelf', network: 'pairClassOffline' } },
      onBack: () => this.showSetup(),
      submit: async (id, credentials) => {
        const firstChild = (await appBackend()?.userId().catch(() => null)) ?? null;
        const entry = await enterPairPartner(login, backend, id, credentials, { childId: firstChild, studentId: firstStudent });
        const student = { id: entry.studentId ?? '', nickname: entry.nickname };
        const sender = createPartnerSender(backend, entry.childId, () => login.signOut());
        registerPartner(sender);
        this.login?.destroy();
        this.login = undefined;
        if (entry.level) {
          const grade = entry.level.grade ?? (entry.level.band === 'young' ? 1 : 3);
          this.partner = { kind: 'class', student, grade, profile: entry.level.profile, sender };
          this.startDuel();
          return;
        }
        this.pickClassGrade(root, student, sender);
      },
    });
  }

  /** Nunca ha jugado o no se pudo leer su nivel: elige su curso. */
  private pickClassGrade(root: HTMLElement, student: ClassStudentName, sender: PartnerSender): void {
    const locale = this.locale;
    const grid = el('div', 'pair-grid');
    GRADE_NAMES[locale].forEach((name, grade) => {
      grid.append(
        button(name, 'btn pair-grade', () => {
          this.partner = { kind: 'class', student, grade, profile: gradeStartProfile(grade), sender };
          this.startDuel();
        }),
      );
    });
    const back = button(tr('pairBack', locale), 'btn', () => {
      void sender.close().then(() => unregisterPartner());
      this.showSetup();
    });
    root.replaceChildren(el('h1', 'panel-title', tr('pairTitle', locale)), el('h2', 'pair-who', trf('pairClassGrade', locale, { name: student.nickname })), grid, back);
  }

  /** Cierra al segundo de la pareja de clase (envía lo pendiente 3 s como mucho y borra lo suyo). */
  private async closePartner(): Promise<CloseResult | null> {
    const partner = this.partner;
    if (partner?.kind !== 'class') return null;
    const result = await partner.sender.close();
    unregisterPartner();
    return result;
  }

  /** El dominio que devolvió el servidor pasa a su perfil en memoria. */
  private serverSkills(skills: Parameters<typeof withServerSkills>[1]): void {
    const [first, second] = this.players ?? [];
    if (!skills || !first || !second || this.partner?.kind !== 'class') return;
    this.players = [first, { ...second, profile: withServerSkills(second.profile, skills) }];
    this.refreshLabels();
  }

  private checkIdle(): void {
    if (this.partner?.kind !== 'class' || Date.now() - this.lastTouch < PAIR_CLASS.idleMs) return;
    const partner = this.partner;
    void this.closePartner().then(() => {
      if (this.partner === partner && this.scene.isActive()) this.scene.restart({ idle: true });
    });
  }

  /** El apodo del dueño de la partida, si es uno de la lista (para no repetirlo). */
  private mainNickIndex(): number {
    const own = this.mainNick();
    return NICKNAMES.findIndex((n) => n.es === own || n.ca === own);
  }

  /** El apodo del dueño de la partida (se guarda en el aparato al crear la cuenta). */
  private mainNick(): string {
    try {
      return localStorage.getItem(NICKNAME_KEY) ?? '';
    } catch {
      return '';
    }
  }

  private freeNick(): number {
    const own = this.mainNickIndex();
    return own === 0 ? 1 : 0;
  }

  // ——— El combate ———

  private startDuel(): void {
    const partner = this.partner;
    if (!partner) return;
    const locale = this.locale;
    const grade = this.progress.grade ?? (this.progress.band === 'young' ? 1 : 3);
    const partnerGrade = partner.kind === 'saved' ? partner.saved.grade : partner.grade;
    const partnerProfile = partner.kind === 'saved' ? partner.saved.profile : partner.kind === 'class' ? partner.profile : gradeStartProfile(partner.grade);
    this.players = [
      { grade, profile: this.progress.profile },
      { grade: partnerGrade, profile: partnerProfile },
    ];
    const partnerName = partner.kind === 'class' ? partner.student.nickname : NICKNAMES[partner.kind === 'saved' ? partner.saved.nick : partner.nick]?.[locale] ?? '?';
    this.names = [this.mainNick() || 'A', partnerName];
    this.state = startPair(this.players);
    this.rng = createRng(randomSeed());
    this.boss = pairBoss(randomSeed());
    this.uni = [1, 1];
    this.xp = [0, 0];
    sfx('quest');
    playMusic('boss');
    this.buildStage();
    this.nextTurn();
  }

  private buildStage(): void {
    ensureFxTextures(this);
    const ui = document.getElementById('ui');
    const game = document.getElementById('game');
    if (!ui || !game) return;
    ui.replaceChildren();
    game.classList.add('pair-game');
    characterTexture(this, PARTNER_KEY, outfitPieces(PARTNER_OUTFIT).map((p) => p.art));
    this.heroes = [this.add.image(0, 0, HERO_KEY, 0).setScale(4), this.add.image(0, 0, PARTNER_KEY, 0).setScale(4)];
    this.enemy = this.add.image(0, 0, this.boss.sprite, 0).setScale(5.5);
    if (!reducedMotion()) this.tweens.add({ targets: this.enemy, y: '-=4', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const label = (cls: string): HTMLElement => {
      const e = document.createElement('div');
      e.className = cls;
      game.append(e);
      return e;
    };
    for (const e of Object.values(this.labels)) e?.remove();
    this.labels = { hearts: label('battle-hearts pair-hearts'), boss: label('creature-name pair-boss'), intent: label('battle-intent'), meter: label('pair-meter'), turn: label('pair-turn') };
    this.labels.intent?.setAttribute('aria-live', 'polite');
    this.labels.turn?.setAttribute('aria-live', 'polite');
    const hint = document.createElement('button');
    hint.type = 'button';
    hint.className = 'btn btn-small pair-hint';
    hint.addEventListener('click', () => this.giveHint());
    game.append(hint);
    this.labels.hint = hint;
    const rotate = label('pair-rotate');
    rotate.textContent = tr('pairRotate', this.locale);
    this.labels = { ...this.labels, ...{ rotate } };
    this.panel = new ExercisePanel(ui, {
      onAction: (a) => this.startGesture(a),
      onSubmit: (answer) => this.submit(answer),
      onHint: () => this.nextHint(),
      onNext: () => this.scene.restart(),
      onOpenSettings: () => this.stop(),
      onUni: () => this.callUni(),
      onShowHow: () => this.showHow(),
      onHowDone: () => this.endGesture(false),
    });
    this.panel.setLocale(this.locale);
    fitGameView(this, game, () => this.relayout(), (w, h) => battleGameSize(w, h, window.innerWidth < window.innerHeight));
  }

  private relayout(): void {
    const size = { width: this.scale.width, height: this.scale.height };
    const l = battleLayout(size);
    this.backdrop?.destroy();
    for (const p of this.platforms) p.destroy();
    this.backdrop = drawBattleBackground(this, size.width, size.height, 'day', l.horizon);
    this.platforms = [drawPlatform(this, l.hero.x, l.hero.y + 30, l.heroPlatform + 40), drawPlatform(this, l.enemy.x, l.enemy.y + 70, l.enemyPlatform)];
    this.heroes[0]?.setPosition(l.hero.x - 30, l.hero.y);
    this.heroes[1]?.setPosition(l.hero.x + 34, l.hero.y + 6);
    this.enemy?.setPosition(l.enemy.x, l.enemy.y);
    this.placeIntent();
  }

  private placeIntent(): void {
    const label = this.labels.intent;
    const box = label?.parentElement;
    if (!label || !box || !this.enemy) return;
    const c = this.game.canvas.getBoundingClientRect();
    const g = box.getBoundingClientRect();
    label.style.left = `${Math.round(c.left - g.left + (this.enemy.x / this.scale.width) * c.width)}px`;
    label.style.top = `${Math.round(Math.max(48, c.top - g.top + ((this.enemy.y - 84) / this.scale.height) * c.height))}px`;
  }

  /** Empieza el turno de quien toque: el jefe anuncia, se reparten sus cartas y se pintan sus botones. */
  private nextTurn(): void {
    if (this.state.done) return this.finish();
    if (this.partner?.kind === 'class') void this.partner.sender.retry().then((skills) => this.serverSkills(skills));
    const seat = this.state.seat;
    const player = this.players[seat];
    this.intent = pairIntent(this.state, this.players, this.rng);
    this.cards = dealCards(player.profile, this.rng);
    this.parry = undefined;
    this.cut = false;
    this.turn = undefined;
    this.chain = undefined;
    this.refreshLabels();
    for (const [i, h] of this.heroes.entries()) h.setAlpha(i === seat ? 1 : 0.75);
    if (this.enemy && !reducedMotion()) this.tweens.add({ targets: this.heroes[seat], y: '-=8', duration: 140, yoyo: true });
    const locale = this.locale;
    const buttons: DuelButton[] = ['shield', 'card0', 'card1', ...(pairChainReady(this.state) ? (['chain'] as const) : [])];
    this.panel?.showActions({
      choices: buttons.map((b) => this.choiceOf(b)),
      intent: { title: this.intentTitle(), note: trf(DUEL.hits[this.intent.id] > 0 ? 'intentAttackNote' : 'intentRestNote', locale, { n: DUEL.hits[this.intent.id] }) },
      menuLabel: tr('pairStop', locale),
    });
    document.querySelector('#ui .panel')?.classList.remove(...SEAT_CLASS);
    document.querySelector('#ui .panel')?.classList.add(SEAT_CLASS[seat]);
    requestAnimationFrame(() => this.placeIntent());
  }

  private intentTitle(): string {
    const id = this.intent.id;
    return tr(id === 'guard' || id === 'mania' ? 'intentAttack' : INTENT_TEXT[id], this.locale);
  }

  private choiceOf(b: DuelButton): DuelChoice {
    const locale = this.locale;
    if (b === 'shield') {
      const hits = DUEL.hits[this.intent.id] > 0;
      const label = tr('shieldSpell', locale);
      const detail = hits ? tr('shieldBlocks', locale) : tr('shieldIdle', locale);
      return { id: b, icon: 'shield', lid: 'blue', label, detail, face: 'shield-blue', aria: `${label} (${detail})` };
    }
    if (b === 'chain') {
      const label = tr('chainSpell', locale);
      const detail = BASE_KIT.chain.join(' · ');
      return { id: b, icon: 'bolt', label, detail, face: 'chain', aria: `${label} (${detail})` };
    }
    const card = this.cards[b === 'card0' ? 0 : 1] as Card;
    const effect = cardEffect(card, { weakTo: undefined, intent: this.intent.id, guard: undefined }, BASE_KIT);
    const label = tr(CARD_NAME[card.icon], locale);
    const detail = card.slot === 'challenge' ? tr('challenge', locale) : card.slot === 'review' ? tr('review', locale) : tr(card.format === 'missing' ? 'cardMissing' : 'cardResult', locale);
    const sign = CARD_SIGN[card.icon];
    return { id: b, ...(card.operator ? {} : { icon: 'bulb' as const }), label: sign ? `${sign} ${label}` : label, big: String(effect.damage), detail, face: `card-${card.icon}`, aria: `${label}: ${effect.damage} (${detail})` };
  }

  private refreshLabels(): void {
    const locale = this.locale;
    const s = this.state;
    const { hearts, boss, intent, meter, turn, hint } = this.labels;
    if (hearts) {
      hearts.replaceChildren(...heartRow(s.hearts, PAIR.hearts));
      hearts.setAttribute('role', 'img');
      hearts.setAttribute('aria-label', trf('pairHearts', locale, { n: s.hearts, max: PAIR.hearts }));
    }
    if (boss) boss.textContent = `${trf('pairBossName', locale, { name: this.boss.name[locale] })} · ${trf('pairPhase', locale, { n: s.phase + 1, max: PAIR.phases })} · ${s.hp}/${PAIR.phaseHp}`;
    if (intent) richText(intent, this.intentTitle(), locale);
    if (meter) meter.replaceChildren(icon('bolt', 24), ...pips('pip', s.meter.sparks, 3, 24));
    if (turn) {
      turn.textContent = trf('pairTurn', locale, { name: this.names[s.seat] });
      turn.className = `pair-turn ${SEAT_CLASS[s.seat]}`;
      // Lo del segundo que espera a la red (sin culpas: solo una nubecita de píxeles).
      if (this.partner?.kind === 'class' && this.partner.sender.pending() > 0) {
        const cloud = el('span', 'pair-cloud', '');
        cloud.setAttribute('role', 'img');
        cloud.setAttribute('aria-label', tr('pairClassPending', locale));
        cloud.title = tr('pairClassPending', locale);
        turn.append(cloud);
      }
    }
    if (hint) {
      const other = s.seat === 0 ? 1 : 0;
      hint.textContent = trf('pairGiveHint', locale, { name: this.names[other] });
      hint.className = `btn btn-small pair-hint ${SEAT_CLASS[other]}`;
      hint.hidden = this.turn === undefined;
    }
  }

  // ——— Gestos ———

  private startGesture(action: DuelButton): void {
    if (this.busy || this.turn) return;
    const profile = this.players[this.state.seat].profile;
    if (action === 'chain') {
      if (!pairChainReady(this.state)) return;
      this.state = spendPairChain(this.state);
      this.chain = { links: chainLinks(profile, this.rng, BASE_KIT), index: 0 };
      this.cut = this.intent.id === 'charge' || this.intent.id === 'smash';
      return this.askLink();
    }
    if (action === 'shield') {
      const skill = currentSkill(profile);
      const seed = randomSeed();
      const exercise = generateExercise(skill, createRng(seed));
      const choices = shieldChoices(exercise.answer, this.rng);
      this.turn = { gesture: 'shield', exercise, seed, slot: 'current', choices, chose: true, tries: 0, hintLevel: 0, uni: false, uniMisses: 0 };
      this.panel?.showChoices(exercise, choices);
    } else {
      const card = this.cards[action === 'card0' ? 0 : 1];
      if (!card) return;
      const exercise = cardExercise(card);
      this.turn = { gesture: 'card', exercise, seed: card.seed, slot: card.slot, card, chose: false, tries: 0, hintLevel: 0, uni: false, uniMisses: 0 };
      this.panel?.showExercise(exercise, card.slot === 'challenge' ? tr('challenge', this.locale) : undefined);
    }
    this.refreshLabels();
  }

  private askLink(): void {
    const chain = this.chain;
    const link = chain?.links[chain.index];
    if (!chain || !link) return this.creatureActs();
    const exercise = cardExercise(link);
    this.turn = { gesture: 'chain', exercise, seed: link.seed, slot: link.slot, chose: false, tries: 0, hintLevel: 0, uni: false, uniMisses: 0 };
    this.panel?.showExercise(exercise, `{icon:bolt} ${chain.index + 1}/${chain.links.length}`);
    this.refreshLabels();
  }

  private submit(answer: string): void {
    const turn = this.turn;
    if (!turn || this.busy) return;
    const result = checkAnswer(turn.exercise, answer);
    if (result.status === 'invalid') return this.panel?.showFeedback(tr('invalid', this.locale), 'info');
    turn.given = result.value;
    if (result.status === 'correct') return this.endGesture(true);
    turn.tries += 1;
    sfx('wrong');
    this.panel?.clearAnswer();
    if (turn.uni) {
      turn.uniMisses += 1;
      if (turn.uniMisses >= DUEL.uniMisses) return this.showHow();
      return this.panel?.showFeedback(tr('uniMiss', this.locale), 'bad');
    }
    if (turn.tries >= DUEL.freeTries) {
      // En la Cadena no hay Uni: el eslabón se queda sin golpe y sigue el siguiente.
      if (turn.gesture === 'chain') return this.endGesture(false);
      const left = this.uni[this.state.seat];
      if (left > 0) return this.panel?.showStuck(turn.exercise, { left, max: 1 });
      return this.showHow();
    }
    if (turn.choices) {
      turn.choices = undefined;
      this.panel?.showExercise(turn.exercise);
    }
    this.nextHint(tr('wrong', this.locale));
  }

  private nextHint(prefix?: string): void {
    const turn = this.turn;
    if (!turn || turn.uni) return;
    turn.hintLevel = turn.hintLevel === 0 ? 1 : 2;
    const hint = getHint(turn.exercise, turn.hintLevel, this.locale).text;
    this.panel?.showFeedback(prefix ? `${prefix} ${hint}` : hint, prefix ? 'bad' : 'info');
  }

  /** «Dar una pista» del que espera: la pista oficial del juego, nunca la respuesta. */
  private giveHint(): void {
    if (!this.turn || this.busy) return;
    sfx('tap');
    this.nextHint();
  }

  private callUni(): void {
    const turn = this.turn;
    const seat = this.state.seat;
    if (!turn || this.uni[seat] <= 0) return;
    this.uni[seat] -= 1;
    turn.uni = true;
    turn.choices = undefined;
    sfx('quest');
    this.panel?.showUni(turn.exercise, uniGuide(turn.exercise, this.locale));
  }

  private showHow(): void {
    const turn = this.turn;
    if (!turn) return;
    this.panel?.showHow(turn.exercise, uniGuide(turn.exercise, this.locale));
  }

  /** Acaba la cuenta: cuenta solo para quien la ha hecho y hace su efecto. */
  private endGesture(correct: boolean): void {
    const turn = this.turn;
    if (!turn || this.busy) return;
    const seat = this.state.seat;
    const helped = turn.tries > 0 || turn.hintLevel > 0 || turn.chose || turn.uni;
    const firstTry = correct && turn.tries === 0 && turn.hintLevel === 0 && !turn.uni;
    this.record(seat, turn, correct, helped);
    if (correct) sfx('correct');
    this.turn = undefined;
    this.refreshLabels();
    if (turn.gesture === 'shield') {
      if (correct) this.parry = { kind: 'blue', firstTry };
      this.state = chargePair(this.state, firstTry);
      if (correct) this.panel?.showCasting(tr('shieldSpell', this.locale));
      return this.later(() => this.creatureActs());
    }
    if (turn.gesture === 'card') {
      const damage = correct && turn.card ? cardEffect(turn.card, { weakTo: undefined, intent: this.intent.id, guard: undefined }, BASE_KIT).damage : 0;
      this.state = chargePair(this.state, firstTry);
      this.strike(damage);
      return this.later(() => this.creatureActs());
    }
    const chain = this.chain;
    const link = chain?.links[chain.index];
    if (chain && link) {
      this.strike(linkDamage(link, { solved: correct, helped }));
      chain.index += 1;
    }
    this.later(() => (this.state.done ? this.finish() : this.askLink()));
  }

  /** Dominio y XP de quien ha contestado. El primero, además, como siempre (y al servidor); el compañero, solo en el aparato. */
  private record(seat: Seat, turn: PairTurn, correct: boolean, helped: boolean): void {
    const skill = turn.exercise.skill;
    this.players = pairAnswer(this.players, seat, skill, { correct, helped, slot: turn.slot });
    const xp = xpForAnswer({ correct, difficulty: turn.exercise.difficulty, helped });
    this.xp[seat] += xp;
    if (seat === 0) {
      const progress = loadProgress();
      progress.profile = this.players[0].profile;
      progress.xp += xp;
      saveProgress(progress);
      this.progress = progress;
      if (turn.given !== undefined) {
        void sendAnswer(progress, { kind: 'answer', skill, seed: String(turn.seed), given: turn.given, exercise: exerciseView(turn.exercise), helped, slot: turn.slot, hintsUsed: turn.uni ? 3 : turn.hintLevel });
      }
    } else if (this.partner?.kind === 'class') {
      // Con su sesión, nunca con la del primero ni por la cola de la app.
      const partner = this.partner;
      partner.sender.addXp(xp);
      if (turn.given !== undefined) {
        void partner.sender
          .send({ kind: 'answer', skill, seed: String(turn.seed), given: turn.given, exercise: exerciseView(turn.exercise), helped, slot: turn.slot, hintsUsed: turn.uni ? 3 : turn.hintLevel })
          .then((skills) => this.serverSkills(skills));
      }
      this.refreshLabels();
    } else if (this.partner?.kind === 'saved') {
      const saved = { ...this.partner.saved, profile: this.players[1].profile, xp: this.partner.saved.xp + xp };
      this.partner = { kind: 'saved', saved };
      savePairProfile(saved);
    }
  }

  private strike(damage: number): void {
    if (damage <= 0 || !this.enemy) return;
    const phase = this.state.phase;
    this.state = hitPairBoss(this.state, damage);
    // Última parte: la música sube como en el jefe de la historia (#178).
    if (this.state.phase !== phase && this.state.phase === PAIR.phases - 1) {
      sfx('rise');
      playMusic('bossFinal');
    }
    burst(this, this.enemy.x, this.enemy.y, 'spark');
    floatText(this.enemy.x, this.enemy.y - 40, `−${damage}`, 'damage', this.scale.width);
    if (!reducedMotion()) this.tweens.add({ targets: this.enemy, x: '+=8', duration: 60, yoyo: true, repeat: 2 });
    this.refreshLabels();
  }

  private later(fn: () => void): void {
    this.busy = true;
    this.time.delayedCall(PACE, () => {
      this.busy = false;
      if (this.scene.isActive()) fn();
    });
  }

  /** El jefe hace lo que anunció; el Escudo lo para. Luego, el turno del otro. */
  private creatureActs(): void {
    if (this.state.done) return this.finish();
    const phase = this.state.phase;
    const before = this.state.hearts;
    const out = pairCreatureTurn(this.state, this.intent, this.parry, this.cut);
    this.state = out.state;
    if (out.state.phase !== phase) this.uni = [1, 1];
    if (out.action.blocked) {
      sfx('tap');
      banner(tr('shieldSpell', this.locale), 'tip', 700, 'normal', 'shield');
    } else if (out.state.hearts < before) {
      sfx('wrong');
      if (!reducedMotion()) this.cameras.main.shake(160, 0.006);
    }
    this.refreshLabels();
    this.later(() => this.nextTurn());
  }

  private finish(): void {
    const locale = this.locale;
    this.turn = undefined;
    if (this.labels.hint) this.labels.hint.hidden = true;
    const won = this.state.done === 'won';
    if (won) {
      sfx('win');
      confetti(70);
      this.enemy?.setAlpha(0.4);
    }
    // Nivel del dueño de la partida, por si ha subido (sin números de nadie en pantalla).
    void levelForXp(this.progress.xp);
    const partner = this.partner;
    if (partner?.kind === 'class') {
      // Pareja de clase: primero se cierra la sesión del segundo (3 s como mucho) y luego se despide.
      const title = won ? tr('pairWon', locale) : tr('pairRest', locale);
      this.panel?.showOffer(title, tr('pairClassSaving', locale), []);
      void this.closePartner().then((r) => {
        if (!this.scene.isActive()) return;
        const notes = [won ? tr('pairWonNote', locale) : tr('pairRestNote', locale), trf('pairClassBye', locale, { name: partner.student.nickname })];
        if (r && r.lost > 0) notes.push(tr('pairClassLost', locale));
        this.panel?.showOffer(title, notes.join(' '), [
          ...(partner.student.id ? [{ label: trf('pairClassAgain', locale, { name: partner.student.nickname }), onPick: () => this.scene.restart({ again: partner.student }) }] : []),
          { label: tr('pairClassOther', locale), onPick: () => this.scene.restart() },
          { label: tr('pairHome', locale), onPick: () => this.scene.start('home') },
        ]);
      });
      return;
    }
    this.panel?.showOffer(won ? tr('pairWon', locale) : tr('pairRest', locale), won ? tr('pairWonNote', locale) : tr('pairRestNote', locale), [
      { label: tr('pairAgain', locale), onPick: () => this.restartSame() },
      { label: tr('pairHome', locale), onPick: () => this.scene.start('home') },
    ]);
  }

  /** Otra vez con el mismo compañero (y su dominio de ahora). */
  private restartSame(): void {
    const partner = this.partner;
    if (partner?.kind === 'saved') this.partner = { kind: 'saved', saved: loadPairProfiles().find((p) => p.id === partner.saved.id) ?? partner.saved };
    this.progress = loadProgress();
    this.children.removeAll(true);
    this.backdrop = undefined;
    this.platforms = [];
    this.startDuel();
  }

  /** «Parar» en cualquier momento: no se pierde nada (el dominio ya se ha guardado en cada respuesta). */
  private stop(): void {
    if (this.partner?.kind === 'class') {
      this.panel?.showOffer(tr('pairStop', this.locale), tr('pairClassSaving', this.locale), []);
      void this.closePartner().then((r) => {
        this.scene.start('home');
        // Sin culpas: solo que una parte no llegó.
        if (r && r.lost > 0) window.setTimeout(() => banner(tr('pairClassLost', this.locale), 'info', 3600), 700);
      });
      return;
    }
    this.scene.start('home');
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = className;
  e.textContent = text;
  return e;
}

function button(text: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = text;
  b.addEventListener('click', () => {
    sfx('tap');
    onClick();
  });
  return b;
}
