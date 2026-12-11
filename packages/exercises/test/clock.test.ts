import { describe, expect, it } from 'vitest';
import { clockPhrase } from '../src/index.js';

describe('la hora en palabras (corrección 10 del debate de cuatro)', () => {
  it('en catalán va con quarts, mirando a la hora que viene', () => {
    expect(clockPhrase(9, 0, 'ca')).toBe('les nou en punt');
    expect(clockPhrase(9, 15, 'ca')).toBe('un quart de deu');
    expect(clockPhrase(9, 30, 'ca')).toBe('dos quarts de deu');
    expect(clockPhrase(9, 45, 'ca')).toBe('tres quarts de deu');
  });

  it('en catalán, los minutos de cinco en cinco como en la escuela', () => {
    const nine = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => clockPhrase(9, m, 'ca'));
    expect(nine).toEqual([
      'les nou en punt',
      'les nou i cinc',
      'les nou i deu',
      'un quart de deu',
      'un quart i cinc de deu',
      'dos quarts menys cinc de deu',
      'dos quarts de deu',
      'dos quarts i cinc de deu',
      'tres quarts menys cinc de deu',
      'tres quarts de deu',
      'tres quarts i cinc de deu',
      'les deu menys cinc',
    ]);
  });

  it('nunca dice «i mitja» ni «i quart»', () => {
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += 5) {
        const text = clockPhrase(h, m, 'ca');
        expect(text).not.toMatch(/mitja|i quart|menys quart/);
      }
    }
  });

  it('la una y les onze se apostrofan', () => {
    expect(clockPhrase(12, 15, 'ca')).toBe('un quart d’una');
    expect(clockPhrase(0, 30, 'ca')).toBe('dos quarts d’una');
    expect(clockPhrase(10, 45, 'ca')).toBe('tres quarts d’onze');
    expect(clockPhrase(1, 0, 'ca')).toBe('la una en punt');
    expect(clockPhrase(13, 5, 'ca')).toBe('la una i cinc');
    expect(clockPhrase(12, 55, 'ca')).toBe('la una menys cinc');
    expect(clockPhrase(2, 30, 'ca')).toBe('dos quarts de tres');
    expect(clockPhrase(1, 30, 'ca')).toBe('dos quarts de dues');
  });

  it('en castellano, como siempre', () => {
    const nine = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => clockPhrase(9, m, 'es'));
    expect(nine).toEqual([
      'las nueve en punto',
      'las nueve y cinco',
      'las nueve y diez',
      'las nueve y cuarto',
      'las nueve y veinte',
      'las nueve y veinticinco',
      'las nueve y media',
      'las diez menos veinticinco',
      'las diez menos veinte',
      'las diez menos cuarto',
      'las diez menos diez',
      'las diez menos cinco',
    ]);
    expect(clockPhrase(12, 45, 'es')).toBe('la una menos cuarto');
    expect(clockPhrase(0, 0, 'es')).toBe('las doce en punto');
    expect(clockPhrase(13, 30, 'es')).toBe('la una y media');
  });

  it('las horas de 0 a 23 se leen en el reloj de agujas (de 1 a 12)', () => {
    expect(clockPhrase(21, 30, 'es')).toBe(clockPhrase(9, 30, 'es'));
    expect(clockPhrase(21, 30, 'ca')).toBe(clockPhrase(9, 30, 'ca'));
  });

  it('solo minutos de 5 en 5 y horas de 0 a 23', () => {
    expect(() => clockPhrase(9, 7, 'ca')).toThrow(RangeError);
    expect(() => clockPhrase(24, 0, 'es')).toThrow(RangeError);
    expect(() => clockPhrase(9, 60, 'es')).toThrow(RangeError);
  });
});
