import { describe, expect, it } from 'vitest';
import { createRng, generateExercise, numberToWords, SKILLS, speakExercise, type Exercise, type Locale } from '../src/index.js';

function make(partial: Partial<Exercise> & Pick<Exercise, 'a' | 'b' | 'c' | 'hidden' | 'operator'>): Exercise {
  return {
    id: 'x',
    skill: 'add-within-10',
    format: partial.hidden === 'c' ? 'result' : 'missing',
    answer: partial[partial.hidden] ?? 0,
    difficulty: 1,
    ...partial,
  };
}

describe('speakExercise', () => {
  it('con miles de ejercicios no queda ningún dígito ni signo, en es y ca', () => {
    const rng = createRng(7);
    for (const skill of SKILLS) {
      for (let i = 0; i < 1_000; i++) {
        const ex = generateExercise(skill.id, rng);
        for (const locale of ['es', 'ca'] as Locale[]) {
          const text = speakExercise(ex, locale);
          expect(text.length).toBeGreaterThan(0);
          // El guion solo vale entre letras («trenta-un», «vint-i-dos»), nunca como signo.
          expect(text).not.toMatch(/[0-9+−=▢_]|(^|[^a-zà-ü])-|-($|[^a-zà-ü])/i);
        }
        expect(speakExercise(ex, 'es')).not.toBe(speakExercise(ex, 'ca'));
      }
    }
  });

  it('hueco en el resultado', () => {
    const ex = make({ a: 5, b: 3, c: 8, hidden: 'c', operator: '+' });
    expect(speakExercise(ex, 'es')).toBe('cinco más tres son… ¿cuánto?');
    expect(speakExercise(ex, 'ca')).toBe('cinc més tres són… quant?');
  });

  it('la multiplicación se lee «por» / «per», sin ningún signo', () => {
    const ex = make({ a: 3, b: 4, c: 12, hidden: 'c', operator: '*', skill: 'mult-3-4' });
    expect(speakExercise(ex, 'es')).toBe('tres por cuatro son… ¿cuánto?');
    expect(speakExercise(ex, 'ca')).toBe('tres per quatre són… quant?');
    const rng = createRng(12);
    for (const skill of ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9', 'word-problems-mult'] as const) {
      for (let i = 0; i < 300; i++) {
        const e = generateExercise(skill, rng);
        for (const locale of ['es', 'ca'] as Locale[]) expect(speakExercise(e, locale)).not.toMatch(/[×*]/);
      }
    }
  });

  it('la división se lee «entre», y con resto, «y sobran» / «i en sobren» (#165)', () => {
    const ex = make({ a: 24, b: 6, c: 4, hidden: 'c', operator: '/', skill: 'div-tables' });
    expect(speakExercise(ex, 'es')).toBe('veinticuatro entre seis son… ¿cuánto?');
    expect(speakExercise(ex, 'ca')).toBe('vint-i-quatre entre sis són… quant?');
    const rest = make({ a: 23, b: 5, c: 4, r: 3, hidden: 'r', operator: '/', skill: 'div-remainder' });
    expect(speakExercise(rest, 'es')).toBe('veintitrés entre cinco son cuatro y sobran… ¿cuántos?');
    expect(speakExercise(rest, 'ca')).toBe('vint-i-tres entre cinc són quatre i en sobren… quants?');
    const quotient = { ...rest, hidden: 'c' as const };
    expect(speakExercise(quotient, 'es')).toBe('veintitrés entre cinco son… ¿cuánto? y sobran tres');
    const rng = createRng(13);
    for (const skill of ['div-share', 'div-tables', 'div-remainder', 'word-problems-div'] as const) {
      for (let i = 0; i < 300; i++) {
        const e = generateExercise(skill, rng);
        for (const locale of ['es', 'ca'] as Locale[]) expect(speakExercise(e, locale)).not.toMatch(/[÷/×*]/);
      }
    }
  });

  it('la resta se lee «menos» / «menys»', () => {
    const ex = make({ a: 9, b: 4, c: 5, hidden: 'c', operator: '-' });
    expect(speakExercise(ex, 'es')).toContain('nueve menos cuatro');
    expect(speakExercise(ex, 'ca')).toContain('nou menys quatre');
  });

  it('suma con hueco en b: «cuánto falta para» el resultado', () => {
    const ex = make({ a: 7, b: 5, c: 12, hidden: 'b', operator: '+' });
    expect(speakExercise(ex, 'es')).toBe('siete más ¿cuánto falta para doce?');
    expect(speakExercise(ex, 'ca')).toBe('set més quant falta per a dotze?');
  });

  it('hueco en a y resta con hueco en b nombran el resultado en palabras', () => {
    expect(speakExercise(make({ a: 7, b: 5, c: 12, hidden: 'a', operator: '+' }), 'es')).toBe('¿cuánto? más cinco son doce');
    expect(speakExercise(make({ a: 10, b: 6, c: 4, hidden: 'b', operator: '-' }), 'ca')).toBe('deu menys quant? són quatre');
  });
});

describe('numberToWords', () => {
  it('hasta 100, en castellano y catalán', () => {
    const cases: [number, string, string][] = [
      [21, 'veintiuno', 'vint-i-un'],
      [22, 'veintidós', 'vint-i-dos'],
      [30, 'treinta', 'trenta'],
      [47, 'cuarenta y siete', 'quaranta-set'],
      [81, 'ochenta y uno', 'vuitanta-un'],
      [99, 'noventa y nueve', 'noranta-nou'],
      [100, 'cien', 'cent'],
    ];
    for (const [n, es, ca] of cases) {
      expect(numberToWords(n, 'es')).toBe(es);
      expect(numberToWords(n, 'ca')).toBe(ca);
    }
    expect(numberToWords(1000, 'es')).toBe('1000');
  });

  it('de 101 a 999 (contar y comparar hasta 199)', () => {
    expect([numberToWords(101, 'es'), numberToWords(101, 'ca')]).toEqual(['ciento uno', 'cent un']);
    expect([numberToWords(147, 'es'), numberToWords(147, 'ca')]).toEqual(['ciento cuarenta y siete', 'cent quaranta-set']);
    expect([numberToWords(120, 'es'), numberToWords(199, 'ca')]).toEqual(['ciento veinte', 'cent noranta-nou']);
    expect([numberToWords(200, 'es'), numberToWords(200, 'ca')]).toEqual(['doscientos', 'dos-cents']);
    expect([numberToWords(221, 'es', true), numberToWords(202, 'ca', true)]).toEqual(['doscientas veintiuna', 'dues-centes dues']);
  });

  it('los euros se leen en masculino delante del nombre: «veintiún euros», «un euro»', () => {
    const ex = generateExercise('money-within-50', createRng(1));
    const story = { es: 'Ana tiene 21 euros y compra un cuento de 1 euro. ¿Cuántos euros le quedan?', ca: 'Ana té 21 euros i compra un conte d\'1 euro. Quants euros li queden?' };
    expect(speakExercise({ ...ex, story }, 'es')).toBe('Ana tiene veintiún euros y compra un cuento de un euro. ¿Cuántos euros le quedan?');
    expect(speakExercise({ ...ex, story }, 'ca')).toContain('vint-i-un euros');
  });

  it('en femenino: «veintiuna», «vint-i-dues»', () => {
    expect(numberToWords(21, 'es', true)).toBe('veintiuna');
    expect(numberToWords(31, 'es', true)).toBe('treinta y una');
    expect(numberToWords(22, 'ca', true)).toBe('vint-i-dues');
    expect(numberToWords(41, 'ca', true)).toBe('quaranta-una');
    expect(numberToWords(2, 'ca', true)).toBe('dues');
    expect(numberToWords(12, 'ca', true)).toBe('dotze');
  });

  it('del 0 al 20 en castellano y catalán', () => {
    const es = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'];
    const ca = ['zero', 'un', 'dos', 'tres', 'quatre', 'cinc', 'sis', 'set', 'vuit', 'nou', 'deu', 'onze', 'dotze', 'tretze', 'catorze', 'quinze', 'setze', 'disset', 'divuit', 'dinou', 'vint'];
    es.forEach((w, n) => expect(numberToWords(n, 'es')).toBe(w));
    ca.forEach((w, n) => expect(numberToWords(n, 'ca')).toBe(w));
  });
});

describe('speakExercise con enunciado', () => {
  const story: Exercise = {
    id: 't', skill: 'word-problems-within-10', format: 'result', a: 2, b: 3, c: 5, operator: '+', hidden: 'c', answer: 5,
    story: { es: 'Ana tiene 2 manzanas y recibe 3 más.', ca: 'L’Ana té 2 pomes i en rep 3 més.' },
  };

  it('lee el enunciado con los números en palabras, sin desvelar la operación', () => {
    expect(speakExercise(story, 'es')).toBe('Ana tiene dos manzanas y recibe tres más.');
  });

  it('en catalán, el 2 va en femenino: «dues pomes»', () => {
    expect(speakExercise(story, 'ca')).toBe('L’Ana té dues pomes i en rep tres més.');
  });
});
