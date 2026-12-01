import { describe, expect, it } from 'vitest';
import {
  accessLine,
  classExportCsv,
  confirmsDeletion,
  csvCell,
  exportFileName,
  receiptLines,
  supabaseSchoolDataBackend,
  type ClassExport,
} from '../src/schoolData';
import type { SupabaseClient } from '@supabase/supabase-js';

const data: ClassExport = {
  class: '3.º A',
  exported_at: '2027-06-20T08:00:00Z',
  students: [
    { nickname: 'Ana P.', joined: true, progress: [{ skill: 'add-within-10', mastery: 40.4, attempts: 5, correct: 4 }] },
    { nickname: '=HYPERLINK("x")', joined: false, progress: [] },
  ],
};

describe('fin de curso: descargar la clase (#156)', () => {
  it('el CSV lleva cabecera en el idioma, una fila por alumno y habilidad, y el dominio redondeado', () => {
    const lines = classExportCsv(data, 'ca').trim().split('\r\n');
    expect(lines[0]).toBe('Alumne,Habilitat,Domini (0-100),Intents,Encerts');
    expect(lines[1]).toMatch(/^Ana P\.,.+,40,5,4$/);
    expect(lines).toHaveLength(3);
  });

  it('un apodo no puede colarse como fórmula en la hoja de cálculo', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-3')).toBe("'-3");
    expect(csvCell(-3)).toBe('-3');
    expect(csvCell('Ana, la de 3.º')).toBe('"Ana, la de 3.º"');
  });

  it('el nombre del fichero no lleva tildes, espacios ni barras', () => {
    expect(exportFileName('3.º A / Mañanas', '2027-06-20T08:00:00Z', 'csv')).toBe('kalku-3-a-mananas-2027-06-20.csv');
    expect(exportFileName('', '2027-06-20T08:00:00Z', 'json')).toBe('kalku-clase-2027-06-20.json');
  });
});

describe('fin de curso: borrar (#156)', () => {
  it('hay que escribir la palabra del idioma para borrar', () => {
    expect(confirmsDeletion(' borrar ', 'es')).toBe(true);
    expect(confirmsDeletion('esborrar', 'ca')).toBe(true);
    expect(confirmsDeletion('borra', 'es')).toBe(false);
    expect(confirmsDeletion('BORRAR', 'ca')).toBe(false);
  });

  it('el justificante dice qué se borró y qué se quedó, con la fecha en hora de Madrid', () => {
    const lines = receiptLines({ students: 24, deleted_accounts: 22, kept_family_accounts: 2, at: '2027-06-20T08:00:00Z' }, { kind: 'class', name: '3.º A' }, 'es');
    expect(lines[0]).toContain('Justificante');
    expect(lines.join('\n')).toContain('Clase: 3.º A');
    expect(lines.join('\n')).toContain('10:00');
    expect(lines.join('\n')).toContain(': 22');
    expect(lines.join('\n')).toContain(': 2');
    expect(lines.some((l) => l.startsWith('Clases borradas'))).toBe(false);
    const school = receiptLines({ classes: 3, students: 60, deleted_accounts: 60, kept_family_accounts: 0, at: '2027-06-20T08:00:00Z' }, { kind: 'school', name: 'Cole' }, 'ca');
    expect(school.join('\n')).toContain('Classes esborrades: 3');
  });
});

describe('registro de accesos (#157)', () => {
  it('cada línea dice cuándo, quién y qué, sin correo', () => {
    const base = { at: '2027-06-20T08:00:00Z', classId: null, isMe: false, role: 'docente' as const, who: 'AB12' };
    expect(accessLine({ ...base, action: 'class_export', detail: { students: 24 } }, 'es')).toMatch(/· Docente AB12 · Descargó una clase \(24 alumnos\)$/);
    expect(accessLine({ ...base, action: 'panel_open', detail: {}, isMe: true }, 'ca')).toMatch(/· Tu · Va entrar al panell$/);
    expect(accessLine({ ...base, action: 'school_delete', detail: { students: 5 }, role: 'director', who: null }, 'es')).toMatch(/· Dirección · Borró los datos del centro \(5 alumnos\)$/);
  });

  it('el cliente llama a las funciones del servidor y limpia lo que vuelve', async () => {
    const calls: [string, unknown][] = [];
    const rows: Record<string, unknown> = {
      my_access_log: [
        { at: '2027-06-20T08:00:00Z', action: 'class_end', class_id: 'c1', detail: { students: 3, nota: 'x' }, is_me: true, role: 'director', who: 'AB12' },
        { at: '2027-06-20T08:00:00Z', action: 'rara', class_id: null, detail: {}, is_me: false, role: 'x', who: null },
      ],
      end_class: { students: 3, deleted_accounts: 2, kept_family_accounts: 1, at: '2027-06-20T08:00:00Z' },
    };
    const fake = {
      rpc: async (name: string, args?: unknown) => {
        calls.push([name, args]);
        return { data: rows[name] ?? null, error: null };
      },
    } as unknown as SupabaseClient;
    const backend = supabaseSchoolDataBackend(fake);
    await backend.logAccess('report_view', 'c1');
    const log = await backend.accessLog();
    expect(log).toEqual([{ at: '2027-06-20T08:00:00Z', action: 'class_end', classId: 'c1', detail: { students: 3 }, isMe: true, role: 'director', who: 'AB12' }]);
    expect(await backend.endClass('c1')).toEqual({ students: 3, deleted_accounts: 2, kept_family_accounts: 1, at: '2027-06-20T08:00:00Z' });
    expect(calls.map((c) => c[0])).toEqual(['log_adult_access', 'my_access_log', 'end_class']);
    expect(calls[0]?.[1]).toEqual({ p_action: 'report_view', p_class: 'c1' });
  });
});
