import { describe, expect, it } from 'vitest';
import { createRng, currentSkill, SKILL_IDS, type Rng } from '@kalku/exercises';
import {
  blames,
  chargePair,
  DUEL,
  firstSeat,
  gradeStartProfile,
  hitPairBoss,
  PAIR,
  pairAnswer,
  pairBoss,
  pairBossPool,
  pairChainReady,
  pairCreatureTurn,
  pairIntent,
  spendPairChain,
  startPair,
  type PairPlayer,
  type Parry,
} from '../src/index.js';

const kids = (a: number, b: number): [PairPlayer, PairPlayer] => [
  { grade: a, profile: gradeStartProfile(a) },
  { grade: b, profile: gradeStartProfile(b) },
];

describe('dos en un aparato (#182)', () => {
  it('cada perfil solo cambia con sus propias respuestas', () => {
    const rng = createRng(182);
    let players = kids(4, 1);
    for (let i = 0; i < 400; i += 1) {
      const seat = rng.chance(0.5) ? 0 : 1;
      const other = seat === 0 ? 1 : 0;
      const before = players[other].profile;
      const skill = rng.pick(SKILL_IDS);
      players = pairAnswer(players, seat, skill, { correct: rng.chance(0.6), helped: rng.chance(0.3), slot: 'current' });
      expect(players[other].profile).toBe(before);
    }
    // Y el de cada uno sí ha cambiado.
    expect(players[0].profile).not.toEqual(gradeStartProfile(4));
    expect(players[1].profile).not.toEqual(gradeStartProfile(1));
  });

  it('empieza el de curso más bajo', () => {
    expect(firstSeat(kids(4, 1))).toBe(1);
    expect(firstSeat(kids(1, 4))).toBe(0);
    expect(firstSeat(kids(3, 3))).toBe(0);
    expect(startPair(kids(5, 2)).seat).toBe(1);
  });

  it('el jefe tiene 3 fases de 40 y se rinde tras la última', () => {
    let s = startPair(kids(2, 3));
    expect(s.hp).toBe(PAIR.phaseHp);
    s = hitPairBoss(s, 39);
    expect(s.phase).toBe(0);
    s = hitPairBoss(s, 5);
    expect([s.phase, s.hp]).toEqual([1, PAIR.phaseHp]);
    s = hitPairBoss(hitPairBoss(s, 40), 40);
    expect(s.done).toBe('won');
  });

  it('los corazones solo se pierden por no parar el golpe y el turno pasa al otro', () => {
    const s = startPair(kids(1, 1));
    const parried = pairCreatureTurn(s, { id: 'attack' }, { kind: 'blue', firstTry: true });
    expect(parried.state.hearts).toBe(PAIR.hearts);
    expect(parried.state.seat).toBe(1);
    const hit = pairCreatureTurn(s, { id: 'attack' }, undefined);
    expect(hit.state.hearts).toBe(PAIR.hearts - DUEL.hits.attack);
    const rest = pairCreatureTurn(s, { id: 'rest' }, undefined);
    expect(rest.state.hearts).toBe(PAIR.hearts);
    let low = { ...s, hearts: 1 };
    low = pairCreatureTurn(low, { id: 'smash' }, undefined).state;
    expect([low.hearts, low.done]).toEqual([0, 'rest']);
  });

  it('el Chispómetro compartido es de 3 y nunca baja al fallar', () => {
    let s = startPair(kids(1, 4));
    s = chargePair(s, false);
    expect(s.meter.sparks).toBe(0);
    s = chargePair(chargePair(chargePair(s, true), true), true);
    expect(pairChainReady(s)).toBe(true);
    expect(chargePair(s, true).meter.sparks).toBe(3);
    expect(spendPairChain(s).meter.sparks).toBe(0);
  });

  it('el jefe es una criatura del mapa que cambia de familia y no un jefe', () => {
    const families = new Set<string>();
    for (let seed = 0; seed < 60; seed += 1) {
      const boss = pairBoss(seed);
      expect(boss.boss).not.toBe(true);
      expect(boss.guest).toBeUndefined();
      families.add(boss.family);
      expect(pairBoss(seed).id).toBe(boss.id);
    }
    expect(families.size).toBeGreaterThanOrEqual(3);
    expect(pairBossPool().length).toBeGreaterThan(5);
  });

  it('el perfil de partida sigue el curso', () => {
    expect(currentSkill(gradeStartProfile(0))).toBe('add-within-10');
    expect(currentSkill(gradeStartProfile(3))).toBe('mult-2-5-10');
    expect(currentSkill(gradeStartProfile(1))).toBe('add-within-20-no-carry');
  });

  it('las frases de culpa o de comparar se detectan', () => {
    expect(blames('Por tu culpa se ha escapado')).toBe(true);
    expect(blames('Ho ha fet millor que tu')).toBe(true);
    expect(blames('¡Lo habéis conseguido juntos!')).toBe(false);
  });
});

/**
 * Calibración (acta, duda 3): una pareja con el 40 % y el 85 % de aciertos
 * gana casi siempre al jefe de pareja con los 6 corazones compartidos. Cada
 * niño tiene dos intentos gratis por cuenta y un comodín de Uni por fase; para siempre que el golpe quita
 * corazones y si no, carta o Cadena.
 */
function playPair(accuracy: [number, number], seed: number): { won: boolean; turns: [number, number] } {
  const rng: Rng = createRng(seed);
  const players = kids(1, 4);
  let s = startPair(players);
  const turns: [number, number] = [0, 0];
  // Comodines de Uni de cada uno: los del jefe, uno por fase (`wildcardsPerPhase`).
  const uni: [number, number] = [1, 1];
  let phase = 0;
  const tries = (p: number): { solved: boolean; firstTry: boolean } => {
    if (rng.chance(p)) return { solved: true, firstTry: true };
    if (rng.chance(p)) return { solved: true, firstTry: false };
    if (uni[s.seat] > 0) {
      uni[s.seat] -= 1;
      return { solved: true, firstTry: false };
    }
    return { solved: false, firstTry: false };
  };
  for (let guard = 0; guard < 200 && !s.done; guard += 1) {
    const seat = s.seat;
    turns[seat] += 1;
    const p = accuracy[seat];
    const intent = pairIntent(s, players, rng);
    let parry: Parry | undefined;
    let cut = false;
    const hits = DUEL.hits[intent.id] > 0;
    if (hits) {
      const r = tries(p);
      if (r.solved) parry = { kind: 'blue', firstTry: r.firstTry };
      s = chargePair(s, r.firstTry);
    } else if (pairChainReady(s)) {
      s = spendPairChain(s);
      for (const dmg of DUEL.chain.plain) {
        const r = tries(p);
        if (r.solved) s = hitPairBoss(s, r.firstTry ? dmg : Math.ceil(dmg / 2));
      }
      cut = intent.id === 'charge';
    } else {
      const r = tries(p);
      if (r.solved) s = hitPairBoss(s, DUEL.damage.current);
      s = chargePair(s, r.firstTry);
    }
    if (s.done) break;
    if (s.phase !== phase) {
      phase = s.phase;
      uni[0] = 1;
      uni[1] = 1;
    }
    s = pairCreatureTurn(s, intent, parry, cut).state;
  }
  return { won: s.done === 'won', turns };
}

describe('calibración del jefe de pareja', () => {
  it('40 % y 85 %: ganan casi siempre, en un rato razonable', () => {
    let wins = 0;
    let turns = 0;
    const games = 400;
    for (let i = 0; i < games; i += 1) {
      const r = playPair([0.4, 0.85], 1000 + i);
      if (r.won) wins += 1;
      turns += r.turns[0] + r.turns[1];
    }
    if (process.env.PAIR_LOG) console.log(wins / games, turns / games / 2);
    expect(wins / games).toBeGreaterThanOrEqual(0.85);
    // Unos 6–12 turnos por niño de media.
    const perKid = turns / games / 2;
    expect(perKid).toBeGreaterThanOrEqual(5);
    expect(perKid).toBeLessThanOrEqual(14);
  });

  it('dos que aciertan mucho ganan siempre', () => {
    for (let i = 0; i < 100; i += 1) expect(playPair([0.85, 0.85], 5000 + i).won).toBe(true);
  });
});
