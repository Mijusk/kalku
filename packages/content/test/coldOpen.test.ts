import { describe, expect, it } from 'vitest';
import { COLD_OPEN_HOUSES, COLD_OPEN_SCENES, coldOpenDuel, coldOpenPraise, SCENES, SCENES_OLDER } from '../src/index.js';

describe('el primer minuto (entrada del 13 dic 2026; de lógica desde el 22)', () => {
  it('de noche y con la gran ola solo en Aventura', () => {
    expect(coldOpenDuel('older')).toBe(true);
    expect(coldOpenDuel('young')).toBe(false);
  });

  it('tres casas, una prueba por casa, y la última es la torre de las campanas', () => {
    expect(COLD_OPEN_HOUSES).toEqual(['mia', 'bruno', 'tower']);
  });

  it('en el primer minuto nadie pide hacer cuentas: son pruebas de lógica', () => {
    for (const scenes of [SCENES, SCENES_OLDER]) {
      for (const id of COLD_OPEN_SCENES) {
        for (const line of scenes[id]) for (const text of [line.text.es, line.text.ca]) expect(text).not.toMatch(/cuenta|suma|estrellas|compte|compta|estrelles/i);
      }
    }
  });

  it('Tecla dice la verdad: elogio distinto si hizo falta ayuda', () => {
    expect(coldOpenPraise(false)).toBe('cold-open-praise');
    expect(coldOpenPraise(true)).toBe('cold-open-praise-helped');
  });

  it('nadie dice «has perdido» ni «buena cabeza», y Uni dice la frase de las campanas tras el primer rescate', () => {
    for (const scenes of [SCENES, SCENES_OLDER]) {
      for (const id of [...COLD_OPEN_SCENES, 'prologue'] as const) {
        for (const line of scenes[id]) {
          for (const text of [line.text.es, line.text.ca]) {
            expect(text.toLowerCase()).not.toMatch(/has perdido|has perdut|buena cabeza|bon cap|perder|perdre/);
          }
        }
      }
      // Desde el 22 dic, tras el primer rescate: en la entrada no hacía falta todavía.
      expect(scenes['first-rescue-done'].some((l) => l.who === 'uni' && /campanas/.test(l.text.es) && /campanes/.test(l.text.ca))).toBe(true);
    }
  });
});
