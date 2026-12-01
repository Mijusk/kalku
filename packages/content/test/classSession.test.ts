import { describe, expect, it } from 'vitest';
import { createProfile, getSkill, type MasteryProfile, type SkillId } from '@kalku/exercises';
import { classSessionSkill, LIVE, liveBossHp, liveBossLeft, parseLiveStatus, parseMySession } from '../src/index.js';

function mastered(...skills: SkillId[]): MasteryProfile {
  const profile = createProfile();
  for (const s of skills) profile[s] = { ...profile[s], mastery: 95, attempts: 40, correct: 38 };
  return profile;
}

describe('sesión corta del docente (#127): qué juega cada niño', () => {
  it('la habilidad del docente si es de su nivel o más fácil', () => {
    const profile = mastered('add-within-10', 'sub-within-10', 'add-within-20-no-carry');
    expect(classSessionSkill(profile, 'add-within-10')).toBe('add-within-10');
    expect(classSessionSkill(profile, 'sub-within-20-no-borrow')).toBe('sub-within-20-no-borrow');
  });

  it('la del docente si ya tiene dominado lo que pide antes', () => {
    const profile = mastered('add-within-10', 'add-within-20-no-carry');
    expect(classSessionSkill(profile, 'add-within-20-carry')).toBe('add-within-20-carry');
  });

  it('si aún no la tiene abierta, sigue con la suya (regla 4)', () => {
    const fresh = createProfile();
    expect(classSessionSkill(fresh, 'add-within-100-carry')).toBe('add-within-10');
  });

  it('las tablas en el rato de clase (#142): con lo de antes dominado, la tabla del docente; si no, la suya', () => {
    for (const table of ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9'] as const) {
      expect(classSessionSkill(mastered(...getSkill(table).prerequisites), table)).toBe(table);
      expect(classSessionSkill(createProfile(), table)).toBe('add-within-10');
    }
  });
});

describe('clase en directo: la vida del jefe', () => {
  it('depende de los niños que juegan y de los minutos', () => {
    expect(liveBossHp(25, 15)).toBe(375);
    expect(liveBossHp(1, 10)).toBe(LIVE.minHp);
    expect(liveBossHp(100, 10)).toBe(300);
    expect(liveBossHp(Number.NaN, 20)).toBe(20);
  });

  it('a ritmo normal (un acierto y medio por niño y minuto) la clase lo salva a tiempo', () => {
    for (let players = 1; players <= LIVE.maxPlayers; players++) {
      for (const minutes of [10, 15, 20]) expect(Math.floor(players * minutes * 1.5)).toBeGreaterThanOrEqual(liveBossHp(players, minutes));
    }
  });

  it('cada acierto le quita un golpe; nunca le sube la vida ni baja de 0', () => {
    expect(liveBossLeft(375, 0)).toBe(375);
    expect(liveBossLeft(375, 40)).toBe(335);
    expect(liveBossLeft(375, 500)).toBe(0);
    expect(liveBossLeft(375, -3)).toBe(375);
    expect(liveBossLeft(375, Number.NaN)).toBe(375);
  });
});

describe('clase en directo: lo que llega del servidor', () => {
  it('lee el estado de la pizarra (solo totales)', () => {
    expect(parseLiveStatus({ active: false, students: 3 })).toEqual({ active: false, students: 3, hits: 0, skill: null, minutes: null, startedAt: null, endsAt: null });
    const s = parseLiveStatus({ active: true, students: 25, hits: 40, skill: 'add-within-10', minutes: 15, started_at: '2026-12-01T09:00:00Z', ends_at: '2026-12-01T09:15:00Z' });
    expect(s).toMatchObject({ active: true, hits: 40, skill: 'add-within-10', minutes: 15, endsAt: '2026-12-01T09:15:00Z' });
    expect(parseLiveStatus(null)).toBeNull();
    expect(parseLiveStatus({ students: 3 })).toBeNull();
    expect(parseLiveStatus({ active: true, hits: -4, skill: 'volar' })).toMatchObject({ hits: 0, skill: null });
  });

  it('lee la sesión del niño', () => {
    expect(parseMySession({ skill: 'sub-within-10', ends_at: '2026-12-01T09:15:00Z' })).toEqual({ skill: 'sub-within-10', endsAt: Date.parse('2026-12-01T09:15:00Z') });
    expect(parseMySession(null)).toBeNull();
    expect(parseMySession({ skill: 'volar', ends_at: '2026-12-01T09:15:00Z' })).toBeNull();
    expect(parseMySession({ skill: 'sub-within-10', ends_at: 'mañana' })).toBeNull();
  });

  it('lee si el rato es una prueba de clase, y de qué región', () => {
    const s = parseMySession({ skill: 'tens-units', ends_at: '2026-12-01T09:20:00Z', started_at: '2026-12-01T09:00:00Z', exam: 'bosque-decenas' });
    expect(s).toEqual({ skill: 'tens-units', endsAt: Date.parse('2026-12-01T09:20:00Z'), startedAt: Date.parse('2026-12-01T09:00:00Z'), exam: 'bosque-decenas' });
    expect(parseMySession({ skill: 'tens-units', ends_at: '2026-12-01T09:20:00Z', exam: null })?.exam).toBeUndefined();
    expect(parseMySession({ skill: 'tens-units', ends_at: '2026-12-01T09:20:00Z', exam: 'Bosque <b>' })?.exam).toBeUndefined();
  });
});
