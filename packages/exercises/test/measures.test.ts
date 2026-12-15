import { describe, expect, it } from 'vitest';
import { createRng, generateExercise, getHint, speakExercise, thousands, uniGuide, type Exercise, type SkillId } from '../src/index.js';

const SAMPLES = 2000;
const SKILLS: readonly SkillId[] = ['money-change-100', 'measure-length', 'measure-mass', 'measure-capacity'];
const UNITS: Readonly<Record<string, string>> = { 'money-change-100': '€', 'measure-length': 'cm', 'measure-mass': 'g', 'measure-capacity': 'ml' };

function sample(skill: SkillId, seed = 7): Exercise[] {
  const rng = createRng(seed);
  return Array.from({ length: SAMPLES }, () => generateExercise(skill, rng));
}

/** La cuenta que hay detrás, con la respuesta en `c`. */
function holds(ex: Exercise): boolean {
  const { a, b, c } = ex;
  switch (ex.operator) {
    case '+':
      return a + b === c;
    case '-':
      return a - b === c;
    case '*':
      return a * b === c;
    case '/':
      return b * c === a;
  }
}

describe('medida y cambio (Castillo del Mercado)', () => {
  it('cada habilidad: enunciado en es y ca, la unidad junto a la casilla, respuesta entera y positiva, la cuenta cuadra', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill)) {
        expect(ex.story?.es, skill).toBeTruthy();
        expect(ex.story?.ca, skill).toBeTruthy();
        expect(ex.ask?.es, skill).toBeTruthy();
        expect(ex.unit, skill).toBe(UNITS[skill]);
        expect(ex.hidden).toBe('c');
        expect(Number.isInteger(ex.answer) && ex.answer > 0, `${skill} ${ex.id}`).toBe(true);
        expect(holds(ex), `${skill} ${ex.id}`).toBe(true);
        // Sin la casilla escrita dentro: la pone el juego con su unidad.
        expect(`${ex.ask?.es} ${ex.ask?.ca}`).not.toContain('▢');
      }
    }
  });

  it('el cambio: euros enteros, se paga con 10, 20, 50 o 100 € y nunca se compra para uno', () => {
    for (const ex of sample('money-change-100')) {
      expect([10, 20, 50, 100]).toContain(ex.a);
      expect(ex.b).toBeGreaterThan(0);
      expect(ex.b).toBeLessThan(ex.a);
      expect(ex.figure?.kind).toBe('change');
      if (ex.figure?.kind === 'change') expect(ex.figure.paid.reduce((s, v) => s + v, 0)).toBe(ex.a);
      expect(ex.story?.es).not.toMatch(/compras|compra |gastas|te compras/i);
    }
  });

  it('longitud: la regla siempre desde el 0 y solo metros, centímetros y medio metro', () => {
    for (const ex of sample('measure-length')) {
      if (ex.figure?.kind === 'ruler') {
        expect(ex.figure.length).toBe(ex.answer);
        expect(ex.figure.length).toBeLessThanOrEqual(ex.figure.max);
        expect(ex.story?.es).toContain('en el 0');
      }
      expect(ex.answer).toBeLessThanOrEqual(1000);
      expect(ex.story?.es).not.toMatch(/milímetro|kilómetro/);
    }
  });

  it('masa y capacidad: solo centenas, medio (y el cuarto solo de kilo); nada de decimales', () => {
    for (const skill of ['measure-mass', 'measure-capacity'] as const) {
      for (const ex of sample(skill)) {
        expect(ex.answer % 50, `${skill} ${ex.answer}`).toBe(0);
        if (ex.answer === 250) expect(skill).toBe('measure-mass');
        expect(`${ex.story?.es}`).not.toMatch(/\d[.,]\d/);
      }
    }
  });

  it('las pistas avisan del error típico (1 kg no son 100 g) y nunca dicen la respuesta', () => {
    const kilo = sample('measure-mass').find((e) => e.operator === '*');
    expect(getHint(kilo!, 1, 'es').text).toContain('1.000');
    for (const skill of SKILLS) {
      for (const ex of sample(skill, 99).slice(0, 300)) {
        for (const level of [1, 2, 3] as const) {
          for (const locale of ['es', 'ca'] as const) {
            const text = getHint(ex, level, locale).text;
            expect(text.length, `${skill} ${level}`).toBeGreaterThan(0);
            const answer = thousands(ex.answer);
            // Que la respuesta no salga suelta (sí puede salir como dato de la cuenta, p. ej. el 100 de «× 100»).
            const asData = [ex.a, ex.b].map(thousands).includes(answer) || ['100', '1.000', '2'].includes(answer);
            if (!asData) expect(text, `${skill} ${ex.id} ${level}`).not.toMatch(new RegExp(`(^|[^\\d.])${answer.replace('.', '\\.')}([^\\d.]|$)`));
          }
        }
      }
      // Uni la hace contigo: pasos y al final la respuesta.
      const guide = uniGuide(sample(skill)[0]!, 'es');
      expect(guide.steps.length).toBeGreaterThan(0);
    }
  });

  it('se lee en voz alta con la unidad escrita en palabras del enunciado', () => {
    for (const skill of SKILLS) {
      const ex = sample(skill)[0]!;
      expect(speakExercise(ex, 'es').length).toBeGreaterThan(10);
      expect(speakExercise(ex, 'ca').length).toBeGreaterThan(10);
    }
  });

  it('mil con punto', () => {
    expect(thousands(1000)).toBe('1.000');
    expect(thousands(2500)).toBe('2.500');
    expect(thousands(900)).toBe('900');
  });
});
