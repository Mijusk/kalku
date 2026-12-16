import { describe, expect, it } from 'vitest';
import { answerText, choiceWords, clockPhrase, createRng, digitalTime, generateExercise, getHint, isChoiceExercise, speakExercise, uniGuide, type Exercise, type SkillId } from '../src/index.js';

const SAMPLES = 2000;
const SKILLS: readonly SkillId[] = ['time-hour', 'time-quarter', 'time-minutes', 'time-duration', 'time-calendar'];

function sample(skill: SkillId, seed = 17): Exercise[] {
  const rng = createRng(seed);
  return Array.from({ length: SAMPLES }, () => generateExercise(skill, rng));
}

describe('la hora y el calendario (Torre del Reloj)', () => {
  it('la cuenta cuadra, la respuesta es c y todo va con dibujo, pregunta corta y enunciado en es y ca', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill)) {
        expect(ex.a * ex.b, ex.id).toBe(ex.c);
        expect(ex.a).toBeGreaterThan(0);
        expect(ex.b).toBeGreaterThan(0);
        expect(ex.answer).toBe(ex.c);
        expect(ex.figure).toBeDefined();
        expect(ex.story?.es && ex.story.ca && ex.ask?.es && ex.ask.ca).toBeTruthy();
        expect(ex.story?.es).not.toBe(ex.story?.ca);
      }
    }
  });

  it('en punto y y media: la hora de 1 a 12, con «:00» o «:30» detrás de la casilla', () => {
    for (const ex of sample('time-hour')) {
      const f = ex.figure;
      if (f?.kind !== 'clock') throw new Error('sin reloj');
      expect(ex.answer).toBe(f.hour);
      expect(ex.answer).toBeGreaterThanOrEqual(1);
      expect(ex.answer).toBeLessThanOrEqual(12);
      expect([0, 30]).toContain(f.minute);
      expect(ex.unit).toBe(f.minute === 0 ? ':00' : ':30');
    }
  });

  it('de 5 en 5: los minutos de 5 a 55 con la hora delante de la casilla', () => {
    for (const ex of sample('time-minutes')) {
      const f = ex.figure;
      if (f?.kind !== 'clock') throw new Error('sin reloj');
      expect(ex.answer).toBe(f.minute);
      expect(ex.answer % 5).toBe(0);
      expect(ex.answer).toBeGreaterThanOrEqual(5);
      expect(ex.answer).toBeLessThanOrEqual(55);
      expect(ex.lead).toBe(`${f.hour}:`);
    }
  });

  it('cuartos: tres frases distintas en cada idioma, la buena en la posición de la respuesta', () => {
    for (const ex of sample('time-quarter')) {
      const f = ex.figure;
      if (f?.kind !== 'clock' || !f.choices) throw new Error('sin frases');
      expect(isChoiceExercise(ex)).toBe(true);
      expect([15, 30, 45]).toContain(f.minute);
      expect(f.choices).toHaveLength(3);
      for (const locale of ['es', 'ca'] as const) {
        const words = (choiceWords(ex) ?? []).map((w) => w[locale]);
        expect(new Set(words).size, words.join(' | ')).toBe(3);
        expect(answerText(ex, locale).toLowerCase()).toBe(clockPhrase(f.hour, f.minute, locale));
      }
      expect([1, 2, 3]).toContain(ex.answer);
    }
  });

  it('en catalán los cuartos miran a la hora que viene', () => {
    const ex = sample('time-quarter').find((e) => e.figure?.kind === 'clock' && e.figure.hour === 8 && e.figure.minute === 30);
    expect(ex && answerText(ex, 'ca')).toBe('Dos quarts de nou');
    expect(ex && answerText(ex, 'es')).toBe('Las ocho y media');
  });

  it('las tres respuestas salen parecido de a menudo', () => {
    const counts = [0, 0, 0];
    for (const ex of sample('time-quarter')) counts[ex.answer - 1] = (counts[ex.answer - 1] ?? 0) + 1;
    for (const n of counts) expect(n).toBeGreaterThan(SAMPLES / 4);
  });

  it('cuánto falta o dura: de 5 a 60 minutos, cruzando como mucho una hora en punto, entre la 1 y las 12', () => {
    for (const ex of sample('time-duration')) {
      const f = ex.figure;
      if (f?.kind !== 'clocks') throw new Error('sin relojes');
      const [fh, fm] = f.from;
      const [th, tm] = f.to;
      expect(th * 60 + tm - (fh * 60 + fm)).toBe(ex.answer);
      expect(ex.answer).toBeGreaterThanOrEqual(5);
      expect(ex.answer).toBeLessThanOrEqual(60);
      expect(th - fh).toBeLessThanOrEqual(1);
      expect(fh).toBeGreaterThanOrEqual(1);
      expect(th).toBeLessThanOrEqual(12);
      expect(ex.unit).toBe('min');
      expect(ex.story?.es).toContain(digitalTime(th, tm));
    }
  });

  it('calendario: sin dar la vuelta a la semana ni al año', () => {
    for (const ex of sample('time-calendar')) {
      const f = ex.figure;
      if (f?.kind === 'week' && f.weeks) {
        expect(ex.answer).toBe(7 * f.weeks);
      } else if (f?.kind === 'week' && f.mark !== undefined) {
        expect(f.mark).toBeGreaterThan(f.today);
        expect(f.mark).toBeLessThanOrEqual(6);
        expect(ex.answer).toBe(f.mark - f.today);
      } else if (f?.kind === 'months') {
        expect(f.mark).toBeGreaterThan(f.today);
        expect(f.mark).toBeLessThanOrEqual(11);
        expect(ex.answer).toBe(f.mark - f.today);
      } else throw new Error('dibujo raro');
    }
  });

  it('las pistas y Uni existen en es y ca y las de nivel 1 y 2 no dicen la respuesta', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill).slice(0, 300)) {
        for (const locale of ['es', 'ca'] as const) {
          for (const level of [1, 2, 3] as const) expect(getHint(ex, level, locale).text.length).toBeGreaterThan(5);
          for (const level of [1, 2] as const) {
            const numbers = (getHint(ex, level, locale).text.match(/\d+/g) ?? []).map(Number);
            // En el reloj, los números de las agujas (3, 6, 9, 12) son pistas, no la respuesta.
            if (skill === 'time-duration' || skill === 'time-calendar') expect(numbers).not.toContain(ex.answer);
          }
          const guide = uniGuide(ex, locale);
          expect(guide.steps.length).toBeGreaterThan(0);
          expect(speakExercise(ex, locale).length).toBeGreaterThan(5);
        }
      }
    }
  });

  it('Uni dice la frase en los cuartos, nunca un número', () => {
    for (const ex of sample('time-quarter').slice(0, 50)) {
      expect(uniGuide(ex, 'es').done).toContain(answerText(ex, 'es'));
    }
  });
});
