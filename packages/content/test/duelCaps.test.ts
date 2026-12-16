import { describe, expect, it } from 'vitest';
import { createProfile, createRng, SKILLS, type MasteryProfile, type SkillId, type Slot } from '@kalku/exercises';
import {
  CASTLES,
  castleExamQueue,
  CREATURES,
  duelGear,
  duelKit,
  EMPTY_METER,
  EXAM_QUESTIONS,
  expectedExtraHearts,
  GUARDIAN,
  guardianSmash,
  winCastle,
  type Backpack,
  type CastlesState,
  type DuelGear,
  type DuelKit,
  type GrowthStage,
} from '../src/index.js';
import { simulate, type Policy } from './duelSim.js';

/**
 * Jugador simulado y topes en la CI (#218; guion de 3.º, «Reglas que no se
 * rompen», y debate del duelo del 9 dic, «Cómo medir»). Combates con semilla
 * fija que juegan con las mismas funciones que la escena (`duelSim.ts`):
 * niños al 70, 75 y 85 % de aciertos, tres estrategias (cuidadoso, descuidado
 * y cazadebilidades), con y sin artilugios, y todos los Guardianes.
 */

function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

// Las del mapa: sin jefes ni el visitante Brinco, con el que no se combate (#180).
const WILD = CREATURES.filter((c) => c.boss !== true && c.visitor !== true);
const POLICIES: readonly Policy[] = ['careful', 'careless', 'weakChaser'];
const ACCURACIES = [0.7, 0.75, 0.85] as const;
const CASES = [
  { band: 'young' as const, profile: createProfile() },
  { band: 'young' as const, profile: profileAt('add-within-20-carry') },
  { band: 'older' as const, profile: profileAt('add-within-20-carry') },
  { band: 'older' as const, profile: profileAt('mult-6-7') },
  { band: 'older' as const, profile: profileAt('div-tables') },
];

interface Session {
  battles: number;
  won: number;
  trips: number;
  exercises: number;
  slots: Slot[];
  manias: number;
  caught: number;
  /** Combates de dos turnos o más (en los que ya pudo salir la manía). */
  longBattles: number;
}

/**
 * Diez minutos seguidos de combates normales, con los corazones y el
 * Chispómetro que quedan del anterior (6 s por cuenta, 1,5 s por turno de la
 * criatura y 15 s para llegar a cada una). Sin corazones, un viaje a Olivia.
 */
function session(o: { band: 'young' | 'older'; profile: MasteryProfile; policy: Policy; accuracy: number; seed: number; gear?: DuelGear; companion?: GrowthStage }): Session {
  const rng = createRng(o.seed);
  let hearts: number | undefined;
  let meter = EMPTY_METER;
  let seconds = 0;
  const out: Session = { battles: 0, won: 0, trips: 0, exercises: 0, slots: [], manias: 0, caught: 0, longBattles: 0 };
  while (seconds < 600) {
    const r = simulate({
      band: o.band,
      creature: rng.pick(WILD),
      profile: o.profile,
      seed: rng.int(1, 1e9),
      accuracy: o.accuracy,
      policy: o.policy,
      meter,
      ...(hearts !== undefined ? { hearts } : {}),
      ...(o.gear ? { gear: o.gear } : {}),
      ...(o.companion ? { companion: o.companion } : {}),
    });
    seconds += 15 + r.turns * 7.5;
    out.battles += 1;
    out.won += r.won ? 1 : 0;
    out.exercises += r.exercises;
    out.slots.push(...r.slots);
    out.manias += r.manias;
    out.caught += r.maniasCaught;
    if (r.turns >= 2) out.longBattles += 1;
    meter = r.meter;
    hearts = r.hearts;
    if (hearts <= 0) {
      out.trips += 1;
      hearts = undefined;
    }
  }
  return out;
}

/** Varias sesiones con semillas fijas, sumadas. */
function sessions(o: Omit<Parameters<typeof session>[0], 'seed'>, runs = 8): Session & { runs: number } {
  const all: Session & { runs: number } = { battles: 0, won: 0, trips: 0, exercises: 0, slots: [], manias: 0, caught: 0, longBattles: 0, runs };
  for (let seed = 1; seed <= runs; seed += 1) {
    const s = session({ ...o, seed: seed * 7919 });
    all.battles += s.battles;
    all.won += s.won;
    all.trips += s.trips;
    all.exercises += s.exercises;
    all.slots.push(...s.slots);
    all.manias += s.manias;
    all.caught += s.caught;
    all.longBattles += s.longBattles;
  }
  return all;
}

const share = (slots: readonly Slot[], slot: Slot): number => slots.filter((s) => s === slot).length / Math.max(1, slots.length);

describe('jugador simulado: topes del combate normal (#218)', () => {
  it('cuentas por combate: de 4 a 6 de media al 70–85 %, y ninguna estrategia baja de 3 ni pasa de 8', () => {
    // Hoy: el descuidado unas 4, el cazadebilidades 4,2 y el cuidadoso de 6,4 a 7 (antes de las manías, de 7,2 a 8,8).
    for (const { band, profile } of CASES) {
      for (const accuracy of ACCURACIES) {
        const means = POLICIES.map((policy) => {
          const s = sessions({ band, profile, policy, accuracy });
          const mean = s.exercises / s.battles;
          expect(mean, `${band} ${policy} ${accuracy}`).toBeGreaterThanOrEqual(3);
          expect(mean, `${band} ${policy} ${accuracy}`).toBeLessThanOrEqual(8);
          return mean;
        });
        const all = means.reduce((a, b) => a + b, 0) / means.length;
        expect(all, `${band} ${accuracy}`).toBeGreaterThanOrEqual(4);
        expect(all, `${band} ${accuracy}`).toBeLessThanOrEqual(6);
      }
    }
  });

  it('juegue como juegue, al menos un 55 % de lo que aprende y un 10 % de reto', () => {
    for (const { band, profile } of CASES.slice(1)) {
      for (const policy of POLICIES) {
        for (const accuracy of ACCURACIES) {
          const s = sessions({ band, profile, policy, accuracy }, 4);
          expect(share(s.slots, 'current'), `${band} ${policy} ${accuracy}`).toBeGreaterThanOrEqual(0.55);
          expect(share(s.slots, 'challenge'), `${band} ${policy} ${accuracy}`).toBeGreaterThanOrEqual(0.1);
        }
      }
    }
  });

  it('viajes a Olivia cada 10 minutos: el cuidadoso casi nunca y el descuidado de 2 a 5', () => {
    // Hoy: el cuidadoso 0; el descuidado de 3,1 a 4 (antes de las manías, de 2,6 a 3,5).
    for (const { band, profile } of CASES) {
      for (const accuracy of ACCURACIES) {
        const careful = sessions({ band, profile, policy: 'careful', accuracy });
        const careless = sessions({ band, profile, policy: 'careless', accuracy });
        expect(careful.trips / careful.runs, `${band} cuidadoso ${accuracy}`).toBeLessThanOrEqual(0.5);
        expect(careless.trips / careless.runs, `${band} descuidado ${accuracy}`).toBeGreaterThanOrEqual(2);
        expect(careless.trips / careless.runs, `${band} descuidado ${accuracy}`).toBeLessThanOrEqual(5);
      }
    }
  });

  it('leer a la criatura sirve: al 70–85 % el cuidadoso gana casi siempre y nadie baja del 70 %', () => {
    for (const { band, profile } of CASES) {
      for (const accuracy of ACCURACIES) {
        for (const policy of POLICIES) {
          const s = sessions({ band, profile, policy, accuracy });
          expect(s.won / s.battles, `${band} ${policy} ${accuracy}`).toBeGreaterThanOrEqual(policy === 'careful' ? 0.99 : 0.7);
        }
      }
    }
  });

  it('la manía sale en casi todos los combates de dos turnos o más, y quien la pilla la pilla casi siempre', () => {
    for (const { band, profile } of CASES) {
      const s = sessions({ band, profile, policy: 'careful', accuracy: 0.75 });
      expect(s.manias / s.longBattles, band).toBeGreaterThanOrEqual(0.8);
      // Tres intentos: al 75 %, la pilla más de 9 de cada 10 veces.
      expect(s.caught / s.manias, band).toBeGreaterThanOrEqual(0.9);
    }
  });
});

/** Mochilas que se pueden llevar a esa altura del curso. */
const LOADOUTS: { band: 'young' | 'older'; profile: MasteryProfile; pack: Backpack }[] = [
  { band: 'young', profile: profileAt('add-within-20-carry'), pack: { big: ['varita'], small: ['remache'] } },
  { band: 'young', profile: profileAt('add-within-20-carry'), pack: { big: ['goma'], small: ['boton-tecla'] } },
  { band: 'older', profile: profileAt('mult-6-7'), pack: { big: ['tambor', 'goma'], small: ['sacapuntas', 'cubo-remo'] } },
  { band: 'older', profile: profileAt('mult-6-7'), pack: { big: ['lupa', 'paraguas'], small: ['tiza-colores', 'eslabon-hierro'] } },
  { band: 'older', profile: profileAt('div-tables'), pack: { big: ['varita', 'paraguas'], small: ['esponja-aina', 'remache'] } },
];

describe('jugador simulado: con artilugios (#218)', () => {
  it('ningún equipo baja un combate de 3 cuentas ni lo sube de 8, y lo que aprende sigue siendo más de la mitad', () => {
    for (const { band, profile, pack } of LOADOUTS) {
      const gear = duelGear({ pack, band, profile });
      for (const policy of POLICIES) {
        const s = sessions({ band, profile, policy, accuracy: 0.75, gear }, 4);
        const label = `${band} ${policy} ${[...pack.big, ...pack.small].join('+')}`;
        expect(s.exercises / s.battles, label).toBeGreaterThanOrEqual(3);
        expect(s.exercises / s.battles, label).toBeLessThanOrEqual(8);
        expect(share(s.slots, 'current'), label).toBeGreaterThanOrEqual(0.55);
      }
    }
  });
});

const kitFor = (castle: string): DuelKit => duelKit(CASTLES.slice(0, CASTLES.findIndex((c) => c.id === castle)).reduce<CastlesState>((s, c) => winCastle(s, c.id), {}), 0);

describe('jugador simulado: todos los Guardianes (#217, #218)', () => {
  it('al 70–85 % se gana casi siempre con las tres estrategias, se contesta la prueba entera y dura menos de 30 cuentas', () => {
    for (const band of ['young', 'older'] as const) {
      for (const castle of CASTLES) {
        for (const accuracy of ACCURACIES) {
          for (const policy of POLICIES) {
            let won = 0;
            let exercises = 0;
            const runs = 12;
            for (let seed = 1; seed <= runs; seed += 1) {
              const r = simulate({
                band,
                profile: createProfile(),
                seed,
                accuracy,
                policy,
                boss: { phases: GUARDIAN.phases, phaseHp: GUARDIAN.phaseHp },
                queue: castleExamQueue(castle.id, seed),
                guardian: true,
                smash: guardianSmash(castle, 0),
                kit: kitFor(castle.id),
                extraHearts: expectedExtraHearts(castle),
              });
              exercises += r.exercises;
              if (r.won) {
                won += 1;
                // Ganar es haber contestado las 12 preguntas (15 en la revancha del final), vaya rápido o lento.
                expect(r.answers.length, `${band} ${castle.id} ${seed}`).toBe(castle.final ? 15 : EXAM_QUESTIONS);
              }
            }
            const label = `${band} ${castle.id} ${policy} ${accuracy}`;
            expect(won / runs, label).toBeGreaterThanOrEqual(policy === 'careless' && accuracy < 0.75 ? 0.8 : 0.9);
            expect(exercises / runs, label).toBeLessThanOrEqual(30);
          }
        }
      }
    }
  });
});

describe('el compañero que ha crecido (#177): ayuda poco y no quita práctica', () => {
  it('con la forma 3, las cuentas por combate no bajan de 4 de media, ni del 90 % de sin compañero, ni de 3 en ninguna estrategia', () => {
    for (const { band, profile } of CASES) {
      for (const accuracy of ACCURACIES) {
        const plain: number[] = [];
        const buddy: number[] = [];
        for (const policy of POLICIES) {
          // 10 tandas (antes 4): con más criaturas en el juego, 4 daban ruido alrededor del 90 % (15 dic).
          const a = sessions({ band, profile, policy, accuracy }, 10);
          const b = sessions({ band, profile, policy, accuracy, companion: 3 }, 10);
          const meanB = b.exercises / b.battles;
          expect(meanB, `${band} ${policy} ${accuracy}`).toBeGreaterThanOrEqual(3);
          plain.push(a.exercises / a.battles);
          buddy.push(meanB);
        }
        const avg = (xs: number[]): number => xs.reduce((x, y) => x + y, 0) / xs.length;
        expect(avg(buddy), `${band} ${accuracy}`).toBeGreaterThanOrEqual(4);
        expect(avg(buddy) / avg(plain), `${band} ${accuracy}`).toBeGreaterThanOrEqual(0.9);
      }
    }
  });

  it('con la forma 3 sigue saliendo al menos un 55 % de lo que aprende', () => {
    for (const { band, profile } of CASES.slice(1)) {
      for (const policy of POLICIES) {
        const s = sessions({ band, profile, policy, accuracy: 0.75, companion: 3 }, 4);
        expect(share(s.slots, 'current'), `${band} ${policy}`).toBeGreaterThanOrEqual(0.55);
      }
    }
  });

  it('nunca remata ni pega más de dos veces: como mucho 2 × 5 por combate', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const r = simulate({ band: 'older', creature: WILD[seed % WILD.length], profile: profileAt('add-within-20-carry'), seed, accuracy: 0.8, policy: 'careless', companion: 3 });
      expect(r.companionDamage).toBeLessThanOrEqual(10);
    }
  });

  it('en el jefe y en la prueba del Guardián da exactamente igual llevarlo', () => {
    const castle = CASTLES[0];
    if (!castle) throw new Error('sin castillos');
    for (let seed = 1; seed <= 30; seed += 1) {
      const queue = castleExamQueue(castle.id, seed);
      const base = { band: 'older' as const, profile: profileAt('add-within-20-carry'), seed, accuracy: 0.75, policy: 'careful' as const };
      const boss = { ...base, boss: { phases: 3, phaseHp: 40, friend: 8 } };
      expect(simulate({ ...boss, companion: 3 })).toEqual(simulate(boss));
      const guardian = { ...base, boss: { phases: GUARDIAN.phases, phaseHp: GUARDIAN.phaseHp }, queue, guardian: true };
      expect(simulate({ ...guardian, companion: 3 })).toEqual(simulate(guardian));
    }
  });
});
