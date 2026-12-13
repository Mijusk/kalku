import { createRng, currentSkill, type MasteryProfile, type SkillId, type Slot } from '@kalku/exercises';
import {
  BASE_KIT,
  companionStrike,
  companionStrikeDue,
  companionStrikes,
  type GrowthStage,
  canIdle,
  canRescue,
  cardEffect,
  chainCuts,
  chainLinks,
  chargeMeter,
  creatureAction,
  dealCards,
  DUEL,
  duelButtons,
  EMPTY_METER,
  gestureGain,
  guardableOperators,
  healHeart,
  healSaved,
  idleAfter,
  levelUpHeal,
  linkDamage,
  meterFull,
  nextIntent,
  nextPhaseWildcards,
  rescuableDamage,
  spendMeter,
  spendWildcard,
  startHearts,
  startWildcards,
  takeHit,
  weakOperator,
  wildcardsLeft,
  type Card,
  type CreatureDefinition,
  type DuelButton,
  type DuelKit,
  type ExamAnswer,
  type Intent,
  type IntentId,
  type MeterState,
  type Parry,
  type WildcardBattle,
  afterHeartsLost,
  afterParry,
  buttonHeal,
  cardBonus,
  chainStun,
  chalkBonus,
  dropLinks,
  drumBeats,
  endBattleGear,
  endTurnGear,
  gearBounce,
  gearLinkDamage,
  gearParry,
  kitWithGear,
  knotRefund,
  meterSize,
  nextPhaseGadgets,
  NO_GEAR,
  parryGain,
  rescueGain,
  rescueRatio,
  shieldTwist,
  startGadgetBattle,
  useShare,
  withSpecial,
  writeChalk,
  type ChainLink,
  type DuelGear,
  type GadgetBattle,
  afterFree,
  afterQuestion,
  GUARDIAN_ROUND_START,
  guardianStep,
  maniaHit,
  nextGuardianPhase,
  questionParry,
} from '../src/index.js';

/**
 * Jugador simulado del duelo de tres gestos, que juega como la escena:
 * - `careless` (descuidado): va a lo loco, la carta que más pega y nunca para.
 * - `careful` (cuidadoso): lee a la criatura y para cada golpe anunciado.
 * - `weakChaser`: persigue la debilidad (la carta que más pega, débil antes que
 *   nada) y solo para el golpe fuerte.
 * Todos sueltan la Cadena en cuanto pueden y rescatan cuando se puede.
 *
 * Ayudas (10 dic 2026, #220): dos intentos gratis (el segundo con pista) y,
 * si no sale, llama a Uni mientras le queden comodines (con Uni sale con
 * probabilidad `uniSuccess`, 1 si no se dice). Sin comodines, el turno acaba
 * sin efecto. El modelo no sabe que la pista ayuda al segundo intento: los
 * números de los niños flojos son prudentes.
 *
 * Juega como el juego: los corazones solo se pierden por no parar el golpe
 * anunciado (no resolver ni con Uni nunca quita, Luis 10 dic) y el golpe
 * fuerte quita `smash` (el del Guardián sale de `guardianSmash`).
 */
export type Policy = 'careless' | 'careful' | 'weakChaser';

export interface SimOptions {
  band: 'young' | 'older';
  profile: MasteryProfile;
  seed: number;
  /** Probabilidad de acertar cada intento. */
  accuracy: number;
  policy: Policy;
  /** Una criatura (se puede rescatar) o un jefe: fases y vida de cada una. */
  creature?: CreatureDefinition;
  boss?: { phases: number; phaseHp: number; friend?: number };
  /** Corazones al empezar (sin dato, llenos). */
  hearts?: number;
  /** Corazones de más por los trocitos de las salas (0 a 2). */
  extraHearts?: number;
  meter?: MeterState;
  kit?: DuelKit;
  /** Preguntas de la prueba (habilidad obligada, una por turno). */
  queue?: readonly SkillId[];
  /** Qué combate es, para los comodines (sin dato: jefe si hay `boss`, normal si no). */
  battle?: WildcardBattle;
  /** Derrotas con este Guardián (comodines de más en la revancha). */
  losses?: number;
  /** Probabilidad de sacarla con Uni (1 si no se dice). */
  uniSuccess?: number;
  /** Lo que quita el golpe fuerte (el del Guardián, `guardianSmash`; sin dato, `DUEL.hits.smash`). */
  smash?: number;
  /**
   * Subir de nivel (#225): sube cada `every` cuentas resueltas, contando las
   * `before` de combates anteriores, y cura 1 ♥ dentro del tope por combate.
   * En el jefe, el Guardián o una prueba se guarda y se da al acabar, gane o
   * pierda (`levelUpHeal`, `healSaved`). Sin dato, no se sube.
   */
  levelUps?: { every: number; before: number };
  /**
   * Artilugios de la mochila (`duelGear`), jugados con las mismas funciones
   * que la escena: carta especial, tiza, goma, Paraguas, pequeños y combos.
   * Sin dato, ninguno (el combate de siempre).
   */
  gear?: DuelGear;
  /** Pizarra Llena: empieza con la tiza del combate anterior. */
  chalk?: boolean;
  /**
   * El Guardián ataca con su prueba (#217, `guardianDuel.ts`): con `queue`,
   * preguntas con nota y turnos libres, y las fases atadas a las preguntas.
   * Sin dato, la prueba va como en el jefe de región (cada gesto es la pregunta).
   */
  guardian?: boolean;
  /** Manías (#216): la criatura hace la suya (como en el juego). Sin dato, sí si es una criatura sin prueba. */
  mania?: boolean;
  /**
   * Forma del compañero (#177): en los combates normales pega a la 3.ª y la
   * 6.ª cuenta resuelta (`companionStrikeDue`, `companionStrike`), como la
   * escena. En el jefe, el Guardián y las pruebas no hace nada. Sin dato, sin compañero.
   */
  companion?: GrowthStage;
}

export interface SimResult {
  won: boolean;
  rescued: boolean;
  turns: number;
  /** Ejercicios hechos (sin el del rescate), por de qué eran. */
  slots: Slot[];
  hearts: number;
  meter: MeterState;
  healed: number;
  answers: ExamAnswer[];
  chains: number;
  /** Lo que hizo la criatura cada turno (para comprobar los topes). */
  intents: IntentId[];
  /** Comodines gastados en el combate. */
  wildcardsUsed: number;
  /** Cuentas que se quedaron sin resolver (Uni enseñó cómo se hacía). */
  unsolved: number;
  /** Cuentas resueltas (para contar cuándo se sube de nivel). */
  solved: number;
  /** Daño que han sumado los artilugios (tiza, Pluma, Tiza de colores, Remache…), para medir que no se pasen. */
  gadgetDamage: number;
  /** Todo el daño hecho a la criatura. */
  damage: number;
  /** Lo que llevaban los artilugios al acabar (combos que han salido, Trazo…). */
  gadgets: GadgetBattle;
  /** Turnos en que la criatura no ha actuado (descansar o aturdida), seguidos como mucho. */
  maxIdle: number;
  /** Todas las cuentas del combate: gestos, eslabones, manías y rescate. */
  exercises: number;
  /** Manías que ha hecho la criatura y las que se han pillado. */
  manias: number;
  maniasCaught: number;
  /** Lo que ha quitado el compañero (#177). */
  companionDamage: number;
}

export function simulate(o: SimOptions): SimResult {
  const rng = createRng(o.seed);
  const gear = o.gear ?? NO_GEAR;
  const kit = kitWithGear(o.kit ?? BASE_KIT, gear);
  let g = startGadgetBattle(gear, { chalk: o.chalk === true });
  let gadgetDamage = 0;
  let damage = 0;
  let maxIdle = 0;
  const weakTo = o.creature && !o.boss ? weakOperator(o.creature) : undefined;
  const phases = o.boss?.phases ?? 1;
  let hearts = startHearts(o.band, o.hearts, o.extraHearts ?? 0);
  let meter = o.meter ?? EMPTY_METER;
  let healed = 0;
  let chains = 0;
  const slots: Slot[] = [];
  const answers: ExamAnswer[] = [];
  const intents: IntentId[] = [];
  let asked = 0;
  let turns = 0;
  const battle: WildcardBattle = o.battle ?? (o.boss ? 'boss' : 'normal');
  let wildcards = startWildcards({ band: o.band, battle, losses: o.losses ?? 0 });
  let wildcardsUsed = 0;
  let unsolved = 0;
  let solved = 0;
  /** Corazones guardados al subir de nivel en el jefe, el Guardián o una prueba: se dan al acabar. */
  let saved = 0;
  /** La pregunta de este turno es de una prueba (con nota o de clase). */
  let examTurn = false;
  const end = (won: boolean, rescued = false): SimResult => {
    hearts = healSaved(hearts, saved).state;
    const after = endBattleGear(g, gear, { won, lostHeart: lostHeart });
    meter = chargeMeter(meter, o.band, after.meterGain, kit);
    return { won, rescued, turns, slots, hearts: hearts.hearts, meter, healed, answers, chains, intents, wildcardsUsed, unsolved, solved, gadgetDamage, damage, gadgets: g, maxIdle, exercises: slots.length + exercises, manias, maniasCaught, companionDamage };
  };
  /** El compañero (#177): solo en combates normales, sin prueba. */
  const buddy = o.companion !== undefined && !o.boss && !o.guardian && o.queue === undefined && companionStrikes('wild') ? o.companion : undefined;
  let strikes = 0;
  let companionDamage = 0;
  let lostHeart = false;
  /** Manías y rescates (las demás cuentas se cuentan en `slots`). */
  let exercises = 0;
  let manias = 0;
  let maniasCaught = 0;
  const maniaOn = o.mania ?? (o.creature !== undefined && !o.boss && o.queue === undefined);
  let round = GUARDIAN_ROUND_START;
  /** Un corazón recuperado, como mucho uno por combate (`healHeart`). */
  function heal(): void {
    const h = healHeart(hearts, healed);
    hearts = h.state;
    healed += h.healed;
  }

  /** Una cuenta resuelta: si toca subir de nivel, cura 1 ♥ (con el tope por combate). */
  function solve(): void {
    solved += 1;
    const lv = o.levelUps;
    if (!lv || (lv.before + solved) % lv.every !== 0) return;
    const h = levelUpHeal(hearts, healed, { boss: o.boss !== undefined, exam: o.queue !== undefined });
    hearts = h.state;
    healed += h.healed;
    saved += h.saved;
  }

  /** Sin resolver ni con Uni: Uni enseña cómo se hace y no se pierde nada (10 dic, Luis). */
  function miss(): void {
    unsolved += 1;
  }

  /** Una cuenta: dos intentos gratis y, si no sale, Uni mientras queden comodines. */
  function tries(uni = true): { firstTry: boolean; solved: boolean; helped: boolean } {
    for (let i = 0; i < DUEL.freeTries; i += 1) {
      if (rng.chance(o.accuracy)) {
        solve();
        return { firstTry: i === 0, solved: true, helped: i > 0 };
      }
    }
    if (uni && wildcardsLeft(wildcards) > 0) {
      wildcards = spendWildcard(wildcards);
      wildcardsUsed += 1;
      const ok = rng.chance(o.uniSuccess ?? 1);
      if (ok) solve();
      else miss();
      return { firstTry: false, solved: ok, helped: true };
    }
    miss();
    return { firstTry: false, solved: false, helped: true };
  }

  for (let phase = 0; phase < phases; phase += 1) {
    const maxHp = o.boss ? o.boss.phaseHp : (o.creature?.hp ?? 40);
    let hp = maxHp - (o.boss && phase > 0 ? (o.boss.friend ?? 0) : 0);
    if (phase > 0) {
      wildcards = nextPhaseWildcards(wildcards, o.band, battle);
      g = nextPhaseGadgets(g);
    }
    let previous: IntentId | undefined;
    let idle = 0;
    let stunned = false;
    let stunLeft = 0;
    let restNext = false;
    let gomaFresh = false;
    /** Le quita vida: `base` del gesto y `extra` de los artilugios (el rescate deja la criatura con algo de vida). */
    const hurt = (base: number, extra = 0): void => {
      const before = hp;
      hp -= o.boss ? base + extra : rescuableDamage(hp, maxHp, base + extra);
      damage += before - hp;
      gadgetDamage += Math.min(extra, before - hp);
    };
    /** Una serie de cuentas seguidas (Cadena o tambor): pega cada una con la tiza; dice si todas salieron a la primera. */
    const playLinks = (links: readonly ChainLink[]): boolean => {
      let allFirst = true;
      for (const link of links) {
        if (hp <= 0) return false;
        const r = tries();
        if (!r.firstTry) allFirst = false;
        slots.push(link.slot);
        // Con el Cubo de Remo, con ayuda pega entero: lo de más cuenta como de los artilugios.
        const plain = linkDamage(link, r);
        const base = gearLinkDamage(link, r, gear);
        const chalk = chalkBonus(g, gear, { damage: base });
        g = chalk.state;
        hurt(plain, base - plain + chalk.bonus);
      }
      return allFirst;
    };
    /**
     * Un turno de los de siempre (en el Guardián, un turno libre): la criatura
     * anuncia, el niño hace un gesto y la criatura hace lo anunciado. Devuelve
     * `rescued` o `lost` si el combate acaba, `on` si sigue.
     */
    const playTurn = (turn: number, forced: SkillId | undefined): 'on' | 'rescued' | 'lost' => {
      examTurn = forced !== undefined;
      const guardable = guardableOperators(o.profile, forced);
      let intent: Intent = nextIntent(
        { band: o.band, who: o.guardian ? 'guardian' : o.boss ? 'boss' : (o.creature?.family ?? 'sumus'), previous, turn, phase, tutorial: false, guardable, weakTo, idle, stunned, mania: maniaOn && !forced },
        rng,
      );
      // Borrón y Cuenta Nueva: la goma le ha borrado el plan y descansa (dentro del tope de turnos sin actuar).
      if (restNext && !stunned && canIdle(idle)) intent = { id: 'rest' };
      restNext = false;
      intents.push(intent.id);
      const dealt = withSpecial(dealCards(o.profile, rng, forced ? { forced } : {}), { gear, state: g, turn, forced: forced !== undefined, profile: o.profile, rng });
      g = dealt.state;
      const cards = dealt.cards;
      const rescue = !o.boss && o.creature !== undefined && canRescue(o.creature, hp, maxHp, rescueRatio(gear));
      const buttons = duelButtons({ band: o.band, cards: cards.length, chainReady: !forced && meterFull(meter, o.band), rescue, mania: intent.id === 'mania' });
      const ctx = { weakTo, intent: intent.id, guard: intent.guard };
      const visible = cards.filter((_, i) => buttons.includes(`card${i}` as DuelButton));
      const best = [...visible].sort((a, b) => score(b) - score(a))[0] as Card;
      function score(c: Card): number {
        const e = cardEffect(c, ctx, kit);
        return e.damage + (o.policy === 'weakChaser' && e.weak ? 100 : 0);
      }

      let parry: Parry | undefined;
      let cut = false;
      const gomaWasArmed = g.goma === 'armed';
      // Su manía es su golpe de este turno: el cuidadoso la pilla siempre; quien persigue la debilidad, si su
      // mejor carta no le pega más; el descuidado ataca y se lleva el golpe.
      const catchMania = buttons.includes('mania') && (o.policy === 'careful' || (o.policy === 'weakChaser' && !cardEffect(best, ctx, kit).weak));
      if (intent.id === 'mania') manias += 1;
      if (buttons.includes('rescue')) {
        exercises += 1;
        if (tries().solved) {
          // Rescatar da un corazón (como mucho uno recuperado por combate) y, con el Lazo de Olivia, una casilla.
          heal();
          meter = chargeMeter(meter, o.band, rescueGain(gear), kit);
          return 'rescued';
        }
      } else if (catchMania) {
        // `DUEL.mania.tries` intentos, cada fallo con pista y sin Uni. Si sale, la para, pega y, a la primera, carga.
        exercises += 1;
        let firstTry = false;
        let ok = false;
        for (let i = 0; i < DUEL.mania.tries && !ok; i += 1) {
          ok = rng.chance(o.accuracy);
          firstTry = ok && i === 0;
        }
        if (ok) {
          maniasCaught += 1;
          parry = { kind: 'blue', firstTry };
        }
        hurt(maniaHit({ solved: ok }));
        meter = chargeMeter(meter, o.band, gestureGain({ gesture: 'mania', slot: 'current', firstTry }, kit), kit);
      } else if (buttons.includes('chain')) {
        chains += 1;
        const drops = dropLinks(g, o.profile, rng);
        g = drops.state;
        const links = [...chainLinks(o.profile, rng, kit), ...drops.links];
        meter = spendMeter(meter, o.band);
        const refund = knotRefund(gear, intent.id);
        if (refund > 0) meter = { ...meter, sparks: Math.max(meter.sparks, Math.min(Math.floor(meterSize(o.band) / 2), meter.sparks + refund)) };
        playLinks(links);
        cut = chainCuts(intent.id);
        stunLeft = chainStun(gear);
      } else {
        const wantsShield = !buttons.includes('shield') ? false : o.policy === 'careful' ? DUEL.hits[intent.id] > 0 : o.policy === 'weakChaser' ? intent.id === 'smash' : false;
        // Con la goma lista, el cuidadoso y el que persigue la debilidad paran siempre (recuperan el corazón).
        const goma = gomaWasArmed && o.policy !== 'careless' && buttons.includes('shield');
        if (wantsShield || goma) {
          const twist = shieldTwist(g, gear, o.profile);
          if (!forced && twist.twist === 'share') g = useShare(g);
          const r = tries();
          slots.push(forced || !twist.skill || twist.skill === currentSkill(o.profile) ? 'current' : 'review');
          if (forced) {
            answers.push({ skill: forced, firstTry: r.firstTry });
            asked += 1;
          }
          // Para si sale, aunque sea con pista o escribiendo (entonces sin rebote ni cura).
          if (r.solved) {
            parry = gearParry({ kind: kit.shield, firstTry: r.firstTry }, gear, { tries: r.firstTry ? 0 : 1, chose: false });
            const wasFull = meterFull(meter, o.band);
            const gain = parryGain(g, gear, { firstTry: r.firstTry, base: gestureGain({ gesture: 'shield', slot: 'current', firstTry: r.firstTry }, kit) });
            const after = afterParry(g, gear, { firstTry: r.firstTry, meterFull: wasFull });
            g = after.state;
            if (after.gomaHeal) heal();
            if (after.restNext) restNext = true;
            meter = chargeMeter(meter, o.band, gain, kit);
          }
        } else if (best.special === 'drum') {
          // 🥁 Tres cuentas de la misma tabla; llena una casilla si las tres salen a la primera.
          if (playLinks(drumBeats(best, gear))) meter = chargeMeter(meter, o.band, 1, kit);
        } else {
          const r = tries();
          slots.push(best.slot);
          if (forced) {
            answers.push({ skill: forced, firstTry: r.firstTry });
            asked += 1;
          }
          if (r.solved) {
            const dmg = cardEffect(best, ctx, kit).damage;
            const bonus = cardBonus(g, gear, { firstTry: r.firstTry, star: best.slot === 'challenge' && kit.starCard, damage: dmg });
            const chalk = chalkBonus(bonus.state, gear, { damage: dmg });
            g = best.special === 'chalk' ? writeChalk(chalk.state) : chalk.state;
            hurt(dmg, bonus.bonus + chalk.bonus);
          } else g = cardBonus(g, gear, { firstTry: false, star: false, damage: 0 }).state;
          meter = chargeMeter(meter, o.band, gestureGain({ gesture: 'card', slot: best.slot, firstTry: r.firstTry }, kit), kit);
        }
      }
      if (hp <= 0) return 'on';
      // El compañero echa una mano tras el gesto del niño, antes de que actúe la criatura. Nunca remata.
      if (buddy !== undefined && companionStrikeDue(solved, strikes)) {
        const d = companionStrike(buddy, hp);
        hp -= d;
        damage += d;
        companionDamage += d;
        strikes += 1;
      }
      const raw = creatureAction(intent.id, parry, cut, o.smash);
      const bounced = gearBounce(raw, g, gear);
      g = bounced.state;
      hurt(raw.bounce, bounced.bounce - raw.bounce);
      const button = buttonHeal(gear, { hearts: hearts.hearts, firstTry: parry?.firstTry === true, blocked: raw.blocked });
      const heartsBefore = hearts.hearts;
      if (raw.hearts > 0) hearts = takeHit(hearts, raw.hearts).state;
      if (raw.heal > 0 || button) heal();
      if (hearts.hearts < heartsBefore) {
        lostHeart = true;
        const next = afterHeartsLost(g, gear, heartsBefore - hearts.hearts);
        if (next.goma === 'armed' && g.goma !== 'armed') gomaFresh = true;
        g = next;
      }
      if (hp <= 0) return 'on';
      if (hearts.hearts <= 0) return 'lost';
      // La goma solo dura el turno siguiente al golpe.
      if (gomaFresh) gomaFresh = false;
      else g = endTurnGear(g, true);
      idle = idleAfter(idle, intent.id);
      maxIdle = Math.max(maxIdle, idle);
      stunned = stunLeft > 0 && canIdle(idle);
      stunLeft = stunned ? stunLeft - 1 : 0;
      previous = cut && chainCuts(intent.id) ? 'stun' : intent.id;
      return 'on';
    };
    if (o.guardian && o.queue) {
      // El Guardián ataca con su prueba (#217): pregunta (con nota) y turno libre, con las fases atadas a las preguntas.
      const queue = o.queue;
      let free = 0;
      for (;;) {
        const step = guardianStep(round, { band: o.band, hp, questions: queue.length, phases });
        if (step === 'phaseDone') break;
        turns += 1;
        if (turns > 300) return end(false);
        if (step === 'question' || step === 'finisher') {
          const skill = queue[round.asked] as SkillId;
          examTurn = true;
          // En la pregunta del Guardián no sale Uni (no gasta comodines): tras dos fallos, «ver cómo se hace».
          const r = tries(false);
          slots.push('current');
          answers.push({ skill, firstTry: r.firstTry });
          asked += 1;
          round = afterQuestion(round);
          if (step === 'question') hurt(questionParry(r).bounce);
          continue;
        }
        const out = playTurn(free, undefined);
        free += 1;
        round = afterFree(round);
        if (out === 'lost') return end(false);
      }
      round = nextGuardianPhase(round);
      continue;
    }
    for (let turn = 0; hp > 0; turn += 1) {
      turns += 1;
      if (turns > 300) return end(false);
      const out = playTurn(turn, o.queue?.[asked]);
      if (out === 'rescued') return end(true, true);
      if (out === 'lost') return end(false);
    }
  }
  return end(true);
}
