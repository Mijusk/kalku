import { describe, expect, it } from 'vitest';
import { createProfile, createRng, SKILLS, type MasteryProfile, type Rng, type SkillId } from '@kalku/exercises';
import { isCastleStyle, MAP_SPRITES } from '@kalku/art';
import {
  bellsBack,
  BELLS_TOTAL,
  castleExamQueue,
  castleOfStep,
  castleProgress,
  castlesIn,
  castlesSoFar,
  castleSkill,
  CASTLES,
  CHARACTERS,
  creatureAction,
  CURRICULUM_BLOCKS,
  EXAM_MIN_ANSWERS,
  EXAM_QUESTIONS,
  getCastle,
  GUARDIAN,
  gradeExam,
  guardableOperators,
  keyPicks,
  nextIntent,
  nextRoom,
  parseCastles,
  regionStory,
  rematchQueue,
  SCENES,
  sealsWon,
  spellBook,
  spellEffect,
  spellReady,
  startHearts,
  stepIndex,
  suggestSpell,
  takeHit,
  throneOpen,
  TOOLS,
  useShield,
  validateCastles,
  winCastle,
  winKey,
  withCastlesSoFar,
  type CastlesState,
  type ExamAnswer,
  type Spell,
} from '../src/index.js';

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

  it('lo guardado se lee sin fiarse', () => {
    expect(parseCastles(undefined)).toEqual({});
    expect(parseCastles([1, 2])).toEqual({});
    expect(
      parseCastles({
        'castillo-sumas': { keys: ['patio', 'patio', 'no-existe', 3], won: 'sí' },
        'castillo-falso': { keys: [], won: true },
      }),
    ).toEqual({ 'castillo-sumas': { keys: ['patio'], won: false } });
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
 * `GUARDIAN.phaseHp`, sin amigo que ayude, un solo hechizo (la pregunta de la
 * prueba que toca) y el Escudo; el niño lee el patrón y se pone el escudo
 * cuando carga. Cada turno es una pregunta de la prueba.
 */
function guardianDuel(o: { band: 'young' | 'older'; castle: string; seed: number; accuracy: number }): { won: boolean; answers: ExamAnswer[] } {
  const rng: Rng = createRng(o.seed);
  const queue = castleExamQueue(o.castle, o.seed);
  let hearts = startHearts(o.band, undefined);
  let last: Spell | undefined;
  const answers: ExamAnswer[] = [];
  let asked = 0;
  for (let phase = 0; phase < GUARDIAN.phases; phase += 1) {
    let hp = GUARDIAN.phaseHp;
    let intent = nextIntent({ band: o.band, who: 'boss', previous: undefined, turn: 0, phase, tutorial: false, guardable: [], weakTo: undefined }, rng);
    for (let turn = 1; hp > 0; turn += 1) {
      const skill = queue[asked] ?? queue[queue.length - 1] ?? 'add-within-10';
      asked += 1;
      const spells = spellBook(createProfile(), { forced: skill });
      expect(guardableOperators(spells)).toEqual([]);
      const ctx = { weakTo: undefined, intent: intent.id, guard: intent.guard };
      const ready = spells.filter((s) => spellReady(s, last));
      const idea = suggestSpell(spells, ctx, hearts.shield, last);
      const spell = ready.find((s) => s.id === idea) ?? (ready[0] as Spell);
      last = spell;
      const tries = [rng.chance(o.accuracy), rng.chance(o.accuracy), rng.chance(o.accuracy)];
      const firstTry = tries[0] === true;
      if (asked <= queue.length) answers.push({ skill, firstTry });
      if (tries.some(Boolean)) {
        const effect = spellEffect(spell, { ...ctx, helped: !firstTry });
        if (effect.shield) hearts = { ...hearts, shield: true };
        hp -= effect.damage;
      }
      if (hp <= 0) break;
      const act = creatureAction(intent.id, hearts.shield);
      if (act.blocked) hearts = useShield(hearts);
      hp -= act.bounce;
      if (act.hearts > 0) hearts = takeHit(hearts, act.hearts).state;
      if (hearts.hearts <= 0) return { won: false, answers };
      intent = nextIntent({ band: o.band, who: 'boss', previous: intent.id, turn, phase, tutorial: false, guardable: [], weakTo: undefined }, rng);
    }
  }
  return { won: true, answers };
}

describe('duelo con el Guardián (simulado)', () => {
  it('acertando todo a la primera se gana siempre', () => {
    for (const band of ['young', 'older'] as const) {
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 30; seed++) expect(guardianDuel({ band, castle: castle.id, seed, accuracy: 1 }).won, `${band} ${castle.id} ${seed}`).toBe(true);
      }
    }
  });

  it('con un 75 % de aciertos se gana casi siempre, pero no de calle', () => {
    for (const band of ['young', 'older'] as const) {
      let won = 0;
      let total = 0;
      let weakWon = 0;
      for (const castle of CASTLES) {
        for (let seed = 1; seed <= 80; seed++) {
          total += 1;
          if (guardianDuel({ band, castle: castle.id, seed, accuracy: 0.75 }).won) won += 1;
          if (guardianDuel({ band, castle: castle.id, seed, accuracy: 0.4 }).won) weakWon += 1;
        }
      }
      expect(won / total, `${band} 75 %`).toBeGreaterThan(0.8);
      // Acertando poco, el Guardián gana más a menudo: el sello significa algo.
      expect(weakWon / total, `${band} 40 %`).toBeLessThan(won / total);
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
