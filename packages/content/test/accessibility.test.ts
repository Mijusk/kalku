import { describe, expect, it } from 'vitest';
import { ACCESSIBILITY_DATE, ACCESSIBILITY_SECTIONS, ACCESSIBILITY_TEXT } from '../src/index.js';

/** Declaración de accesibilidad (#154): lo que pide el modelo del RD 1112/2018, en es y ca. */
describe('declaración de accesibilidad', () => {
  it('tiene las partes del modelo oficial', () => {
    const ids = ACCESSIBILITY_SECTIONS.map((s) => s.id);
    for (const id of ['cumplimiento', 'no-accesible', 'preparacion', 'contacto']) expect(ids).toContain(id);
  });

  it('todo el texto existe en castellano y en catalán, y es distinto', () => {
    const texts = [
      ...Object.values(ACCESSIBILITY_TEXT),
      ...ACCESSIBILITY_SECTIONS.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.items ?? [])]),
    ];
    for (const text of texts) {
      expect(text.es.trim().length).toBeGreaterThan(0);
      expect(text.ca.trim().length).toBeGreaterThan(0);
    }
    const headings = ACCESSIBILITY_SECTIONS.map((s) => s.heading);
    expect(headings.every((h) => h.es !== h.ca)).toBe(true);
  });

  it('dice la norma y tiene fecha', () => {
    const all = ACCESSIBILITY_SECTIONS.flatMap((s) => s.paragraphs.map((p) => p.es)).join(' ');
    expect(all).toContain('UNE-EN 301549');
    expect(all).toContain('WCAG 2.1');
    expect(ACCESSIBILITY_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
