import { isIconId } from '@kalku/art';
import { describe, expect, it } from 'vitest';
import { createProfile, SKILLS, type MasteryProfile, type SkillId } from '@kalku/exercises';
import {
  checkMania,
  createMania,
  CREATURES,
  creatureMania,
  DUEL,
  duelButtons,
  FAMILIES,
  FAMILY_MANIA,
  gestureGain,
  BASE_KIT,
  creatureAction,
  isManiaTurn,
  knownOperators,
  levelSkill,
  MANIA_ICON,
  MANIA_IDS,
  maniaHit,
  maniaTypes,
  nextIntent,
  orderStep,
  type IntentContext,
  type IntentId,
  type ManiaChallenge,
  type ManiaId,
} from '../src/index.js';

function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

const LEVELS: { name: string; profile: MasteryProfile; max: number }[] = [
  { name: 'empieza', profile: createProfile(), max: 10 },
  { name: 'llevando', profile: profileAt('add-within-20-carry'), max: 20 },
  { name: 'cien', profile: profileAt('add-within-100-carry'), max: 100 },
  { name: 'tablas', profile: profileAt('mult-6-7'), max: 100 },
  { name: 'división', profile: profileAt('div-tables'), max: 100 },
];

const SAMPLES = 1500;

/** Muchas manías de un tipo con semillas fijas, en cada nivel y edad. */
function each(mania: ManiaId, check: (c: ManiaChallenge, level: (typeof LEVELS)[number], band: 'young' | 'older') => void): void {
  for (const level of LEVELS) {
    for (const band of ['young', 'older'] as const) {
      for (let seed = 1; seed <= SAMPLES / 5; seed += 1) check(createMania(mania, level.profile, seed * 7919, band), level, band);
    }
  }
}

describe('manías de cada familia (#216)', () => {
  it('una manía por familia, con su icono; cada criatura tiene la suya (de los datos o de su familia)', () => {
    for (const family of FAMILIES) expect(MANIA_IDS).toContain(FAMILY_MANIA[family.id]);
    expect(new Set(Object.values(FAMILY_MANIA)).size).toBe(FAMILIES.length);
    for (const id of MANIA_IDS) expect(isIconId(MANIA_ICON[id])).toBe(true);
    for (const c of CREATURES) expect(creatureMania(c)).toBe(c.mania ?? FAMILY_MANIA[c.family]);
    expect(creatureMania({ family: 'sumus', mania: 'order' })).toBe('order');
  });

  it('con la misma semilla y el mismo perfil sale la misma manía', () => {
    for (const id of MANIA_IDS) {
      for (const level of LEVELS) expect(createMania(id, level.profile, 42, 'older')).toEqual(createMania(id, level.profile, 42, 'older'));
    }
  });

  it('las operaciones del niño: siempre la suma, y las que aprende o domina', () => {
    expect(knownOperators(createProfile())).toEqual(['+']);
    expect(knownOperators(profileAt('mult-6-7'))).toEqual(['+', '-', '*']);
    expect(levelSkill(profileAt('mult-6-7'), '+')).toBe('add-within-100-carry');
    expect(levelSkill(createProfile(), '*')).toBeUndefined();
  });

  it('Sumus salta por la recta: cae en el resultado, delante de donde está, y la respuesta está entre las marcas ordenadas', () => {
    each('jump', (c, level) => {
      if (c.kind !== 'jump') throw new Error(c.kind);
      expect(c.answer).toBe(c.from + c.jump);
      expect(c.jump).toBeGreaterThan(0);
      expect(c.marks).toContain(c.answer);
      expect(c.marks.length).toBe(5);
      expect(new Set(c.marks).size).toBe(c.marks.length);
      expect([...c.marks].sort((a, b) => a - b)).toEqual(c.marks);
      for (const m of c.marks) expect(m).toBeGreaterThan(c.from);
      // Números de su nivel: un niño que empieza no ve números de tres cifras.
      expect(c.answer).toBeLessThanOrEqual(level.max);
      expect(checkMania(c, c.answer)).toBe(true);
      expect(checkMania(c, c.answer + 1)).toBe(false);
    });
  });

  it('Restus se esconde: cuatro nubes distintas, tres dan lo mismo y una no', () => {
    each('hide', (c) => {
      if (c.kind !== 'hide') throw new Error(c.kind);
      expect(c.clouds).toHaveLength(4);
      expect(new Set(c.clouds.map((x) => x.text)).size).toBe(4);
      expect(c.clouds.filter((x) => x.value === c.value)).toHaveLength(3);
      expect(c.clouds[c.answer]?.value).not.toBe(c.value);
      for (const cloud of c.clouds) {
        // Lo que dice la nube es verdad: se calcula y da su valor.
        const m = /^(\d+) ([+−×÷]) (\d+)$/.exec(cloud.text);
        expect(m, cloud.text).not.toBeNull();
        const [a, op, b] = [Number(m?.[1]), m?.[2], Number(m?.[3])];
        const v = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
        expect(v, cloud.text).toBe(cloud.value);
        expect(Number.isInteger(v)).toBe(true);
      }
      expect(checkMania(c, c.answer)).toBe(true);
      expect(checkMania(c, (c.answer + 1) % 4)).toBe(false);
    });
  });

  it('las nubes solo usan operaciones que el niño ya conoce', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const c = createMania('hide', createProfile(), seed, 'young');
      if (c.kind !== 'hide') throw new Error(c.kind);
      for (const cloud of c.clouds) expect(cloud.text).toMatch(/\+/);
    }
  });

  it('Multiplus crece: una serie de su tabla y el siguiente, entre tres opciones', () => {
    each('grow', (c, level) => {
      if (c.kind !== 'grow') throw new Error(c.kind);
      expect(c.series).toHaveLength(3);
      const [a, b, d] = c.series as [number, number, number];
      expect(b - a).toBe(c.step);
      expect(d - b).toBe(c.step);
      expect(c.answer).toBe(d + c.step);
      expect(c.options).toContain(c.answer);
      expect(c.options).toHaveLength(3);
      expect(new Set(c.options).size).toBe(3);
      expect(c.answer).toBeLessThanOrEqual(Math.max(level.max, 130));
    });
    // Sin tablas aún, cuenta de 2 en 2.
    const young = createMania('grow', createProfile(), 3, 'young');
    expect(young.kind === 'grow' && young.step).toBe(2);
  });

  it('Repartus se parte: trozos iguales y sin resto; sin división aún, en dos mitades', () => {
    each('split', (c, level) => {
      if (c.kind !== 'split') throw new Error(c.kind);
      expect(c.whole).toBe(c.parts * c.answer);
      expect(c.parts).toBeGreaterThanOrEqual(2);
      if (levelSkill(level.profile, '/') === undefined) expect(c.parts).toBe(2);
      expect(c.options).toContain(c.answer);
      expect(new Set(c.options).size).toBe(c.options.length);
      for (const o of c.options) expect(o).toBeGreaterThanOrEqual(1);
    });
  });

  it('Problemus ataca con una historia: la operación está entre las opciones; de 5 a 8 años, solo suma y resta', () => {
    each('story', (c, _level, band) => {
      if (c.kind !== 'story') throw new Error(c.kind);
      expect(c.story.es.length).toBeGreaterThan(10);
      expect(c.story.ca.length).toBeGreaterThan(10);
      expect(c.options).toContain(c.answer);
      expect(c.options.length).toBeGreaterThanOrEqual(2);
      if (band === 'young') expect(c.options.every((op) => op === '+' || op === '-' || op === c.answer)).toBe(true);
      expect(checkMania(c, c.answer)).toBe(true);
    });
  });

  it('Tachones en grupo: números distintos, nunca ya ordenados; se tocan de menor a mayor', () => {
    each('order', (c, level, band) => {
      if (c.kind !== 'order') throw new Error(c.kind);
      expect(c.numbers).toHaveLength(band === 'young' ? 3 : 4);
      expect(new Set(c.numbers).size).toBe(c.numbers.length);
      expect(c.numbers).not.toEqual(c.answer);
      expect(c.answer).toEqual([...c.numbers].sort((a, b) => a - b));
      for (const n of c.numbers) expect(n).toBeLessThanOrEqual(level.max);
      expect(orderStep(c, [], c.answer[0] as number)).toBe(true);
      expect(orderStep(c, [], c.answer[1] as number)).toBe(false);
      expect(checkMania(c, c.answer)).toBe(true);
      expect(checkMania(c, c.numbers)).toBe(false);
    });
  });

  it('se escribe tras fallar eligiendo solo si la respuesta es un número', () => {
    const p = createProfile();
    expect(MANIA_IDS.filter((id) => maniaTypes(createMania(id, p, 1, 'older')))).toEqual(['jump', 'grow', 'split']);
  });
});

describe('la manía en el duelo (#216)', () => {
  const base: IntentContext = { band: 'young', who: 'sumus', previous: 'attack', turn: 0, phase: 0, tutorial: false, guardable: [], weakTo: '-', mania: true };

  it('sale en el segundo turno y luego cada tres; nunca en el jefe, el primer combate, aturdida o tras cargar', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].filter(isManiaTurn)).toEqual([1, 4, 7]);
    const rng = { next: () => 0.5, int: (a: number) => a, pick: <T>(xs: readonly T[]) => xs[0] as T, chance: () => false } as never;
    expect(nextIntent({ ...base, turn: 1 }, rng).id).toBe('mania');
    expect(nextIntent({ ...base, turn: 1, mania: false }, rng).id).not.toBe('mania');
    expect(nextIntent({ ...base, turn: 1, who: 'boss' }, rng).id).not.toBe('mania');
    expect(nextIntent({ ...base, turn: 1, tutorial: true }, rng).id).not.toBe('mania');
    expect(nextIntent({ ...base, turn: 1, stunned: true }, rng).id).toBe('stun');
    expect(nextIntent({ ...base, turn: 1, previous: 'charge' }, rng).id).toBe('smash');
  });

  it('la manía es su golpe: pillarla lo para (sin rebote ni cura); sin pillarla, −1 ♥ como un ataque', () => {
    expect(creatureAction('mania' as IntentId, undefined)).toEqual({ hearts: 1, blocked: false, bounce: 0, heal: 0 });
    for (const kind of ['blue', 'red', 'gold'] as const) {
      expect(creatureAction('mania', { kind, firstTry: true })).toEqual({ hearts: 0, blocked: true, bounce: 0, heal: 0 });
    }
    // La Cadena no la corta: solo corta cargar y el golpe fuerte.
    expect(creatureAction('mania', undefined, true).hearts).toBe(1);
  });

  it('el botón de la manía ocupa el sitio del Escudo; pega como lo que aprende y a la primera carga 1', () => {
    expect(duelButtons({ band: 'older', cards: 2, chainReady: true, rescue: true, mania: true })).toEqual(['mania', 'card0', 'card1', 'chain', 'rescue']);
    expect(duelButtons({ band: 'young', cards: 2, chainReady: false, rescue: false, mania: true })).toEqual(['mania', 'card0', 'card1']);
    expect(maniaHit({ solved: true })).toBe(DUEL.damage.current);
    expect(maniaHit({ solved: false })).toBe(0);
    expect(gestureGain({ gesture: 'mania', slot: 'current', firstTry: true }, BASE_KIT)).toBe(1);
    expect(gestureGain({ gesture: 'mania', slot: 'current', firstTry: false }, BASE_KIT)).toBe(0);
  });
});
