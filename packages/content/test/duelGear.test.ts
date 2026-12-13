import { describe, expect, it } from 'vitest';
import { createProfile, createRng, currentSkill, SKILLS, type MasteryProfile, type SkillId } from '@kalku/exercises';
import {
  afterHeartsLost,
  afterParry,
  BASE_KIT,
  buttonHeal,
  canIdle,
  cardBonus,
  cardEffect,
  cardExercise,
  CASTLES,
  castleExamQueue,
  chainStun,
  chalkBonus,
  CREATURES,
  dealCards,
  DUEL,
  dropLinks,
  drumBeats,
  duelGear,
  duelKit,
  endBattleGear,
  endTurnGear,
  GADGET_CAPS,
  GADGET_FX,
  gearBounce,
  gearLinkDamage,
  gearParry,
  GUARDIAN,
  guardianSmash,
  kitWithGear,
  knotRefund,
  nextPhaseGadgets,
  NO_GEAR,
  parryGain,
  RESCUE_HP_RATIO,
  rescueGain,
  rescueRatio,
  reserveSize,
  shieldTwist,
  specialCard,
  startGadgetBattle,
  winCastle,
  withSpecial,
  writeChalk,
  type Backpack,
  type CastlesState,
  type DuelGear,
  type DuelKit,
} from '../src/index.js';
import { simulate, type Policy } from './duelSim.js';

function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

const AT_CARRY = profileAt('add-within-20-carry');
const AT_TABLES = profileAt('mult-6-7');
const AT_DIVISION = profileAt('div-tables');
const gear = (pack: Partial<Backpack>, band: 'young' | 'older' = 'older', profile: MasteryProfile = AT_TABLES): DuelGear =>
  duelGear({ pack: { big: pack.big ?? [], small: pack.small ?? [] }, band, profile });

describe('sin artilugios, el duelo es el de siempre', () => {
  it('ni carta especial, ni tiza, ni goma, ni nada de más', () => {
    const state = startGadgetBattle(NO_GEAR);
    const rng = createRng(3);
    const cards = dealCards(AT_TABLES, rng);
    expect(withSpecial(cards, { gear: NO_GEAR, state, turn: 5, forced: false, profile: AT_TABLES, rng }).cards).toEqual(cards);
    expect(chalkBonus(state, NO_GEAR, { damage: 10 }).bonus).toBe(0);
    expect(cardBonus(state, NO_GEAR, { firstTry: true, star: true, damage: 10 }).bonus).toBe(0);
    expect(parryGain(state, NO_GEAR, { firstTry: true, base: 1 })).toBe(1);
    expect(rescueRatio(NO_GEAR)).toBe(RESCUE_HP_RATIO);
    expect(rescueGain(NO_GEAR)).toBe(0);
    expect(chainStun(NO_GEAR)).toBe(1);
    expect(kitWithGear(BASE_KIT, NO_GEAR)).toEqual(BASE_KIT);
    expect(shieldTwist(state, NO_GEAR, AT_TABLES).twist).toBeUndefined();
  });
});

describe('la carta del artilugio de la Mano', () => {
  const varita = gear({ big: ['varita'] }, 'young', AT_CARRY);

  it('sale en el sitio de la segunda carta: con un repaso o, como tarde, en el tercer turno; una vez por combate', () => {
    let state = startGadgetBattle(varita);
    let dealt = 0;
    for (let turn = 0; turn < 8; turn += 1) {
      const rng = createRng(100 + turn);
      const out = withSpecial(dealCards(AT_CARRY, rng), { gear: varita, state, turn, forced: false, profile: AT_CARRY, rng });
      if (out.cards[1]?.special) {
        dealt += 1;
        expect(turn).toBeLessThanOrEqual(GADGET_FX.specialLatestTurn);
      }
      state = out.state;
    }
    expect(dealt).toBe(1);
    // En la fase nueva del jefe vuelve a salir.
    expect(nextPhaseGadgets(state).specialDealt).toBe(false);
  });

  it('nunca en una pregunta con nota (prueba o rato de clase)', () => {
    const rng = createRng(1);
    const cards = dealCards(AT_CARRY, rng, { forced: 'add-within-10' });
    const out = withSpecial(cards, { gear: varita, state: startGadgetBattle(varita), turn: 9, forced: true, profile: AT_CARRY, rng });
    expect(out.cards).toEqual(cards);
  });

  it('la tiza usa lo que aprende si es sumar y pega como un repaso', () => {
    const card = specialCard(varita, AT_CARRY, createRng(2));
    expect(card?.special).toBe('chalk');
    expect(card?.skill).toBe(currentSkill(AT_CARRY));
    expect(card?.slot).toBe('current');
    expect(card?.power).toBe(GADGET_FX.specialPower);
  });

  it('la lupa no es de ninguna operación: le da aunque la criatura se proteja', () => {
    const lupa = gear({ big: ['lupa'] }, 'older', profileAt('compare-within-199'));
    const card = specialCard(lupa, profileAt('compare-within-199'), createRng(4));
    expect(card?.special).toBe('lens');
    expect(card?.operator).toBeUndefined();
    const effect = cardEffect(card!, { weakTo: '+', intent: 'guard', guard: '+' }, BASE_KIT);
    expect(effect.guarded).toBe(false);
    // Reluciente si ya domina lo del Castillo de las Decenas: 10 en vez de 8.
    expect(effect.damage).toBe(GADGET_FX.lensShinyPower);
    const plain = gear({ big: ['lupa'] }, 'older', createProfile());
    expect(specialCard(plain, createProfile(), createRng(4))?.power).toBe(GADGET_FX.specialPower);
  });

  it('el tambor: tres cuentas de la misma tabla con el otro número seguido, siempre las mismas', () => {
    const tambor = gear({ big: ['tambor'] });
    for (let seed = 1; seed <= 30; seed += 1) {
      const card = specialCard(tambor, AT_TABLES, createRng(seed));
      expect(card?.special).toBe('drum');
      const beats = drumBeats(card!, tambor);
      expect(beats).toHaveLength(3);
      expect(drumBeats(card!, tambor)).toEqual(beats);
      const ex = beats.map((b) => cardExercise(b));
      for (const e of ex) {
        expect(e.hidden).toBe('c');
        expect(e.skill).toBe(currentSkill(AT_TABLES));
      }
      const tables = ex.map((e) => [e.a, e.b]);
      const table = [2, 3, 4, 5, 6, 7, 8, 9, 10].find((t) => tables.every(([a, b]) => a === t || b === t));
      expect(table, `${seed}`).toBeDefined();
      const others = ex.map((e) => (e.a === table ? e.b : e.a));
      expect(others[1]! - others[0]!).toBe(1);
      expect(others[2]! - others[1]!).toBe(1);
    }
  });

  it('si aprende a dividir, el tambor es la tabla al revés (21 ÷ 7, 28 ÷ 7, 35 ÷ 7)', () => {
    const tambor = gear({ big: ['tambor'] }, 'older', AT_DIVISION);
    for (let seed = 1; seed <= 20; seed += 1) {
      const card = specialCard(tambor, AT_DIVISION, createRng(seed));
      expect(card?.slot).toBe('current');
      const ex = drumBeats(card!, tambor).map((b) => cardExercise(b));
      expect(new Set(ex.map((e) => e.b)).size).toBe(1);
      expect(ex[1]!.c - ex[0]!.c).toBe(1);
      expect(ex[2]!.c - ex[1]!.c).toBe(1);
    }
  });
});

describe('tiza, goma, Paraguas y pequeños', () => {
  it('la tiza: cada golpe 2 más que el anterior, nunca más de +10; un golpe de 0 no la sube', () => {
    const varita = gear({ big: ['varita'] }, 'young', createProfile());
    let state = writeChalk(startGadgetBattle(varita));
    const bonuses: number[] = [];
    for (let i = 0; i < 8; i += 1) {
      const out = chalkBonus(state, varita, { damage: 8 });
      bonuses.push(out.bonus);
      state = out.state;
    }
    expect(bonuses).toEqual([2, 4, 6, 8, 10, 10, 10, 10]);
    expect(Math.max(...bonuses)).toBe(GADGET_CAPS.trazo);
    expect(chalkBonus(state, varita, { damage: 0 }).bonus).toBe(0);
    // Lo que devuelve el escudo solo suma con la varita reluciente (cuando ya domina las sumas del castillo).
    expect(chalkBonus(state, varita, { damage: 2, bounce: true }).bonus).toBe(0);
    expect(chalkBonus(state, gear({ big: ['varita'] }, 'older', AT_TABLES), { damage: 2, bounce: true }).bonus).toBe(10);
  });

  it('la goma: tras perder 1 corazón, el turno siguiente el Escudo es una resta que lo devuelve; solo la primera vez', () => {
    const goma = gear({ big: ['goma'] }, 'young', AT_CARRY);
    let state = afterHeartsLost(startGadgetBattle(goma), goma, 1);
    expect(state.goma).toBe('armed');
    const twist = shieldTwist(state, goma, AT_CARRY);
    expect(twist.twist).toBe('goma');
    expect(twist.skill && twist.skill.startsWith('sub-')).toBe(true);
    const parried = afterParry(state, goma, { firstTry: false, meterFull: false });
    expect(parried.gomaHeal).toBe(true);
    state = afterHeartsLost(parried.state, goma, 1);
    expect(state.goma).toBe('spent');
    // Si no se usa, se gasta al acabar el turno; tras un golpe fuerte, solo la reluciente.
    expect(endTurnGear(afterHeartsLost(startGadgetBattle(goma), goma, 1), true).goma).toBe('spent');
    expect(afterHeartsLost(startGadgetBattle(goma), goma, 2).goma).toBe('spent');
  });

  it('Borrón y Cuenta Nueva: si la goma devuelve el corazón, la criatura descansa', () => {
    const combo = gear({ big: ['goma'], small: ['sacapuntas'] }, 'young', AT_CARRY);
    expect(combo.combos).toEqual(['borron-cuenta-nueva']);
    const out = afterParry(afterHeartsLost(startGadgetBattle(combo), combo, 1), combo, { firstTry: true, meterFull: false });
    expect(out.restNext).toBe(true);
    expect(out.state.fired).toEqual(['borron-cuenta-nueva']);
  });

  it('el Paraguas: parar a la primera llena 2; una vez por combate el Escudo pide un reparto', () => {
    const paraguas = gear({ big: ['paraguas'] }, 'older', AT_DIVISION);
    const state = startGadgetBattle(paraguas);
    expect(parryGain(state, paraguas, { firstTry: true, base: 1 })).toBe(2);
    expect(parryGain(state, paraguas, { firstTry: false, base: 0 })).toBe(0);
    expect(shieldTwist(state, paraguas, AT_DIVISION)).toEqual({ twist: 'share', skill: 'div-tables' });
    expect(shieldTwist({ ...state, shareUsed: true }, paraguas, AT_DIVISION).twist).toBeUndefined();
  });

  it('Aguacero: con el Chispómetro lleno, cada parada a la primera echa una gota (2 como mucho) y cada gota es un eslabón más', () => {
    const combo = gear({ big: ['paraguas'], small: ['cubo-remo'] }, 'older', AT_DIVISION);
    let state = startGadgetBattle(combo);
    for (let i = 0; i < 4; i += 1) state = afterParry(state, combo, { firstTry: true, meterFull: true }).state;
    expect(state.drops).toBe(GADGET_FX.drops);
    const links = dropLinks(state, AT_DIVISION, createRng(5));
    expect(links.links).toHaveLength(2);
    expect(links.links.every((l) => l.damage === GADGET_FX.dropPower)).toBe(true);
    expect(links.state.drops).toBe(0);
  });

  it('los pequeños solo suman, y lo que hacen es lo que dicen', () => {
    const small = gear({ small: ['remache', 'pluma-aina'] });
    const state = startGadgetBattle(small);
    expect(gearBounce({ hearts: 0, blocked: true, bounce: 2, heal: 0 }, state, small).bounce).toBe(3);
    // Si no devolvía nada, el Remache tampoco.
    expect(gearBounce({ hearts: 0, blocked: true, bounce: 0, heal: 0 }, state, small).bounce).toBe(0);
    const first = cardBonus(state, small, { firstTry: true, star: false, damage: 10 });
    expect(first.bonus).toBe(GADGET_FX.firstCardBonus);
    expect(cardBonus(first.state, small, { firstTry: true, star: false, damage: 10 }).bonus).toBe(0);
    expect(gearParry({ kind: 'red', firstTry: false }, gear({ small: ['hebilla'] }), { tries: 1, chose: true }).bounce).toBe(true);
    expect(gearLinkDamage({ skill: 'add-within-10', slot: 'current', seed: 1, damage: 16 }, { solved: true, helped: true }, gear({ small: ['cubo-remo'] }))).toBe(16);
    expect(chainStun(gear({ small: ['eslabon-hierro'] }))).toBe(2);
    expect(knotRefund(gear({ small: ['nudo-marinero'] }), 'charge')).toBe(1);
    expect(knotRefund(gear({ small: ['nudo-marinero'] }), 'attack')).toBe(0);
    expect(rescueRatio(gear({ small: ['red-mimbre'] }))).toBe(GADGET_FX.netRatio);
    expect(rescueGain(gear({ small: ['lazo-olivia'] }))).toBe(1);
    const abaco = kitWithGear({ ...BASE_KIT, reserve: true }, gear({ small: ['bola-abaco'] }));
    expect(reserveSize('young', abaco)).toBe(DUEL.reserve.young + 1);
    // Sin ábaco del Castillo de las Decenas, la bola no hace nada.
    expect(kitWithGear(BASE_KIT, gear({ small: ['bola-abaco'] }))).toEqual(BASE_KIT);
    expect(buttonHeal(gear({ small: ['boton-tecla'] }), { hearts: 1, firstTry: true, blocked: true })).toBe(true);
    expect(buttonHeal(gear({ small: ['boton-tecla'] }), { hearts: 2, firstTry: true, blocked: true })).toBe(false);
    expect(endBattleGear(startGadgetBattle(NO_GEAR), gear({ small: ['esponja-aina'] }), { won: true, lostHeart: false }).meterGain).toBe(1);
    expect(endBattleGear(startGadgetBattle(NO_GEAR), gear({ small: ['esponja-aina'] }), { won: true, lostHeart: true }).meterGain).toBe(0);
  });

  it('Pizarra Llena: la tiza sigue escrita en el combate siguiente', () => {
    const combo = gear({ big: ['varita'], small: ['esponja-aina'] }, 'young', AT_CARRY);
    const end = endBattleGear(writeChalk(startGadgetBattle(combo)), combo, { won: true, lostHeart: true });
    expect(end.chalk).toBe(true);
    const next = startGadgetBattle(combo, { chalk: end.chalk });
    expect(next.trazo).toBe(GADGET_FX.trazo.start);
    expect(next.fired).toEqual(['pizarra-llena']);
    // Sin el combo, la tiza se borra.
    expect(startGadgetBattle(gear({ big: ['varita'] }, 'young', AT_CARRY), { chalk: true }).trazo).toBe(0);
  });
});

// ---------------------------------------------------------------- jugador simulado

// Las del mapa: sin jefes ni el visitante Brinco, con el que no se combate (#180).
const WILD = CREATURES.filter((c) => c.boss !== true && c.visitor !== true);

/** Mochilas que se pueden llevar a esa altura del curso (lo que da cada castillo ganado y su revancha). */
const LOADOUTS: { band: 'young' | 'older'; profile: MasteryProfile; packs: Backpack[] }[] = [
  {
    band: 'young',
    profile: AT_CARRY,
    packs: [
      { big: ['varita'], small: ['remache'] },
      { big: ['goma'], small: ['boton-tecla'] },
      { big: ['goma'], small: ['sacapuntas'] },
      { big: ['lupa'], small: ['pluma-aina'] },
    ],
  },
  {
    band: 'older',
    profile: AT_TABLES,
    packs: [
      { big: ['varita', 'goma'], small: ['remache', 'pluma-aina'] },
      { big: ['tambor', 'goma'], small: ['sacapuntas', 'cubo-remo'] },
      { big: ['lupa', 'paraguas'], small: ['tiza-colores', 'eslabon-hierro'] },
    ],
  },
  {
    band: 'older',
    profile: AT_DIVISION,
    packs: [
      { big: ['tambor', 'paraguas'], small: ['cubo-remo', 'pluma-aina'] },
      { big: ['varita', 'paraguas'], small: ['esponja-aina', 'remache'] },
      { big: ['goma', 'paraguas'], small: ['sacapuntas', 'cubo-remo'] },
    ],
  },
];

describe('artilugios en combates simulados (con las funciones de la escena)', () => {
  const POLICIES: Policy[] = ['careless', 'careful', 'weakChaser'];

  it('ayudan sin romper nada: se gana igual o más, el combate dura al menos un 70 % y lo que aprende sigue siendo más de la mitad', () => {
    for (const { band, profile, packs } of LOADOUTS) {
      for (const policy of POLICIES) {
        const plain = { exercises: 0, won: 0, n: 0 };
        for (const creature of WILD) {
          for (let seed = 1; seed <= 12; seed += 1) {
            const r = simulate({ band, creature, profile, seed, accuracy: 0.75, policy });
            plain.exercises += r.slots.length;
            plain.won += r.won ? 1 : 0;
            plain.n += 1;
          }
        }
        for (const pack of packs) {
          const g = duelGear({ pack, band, profile });
          const tally = { exercises: 0, current: 0, won: 0, n: 0 };
          for (const creature of WILD) {
            for (let seed = 1; seed <= 12; seed += 1) {
              const r = simulate({ band, creature, profile, seed, accuracy: 0.75, policy, gear: g });
              tally.exercises += r.slots.length;
              tally.current += r.slots.filter((s) => s === 'current').length;
              tally.won += r.won ? 1 : 0;
              tally.n += 1;
              // Topes que nunca cambian: 1 ♥ por combate, 2 turnos sin actuar, Trazo hasta +10.
              expect(r.healed, `${band} ${policy} ${pack.big}`).toBeLessThanOrEqual(GADGET_CAPS.healPerBattle);
              expect(r.maxIdle).toBeLessThanOrEqual(GADGET_CAPS.maxIdle);
              expect(r.gadgets.trazo).toBeLessThanOrEqual(GADGET_CAPS.trazo);
            }
          }
          const label = `${band} ${policy} ${[...pack.big, ...pack.small].join('+')}`;
          expect(tally.won / tally.n, label).toBeGreaterThanOrEqual(plain.won / plain.n);
          expect(tally.exercises / tally.n, label).toBeGreaterThanOrEqual(0.7 * (plain.exercises / plain.n));
          expect(tally.current / tally.exercises, label).toBeGreaterThanOrEqual(0.55);
        }
      }
    }
  });

  it('la goma y el botón juntos no curan más de 1 ♥ por combate', () => {
    const both = duelGear({ pack: { big: ['goma'], small: ['boton-tecla'] }, band: 'young', profile: AT_CARRY });
    for (const creature of WILD) {
      for (let seed = 1; seed <= 30; seed += 1) {
        expect(simulate({ band: 'young', creature, profile: AT_CARRY, seed, accuracy: 0.6, policy: 'careful', hearts: 2, gear: both }).healed).toBeLessThanOrEqual(1);
      }
    }
  });

  it('con el Eslabón de hierro y Borrón y Cuenta Nueva la criatura nunca pasa más de 2 turnos sin actuar', () => {
    const stuns = duelGear({ pack: { big: ['goma', 'paraguas'], small: ['sacapuntas', 'eslabon-hierro'] }, band: 'older', profile: AT_DIVISION });
    for (const creature of WILD) {
      for (let seed = 1; seed <= 20; seed += 1) {
        const r = simulate({ band: 'older', creature, profile: AT_DIVISION, seed, accuracy: 0.8, policy: 'careful', gear: stuns });
        expect(r.maxIdle).toBeLessThanOrEqual(DUEL.maxIdle);
        expect(canIdle(r.maxIdle - 1)).toBe(true);
      }
    }
  });

  it('el Guardián con la mochila que se espera sigue midiendo: al 40 % gana como mucho un 80 %, al 75 % casi siempre', () => {
    // Con el Guardián que pregunta (#217) el niño del 40 % gana más que antes (fallar una pregunta no da golpe): sin
    // mochila, un 70 % de 5 a 8 años y un 60 % de 8 a 12; la mochila no puede subirlo más de 10 puntos (debate del remate).

    // Lo que se puede llevar al llegar a cada castillo: lo de los castillos de antes y sus revanchas.
    const packs: Record<string, Backpack> = {
      'torre-restas': { big: ['varita'], small: ['pluma-aina'] },
      'castillo-decenas': { big: ['goma'], small: ['remache'] },
      'fortaleza-tablas': { big: ['goma'], small: ['remache'] },
      'palacio-reparto': { big: ['goma', 'varita'], small: ['remache', 'eslabon-hierro'] },
    };
    const kitFor = (castle: string): DuelKit => {
      const until = CASTLES.findIndex((c) => c.id === castle);
      return duelKit(CASTLES.slice(0, Math.max(0, until)).reduce<CastlesState>((s, c) => winCastle(s, c.id), {}), 0);
    };
    for (const band of ['young', 'older'] as const) {
      const rate = (accuracy: number): number => {
        let won = 0;
        let total = 0;
        for (const castle of CASTLES) {
          const pack = packs[castle.id] ?? { big: [], small: [] };
          const g = duelGear({ pack: band === 'young' ? { big: pack.big.slice(0, 1), small: pack.small.slice(0, 1) } : pack, band, profile: createProfile() });
          for (let seed = 1; seed <= 60; seed += 1) {
            total += 1;
            const r = simulate({
              band,
              profile: createProfile(),
              seed,
              accuracy,
              policy: 'weakChaser',
              boss: { phases: GUARDIAN.phases, phaseHp: GUARDIAN.phaseHp },
              queue: castleExamQueue(castle.id, seed),
              guardian: true,
              smash: guardianSmash(castle, 0),
              kit: kitFor(castle.id),
              gear: g,
            });
            if (r.won) won += 1;
          }
        }
        return won / total;
      };
      expect(rate(0.4), `${band} 40 %`).toBeLessThanOrEqual(0.8);
      expect(rate(0.75), `${band} 75 %`).toBeGreaterThanOrEqual(0.95);
    }
  });

  it('nada depende de lo rápido que se responda: ninguna función de los artilugios recibe tiempo', () => {
    // Las funciones son puras y sus entradas no llevan tiempo (regla 3): mismo combate, mismo resultado.
    const g = duelGear({ pack: { big: ['varita'], small: ['pluma-aina'] }, band: 'young', profile: AT_CARRY });
    const a = simulate({ band: 'young', creature: WILD[0]!, profile: AT_CARRY, seed: 9, accuracy: 0.7, policy: 'careless', gear: g });
    const b = simulate({ band: 'young', creature: WILD[0]!, profile: AT_CARRY, seed: 9, accuracy: 0.7, policy: 'careless', gear: g });
    expect(a).toEqual(b);
  });
});
