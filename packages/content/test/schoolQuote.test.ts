import { describe, expect, it } from 'vitest';
import { euros, quotableYears, quoteFor, SCHOOL_PRICE, schoolYearLabel, SUPPLIER, supplierReady, validStudents } from '../src/schoolQuote';

const now = new Date('2026-12-02T10:00:00Z');

describe('presupuesto para centros (#158)', () => {
  it('2 € por alumno, con un mínimo de 99 € sin IVA', () => {
    const big = quoteFor('CEIP Sol', 120, { startYear: 2027 }, now);
    expect(big.base).toBe(24_000);
    expect(big.minimumApplied).toBe(false);
    const small = quoteFor('CEIP Sol', 30, { startYear: 2027 }, now);
    expect(small.base).toBe(SCHOOL_PRICE.minimumCents);
    expect(small.minimumApplied).toBe(true);
  });

  it('suma el IVA y el total cuadra al céntimo', () => {
    for (const n of [1, 49, 50, 51, 133, 999, 3000]) {
      const q = quoteFor('X', n, { startYear: 2027 }, now);
      expect(q.total).toBe(q.base + q.vat);
      expect(q.vat).toBe(Math.round((q.base * SCHOOL_PRICE.vatPercent) / 100));
    }
  });

  it('el número es estable y cambia con el centro', () => {
    const a = quoteFor('CEIP Sol', 120, { startYear: 2027 }, now);
    expect(quoteFor(' ceip sol ', 120, { startYear: 2027 }, now).number).toBe(a.number);
    expect(quoteFor('CEIP Luna', 120, { startYear: 2027 }, now).number).not.toBe(a.number);
    expect(a.number).toMatch(/^K-20261202-[A-Z2-9]{4}$/);
    expect(a.validUntil).toBe('2027-01-31');
  });

  it('solo acepta un número entero de alumnos razonable', () => {
    expect(validStudents(0)).toBe(false);
    expect(validStudents(12.5)).toBe(false);
    expect(validStudents(3001)).toBe(false);
    expect(() => quoteFor('X', 0, { startYear: 2027 }, now)).toThrow();
  });

  it('cursos que se pueden pedir: el que está en marcha y el siguiente, y en verano solo el siguiente', () => {
    expect(quotableYears(now).map(schoolYearLabel)).toEqual(['2026-27', '2027-28']);
    expect(quotableYears(new Date('2027-03-01T00:00:00Z')).map(schoolYearLabel)).toEqual(['2026-27', '2027-28']);
    expect(quotableYears(new Date('2027-07-01T00:00:00Z')).map(schoolYearLabel)).toEqual(['2027-28']);
    expect(schoolYearLabel({ startYear: 2099 })).toBe('2099-00');
  });

  it('euros con punto de miles y coma decimal', () => {
    expect(euros(9900)).toBe('99,00 €');
    expect(euros(123_456_7)).toBe('12.345,67 €');
    expect(euros(5)).toBe('0,05 €');
  });

  it('sin titular no se ofrece el presupuesto', () => {
    expect(supplierReady({ name: 'Luis', nif: '', address: 'x', email: 'y' })).toBe(false);
    expect(supplierReady({ name: 'Luis', nif: '1', address: 'x', email: 'y' })).toBe(true);
    // Mientras Luis no se dé de alta, SUPPLIER está vacío a propósito.
    expect(typeof supplierReady(SUPPLIER)).toBe('boolean');
  });
});
