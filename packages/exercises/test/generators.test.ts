import { describe, expect, it } from 'vitest';
import { createRng, formatExercise, generateExercise, hasGenerator, MULT_TABLES, operatorSign, SKILLS, type Exercise, type SkillId } from '../src/index.js';

const SAMPLES = 2_000;

function sample(skill: SkillId, seed = 42): Exercise[] {
  const rng = createRng(seed);
  return Array.from({ length: SAMPLES }, () => generateExercise(skill, rng));
}

/** Lo que da la operación del ejercicio. */
function result(ex: Exercise): number {
  if (ex.operator === '/') return (ex.a - (ex.r ?? 0)) / ex.b;
  return ex.operator === '+' ? ex.a + ex.b : ex.operator === '-' ? ex.a - ex.b : ex.a * ex.b;
}

function value(ex: Exercise): { a: number; b: number; c: number } {
  return { a: ex.a, b: ex.b, c: ex.c };
}

describe('generadores', () => {
  it('hay un generador para cada habilidad del currículo', () => {
    for (const skill of SKILLS) expect(hasGenerator(skill.id)).toBe(true);
  });

  it('todas las operaciones son correctas y la respuesta es la posición oculta', () => {
    for (const skill of SKILLS) {
      for (const ex of sample(skill.id)) {
        expect(ex.c).toBe(result(ex));
        expect(ex.answer).toBe(ex[ex.hidden]);
        expect(ex.a).toBeGreaterThan(0);
        expect(ex.b).toBeGreaterThan(0);
        expect(ex.c).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('sumas hasta 10 no pasan de 10', () => {
    for (const ex of sample('add-within-10')) expect(ex.c).toBeLessThanOrEqual(10);
  });

  it('restas hasta 10 empiezan como mucho en 10', () => {
    for (const ex of sample('sub-within-10')) expect(ex.a).toBeLessThanOrEqual(10);
  });

  it('sumas hasta 20 sin llevar: las unidades no pasan de 9', () => {
    for (const ex of sample('add-within-20-no-carry')) {
      const { a, b, c } = value(ex);
      expect(c).toBeLessThan(20);
      expect((a % 10) + (b % 10)).toBeLessThanOrEqual(9);
      expect(Math.max(a, b)).toBeGreaterThanOrEqual(10);
    }
  });

  it('restas hasta 20 sin llevar: no cruzan la decena', () => {
    for (const ex of sample('sub-within-20-no-borrow')) {
      expect(ex.a).toBeGreaterThan(10);
      expect(ex.b).toBeLessThanOrEqual(ex.a % 10);
      expect(ex.c).toBeGreaterThanOrEqual(10);
    }
  });

  it('sumas hasta 20 llevando: dos números de una cifra que pasan de 10', () => {
    for (const ex of sample('add-within-20-carry')) {
      expect(ex.a).toBeLessThan(10);
      expect(ex.b).toBeLessThan(10);
      expect(ex.c).toBeGreaterThan(10);
    }
  });

  it('restas hasta 20 llevando: siempre cruzan la decena', () => {
    for (const ex of sample('sub-within-20-borrow')) {
      expect(ex.a).toBeGreaterThan(10);
      expect(ex.a).toBeLessThan(20);
      expect(ex.b).toBeGreaterThan(ex.a % 10);
      expect(ex.c).toBeLessThan(10);
    }
  });

  it('con la misma semilla sale lo mismo', () => {
    const first = sample('add-within-20-carry', 7).map(value);
    const second = sample('add-within-20-carry', 7).map(value);
    expect(first).toEqual(second);
  });

  it('respeta el formato pedido y mezcla ambos si no se pide', () => {
    const rng = createRng(1);
    expect(generateExercise('add-within-10', rng, { format: 'missing' }).hidden).not.toBe('c');
    expect(generateExercise('add-within-10', rng, { format: 'result' }).hidden).toBe('c');

    const formats = new Set(sample('add-within-10').map((e) => e.format));
    expect(formats).toEqual(new Set(['result', 'missing']));
  });

  it('formatea el ejercicio con el hueco', () => {
    const ex: Exercise = {
      id: 'x',
      skill: 'add-within-20-carry',
      format: 'missing',
      operator: '+',
      a: 7,
      b: 5,
      c: 12,
      hidden: 'b',
      answer: 5,
      difficulty: 5.5,
    };
    expect(formatExercise(ex)).toBe('7 + _ = 12');
    expect(formatExercise({ ...ex, operator: '-', a: 12, b: 5, c: 7, hidden: 'c', answer: 7 })).toBe('12 − 5 = _');
  });
});

describe('createRng', () => {
  it('int da enteros dentro del rango, ambos incluidos', () => {
    const rng = createRng(3);
    const values = new Set(Array.from({ length: 500 }, () => rng.int(2, 4)));
    expect(values).toEqual(new Set([2, 3, 4]));
  });

  it('int lanza RangeError con un rango no válido', () => {
    const rng = createRng(3);
    expect(() => rng.int(5, 1)).toThrow(RangeError);
    expect(() => rng.int(1.5, 3)).toThrow(RangeError);
    expect(() => rng.int(1, Number.NaN)).toThrow(RangeError);
  });

  it('pick lanza RangeError con una lista vacía', () => {
    expect(() => createRng(3).pick([])).toThrow(RangeError);
  });
});

describe('problemas con enunciado', () => {
  const problems = () => {
    const rng = createRng(2026);
    return Array.from({ length: 5_000 }, () => generateExercise('word-problems-within-10', rng));
  };
  const numbersIn = (text: string) => (text.match(/\d+/g) ?? []).map(Number).sort((x, y) => x - y);

  it('operandos y resultado entre 1 y 10; la resta nunca da 0 ni negativo', () => {
    for (const ex of problems()) {
      for (const n of [ex.a, ex.b, ex.c, ex.answer]) {
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(10);
      }
      // Operandos de 2 o más: el texto nunca dice «1 manzanas».
      expect(ex.a).toBeGreaterThanOrEqual(2);
      expect(ex.b).toBeGreaterThanOrEqual(2);
      expect(ex.c).toBe(ex.operator === '+' ? ex.a + ex.b : ex.a - ex.b);
      expect(ex.format).toBe('result');
      expect(ex.hidden).toBe('c');
    }
  });

  it('el enunciado existe en es y ca y menciona los dos números en ambos idiomas', () => {
    for (const ex of problems()) {
      expect(ex.story).toBeDefined();
      for (const locale of ['es', 'ca'] as const) {
        const text = ex.story?.[locale] ?? '';
        expect(text.trim().length).toBeGreaterThan(10);
        expect(numbersIn(text)).toEqual([ex.a, ex.b].sort((x, y) => x - y));
        expect(formatExercise(ex, '_', locale)).toBe(text);
      }
    }
  });

  it('salen sumas y restas a partes parecidas', () => {
    const all = problems();
    const adds = all.filter((e) => e.operator === '+').length / all.length;
    expect(adds).toBeGreaterThan(0.45);
    expect(adds).toBeLessThan(0.55);
  });

  it('solo los problemas (y las fracciones, que se preguntan con palabras) llevan enunciado', () => {
    for (const skill of SKILLS) {
      if (skill.operator === 'mixed' || skill.id.startsWith('frac-')) continue;
      expect(sample(skill.id).every((e) => e.story === undefined)).toBe(true);
    }
  });

  it('con la misma semilla salen los mismos problemas', () => {
    const texts = (seed: number) => {
      const rng = createRng(seed);
      return Array.from({ length: 50 }, () => generateExercise('word-problems-within-10', rng).story);
    };
    expect(texts(5)).toEqual(texts(5));
  });
});

describe('números hasta 100 (Bosque de las Decenas)', () => {
  const tens = (n: number): number => Math.floor(n / 10);

  it('decenas y unidades: una decena redonda más unas unidades', () => {
    for (const ex of sample('tens-units')) {
      expect(ex.a % 10).toBe(0);
      expect(ex.a).toBeGreaterThanOrEqual(20);
      expect(ex.b).toBeLessThan(10);
      expect(ex.c).toBe(ex.a + ex.b);
    }
  });

  it('sumas hasta 100 sin llevar: ni unidades ni decenas pasan de 9', () => {
    for (const ex of sample('add-within-100-no-carry')) {
      expect(ex.c).toBeGreaterThan(20);
      expect(ex.c).toBeLessThanOrEqual(99);
      expect((ex.a % 10) + (ex.b % 10)).toBeLessThanOrEqual(9);
      expect(tens(ex.a) + tens(ex.b)).toBeLessThanOrEqual(9);
      expect(ex.a % 10 === 0 && ex.b % 10 === 0).toBe(false);
    }
  });

  it('restas hasta 100 sin llevar: no hace falta deshacer decenas', () => {
    for (const ex of sample('sub-within-100-no-borrow')) {
      expect(ex.a).toBeGreaterThan(20);
      expect(ex.b % 10).toBeLessThanOrEqual(ex.a % 10);
      expect(ex.b % 10).toBeGreaterThan(0);
      expect(ex.c).toBeGreaterThan(0);
    }
  });

  it('sumas hasta 100 llevando: las unidades pasan de 9 y el total no de 99', () => {
    for (const ex of sample('add-within-100-carry')) {
      expect((ex.a % 10) + (ex.b % 10)).toBeGreaterThanOrEqual(10);
      expect(ex.c).toBeLessThanOrEqual(99);
      expect(Math.max(ex.a, ex.b)).toBeGreaterThanOrEqual(10);
    }
  });

  it('restas hasta 100 llevando: faltan unidades', () => {
    for (const ex of sample('sub-within-100-borrow')) {
      expect(ex.a).toBeGreaterThanOrEqual(20);
      expect(ex.b % 10).toBeGreaterThan(ex.a % 10);
      expect(ex.c).toBeGreaterThan(0);
    }
  });

  it('problemas hasta 100: con enunciado, números de dos cifras y resultado hasta 99', () => {
    for (const ex of sample('word-problems-within-100')) {
      expect(ex.story).toBeDefined();
      expect(Math.min(ex.a, ex.b)).toBeGreaterThanOrEqual(10);
      expect(Math.max(ex.a, ex.c)).toBeLessThanOrEqual(99);
      expect(ex.c).toBeGreaterThan(0);
    }
  });
});

describe('tablas de multiplicar (Montes de las Tablas)', () => {
  const TABLE_SKILLS = ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9'] as const;

  it('cada cuenta es de su tabla: un factor de la tabla y el otro de 2 a 10, y el producto no pasa de 100', () => {
    for (const skill of TABLE_SKILLS) {
      const tables = MULT_TABLES[skill] ?? [];
      expect(tables.length).toBeGreaterThan(0);
      for (const ex of sample(skill)) {
        expect(ex.operator).toBe('*');
        expect(ex.c).toBe(ex.a * ex.b);
        expect(tables.includes(ex.a) || tables.includes(ex.b)).toBe(true);
        for (const n of [ex.a, ex.b]) {
          expect(n).toBeGreaterThanOrEqual(2);
          expect(n).toBeLessThanOrEqual(10);
        }
        expect(ex.c).toBeLessThanOrEqual(100);
        expect(ex.story).toBeUndefined();
      }
    }
  });

  it('salen todas las tablas del grupo, con la tabla delante y detrás', () => {
    for (const skill of TABLE_SKILLS) {
      const all = sample(skill);
      for (const t of MULT_TABLES[skill] ?? []) {
        expect(all.some((e) => e.a === t && e.b !== t)).toBe(true);
        expect(all.some((e) => e.b === t && e.a !== t)).toBe(true);
      }
    }
  });

  it('las tablas se reparten sin solaparse: 2, 5 y 10 · 3 y 4 · 6 y 7 · 8 y 9', () => {
    const all = TABLE_SKILLS.flatMap((s) => MULT_TABLES[s] ?? []);
    expect([...all].sort((x, y) => x - y)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('se escribe con «×», también con hueco', () => {
    expect(operatorSign('*')).toBe('×');
    expect(operatorSign('-')).toBe('−');
    const ex = generateExercise('mult-3-4', createRng(1), { format: 'result' });
    expect(formatExercise(ex, '_', 'es')).toBe(`${ex.a} × ${ex.b} = _`);
    for (const e of sample('mult-6-7').filter((x) => x.format === 'missing').slice(0, 50)) {
      expect(formatExercise(e, '_', 'ca')).toContain('×');
      expect(e.answer).toBe(e[e.hidden]);
    }
  });

  describe('problemas de multiplicar', () => {
    const problems = () => {
      const rng = createRng(77);
      return Array.from({ length: 5_000 }, () => generateExercise('word-problems-mult', rng));
    };
    const numbersIn = (text: string) => (text.match(/\d+/g) ?? []).map(Number).sort((x, y) => x - y);

    it('casi siempre son grupos iguales, y a veces una suma o una resta para pensar qué operación es', () => {
      const all = problems();
      const share = (op: Exercise['operator']) => all.filter((e) => e.operator === op).length / all.length;
      expect(share('*')).toBeGreaterThan(0.55);
      expect(share('*')).toBeLessThan(0.65);
      expect(share('+')).toBeGreaterThan(0.15);
      expect(share('-')).toBeGreaterThan(0.15);
    });

    it('la cuenta es correcta, se pregunta el resultado y el enunciado tiene los dos números en es y ca', () => {
      for (const ex of problems()) {
        expect(ex.c).toBe(result(ex));
        expect(ex.format).toBe('result');
        expect(ex.hidden).toBe('c');
        expect(ex.c).toBeGreaterThan(0);
        expect(ex.c).toBeLessThanOrEqual(99);
        if (ex.operator === '*') {
          expect(ex.a).toBeGreaterThanOrEqual(2);
          expect(ex.b).toBeGreaterThanOrEqual(2);
        }
        for (const locale of ['es', 'ca'] as const) {
          const text = ex.story?.[locale] ?? '';
          expect(numbersIn(text)).toEqual([ex.a, ex.b].sort((x, y) => x - y));
          expect(formatExercise(ex, '_', locale)).toBe(text);
        }
      }
    });
  });
});

describe('contar, comparar y euros (currículo del ciclo inicial)', () => {
  it('contar: el siguiente, el anterior o de 10 en 10, sin pasar de 199', () => {
    const all = sample('count-within-199');
    for (const ex of all) {
      expect(ex.c).toBeLessThanOrEqual(199);
      expect(ex.c).toBeGreaterThanOrEqual(90);
      expect([1, 10]).toContain(ex.b);
      expect(ex.story?.es).toMatch(/después|antes|10 en 10/);
      expect(ex.story?.es).toContain(String(ex.b === 10 ? ex.a : ex.a));
      expect(ex.story?.es).not.toContain(String(ex.c));
    }
    // Se cruzan decenas y el 100 a menudo (99 → 100, 129 → 130, 140 → 139).
    const crossing = all.filter((e) => e.b === 1 && Math.floor(e.a / 10) !== Math.floor(e.c / 10)).length;
    expect(crossing / all.length).toBeGreaterThan(0.2);
    expect(all.some((e) => e.a === 99 && e.c === 100)).toBe(true);
  });

  it('comparar: la respuesta es el mayor o el menor de los dos números del enunciado', () => {
    for (const ex of sample('compare-within-199')) {
      const shown = (ex.story?.es.match(/\d+/g) ?? []).map(Number);
      expect(shown).toHaveLength(2);
      const [x = 0, y = 0] = shown;
      expect(x).not.toBe(y);
      expect(Math.max(x, y)).toBeLessThanOrEqual(199);
      expect(ex.answer).toBe(ex.story?.es.includes('mayor') ? Math.max(x, y) : Math.min(x, y));
    }
  });

  it('comparar: salen a menudo las mismas cifras cambiadas (147 y 174)', () => {
    const swapped = sample('compare-within-199').filter((ex) => {
      const [x = '', y = ''] = ex.story?.es.match(/\d+/g) ?? [];
      return [...x].sort().join('') === [...y].sort().join('');
    });
    expect(swapped.length / SAMPLES).toBeGreaterThan(0.25);
  });

  it('euros: solo monedas y billetes de verdad, y nunca se paga más de lo que se tiene', () => {
    for (const ex of sample('money-within-50')) {
      expect(ex.story?.es).toContain('euro');
      expect(ex.story?.ca).toContain('euro');
      if (ex.operator === '+') {
        expect([1, 2, 5, 10, 20, 50]).toContain(ex.a);
        expect([1, 2, 5, 10, 20, 50]).toContain(ex.b);
        expect(ex.c).toBeLessThanOrEqual(70);
      } else {
        expect([5, 10, 20, 50]).toContain(ex.a);
        expect(ex.c).toBeGreaterThan(0);
      }
      expect(ex.story?.es).not.toMatch(/\b1 euros\b|una moneda de 5|un billete de [12] /);
    }
  });
});

describe('dividir (Lago del Reparto, #165)', () => {
  it('repartir por igual: hasta 30, entre 2, 3, 4 o 5 y siempre exacta', () => {
    for (const ex of sample('div-share')) {
      expect(ex.operator).toBe('/');
      expect([2, 3, 4, 5]).toContain(ex.b);
      expect(ex.a).toBeLessThanOrEqual(30);
      expect(ex.a % ex.b).toBe(0);
      expect(ex.c).toBeGreaterThanOrEqual(2);
      expect(ex.r).toBeUndefined();
    }
  });

  it('con las tablas: divisor y cociente de 2 a 10, exacta y hasta 100', () => {
    const divisors = new Set<number>();
    for (const ex of sample('div-tables')) {
      expect(ex.b * ex.c).toBe(ex.a);
      expect(ex.b).toBeGreaterThanOrEqual(2);
      expect(ex.b).toBeLessThanOrEqual(10);
      expect(ex.c).toBeGreaterThanOrEqual(2);
      expect(ex.c).toBeLessThanOrEqual(10);
      divisors.add(ex.b);
    }
    expect(divisors.size).toBe(9);
  });

  it('con resto: hasta 99, el resto nunca es 0 y siempre es menor que el divisor', () => {
    const asked = { c: 0, r: 0 };
    for (const ex of sample('div-remainder')) {
      const r = ex.r ?? -1;
      expect(r).toBeGreaterThanOrEqual(1);
      expect(r).toBeLessThan(ex.b);
      expect(ex.b * ex.c + r).toBe(ex.a);
      expect(ex.a).toBeLessThanOrEqual(99);
      expect(['c', 'r']).toContain(ex.hidden);
      asked[ex.hidden === 'r' ? 'r' : 'c'] += 1;
    }
    // Se pregunta tanto cuánto toca como cuánto sobra.
    expect(asked.c).toBeGreaterThan(SAMPLES / 4);
    expect(asked.r).toBeGreaterThan(SAMPLES / 4);
  });

  it('se escribe con «÷» y el resto con «y sobran» / «i en sobren»', () => {
    const rng = createRng(9);
    const ex = generateExercise('div-tables', rng, { format: 'result' });
    expect(operatorSign('/')).toBe('÷');
    expect(formatExercise(ex)).toBe(`${ex.a} ÷ ${ex.b} = _`);
    const rest = generateExercise('div-remainder', createRng(4), { format: 'missing' });
    expect(formatExercise(rest, '▢', 'es')).toBe(`${rest.a} ÷ ${rest.b} = ${rest.c} y sobran ▢`);
    expect(formatExercise(rest, '▢', 'ca')).toBe(`${rest.a} ÷ ${rest.b} = ${rest.c} i en sobren ▢`);
    const quotient = generateExercise('div-remainder', createRng(4), { format: 'result' });
    expect(formatExercise(quotient, '▢', 'es')).toMatch(/^\d+ ÷ \d+ = ▢ y sobran? \d+$/);
  });

  it('problemas de dividir: casi siempre repartir o agrupar, y a veces multiplicar o restar', () => {
    const count = { '/': 0, '*': 0, '-': 0 };
    for (const ex of sample('word-problems-div')) {
      expect(ex.story).toBeDefined();
      expect(['/', '*', '-']).toContain(ex.operator);
      if (ex.operator === '/') expect(ex.a % ex.b).toBe(0);
      count[ex.operator as '/' | '*' | '-'] += 1;
    }
    expect(count['/']).toBeGreaterThan(count['*']);
    expect(count['*']).toBeGreaterThan(0);
    expect(count['-']).toBeGreaterThan(0);
  });
});
