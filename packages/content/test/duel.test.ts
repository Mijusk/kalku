import { describe, expect, it } from 'vitest';
import { createProfile, createRng, SKILLS, type MasteryProfile, type Rng, type SkillId } from '@kalku/exercises';
import {
  canRescue,
  rescuableDamage,
  CREATURES,
  creatureAction,
  DUEL,
  FAMILIES,
  HEARTS,
  nextIntent,
  spellBook,
  spellEffect,
  spellReady,
  startHearts,
  suggestSpell,
  takeHit,
  useShield,
  weakOperator,
  guardableOperators,
  type CreatureDefinition,
  type Intent,
  type IntentContext,
  type IntentId,
  type Spell,
} from '../src/index.js';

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

type Policy = 'plain' | 'smart';

/**
 * Un combate entero simulado. `accuracy` es la probabilidad de acertar cada
 * intento; `plain` usa siempre la primera operación que le hace daño (sin
 * mirar debilidades ni escudos) y `smart` lee a la criatura.
 */
interface BattleResult {
  won: boolean;
  turns: number;
  slots: Spell['slot'][];
  /** Corazones que le quedan al acabar. */
  hearts: number;
}

function battle(o: {
  band: 'young' | 'older';
  creature: CreatureDefinition;
  profile: MasteryProfile;
  seed: number;
  accuracy: number;
  policy: Policy;
  /** Corazones con los que empieza (sin dato, llenos). */
  hearts?: number;
}): BattleResult {
  const rng: Rng = createRng(o.seed);
  const spells = spellBook(o.profile);
  const weakTo = weakOperator(o.creature);
  const guardable = guardableOperators(spells);
  let hearts = startHearts(o.band, o.hearts);
  let hp = o.creature.hp;
  const slots: Spell['slot'][] = [];
  const end = (won: boolean, turns: number): BattleResult => ({ won, turns, slots, hearts: hearts.hearts });
  let intent = nextIntent({ band: o.band, who: o.creature.family, previous: undefined, turn: 0, phase: 0, tutorial: false, guardable, weakTo }, rng);
  let last: Spell | undefined;
  for (let turn = 1; turn < 200; turn += 1) {
    const ctx = { weakTo, intent: intent.id, guard: intent.guard };
    const ready = spells.filter((s) => spellReady(s, last));
    const attacks = ready.filter((s) => s.id !== 'escudo');
    let spell: Spell;
    if (o.policy === 'plain') {
      // Operaciones antes que el Rayo, y la primera que le haga daño.
      spell = [...attacks.filter((s) => s.id !== 'rayo'), ...attacks.filter((s) => s.id === 'rayo')].find((s) => spellEffect(s, ctx).damage > 0) ?? (ready[0] as Spell);
    } else {
      const idea = suggestSpell(spells, ctx, hearts.shield, last);
      const best = [...attacks].sort((a, b) => spellEffect(b, ctx).damage - spellEffect(a, ctx).damage)[0] as Spell;
      spell = ready.find((s) => s.id === idea) ?? best;
    }
    last = spell;
    // Si ya se puede rescatar, se rescata (si acierta, el combate acaba bien).
    if (canRescue(o.creature, hp, o.creature.hp)) {
      if ([rng.chance(o.accuracy), rng.chance(o.accuracy), rng.chance(o.accuracy)].some(Boolean)) return end(true, turn);
      spell = spells.find((s) => s.id === 'escudo') as Spell;
    }
    slots.push(spell.slot);
    // Hasta tres intentos; acertar con ayuda deja el hechizo a medias.
    const tries = [rng.chance(o.accuracy), rng.chance(o.accuracy), rng.chance(o.accuracy)];
    const firstTry = tries[0] === true;
    const solved = tries.some(Boolean);
    if (solved) {
      const effect = spellEffect(spell, { ...ctx, helped: !firstTry });
      if (effect.shield) hearts = { ...hearts, shield: true };
      hp -= rescuableDamage(hp, o.creature.hp, effect.damage);
    }
    if (hp <= 0) return end(true, turn);
    const act = creatureAction(intent.id, hearts.shield);
    if (act.blocked) hearts = useShield(hearts);
    hp -= rescuableDamage(hp, o.creature.hp, act.bounce);
    if (act.hearts > 0) hearts = takeHit(hearts, act.hearts).state;
    if (hp <= 0) return end(true, turn);
    if (hearts.hearts <= 0) return end(false, turn);
    intent = nextIntent({ band: o.band, who: o.creature.family, previous: intent.id, turn, phase: 0, tutorial: false, guardable, weakTo }, rng);
  }
  return end(false, 200);
}

/**
 * El jefe entero: tres fases de `DUEL.bossPhaseHp`, con su patrón, y un amigo
 * que ayuda con 8 al cambiar de fase. Los corazones no se rellenan.
 */
function bossBattle(o: { band: 'young' | 'older'; profile: MasteryProfile; seed: number; accuracy: number }): { won: boolean; hearts: number } {
  const rng: Rng = createRng(o.seed);
  const spells = spellBook(o.profile);
  const guardable = guardableOperators(spells);
  let hearts = startHearts(o.band, undefined);
  let last: Spell | undefined;
  for (let phase = 0; phase < 3; phase += 1) {
    let hp = DUEL.bossPhaseHp - (phase > 0 ? 8 : 0);
    let intent = nextIntent({ band: o.band, who: 'boss', previous: undefined, turn: 0, phase, tutorial: false, guardable, weakTo: undefined }, rng);
    for (let turn = 1; hp > 0; turn += 1) {
      const ctx = { weakTo: undefined, intent: intent.id, guard: intent.guard };
      const ready = spells.filter((s) => spellReady(s, last));
      const idea = suggestSpell(spells, ctx, hearts.shield, last);
      const best = [...ready.filter((s) => s.id !== 'escudo')].sort((a, b) => spellEffect(b, ctx).damage - spellEffect(a, ctx).damage)[0] as Spell;
      const spell = ready.find((s) => s.id === idea) ?? best;
      last = spell;
      const tries = [rng.chance(o.accuracy), rng.chance(o.accuracy), rng.chance(o.accuracy)];
      if (tries.some(Boolean)) {
        const effect = spellEffect(spell, { ...ctx, helped: tries[0] !== true });
        if (effect.shield) hearts = { ...hearts, shield: true };
        hp -= effect.damage;
      }
      if (hp <= 0) break;
      const act = creatureAction(intent.id, hearts.shield);
      if (act.blocked) hearts = useShield(hearts);
      hp -= act.bounce;
      if (act.hearts > 0) hearts = takeHit(hearts, act.hearts).state;
      if (hearts.hearts <= 0) return { won: false, hearts: 0 };
      intent = nextIntent({ band: o.band, who: 'boss', previous: intent.id, turn, phase, tutorial: false, guardable, weakTo: undefined }, rng);
    }
  }
  return { won: true, hearts: hearts.hearts };
}

/** Criaturas que puede encontrarse un niño con ese perfil (de su operación o anteriores). */
const WILD = CREATURES.filter((c) => c.boss !== true);

describe('duelo de operaciones: los hechizos', () => {
  it('al empezar solo hay suma, el Rayo de reto y el Escudo', () => {
    const book = spellBook(BEGINNER);
    expect(book.map((s) => s.id)).toEqual(['add', 'rayo', 'escudo']);
    expect(book[0]).toMatchObject({ skill: 'add-within-10', slot: 'current', operator: '+' });
    // El Rayo es una cuenta más difícil, sin operación: ni debilidad ni guardia.
    expect(book[1]).toMatchObject({ skill: 'sub-within-10', slot: 'challenge', operator: undefined });
  });

  it('cada operación pide lo de ahora si toca y, si no, lo más alto que ya domina', () => {
    const book = spellBook(AT_TABLES);
    expect(book.map((s) => s.id)).toEqual(['add', 'sub', 'mult', 'rayo', 'escudo']);
    expect(book.find((s) => s.id === 'add')).toMatchObject({ skill: 'add-within-100-carry', slot: 'review' });
    expect(book.find((s) => s.id === 'sub')).toMatchObject({ skill: 'sub-within-100-borrow', slot: 'review' });
    expect(book.find((s) => s.id === 'mult')).toMatchObject({ skill: 'mult-6-7', slot: 'current' });
    expect(book.find((s) => s.id === 'escudo')).toMatchObject({ skill: 'mult-6-7', slot: 'current' });
  });

  it('si lo de ahora es de pensar (problemas, decenas…), sale el hechizo 💡', () => {
    const book = spellBook(profileAt('word-problems-within-10'));
    expect(book.find((s) => s.id === 'think')).toMatchObject({ skill: 'word-problems-within-10', slot: 'current', operator: undefined });
  });

  it('en una prueba o un rato de clase solo hay un hechizo, con la habilidad obligada', () => {
    const book = spellBook(AT_TABLES, { forced: 'sub-within-20-borrow' });
    expect(book.map((s) => [s.id, s.skill])).toEqual([
      ['sub', 'sub-within-20-borrow'],
      ['escudo', 'sub-within-20-borrow'],
    ]);
    expect(spellBook(BEGINNER, { shield: false }).some((s) => s.id === 'escudo')).toBe(false);
  });

  it('la operación contraria hace el doble, la protegida no hace nada y con ayuda sale a medias', () => {
    const [add, sub] = spellBook(AT_CARRY) as [Spell, Spell];
    const vsSumus = { weakTo: '-' as const, intent: 'attack' as const, guard: undefined };
    expect(spellEffect(add, vsSumus)).toEqual({ damage: DUEL.damage.normal, guarded: false, weak: false, shield: false });
    expect(spellEffect(sub, vsSumus)).toMatchObject({ damage: DUEL.damage.normal * 2, weak: true });
    expect(spellEffect(sub, { ...vsSumus, intent: 'guard', guard: '-' })).toMatchObject({ damage: 0, guarded: true, weak: false });
    expect(spellEffect(add, { ...vsSumus, helped: true }).damage).toBe(DUEL.damage.normal / 2);
    const rayo = spellBook(AT_CARRY).find((s) => s.id === 'rayo') as Spell;
    expect(spellEffect(rayo, { weakTo: undefined, intent: 'attack', guard: undefined }).damage).toBe(DUEL.damage.rayo);
  });

  it('el Escudo no hace daño: para el siguiente golpe y el golpe fuerte rebota', () => {
    const shield = spellBook(BEGINNER).find((s) => s.id === 'escudo') as Spell;
    expect(spellEffect(shield, { weakTo: '-', intent: 'attack', guard: undefined })).toEqual({ damage: 0, guarded: false, weak: false, shield: true });
    expect(creatureAction('attack', true)).toEqual({ hearts: 0, blocked: true, bounce: 0 });
    expect(creatureAction('smash', true)).toEqual({ hearts: 0, blocked: true, bounce: DUEL.bounce });
    expect(creatureAction('smash', false)).toEqual({ hearts: 2, blocked: false, bounce: 0 });
    expect(creatureAction('guard', false).hearts).toBe(1);
    expect(creatureAction('rest', true)).toEqual({ hearts: 0, blocked: false, bounce: 0 });
    expect(creatureAction('charge', false).hearts).toBe(0);
  });

  it('los repasos y el Rayo se recargan con un turno de lo que está aprendiendo', () => {
    const book = spellBook(AT_TABLES);
    const byId = (id: string): Spell => book.find((s) => s.id === id) as Spell;
    expect(spellReady(byId('mult'), byId('mult'))).toBe(true);
    expect(spellReady(byId('escudo'), byId('sub'))).toBe(true);
    expect(spellReady(byId('sub'), byId('sub'))).toBe(false);
    expect(spellReady(byId('rayo'), byId('add'))).toBe(false);
    expect(spellReady(byId('sub'), byId('mult'))).toBe(true);
    expect(spellReady(byId('rayo'), byId('escudo'))).toBe(true);
    expect(spellReady(byId('add'), undefined)).toBe(true);
  });

  it('un golpe nunca se salta el momento de rescatar: la deja con 1 de vida', () => {
    expect(rescuableDamage(30, 30, 10)).toBe(10);
    expect(rescuableDamage(10, 30, 10)).toBe(9);
    expect(rescuableDamage(20, 20, 20)).toBe(19);
    // Ya casi sin chispa (25 % o menos), se puede rematar.
    expect(rescuableDamage(5, 20, 10)).toBe(5);
    expect(rescuableDamage(0, 20, 10)).toBe(0);
  });

  it('la bombilla de los pequeños: Escudo contra el golpe fuerte y, si no, el hechizo que más daño hace', () => {
    const book = spellBook(AT_CARRY);
    expect(suggestSpell(book, { weakTo: '-', intent: 'smash', guard: undefined }, false)).toBe('escudo');
    expect(suggestSpell(book, { weakTo: '-', intent: 'smash', guard: undefined }, true)).toBe('sub');
    expect(suggestSpell(book, { weakTo: '-', intent: 'attack', guard: undefined }, false)).toBe('sub');
    // Si la resta se está recargando, no hay bombilla en ella.
    const sub = book.find((s) => s.id === 'sub');
    expect(suggestSpell(book, { weakTo: '-', intent: 'attack', guard: undefined }, false, sub)).toBeUndefined();
    // Sin debilidad, todos igual: sin bombilla.
    expect(suggestSpell(book, { weakTo: undefined, intent: 'attack', guard: undefined }, false)).toBeUndefined();
  });
});

describe('duelo de operaciones: lo que anuncia la criatura', () => {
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
      const boss = Array.from({ length: 3 }, (_, phase) => run({ band, who: 'boss', phase, previous: undefined }, 40).map((i) => i.id)).flat();
      boss.forEach((intent, i) => {
        if (intent === 'smash') expect(boss[i - 1]).toBe('charge');
      });
    }
  });

  it('se protege de una operación de repaso del niño, más a menudo de su debilidad, y nunca de lo de ahora', () => {
    const guards = run({ who: 'restus', weakTo: '+', guardable: ['+', '-', '*'] }).filter((i) => i.id === 'guard');
    expect(guards.length).toBeGreaterThan(100);
    expect(guards.every((g) => g.guard !== undefined && ['+', '-', '*'].includes(g.guard))).toBe(true);
    expect(guards.filter((g) => g.guard === '+').length / guards.length).toBeGreaterThan(0.5);
    // Sin repasos no tiene de qué protegerse.
    expect(run({ who: 'restus', guardable: [] }).some((i) => i.id === 'guard')).toBe(false);
    // Lo de ahora (multiplicar) nunca se puede proteger; los repasos sí.
    expect(guardableOperators(spellBook(AT_TABLES))).toEqual(['+', '-']);
    expect(guardableOperators(spellBook(AT_TABLES, { forced: 'add-within-10' }))).toEqual([]);
    // Nunca dos veces seguidas.
    const seq = run({ who: 'repartus', guardable: ['+', '-', '*', '/'] }).map((i) => i.id);
    seq.forEach((id, i) => {
      if (id === 'guard') expect(seq[i - 1]).not.toBe('guard');
    });
  });

  it('cada familia se comporta distinto, y los de 5–8 años solo ven atacar, cargar y descansar', () => {
    const share = (seq: Intent[], id: IntentId): number => seq.filter((i) => i.id === id).length / seq.length;
    expect(share(run({ who: 'sumus' }), 'charge')).toBeGreaterThan(share(run({ who: 'restus' }), 'charge'));
    expect(share(run({ who: 'restus' }), 'guard')).toBeGreaterThan(share(run({ who: 'sumus' }), 'guard'));
    for (const family of FAMILIES) {
      expect(new Set(run({ band: 'young', who: family.id, guardable: ['+', '-'] }).map((i) => i.id))).toEqual(new Set(['attack', 'charge', 'smash', 'rest']));
    }
  });

  it('el jefe sigue un patrón fijo por fase que se repite y se puede aprender', () => {
    const phase0 = Array.from({ length: 8 }, (_, turn) => nextIntent({ ...base, who: 'boss', turn, previous: turn === 0 ? undefined : 'attack' }, createRng(turn)).id);
    expect(phase0.slice(0, 4)).toEqual(phase0.slice(4, 8));
    expect(nextIntent({ ...base, who: 'boss', turn: 3, phase: 2 }, createRng(1)).id).toBe(nextIntent({ ...base, who: 'boss', turn: 3, phase: 2 }, createRng(99)).id);
  });

  it('es reproducible con la misma semilla', () => {
    expect(run({ who: 'problemus' }, 50, 42)).toEqual(run({ who: 'problemus' }, 50, 42));
  });
});

describe('duelo de operaciones: combates simulados', () => {
  const cases = [
    { band: 'young' as const, profile: BEGINNER },
    { band: 'young' as const, profile: AT_CARRY },
    { band: 'older' as const, profile: AT_CARRY },
    { band: 'older' as const, profile: AT_TABLES },
    { band: 'older' as const, profile: AT_DIVISION },
  ];

  it('acertando todo a la primera con hechizos normales se gana siempre, contra cualquier criatura', () => {
    for (const { band, profile } of cases) {
      for (const creature of WILD) {
        for (let seed = 1; seed <= 60; seed += 1) {
          expect(battle({ band, creature, profile, seed, accuracy: 1, policy: 'plain' }).won, `${band} ${creature.id} ${seed}`).toBe(true);
        }
      }
    }
    // Lo peor que puede pasar: un golpe por turno. Hay corazones para todos los turnos que hacen falta.
    const maxHp = Math.max(...WILD.map((c) => c.hp));
    expect(Math.ceil(maxHp / DUEL.damage.normal)).toBeLessThanOrEqual(Math.min(HEARTS.base.young, HEARTS.base.older));
  });

  it('con un 75 % de aciertos se gana la gran mayoría, y leyendo a la criatura todavía más', () => {
    for (const { band, profile } of cases) {
      let plain = 0;
      let smart = 0;
      let total = 0;
      for (const creature of WILD) {
        for (let seed = 1; seed <= 40; seed += 1) {
          total += 1;
          if (battle({ band, creature, profile, seed, accuracy: 0.75, policy: 'plain' }).won) plain += 1;
          if (battle({ band, creature, profile, seed, accuracy: 0.75, policy: 'smart' }).won) smart += 1;
        }
      }
      expect(plain / total, `${band} normal`).toBeGreaterThan(0.85);
      expect(smart / total, `${band} leyendo`).toBeGreaterThanOrEqual(plain / total);
    }
  });

  it('aunque busque siempre la debilidad, sigue practicando lo que está aprendiendo', () => {
    for (const { band, profile } of cases.slice(1)) {
      const slots: Spell['slot'][] = [];
      for (const creature of WILD) {
        for (let seed = 1; seed <= 20; seed += 1) slots.push(...battle({ band, creature, profile, seed, accuracy: 0.8, policy: 'smart' }).slots);
      }
      const current = slots.filter((s) => s === 'current').length / slots.length;
      expect(current, band).toBeGreaterThan(0.3);
    }
  });
});
