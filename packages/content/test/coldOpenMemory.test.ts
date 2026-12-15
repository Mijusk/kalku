import { describe, expect, it } from 'vitest';
import { coldOpenMemoryLines, coldOpenSaid, parseColdOpenMemory } from '../src/index.js';

describe('recuerdo de aquella noche (remates de la entrada)', () => {
  it('guarda la cuenta como se vio, sin resultado', () => {
    expect(coldOpenSaid(7, '+', 5)).toBe('7 + 5');
    expect(coldOpenSaid(6, '*', 2)).toBe('6 × 2');
    expect(coldOpenSaid(9, '-', 4)).toBe('9 − 4');
  });

  it('solo lee lo que cuadra: dos como mucho, números o cuentas', () => {
    expect(parseColdOpenMemory(undefined)).toBeNull();
    expect(parseColdOpenMemory({ said: [] })).toBeNull();
    expect(parseColdOpenMemory({ said: ['<b>hola</b>'] })).toBeNull();
    expect(parseColdOpenMemory({ said: ['7 + 5', '6 × 2', '3'], helped: true })).toEqual({ said: ['7 + 5', '6 × 2'], helped: true });
    expect(parseColdOpenMemory({ said: ['5', 'x'], helped: 'sí' })).toEqual({ said: ['5'], helped: false });
  });

  it('recuerda el esfuerzo, nunca la derrota, en los dos idiomas y las dos bandas', () => {
    const cases = [null, { said: ['7 + 5', '6 × 2'], helped: false }, { said: ['5', '7'], helped: true }] as const;
    for (const band of ['young', 'older'] as const) {
      for (const memory of cases) {
        const lines = coldOpenMemoryLines(memory, band);
        expect(lines.length).toBe(1);
        for (const line of lines) {
          for (const text of [line.text.es, line.text.ca]) {
            expect(text.length).toBeGreaterThan(10);
            expect(text).not.toMatch(/perd|fall|err/i);
          }
        }
      }
    }
    expect(coldOpenMemoryLines({ said: ['7 + 5', '6 × 2'], helped: false }, 'older')[0]?.text.es).toContain('7 + 5 y 6 × 2');
    expect(coldOpenMemoryLines({ said: ['5', '7'], helped: false }, 'young')[0]?.text.ca).toContain('5 i 7');
    // Con ayuda se dice con verdad y sin «tú solo».
    expect(coldOpenMemoryLines({ said: ['7 + 5'], helped: true }, 'older')[0]?.text.es).toMatch(/con ayuda/);
    expect(coldOpenMemoryLines({ said: ['7 + 5'], helped: true }, 'older')[0]?.text.es).not.toMatch(/solo/);
  });
});
