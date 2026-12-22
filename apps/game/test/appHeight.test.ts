import { describe, expect, it } from 'vitest';
import { visibleHeight } from '../src/ui/appHeight';

describe('alto de verdad de la pantalla (#app)', () => {
  it('si lo que se ve es más bajito que la ventana (app instalada en Android), manda lo que se ve', () => {
    expect(visibleHeight(932, { height: 891, scale: 1 })).toBe(891);
  });

  it('con zum, cuenta el alto sin zum', () => {
    expect(visibleHeight(891, { height: 445.5, scale: 2 })).toBe(891);
  });

  it('sin visualViewport o con medidas raras, la ventana', () => {
    expect(visibleHeight(780)).toBe(780);
    expect(visibleHeight(780, { height: 0, scale: 1 })).toBe(780);
    expect(visibleHeight(780, { height: 900, scale: 1 })).toBe(780);
  });
});
