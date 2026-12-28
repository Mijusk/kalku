import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CONSENT_AGE,
  DRAFT_NOTICE,
  KIDS_SUMMARY,
  LEGAL_DRAFT,
  PAGE_TEXT,
  PENDING,
  PRIVACY_DATE,
  PRIVACY_SECTIONS,
  PRIVACY_VERSION,
  SERVER_DATA,
  SUBPROCESSORS,
  type Localized,
} from '../src/legal';

const LOCALES = ['es', 'ca'] as const;
const MIGRATIONS = join(__dirname, '../../../supabase/migrations');
const CONTRACTS = join(__dirname, '../../../docs/legal');

function allLocalized(): Localized[] {
  return [
    ...PRIVACY_SECTIONS.flatMap((s) => [s.heading, ...s.paragraphs]),
    ...KIDS_SUMMARY,
    ...SERVER_DATA.flatMap((d) => [d.what, d.purpose, d.retention]),
    ...SUBPROCESSORS.flatMap((s) => [s.role, s.location, ...(s.note ? [s.note] : [])]),
    ...Object.values(PAGE_TEXT),
    ...Object.values(PENDING),
    DRAFT_NOTICE,
  ];
}

/** Lee `create table` y `alter table … add/drop column` de las migraciones y saca los nombres de columna. */
function migrationColumns(): Map<string, string[]> {
  const sql = readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(join(MIGRATIONS, f), 'utf8'))
    .join('\n')
    .replace(/--.*$/gm, '');
  const tables = new Map<string, string[]>();
  for (const m of sql.matchAll(/create table public\.(\w+)\s*\(([\s\S]*?)\n\);/g)) {
    const columns: string[] = [];
    let depth = 0;
    let line = '';
    for (const ch of m[2] ?? '') {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) {
        columns.push(line);
        line = '';
      } else line += ch;
    }
    columns.push(line);
    const names = columns.map((c) => c.trim().split(/\s+/)[0] ?? '').filter((n) => n && !['primary', 'unique', 'constraint', 'foreign', 'check'].includes(n));
    tables.set(m[1] ?? '', names);
  }
  // Columnas añadidas después: `alter table public.x add column y …, add column z …` (y `drop column`).
  for (const statement of sql.matchAll(/alter table public\.(\w+)\s+([^;]*);/g)) {
    for (const m of (statement[2] ?? '').matchAll(/(?:^|,)\s*(add|drop) column (?:if (?:not )?exists )?(\w+)/g)) {
      const table = tables.get(statement[1] ?? '') ?? [];
      tables.set(statement[1] ?? '', m[1] === 'add' ? [...table, m[2] ?? ''] : table.filter((c) => c !== m[2]));
    }
  }
  return tables;
}

describe('textos legales', () => {
  it('todo texto existe en es y ca, sin cadenas vacías', () => {
    for (const t of allLocalized()) for (const l of LOCALES) expect(t[l].trim().length).toBeGreaterThan(0);
  });

  it('las secciones tienen id único y hay contenido', () => {
    expect(PRIVACY_SECTIONS.length).toBeGreaterThan(0);
    const ids = PRIVACY_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('la versión y la fecha tienen formato válido', () => {
    expect(PRIVACY_VERSION).toMatch(/^\d+\.\d+$/);
    expect(PRIVACY_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('los marcadores PENDIENTE son visibles hasta que Luis los rellene', () => {
    for (const p of Object.values(PENDING)) {
      expect(p.es).toMatch(/\[PENDIENTE: /);
      expect(p.ca).toMatch(/\[PENDENT: /);
    }
    const all = PRIVACY_SECTIONS.flatMap((s) => s.paragraphs).map((p) => p.es).join(' ');
    for (const p of Object.values(PENDING)) expect(all).toContain(p.es);
  });

  it('la política muestra la tabla de datos y la de subencargados', () => {
    expect(PRIVACY_SECTIONS.some((s) => s.table === 'data')).toBe(true);
    expect(PRIVACY_SECTIONS.some((s) => s.table === 'subprocessors')).toBe(true);
  });
});

describe('datos del servidor', () => {
  const tables = migrationColumns();

  it('lee las tablas de las migraciones', () => {
    expect([...tables.keys()].sort()).toEqual(['adult_access_log', 'answers', 'children', 'class_children', 'class_login_limits', 'class_students', 'classes', 'families', 'family_children', 'link_codes', 'parental_consents', 'progress', 'school_contracts', 'schools', 'teachers']);
  });

  it('cada columna de las migraciones aparece en la política, y al revés', () => {
    for (const [table, columns] of tables) {
      const documented = SERVER_DATA.find((d) => d.table === table);
      expect(documented, `tabla ${table} sin documentar`).toBeDefined();
      expect([...(documented?.columns ?? [])].sort(), `columnas de ${table}`).toEqual([...columns].sort());
    }
    for (const d of SERVER_DATA) {
      if (d.table !== 'auth.users') expect(tables.has(d.table), `${d.table} no existe en las migraciones`).toBe(true);
    }
  });

  it('documenta el login anónimo', () => {
    expect(SERVER_DATA.some((d) => d.table === 'auth.users')).toBe(true);
  });
});

describe('subencargados', () => {
  it('incluye Supabase, Brevo y Cloudflare', () => {
    expect(SUBPROCESSORS.map((s) => s.name).sort()).toEqual(['Brevo', 'Cloudflare', 'Supabase']);
  });

  it('Brevo ya está activo (cuentas de familia) y lleva su nota', () => {
    const brevo = SUBPROCESSORS.find((s) => s.name === 'Brevo');
    expect(brevo?.future).toBe(false);
    expect(brevo?.note).toBeDefined();
  });
});

/** «menores de 14 años», «menors de 14 anys», «menor de 14 años»… */
const AGE_TEXT = /menor(?:es|s)? de (\d+) (?:años|anys)/;

describe('edad de consentimiento (#129)', () => {
  it('sale de un solo sitio: ningún texto escribe el número a mano', () => {
    expect(readFileSync(join(__dirname, '../src/legal.ts'), 'utf8')).not.toMatch(AGE_TEXT);
    const texts = allLocalized().flatMap((t) => [t.es, t.ca]).filter((t) => AGE_TEXT.test(t));
    expect(texts.length).toBeGreaterThanOrEqual(4);
    for (const t of texts) expect(t.match(AGE_TEXT)?.[1]).toBe(String(CONSENT_AGE));
  });

  it('es la de la LOPDGDD (art. 7)', () => {
    expect(CONSENT_AGE).toBe(14);
  });
});

describe('aviso de borrador', () => {
  const DOSSIER = [
    'contrato-encargo-tratamiento',
    'anexo-funciones-clase',
    'eipd-funciones-clase',
    'eipd-servicio',
    'registro-actividades-encargado',
    'ficha-para-centros',
    'texto-pga-y-familias',
    'ens-categoria-basica',
    'eipd-clase-en-directo',
    'anexo-clase-en-directo',
    'permiso-familias-clase-en-directo',
  ] as const;

  it('todos los documentos del dosier llevan el aviso mientras LEGAL_DRAFT sea true', () => {
    if (!LEGAL_DRAFT) return;
    for (const doc of DOSSIER) {
      for (const locale of ['es', 'ca'] as const) {
        const text = readFileSync(join(CONTRACTS, `${doc}.${locale}.md`), 'utf8');
        expect(text, `${doc}.${locale}`).toContain(DRAFT_NOTICE[locale]);
      }
    }
  });

  it('la EIPD del servicio y el registro de actividades nombran todas las tablas del servidor', () => {
    for (const doc of ['eipd-servicio', 'registro-actividades-encargado']) {
      for (const locale of ['es', 'ca']) {
        const text = readFileSync(join(CONTRACTS, `${doc}.${locale}.md`), 'utf8');
        for (const row of SERVER_DATA) expect(text, `${doc}.${locale}: ${row.table}`).toContain(`\`${row.table}\``);
      }
    }
  });

  it('las plantillas mencionan a los tres subencargados y las tablas', () => {
    for (const file of ['contrato-encargo-tratamiento.es.md', 'contrato-encargo-tratamiento.ca.md']) {
      const text = readFileSync(join(CONTRACTS, file), 'utf8');
      for (const s of SUBPROCESSORS) expect(text).toContain(s.name);
    }
  });
});
