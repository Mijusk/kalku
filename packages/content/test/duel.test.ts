import { describe, expect, it } from 'vitest';
import { createRng } from '@kalku/exercises';
import { castSpell, counterSpell, DUEL, endTurn, FAMILIES, nextIntent, spellsFor, spellSlot, type IntentContext, type IntentId } from '../src/index.js';

const base: IntentContext = { band: 'older', who: 'sumus', previous: 'attack', stopped: false, hurt: true, turn: 0, phase: 0, tutorial: false };

/** Muchos turnos seguidos de una criatura, como en un combate largo. */
function run(ctx: Partial<IntentContext>, turns = 2000, seed = 7): IntentId[] {
  const rng = createRng(seed);
  const out: IntentId[] = [];
  let previous: IntentId | undefined = ctx.previous;
  for (let turn = 0; turn < turns; turn += 1) {
    const intent = nextIntent({ ...base, ...ctx, previous, turn }, rng);
    out.push(intent);
    previous = intent;
  }
  return out;
}

describe('duelo: lo que anuncia la criatura', () => {
  it('los de 5–8 años tienen tres hechizos y los de 8–12, cuatro', () => {
    expect(spellsFor('young')).toEqual(['chispa', 'rayo', 'escudo']);
    expect(spellsFor('older')).toEqual(['chispa', 'rayo', 'escudo', 'enredo']);
    expect(spellSlot('rayo')).toBe('challenge');
    expect(spellSlot('escudo')).toBe('review');
    expect(spellSlot('chispa')).toBe('current');
    expect(spellSlot('enredo')).toBe('current');
  });

  it('empieza atacando y en el primer combate solo ataca', () => {
    expect(nextIntent({ ...base, previous: undefined }, createRng(1))).toBe('attack');
    expect(run({ tutorial: true }, 200).every((i) => i === 'attack')).toBe(true);
  });

  it('tras cargar siempre llega el golpe fuerte, salvo que el Enredo la frene', () => {
    for (const who of [...FAMILIES.map((f) => f.id), 'boss' as const]) {
      expect(nextIntent({ ...base, who, previous: 'charge' }, createRng(3))).toBe('smash');
      expect(nextIntent({ ...base, who, previous: 'charge', stopped: true }, createRng(3))).not.toBe('smash');
    }
    // Y nunca hay un golpe fuerte sin carga antes.
    for (const band of ['young', 'older'] as const) {
      for (const family of FAMILIES) {
        const seq = run({ band, who: family.id });
        seq.forEach((intent, i) => {
          if (intent === 'smash') expect(seq[i - 1]).toBe('charge');
        });
      }
    }
  });

  it('cada familia se comporta distinto y nunca se cura con la vida llena', () => {
    const share = (seq: IntentId[], id: IntentId): number => seq.filter((i) => i === id).length / seq.length;
    const sumus = run({ who: 'sumus' });
    const restus = run({ who: 'restus' });
    expect(share(sumus, 'charge')).toBeGreaterThan(share(restus, 'charge'));
    expect(share(restus, 'hide')).toBeGreaterThan(share(sumus, 'hide'));
    expect(run({ who: 'multiplus', hurt: false }).includes('heal')).toBe(false);
    // No se esconde dos veces seguidas.
    restus.forEach((intent, i) => {
      if (intent === 'hide') expect(restus[i - 1]).not.toBe('hide');
    });
  });

  it('los de 5–8 años solo ven atacar, cargar y el golpe fuerte', () => {
    for (const family of FAMILIES) {
      expect(new Set(run({ band: 'young', who: family.id }))).toEqual(new Set(['attack', 'charge', 'smash']));
    }
  });

  it('el jefe sigue un patrón fijo por fase que se repite', () => {
    const phase0 = Array.from({ length: 8 }, (_, turn) => nextIntent({ ...base, who: 'boss', turn, previous: turn === 0 ? undefined : 'attack' }, createRng(turn)));
    expect(phase0.slice(0, 4)).toEqual(phase0.slice(4, 8));
    // Con la misma semilla o con otra, el patrón es el mismo: se puede aprender.
    expect(nextIntent({ ...base, who: 'boss', turn: 1, phase: 1 }, createRng(1))).toBe(nextIntent({ ...base, who: 'boss', turn: 1, phase: 1 }, createRng(99)));
  });

  it('es reproducible con la misma semilla', () => {
    expect(run({ who: 'problemus' }, 50, 42)).toEqual(run({ who: 'problemus' }, 50, 42));
  });
});

describe('duelo: hechizos y final del turno', () => {
  it('cada hechizo hace su daño, con la debilidad', () => {
    expect(castSpell('chispa', 'attack', 1).damage).toBe(DUEL.damage.chispa);
    expect(castSpell('rayo', 'attack', 1.5).damage).toBe(Math.round(DUEL.damage.rayo * 1.5));
    expect(castSpell('escudo', 'attack', 1)).toEqual({ damage: 0, dodged: false, stopped: false, shield: true });
  });

  it('escondida, la Chispa y el Rayo no le dan, pero el Enredo sí y la saca', () => {
    expect(castSpell('chispa', 'hide', 1)).toMatchObject({ damage: 0, dodged: true });
    expect(castSpell('rayo', 'hide', 1)).toMatchObject({ damage: 0, dodged: true });
    expect(castSpell('enredo', 'hide', 1)).toMatchObject({ damage: DUEL.damage.enredo, dodged: false, stopped: true });
  });

  it('el Enredo frena cargar y curarse, pero no un ataque', () => {
    expect(castSpell('enredo', 'charge', 1).stopped).toBe(true);
    expect(castSpell('enredo', 'heal', 1).stopped).toBe(true);
    expect(castSpell('enredo', 'attack', 1).stopped).toBe(false);
    expect(endTurn('heal', { stopped: true, shield: false, smashLanded: false }).heal).toBe(0);
    expect(endTurn('heal', { stopped: false, shield: false, smashLanded: false }).heal).toBe(DUEL.heal);
  });

  it('el golpe fuerte rebota en el escudo; sin escudo, acertando se esquiva', () => {
    expect(endTurn('smash', { stopped: false, shield: true, smashLanded: false })).toEqual({ bounce: DUEL.bounce, dodgedSmash: false, heal: 0 });
    expect(endTurn('smash', { stopped: false, shield: false, smashLanded: false })).toEqual({ bounce: 0, dodgedSmash: true, heal: 0 });
    // Si ya cayó por un fallo, no vuelve a caer al acabar el turno.
    expect(endTurn('smash', { stopped: false, shield: true, smashLanded: true }).bounce).toBe(0);
  });

  it('acertar nunca cuesta corazones: solo el fallo, y el golpe fuerte quita 2', () => {
    expect(DUEL.missHearts.smash).toBe(2);
    for (const id of ['attack', 'charge', 'heal', 'hide'] as const) expect(DUEL.missHearts[id]).toBe(1);
    for (const spell of spellsFor('older')) for (const intent of ['attack', 'charge', 'smash', 'heal', 'hide'] as const) {
      expect(castSpell(spell, intent, 1).damage).toBeGreaterThanOrEqual(0);
    }
  });

  it('la pista para los pequeños es el hechizo que mejor contesta', () => {
    expect(counterSpell('smash', spellsFor('young'))).toBe('escudo');
    expect(counterSpell('charge', spellsFor('young'))).toBe('escudo');
    expect(counterSpell('attack', spellsFor('young'))).toBe('chispa');
    expect(counterSpell('heal', spellsFor('older'))).toBe('enredo');
  });
});
