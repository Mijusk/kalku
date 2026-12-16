import { describe, expect, it } from 'vitest';
import { createRng, FRACTION_PARTS, fractionWords, generateExercise, getHint, speakExercise, type Exercise, type SkillId } from '../src/index.js';

const SAMPLES = 2000;

function sample(skill: SkillId, seed = 11): Exercise[] {
  const rng = createRng(seed);
  return Array.from({ length: SAMPLES }, () => generateExercise(skill, rng));
}

describe('fracciones (Molino de los Trozos)', () => {
  it('se dicen con su nombre, nunca «3 entre 4»', () => {
    expect(fractionWords(3, 4, 'es')).toBe('tres cuartos');
    expect(fractionWords(3, 4, 'ca')).toBe('tres quarts');
    expect(fractionWords(1, 2, 'es')).toBe('una mitad');
    expect(fractionWords(2, 2, 'ca')).toBe('dues meitats');
    expect(fractionWords(2, 5, 'ca')).toBe('dos cinquens');
    expect(fractionWords(1, 3, 'ca')).toBe('un terç');
  });

  it('leer: la barra tiene de 2 a 10 trozos (sin 7 ni 9) y la respuesta son los pintados o todos', () => {
    let top = 0;
    let bottom = 0;
    for (const ex of sample('frac-read')) {
      const fig = ex.figure;
      expect(fig?.kind).toBe('bar');
      if (fig?.kind !== 'bar') continue;
      expect(FRACTION_PARTS).toContain(fig.parts);
      expect(fig.shaded.length).toBeGreaterThan(0);
      expect(fig.shaded.length).toBeLessThan(fig.parts);
      expect(new Set(fig.shaded).size).toBe(fig.shaded.length);
      for (const i of fig.shaded) expect(i).toBeLessThan(fig.parts);
      if (ex.answer === fig.parts) bottom += 1;
      else {
        expect(ex.answer).toBe(fig.shaded.length);
        top += 1;
      }
      expect(ex.ask?.es).toMatch(/\?$/);
      expect(ex.ask?.es).not.toMatch(/\d/);
    }
    // Las dos preguntas salen a menudo.
    expect(top).toBeGreaterThan(SAMPLES * 0.35);
    expect(bottom).toBeGreaterThan(SAMPLES * 0.35);
  });

  it('parte de una colección: los grupos son iguales y la respuesta son los grupos que se cogen', () => {
    let backwards = 0;
    for (const ex of sample('frac-of')) {
      const fig = ex.figure;
      if (!fig) {
        // Al revés («la mitad de un número es 8»): solo mitad y cuarto.
        backwards += 1;
        expect([2, 4]).toContain(ex.b);
        expect(ex.story?.es).toMatch(/^(La mitad|Un cuarto) de un número es \d+\. ¿Qué número es\?$/);
        continue;
      }
      expect(fig.kind).toBe('groups');
      if (fig.kind !== 'groups') continue;
      expect(ex.answer).toBe(fig.each * fig.taken);
      expect(fig.taken).toBeLessThan(fig.groups);
      // Más de un trozo, solo con tercios y cuartos.
      if (fig.taken > 1) expect([3, 4]).toContain(fig.groups);
      expect(fig.groups * fig.each).toBeLessThanOrEqual(50);
    }
    expect(backwards).toBeGreaterThan(SAMPLES * 0.08);
  });

  it('comparar: el trozo más grande es el del reparto entre menos amigos', () => {
    for (const ex of sample('frac-compare')) {
      const fig = ex.figure;
      if (fig?.kind === 'bars' && ex.b === 1) expect(ex.answer).toBe(Math.min(...fig.parts));
      else if (fig?.kind === 'bars') expect(ex.answer).toBe(fig.parts[1] / fig.parts[0]);
      else if (fig?.kind === 'bar') expect(ex.answer).toBe(fig.parts);
      else throw new Error('sin dibujo');
    }
  });

  it('el enunciado se entiende sin dibujo (papel y pizarra), en es y ca, y la pista 1 no da la respuesta', () => {
    for (const skill of ['frac-read', 'frac-of', 'frac-compare'] as const) {
      for (const ex of sample(skill).slice(0, 400)) {
        expect(ex.story?.es.length).toBeGreaterThan(10);
        expect(ex.story?.ca).not.toBe(ex.story?.es);
        expect(getHint(ex, 1, 'es').text).not.toContain(`= ${ex.answer}`);
        // En voz alta se dice la pregunta que se ve, sin cifras.
        expect(speakExercise(ex, 'ca')).not.toMatch(/\d/);
      }
    }
  });
});
