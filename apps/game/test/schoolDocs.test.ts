import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCHOOL_DOCS, schoolDocUrl } from '../src/teacher';
import { tr } from '../src/i18n';

const LEGAL = join(__dirname, '../../../docs/legal');

describe('papeles para el centro', () => {
  it('cada documento existe en castellano y catalán', () => {
    for (const doc of SCHOOL_DOCS) {
      for (const locale of ['es', 'ca'] as const) {
        expect(existsSync(join(LEGAL, `${doc.file}.${locale}.md`)), `${doc.file}.${locale}`).toBe(true);
        expect(tr(doc.label, locale).length).toBeGreaterThan(0);
      }
    }
  });

  it('los enlaces apuntan al documento en el idioma pedido', () => {
    expect(schoolDocUrl('ficha-para-centros', 'ca')).toMatch(/\/docs\/legal\/ficha-para-centros\.ca\.md$/);
    expect(schoolDocUrl('ficha-para-centros', 'es')).toMatch(/^https:\/\/github\.com\/Mijusk\/kalku\//);
  });
});
