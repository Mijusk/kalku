import { describe, expect, it } from 'vitest';
import { createRng } from '@kalku/exercises';
import {
  ATTIC,
  ATTIC_GAMES,
  atticMark,
  atticOn,
  atticSeed,
  atticStep,
  atticToday,
  atticTwists,
  checkPath,
  dayAfter,
  EYE,
  EYE_TWISTS,
  eyeDrift,
  eyeGuides,
  eyePlace,
  eyeRings,
  eyeShots,
  eyeText,
  eyeValue,
  GHOST,
  GHOST_TWISTS,
  ghostAnswer,
  ghostChunks,
  ghostDone,
  ghostRound,
  makePathBoard,
  markKey,
  NEW_ATTIC,
  newGhostRun,
  noteDrift,
  noteScore,
  parseAttic,
  PATH,
  PATH_TWISTS,
  pathBoards,
  pathDrift,
  pathHint,
  pathNeighbors,
  pathRuleOk,
  pathSum,
  pathTop,
  startAttempt,
  tapPath,
  triesLeft,
  type AtticPick,
  type AtticState,
  type PathBoard,
} from '../src/index.js';

const STEPS = [0, 1, 2, 3, 4, 5, 6];

describe('el destacado del día', () => {
  it('en doce días salen las doce versiones, y dos días seguidos cambian de juego', () => {
    let day = '2027-01-08';
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const pick = atticToday(day);
      expect(atticTwists(pick.game)).toContain(pick.twist);
      expect(atticToday(dayAfter(day)).game).not.toBe(pick.game);
      seen.add(`${pick.game}:${pick.twist}`);
      day = dayAfter(day);
    }
    expect(seen.size).toBe(12);
  });

  it('una clase que solo juega los jueves tampoco repite en doce semanas', () => {
    const seen = new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(atticToday(dayAfter('2027-01-07', i * 7)))));
    expect(seen.size).toBe(12);
  });

  it('la semilla cambia con el día y el intento, y es la misma para todos', () => {
    const pick = atticToday('2027-01-08');
    expect(atticSeed('2027-01-08', pick, 1)).toBe(atticSeed('2027-01-08', pick, 1));
    expect(atticSeed('2027-01-08', pick, 1)).not.toBe(atticSeed('2027-01-08', pick, 2));
    expect(atticSeed('2027-01-08', pick, 1)).not.toBe(atticSeed('2027-01-20', pick, 1));
  });
});

describe('intentos y marca', () => {
  const pick: AtticPick = { game: 'path', twist: 'free' };

  it('tres al día, se gastan al empezar y vuelven al día siguiente; practicar no gasta', () => {
    let state: AtticState = NEW_ATTIC;
    for (let i = 0; i < 3; i++) state = startAttempt(state, '2027-01-08', 'path', true);
    expect(triesLeft(state, '2027-01-08')).toBe(0);
    state = startAttempt(state, '2027-01-08', 'eye', false);
    expect(state.tries).toBe(ATTIC.tries);
    expect(state.opened).toEqual(['path', 'eye']);
    expect(triesLeft(state, '2027-01-09')).toBe(3);
  });

  it('la marca nunca baja y es de cada versión y escalón', () => {
    let state = noteScore(NEW_ATTIC, pick, 3, 12);
    state = noteScore(state, pick, 3, 9);
    expect(atticMark(state, pick, 3)).toBe(12);
    expect(atticMark(state, pick, 4)).toBeUndefined();
    expect(noteScore(state, pick, 3, 0)).toBe(state);
    expect(markKey({ game: 'ghost', twist: 'back' }, 5)).toBe('ghost:back');
  });

  it('el escalón es el del curso: sube al empezar otra vuelta de doce días y baja al día siguiente', () => {
    let state = startAttempt(NEW_ATTIC, '2027-01-08', 'path', true);
    expect(atticStep(state, 'path', 3, 'older')).toBe(3);
    state = noteDrift(state, 'path', 1);
    state = noteDrift(state, 'path', 0);
    state = noteDrift(state, 'path', 1);
    expect(atticStep(state, 'path', 3, 'older')).toBe(3);
    // Mañana, el mismo escalón (y los votos guardados); en la vuelta siguiente, uno más.
    const tomorrow = atticOn(state, '2027-01-09');
    expect(atticStep(tomorrow, 'path', 3, 'older')).toBe(3);
    expect(tomorrow.drift.path).toBe(2);
    const next = atticOn(tomorrow, dayAfter('2027-01-08', ATTIC.round));
    expect(next.drift.path).toBe(0);
    const stuck = noteDrift(noteDrift(startAttempt(NEW_ATTIC, '2027-01-08', 'eye', true), 'eye', 0), 'eye', -1);
    expect(atticStep(atticOn(stuck, '2027-01-09'), 'eye', 3, 'older')).toBe(2);
    expect(atticStep(next, 'path', 3, 'older')).toBe(4);
    expect(atticStep(next, 'path', 6, 'older')).toBe(6);
    expect(atticStep(next, 'eye', 3, 'older')).toBe(3);
    expect(atticStep(NEW_ATTIC, 'eye', null, 'young')).toBe(1);
  });

  it('lee lo guardado y descarta lo raro', () => {
    let state = startAttempt(NEW_ATTIC, '2027-01-08', 'ghost', true);
    state = noteDrift(noteScore(noteScore(state, { game: 'ghost', twist: 'pair' }, 0, 6), pick, 2, 14), 'eye', -1);
    expect(parseAttic(JSON.parse(JSON.stringify(state)))).toEqual(state);
    expect(parseAttic(null)).toEqual(NEW_ATTIC);
    expect(parseAttic({ day: 'ayer', tries: 99, opened: ['x', 'eye'], marks: { 'ghost:same': 7.9, 'otra': 3, 'eye:far:9': 4, 'path:free:1': -2 }, shift: { path: 'a', eye: 400 }, drift: [] })).toEqual({
      ...NEW_ATTIC,
      tries: 3,
      opened: ['eye'],
      marks: { 'ghost:same': 7 },
      shift: { path: 0, eye: 7 },
    });
  });
});

describe('El Número Fantasma', () => {
  it('cada versión cumple su regla siempre', () => {
    for (const twist of GHOST_TWISTS) {
      for (let seed = 0; seed < 600; seed++) {
        for (let length = GHOST.min; length <= GHOST.max; length++) {
          const r = ghostRound({ twist, seed, round: seed % 5, length });
          expect(r.shown.join('').length).toBe(length);
          for (const n of r.shown) expect(n, `${twist} ${n}`).toMatch(/^[1-9]\d*$/);
          expect(r.answer, `${twist} ${r.shown.join()}`).toMatch(/^[1-9]\d*$/);
          if (twist === 'same') expect(r.answer).toBe(r.shown[0]);
          if (twist === 'back') {
            expect([...r.answer].reverse().join('')).toBe(r.shown[0]);
            expect(r.answer).not.toBe(r.shown[0]);
          }
          if (twist === 'pair') {
            expect(r.shown).toHaveLength(2);
            expect(r.answer).toBe(r.shown[r.ask]);
            expect(r.shown[0]).not.toBe(r.shown[1]);
          }
          if (twist === 'sorted') {
            expect([...(r.shown[0] ?? '')].sort().join('')).toBe(r.answer);
            expect(r.answer).not.toBe(r.shown[0]);
          }
        }
      }
    }
  });

  it('acertar alarga, fallar vuelve a enseñar el mismo, y dos fallos acortan', () => {
    let run = newGhostRun('same', 7, 3, undefined);
    expect(run.length).toBe(3);
    run = ghostAnswer(run, true);
    expect(run).toMatchObject({ round: 1, length: 4, best: 3 });
    const before = ghostRound(run);
    run = ghostAnswer(run, false);
    expect(run).toMatchObject({ round: 1, length: 4, again: true, best: 3 });
    expect(ghostRound(run)).toEqual(before);
    expect(ghostAnswer(run, true)).toMatchObject({ round: 2, length: 4, best: 4 });
    run = ghostAnswer(run, false);
    expect(run).toMatchObject({ round: 2, length: 3, again: false, best: 3 });
    while (!ghostDone(run)) run = ghostAnswer(run, true);
    expect(run.best).toBe(5);
    expect(ghostAnswer(run, true)).toBe(run);
  });

  it('empieza por debajo de la marca y nunca con menos de dos cifras', () => {
    expect(newGhostRun('same', 1, 2, 8).length).toBe(6);
    expect(newGhostRun('back', 1, 0, undefined).length).toBe(2);
    // Si su marca es más baja que lo de su curso, manda su marca.
    expect(newGhostRun('same', 1, 6, 4).length).toBe(2);
    expect(newGhostRun('same', 1, 6, undefined).length).toBe(5);
  });

  it('con dos fantasmas, la segunda vez no se sabe por cuál se pregunta', () => {
    let changed = 0;
    for (let seed = 0; seed < 400; seed++) {
      const run = { twist: 'pair', seed: seed * 7919, round: seed % 5, length: 6 } as const;
      const [first, second] = [ghostRound(run), ghostRound({ ...run, again: true })];
      expect(second.shown).toEqual(first.shown);
      if (first.ask !== second.ask) changed++;
    }
    expect(changed).toBeGreaterThan(130);
    expect(changed).toBeLessThan(270);
  });

  it('la pista parte el número en trozos sin perder cifras', () => {
    expect(ghostChunks('4782')).toEqual(['47', '82']);
    expect(ghostChunks('478')).toEqual(['4', '7', '8']);
    expect(ghostChunks('478215')).toEqual(['478', '215']);
    expect(ghostChunks('47821')).toEqual(['47', '821']);
    for (let n = 2; n <= 10; n++) expect(ghostChunks('1234567890'.slice(0, n)).join('')).toBe('1234567890'.slice(0, n));
  });
});

/** Recorre el tablero entero, sin usar el que lleva dentro, para comprobar lo que promete. */
function bruteLongest(board: PathBoard): { count: number; longest: number } {
  let count = 0;
  let longest = 0;
  const go = (path: number[]): void => {
    const sum = pathSum(board, path);
    if (sum > board.target) return;
    if (sum === board.target) {
      if (path.length > 1 && pathRuleOk(board, path)) {
        count++;
        longest = Math.max(longest, path.length);
      }
      return;
    }
    for (let i = 0; i < board.cells.length; i++) if (!path.includes(i) && pathNeighbors(board.size, path[path.length - 1] as number, i)) go([...path, i]);
  };
  board.cells.forEach((_, i) => go([i]));
  return { count, longest };
}

describe('El Camino Justo', () => {
  it('siempre hay varios caminos buenos, uno más largo que buscar y un total de su curso', () => {
    const max = [8, 14, 30, 70, 150, 120, 40];
    for (const twist of PATH_TWISTS) {
      for (const step of STEPS) {
        for (let seed = 1; seed <= 120; seed++) {
          const b = makePathBoard(twist, step, seed * 7919);
          const where = `${twist} escalón ${step} semilla ${seed}: ${b.cells.join(',')} = ${b.target}`;
          expect(b.target, where).toBeLessThanOrEqual(max[step] ?? 0);
          expect(checkPath(b, b.short), where).toEqual({ kind: 'exact' });
          for (let i = 1; i < b.short.length; i++) expect(pathNeighbors(b.size, b.short[i - 1] as number, b.short[i] as number), where).toBe(true);
          expect(b.short.length, where).toBeGreaterThanOrEqual(3);
          expect(b.longest, where).toBe(PATH.longest[b.size]);
          expect(pathTop(step)).toBe(b.longest * PATH.boards);
          expect(b.longest, where).toBeGreaterThan(b.short.length);
          if (seed <= 6) expect(bruteLongest(b).longest, where).toBe(b.longest);
          if (seed <= 6) expect(bruteLongest(b).count, where).toBeGreaterThanOrEqual(4);
        }
      }
    }
  });

  it('con la misma semilla sale lo mismo, y los tres tableros de un intento son distintos', () => {
    const boards = pathBoards('free', 3, 42);
    expect(pathBoards('free', 3, 42)).toEqual(boards);
    expect(new Set(boards.map((b) => b.cells.join())).size).toBe(3);
  });

  it('comprobar dice cuánto falta o sobra, o que falta la regla', () => {
    const base = { size: 3, cells: [1, 2, 3, 1, 1, 1, 2, 2, 2], unit: 1, target: 6, truffle: undefined, short: [0, 1, 2], longest: 5 } as const;
    expect(checkPath({ ...base, twist: 'free' }, [0, 1])).toEqual({ kind: 'under', by: 3 });
    expect(checkPath({ ...base, twist: 'free' }, [0, 1, 2, 5])).toEqual({ kind: 'over', by: 1 });
    expect(checkPath({ ...base, twist: 'shore' }, [2, 1, 0])).toEqual({ kind: 'exact' });
    expect(checkPath({ ...base, twist: 'truffle', truffle: 4 }, [0, 1, 2])).toEqual({ kind: 'rule' });
  });

  it('tocar añade vecinas y deshace, y un toque lejos no borra el camino', () => {
    expect(tapPath(3, [], 4)).toEqual([4]);
    expect(tapPath(3, [4], 5)).toEqual([4, 5]);
    expect(tapPath(3, [4, 5], 5)).toEqual([4]);
    expect(tapPath(3, [4, 5, 2], 4)).toEqual([4]);
    expect(tapPath(3, [4], 0)).toEqual([0]);
    expect(tapPath(3, [4, 5], 0)).toEqual([4, 5]);
  });

  it('las pistas enseñan cada vez más y el escalón se mueve con lo que hace', () => {
    const b = makePathBoard('free', 3, 5);
    expect(pathHint(b, 1)).toHaveLength(1);
    expect(pathHint(b, 3)).toEqual(b.short);
    const good = { tiles: 5, longest: 6, hints: 0 };
    expect(pathDrift([good, good, good])).toBe(1);
    expect(pathDrift([good, good, { ...good, hints: 1 }])).toBe(0);
    expect(pathDrift([good, { ...good, hints: 3 }, { ...good, hints: 3 }])).toBe(-1);
    expect(pathDrift([good])).toBe(0);
  });
});

describe('A Ojo', () => {
  it('los cinco tiros caen dentro de la recta, repartidos y sin repetir', () => {
    for (const twist of EYE_TWISTS) {
      for (const step of STEPS) {
        for (let seed = 1; seed <= 150; seed++) {
          const shots = eyeShots(twist, step, seed * 104_729);
          const where = `${twist} escalón ${step} semilla ${seed}`;
          expect(shots, where).toHaveLength(EYE.shots);
          const at = shots.map((s) => eyePlace(s, eyeValue(s.answer)));
          for (const p of at) {
            expect(p, where).toBeGreaterThan(0.02);
            expect(p, where).toBeLessThan(0.98);
          }
          expect(new Set(at.map((p) => p.toFixed(4))).size, `${where}: ${at.join()}`).toBe(EYE.shots);
          expect(Math.max(...at) - Math.min(...at), where).toBeGreaterThan(0.3);
          for (const s of shots) {
            if (s.ask.kind === 'number') expect(s.ask.value).toEqual(s.answer);
            if (s.ask.kind === 'sum') {
              const [a, b] = [eyeValue(s.ask.a), eyeValue(s.ask.b)];
              const result = s.ask.op === '+' ? a + b : s.ask.op === '−' ? a - b : a * b;
              expect(result, where).toBeCloseTo(eyeValue(s.answer), 6);
              expect(a, where).toBeGreaterThanOrEqual(0);
              expect(a, where).toBeLessThanOrEqual(eyeValue(s.to));
            }
            if (s.ask.kind === 'read') expect(Number.isInteger(eyeValue(s.answer)), where).toBe(true);
          }
        }
      }
    }
  });

  it('las anillas premian acercarse y nunca son 0', () => {
    const shot = eyeShots('place', 2, 3)[0];
    if (!shot) throw new Error('sin tiro');
    const right = eyePlace(shot, eyeValue(shot.answer));
    expect(eyeRings(shot, right)).toBe(5);
    expect(eyeRings(shot, right + (right > 0.5 ? -0.07 : 0.07))).toBe(4);
    expect(eyeRings(shot, right + (right > 0.5 ? -0.5 : 0.5))).toBe(1);
  });

  it('fallar aposta para que salgan las marcas no da más que quedarse cerca', () => {
    const near = 5 - EYE.rings.findIndex((max) => max >= 0.13);
    expect(EYE.secondMax).toBeLessThanOrEqual(near);
  });

  it('escribe los números como en clase', () => {
    expect(eyeText({ n: 10_000 })).toBe('10.000');
    expect(eyeText({ n: 37, unit: 100 })).toBe('0,37');
    expect(eyeText({ n: 40, unit: 100 })).toBe('0,4');
    expect(eyeText({ n: 5, unit: 100 })).toBe('0,05');
    expect(eyeText({ n: 100, unit: 100 })).toBe('1');
    expect(eyeText({ n: 53, unit: 10 })).toBe('5,3');
    expect(eyeText({ n: -4 })).toBe('−4');
    expect(eyeText({ n: 3, den: 4 })).toBe('3/4');
  });

  it('las marcas de ayuda están donde toca', () => {
    for (const twist of EYE_TWISTS) {
      for (const step of STEPS) {
        const shot = eyeShots(twist, step, 11)[0];
        if (!shot) throw new Error('sin tiro');
        const guides = eyeGuides(shot);
        expect(guides.length, `${twist} ${step}`).toBeGreaterThanOrEqual(1);
        for (const g of guides) expect(eyePlace(shot, eyeValue(g.value))).toBeCloseTo(g.at, 6);
      }
    }
  });
});

describe('niños simulados', () => {
  /**
   * El Número Fantasma: cada niño recuerda bien hasta su largo (`span`) y luego
   * cada vez menos. Partido en trozos se recuerda algo mejor.
   */
  it('El Número Fantasma: entre el 65 % y el 90 % de los fantasmas salen bien, y la marca se acerca a lo que recuerda', () => {
    for (const span of [3, 4, 5, 6, 7]) {
      const rng = createRng(span * 1000 + 7);
      let good = 0;
      let total = 0;
      let mark: number | undefined;
      const marks: number[] = [];
      for (let attempt = 0; attempt < 400; attempt++) {
        if (attempt % 12 === 0) {
          if (mark) marks.push(mark);
          mark = undefined;
        }
        let run = newGhostRun('same', attempt, 2, mark);
        while (!ghostDone(run)) {
          const before = run;
          const p = 1 / (1 + Math.exp(1.9 * (run.length - span - (run.again ? 0.5 : 0))));
          run = ghostAnswer(run, rng.chance(p));
          if (run.round !== before.round) {
            total++;
            if (run.best > before.best || run.length >= before.length) good++;
          }
        }
        mark = Math.max(mark ?? 0, run.best);
      }
      const rate = good / total;
      expect(rate, `recuerda ${span}: ${rate.toFixed(2)}`).toBeGreaterThan(0.6);
      expect(rate, `recuerda ${span}: ${rate.toFixed(2)}`).toBeLessThan(0.95);
      const mean = marks.reduce((a, b) => a + b, 0) / marks.length;
      expect(Math.abs(mean - span), `recuerda ${span}, marca ${mean.toFixed(1)}`).toBeLessThan(2);
    }
  });

  it('A Ojo: el escalón se acomoda a cada niño', () => {
    // Error típico (parte de la recta) en su curso; cada escalón de más cuesta un 45 % más.
    for (const [skill, low, high] of [[0.05, 4, 6], [0.1, 2, 5], [0.2, 0, 3]] as const) {
      const rng = createRng(Math.round(skill * 1000));
      let state: AtticState = NEW_ATTIC;
      let sum = 0;
      let tries = 0;
      let steps = 0;
      let day = '2027-01-01';
      for (let i = 0; i < 160; i++) {
        for (let t = 0; t < ATTIC.tries; t++) {
          state = startAttempt(state, day, 'eye', true);
          const step = atticStep(state, 'eye', 3, 'older');
          const sd = skill * 1.45 ** (step - 3);
          const shots = eyeShots('place', step, i * 3 + t);
          const total = shots.reduce((acc, shot) => {
            const noise = (): number => (rng.next() + rng.next() + rng.next() + rng.next() - 2) * 1.7;
            const throwIt = (k: number): number => eyeRings(shot, eyePlace(shot, eyeValue(shot.answer)) + noise() * sd * k);
            const first = throwIt(1);
            return acc + (first <= EYE.helpAt ? Math.max(first, Math.min(EYE.secondMax, throwIt(0.5))) : first);
          }, 0);
          state = noteDrift(state, 'eye', eyeDrift(total));
          if (i < 60) continue;
          sum += total;
          tries++;
          steps += step;
        }
        day = dayAfter(day);
      }
      expect(steps / tries, `error ${skill}, puntos ${(sum / tries).toFixed(1)}`).toBeGreaterThanOrEqual(low);
      expect(steps / tries, `error ${skill}, puntos ${(sum / tries).toFixed(1)}`).toBeLessThanOrEqual(high);
      expect(sum / tries / 25, `error ${skill}`).toBeGreaterThan(0.68);
      expect(sum / tries / 25, `error ${skill}`).toBeLessThan(0.9);
    }
  });
});
