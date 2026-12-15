import { describe, expect, it } from 'vitest';
import { formatExercise, getSkill, SKILL_IDS, skillDifficulty } from '@kalku/exercises';
import {
  clampTeams,
  defaultPizarraBoss,
  hitPizarraBoss,
  newPizarraGame,
  parsePizarraGame,
  PIZARRA,
  PIZARRA_BOSSES,
  pizarraBoss,
  pizarraBossHp,
  pizarraNames,
  pizarraPhase,
  pizarraTurn,
  pizarraTurns,
  resumePizarraGame,
  reviewSkill,
} from '../src/index.js';

describe('modo pizarra (#125): las tres cuentas de cada turno', () => {
  it('son de la habilidad elegida (o su repaso), distintas y de menos a más difíciles', () => {
    for (const skill of SKILL_IDS) {
      for (let seed = 0; seed < 300; seed++) {
        const cards = pizarraTurn({ skill, seed: seed * 7919, turn: seed % 9 });
        expect(cards.map((c) => c.level)).toEqual([1, 2, 3]);
        const [easy, mid, hard] = cards.map((c) => c.exercise);
        if (!easy || !mid || !hard) throw new Error('faltan cuentas');
        expect(easy.skill).toBe(reviewSkill(skill));
        expect(mid.skill).toBe(skill);
        expect(hard.skill).toBe(skill);
        expect(easy.difficulty).toBeLessThanOrEqual(mid.difficulty);
        expect(mid.difficulty).toBeLessThanOrEqual(hard.difficulty);
        expect(new Set(cards.map((c) => formatExercise(c.exercise))).size).toBe(3);
        // Respuestas que se pueden escribir en papel: enteros de 0 a 199 (contar y comparar llegan a 199);
        // en la medida, hasta 5.000 (5 kilos son 5.000 gramos), con 4 cifras en el teclado.
        for (const c of cards) {
          expect(Number.isInteger(c.exercise.answer)).toBe(true);
          expect(c.exercise.answer).toBeGreaterThanOrEqual(0);
          expect(c.exercise.answer).toBeLessThanOrEqual(c.exercise.unit ? 5000 : 199);
        }
      }
    }
  });

  it('la de reto completa el hueco, salvo en los problemas', () => {
    for (const skill of SKILL_IDS) {
      const hard = pizarraTurn({ skill, seed: 42, turn: 0 })[2]?.exercise;
      // Los problemas y las fracciones (con enunciado) siempre preguntan el resultado.
      if (getSkill(skill).operator === 'mixed' || skill.startsWith('frac-')) expect(hard?.format).toBe('result');
      else expect(hard?.format).toBe('missing');
    }
  });

  it('el repaso es una habilidad anterior de la misma operación cuando la hay', () => {
    expect(reviewSkill('add-within-10')).toBe('add-within-10');
    // Las tablas repasan la tabla de antes (#142).
    expect(reviewSkill('mult-3-4')).toBe('mult-2-5-10');
    expect(getSkill(reviewSkill('mult-8-9')).operator).toBe('*');
    expect(reviewSkill('sub-within-20-borrow')).toBe('sub-within-20-no-borrow');
    expect(reviewSkill('sub-within-100-no-borrow')).toBe('sub-within-20-no-borrow');
    for (const skill of SKILL_IDS) expect(skillDifficulty(reviewSkill(skill))).toBeLessThanOrEqual(skillDifficulty(skill));
  });

  it('la misma partida y el mismo turno dan las mismas cuentas; otro turno, otras', () => {
    const a = pizarraTurn({ skill: 'add-within-20-carry', seed: 123, turn: 4 }).map((c) => formatExercise(c.exercise));
    const b = pizarraTurn({ skill: 'add-within-20-carry', seed: 123, turn: 4 }).map((c) => formatExercise(c.exercise));
    const next = pizarraTurn({ skill: 'add-within-20-carry', seed: 123, turn: 5 }).map((c) => formatExercise(c.exercise));
    expect(a).toEqual(b);
    expect(next).not.toEqual(a);
  });
});

describe('modo pizarra: la vida del jefe', () => {
  it('depende de equipos y minutos, con un mínimo', () => {
    expect(pizarraTurns(10)).toBe(4);
    expect(pizarraTurns(15)).toBe(6);
    expect(pizarraTurns(20)).toBe(8);
    expect(pizarraBossHp(6, 15)).toBe(21);
    expect(pizarraBossHp(1, 10)).toBe(PIZARRA.minHp);
    expect(pizarraBossHp(12, 15)).toBeGreaterThan(pizarraBossHp(6, 15));
    expect(pizarraBossHp(6, 20)).toBeGreaterThan(pizarraBossHp(6, 10));
  });

  it('acertando el 70 % de las veces, la clase lo salva en el tiempo elegido', () => {
    for (let teams = PIZARRA.minTeams; teams <= PIZARRA.maxTeams; teams++) {
      for (const minutes of PIZARRA.minutes) {
        let game = newPizarraGame({ boss: 'pradera-uno', skill: 'add-within-10', teams, minutes }, 1);
        // Aciertos repartidos: cada turno, los que tocan para llevar el 70 % acumulado.
        let done = 0;
        for (let t = 1; t <= pizarraTurns(minutes); t++) {
          const total = Math.round(0.7 * teams * t);
          game = hitPizarraBoss(game, total - done);
          done = total;
        }
        expect(game.hp, `${teams} equipos, ${minutes} min`).toBe(0);
      }
    }
  });

  it('fallar nunca suma vida ni resta golpes, y no se pasa de los equipos', () => {
    const game = newPizarraGame({ boss: 'pradera-uno', skill: 'add-within-10', teams: 5, minutes: 15 }, 9);
    expect(hitPizarraBoss(game, 0).hp).toBe(game.hp);
    expect(hitPizarraBoss(game, -3).hp).toBe(game.hp);
    expect(hitPizarraBoss(game, Number.NaN).hp).toBe(game.hp);
    expect(hitPizarraBoss(game, 50).hp).toBe(game.hp - 5);
    expect(hitPizarraBoss(game, 2).turn).toBe(1);
    let dead = game;
    for (let i = 0; i < 20; i++) dead = hitPizarraBoss(dead, 5);
    expect(dead.hp).toBe(0);
  });

  it('se encoge a la mitad y se salva a 0', () => {
    expect(pizarraPhase({ hp: 20, maxHp: 20 })).toBe(0);
    expect(pizarraPhase({ hp: 11, maxHp: 20 })).toBe(0);
    expect(pizarraPhase({ hp: 10, maxHp: 20 })).toBe(1);
    expect(pizarraPhase({ hp: 1, maxHp: 20 })).toBe(1);
    expect(pizarraPhase({ hp: 0, maxHp: 20 })).toBe(2);
  });

  it('seguir otro día guarda la vida que le queda', () => {
    let game = newPizarraGame({ boss: 'bosque-decenas', skill: 'tens-units', teams: 6, minutes: 15 }, 3);
    game = hitPizarraBoss(game, 4);
    const resumed = resumePizarraGame(game, { teams: 4, minutes: 10 });
    expect(resumed.hp).toBe(game.hp);
    expect(resumed.maxHp).toBe(game.maxHp);
    expect(resumed.teams).toBe(4);
    expect(resumed.minutes).toBe(10);
  });

  it('equipos y minutos fuera de rango se corrigen', () => {
    expect(clampTeams(0)).toBe(PIZARRA.minTeams);
    expect(clampTeams(99)).toBe(PIZARRA.maxTeams);
    expect(clampTeams(Number.NaN)).toBe(PIZARRA.defaultTeams);
    expect(newPizarraGame({ boss: 'x', skill: 'add-within-10', teams: 4, minutes: 7 }, 1).minutes).toBe(PIZARRA.defaultMinutes);
  });
});

describe('modo pizarra: jefes y partida guardada', () => {
  it('los jefes son los de la historia y el de cada habilidad sale de su región', () => {
    expect(PIZARRA_BOSSES).toEqual(['pradera-uno', 'bosque-decenas', 'montes-tablas', 'lago-reparto', 'valle-mercado', 'costa-espejos', 'cumbres-viento']);
    expect(pizarraBoss('pradera-uno').character).toBe('borron');
    expect(pizarraBoss('bosque-decenas').becomes).toBe('ovillo');
    expect(defaultPizarraBoss('add-within-20-carry')).toBe('pradera-uno');
    expect(defaultPizarraBoss('add-within-100-carry')).toBe('bosque-decenas');
    expect(newPizarraGame({ boss: 'otro', skill: 'tens-units', teams: 4, minutes: 10 }, 1).boss).toBe('bosque-decenas');
    expect(pizarraNames('pradera-uno').boss.es).toBe('Gran Borrón');
    expect(pizarraNames('pradera-uno').rescued.es).toBe('Borroncito');
    expect(pizarraNames('bosque-decenas').rescued).toEqual({ es: 'Ovillo', ca: 'Cabdell' });
    // Las tablas, con el Gran Alud de los Montes.
    expect(defaultPizarraBoss('word-problems-within-100')).toBe('bosque-decenas');
    for (const skill of ['mult-2-5-10', 'mult-8-9', 'word-problems-mult'] as const) expect(defaultPizarraBoss(skill)).toBe('montes-tablas');
    expect(pizarraNames('montes-tablas')).toEqual({ boss: { es: 'Gran Alud', ca: 'Gran Allau' }, rescued: { es: 'Bolita', ca: 'Boleta' } });
    // Dividir, con el Gran Remolino del Lago (#169).
    for (const skill of ['div-share', 'div-tables', 'div-remainder', 'word-problems-div'] as const) expect(defaultPizarraBoss(skill)).toBe('lago-reparto');
    expect(pizarraNames('lago-reparto')).toEqual({ boss: { es: 'Gran Remolino', ca: 'Gran Remolí' }, rescued: { es: 'Rizo', ca: 'Ris' } });
  });

  it('una partida guardada se lee igual y una tocada no vale', () => {
    const game = hitPizarraBoss(newPizarraGame({ boss: 'pradera-uno', skill: 'sub-within-10', teams: 6, minutes: 15 }, 77), 3);
    expect(parsePizarraGame(JSON.parse(JSON.stringify(game)))).toEqual(game);
    expect(parsePizarraGame(null)).toBeNull();
    expect(parsePizarraGame({ ...game, skill: 'multiplicar' })).toBeNull();
    expect(parsePizarraGame({ ...game, hp: game.maxHp + 1 })).toBeNull();
    expect(parsePizarraGame({ ...game, minutes: 7 })).toBeNull();
    expect(parsePizarraGame({ ...game, teams: 0 })).toBeNull();
  });
});
