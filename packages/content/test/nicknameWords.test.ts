import { describe, expect, it } from 'vitest';
import { CODE_WORDS, SECRET_ANIMALS, isKindNickname, isKindNicknameWord, validateNicknameWords } from '../src/index.js';

describe('filtro de apodos (#264)', () => {
  it('fuera los animales que son insulto en el patio, en es y ca', () => {
    for (const w of ['cerdo', 'Burro', 'FOCA', 'ballena', 'gallina', 'porc', 'ase', 'Balena', 'ruc']) expect(isKindNicknameWord(w), w).toBe(false);
  });

  it('fuera los adjetivos de cuerpo, rapidez o listeza', () => {
    for (const w of ['gordo', 'Gorda', 'flaco', 'enano', 'lento', 'Rápido', 'listo', 'tonto', 'empollón', 'gras', 'lent', 'llest', 'ximple']) {
      expect(isKindNicknameWord(w), w).toBe(false);
    }
  });

  it('mira también el plural, sin tildes ni mayúsculas', () => {
    expect(isKindNicknameWord('Cerdos')).toBe(false);
    expect(isKindNicknameWord('LENTAS')).toBe(false);
    expect(isKindNicknameWord('Ràpida')).toBe(false);
  });

  it('un apodo de dos piezas se mira entero', () => {
    expect(isKindNickname('Dragón Valiente')).toBe(true);
    expect(isKindNickname('Zorro Lento')).toBe(false);
    expect(isKindNickname('Foca-Azul')).toBe(false);
  });

  it('los animales y palabras buenos pasan', () => {
    for (const w of ['Zorro', 'Guineu', 'Búho', 'Mussol', 'Rana', 'Tortuga', 'Erizo', 'Delfín', 'Dofí', 'Dragón', 'Estrella', 'Valiente']) {
      expect(isKindNicknameWord(w), w).toBe(true);
    }
  });

  it('los animales secretos de las tarjetas pasan el filtro (sin «Ballena»)', () => {
    expect(validateNicknameWords(SECRET_ANIMALS.flatMap((a) => [a.name.es, a.name.ca]))).toEqual([]);
  });

  it('las palabras de los códigos de alumno pasan el filtro', () => {
    expect(validateNicknameWords(CODE_WORDS)).toEqual([]);
  });

  it('validateNicknameWords dice cuál falla', () => {
    expect(validateNicknameWords(['Luna', 'Cerdo'])).toEqual(['«Cerdo» es un insulto en el patio']);
  });
});
