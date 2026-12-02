import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { supabaseTeacherBackend, teacherProviders } from '../src/teacher';

describe('docentes: entrar con Google o Microsoft (#159)', () => {
  it('apagado si no se configura, y solo acepta los dos proveedores', () => {
    expect(teacherProviders(undefined)).toEqual([]);
    expect(teacherProviders('')).toEqual([]);
    expect(teacherProviders(' Microsoft , google,github')).toEqual(['google', 'microsoft']);
  });

  it('Microsoft va como «azure» y pide el correo; vuelve a la misma página', async () => {
    const calls: unknown[] = [];
    const fake = { auth: { signInWithOAuth: async (o: unknown) => (calls.push(o), { data: {}, error: null }) } } as unknown as SupabaseClient;
    const backend = supabaseTeacherBackend(fake);
    await backend.signInWithProvider?.('microsoft', 'https://kalku.test/docentes');
    await backend.signInWithProvider?.('google', 'https://kalku.test/docentes');
    expect(calls).toEqual([
      { provider: 'azure', options: { redirectTo: 'https://kalku.test/docentes', scopes: 'email' } },
      { provider: 'google', options: { redirectTo: 'https://kalku.test/docentes', scopes: undefined } },
    ]);
  });
});
