import { describe, expect, it } from 'vitest';
import {
  afterFree,
  afterQuestion,
  battleTally,
  creatureMood,
  GUARDIAN_DUEL,
  GUARDIAN_ROUND_START,
  guardianStep,
  HIT_FEEL,
  nextGuardianPhase,
  phaseEnd,
  questionParry,
  RESCUE_HP_RATIO,
  streakNote,
  type GuardianRound,
  type GuardianStep,
} from '../src/index.js';

/** Recorre un duelo con el Guardián: `hpAfter` dice la vida tras cada paso. */
function walk(band: 'young' | 'older', hpAfter: (step: GuardianStep, round: GuardianRound, hp: number) => number, questions = 12): GuardianStep[] {
  let round = GUARDIAN_ROUND_START;
  let hp = 36;
  const steps: GuardianStep[] = [];
  for (let i = 0; i < 200; i += 1) {
    const step = guardianStep(round, { band, hp, questions, phases: 2 });
    steps.push(step);
    if (step === 'phaseDone') {
      if (round.phase === 1) break;
      round = nextGuardianPhase(round);
      hp = 36;
      continue;
    }
    hp = hpAfter(step, round, hp);
    round = step === 'free' ? afterFree(round) : afterQuestion(round);
  }
  return steps;
}

describe('el Guardián ataca con su prueba (#217)', () => {
  it('12 preguntas en dos fases: de la 1 a la 6 y de la 7 a la 12', () => {
    expect([0, 1].map((p) => phaseEnd(p, 12, 2))).toEqual([6, 12]);
    expect([0, 1].map((p) => phaseEnd(p, 8, 2))).toEqual([4, 8]);
    expect(phaseEnd(1, 7, 2)).toBe(7);
  });

  it('de 8 a 12, un turno libre tras cada pregunta; de 5 a 8, uno cada dos', () => {
    // Sin hacerle daño en los turnos libres: todas las preguntas, y después solo turnos libres (aquí se le rompe en 3).
    const older = walk('older', (step, _r, hp) => (step === 'free' ? hp - 5 : hp));
    expect(older.slice(0, 6)).toEqual(['question', 'free', 'question', 'free', 'question', 'free']);
    const young = walk('young', (step, _r, hp) => (step === 'free' ? hp - 5 : hp));
    expect(young.slice(0, 6)).toEqual(['question', 'question', 'free', 'question', 'question', 'free']);
    expect(GUARDIAN_DUEL.questionsPerFree).toEqual({ young: 2, older: 1 });
  });

  it('todos contestan las 12, vayan rápido o lento', () => {
    for (const band of ['young', 'older'] as const) {
      for (const dmg of [1, 4, 12, 40]) {
        const steps = walk(band, (step, _r, hp) => hp - (step === 'free' ? dmg : 0));
        expect(steps.filter((s) => s === 'question' || s === 'finisher').length, `${band} ${dmg}`).toBe(12);
        expect(steps.filter((s) => s === 'phaseDone').length).toBe(2);
      }
    }
  });

  it('si se le rompe la defensa antes de tiempo, las preguntas que faltan de la fase son de remate, sin turnos libres', () => {
    const steps = walk('older', (step, _r, hp) => (step === 'free' ? hp - 40 : hp));
    expect(steps.slice(0, 8)).toEqual(['question', 'free', 'finisher', 'finisher', 'finisher', 'finisher', 'finisher', 'phaseDone']);
  });

  it('si se acaban las preguntas de la fase y aún aguanta, siguen los turnos libres hasta romperle la defensa', () => {
    const steps = walk('older', (step, _r, hp) => (step === 'free' ? hp - 2 : hp));
    const firstDone = steps.indexOf('phaseDone');
    const firstPhase = steps.slice(0, firstDone);
    expect(firstPhase.filter((s) => s === 'question')).toHaveLength(6);
    expect(firstPhase.slice(11).every((s) => s === 'free')).toBe(true);
  });

  it('acertar a la primera es parada perfecta (campana y rebote); con ayuda para sin campana; fallar nunca quita corazones', () => {
    expect(questionParry({ solved: true, firstTry: true })).toEqual({ blocked: true, bell: true, bounce: GUARDIAN_DUEL.perfectBounce, hearts: 0 });
    expect(questionParry({ solved: true, firstTry: false })).toEqual({ blocked: true, bell: false, bounce: 0, hearts: 0 });
    expect(questionParry({ solved: false, firstTry: false })).toEqual({ blocked: false, bell: false, bounce: 0, hearts: 0 });
  });
});

describe('sentir el golpe (#213)', () => {
  it('tres estados: entera, tocada y casi sin chispa (cuando ya se puede rescatar)', () => {
    expect(creatureMood(40, 40)).toBe('whole');
    expect(creatureMood(25, 40)).toBe('whole');
    expect(creatureMood(24, 40)).toBe('hurt');
    expect(creatureMood(11, 40)).toBe('hurt');
    expect(creatureMood(40 * RESCUE_HP_RATIO, 40)).toBe('faint');
    expect(creatureMood(0, 40)).toBe('faint');
    expect(creatureMood(5, 0)).toBe('whole');
    expect(HIT_FEEL.wholeAbove).toBeGreaterThan(RESCUE_HP_RATIO);
  });

  it('cada acierto seguido suena más agudo y se queda arriba; nunca baja de la primera nota', () => {
    const notes = [1, 2, 3, 4, 5, 6, 7, 20].map(streakNote);
    for (let i = 1; i < notes.length; i += 1) expect(notes[i]).toBeGreaterThanOrEqual(notes[i - 1] as number);
    expect(notes[0]).toBe(0);
    expect(notes[notes.length - 1]).toBe(12);
    expect(streakNote(0)).toBe(0);
    expect(streakNote(-3)).toBe(0);
  });

  it('el resumen cuenta solo lo resuelto: cuántas, cuántas a la primera y lo que más ha salido', () => {
    expect(
      battleTally([
        { skill: 'mult-3-4', solved: true, firstTry: true },
        { skill: 'mult-3-4', solved: true, firstTry: false },
        { skill: 'add-within-100-carry', solved: true, firstTry: true },
        { skill: 'mult-3-4', solved: false, firstTry: false },
      ]),
    ).toEqual({ solved: 3, firstTry: 2, top: 'mult-3-4', topCount: 2 });
    expect(battleTally([])).toEqual({ solved: 0, firstTry: 0, top: undefined, topCount: 0 });
  });
});
