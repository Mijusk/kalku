import { describe, expect, it } from 'vitest';
import { SCHOLAR_IDS } from '@kalku/art';
import {
  CASTLES,
  getScholar,
  meetScholar,
  parseScholarsMet,
  PLANNED_PLACES,
  scholarLines,
  scholarOfCastle,
  scholarPlace,
  SCHOLARS,
  scholarsInGame,
  SCHOLAR_COMBO_IDS,
  validateScholars,
} from '../src/index.js';

describe('sabias y sabios de los castillos', () => {
  it('los datos son válidos', () => {
    expect(validateScholars()).toEqual([]);
  });

  it('hay una persona por sitio del curso de 3.º: los castillos del juego y los que faltan por construir', () => {
    expect(SCHOLARS.map((s) => s.id).sort()).toEqual([...SCHOLAR_IDS].sort());
    for (const castle of CASTLES) expect(scholarOfCastle(castle.id), castle.id).toBeDefined();
    expect(scholarsInGame().map((s) => s.place)).toEqual(CASTLES.map((c) => c.id));
    const planned = SCHOLARS.filter((s) => !CASTLES.some((c) => c.id === s.place)).map((s) => s.place);
    expect(planned.sort()).toEqual(Object.keys(PLANNED_PLACES).sort());
    for (const s of SCHOLARS) expect(scholarPlace(s).es, s.id).not.toBe('');
  });

  it('la mitad o más son mujeres, en la lista entera y en lo que ya sale en el juego', () => {
    expect(SCHOLARS.filter((s) => s.woman).length).toBe(7);
    const inGame = scholarsInGame();
    expect(inGame.filter((s) => s.woman).length * 2).toBeGreaterThanOrEqual(inGame.length);
  });

  it('se nombra a todas por el apellido, como a ellos, nunca solo por el nombre de pila', () => {
    for (const s of SCHOLARS.filter((x) => x.woman)) {
      const words = s.name.es.split(' ');
      expect([words[words.length - 1], s.name.es], s.id).toContain(s.short.es);
    }
  });

  it('se presenta ella y dice cuándo vivió («Hace…»), en los dos idiomas', () => {
    for (const s of SCHOLARS) {
      const first = s.lines[0];
      expect(first?.who, s.id).toBe('self');
      expect(first?.text.es, s.id).toMatch(/^¡Hola! Soy .*[Hh]ace /);
      expect(first?.text.ca, s.id).toMatch(/^Hola! Soc .*[Ff]a /);
    }
  });

  it('en Brote se presenta en dos o tres globos; en Aventura, como mucho cuatro', () => {
    for (const s of SCHOLARS) {
      expect(scholarLines(s, 'young').length, s.id).toBeGreaterThanOrEqual(2);
      expect(scholarLines(s, 'young').length, s.id).toBeLessThanOrEqual(3);
      expect(scholarLines(s, 'older').length, s.id).toBeLessThanOrEqual(4);
      expect(scholarLines(s, 'older').length, s.id).toBeGreaterThanOrEqual(scholarLines(s, 'young').length);
    }
  });

  it('las cuentas de los trucos y de las historias están bien hechas', () => {
    const ops: Record<string, (a: number, b: number) => number> = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b };
    let checked = 0;
    for (const s of SCHOLARS) {
      for (const text of [s.tip, ...s.lines.map((l) => l.text)]) {
        for (const locale of ['es', 'ca'] as const) {
          for (const m of text[locale].matchAll(/(\d+) ([+−×]) (\d+) = (\d+)/g)) {
            const [, a, op, b, result] = m;
            expect(ops[op ?? '']?.(Number(a), Number(b)), `${s.id}: ${m[0]}`).toBe(Number(result));
            checked += 1;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(3);
  });

  it('las pistas de combo usan los ids del cuaderno de trucos, y solo las dan quienes tienen combo en la lista', () => {
    const givers = SCHOLARS.filter((s) => (s.comboHints ?? []).length > 0).map((s) => s.id);
    expect(givers.sort()).toEqual(['ahmes', 'germain', 'huygens']);
    for (const s of SCHOLARS) for (const h of s.comboHints ?? []) expect(SCHOLAR_COMBO_IDS).toContain(h.combo);
    // «La Otra Mitad» es una pista partida: empieza Germain y la acaba Ahmes.
    expect(getScholar('germain')?.comboHints?.find((h) => h.combo === 'otra-mitad')?.text.es.endsWith('…')).toBe(true);
    expect(getScholar('ahmes')?.comboHints?.find((h) => h.combo === 'otra-mitad')?.text.es.startsWith('…')).toBe(true);
  });

  it('conocerla se apunta una vez, sin cambiar lo que había, y lo raro no se guarda', () => {
    const before = ['casamayor'];
    const after = meetScholar(before, 'gerberto');
    expect(after).toEqual(['casamayor', 'gerberto']);
    expect(before).toEqual(['casamayor']);
    expect(meetScholar(after, 'gerberto')).toEqual(after);
    expect(meetScholar(after, 'nadie')).toEqual(after);
    expect(parseScholarsMet(['agnesi', 'agnesi', 3, null, 'x'])).toEqual(['agnesi']);
    expect(parseScholarsMet({ agnesi: true })).toEqual([]);
  });

  it('cada fuente tiene nombre y enlace seguro; lo menos comprobado lleva más de una', () => {
    for (const s of SCHOLARS) {
      for (const source of s.sources) expect(source.url, s.id).toMatch(/^https:\/\//);
      if (s.certainty === 'weak') expect(s.sources.length, s.id).toBeGreaterThan(1);
    }
  });

  it('la validación avisa si un castillo nuevo no tiene sabia o sabio, o si bajan de la mitad las mujeres', () => {
    const fewer = SCHOLARS.filter((s) => s.id !== 'casamayor');
    expect(validateScholars(fewer).some((e) => e.startsWith('castillo-sumas'))).toBe(true);
    const men = SCHOLARS.map((s) => ({ ...s, woman: false }));
    expect(validateScholars(men).some((e) => e.includes('mujeres'))).toBe(true);
  });
});
