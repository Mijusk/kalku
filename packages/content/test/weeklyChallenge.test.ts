import { describe, expect, it } from 'vitest';
import { PIZARRA_BOSSES, parseWeeklyStatus, WEEKLY, weeklyBoss, weeklyGoal, weeklyLeft } from '../src/index.js';

describe('reto de clase de la semana (#128)', () => {
  it('el objetivo depende de cuántos alumnos tiene la clase', () => {
    expect(weeklyGoal(25)).toBe(25 * WEEKLY.hitsPerStudent);
    expect(weeklyGoal(1)).toBe(WEEKLY.minGoal);
    expect(weeklyGoal(0)).toBe(WEEKLY.minGoal);
    expect(weeklyGoal(400)).toBe(WEEKLY.maxStudents * WEEKLY.hitsPerStudent);
    expect(weeklyGoal(Number.NaN)).toBe(WEEKLY.minGoal);
  });

  it('se consigue con un par de ratos por semana (15 minutos a un acierto por minuto, dos veces)', () => {
    for (let students = 1; students <= WEEKLY.maxStudents; students++) expect(students * 15 * 2).toBeGreaterThanOrEqual(weeklyGoal(students));
  });

  it('los aciertos quitan vida; nunca sube ni baja de 0', () => {
    expect(weeklyLeft(25, 0)).toBe(750);
    expect(weeklyLeft(25, 340)).toBe(410);
    expect(weeklyLeft(25, 9999)).toBe(0);
    expect(weeklyLeft(25, -5)).toBe(750);
  });

  it('cada semana, otro jefe; la misma semana, el mismo', () => {
    const a = weeklyBoss('2026-11-30');
    const b = weeklyBoss('2026-12-07');
    expect(PIZARRA_BOSSES).toContain(a);
    expect(PIZARRA_BOSSES).toContain(b);
    expect(a).not.toBe(b);
    expect(weeklyBoss('2026-11-30')).toBe(a);
    expect(PIZARRA_BOSSES).toContain(weeklyBoss('mañana'));
  });

  it('lee lo que dice el servidor (solo totales)', () => {
    expect(parseWeeklyStatus({ on: false, students: 3 })).toEqual({ on: false, students: 3, hits: 0, weekStart: null });
    expect(parseWeeklyStatus({ on: true, students: 25, hits: 340, week_start: '2026-11-30' })).toEqual({ on: true, students: 25, hits: 340, weekStart: '2026-11-30' });
    expect(parseWeeklyStatus(null)).toBeNull();
    expect(parseWeeklyStatus({ students: 3 })).toBeNull();
    expect(parseWeeklyStatus({ on: true, hits: -3, week_start: 'lunes' })).toMatchObject({ hits: 0, weekStart: null });
  });
});
