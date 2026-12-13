import { describe, expect, it } from 'vitest';
import { activeClassExam, activeSessionSkill, itemsWaitForClassEnd, markClassExamDone, readMySession, sessionChange, SESSION_KEY, writeMySession } from '../src/classSession';

class MemoryStore {
  data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const NOW = Date.parse('2026-12-01T09:05:00Z');
const ON = { skill: 'add-within-20-carry' as const, endsAt: NOW + 10 * 60_000 };

describe('rato de clase en el aparato del alumno (#127)', () => {
  it('se guarda en la pestaña y solo cuenta mientras dura', () => {
    const store = new MemoryStore();
    expect(activeSessionSkill(NOW, store)).toBeNull();
    writeMySession(ON, store);
    expect(readMySession(store)).toEqual(ON);
    expect(activeSessionSkill(NOW, store)).toBe('add-within-20-carry');
    expect(activeSessionSkill(ON.endsAt, store)).toBeNull();
    writeMySession(null, store);
    expect(store.getItem(SESSION_KEY)).toBeNull();
    store.setItem(SESSION_KEY, '{roto');
    expect(readMySession(store)).toBeNull();
  });

  it('avisa al empezar, al cambiar de habilidad y al acabar, una sola vez', () => {
    expect(sessionChange(null, ON, NOW)).toEqual({ kind: 'start', session: ON });
    expect(sessionChange(ON, ON, NOW)).toBeNull();
    expect(sessionChange(ON, { ...ON, skill: 'sub-within-10' }, NOW)).toMatchObject({ kind: 'start' });
    expect(sessionChange(ON, null, NOW)).toEqual({ kind: 'end' });
    expect(sessionChange(null, null, NOW)).toBeNull();
    // Se acabó con la pestaña dormida: se avisa al volver.
    expect(sessionChange(ON, null, ON.endsAt + 1)).toEqual({ kind: 'end' });
    // El servidor aún la da por buena unos milisegundos, pero aquí ya acabó: no vuelve a empezar.
    expect(sessionChange(null, ON, ON.endsAt)).toBeNull();
  });

  it('sin red no cambia nada, salvo que el rato ya haya acabado', () => {
    expect(sessionChange(ON, undefined, NOW)).toBeNull();
    expect(sessionChange(null, undefined, NOW)).toBeNull();
    expect(sessionChange(ON, undefined, ON.endsAt)).toEqual({ kind: 'end' });
  });

  it('la prueba de clase sale una vez por rato, y otra vez si el docente lanza otra', () => {
    const store = new MemoryStore();
    const exam = { ...ON, exam: 'bosque-decenas', startedAt: NOW - 60_000 };
    expect(activeClassExam(NOW, store)).toBeNull();
    writeMySession(ON, store);
    expect(activeClassExam(NOW, store)).toBeNull();
    writeMySession(exam, store);
    expect(activeClassExam(NOW, store)).toBe('bosque-decenas');
    expect(activeClassExam(exam.endsAt, store)).toBeNull();
    markClassExamDone(store);
    expect(activeClassExam(NOW, store)).toBeNull();
    writeMySession({ ...exam, startedAt: NOW }, store);
    expect(activeClassExam(NOW, store)).toBe('bosque-decenas');
  });

  it('avisa cuando un rato pasa a ser prueba', () => {
    expect(sessionChange(ON, { ...ON, exam: 'pradera-uno' }, NOW)).toMatchObject({ kind: 'start' });
  });
});

describe('modo aula: tienda, armario y casa al final de la clase (revisión del 13 dic)', () => {
  const memory = () => new MemoryStore();

  it('sin rato de clase, siempre abiertos', () => {
    expect(itemsWaitForClassEnd(Date.now(), memory())).toBe(false);
  });

  it('en un rato de clase, esperan a los últimos 5 minutos', () => {
    const store = memory();
    const now = 1_000_000;
    writeMySession({ skill: 'add-within-10', endsAt: now + 15 * 60_000 }, store);
    expect(itemsWaitForClassEnd(now, store)).toBe(true);
    expect(itemsWaitForClassEnd(now + 10 * 60_000 + 1, store)).toBe(false);
  });
});
