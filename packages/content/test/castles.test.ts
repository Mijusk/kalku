import { describe, expect, it } from 'vitest';
import { createProfile, createRng, SKILLS, type MasteryProfile, type SkillId, type Slot } from '@kalku/exercises';
import { isCastleStyle, MAP_SPRITES } from '@kalku/art';
import {
  BASE_KIT,
  bellsBack,
  challengeDamage,
  duelKit,
  knowledgeMax,
  type DuelKit,
  BELLS_TOTAL,
  castleExamQueue,
  castleOfStep,
  castleProgress,
  castlesIn,
  castlesSoFar,
  castleSkill,
  CASTLES,
  CHARACTERS,
  CURRICULUM_BLOCKS,
  EXAM_MIN_ANSWERS,
  EXAM_QUESTIONS,
  getCastle,
  GUARDIAN,
  gradeExam,
  guardianLosses,
  keyPicks,
  loseGuardian,
  nextRoom,
  parseCastles,
  regionStory,
  rematchQueue,
  SCENES,
  sealsWon,
  stepIndex,
  throneOpen,
  TOOLS,
  validateCastles,
  winCastle,
  winKey,
  withCastlesSoFar,
  type CastlesState,
  type ExamAnswer,
} from '../src/index.js';
import { simulate, type Policy } from './duelSim.js';

const sumas = getCastle('castillo-sumas');
if (!sumas) throw new Error('falta el Castillo de las Sumas');

/** Perfil que domina todas las habilidades hasta `upTo` (sin incluirla): esa es la de ahora. */
function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

/** Un niño que ya va por las tablas: tiene repasos y retos de verdad. */
const AT_TABLES = profileAt('mult-6-7');

describe('datos de los castillos', () => {
  it('son válidos', () => {
    expect(validateCastles()).toEqual([]);
  });

  it('uno por bloque del currículo, cada uno en el paso de su región', () => {
    expect(CASTLES).toHaveLength(5);
    for (const castle of CASTLES) {
      const step = regionStory(castle.region).steps.find((s) => s.id === castle.step);
      expect(step?.kind, castle.id).toBe('castle');
      expect(step?.castle, castle.id).toBe(castle.id);
      expect(castleOfStep(castle.region, castle.step)?.id).toBe(castle.id);
      expect(CURRICULUM_BLOCKS.some((b) => b.id === castle.seal.block), castle.id).toBe(true);
    }
    expect(castlesIn('pradera-uno').map((c) => c.id)).toEqual(['castillo-sumas', 'torre-restas']);
  });

  it('el poder del sello es la herramienta que da ese paso', () => {
    for (const castle of CASTLES) {
      const tool = TOOLS[castle.seal.power];
      expect([tool.region, tool.step], castle.id).toEqual([castle.region, castle.step]);
    }
  });

  it('una campana por castillo, del 1 al 5, sin repetir', () => {
    expect(CASTLES.map((c) => c.bell).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(BELLS_TOTAL).toBe(5);
  });

  it('portero, Guardián, diálogos, dibujos y fachada existen', () => {
    for (const castle of CASTLES) {
      for (const who of [castle.doorman, castle.guardian]) expect(CHARACTERS.some((c) => c.id === who), `${castle.id} ${who}`).toBe(true);
      for (const scene of [castle.scenes.throne, castle.scenes.phase]) expect(SCENES[scene], `${castle.id} ${scene}`).toBeDefined();
      for (const room of castle.rooms) expect(MAP_SPRITES[room.who.sprite], `${castle.id} ${room.id}`).toBeDefined();
      expect(isCastleStyle(castle.style), castle.id).toBe(true);
    }
  });

  it('cada castillo usa al menos cuatro tipos de llave', () => {
    for (const castle of CASTLES) expect(new Set(castle.rooms.map((r) => r.key)).size, castle.id).toBeGreaterThanOrEqual(4);
  });

  it('avisa si faltan llaves para el trono o se repite una campana', () => {
    const broken = { ...sumas, keysForThrone: 9 };
    expect(validateCastles([broken]).join(' ')).toContain('trono');
    expect(validateCastles([sumas, { ...sumas, id: 'otro' }]).join(' ')).toContain('campana');
  });
});

describe('llaves y trono', () => {
  it('ganar una llave no muta y ganarla otra vez no cambia nada', () => {
    const empty: CastlesState = {};
    const once = winKey(empty, 'castillo-sumas', 'patio');
    expect(empty).toEqual({});
    expect(castleProgress(once, 'castillo-sumas').keys).toEqual(['patio']);
    expect(winKey(once, 'castillo-sumas', 'patio')).toBe(once);
    expect(winKey(once, 'castillo-sumas', 'no-existe')).toBe(once);
    expect(winKey(once, 'no-existe', 'patio')).toBe(once);
  });

  it('el trono se abre con las llaves que pide y la sala que toca va en orden', () => {
    let state: CastlesState = {};
    expect(throneOpen(state, sumas)).toBe(false);
    expect(nextRoom(state, sumas)).toEqual(sumas.rooms[0]);
    for (const room of sumas.rooms.slice(0, sumas.keysForThrone)) state = winKey(state, sumas.id, room.id);
    expect(throneOpen(state, sumas)).toBe(true);
    expect(nextRoom(state, sumas)).toBe('throne');
    state = winCastle(state, sumas.id);
    expect(nextRoom(state, sumas)).toBeUndefined();
  });

  it('ganar al Guardián es para siempre y nunca quita llaves', () => {
    const keys = winKey({}, sumas.id, 'patio');
    const won = winCastle(keys, sumas.id);
    expect(castleProgress(won, sumas.id)).toEqual({ keys: ['patio'], won: true });
    expect(winCastle(won, sumas.id)).toBe(won);
    expect(winKey(won, sumas.id, 'patio')).toBe(won);
    expect(throneOpen(won, sumas)).toBe(true);
  });

  it('perder con el Guardián se apunta (para la revancha) y nunca quita nada', () => {
    const keys = winKey({}, sumas.id, 'patio');
    const lost = loseGuardian(keys, sumas.id);
    expect(keys).toEqual({ 'castillo-sumas': { keys: ['patio'], won: false } });
    expect(castleProgress(lost, sumas.id)).toEqual({ keys: ['patio'], won: false, losses: 1 });
    expect(guardianLosses(loseGuardian(lost, sumas.id), sumas.id)).toBe(2);
    expect(guardianLosses({}, sumas.id)).toBe(0);
    // Ganado, las derrotas ya no cuentan y no se apuntan más.
    const won = winCastle(lost, sumas.id);
    expect(guardianLosses(won, sumas.id)).toBe(0);
    expect(loseGuardian(won, sumas.id)).toBe(won);
    expect(loseGuardian(lost, 'no-existe')).toBe(lost);
  });

  it('lo guardado se lee sin fiarse', () => {
    expect(parseCastles(undefined)).toEqual({});
    expect(parseCastles([1, 2])).toEqual({});
    expect(
      parseCastles({
        'castillo-sumas': { keys: ['patio', 'patio', 'no-existe', 3], won: 'sí' },
        'castillo-falso': { keys: [], won: true },
      }),
    ).toEqual({ 'castillo-sumas': { keys: ['patio'], won: false } });
    expect(parseCastles({ 'castillo-sumas': { keys: [], won: false, losses: 2 } })['castillo-sumas']?.losses).toBe(2);
    for (const losses of [-1, 1.5, '3', null]) expect(parseCastles({ 'castillo-sumas': { keys: [], won: false, losses } })['castillo-sumas']).toEqual({ keys: [], won: false });
  });
});

describe('castillos que la historia ya ha dejado atrás', () => {
  it('se dan por ganados al leer un guardado, y solo esos', () => {
    const at = (id: string, region = 'pradera-uno') => ({ region, step: stepIndex(id, region), count: 0, crystals: [] });
    expect(castlesSoFar(at('castle-sumas'))).toEqual([]);
    expect(castlesSoFar(at('tecla-trufa'))).toEqual(['castillo-sumas']);
    expect(castlesSoFar(at('meet-olma', 'bosque-decenas'))).toEqual(['castillo-sumas', 'torre-restas']);
  });

  it('no muta, no quita nada y respeta lo que ya había', () => {
    const story = { region: 'bosque-decenas', step: 0, count: 0, crystals: [] };
    const saved: CastlesState = { 'castillo-sumas': { keys: ['patio'], won: true } };
    const out = withCastlesSoFar(saved, story);
    expect(saved).toEqual({ 'castillo-sumas': { keys: ['patio'], won: true } });
    expect(out['castillo-sumas']).toEqual({ keys: ['patio'], won: true });
    expect(castleProgress(out, 'torre-restas').won).toBe(true);
    expect(castleProgress(out, 'torre-restas').keys).toHaveLength(getCastle('torre-restas')?.rooms.length ?? 0);
    expect(withCastlesSoFar(out, story)).toBe(out);
  });
});

describe('cuentas de las llaves', () => {
  it('cada niño juega a su nivel: la habilidad del castillo que le toca', () => {
    expect(castleSkill(sumas, 'add-within-20-no-carry')).toBe('add-within-20-no-carry');
    expect(castleSkill(sumas, 'mult-6-7')).toBe('add-within-20-carry');
    expect(castleSkill(sumas, 'add-within-10')).toBe('add-within-10');
  });

  it('si ya sabe algo de antes, al menos una cuenta es de repaso', () => {
    const profile = profileAt('sub-within-20-borrow');
    for (let seed = 1; seed <= 200; seed++) {
      const picks = keyPicks(profile, createRng(seed), 3);
      expect(picks).toHaveLength(3);
      expect(picks.some((p) => p.slot === 'review'), `semilla ${seed}`).toBe(true);
    }
  });

  it('quien empieza no tiene repaso que mezclar: todo sale del motor', () => {
    const picks = keyPicks(createProfile(), createRng(4), 3);
    expect(picks.every((p) => p.slot !== 'review')).toBe(true);
  });
});

describe('prueba y revancha del castillo', () => {
  it('la prueba tiene las preguntas de la del jefe, de las habilidades del castillo y con semilla', () => {
    for (const castle of CASTLES) {
      const queue = castleExamQueue(castle.id, 11);
      expect(queue).toHaveLength(EXAM_QUESTIONS);
      expect(queue.every((s) => castle.skills.includes(s))).toBe(true);
      for (const skill of castle.skills) expect(queue, `${castle.id} ${skill}`).toContain(skill);
      expect(castleExamQueue(castle.id, 11)).toEqual(queue);
    }
    expect(castleExamQueue('no-existe', 1)).toEqual([]);
  });

  it('la revancha mezcla lo de los castillos ganados hasta este', () => {
    const state = winCastle(winCastle({}, 'castillo-sumas'), 'castillo-decenas');
    const queue = rematchQueue(state, 'castillo-decenas', 5);
    expect(queue).toHaveLength(GUARDIAN.rematchQuestions);
    const allowed = new Set([...sumas.skills, ...(getCastle('castillo-decenas')?.skills ?? [])]);
    expect(queue.every((s) => allowed.has(s))).toBe(true);
    // La Torre de las Restas no está ganada: sus restas no salen.
    const longer = Array.from({ length: 30 }, (_, i) => rematchQueue(state, 'castillo-decenas', i)).flat();
    expect(longer.some((s) => s === 'sub-within-20-borrow')).toBe(false);
  });

  it('el libro de sellos y las campanas salen de lo ganado', () => {
    const state = winCastle(winCastle({}, 'torre-restas'), 'castillo-sumas');
    const seals = sealsWon(state, { 'torre-restas': { percent: 80, stars: 3, date: '2026-12-03' } });
    expect(seals.map((s) => [s.castle.id, s.stars])).toEqual([
      ['castillo-sumas', 1],
      ['torre-restas', 3],
    ]);
    expect(bellsBack(state)).toEqual([1, 2]);
    expect(bellsBack({})).toEqual([]);
  });
});

/**
 * El duelo con el Guardián, simulado como lo juega la escena: dos fases de
 * `GUARDIAN.phaseHp`, sin amigo que ayuda, una sola carta (la pregunta de la
 * prueba que toca) y el Escudo, que se escribe (en una prueba con nota no se
 * elige entre 3). Dos intentos gratis y un comodín de Uni por fase (más los de
 * la revancha). Por defecto el niño lee el patrón y para el golpe fuerte. Cada
 * turno es una pregunta de la prueba.
 */
function guardianDuel(o: { band: 'young' | 'older'; castle: string; seed: number; accuracy: number; policy?: Policy; losses?: number; kit?: DuelKit; extraHearts?: number; profile?: MasteryProfile }): {
  won: boolean;
  answers: ExamAnswer[];
  wildcardsUsed: number;
  slots: Slot[];
} {
  const queue = castleExamQueue(o.castle, o.seed);
  const r = simulate({
    band: o.band,
    profile: o.profile ?? createProfile(),
    seed: o.seed,
    accuracy: o.accuracy,
    policy: o.policy ?? 'weakChaser',
    boss: { phases: GUARDIAN.phases, phaseHp: GUARDIAN.phaseHp },
    queue,
    losses: o.losses ?? 0,
    ...(o.kit ? { kit: o.kit } : {}),
    ...(o.extraHearts !== undefined ? { extraHearts: o.extraHearts } : {}),
  });
  return { won: r.won, answers: r.answers, wildcardsUsed: r.wildcardsUsed, slots: r.slots };
}

/** Partidas ganadas contra los cinco Guardianes (80 por castillo), de 0 a 1. */
function guardianWins(band: 'young' | 'older', accuracy: number, policy: Policy = 'weakChaser', extra: { kit?: DuelKit; extraHearts?: number; profile?: MasteryProfile } = {}): number {
  let won = 0;
  let total = 0;
  for (const castle of CASTLES) {
    for (let seed = 1; seed <= 80; seed++) {
      total += 1;
      if (guardianDuel({ band, castle: castle.id, seed, accuracy, policy, ...extra }).won) won += 1;
    }
  }
  return won / total;
}

/** Cuántas veces hace falta entrar al trono hasta ganar, con un comodín más por derrota (hasta +3). */
function triesToWin(band: 'young' | 'older', castle: string, seed: number, accuracy: number): number {
  let losses = 0;
  for (let attempt = 1; attempt <= 30; attempt++) {
    const s = seed * 1000 + attempt;
    if (guardianDuel({ band, castle, seed: s, accuracy, losses }).won) return attempt;
    losses += 1;
  }
  return Infinity;
}

describe('duelo con el Guardián (simulado)', () => {
  it('acertando todo a la primera se gana siempre', () => {
    for (const band of ['young', 'older'] as const) {
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 30; seed++) expect(guardianDuel({ band, castle: castle.id, seed, accuracy: 1 }).won, `${band} ${castle.id} ${seed}`).toBe(true);
      }
    }
  });

  it('acertando el 75 % se gana casi siempre; acertando el 40 %, por poco (en torno a 6 de cada 10)', () => {
    for (const band of ['young', 'older'] as const) {
      // 10 dic (comodines): 98 % de 5 a 8 años y 100 % de 8 a 12.
      expect(guardianWins(band, 0.75), `${band} 75 %`).toBeGreaterThanOrEqual(0.95);
      expect(guardianWins(band, 0.85), `${band} 85 %`).toBeGreaterThanOrEqual(0.99);
      expect(guardianWins(band, 0.7), `${band} 70 %`).toBeGreaterThanOrEqual(0.9);
      // 59 % en los dos tramos (antes del comodín, 89 % y 68 %): el sello significa algo, pero nadie se queda atascado.
      const weak = guardianWins(band, 0.4);
      expect(weak, `${band} 40 %`).toBeGreaterThanOrEqual(0.45);
      expect(weak, `${band} 40 %`).toBeLessThanOrEqual(0.7);
    }
  });

  it('acertando el 40 %, leer a la criatura sirve: el cuidadoso gana más que quien persigue la debilidad, y este más que el descuidado', () => {
    for (const band of ['young', 'older'] as const) {
      const careful = guardianWins(band, 0.4, 'careful');
      const chaser = guardianWins(band, 0.4, 'weakChaser');
      const careless = guardianWins(band, 0.4, 'careless');
      expect(careful, band).toBeGreaterThan(chaser);
      expect(chaser, band).toBeGreaterThan(careless);
    }
  });

  it('en la revancha hay un comodín más por derrota: al 40 % se gana en 3 intentos o menos; al 30 %, en 6 o menos', () => {
    for (const band of ['young', 'older'] as const) {
      const weak: number[] = [];
      const weaker: number[] = [];
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 40; seed++) {
          weak.push(triesToWin(band, castle.id, seed, 0.4));
          weaker.push(triesToWin(band, castle.id, seed, 0.3));
        }
      }
      expect(weak.filter((n) => n <= 3).length / weak.length, `${band} 40 %`).toBeGreaterThanOrEqual(0.95);
      expect(Math.max(...weaker), `${band} 30 %`).toBeLessThanOrEqual(6);
    }
  });

  it('💎 Saber no cambia el Guardián: en su prueba solo salen cartas de lo que aprende (#223)', () => {
    const strong = { ...BASE_KIT, challenge: challengeDamage(knowledgeMax()) };
    expect(strong.challenge).toBe(20);
    for (const band of ['young', 'older'] as const) {
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 20; seed++) {
          for (const accuracy of [0.4, 0.75]) {
            const plain = guardianDuel({ band, castle: castle.id, seed, accuracy, profile: AT_TABLES });
            const sabio = guardianDuel({ band, castle: castle.id, seed, accuracy, profile: AT_TABLES, kit: strong });
            // Las preguntas de la prueba son siempre de su habilidad: nunca un reto.
            expect(sabio.slots.slice(0, EXAM_QUESTIONS).every((s) => s === 'current'), `${band} ${castle.id} ${seed}`).toBe(true);
            expect(sabio.answers, `${band} ${castle.id} ${seed}`).toEqual(plain.answers);
          }
        }
      }
      // Lo que pasa después de la prueba casi no cuenta: como mucho 3 puntos de diferencia.
      const plain = guardianWins(band, 0.4, 'weakChaser', { profile: AT_TABLES });
      const sabio = guardianWins(band, 0.4, 'weakChaser', { profile: AT_TABLES, kit: strong });
      expect(Math.abs(sabio - plain), band).toBeLessThanOrEqual(0.03);
    }
  });

  it('con el kit más fuerte (cinco mejoras y 8 corazones), el reto a 20 no añade nada contra el Guardián', () => {
    const all = CASTLES.reduce<CastlesState>((state, c) => winCastle(state, c.id), {});
    const kit = duelKit(all, knowledgeMax());
    expect(kit).toMatchObject({ shield: 'gold', starCard: true, reserve: true, challenge: 20 });
    for (const band of ['young', 'older'] as const) {
      const extra = { kit, extraHearts: 2, profile: AT_TABLES };
      // Al 40 % gana del 91 al 94 %, igual con el reto a 14 que a 20: lo que sube es por los 8 corazones,
      // no por Saber (con 6 corazones, el 70–75 %). Apuntado en docs/DECISIONS.md para Luis.
      const sabio = guardianWins(band, 0.4, 'weakChaser', extra);
      const plain = guardianWins(band, 0.4, 'weakChaser', { ...extra, kit: { ...kit, challenge: BASE_KIT.challenge } });
      expect(Math.abs(sabio - plain), `${band} 40 %`).toBeLessThanOrEqual(0.03);
      expect(guardianWins(band, 0.75, 'weakChaser', extra), `${band} 75 %`).toBeGreaterThanOrEqual(0.95);
    }
  });

  it('un comodín por fase: en el Guardián nunca se gastan más de 2, más los de la revancha', () => {
    for (const band of ['young', 'older'] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        expect(guardianDuel({ band, castle: 'castillo-sumas', seed, accuracy: 0.2 }).wildcardsUsed).toBeLessThanOrEqual(GUARDIAN.phases);
        expect(guardianDuel({ band, castle: 'castillo-sumas', seed, accuracy: 0.2, losses: 9 }).wildcardsUsed).toBeLessThanOrEqual(GUARDIAN.phases + 3);
      }
    }
  });

  it('una cuenta con Uni no cuenta como primer intento para la nota', () => {
    for (let seed = 1; seed <= 20; seed++) {
      // Sin acertar nunca, todo lo que sale es con Uni: ninguna respuesta vale para la nota.
      const duel = guardianDuel({ band: 'young', castle: 'castillo-sumas', seed, accuracy: 0 });
      expect(duel.wildcardsUsed).toBeGreaterThan(0);
      expect(duel.answers.every((a) => !a.firstTry)).toBe(true);
    }
  });

  it('siempre da tiempo a contestar lo mínimo para que la prueba tenga nota', () => {
    for (const band of ['young', 'older'] as const) {
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 40; seed++) {
          const duel = guardianDuel({ band, castle: castle.id, seed, accuracy: 1 });
          expect(duel.answers.length, `${band} ${castle.id} ${seed}`).toBeGreaterThanOrEqual(EXAM_MIN_ANSWERS);
          expect(gradeExam(duel.answers)).toBeDefined();
        }
      }
    }
  });
});
