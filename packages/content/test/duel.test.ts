import { describe, expect, it } from 'vitest';
import { createProfile, createRng, currentSkill, generateExercise, nextPlacementSkill, placementLengthFor, placementStartFor, recordPlacement, SKILLS, startPlacement, type MasteryProfile, type SkillId, type Slot } from '@kalku/exercises';
import {
  BASE_KIT,
  canIdle,
  cardEffect,
  cardExercise,
  challengeDamage,
  KNOWLEDGE,
  chainCuts,
  chainLinks,
  chargeMeter,
  creatureAction,
  CREATURES,
  dealCards,
  DUEL,
  duelButtons,
  EMPTY_METER,
  FAMILIES,
  firstHitScene,
  getCreature,
  sceneLines,
  makeCard,
  weakOperator,
  gestureGain,
  guardableOperators,
  helpState,
  HEARTS,
  healHeart,
  idleAfter,
  linkDamage,
  meterFull,
  meterSize,
  nextIntent,
  nextPhaseWildcards,
  parseMeter,
  rematchExtra,
  rescuableDamage,
  shieldChoices,
  spendMeter,
  spendWildcard,
  startHearts,
  startWildcards,
  UNI_ANSWER,
  WEAKNESS_MULTIPLIER,
  wildcardsLeft,
  type Intent,
  type IntentContext,
  type DuelKit,
  type IntentId,
} from '../src/index.js';
import { simulate, type Policy } from './duelSim.js';

/** Perfil que domina todas las habilidades hasta `upTo` (sin incluirla): esa es la de ahora. */
function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

const BEGINNER = createProfile();
const AT_CARRY = profileAt('add-within-20-carry');
const AT_TABLES = profileAt('mult-6-7');
const AT_DIVISION = profileAt('div-tables');

const base: IntentContext = { band: 'older', who: 'sumus', previous: 'attack', turn: 0, phase: 0, tutorial: false, guardable: ['+', '-'], weakTo: '-' };

/** Muchos turnos seguidos de una criatura, como en un combate largo. */
function run(ctx: Partial<IntentContext>, turns = 2000, seed = 7): Intent[] {
  const rng = createRng(seed);
  const out: Intent[] = [];
  let previous: IntentId | undefined = ctx.previous;
  for (let turn = 0; turn < turns; turn += 1) {
    const intent = nextIntent({ ...base, ...ctx, previous, turn }, rng);
    out.push(intent);
    previous = intent.id;
  }
  return out;
}

/** Criaturas que puede encontrarse un niño (los jefes van aparte). */
// Las del mapa: sin jefes ni el visitante Brinco, con el que no se combate (#180).
const WILD = CREATURES.filter((c) => c.boss !== true && c.visitor !== true);

const cases = [
  { band: 'young' as const, profile: BEGINNER },
  { band: 'young' as const, profile: AT_CARRY },
  { band: 'older' as const, profile: AT_CARRY },
  { band: 'older' as const, profile: AT_TABLES },
  { band: 'older' as const, profile: AT_DIVISION },
];

describe('duelo de tres gestos: las cartas', () => {
  it('lo que aprende pega 10, un repaso 8 y un reto 14; la debilidad ×1,5 y la pista no quita nada', () => {
    expect(WEAKNESS_MULTIPLIER).toBe(1.5);
    const ctx = { weakTo: '-' as const, intent: 'attack' as const, guard: undefined };
    expect(cardEffect({ slot: 'current', operator: '+' }, ctx)).toEqual({ damage: 10, guarded: false, weak: false });
    expect(cardEffect({ slot: 'review', operator: '+' }, ctx).damage).toBe(8);
    expect(cardEffect({ slot: 'challenge', operator: '+' }, ctx).damage).toBe(14);
    expect(cardEffect({ slot: 'current', operator: '-' }, ctx)).toEqual({ damage: 15, guarded: false, weak: true });
    expect(cardEffect({ slot: 'review', operator: '-' }, ctx).damage).toBe(12);
    expect(cardEffect({ slot: 'challenge', operator: '-' }, ctx).damage).toBe(21);
    // Se protege de las restas: esa carta no le hace nada (y no cuenta como debilidad).
    expect(cardEffect({ slot: 'review', operator: '-' }, { ...ctx, intent: 'guard', guard: '-' })).toEqual({ damage: 0, guarded: true, weak: false });
    // El reto siempre pega más que un repaso, aunque el repaso sea su debilidad (sin debilidad, también más que lo de ahora).
    expect(DUEL.damage.challenge).toBeGreaterThan(DUEL.damage.review * WEAKNESS_MULTIPLIER);
    expect(DUEL.damage.challenge).toBeGreaterThan(DUEL.damage.current);
    // La pista no entra en la cuenta: `cardEffect` ni siquiera la recibe.
    expect(cardEffect.length).toBe(2);
  });

  it('💎 Saber sube solo el reto: 14, 16, 18 o 20, siempre más que un repaso con la debilidad (#223)', () => {
    const ctx = { weakTo: '-' as const, intent: 'attack' as const, guard: undefined };
    for (const [knowledge, hit] of [[0, 14], [3, 14], [4, 16], [9, 16], [10, 18], [15, 18], [16, 20], [25, 20]] as const) {
      const kit = { ...BASE_KIT, challenge: challengeDamage(knowledge) };
      expect(cardEffect({ slot: 'challenge', operator: '+' }, ctx, kit).damage, `${knowledge}`).toBe(hit);
      expect(hit).toBeGreaterThan(DUEL.damage.review * WEAKNESS_MULTIPLIER);
      // Lo demás no cambia.
      expect(cardEffect({ slot: 'current', operator: '+' }, ctx, kit).damage).toBe(10);
      expect(cardEffect({ slot: 'review', operator: '-' }, ctx, kit).damage).toBe(12);
      expect(chainLinks(AT_TABLES, createRng(5), kit).map((l) => l.damage)).toEqual([6, 8, 16]);
    }
  });

  it('dos cartas: la primera siempre de lo que aprende y la segunda de la mezcla 60/25/15', () => {
    const rng = createRng(11);
    const count: Record<Slot, number> = { current: 0, review: 0, challenge: 0 };
    let sameFormat = 0;
    const deals = 6000;
    for (let i = 0; i < deals; i += 1) {
      const cards = dealCards(AT_TABLES, rng);
      expect(cards).toHaveLength(2);
      const [first, second] = cards as [(typeof cards)[0], (typeof cards)[0]];
      expect(first).toMatchObject({ skill: currentSkill(AT_TABLES), slot: 'current', icon: 'mult' });
      count[second.slot] += 1;
      if (second.slot === 'current' && second.format === first.format) sameFormat += 1;
      // Cada carta trae su semilla: el servidor regenera la misma cuenta.
      expect(cardExercise(second)).toMatchObject({ a: generateExercise(second.skill, createRng(second.seed)).a, format: second.format });
    }
    expect(count.current / deals).toBeCloseTo(0.6, 1);
    expect(count.review / deals).toBeCloseTo(0.25, 1);
    expect(count.challenge / deals).toBeCloseTo(0.15, 1);
    // Si las dos son de lo que aprende, una pide el resultado y otra el número que falta.
    expect(sameFormat).toBe(0);
  });

  it('con habilidad obligada (pruebas con nota, rato de clase) hay una sola carta, de esa habilidad', () => {
    const cards = dealCards(AT_TABLES, createRng(3), { forced: 'sub-within-20-borrow' });
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ skill: 'sub-within-20-borrow', slot: 'current', icon: 'sub' });
    expect(guardableOperators(AT_TABLES, 'sub-within-20-borrow')).toEqual([]);
  });

  it('se reparte igual con la misma semilla', () => {
    expect(dealCards(AT_DIVISION, createRng(5))).toEqual(dealCards(AT_DIVISION, createRng(5)));
  });

  it('se protege de lo que ya domina, nunca de lo que aprende', () => {
    expect(guardableOperators(AT_TABLES).sort()).toEqual(['+', '-']);
    expect(guardableOperators(BEGINNER)).toEqual([]);
  });

  it('un golpe nunca se salta el momento de rescatar: la deja con 1 de vida', () => {
    expect(rescuableDamage(30, 30, 10)).toBe(10);
    expect(rescuableDamage(10, 30, 10)).toBe(9);
    expect(rescuableDamage(20, 20, 20)).toBe(19);
    expect(rescuableDamage(5, 20, 10)).toBe(5);
    expect(rescuableDamage(0, 20, 10)).toBe(0);
  });
});

describe('el primer golpe del primer combate: Uni no habla de una carta que no está (25 dic 2026)', () => {
  // El primer combate es siempre contra un Sumus Brote, que ataca y descansa por turnos.
  const weakTo = weakOperator(getCreature('sumus-brote'));
  // Las tres cuentas de Tecla, acertadas o no: de ahí sale la primera carta (la escalera de nivel sigue en ella).
  const TECLA = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [(n & 1) > 0, (n & 2) > 0, (n & 4) > 0]);

  /** Como se reparte en ese combate: sin dominio todavía, y en la primera carta, lo que toca en la escalera. */
  const deal = (grade: number, tecla: readonly boolean[], seed: number): ReturnType<typeof dealCards> => {
    const state = tecla.reduce(recordPlacement, startPlacement(placementStartFor(grade), placementLengthFor(grade), tecla.length));
    const ladder = nextPlacementSkill(state);
    const cards = dealCards(createProfile(), createRng(seed));
    return ladder ? [makeCard(ladder, 'current', seed), ...cards.slice(1)] : cards;
  };

  it('de 3.º a 6.º, en los dos idiomas, nombra la carta «Fuerte» si hay una en pantalla y se calla si no', () => {
    for (const grade of [3, 4, 5, 6]) {
      const seen = { strong: 0, none: 0 };
      for (let seed = 0; seed < 800; seed += 1) {
        const cards = deal(grade, TECLA[seed % TECLA.length] ?? [], seed);
        for (const intent of ['attack', 'rest'] as const) {
          const ctx = { weakTo, intent, guard: undefined };
          const strong = cards.some((card) => cardEffect(card, ctx).weak);
          const said = sceneLines(firstHitScene(cards, ctx), 'older');
          expect(said.some((l) => l.text.es.includes('«Fuerte»')), `${grade}.º, semilla ${seed}, es`).toBe(strong);
          expect(said.some((l) => l.text.ca.includes('«Forta»')), `${grade}.º, semilla ${seed}, ca`).toBe(strong);
          seen[strong ? 'strong' : 'none'] += 1;
        }
      }
      // Los dos casos salen de verdad en el reparto: la prueba no se queda vacía.
      expect(seen.strong, `${grade}.º`).toBeGreaterThan(0);
      expect(seen.none, `${grade}.º`).toBeGreaterThan(0);
    }
  });

  it('siempre cuenta que vuelve el color, haya o no carta «Fuerte»', () => {
    for (const band of ['young', 'older'] as const) {
      for (const id of ['first-battle-hit', 'first-battle-hit-strong'] as const) {
        expect(sceneLines(id, band)[0]?.text.es, `${band} ${id}`).toMatch(/le vuelve el color/i);
        expect(sceneLines(id, band)[0]?.text.ca, `${band} ${id}`).toMatch(/li torna el color/i);
      }
    }
  });
});

describe('duelo de tres gestos: el Escudo', () => {
  it('se elige entre 3: la respuesta y dos parecidas, sin repetir ni negativos', () => {
    const rng = createRng(2);
    for (const answer of [0, 1, 2, 7, 10, 42, 99, 350]) {
      for (let i = 0; i < 50; i += 1) {
        const options = shieldChoices(answer, rng);
        expect(options).toHaveLength(DUEL.shieldChoices);
        expect(options).toContain(answer);
        expect(new Set(options).size).toBe(options.length);
        expect(options.every((n) => n >= 0 && Number.isInteger(n))).toBe(true);
      }
    }
    // La respuesta no sale siempre en el mismo sitio.
    const places = new Set(Array.from({ length: 60 }, () => shieldChoices(12, rng).indexOf(12)));
    expect(places.size).toBe(3);
  });

  it('solo se pierden corazones si ataca y no has parado; el azul no devuelve nada', () => {
    expect(creatureAction('attack', undefined)).toEqual({ hearts: 1, blocked: false, bounce: 0, heal: 0 });
    expect(creatureAction('guard', undefined).hearts).toBe(1);
    expect(creatureAction('smash', undefined).hearts).toBe(2);
    for (const quiet of ['rest', 'charge', 'stun'] as const) expect(creatureAction(quiet, undefined).hearts).toBe(0);
    expect(creatureAction('attack', { kind: 'blue', firstTry: true })).toEqual({ hearts: 0, blocked: true, bounce: 0, heal: 0 });
    expect(creatureAction('smash', { kind: 'blue', firstTry: true })).toEqual({ hearts: 0, blocked: true, bounce: 0, heal: 0 });
    // Luz de faro (Castillo de los Espejos): parar el golpe fuerte deslumbra, aunque no sea a la primera; el golpe normal, no.
    expect(creatureAction('smash', { kind: 'blue', firstTry: false, light: true }).bounce).toBe(DUEL.bounce.light);
    expect(creatureAction('smash', { kind: 'red', firstTry: true, light: true }).bounce).toBe(DUEL.bounce.smash + DUEL.bounce.light);
    expect(creatureAction('attack', { kind: 'blue', firstTry: true, light: true }).bounce).toBe(0);
    // Si no ataca, no hay nada que parar.
    expect(creatureAction('rest', { kind: 'red', firstTry: true }).blocked).toBe(false);
  });

  it('el golpe fuerte puede quitar más en un combate (el del Guardián) y el Escudo lo para entero', () => {
    expect(creatureAction('smash', undefined, false, 4).hearts).toBe(4);
    expect(creatureAction('smash', undefined, false, Number.NaN).hearts).toBe(DUEL.hits.smash);
    expect(creatureAction('smash', undefined, false, 0).hearts).toBe(1);
    expect(creatureAction('smash', { kind: 'red', firstTry: true }, false, 4)).toEqual({ hearts: 0, blocked: true, bounce: DUEL.bounce.smash, heal: 0 });
    // Solo cambia el golpe fuerte: atacar sigue quitando 1.
    expect(creatureAction('attack', undefined, false, 4).hearts).toBe(1);
  });

  it('los corazones solo se pierden por no parar el golpe: no resolver ni con Uni no quita nada (Luis, 10 dic)', () => {
    expect(Object.keys(DUEL)).not.toContain('unsolvedHit');
    // Quien nunca acierta y nunca para: solo pierde lo que quitan los golpes de la criatura.
    for (const { band, profile } of cases) {
      for (const creature of WILD) {
        const r = simulate({ band, creature, profile, seed: 5, accuracy: 0, policy: 'careless', uniSuccess: 0 });
        const blows = r.intents.reduce((sum, i) => sum + DUEL.hits[i], 0);
        const start = startHearts(band).hearts;
        expect(r.unsolved, `${band} ${creature.id}`).toBeGreaterThan(0);
        expect(start - r.hearts, `${band} ${creature.id}`).toBe(Math.min(start, blows));
      }
    }
  });

  it('rescatar o el Escudo dorado curan, como mucho 1 corazón por combate y nunca por encima del máximo', () => {
    expect(HEARTS.healPerBattle).toBe(1);
    const hurt = { ...startHearts('young', 3) };
    const once = healHeart(hurt, 0);
    expect(once).toEqual({ state: { ...hurt, hearts: 4 }, healed: 1 });
    expect(healHeart(once.state, 1)).toEqual({ state: once.state, healed: 0 });
    const full = startHearts('young', undefined);
    expect(healHeart(full, 0).healed).toBe(0);
  });
});

describe('duelo de tres gestos: Chispómetro y Cadena', () => {
  it('3 casillas de 5 a 8 años y 4 de 8 a 12; +1 por gesto a la primera sin pista, y nunca baja', () => {
    expect(meterSize('young')).toBe(3);
    expect(meterSize('older')).toBe(4);
    expect(gestureGain({ gesture: 'card', slot: 'current', firstTry: true }, BASE_KIT)).toBe(1);
    expect(gestureGain({ gesture: 'shield', slot: 'current', firstTry: true }, BASE_KIT)).toBe(1);
    expect(gestureGain({ gesture: 'card', slot: 'challenge', firstTry: true }, BASE_KIT)).toBe(1);
    expect(gestureGain({ gesture: 'card', slot: 'current', firstTry: false }, BASE_KIT)).toBe(0);
    expect(gestureGain({ gesture: 'chain', slot: 'current', firstTry: true }, BASE_KIT)).toBe(0);
    expect(gestureGain({ gesture: 'rescue', slot: 'current', firstTry: true }, BASE_KIT)).toBe(0);
    // Medias casillas (Molino de los Trozos): una carta acertada con pista llena media; el Escudo con pista, nada.
    const half = { ...BASE_KIT, halfCells: true };
    expect(gestureGain({ gesture: 'card', slot: 'current', firstTry: false }, half)).toBe(0.5);
    expect(gestureGain({ gesture: 'shield', slot: 'current', firstTry: false }, half)).toBe(0);
    expect(chargeMeter(chargeMeter(EMPTY_METER, 'young', 0.5, half), 'young', 0.5, half)).toEqual({ sparks: 1, reserve: 0 });
    expect(chargeMeter({ sparks: 2.5, reserve: 0 }, 'young', 1, half)).toEqual({ sparks: 3, reserve: 0 });
    let meter = EMPTY_METER;
    const seen: number[] = [];
    for (const gain of [1, 0, 1, 0, 1, 1, 0]) {
      meter = chargeMeter(meter, 'older', gain, BASE_KIT);
      seen.push(meter.sparks);
    }
    expect(seen).toEqual([1, 1, 2, 2, 3, 4, 4]);
    expect(meterFull(meter, 'older')).toBe(true);
    // Sin la reserva, lo que sobra se pierde y la Cadena lo gasta entero.
    expect(chargeMeter(meter, 'older', 1, BASE_KIT)).toEqual({ sparks: 4, reserve: 0 });
    expect(spendMeter(meter, 'older')).toEqual(EMPTY_METER);
  });

  it('se guarda entre combates y se lee sin fiarse', () => {
    expect(parseMeter({ sparks: 2, reserve: 1 }, 'older')).toEqual({ sparks: 2, reserve: 1 });
    expect(parseMeter({ sparks: 9, reserve: 9 }, 'young')).toEqual({ sparks: 3, reserve: 1 });
    for (const raw of [null, undefined, 'x', { sparks: -1 }, { sparks: Number.NaN }]) expect(parseMeter(raw, 'young')).toEqual(EMPTY_METER);
    // Medias casillas (Molino de los Trozos): se guardan de media en media.
    expect(parseMeter({ sparks: 1.5 }, 'young')).toEqual({ sparks: 1.5, reserve: 0 });
    expect(parseMeter({ sparks: 1.3 }, 'young')).toEqual({ sparks: 1, reserve: 0 });
  });

  it('tres eslabones: lo que aprende, otra que usa su resultado cuando se puede y un reto; pegan 6, 8 y 16', () => {
    expect(BASE_KIT.chain).toEqual([6, 8, 16]);
    const rng = createRng(4);
    let reused = 0;
    for (let i = 0; i < 200; i += 1) {
      const links = chainLinks(AT_CARRY, rng, BASE_KIT);
      expect(links.map((l) => l.slot)).toEqual(['current', links[1]?.slot, 'challenge']);
      expect(links[0]?.skill).toBe(currentSkill(AT_CARRY));
      expect(['current', 'review']).toContain(links[1]?.slot);
      expect(links.map((l) => l.damage)).toEqual([6, 8, 16]);
      const first = cardExercise(links[0] as (typeof links)[0]);
      const second = cardExercise(links[1] as (typeof links)[0]);
      if (second.a === first.answer && second.hidden !== 'a') reused += 1;
    }
    // Casi siempre se encuentra una cuenta que empiece por el resultado de la primera.
    expect(reused).toBeGreaterThan(150);
  });

  it('si falla un eslabón, pista y sigue: pega la mitad con ayuda y nada si no sale', () => {
    const link = { skill: 'add-within-10' as const, slot: 'current' as const, seed: 1, damage: 16 };
    expect(linkDamage(link, { solved: true, helped: false })).toBe(16);
    expect(linkDamage(link, { solved: true, helped: true })).toBe(8);
    expect(linkDamage(link, { solved: false, helped: true })).toBe(0);
  });

  it('corta la carga: cargar y el golpe fuerte se quedan en nada; atacar sí llega', () => {
    expect(chainCuts('charge')).toBe(true);
    expect(chainCuts('smash')).toBe(true);
    expect(creatureAction('smash', undefined, true)).toEqual({ hearts: 0, blocked: false, bounce: 0, heal: 0 });
    expect(creatureAction('attack', undefined, true).hearts).toBe(1);
  });

  it('la criatura nunca pasa más de 2 turnos seguidos sin actuar, aunque la aturdan cada turno', () => {
    for (const band of ['young', 'older'] as const) {
      for (const who of [...FAMILIES.map((f) => f.id), 'boss' as const]) {
        const rng = createRng(9);
        let previous: IntentId | undefined;
        let idle = 0;
        let streak = 0;
        for (let turn = 0; turn < 500; turn += 1) {
          // Peor caso: le cae una Cadena cada turno.
          const intent = nextIntent({ ...base, band, who, previous, turn, idle, stunned: canIdle(idle) }, rng);
          const cut = chainCuts(intent.id);
          idle = idleAfter(idle, intent.id);
          streak = idle;
          expect(streak, `${band} ${who} ${turn}`).toBeLessThanOrEqual(DUEL.maxIdle);
          previous = cut ? 'stun' : intent.id;
        }
      }
    }
  });
});

describe('ayudas y comodines (#220)', () => {
  it('dos intentos gratis; las pistas 1 y 2 siempre gratis y Uni desde el primer fallo', () => {
    expect(DUEL.freeTries).toBe(2);
    // Antes de fallar: pista, pero Uni todavía no (primero se piensa).
    expect(helpState({ tries: 0, hintLevel: 0, wildcards: 3, uni: false })).toEqual({ hint: 1, uni: false, stuck: false });
    // Tras el primer fallo (con la pista 1 dada sola): la pista 2 y Uni.
    expect(helpState({ tries: 1, hintLevel: 1, wildcards: 3, uni: false })).toEqual({ hint: 2, uni: true, stuck: false });
    expect(helpState({ tries: 1, hintLevel: 2, wildcards: 3, uni: false })).toEqual({ hint: undefined, uni: true, stuck: false });
    // Tras el segundo fallo: Uni o «Ver cómo se hace»; sin comodines, solo lo segundo.
    expect(helpState({ tries: 2, hintLevel: 2, wildcards: 1, uni: false })).toEqual({ hint: undefined, uni: true, stuck: true });
    expect(helpState({ tries: 2, hintLevel: 2, wildcards: 0, uni: false })).toEqual({ hint: undefined, uni: false, stuck: true });
    // Con Uni en marcha no hay más pistas ni otro Uni, y no se atasca por los fallos de antes.
    expect(helpState({ tries: 2, hintLevel: 2, wildcards: 2, uni: true })).toEqual({ hint: undefined, uni: false, stuck: false });
    // La pista 3 ya no es gratis en el combate: nunca se ofrece.
    for (let tries = 0; tries < 4; tries++) for (let hintLevel = 0; hintLevel <= 2; hintLevel++) expect(helpState({ tries, hintLevel, wildcards: 0, uni: false }).hint ?? 0).toBeLessThanOrEqual(2);
  });

  it('cuántos: 3 de 5 a 8 años y 2 de 8 a 12; 1 por fase en el jefe y el Guardián; 3 en clase', () => {
    expect(startWildcards({ band: 'young', battle: 'normal' })).toEqual({ left: 3, extra: 0 });
    expect(startWildcards({ band: 'older', battle: 'normal' })).toEqual({ left: 2, extra: 0 });
    expect(startWildcards({ band: 'young', battle: 'boss' })).toEqual({ left: 1, extra: 0 });
    expect(startWildcards({ band: 'older', battle: 'boss' })).toEqual({ left: 1, extra: 0 });
    expect(startWildcards({ band: 'young', battle: 'classroom' })).toEqual({ left: 3, extra: 0 });
    expect(startWildcards({ band: 'older', battle: 'classroom' })).toEqual({ left: 3, extra: 0 });
    // Las derrotas solo dan comodines en el Guardián.
    expect(startWildcards({ band: 'older', battle: 'normal', losses: 5 })).toEqual({ left: 2, extra: 0 });
  });

  it('la revancha da 1 más por derrota, nunca más de 3, y se gastan después de los de la fase', () => {
    expect([0, 1, 2, 3, 4, 50].map(rematchExtra)).toEqual([0, 1, 2, 3, 3, 3]);
    for (const raw of [-2, Number.NaN, Number.POSITIVE_INFINITY, 1.5]) expect(rematchExtra(raw)).toBeLessThanOrEqual(3);
    const start = startWildcards({ band: 'young', battle: 'boss', losses: 2 });
    expect(start).toEqual({ left: 1, extra: 2 });
    const once = spendWildcard(start);
    expect(once).toEqual({ left: 0, extra: 2 });
    // En la fase siguiente se rellena el de la fase; los de la revancha siguen como estaban.
    expect(nextPhaseWildcards(spendWildcard(once), 'young', 'boss')).toEqual({ left: 1, extra: 1 });
  });

  it('se gastan solo al pulsar (de uno en uno), nunca bajan de 0 y no se acumulan', () => {
    let w = startWildcards({ band: 'young', battle: 'normal' });
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      w = spendWildcard(w);
      seen.push(wildcardsLeft(w));
    }
    expect(seen).toEqual([2, 1, 0, 0, 0]);
    // Sin comodines, gastar no cambia nada.
    expect(spendWildcard(w)).toBe(w);
    // Un combate nuevo empieza con los suyos, no con los que sobraron.
    expect(startWildcards({ band: 'young', battle: 'normal' })).toEqual({ left: 3, extra: 0 });
    expect(nextPhaseWildcards({ left: 1, extra: 0 }, 'older', 'boss')).toEqual({ left: 1, extra: 0 });
  });

  it('una cuenta con Uni: la carta pega entero, el Escudo para sin rebote, el eslabón pega la mitad y no carga el Chispómetro', () => {
    expect(UNI_ANSWER).toEqual({ solved: true, helped: true, firstTry: false });
    const ctx = { weakTo: '+' as const, intent: 'attack' as const, guard: undefined };
    // `cardEffect` no recibe la ayuda: pega lo mismo.
    expect(cardEffect({ slot: 'current', operator: '+' }, ctx).damage).toBe(15);
    expect(creatureAction('smash', { kind: 'gold', firstTry: UNI_ANSWER.firstTry })).toEqual({ hearts: 0, blocked: true, bounce: 0, heal: 0 });
    expect(linkDamage({ skill: 'add-within-10', slot: 'challenge', seed: 1, damage: 16 }, UNI_ANSWER)).toBe(8);
    for (const gesture of ['card', 'shield', 'chain'] as const) {
      expect(gestureGain({ gesture, slot: 'challenge', firstTry: UNI_ANSWER.firstTry }, { ...BASE_KIT, starCard: true })).toBe(0);
    }
  });
});

describe('duelo de tres gestos: botones', () => {
  it('de 5 a 8 años como mucho 3 y de 8 a 12 como mucho 5; siempre el Escudo y lo que aprende', () => {
    for (const band of ['young', 'older'] as const) {
      for (const chainReady of [false, true]) {
        for (const rescue of [false, true]) {
          for (const cards of [1, 2]) {
            const buttons = duelButtons({ band, cards, chainReady, rescue });
            expect(buttons.length).toBeLessThanOrEqual(DUEL.maxButtons[band]);
            expect(buttons).toContain('shield');
            expect(buttons).toContain('card0');
            if (rescue) expect(buttons).toContain('rescue');
          }
        }
      }
    }
    expect(duelButtons({ band: 'young', cards: 2, chainReady: false, rescue: false })).toEqual(['shield', 'card0', 'card1']);
    // De 5 a 8, con la Cadena lista, la Cadena ocupa el sitio de la segunda carta.
    expect(duelButtons({ band: 'young', cards: 2, chainReady: true, rescue: false })).toEqual(['shield', 'card0', 'chain']);
    expect(duelButtons({ band: 'older', cards: 2, chainReady: true, rescue: true })).toEqual(['shield', 'card0', 'card1', 'chain', 'rescue']);
  });
});

describe('duelo de tres gestos: lo que anuncia la criatura', () => {
  it('empieza atacando, y en el primer combate ataca y descansa por turnos', () => {
    expect(nextIntent({ ...base, previous: undefined }, createRng(1))).toEqual({ id: 'attack' });
    const seq = run({ tutorial: true, previous: undefined }, 10).map((i) => i.id);
    expect(seq).toEqual(['attack', 'rest', 'attack', 'rest', 'attack', 'rest', 'attack', 'rest', 'attack', 'rest']);
  });

  it('tras cargar siempre llega el golpe fuerte, y nunca hay golpe fuerte sin carga', () => {
    for (const who of [...FAMILIES.map((f) => f.id), 'boss' as const]) {
      expect(nextIntent({ ...base, who, previous: 'charge' }, createRng(3)).id).toBe('smash');
    }
    for (const band of ['young', 'older'] as const) {
      for (const family of FAMILIES) {
        const seq = run({ band, who: family.id }).map((i) => i.id);
        seq.forEach((intent, i) => {
          if (intent === 'smash') expect(seq[i - 1]).toBe('charge');
        });
      }
    }
  });

  it('aturdida no hace nada, y con la carga cortada no llega el golpe fuerte', () => {
    expect(nextIntent({ ...base, stunned: true, idle: 0 }, createRng(1))).toEqual({ id: 'stun' });
    expect(nextIntent({ ...base, stunned: true, idle: 2 }, createRng(1)).id).not.toBe('stun');
    expect(nextIntent({ ...base, previous: 'stun' }, createRng(1)).id).not.toBe('smash');
  });

  it('se protege de una operación que ya domina el niño, más a menudo de su debilidad', () => {
    const guards = run({ who: 'restus', weakTo: '+', guardable: ['+', '-', '*'] }).filter((i) => i.id === 'guard');
    expect(guards.length).toBeGreaterThan(100);
    expect(guards.filter((g) => g.guard === '+').length / guards.length).toBeGreaterThan(0.5);
    expect(run({ who: 'restus', guardable: [] }).some((i) => i.id === 'guard')).toBe(false);
  });

  it('cada familia se comporta distinto, y los de 5–8 años solo ven atacar, cargar y descansar', () => {
    const share = (seq: Intent[], id: IntentId): number => seq.filter((i) => i.id === id).length / seq.length;
    expect(share(run({ who: 'sumus' }), 'charge')).toBeGreaterThan(share(run({ who: 'restus' }), 'charge'));
    for (const family of FAMILIES) {
      expect(new Set(run({ band: 'young', who: family.id, guardable: ['+', '-'] }).map((i) => i.id))).toEqual(new Set(['attack', 'charge', 'smash', 'rest']));
    }
  });

  it('el jefe sigue un patrón fijo por fase que se repite, y es reproducible', () => {
    const phase0 = Array.from({ length: 8 }, (_, turn) => nextIntent({ ...base, who: 'boss', turn, previous: turn === 0 ? undefined : 'attack' }, createRng(turn)).id);
    expect(phase0.slice(0, 4)).toEqual(phase0.slice(4, 8));
    expect(run({ who: 'problemus' }, 50, 42)).toEqual(run({ who: 'problemus' }, 50, 42));
  });
});

describe('duelo de tres gestos: combates simulados', () => {
  it('acertando todo a la primera y sin parar nunca, se gana siempre contra cualquier criatura', () => {
    for (const { band, profile } of cases) {
      for (const creature of WILD) {
        for (let seed = 1; seed <= 30; seed += 1) {
          expect(simulate({ band, creature, profile, seed, accuracy: 1, policy: 'careless' }).won, `${band} ${creature.id} ${seed}`).toBe(true);
        }
      }
    }
  });

  it('con un 75 % de aciertos se gana la gran mayoría, y leyendo a la criatura se pierden menos corazones', () => {
    for (const { band, profile } of cases) {
      const tally: Record<Policy, { won: number; hearts: number }> = { careless: { won: 0, hearts: 0 }, careful: { won: 0, hearts: 0 }, weakChaser: { won: 0, hearts: 0 } };
      let total = 0;
      for (const creature of WILD) {
        for (let seed = 1; seed <= 20; seed += 1) {
          total += 1;
          for (const policy of ['careless', 'careful', 'weakChaser'] as const) {
            const r = simulate({ band, creature, profile, seed, accuracy: 0.75, policy });
            if (r.won) tally[policy].won += 1;
            tally[policy].hearts += r.hearts;
          }
        }
      }
      expect(tally.careless.won / total, `${band} descuidado`).toBeGreaterThan(0.85);
      expect(tally.careful.won / total, `${band} cuidadoso`).toBeGreaterThan(0.95);
      expect(tally.careful.hearts, `${band} corazones`).toBeGreaterThan(tally.careless.hearts);
    }
  });

  it('con 💎 Saber al máximo (reto a 20) la mezcla no cambia: al menos un 55 % de lo que aprende y un 10 % de reto (#223)', () => {
    const kit = { ...BASE_KIT, challenge: challengeDamage(KNOWLEDGE.steps[KNOWLEDGE.steps.length - 1]!.mastered) };
    expect(kit.challenge).toBe(20);
    for (const { band, profile } of cases.slice(1)) {
      const before: Slot[] = [];
      const after: Slot[] = [];
      for (let seed = 1; seed <= 10; seed += 1) {
        before.push(...session('weakChaser', band, profile, seed, 0.8).slots);
        after.push(...session('weakChaser', band, profile, seed, 0.8, { kit }).slots);
      }
      const share = (slots: Slot[], slot: Slot): number => slots.filter((s) => s === slot).length / slots.length;
      expect(share(after, 'current'), `${band} lo que aprende`).toBeGreaterThanOrEqual(0.55);
      expect(share(after, 'challenge'), `${band} reto`).toBeGreaterThanOrEqual(0.1);
      // Prácticamente igual que con el reto a 14 (el acta: del 66–79 % al 65–79 %).
      expect(Math.abs(share(after, 'current') - share(before, 'current')), `${band} diferencia`).toBeLessThan(0.05);
    }
  });

  it('subir de nivel cura 1 ♥ (#225), pero el descuidado al 75 % sigue yendo a curarse al menos 2 veces cada 10 minutos', () => {
    for (const { band, profile } of cases) {
      let trips = 0;
      let healed = 0;
      // 80 tandas (antes 20 y 40): con más criaturas en el juego, menos tandas daban ruido de ±0,2 (15 dic).
      const runs = 80;
      // Al principio se sube de nivel cada unas 20 respuestas (acta del 10 dic).
      for (let seed = 1; seed <= runs; seed += 1) {
        const s = session('careless', band, profile, seed, 0.75, { levelUpEvery: 20 });
        trips += s.trips;
        healed += s.healed;
      }
      expect(healed, `${band} cura alguna vez`).toBeGreaterThan(0);
      expect(trips / runs, `${band} descuidado`).toBeGreaterThanOrEqual(2);
    }
  });

  it('aunque persiga siempre la debilidad, al menos un 55 % es de lo que aprende y un 10 % de reto', () => {
    for (const { band, profile } of cases.slice(1)) {
      const slots: Slot[] = [];
      for (let seed = 1; seed <= 10; seed += 1) slots.push(...session('weakChaser', band, profile, seed, 0.8).slots);
      const share = (slot: Slot): number => slots.filter((s) => s === slot).length / slots.length;
      expect(share('current'), `${band} lo que aprende`).toBeGreaterThanOrEqual(0.55);
      expect(share('challenge'), `${band} reto`).toBeGreaterThanOrEqual(0.1);
    }
  });

  it('contado en minutos: el cuidadoso casi nunca va a curarse y el descuidado va unas 3 veces cada 10 minutos', () => {
    for (const { band, profile } of cases) {
      let careful = 0;
      let careless = { trips: 0, battles: 0 };
      // 80 tandas (antes 20 y 40): con más criaturas en el juego, menos tandas daban ruido de ±0,2 (15 dic).
      const runs = 80;
      for (let seed = 1; seed <= runs; seed += 1) {
        careful += session('careful', band, profile, seed, 0.75).trips;
        const c = session('careless', band, profile, seed, 0.75);
        careless = { trips: careless.trips + c.trips, battles: careless.battles + c.battles };
      }
      // Hoy (con comodines), el cuidadoso no va nunca y el descuidado, de 3,5 a 4 veces cada 10 minutos (con las criaturas de la hora, 15 dic).
      expect(careful / runs, `${band} cuidadoso`).toBeLessThanOrEqual(0.5);
      expect(careless.trips / runs, `${band} descuidado`).toBeGreaterThanOrEqual(2);
      expect(careless.trips / runs, `${band} descuidado`).toBeLessThanOrEqual(4);
      // Y no cada combate: como poco, cada 3 combates (contando el que se pierde).
      expect(careless.battles / Math.max(1, careless.trips), `${band} descuidado`).toBeGreaterThanOrEqual(3);
    }
  });

  it('los comodines sirven de verdad: al 75 % se gasta como mucho 1 por combate; al 40 %, al menos 1,5', () => {
    for (const { band, profile } of cases) {
      // 30 tandas (antes 12): con más criaturas, 12 daban ruido alrededor del límite (15 dic).
      const used = (accuracy: number): number => {
        let wild = 0;
        let battles = 0;
        for (let seed = 1; seed <= 30; seed += 1) {
          const s = session('careful', band, profile, seed, accuracy);
          wild += s.wildcards;
          battles += s.battles;
        }
        return wild / battles;
      };
      expect(used(0.75), `${band} 75 %`).toBeLessThanOrEqual(1);
      expect(used(0.4), `${band} 40 %`).toBeGreaterThanOrEqual(1.5);
    }
  });

  it('sin hundir al niño que acierta el 40 %: si lee a la criatura, gana al menos 8 de cada 10 combates normales', () => {
    for (const { band, profile } of cases) {
      let won = 0;
      let battles = 0;
      for (let seed = 1; seed <= 12; seed += 1) {
        const s = session('careful', band, profile, seed, 0.4);
        won += s.won;
        battles += s.battles;
      }
      // Hoy, del 84 al 95 %: no resolver ni con Uni ya no quita corazones (Luis, 10 dic por la noche).
      // Con aquella regla bajaba al 60–69 % de 8 a 12, menos que el descuidado.
      expect(won / battles, band).toBeGreaterThanOrEqual(0.8);
    }
  });

  it('nadie se queda atascado: sin acertar nunca, todo combate termina en menos de 40 turnos', () => {
    for (const { band, profile } of cases) {
      for (const creature of WILD) {
        for (const policy of ['careless', 'careful'] as const) {
          for (const uniSuccess of [0, 1]) {
            const r = simulate({ band, creature, profile, seed: 3, accuracy: 0, policy, uniSuccess });
            expect(r.turns, `${band} ${creature.id} ${policy}`).toBeLessThan(40);
            expect(r.wildcardsUsed).toBeLessThanOrEqual(DUEL.wildcards.battle[band]);
            expect(r.hearts).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });

  it('la Cadena sale cada dos o tres combates y la criatura sigue sin pasar 2 turnos seguidos quieta', () => {
    for (const { band, profile } of cases) {
      const s = session('weakChaser', band, profile, 3, 0.85);
      expect(s.chains / s.battles, band).toBeGreaterThan(0.3);
      expect(s.maxIdle, band).toBeLessThanOrEqual(DUEL.maxIdle);
    }
  });
});

/**
 * Diez minutos de juego seguidos: combates contra criaturas al azar con los
 * corazones y el Chispómetro que quedan del anterior (6 s por cuenta, 1,5 s
 * por turno de la criatura y 15 s para llegar a cada una). Al quedarse sin
 * corazones, un viaje a la casa del corazón (y vuelve con todos).
 */
/**
 * Diez minutos seguidos de combates normales. `extra.kit`: las mejoras y el
 * reto con Saber; `extra.levelUpEvery`: sube de nivel cada tantas cuentas
 * resueltas (y cura 1 ♥, #225).
 */
function session(policy: Policy, band: 'young' | 'older', profile: MasteryProfile, seed: number, accuracy: number, extra: { kit?: DuelKit; levelUpEvery?: number } = {}) {
  const rng = createRng(seed);
  let hearts: number | undefined;
  let meter = EMPTY_METER;
  let seconds = 0;
  let solved = 0;
  const out = { trips: 0, battles: 0, won: 0, wildcards: 0, chains: 0, maxIdle: 0, healed: 0, slots: [] as Slot[] };
  while (seconds < 600) {
    const creature = rng.pick(WILD);
    const r = simulate({
      band,
      creature,
      profile,
      seed: rng.int(1, 1e9),
      accuracy,
      policy,
      ...(hearts !== undefined ? { hearts } : {}),
      meter,
      ...(extra.kit ? { kit: extra.kit } : {}),
      ...(extra.levelUpEvery ? { levelUps: { every: extra.levelUpEvery, before: solved } } : {}),
    });
    solved += r.solved;
    out.healed += r.healed;
    seconds += 15 + r.turns * 7.5;
    out.battles += 1;
    if (r.won) out.won += 1;
    out.wildcards += r.wildcardsUsed;
    out.chains += r.chains;
    out.slots.push(...r.slots);
    let idle = 0;
    for (const id of r.intents) {
      idle = idleAfter(idle, id);
      out.maxIdle = Math.max(out.maxIdle, idle);
    }
    meter = r.meter;
    hearts = r.hearts;
    if (hearts <= 0) {
      out.trips += 1;
      hearts = undefined;
    }
  }
  return out;
}

describe('primer turno de los primeros combates (H25, 20 dic 2026)', () => {
  it('resultCards cambia el número que falta por el resultado, de la misma habilidad', async () => {
    const { resultCards, makeCard } = await import('../src/index.js');
    const rng = createRng(7);
    let missing = 0;
    for (let i = 0; i < 200; i++) {
      const card = makeCard('add-within-20-carry', 'current', i * 31 + 1);
      if (card.format === 'missing') missing++;
      const [out] = resultCards([card], rng);
      expect(out?.skill).toBe('add-within-20-carry');
      expect(out?.format).toBe('result');
    }
    expect(missing).toBeGreaterThan(0);
  });
});
