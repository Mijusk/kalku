import { createRng, type MasteryProfile, type SkillId, type Slot } from '@kalku/exercises';
import {
  BASE_KIT,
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
  turnHeartLoss,
  unsolvedHearts,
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
 * Juega el jefe y el Guardián como el juego (acta del Guardián, 10 dic): no
 * resolver ni con Uni quita lo que diga `unsolvedHearts`, la misma función que
 * usa la escena (nunca en el jefe ni el Guardián, ni en las preguntas de una
 * prueba de clase), y el golpe fuerte quita `smash` (el del Guardián sale de
 * `guardianSmash`).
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
}

export function simulate(o: SimOptions): SimResult {
  const rng = createRng(o.seed);
  const kit = o.kit ?? BASE_KIT;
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
  /** Corazones por cuentas sin resolver en este turno, que se cobran al actuar la criatura. */
  let pendingUnsolved = 0;
  const end = (won: boolean, rescued = false): SimResult => {
    hearts = healSaved(hearts, saved).state;
    return { won, rescued, turns, slots, hearts: hearts.hearts, meter, healed, answers, chains, intents, wildcardsUsed, unsolved, solved };
  };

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

  /** Sin resolver ni con Uni: lo que diga `unsolvedHearts`, como en el juego (10 dic, Luis; acta del Guardián). */
  function miss(): void {
    unsolved += 1;
    // Se cobra en el turno de la criatura y nunca junto a su golpe (`turnHeartLoss`).
    pendingUnsolved = Math.max(pendingUnsolved, unsolvedHearts({ boss: o.boss !== undefined, exam: examTurn }));
  }

  /** Una cuenta: dos intentos gratis y, si no sale, Uni mientras queden comodines. */
  function tries(): { firstTry: boolean; solved: boolean; helped: boolean } {
    for (let i = 0; i < DUEL.freeTries; i += 1) {
      if (rng.chance(o.accuracy)) {
        solve();
        return { firstTry: i === 0, solved: true, helped: i > 0 };
      }
    }
    if (wildcardsLeft(wildcards) > 0) {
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
    if (phase > 0) wildcards = nextPhaseWildcards(wildcards, o.band, battle);
    let previous: IntentId | undefined;
    let idle = 0;
    let stunned = false;
    for (let turn = 0; hp > 0; turn += 1) {
      turns += 1;
      if (turns > 300) return end(false);
      const forced = o.queue?.[asked];
      examTurn = forced !== undefined;
      const guardable = guardableOperators(o.profile, forced);
      const intent: Intent = nextIntent(
        { band: o.band, who: o.boss ? 'boss' : (o.creature?.family ?? 'sumus'), previous, turn, phase, tutorial: false, guardable, weakTo, idle, stunned },
        rng,
      );
      intents.push(intent.id);
      const cards = dealCards(o.profile, rng, forced ? { forced } : {});
      const rescue = !o.boss && o.creature !== undefined && canRescue(o.creature, hp, maxHp);
      const buttons = duelButtons({ band: o.band, cards: cards.length, chainReady: !forced && meterFull(meter, o.band), rescue });
      const ctx = { weakTo, intent: intent.id, guard: intent.guard };
      const visible = cards.filter((_, i) => buttons.includes(`card${i}` as DuelButton));
      const best = [...visible].sort((a, b) => score(b) - score(a))[0] as Card;
      function score(c: Card): number {
        const e = cardEffect(c, ctx, kit);
        return e.damage + (o.policy === 'weakChaser' && e.weak ? 100 : 0);
      }

      let parry: Parry | undefined;
      let cut = false;
      let usedChain = false;
      if (buttons.includes('rescue')) {
        if (tries().solved) {
          // Rescatar da un corazón (como mucho uno recuperado por combate).
          const h = healHeart(hearts, healed);
          hearts = h.state;
          healed += h.healed;
          return end(true, true);
        }
      } else if (buttons.includes('chain')) {
        usedChain = true;
        chains += 1;
        for (const link of chainLinks(o.profile, rng, kit)) {
          const r = tries();
          slots.push(link.slot);
          hp -= o.boss ? linkDamage(link, r) : rescuableDamage(hp, maxHp, linkDamage(link, r));
        }
        meter = spendMeter(meter, o.band);
        cut = chainCuts(intent.id);
      } else {
        const wantsShield = o.policy === 'careful' ? DUEL.hits[intent.id] > 0 : o.policy === 'weakChaser' ? intent.id === 'smash' : false;
        if (wantsShield) {
          const r = tries();
          slots.push('current');
          if (forced) {
            answers.push({ skill: forced, firstTry: r.firstTry });
            asked += 1;
          }
          // Para si sale, aunque sea con pista o escribiendo (entonces sin rebote ni cura).
          if (r.solved) parry = { kind: kit.shield, firstTry: r.firstTry };
          meter = chargeMeter(meter, o.band, gestureGain({ gesture: 'shield', slot: 'current', firstTry: r.firstTry }, kit), kit);
        } else {
          const r = tries();
          slots.push(best.slot);
          if (forced) {
            answers.push({ skill: forced, firstTry: r.firstTry });
            asked += 1;
          }
          if (r.solved) {
            const dmg = cardEffect(best, ctx, kit).damage;
            hp -= o.boss ? dmg : rescuableDamage(hp, maxHp, dmg);
          }
          meter = chargeMeter(meter, o.band, gestureGain({ gesture: 'card', slot: best.slot, firstTry: r.firstTry }, kit), kit);
        }
      }
      const unsolvedLoss = pendingUnsolved;
      pendingUnsolved = 0;
      if (hp <= 0) break;
      const act = creatureAction(intent.id, parry, cut, o.smash);
      hp -= o.boss ? act.bounce : rescuableDamage(hp, maxHp, act.bounce);
      const lost = turnHeartLoss(act.hearts, unsolvedLoss);
      if (lost > 0) hearts = takeHit(act.hearts > 0 ? hearts : { ...hearts, shield: false }, lost).state;
      if (act.heal > 0) {
        const h = healHeart(hearts, healed);
        hearts = h.state;
        healed += h.healed;
      }
      if (hp <= 0) break;
      if (hearts.hearts <= 0) return end(false);
      idle = idleAfter(idle, intent.id);
      stunned = usedChain && canIdle(idle);
      previous = cut && chainCuts(intent.id) ? 'stun' : intent.id;
    }
  }
  return end(true);
}
