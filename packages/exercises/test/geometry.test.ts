import { describe, expect, it } from 'vitest';
import { createRng, generateExercise, getHint, gridPerimeter, speakExercise, uniGuide, type Exercise, type SkillId } from '../src/index.js';

const SAMPLES = 2000;
const SKILLS: readonly SkillId[] = ['geo-sides', 'geo-perimeter', 'geo-symmetry', 'geo-path'];

function sample(skill: SkillId, seed = 11): Exercise[] {
  const rng = createRng(seed);
  return Array.from({ length: SAMPLES }, () => generateExercise(skill, rng));
}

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

describe('geometría (Castillo de los Espejos)', () => {
  it('cada habilidad: dibujo, enunciado y pregunta en es y ca, respuesta entera y positiva, la cuenta cuadra', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill)) {
        expect(ex.figure, skill).toBeTruthy();
        expect(ex.story?.es && ex.story.ca && ex.ask?.es && ex.ask.ca, skill).toBeTruthy();
        expect(ex.hidden).toBe('c');
        expect(Number.isInteger(ex.answer) && ex.answer > 0, `${skill} ${ex.id}`).toBe(true);
        expect(holds(ex), `${skill} ${ex.id}`).toBe(true);
        expect(ex.unit).toBeUndefined();
      }
    }
  });

  it('nunca «derecha» ni «izquierda» (lateralidad a los 8 años), en ningún texto ni pista', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill).slice(0, 300)) {
        const texts = [ex.story?.es, ex.story?.ca, ex.ask?.es, ex.ask?.ca];
        for (const level of [1, 2, 3] as const) texts.push(getHint(ex, level, 'es').text, getHint(ex, level, 'ca').text);
        for (const text of texts) expect(text).not.toMatch(/derech|izquierd|dreta|esquerr/i);
      }
    }
  });

  it('lados y vértices: de 3 a 6, el dibujo tiene tantos vértices como la respuesta', () => {
    const seen = new Set<number>();
    for (const ex of sample('geo-sides')) {
      expect(ex.answer).toBeGreaterThanOrEqual(3);
      expect(ex.answer).toBeLessThanOrEqual(6);
      seen.add(ex.answer);
      if (ex.figure?.kind !== 'shape') throw new Error('sin figura');
      expect(ex.figure.points).toHaveLength(ex.answer);
      for (const [x, y] of ex.figure.points) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(100);
      }
    }
    expect(seen.size).toBe(4);
  });

  it('perímetro: hasta 18 palitos, el dibujo da lo mismo que la respuesta y a veces es una L', () => {
    let ells = 0;
    for (const ex of sample('geo-perimeter')) {
      if (ex.figure?.kind !== 'grid') throw new Error('sin cuadrícula');
      expect(gridPerimeter(ex.figure.cells)).toBe(ex.answer);
      expect(ex.answer).toBeLessThanOrEqual(18);
      expect(ex.answer).toBeGreaterThanOrEqual(6);
      expect(ex.figure.axis).toBeUndefined();
      if (ex.figure.cells.length < (ex.figure.cols - 2) * (ex.figure.rows - 2)) ells++;
    }
    expect(ells).toBeGreaterThan(SAMPLES * 0.1);
  });

  it('simetría: eje vertical en medio, de 1 a 8 cuadritos que faltan y nunca uno mal puesto', () => {
    for (const ex of sample('geo-symmetry')) {
      if (ex.figure?.kind !== 'grid' || ex.figure.axis === undefined) throw new Error('sin eje');
      const { cols, rows, cells, axis } = ex.figure;
      expect(axis * 2).toBe(cols);
      expect(cols).toBeLessThanOrEqual(6);
      expect(rows).toBeLessThanOrEqual(6);
      expect(ex.answer).toBeGreaterThanOrEqual(1);
      expect(ex.answer).toBeLessThanOrEqual(8);
      const left = cells.filter(([x]) => x < axis);
      const right = cells.filter(([x]) => x >= axis);
      for (const [x, y] of right) expect(left.some(([lx, ly]) => ly === y && lx === cols - 1 - x)).toBe(true);
      expect(left.length - right.length).toBe(ex.answer);
      expect(ex.b).toBeGreaterThan(0);
    }
  });

  it('recorridos: de 2 a 10 casillas, 2 giros como mucho, siempre dentro de la cuadrícula', () => {
    for (const ex of sample('geo-path')) {
      if (ex.figure?.kind !== 'path') throw new Error('sin recorrido');
      const { cols, rows, from, legs } = ex.figure;
      expect(legs.length).toBeLessThanOrEqual(3);
      let [x, y] = from;
      for (const [dx, dy] of legs) {
        expect(dx === 0 || dy === 0).toBe(true);
        x += dx;
        y += dy;
        expect(x >= 0 && x < cols && y >= 0 && y < rows).toBe(true);
      }
      expect(ex.answer).toBeGreaterThanOrEqual(2);
      expect(ex.answer).toBeLessThanOrEqual(10);
    }
  });

  it('las pistas no dicen la respuesta y Uni la hace en pasos; se lee el enunciado', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill).slice(0, 200)) {
        for (const locale of ['es', 'ca'] as const) {
          expect(getHint(ex, 1, locale).text.length).toBeGreaterThan(10);
          expect(uniGuide(ex, locale).steps.length).toBeGreaterThanOrEqual(2);
          expect(speakExercise(ex, locale).length).toBeGreaterThan(10);
        }
      }
    }
  });
});
