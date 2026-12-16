import { describe, expect, it } from 'vitest';
import { createProfile, createRng, SKILLS, type MasteryProfile, type SkillId, type Slot } from '@kalku/exercises';
import { BELL_SLOTS, isCastleStyle, MAP_SPRITES } from '@kalku/art';
import {
  BASE_KIT,
  WEIGHT_CARD_BONUS,
  bellsBack,
  creatureAction,
  DUEL,
  expectedExtraHearts,
  extraHearts,
  guardianSmash,
  HEART_PIECES,
  regionIndex,
  ROOMS,
  throneHearts,
  type CastleDefinition,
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
  FINAL_EXAM_QUESTIONS,
  finalExamSkills,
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
    // Nueve castillos y el final, la Torre del Reloj (15 dic).
    expect(CASTLES).toHaveLength(10);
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
      // El final no da poder en el mapa: da la décima campana.
      if (!castle.seal.power) {
        expect(castle.final, castle.id).toBe(true);
        continue;
      }
      const tool = TOOLS[castle.seal.power];
      expect([tool.region, tool.step], castle.id).toEqual([castle.region, castle.step]);
    }
  });

  it('una campana por castillo, del 1 al 10 (la décima, la del final), sin repetir, y un arco para cada una en la torre del reloj', () => {
    expect(CASTLES.map((c) => c.bell).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(BELLS_TOTAL).toBe(10);
    expect(BELL_SLOTS).toBe(BELLS_TOTAL);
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

  it('con una sola cuenta manda la mezcla del motor: quien domina lo de antes no ve solo repaso', () => {
    const profile = profileAt('mult-2-5-10');
    let review = 0;
    for (let seed = 1; seed <= 400; seed++) if (keyPicks(profile, createRng(seed), 1)[0]?.slot === 'review') review += 1;
    expect(review / 400).toBeLessThan(0.4);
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
      // El final: la revancha con todo el curso, una de cada castillo y seis de la hora (15 preguntas).
      const skills = castle.final ? finalExamSkills() : castle.skills;
      expect(queue).toHaveLength(castle.final ? FINAL_EXAM_QUESTIONS : EXAM_QUESTIONS);
      expect(queue.every((s) => skills.includes(s))).toBe(true);
      for (const skill of skills) expect(queue, `${castle.id} ${skill}`).toContain(skill);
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
 *
 * Como el juego (acta del Guardián, 10 dic): el golpe fuerte quita
 * `guardianSmash` (baja con las derrotas) y no resolver ni con Uni nunca quita
 * corazones (solo se pierden por no parar el golpe). Se entra al trono con los
 * corazones llenos, porque el portero cura antes de cada duelo (`throneHearts`).
 * Sin decir otra cosa, con 6 corazones y sin mejoras (quien no ha hecho salas).
 */
function guardianDuel(o: { band: 'young' | 'older'; castle: string; seed: number; accuracy: number; policy?: Policy; losses?: number; kit?: DuelKit; extraHearts?: number; profile?: MasteryProfile }): {
  won: boolean;
  answers: ExamAnswer[];
  wildcardsUsed: number;
  slots: Slot[];
  hearts: number;
} {
  const castle = getCastle(o.castle);
  if (!castle) throw new Error(`no existe ${o.castle}`);
  const queue = castleExamQueue(o.castle, o.seed);
  const r = simulate({
    band: o.band,
    profile: o.profile ?? createProfile(),
    seed: o.seed,
    accuracy: o.accuracy,
    policy: o.policy ?? 'weakChaser',
    boss: { phases: GUARDIAN.phases, phaseHp: GUARDIAN.phaseHp },
    queue,
    guardian: true,
    losses: o.losses ?? 0,
    smash: guardianSmash(castle, o.losses ?? 0),
    ...(o.kit ? { kit: o.kit } : {}),
    ...(o.extraHearts !== undefined ? { extraHearts: o.extraHearts } : {}),
  });
  return { won: r.won, answers: r.answers, wildcardsUsed: r.wildcardsUsed, slots: r.slots, hearts: r.hearts };
}

/** El kit que se espera al llegar a un castillo: las mejoras de los castillos de antes. */
function expectedKit(castle: string): DuelKit {
  const until = CASTLES.findIndex((c) => c.id === castle);
  return duelKit(CASTLES.slice(0, Math.max(0, until)).reduce<CastlesState>((state, c) => winCastle(state, c.id), {}), 0);
}

/** Lo que se espera en cada castillo: sus corazones de más (las salas hechas) y su kit. */
function expected(castle: CastleDefinition): { kit: DuelKit; extraHearts: number } {
  return { kit: expectedKit(castle.id), extraHearts: expectedExtraHearts(castle) };
}

/** Los dos castillos de Pradera Uno (golpe fuerte de 3) y los de después (golpe de 4). */
const PRADERA = CASTLES.filter((c) => c.region === 'pradera-uno');
const LATER = CASTLES.filter((c) => c.region !== 'pradera-uno');

/**
 * Partidas ganadas contra los Guardianes (80 por castillo), de 0 a 1.
 * `extra.expected`: con los corazones y el kit que se esperan en cada castillo.
 */
function guardianWins(
  band: 'young' | 'older',
  accuracy: number,
  policy: Policy = 'weakChaser',
  extra: { kit?: DuelKit; extraHearts?: number; profile?: MasteryProfile; expected?: boolean; castles?: readonly CastleDefinition[]; seeds?: number } = {},
): number {
  let won = 0;
  let total = 0;
  const { expected: useExpected, castles, seeds, ...rest } = extra;
  for (const castle of castles ?? CASTLES) {
    const own = useExpected ? { ...expected(castle), ...rest } : rest;
    for (let seed = 1; seed <= (seeds ?? 80); seed++) {
      total += 1;
      if (guardianDuel({ band, castle: castle.id, seed, accuracy, policy, ...own }).won) won += 1;
    }
  }
  return won / total;
}

/**
 * Cuántas veces hace falta entrar al trono hasta ganar: cada derrota da un
 * comodín más (hasta +3) y baja 1 el golpe fuerte (hasta 2). El portero cura
 * antes de cada intento.
 */
function triesToWin(o: { band: 'young' | 'older'; castle: CastleDefinition; seed: number; accuracy: number; policy: Policy; rooms: boolean }): number {
  let losses = 0;
  const own = o.rooms ? expected(o.castle) : { kit: expectedKit(o.castle.id) };
  for (let attempt = 1; attempt <= 30; attempt++) {
    const s = o.seed * 1000 + attempt;
    if (guardianDuel({ band: o.band, castle: o.castle.id, seed: s, accuracy: o.accuracy, policy: o.policy, losses, ...own }).won) return attempt;
    losses += 1;
  }
  return Infinity;
}

describe('golpe fuerte del Guardián y portero (acta del Guardián, 10 dic)', () => {
  it('quita 2 más los corazones de más que se esperan: 3 en Pradera Uno y 4 después, calculado de las salas', () => {
    expect(GUARDIAN.smashBase).toBe(DUEL.hits.smash);
    for (const castle of CASTLES) {
      const at = regionIndex(castle.region);
      const pieces = ROOMS.filter((r) => regionIndex(r.region) >= 0 && regionIndex(r.region) <= at).length;
      expect(expectedExtraHearts(castle), castle.id).toBe(extraHearts(pieces));
      expect(guardianSmash(castle), castle.id).toBe(GUARDIAN.smashBase + extraHearts(pieces));
    }
    expect(PRADERA.map((c) => guardianSmash(c))).toEqual([3, 3]);
    expect(LATER.map((c) => guardianSmash(c))).toEqual([4, 4, 4, 4, 4, 4, 4, 4]);
  });

  it('nunca baja de 2 ni pasa de 4, y en la revancha baja 1 por derrota hasta 2', () => {
    for (const castle of CASTLES) {
      const full = guardianSmash(castle);
      for (let losses = 0; losses <= 12; losses++) {
        const smash = guardianSmash(castle, losses);
        expect(smash).toBeGreaterThanOrEqual(2);
        expect(smash).toBeLessThanOrEqual(2 + HEART_PIECES.maxExtra);
        expect(smash, `${castle.id} ${losses}`).toBe(Math.max(2, full - losses));
      }
      for (const raw of [-3, Number.NaN, 1.7]) expect(guardianSmash(castle, raw)).toBeLessThanOrEqual(full);
    }
    expect(guardianSmash(sumas, 1)).toBe(2);
    const decenas = getCastle('castillo-decenas');
    if (!decenas) throw new Error('falta el Castillo de las Decenas');
    expect([0, 1, 2, 3].map((n) => guardianSmash(decenas, n))).toEqual([4, 3, 2, 2]);
  });

  it('es el mismo para todos: no depende de los corazones que lleve; con el castillo ganado vuelve a lo esperado', () => {
    // Solo mira el castillo y las derrotas: lleve 6, 7 u 8 corazones, el número es el mismo (no los recibe).
    let state: CastlesState = {};
    state = loseGuardian(loseGuardian(state, sumas.id), sumas.id);
    expect(guardianSmash(sumas, guardianLosses(state, sumas.id))).toBe(2);
    state = winCastle(state, sumas.id);
    expect(guardianSmash(sumas, guardianLosses(state, sumas.id))).toBe(3);
  });

  it('el Escudo lo para entero; sin parar, quita lo que diga', () => {
    for (const smash of [2, 3, 4]) {
      expect(creatureAction('smash', undefined, false, smash).hearts).toBe(smash);
      for (const kind of ['blue', 'red', 'gold'] as const) expect(creatureAction('smash', { kind, firstTry: false }, false, smash).hearts).toBe(0);
      // Cortado por la Cadena, nada; y un ataque normal sigue quitando 1.
      expect(creatureAction('smash', undefined, true, smash).hearts).toBe(0);
      expect(creatureAction('attack', undefined, false, smash).hearts).toBe(1);
    }
  });

  it('el portero cura todos los corazones antes del trono, también los de más, y nunca baja lo que hay', () => {
    expect(throneHearts('young', 2)).toEqual({ hearts: 6, max: 6, shield: false });
    expect(throneHearts('older', 0, 2)).toEqual({ hearts: 8, max: 8, shield: false });
    expect(throneHearts('older', undefined, 1).hearts).toBe(7);
    for (let saved = 0; saved <= 9; saved++) {
      const out = throneHearts('young', saved, 2);
      expect(out.hearts).toBe(out.max);
      expect(out.hearts).toBeGreaterThanOrEqual(Math.min(saved, out.max));
    }
  });
});

describe('duelo con el Guardián (simulado)', () => {
  it('acertando todo a la primera se gana siempre', () => {
    for (const band of ['young', 'older'] as const) {
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 30; seed++) expect(guardianDuel({ band, castle: castle.id, seed, accuracy: 1 }).won, `${band} ${castle.id} ${seed}`).toBe(true);
      }
    }
  });

  it('con los corazones y el kit que se esperan: al 40 % se gana a menudo pero no siempre; al 70–75 %, casi siempre; al 85 %, siempre', () => {
    for (const band of ['young', 'older'] as const) {
      for (const [name, castles] of [['Pradera', PRADERA], ['después', LATER]] as const) {
        const at = (accuracy: number, policy: Policy = 'weakChaser'): number => guardianWins(band, accuracy, policy, { expected: true, castles, seeds: 160 });
        const where = `${band} ${name}`;
        // Con el Guardián que pregunta (#217, debate del remate del 11 dic): del 76 al 85 %. Antes, cuando cada
        // gesto era la pregunta y fallarla dejaba pegar al Guardián, del 56 al 63 % (acta del Guardián).
        const weak = at(0.4);
        expect(weak, `${where} 40 %`).toBeGreaterThanOrEqual(0.6);
        expect(weak, `${where} 40 %`).toBeLessThanOrEqual(0.9);
        expect(at(0.7), `${where} 70 %`).toBeGreaterThanOrEqual(0.95);
        expect(at(0.75), `${where} 75 %`).toBeGreaterThanOrEqual(0.95);
        expect(at(0.85), `${where} 85 %`).toBe(1);
      }
    }
  });

  it('con 6 corazones y sin mejoras (sin salas): al 75 % se gana casi siempre y al 40 %, por poco', () => {
    for (const band of ['young', 'older'] as const) {
      // Con el Guardián que pregunta: 99 % al 75 %, 98–99 % al 70 %, y del 60 al 70 % al 40 % (antes, del 48 al 54 %).
      expect(guardianWins(band, 0.75), `${band} 75 %`).toBeGreaterThanOrEqual(0.95);
      expect(guardianWins(band, 0.85), `${band} 85 %`).toBeGreaterThanOrEqual(0.99);
      expect(guardianWins(band, 0.7), `${band} 70 %`).toBeGreaterThanOrEqual(0.9);
      const weak = guardianWins(band, 0.4);
      expect(weak, `${band} 40 %`).toBeGreaterThanOrEqual(0.5);
      expect(weak, `${band} 40 %`).toBeLessThanOrEqual(0.8);
    }
  });

  it('acertando el 40 %, leer a la criatura sirve: el cuidadoso gana más que quien persigue la debilidad, y este más que el descuidado', () => {
    // Con el juego modelado tal cual (no resolver ni con Uni nunca quita corazones en el Guardián) y el kit
    // que se espera en cada castillo, con los corazones de más esperados o con 6 (sin salas). Con el Escudo
    // azul de partida en todos los castillos, el cuidadoso y quien persigue la debilidad quedan igual (59 %):
    // lo que le da ventaja es el rebote del Escudo rojo, que se gana en el segundo castillo.
    for (const band of ['young', 'older'] as const) {
      for (const extra of [{ expected: true }, { expected: true, extraHearts: 0 }]) {
        const careful = guardianWins(band, 0.4, 'careful', extra);
        const chaser = guardianWins(band, 0.4, 'weakChaser', extra);
        const careless = guardianWins(band, 0.4, 'careless', extra);
        expect(careful, `${band} ${JSON.stringify(extra)}`).toBeGreaterThan(chaser);
        expect(chaser, `${band} ${JSON.stringify(extra)}`).toBeGreaterThan(careless);
      }
    }
  });

  it('en la revancha hay un comodín más y un golpe fuerte más flojo por derrota: nadie necesita más de 6 intentos', () => {
    const kids = [
      { accuracy: 0.4, policy: 'weakChaser', rooms: false },
      { accuracy: 0.4, policy: 'weakChaser', rooms: true },
      { accuracy: 0.3, policy: 'weakChaser', rooms: false },
      { accuracy: 0.75, policy: 'careless', rooms: false },
      { accuracy: 0.75, policy: 'careless', rooms: true },
      { accuracy: 0.4, policy: 'careless', rooms: false },
      { accuracy: 0.4, policy: 'careful', rooms: false },
    ] as const;
    for (const band of ['young', 'older'] as const) {
      for (const kid of kids) {
        const tries: number[] = [];
        for (const castle of CASTLES) for (let seed = 1; seed <= 40; seed++) tries.push(triesToWin({ band, castle, seed, ...kid }));
        const who = `${band} ${kid.accuracy} ${kid.policy} ${kid.rooms ? 'con salas' : 'sin salas'}`;
        // Acta: el peor caso era el descuidado del 40 % sin salas, con 5 intentos. Con el Guardián que pregunta
        // (#217) el peor es el del 30 % que persigue la debilidad, con 6 de 8 a 12 (todos los demás, 5 o menos).
        expect(Math.max(...tries), who).toBeLessThanOrEqual(kid.accuracy < 0.4 ? 6 : 5);
        if (kid.policy === 'careless' && kid.accuracy === 0.75) expect(Math.max(...tries), who).toBeLessThanOrEqual(3);
        if (kid.policy === 'weakChaser' && kid.accuracy === 0.4) expect(tries.filter((n) => n <= 3).length / tries.length, who).toBeGreaterThanOrEqual(0.95);
      }
    }
  });

  it('💎 Saber no cambia el Guardián: sus preguntas son siempre las de la prueba, y la nota no cambia (#223)', () => {
    const strong = { ...BASE_KIT, challenge: challengeDamage(knowledgeMax()) };
    expect(strong.challenge).toBe(20);
    for (const band of ['young', 'older'] as const) {
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 20; seed++) {
          for (const accuracy of [0.4, 0.75]) {
            const plain = guardianDuel({ band, castle: castle.id, seed, accuracy, profile: AT_TABLES });
            const sabio = guardianDuel({ band, castle: castle.id, seed, accuracy, profile: AT_TABLES, kit: strong });
            // Las preguntas de la prueba son siempre las de la cola, en orden (los turnos libres van aparte, sin nota).
            const queue = castleExamQueue(castle.id, seed);
            expect(sabio.answers.map((a) => a.skill), `${band} ${castle.id} ${seed}`).toEqual(queue.slice(0, sabio.answers.length));
            expect(plain.answers.map((a) => a.skill), `${band} ${castle.id} ${seed}`).toEqual(queue.slice(0, plain.answers.length));
          }
        }
      }
      // Lo que pasa después de la prueba casi no cuenta: como mucho 4 puntos de diferencia (eran 3; con la red
      // de corazones del 13 dic los duelos duran algo más y el reto tiene un turno más para notarse).
      const plain = guardianWins(band, 0.4, 'weakChaser', { profile: AT_TABLES });
      const sabio = guardianWins(band, 0.4, 'weakChaser', { profile: AT_TABLES, kit: strong });
      expect(Math.abs(sabio - plain), band).toBeLessThanOrEqual(0.04 + 1e-9);
    }
  });

  it('con el kit más fuerte (siete mejoras y 8 corazones), el reto a 24 no añade nada y al 40 % se gana como mucho el 93 %', () => {
    const all = CASTLES.reduce<CastlesState>((state, c) => winCastle(state, c.id), {});
    const kit = duelKit(all, knowledgeMax());
    expect(kit).toMatchObject({ shield: 'gold', starCard: true, reserve: true, challenge: 20 + WEIGHT_CARD_BONUS });
    for (const band of ['young', 'older'] as const) {
      const extra = { kit, extraHearts: 2, profile: AT_TABLES };
      // Igual con el reto a 14 que a 20: lo que sube es por los corazones de más, no por Saber.
      const sabio = guardianWins(band, 0.4, 'weakChaser', extra);
      const plain = guardianWins(band, 0.4, 'weakChaser', { ...extra, kit: { ...kit, challenge: BASE_KIT.challenge } });
      // 4 puntos como mucho (eran 3 antes de la red de corazones del 13 dic: los duelos duran algo más).
      expect(Math.abs(sabio - plain), `${band} 40 %`).toBeLessThanOrEqual(0.04);
      expect(guardianWins(band, 0.75, 'weakChaser', extra), `${band} 75 %`).toBeGreaterThanOrEqual(0.95);
      // Acta del Guardián (golpe de 4): 76 % de 5 a 8 y 70 % de 8 a 12. Con el Guardián que pregunta (#217), del
      // 81 al 89 %: fallar una pregunta ya no le deja pegar. Lo que se mira es que el kit no lo regale.
      // Con la red de corazones (13 dic, un golpe no deja a 0 con 3 o más) sube medio punto: tope 93 %.
      expect(guardianWins(band, 0.4, 'weakChaser', { ...extra, castles: LATER }), `${band} 40 %`).toBeLessThanOrEqual(0.93);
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
