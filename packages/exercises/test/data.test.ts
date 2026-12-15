import { describe, expect, it } from 'vitest';
import { answerText, CHANCE_WORDS, createRng, generateExercise, getHint, isChanceExercise, speakExercise, uniGuide, type Exercise, type SkillId } from '../src/index.js';

const SAMPLES = 2000;
const SKILLS: readonly SkillId[] = ['data-tally', 'data-read', 'data-compare', 'data-mode'];

function sample(skill: SkillId, seed = 13): Exercise[] {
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

/** El valor de una fila del dibujo. */
function valueOf(ex: Exercise, item: string): number | undefined {
  const f = ex.figure;
  if (!f || !('rows' in f)) return undefined;
  return (f.rows as readonly { item: string; value: number }[]).find((r) => r.item === item)?.value;
}

describe('datos (Observatorio de las Nubes)', () => {
  it('cada habilidad: dibujo, enunciado y pregunta en es y ca, respuesta entera y positiva, la cuenta cuadra', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill)) {
        expect(ex.figure, skill).toBeTruthy();
        expect(ex.story?.es && ex.story.ca && ex.ask?.es && ex.ask.ca, skill).toBeTruthy();
        expect(ex.hidden).toBe('c');
        expect(Number.isInteger(ex.answer) && ex.answer > 0, `${skill} ${ex.id}`).toBe(true);
        expect(holds(ex), `${skill} ${ex.id}`).toBe(true);
        expect(ex.a).toBeGreaterThan(0);
        expect(ex.b).toBeGreaterThan(0);
      }
    }
  });

  it('palitos: de 3 a 20 y el dibujo tiene tantos palitos como la respuesta', () => {
    for (const ex of sample('data-tally')) {
      if (ex.figure?.kind !== 'tally') throw new Error('sin palitos');
      expect(ex.figure.count).toBe(ex.answer);
      expect(ex.answer).toBeGreaterThanOrEqual(3);
      expect(ex.answer).toBeLessThanOrEqual(20);
    }
  });

  it('leer: 3 o 4 filas de 1 a 10 (pictograma, hasta 8) y la respuesta es la fila marcada', () => {
    const kinds = new Set<string>();
    for (const ex of sample('data-read')) {
      const f = ex.figure;
      if (!f || !('rows' in f)) throw new Error('sin tabla');
      kinds.add(f.kind);
      expect(f.rows.length).toBeGreaterThanOrEqual(3);
      expect(f.rows.length).toBeLessThanOrEqual(4);
      for (const r of f.rows) {
        expect(r.value).toBeGreaterThanOrEqual(1);
        expect(r.value).toBeLessThanOrEqual(f.kind === 'pictogram' ? 8 : 10);
      }
      expect(valueOf(ex, f.mark?.[0] ?? '')).toBe(ex.answer);
    }
    expect([...kinds].sort()).toEqual(['chart', 'pictogram', 'table']);
  });

  it('comparar: «cuántas más» es la grande menos la pequeña y el total nunca pasa de 20', () => {
    let more = 0;
    for (const ex of sample('data-compare')) {
      const f = ex.figure;
      if (!f || !('rows' in f) || !f.mark) throw new Error('sin marcas');
      const [x, y] = f.mark.map((m) => valueOf(ex, m) ?? 0) as [number, number];
      if (ex.operator === '-') {
        more++;
        expect(ex.answer).toBe(Math.abs(x - y));
      } else expect(ex.answer).toBe(x + y);
      expect(ex.answer).toBeLessThanOrEqual(20);
    }
    expect(more).toBeGreaterThan(SAMPLES * 0.5);
  });

  it('la moda: una sola que gana (nunca empate) y se contesta el valor, no las veces', () => {
    let dice = 0;
    for (const ex of sample('data-mode')) {
      const f = ex.figure;
      if (f?.kind === 'dice') {
        dice++;
        expect(f.rolls.length).toBeGreaterThanOrEqual(9);
        expect(f.rolls.length).toBeLessThanOrEqual(14);
        const counts = [1, 2, 3, 4, 5, 6].map((face) => f.rolls.filter((r) => r === face).length);
        const top = Math.max(...counts);
        expect(counts.filter((n) => n === top)).toHaveLength(1);
        expect(counts[ex.answer - 1]).toBe(top);
      } else if (f?.kind === 'chart') {
        const values = f.rows.map((r) => r.value);
        const top = Math.max(...values);
        expect(values.filter((v) => v === top)).toHaveLength(1);
        expect(values[ex.answer - 1]).toBe(top);
      } else throw new Error('moda sin dibujo');
    }
    expect(dice).toBeGreaterThan(SAMPLES * 0.4);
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

  it('el azar: tarro a la vista, solo casos claros, las tres palabras igual de a menudo y nunca negación', () => {
    const seen = [0, 0, 0, 0];
    for (const ex of sample('data-chance')) {
      const f = ex.figure;
      if (f?.kind !== 'jar') throw new Error('sin tarro');
      expect(holds(ex)).toBe(true);
      const have = f.jar.find((r) => r.item === f.ask)?.value ?? 0;
      const total = f.jar.reduce((n, r) => n + r.value, 0);
      // 1 seguro (todas), 2 puede salir (algunas), 3 imposible (ninguna).
      expect(ex.answer).toBe(have === total ? 1 : have > 0 ? 2 : 3);
      expect(total).toBeLessThanOrEqual(8);
      for (const r of f.jar) expect(r.value).toBeGreaterThanOrEqual(2);
      for (const text of [ex.ask?.es, ex.ask?.ca, ex.story?.es, ex.story?.ca]) expect(text).not.toMatch(/\b(no|ningun|cap|suerte|sort|apuesta|aposta)\b/i);
      expect(isChanceExercise(ex)).toBe(true);
      expect(answerText(ex, 'es')).toBe(CHANCE_WORDS[ex.answer - 1]?.es);
      // La pista 2 explica las tres palabras; la 1 y la 3 no dicen cuál es.
      for (const level of [1, 3] as const) expect(getHint(ex, level, 'es').text).not.toContain(answerText(ex, 'es'));
      for (const w of CHANCE_WORDS) expect(getHint(ex, 2, 'es').text).toContain(w.es);
      expect(uniGuide(ex, 'ca').done).toContain(answerText(ex, 'ca'));
      seen[ex.answer] = (seen[ex.answer] ?? 0) + 1;
    }
    for (const n of seen.slice(1)) expect(n).toBeGreaterThan(SAMPLES * 0.28);
    expect(CHANCE_WORDS.map((w) => w.es)).toEqual(['seguro', 'puede salir', 'imposible']);
    expect(answerText({ skill: 'data-read', answer: 7 }, 'es')).toBe('7');
  });
});
