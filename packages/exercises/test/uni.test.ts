import { describe, expect, it } from 'vitest';
import { answerText, createRng, formatExercise, generateExercise, SKILLS, uniGuide, type Exercise, type UniGuide } from '../src/index.js';

const carry: Exercise = { id: 'x', skill: 'add-within-20-carry', format: 'result', operator: '+', a: 8, b: 5, c: 13, hidden: 'c', answer: 13, difficulty: 5 };

/** Números sueltos de un texto («10 + 3 = ?» → 10, 3). */
function numbers(text: string): number[] {
  return (text.match(/\d+/g) ?? []).map(Number);
}

/** Si el último paso es una cuenta («10 + 3 = ?»), lo que da. */
function evaluate(ask: string): number | undefined {
  const m = /^(\d+) ([+−×]) (\d+) = \?$/.exec(ask);
  if (!m) return undefined;
  const x = Number(m[1]);
  const y = Number(m[3]);
  return m[2] === '+' ? x + y : m[2] === '−' ? x - y : x * y;
}

/** Muchas cuentas de cada habilidad, en los dos formatos. */
function* samples(perSkill = 400): Generator<Exercise> {
  const rng = createRng(2026);
  for (const skill of SKILLS) {
    for (let i = 0; i < perSkill; i += 1) yield generateExercise(skill.id, rng, { format: i % 2 === 0 ? 'result' : 'missing' });
  }
}

describe('Uni la hace contigo: pasos de cada habilidad', () => {
  it('8 + 5: parte el 5 para llegar a 10 y deja el 10 + 3 para el niño', () => {
    const guide = uniGuide(carry, 'es');
    expect(guide.steps).toEqual(['Partimos el 5 en 2 y 3.', '8 + 2 = 10']);
    expect(guide.ask).toBe('10 + 3 = ?');
    expect(guide.done).toBe('10 + 3 = 13');
    expect(guide.picture).toEqual({ kind: 'line', stops: [8, 10, null], jumps: ['+2', '+3'] });
    expect(uniGuide(carry, 'ca').steps[0]).toBe('Partim el 5 en 2 i 3.');
  });

  it('las restas hasta 100: primero las decenas, luego hasta la decena y lo que falta', () => {
    const ex: Exercise = { ...carry, skill: 'sub-within-100-borrow', operator: '-', a: 52, b: 27, c: 25, answer: 25 };
    const guide = uniGuide(ex, 'es');
    expect(guide.steps).toEqual(['Partimos el 27 en 20 y 7.', '52 − 20 = 32', 'Partimos el 7 en 2 y 5: 32 − 2 = 30']);
    expect(guide.ask).toBe('30 − 5 = ?');
    expect(guide.picture).toEqual({ kind: 'line', stops: [52, 32, 30, null], jumps: ['−20', '−2', '−5'] });
  });

  it('cada tabla con su estrategia, y un dibujo de grupos cuando cabe', () => {
    const ex: Exercise = { ...carry, skill: 'mult-6-7', operator: '*', a: 7, b: 6, c: 42, answer: 42 };
    const guide = uniGuide(ex, 'es');
    expect(guide.steps).toEqual(['6 veces es 5 veces y una más.', '7 × 5 = 35']);
    expect(guide.ask).toBe('35 + 7 = ?');
    expect(guide.picture).toEqual({ kind: 'groups', groups: 6, each: 7 });
  });

  it('repartir se dibuja en montones y dividir con la tabla son saltos', () => {
    const share: Exercise = { ...carry, skill: 'div-share', operator: '/', a: 12, b: 3, c: 4, answer: 4 };
    expect(uniGuide(share, 'es').picture).toEqual({ kind: 'groups', groups: 3, each: 4 });
    const table: Exercise = { ...share, skill: 'div-tables', a: 24, b: 6, c: 4 };
    expect(uniGuide(table, 'es').picture).toEqual({ kind: 'line', stops: [0, 6, 12, 18, 24], jumps: ['+6', '+6', '+6', '+6'] });
    expect(uniGuide(table, 'es').ask).toBe('Saltos de 6 hasta 24: ?');
  });

  it('todas las habilidades tienen pasos en castellano y en catalán, y el último deja un hueco', () => {
    for (const ex of samples()) {
      const es = uniGuide(ex, 'es');
      const ca = uniGuide(ex, 'ca');
      const label = `${ex.skill} ${formatExercise(ex)}`;
      for (const [guide, locale] of [[es, 'es'], [ca, 'ca']] as const) {
        expect(guide.steps.length, label).toBeGreaterThan(0);
        expect(guide.steps.length, label).toBeLessThanOrEqual(4);
        for (const step of guide.steps) expect(step.trim().length, label).toBeGreaterThan(0);
        expect(guide.ask.endsWith('?'), label).toBe(true);
        // El azar termina con la palabra (seguro, puede salir o imposible); lo demás, con el número.
        expect(guide.done, label).toBe(`${guide.ask.slice(0, -1)}${answerText(ex, locale)}`);
      }
      // Se dice en cada idioma: algo cambia entre los dos (salvo cuentas sin palabras).
      expect(JSON.stringify(ca.steps) === JSON.stringify(es.steps) && ca.ask === es.ask, label).toBe(false);
      expect(ca.picture, label).toEqual(es.picture);
    }
  });

  it('el último paso nunca enseña la respuesta (salvo si ya está en la pregunta, como al comparar)', () => {
    for (const ex of samples()) {
      const shown = numbers(formatExercise(ex));
      if (shown.includes(ex.answer)) continue;
      for (const locale of ['es', 'ca'] as const) {
        const guide = uniGuide(ex, locale);
        // En una cuenta («6 − 3 = ?») un sumando puede coincidir con el resultado sin decirlo: eso lo mira el test de abajo.
        if (evaluate(guide.ask) !== undefined) continue;
        expect(numbers(guide.ask), `${ex.skill} ${formatExercise(ex)}: ${guide.ask}`).not.toContain(ex.answer);
      }
    }
  });

  it('cuando el último paso es una cuenta, da justo la respuesta', () => {
    let checked = 0;
    for (const ex of samples()) {
      const ask = uniGuide(ex, 'es').ask;
      const value = evaluate(ask);
      if (value === undefined) continue;
      checked += 1;
      expect(value, `${ex.skill} ${formatExercise(ex)}: ${ask}`).toBe(ex.answer);
    }
    expect(checked).toBeGreaterThan(3000);
  });

  it('los dibujos caben en el panel y la recta nunca pinta el número del niño', () => {
    let pictures = 0;
    let plain = 0;
    for (const ex of samples()) {
      if (!ex.figure) plain += 1;
      const guide: UniGuide = uniGuide(ex, 'es');
      const p = guide.picture;
      if (!p) continue;
      pictures += 1;
      const label = `${ex.skill} ${formatExercise(ex)}`;
      if (p.kind === 'line') {
        expect(p.stops.length, label).toBeLessThanOrEqual(11);
        expect(p.jumps.length, label).toBe(p.stops.length - 1);
        // Si hay hueco, es la última parada y las otras no son la respuesta.
        if (p.stops.includes(null)) {
          expect(p.stops.indexOf(null), label).toBe(p.stops.length - 1);
          if (!numbers(formatExercise(ex)).includes(ex.answer)) expect(p.stops, label).not.toContain(ex.answer);
        }
      } else if (p.kind === 'groups') {
        expect(p.groups * p.each, label).toBeLessThanOrEqual(50);
        expect(p.groups, label).toBeLessThanOrEqual(10);
      } else {
        expect(p.numbers.every((n) => n >= 0 && n <= 199), label).toBe(true);
      }
    }
    // Casi siempre hay dibujo (los ejercicios que ya traen el suyo, como la geometría, no lo necesitan).
    expect(pictures).toBeGreaterThan(plain * 0.7);
  });
});
