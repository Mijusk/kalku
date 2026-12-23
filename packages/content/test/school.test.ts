import { describe, expect, it } from 'vitest';
import { formatExercise, SKILL_IDS, type Exercise, type SkillId, createProfile } from '@kalku/exercises';
import {
  CASTLES,
  castleExamQueue,
  castleExamQueueAtLevel,
  classRoute,
  classRoutes,
  compares,
  effortLine,
  esferaTable,
  ESFERA_ORDER,
  examExercise,
  examQuestionSeed,
  EXAM_LEVEL_NAMES,
  HOME_LETTERS,
  LETTER_TEXT,
  letterHello,
  levelFor,
  OFFICIAL_GRADES,
  officialCode,
  officialResultLabel,
  paperExam,
  paperGradeBands,
  paperTitle,
  parsePaperCode,
  parseRouteScene,
  parseSkillList,
  ROUTE_EXTRAS,
  ROUTE_LIMITS,
  SCENES,
  SESSION_MAX,
  singlesOut,
  SKILL_TOPIC,
  tableToTsv,
  validateHomeLetters,
  buildExamReport,
  type PracticeRow,
} from '../src/index.js';

/** Un ejercicio sin su id (que lleva un contador global). */
const plain = ({ id: _id, ...rest }: Exercise): Omit<Exercise, 'id'> => rest;

describe('Guardián en papel (#266)', () => {
  it('las 12 preguntas de la hoja son las mismas que pregunta el Guardián con esa semilla', () => {
    for (const castle of CASTLES) {
      for (const code of [1000, 4821, 9999]) {
        const sheet = paperExam(castle.id, code, 'A');
        expect(sheet).toBeDefined();
        if (!sheet) continue;
        // Lo que hace el combate: la cola del castillo y cada pregunta desde la semilla de la prueba.
        const queue = castleExamQueue(castle.id, code);
        expect(sheet.queue).toEqual(queue);
        // 12 preguntas; la revancha del final (Torre del Reloj), 15.
        expect(sheet.exercises).toHaveLength(castle.final ? 15 : 12);
        sheet.exercises.forEach((ex, i) => expect(plain(ex)).toEqual(plain(examExercise(queue[i] as SkillId, code, i))));
      }
    }
  });

  it('el mismo código da siempre la misma hoja, y A y B son distintas', () => {
    const a1 = paperExam('torre-restas', 4821, 'A');
    const a2 = paperExam('torre-restas', 4821, 'A');
    const b = paperExam('torre-restas', 4821, 'B');
    const text = (s: typeof a1): string => (s?.exercises ?? []).map((e) => formatExercise(e)).join('|');
    expect(text(a1)).toBe(text(a2));
    expect(text(a1)).not.toBe(text(b));
    // La hoja B es la hoja A del código siguiente.
    expect(text(b)).toBe(text(paperExam('torre-restas', 4822, 'A')));
  });

  it('las preguntas de cada pregunta tienen semillas distintas', () => {
    const seeds = new Set(Array.from({ length: 12 }, (_, i) => examQuestionSeed(4821, i)));
    expect(seeds.size).toBe(12);
  });

  it('«a su nivel»: solo las habilidades marcadas del castillo, con la misma regla que el juego', () => {
    const castle = CASTLES.find((c) => c.id === 'castillo-decenas');
    if (!castle) throw new Error('falta el castillo');
    const picked = castle.skills.slice(0, 2);
    const sheet = paperExam(castle.id, 2468, 'A', [...picked, 'mult-8-9']);
    expect(sheet?.atLevel).toBe(true);
    expect(new Set(sheet?.queue)).toEqual(new Set(picked));
    // Es la cola de «a mi ritmo» del juego para un niño que ha practicado esas dos.
    const profile = createProfile();
    for (const s of picked) profile[s] = { ...profile[s], attempts: 3 };
    expect(sheet?.queue).toEqual(castleExamQueueAtLevel(castle.id, profile, 2468));
    // Sin marcar nada (o todo), la hoja normal.
    expect(paperExam(castle.id, 2468, 'A', [])?.atLevel).toBe(false);
    expect(paperExam(castle.id, 2468, 'A', [...castle.skills])?.atLevel).toBe(false);
  });

  it('la tabla de conversión es la nota del juego (90/75/50 %) en el orden de Esfer@', () => {
    const bands = paperGradeBands(12);
    expect(bands).toEqual([
      { level: 'excellent', from: 11, to: 12 },
      { level: 'notable', from: 9, to: 10 },
      { level: 'satisfactory', from: 6, to: 8 },
      { level: 'notYet', from: 0, to: 5 },
    ]);
    for (let n = 0; n <= 12; n++) {
      const band = bands.find((b) => n >= b.from && n <= b.to);
      expect(band?.level, `${n}/12`).toBe(levelFor(Math.round((n / 12) * 100)));
    }
    expect(bands.map((b) => b.level)).toEqual([...ESFERA_ORDER]);
  });

  it('el código de hoja son cuatro cifras y las habilidades de «a su nivel» se leen sin fiarse', () => {
    expect(parsePaperCode('4821')).toBe(4821);
    expect(parsePaperCode('0999')).toBeNull();
    expect(parsePaperCode('12345')).toBeNull();
    expect(parsePaperCode('ab12')).toBeNull();
    expect(parseSkillList('add-within-10, nada,sub-within-10')).toEqual(['add-within-10', 'sub-within-10']);
  });

  it('la hoja del niño se llama «prueba», nunca «examen», en los dos idiomas', () => {
    for (const castle of CASTLES) {
      const title = paperTitle(castle);
      expect(title.es).toMatch(/^La prueba de /);
      expect(title.ca).toMatch(/^La prova (de |d’)/);
      expect(`${title.es} ${title.ca}`).not.toMatch(/exam/i);
    }
  });
});

describe('informe con las palabras oficiales (#267)', () => {
  it('cada nivel tiene su código y su palabra oficial en es y ca, en el orden de Esfer@', () => {
    expect(ESFERA_ORDER.map((l) => OFFICIAL_GRADES[l].code)).toEqual(['AE', 'AN', 'AS', 'NA']);
    expect(ESFERA_ORDER.map((l) => OFFICIAL_GRADES[l].name.ca)).toEqual(['Assoliment excel·lent', 'Assoliment notable', 'Assoliment satisfactori', 'No assoliment']);
    expect(ESFERA_ORDER.map((l) => OFFICIAL_GRADES[l].name.es)).toEqual(['Logro excelente', 'Logro notable', 'Logro satisfactorio', 'No logro']);
  });

  it('las palabras siguen los cortes del juego', () => {
    const done = (percent: number) => ({ kind: 'done' as const, questions: 12, firstTry: Math.round((percent / 100) * 12), percent, level: levelFor(percent), date: '2026-12-11' });
    expect(officialResultLabel(done(92), 'ca')).toMatch(/^AE · Assoliment excel·lent · 92 %/);
    expect(officialResultLabel(done(75), 'es')).toMatch(/^AN · Logro notable · 75 %/);
    expect(officialResultLabel(done(50), 'ca')).toMatch(/^AS · Assoliment satisfactori/);
    expect(officialResultLabel(done(49), 'es')).toMatch(/^NA · No logro/);
  });

  it('sin prueba no es NA: es «—» y «sin prueba» (puede haber practicado mucho)', () => {
    expect(officialResultLabel(undefined, 'es')).toBe('— · Sin prueba');
    expect(officialResultLabel({ kind: 'notPractised' }, 'ca')).toBe('— · Sense prova');
    expect(officialCode({ kind: 'notPractised' })).toBe('—');
  });

  it('la familia no ve las palabras oficiales', () => {
    for (const l of ESFERA_ORDER) expect(EXAM_LEVEL_NAMES[l].es).not.toBe(OFFICIAL_GRADES[l].name.es);
    expect(EXAM_LEVEL_NAMES.notYet.ca).not.toMatch(/No assoliment/);
  });

  it('la tabla para Esfer@: apodo y códigos, «a mi ritmo» con asterisco, en texto con tabuladores', () => {
    const report = buildExamReport([
      { studentId: 'b', nickname: 'Pol', examId: null, region: null, takenAt: null, skill: null, questions: 0, firstTry: 0 },
      { studentId: 'a', nickname: 'Aina', examId: 'e1', region: 'castillo-sumas', takenAt: '2026-12-10T10:00:00Z', skill: 'add-within-20-carry', questions: 12, firstTry: 11 },
    ]);
    const rows = esferaTable(report, 'ca', new Set(['b']));
    expect(rows[0]?.[0]).toBe('Àlies');
    expect(rows[1]?.[0]).toBe('Aina');
    expect(rows[1]).toContain('AE');
    expect(rows[2]?.[0]).toBe('Pol *');
    expect(rows[2]?.slice(1).every((c) => c === '—')).toBe(true);
    const tsv = tableToTsv(rows);
    expect(tsv.split('\n')).toHaveLength(3);
    expect(tsv.split('\n')[1]?.split('\t')[0]).toBe('Aina');
  });
});

describe('frase para casa (#267)', () => {
  const row = (skill: SkillId, mastery: number, attempts: number, updatedAt: string): PracticeRow => ({ skill, mastery, attempts, updatedAt });
  const now = new Date('2026-12-11T18:00:00Z');

  it('hoy: la habilidad con menos dominio de lo que tocó hoy', () => {
    const line = effortLine([row('add-within-10', 90, 40, '2026-12-11T17:00:00Z'), row('sub-within-10', 35, 12, '2026-12-11T17:30:00Z'), row('mult-3-4', 5, 3, '2026-12-01T10:00:00Z')], now);
    expect(line?.skill).toBe('sub-within-10');
    expect(line?.text.es).toBe('Hoy has insistido con las restas.');
    expect(line?.text.ca).toBe('Avui has insistit amb les restes.');
  });

  it('dice el día bien: esta semana o la última vez', () => {
    expect(effortLine([row('mult-3-4', 40, 9, '2026-12-08T10:00:00Z')], now)?.text.es).toBe('Esta semana has insistido con las tablas.');
    expect(effortLine([row('div-share', 40, 9, '2026-11-20T10:00:00Z')], now)?.text.ca).toBe('L’última vegada que vas jugar vas insistir amb els repartiments.');
  });

  it('el día es el de Madrid: a las 00:30 del día siguiente ya no es «hoy»', () => {
    // 23:30 UTC del 10 es 00:30 del 11 en Madrid: sí es hoy.
    expect(effortLine([row('add-within-10', 40, 9, '2026-12-10T23:30:00Z')], now)?.when).toBe('today');
    expect(effortLine([row('add-within-10', 40, 9, '2026-12-10T22:30:00Z')], now)?.when).toBe('week');
  });

  it('si nunca ha jugado, no hay frase', () => {
    expect(effortLine([], now)).toBeNull();
    expect(effortLine([row('add-within-10', 0, 0, '2026-12-11T10:00:00Z')], now)).toBeNull();
  });

  it('todas las frases posibles: ninguna compara, ninguna lleva números ni señala', () => {
    const dates = ['2026-12-11T12:00:00Z', '2026-12-09T12:00:00Z', '2026-10-01T12:00:00Z'];
    for (const skill of SKILL_IDS) {
      for (const at of dates) {
        const line = effortLine([row(skill, 30, 5, at)], now);
        for (const text of [line?.text.es ?? '', line?.text.ca ?? '']) {
          expect(text.length, `${skill} ${at}`).toBeGreaterThan(0);
          expect(compares(text), text).toBe(false);
          expect(singlesOut(text), text).toBe(false);
          expect(text, text).not.toMatch(/\d{1,2} ?%|\bpuntos\b|\bpunts\b/);
        }
      }
    }
  });

  it('la regla de comparar pilla lo que no puede salir', () => {
    for (const bad of ['Has ido más rápido que ayer', 'Lo haces mejor que tus compañeros', 'Ets el primer de la classe', 'Has fet més que la teva germana', 'Vas millor que la classe']) {
      expect(compares(bad), bad).toBe(true);
    }
  });

  it('cada habilidad tiene su tema en es y ca', () => {
    for (const skill of SKILL_IDS) {
      expect(SKILL_TOPIC[skill].es.trim(), skill).not.toBe('');
      expect(SKILL_TOPIC[skill].ca.trim(), skill).not.toBe('');
    }
  });
});

describe('carta a casa por castillo (#268)', () => {
  it('hay una carta por castillo, completa en es y ca', () => {
    expect(validateHomeLetters()).toEqual([]);
    expect(HOME_LETTERS.map((l) => l.castle).sort()).toEqual(CASTLES.map((c) => c.id).sort());
    for (const [key, text] of Object.entries(LETTER_TEXT)) {
      expect(text.es.trim(), key).not.toBe('');
      expect(text.ca.trim(), key).not.toBe('');
    }
  });

  it('el saludo nombra el castillo en los dos idiomas', () => {
    const letter = HOME_LETTERS[0];
    if (!letter) throw new Error('sin cartas');
    expect(letterHello(letter, 'es')).toBe('Hola, familia. En clase hemos llegado al Castillo de las Sumas de Kalku.');
    expect(letterHello(letter, 'ca')).toBe('Hola, família. A classe hem arribat al Castell de les Sumes de Kalku.');
  });

  it('ninguna carta compara, mete prisa, pide comprar nada ni señala a nadie', () => {
    for (const l of HOME_LETTERS) {
      for (const x of [...l.learned, l.game.title, l.game.text, l.ask, ...Object.values(LETTER_TEXT)]) {
        for (const text of [x.es, x.ca]) {
          expect(compares(text), text).toBe(false);
          expect(singlesOut(text), text).toBe(false);
          expect(text, text).not.toMatch(/\b(compra[dr]?|comprad|compreu|comprar|cronómetro|cronòmetre|deprisa|de pressa|gana quien|guanya qui)\b/i);
        }
      }
    }
  });
});

describe('camino de clase (#269)', () => {
  it('cada castillo tiene su camino de 60 a 90 minutos', () => {
    const routes = classRoutes();
    expect(routes.map((r) => r.castle.id)).toEqual(CASTLES.map((c) => c.id));
    for (const r of routes) {
      expect(r.minutes, r.castle.id).toBeGreaterThanOrEqual(ROUTE_LIMITS.min);
      expect(r.minutes, r.castle.id).toBeLessThanOrEqual(ROUTE_LIMITS.max);
    }
  });

  it('sesiones de clase de 25 minutos como mucho, cada una con su escena para la pizarra', () => {
    for (const r of classRoutes()) {
      expect(r.sessions.length, r.castle.id).toBeGreaterThanOrEqual(3);
      for (const s of r.sessions) {
        expect(s.minutes, `${r.castle.id} ${s.index}`).toBeLessThanOrEqual(SESSION_MAX);
        expect(s.scene, `${r.castle.id} ${s.index}`).toBeDefined();
        if (s.scene) expect(SCENES[s.scene], s.scene).toBeDefined();
      }
      expect(r.sessions.reduce((n, s) => n + s.minutes, 0)).toBe(r.minutes);
    }
  });

  it('lleva la historia y la campana: todas las llaves del trono, el Guardián y la campana', () => {
    for (const r of classRoutes()) {
      const stops = r.sessions.flatMap((s) => s.stops);
      expect(stops.filter((s) => s.kind === 'key')).toHaveLength(r.castle.keysForThrone);
      expect(stops.some((s) => s.kind === 'throne')).toBe(true);
      expect(stops.some((s) => s.kind === 'bell')).toBe(true);
      for (const s of stops) {
        expect(s.label.es.trim()).not.toBe('');
        expect(s.label.ca.trim()).not.toBe('');
      }
    }
  });

  it('entre todos los caminos de una región están todos sus pasos, una sola vez', () => {
    const pradera = ['castillo-sumas', 'torre-restas'].flatMap((id) => [...new Set(classRoute(id)?.sessions.flatMap((s) => s.stops.map((x) => x.step)) ?? [])]);
    expect(pradera[0]).toBe('prologue');
    expect(pradera.at(-1)).toBe('boss');
    expect(new Set(pradera).size).toBe(pradera.length);
  });

  it('los extras existen en los dos idiomas y no señalan a nadie', () => {
    for (const x of ROUTE_EXTRAS) {
      expect(x.es.trim()).not.toBe('');
      expect(x.ca.trim()).not.toBe('');
      expect(singlesOut(x.es) || singlesOut(x.ca)).toBe(false);
    }
  });

  it('el enlace de la pizarra se lee sin fiarse', () => {
    expect(parseRouteScene('castillo-sumas:2')).toEqual({ castle: 'castillo-sumas', session: 2 });
    expect(parseRouteScene('castillo-sumas')).toEqual({ castle: 'castillo-sumas', session: 1 });
    expect(parseRouteScene('castillo-sumas:99')).toBeNull();
    expect(parseRouteScene('nada:1')).toBeNull();
  });
});
