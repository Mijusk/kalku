import { describe, expect, it } from 'vitest';
import { MONTH_NAMES, tr } from '../src/i18n';
import { NICKNAMES } from '../src/nickname';
import { POSTCARD, POSTCARD_FRAMES, postcardDate, postcardFileName, postcardNickname, postcardText } from '../src/postcard';

describe('postal de mi casa (#183)', () => {
  describe('el apodo, según de dónde sale', () => {
    it('un apodo de la lista sale encendido, en los dos idiomas y sin mirar mayúsculas', () => {
      for (const n of NICKNAMES) {
        expect(postcardNickname(n.es, false)).toEqual({ mode: 'on', nickname: n.es });
        expect(postcardNickname(n.ca, false).mode).toBe('on');
        expect(postcardNickname(` ${n.es.toUpperCase()} `, false).mode).toBe('on');
      }
    });

    it('uno escrito a mano, de una palabra, sale apagado (se puede poner)', () => {
      expect(postcardNickname('Rayo', false)).toEqual({ mode: 'off', nickname: 'Rayo' });
    });

    it('con dos palabras o más no se ofrece: puede ser un nombre real', () => {
      expect(postcardNickname('Marta López', false)).toEqual({ mode: 'never', nickname: '' });
      expect(postcardNickname('Zorro Veloz', false).mode).toBe('never');
    });

    it('en un aparato de clase nunca, ni con un apodo de la lista', () => {
      expect(postcardNickname('Zorro', true)).toEqual({ mode: 'never', nickname: '' });
      expect(postcardNickname('Rayo', true).mode).toBe('never');
    });

    it('sin apodo, o vacío, no hay nada que ofrecer', () => {
      expect(postcardNickname(null, false).mode).toBe('never');
      expect(postcardNickname(undefined, false).mode).toBe('never');
      expect(postcardNickname('   ', false).mode).toBe('never');
    });
  });

  describe('la fecha: mes y año con letras', () => {
    it('los doce meses en castellano y en catalán', () => {
      expect(MONTH_NAMES.es).toHaveLength(12);
      expect(MONTH_NAMES.ca).toHaveLength(12);
      for (let m = 0; m < 12; m++) {
        const date = new Date(2026, m, 15, 10, 30);
        expect(postcardDate(date, 'es')).toBe(`${MONTH_NAMES.es[m]} de 2026`);
        expect(postcardDate(date, 'ca')).toBe(`${MONTH_NAMES.ca[m]} de 2026`);
      }
      expect(postcardDate(new Date(2026, 11, 14), 'es')).toBe('diciembre de 2026');
      expect(postcardDate(new Date(2026, 11, 14), 'ca')).toBe('desembre de 2026');
    });

    it('sin día ni hora', () => {
      const text = postcardDate(new Date(2027, 3, 9, 18, 45), 'es');
      expect(text).toBe('abril de 2027');
      expect(/\b9\b|18|45/.test(text)).toBe(false);
    });
  });

  it('el archivo se llama solo con la fecha, nunca con el apodo', () => {
    expect(postcardFileName(new Date(2026, 11, 14))).toBe('kalku-postal-2026-12.png');
    expect(postcardFileName(new Date(2027, 0, 3))).toBe('kalku-postal-2027-01.png');
    for (const n of NICKNAMES) expect(postcardFileName(new Date()).toLowerCase()).not.toContain(n.es.toLowerCase());
  });

  describe('lo que se escribe en la postal', () => {
    const date = new Date(2026, 11, 14);

    it('título, apodo y compañero, y la fecha', () => {
      expect(postcardText({ locale: 'es', date, nickname: 'Zorro', companion: 'Sumus Brote' })).toEqual({ title: 'Mi casa', footer: 'Zorro y Sumus Brote', date: 'diciembre de 2026' });
      expect(postcardText({ locale: 'ca', date, nickname: 'Guineu', companion: 'Sumus Brote' })).toEqual({ title: 'Casa meva', footer: 'Guineu i Sumus Brote', date: 'desembre de 2026' });
    });

    it('sin apodo, «Con …»; sin compañero, solo el apodo; sin nada, solo título y fecha', () => {
      expect(postcardText({ locale: 'es', date, companion: 'Restus Gota' }).footer).toBe('Con Restus Gota');
      expect(postcardText({ locale: 'ca', date, companion: 'Restus Gota' }).footer).toBe('Amb Restus Gota');
      expect(postcardText({ locale: 'es', date, nickname: 'Luna' }).footer).toBe('Luna');
      expect(postcardText({ locale: 'es', date }).footer).toBe('');
    });

    it('nunca lleva nivel, región, castillos, sellos, Cifras ni corazones', () => {
      const FORBIDDEN = /nivel|región|regió|castillo|castell|sello|segell|cifras|xifres|coraz|cors|torre|gema|nota|curso|curs\b|gigante|gegant|valiente|valent|cría|cria\b/i;
      for (const locale of ['es', 'ca'] as const) {
        const t = postcardText({ locale, date, nickname: 'Zorro', companion: 'Sumus Brote' });
        for (const line of [t.title, t.footer, t.date]) expect(FORBIDDEN.test(line), line).toBe(false);
        // El único número es el año.
        expect(`${t.title} ${t.footer} ${t.date}`.match(/\d+/g)).toEqual(['2026']);
      }
    });
  });

  it('cuatro marcos, todos libres, con nombre en los dos idiomas', () => {
    expect(POSTCARD_FRAMES.map((f) => f.id)).toEqual(['wood', 'flowers', 'stars', 'waves']);
    for (const f of POSTCARD_FRAMES) {
      expect(tr(f.name, 'es')).not.toBe('');
      expect(tr(f.name, 'ca')).not.toBe('');
      expect(Object.keys(f)).not.toContain('unlock');
    }
  });

  it('A6 apaisado a unos 254 ppp y la habitación a escala entera', () => {
    expect(POSTCARD.width / POSTCARD.height).toBeCloseTo(148 / 105, 2);
    expect(Math.round(POSTCARD.width / (148 / 25.4))).toBe(254);
    expect(Number.isInteger(POSTCARD.scale)).toBe(true);
  });
});
