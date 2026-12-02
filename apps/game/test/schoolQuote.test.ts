import { describe, expect, it } from 'vitest';
import { quoteFor } from '@kalku/content';
import { quoteLines, quoteMailto, quoteOffered } from '../src/schoolQuote';

const now = new Date('2026-12-02T10:00:00Z');
const ready = { name: 'Luis Ejemplo', nif: '00000000T', address: 'Calle Uno 1, Barcelona', email: 'hola@example.com' };
const empty = { name: null, nif: null, address: null, email: null };
const client = { school: 'CEIP Sol', nif: 'q0800000a', email: '' };

describe('presupuesto para centros (#158)', () => {
  it('lleva proveedor, cliente, curso, importes y firma, en castellano y catalán', () => {
    const q = quoteFor('CEIP Sol', 120, { startYear: 2027 }, now);
    const es = quoteLines(q, client, 'es', ready).join('\n');
    expect(es).toContain(q.number);
    expect(es).toContain('NIF 00000000T');
    expect(es).toContain('CEIP Sol · NIF Q0800000A');
    expect(es).toContain('curso 2027-28');
    expect(es).toContain('120 alumnos × 2,00 €');
    expect(es).toContain('Base imponible: 240,00 € · IVA (21 %): 50,40 € · Total: 290,40 €');
    expect(es).toContain('Sin renovación automática');
    expect(es).not.toContain('Borrador');
    const ca = quoteLines(q, client, 'ca', ready).join('\n');
    expect(ca).toContain('curs 2027-28');
    expect(ca).toContain('Total: 290,40 €');
  });

  it('con pocos alumnos avisa del mínimo', () => {
    const q = quoteFor('CEIP Sol', 10, { startYear: 2027 }, now);
    expect(quoteLines(q, client, 'es', ready).join('\n')).toContain('importe mínimo de 99,00 €');
  });

  it('sin titular sale como borrador, con huecos, y no se puede enviar', () => {
    const q = quoteFor('CEIP Sol', 120, { startYear: 2027 }, now);
    const es = quoteLines(q, client, 'es', empty).join('\n');
    expect(es).toContain('[pendiente]');
    expect(es).toContain('Borrador');
    expect(quoteMailto(q, client, 'es', empty)).toBeNull();
    expect(quoteMailto(q, client, 'es', ready)).toMatch(/^mailto:hola@example\.com\?subject=/);
  });

  it('solo se ofrece con titular, o en la vista previa con ?presupuesto', () => {
    expect(quoteOffered('', empty)).toBe(false);
    expect(quoteOffered('?presupuesto', empty)).toBe(true);
    expect(quoteOffered('', ready)).toBe(true);
  });
});
