import { describe, expect, it } from 'vitest';
import {
  CREATURES,
  EXPLORER_RANKS,
  NEW_STUDY,
  STUDY,
  explorerRank,
  parseStudy,
  pointsToNextRank,
  recordStudy,
  studyCard,
  studyPoints,
  studyTaskText,
  validateStudy,
  weakOperator,
  type StudyEvent,
  type StudyState,
} from '../src/index.js';

const win = (creature: StudyEvent['creature'], extra: Partial<StudyEvent> = {}): StudyEvent => ({
  creature,
  rescued: false,
  strong: false,
  weak: false,
  weather: 'sun',
  dayTime: 'day',
  ...extra,
});

/** Todo hecho: cada criatura con todas sus tareas. */
function everything(): StudyState {
  let state = NEW_STUDY;
  for (const entry of STUDY) {
    for (let i = 0; i < 9; i++) {
      state = recordStudy(state, win(entry.creature, { rescued: true, strong: true, weak: true, weather: 'rain', dayTime: 'night', companion: entry.creature })).state;
    }
  }
  return state;
}

describe('ficha de estudio (#145): los datos', () => {
  it('son coherentes: de 4 a 6 tareas distintas, dato curioso en es y ca, debilidad solo donde la hay', () => {
    expect(validateStudy()).toEqual([]);
    for (const c of CREATURES) if (c.boss !== true && c.visitor !== true) expect(studyCard(NEW_STUDY, c.id)).toBeDefined();
  });

  it('cada tarea tiene texto en los dos idiomas', () => {
    for (const entry of STUDY) {
      const creature = CREATURES.find((c) => c.id === entry.creature);
      if (!creature) throw new Error('falta la criatura');
      for (const task of entry.tasks) {
        const text = studyTaskText(task, creature);
        expect(text.es.length).toBeGreaterThan(5);
        expect(text.ca.length).toBeGreaterThan(5);
      }
    }
  });

  it('detecta fichas mal hechas', () => {
    const bad = [{ creature: 'problemus-mochila' as const, tasks: [{ kind: 'weak' as const }, { kind: 'wet' as const }, { kind: 'evening' as const }], fact: { es: '', ca: 'x' } }];
    const errors = validateStudy(bad);
    expect(errors.some((e) => e.includes('de 4 a 6'))).toBe(true);
    expect(errors.some((e) => e.includes('no tiene debilidad'))).toBe(true);
    expect(errors.some((e) => e.includes('como mucho una'))).toBe(true);
    expect(errors.some((e) => e.includes('dato curioso'))).toBe(true);
  });

  it('ninguna tarea depende de la suerte ni de la rapidez: solo de lo que se hace al ganar', () => {
    const kinds = new Set(STUDY.flatMap((e) => e.tasks.map((x) => x.kind)));
    for (const k of kinds) expect(['meet', 'rescue', 'wins', 'strong', 'weak', 'wet', 'evening', 'companion']).toContain(k);
  });
});

describe('ficha de estudio: apuntar', () => {
  it('ganar apunta «devuélvele la chispa» y cuenta las veces', () => {
    let state = NEW_STUDY;
    const first = recordStudy(state, win('sumus-brote'));
    expect(first.newTasks.map((x) => x.task.kind)).toEqual(['meet']);
    state = first.state;
    state = recordStudy(state, win('sumus-brote')).state;
    const third = recordStudy(state, win('sumus-brote'));
    expect(third.newTasks.map((x) => x.task.kind)).toEqual(['wins']);
    expect(studyCard(third.state, 'sumus-brote')?.done).toBe(2);
  });

  it('la debilidad solo cuenta en las criaturas que la tienen', () => {
    expect(weakOperator(CREATURES.find((c) => c.id === 'problemus-mochila') ?? CREATURES[0]!)).toBeUndefined();
    const out = recordStudy(NEW_STUDY, win('problemus-mochila', { weak: true }));
    expect(out.state.marks['problemus-mochila']?.done).not.toContain('weak');
  });

  it('lluvia o nieve, y atardecer o noche', () => {
    expect(recordStudy(NEW_STUDY, win('restus-gota', { weather: 'snow' })).newTasks.map((x) => x.task.kind)).toContain('wet');
    expect(recordStudy(NEW_STUDY, win('restus-gota', { weather: 'clouds' })).newTasks.map((x) => x.task.kind)).not.toContain('wet');
    expect(recordStudy(NEW_STUDY, win('restus-bruma', { dayTime: 'dusk' })).newTasks.map((x) => x.task.kind)).toContain('evening');
    expect(recordStudy(NEW_STUDY, win('restus-bruma', { dayTime: 'dawn' })).newTasks.map((x) => x.task.kind)).not.toContain('evening');
  });

  it('la compañera suma en su propia ficha', () => {
    let state = NEW_STUDY;
    for (let i = 0; i < 3; i++) state = recordStudy(state, win('sumus-brote', { companion: 'sumus-trebol' })).state;
    const card = studyCard(state, 'sumus-trebol');
    expect(card?.tasks.find((x) => x.task.kind === 'companion')?.done).toBe(true);
    expect(card?.tasks.find((x) => x.task.kind === 'meet')?.done).toBe(false);
  });

  it('completar la ficha avisa una vez y sube puntos', () => {
    let state = NEW_STUDY;
    let completed = 0;
    for (let i = 0; i < 5; i++) {
      const out = recordStudy(state, win('problemus-castana', { rescued: true, strong: true }));
      completed += out.completed.length;
      state = out.state;
    }
    expect(completed).toBe(1);
    expect(studyCard(state, 'problemus-castana')?.complete).toBe(true);
    expect(studyPoints(state)).toBe(4 + 2);
  });

  it('no muta el estado que recibe', () => {
    const state = recordStudy(NEW_STUDY, win('sumus-brote')).state;
    const copy = JSON.parse(JSON.stringify(state));
    recordStudy(state, win('sumus-brote', { rescued: true }));
    expect(state).toEqual(copy);
  });
});

describe('rango de explorador', () => {
  it('sube con los puntos y avisa al subir', () => {
    expect(explorerRank(NEW_STUDY)).toBe(0);
    expect(pointsToNextRank(NEW_STUDY)).toBe(EXPLORER_RANKS[1]?.points);
    let state = NEW_STUDY;
    let ups = 0;
    for (const entry of STUDY.slice(0, 3)) {
      const out = recordStudy(state, win(entry.creature, { rescued: true, strong: true }));
      if (out.rankUp !== undefined) ups++;
      state = out.state;
    }
    expect(explorerRank(state)).toBeGreaterThan(0);
    expect(ups).toBe(explorerRank(state));
  });

  it('con todo hecho se llega al último rango', () => {
    const all = everything();
    for (const entry of STUDY) expect(studyCard(all, entry.creature)?.complete).toBe(true);
    expect(explorerRank(all)).toBe(EXPLORER_RANKS.length - 1);
    expect(pointsToNextRank(all)).toBeUndefined();
  });

  it('nunca baja, aunque el guardado venga sin marcas', () => {
    const all = everything();
    const saved = JSON.parse(JSON.stringify(all));
    expect(explorerRank(parseStudy({ ...saved, marks: {} }))).toBe(EXPLORER_RANKS.length - 1);
  });
});

describe('ficha de estudio: guardado', () => {
  it('se lee igual y descarta lo raro', () => {
    const all = everything();
    expect(parseStudy(JSON.parse(JSON.stringify(all)))).toEqual(all);
    expect(parseStudy(null)).toEqual(NEW_STUDY);
    const odd = parseStudy({ marks: { 'no-existe': { done: ['meet'] }, 'sumus-brote': { done: ['meet', 'volar', 'meet'], wins: -4, buddy: 1e9 } }, best: 99 });
    expect(Object.keys(odd.marks)).toEqual(['sumus-brote']);
    expect(odd.marks['sumus-brote']).toEqual({ done: ['meet'], wins: 0, buddy: 99 });
    expect(odd.best).toBe(EXPLORER_RANKS.length - 1);
  });

  it('con todo hecho ocupa poco (el guardado del servidor admite 8 KB en total)', () => {
    // 3.000 desde el Castillo del Mercado, 3.400 desde el de los Espejos y 3.800 desde el Observatorio (4 criaturas más cada uno, 15 dic);
    // el servidor admite 8 KB en total.
    expect(JSON.stringify(everything()).length).toBeLessThan(3800);
  });
});
