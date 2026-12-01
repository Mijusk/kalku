import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SKILL_IDS } from '@kalku/exercises';
import { describe, expect, it } from 'vitest';

const MIGRATIONS = join(__dirname, '../../../supabase/migrations');

/**
 * Las habilidades que acepta la última migración que toca una lista de
 * habilidades: `marker` reconoce la migración y `start` es donde empieza la
 * lista (`skill in (` o `session_skill in (`).
 */
function dbSkills(marker: RegExp, table: string, start: string): string[] {
  const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort();
  let last = '';
  for (const file of files) {
    const sql = readFileSync(join(MIGRATIONS, file), 'utf8');
    if (marker.test(sql)) last = sql;
  }
  const block = last.slice(last.indexOf(table));
  const from = block.indexOf(start);
  const list = block.slice(from, block.indexOf(')', from));
  return [...list.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1] ?? '');
}

describe('base de datos', () => {
  it('acepta todas las habilidades del currículo (si no, una habilidad nueva no se podría guardar)', () => {
    expect(dbSkills(/progress_skill_check|create table public\.progress/, 'public.progress', 'skill in (').sort()).toEqual([...SKILL_IDS].sort());
    expect(dbSkills(/answers_skill_check|create table public\.answers/, 'public.answers', 'skill in (').sort()).toEqual([...SKILL_IDS].sort());
  });

  it('el rato de clase del docente acepta todas las habilidades', () => {
    expect(dbSkills(/session_skill in \(/, 'public.classes', 'session_skill in (').sort()).toEqual([...SKILL_IDS].sort());
  });
});
