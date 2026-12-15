import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseClient } from '../src/supabase';

describe('cliente de Supabase', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sin variables no revienta: devuelve null', () => {
    expect(createSupabaseClient(undefined, undefined)).toBeNull();
    expect(createSupabaseClient('https://x.supabase.co', '')).toBeNull();
  });

  it('una URL inválida no revienta: devuelve null', () => {
    expect(createSupabaseClient('no es una url', 'clave')).toBeNull();
  });

  it('con variables válidas crea el cliente', () => {
    expect(createSupabaseClient('https://x.supabase.co', 'clave-publica')).not.toBeNull();
  });

  it('el segundo de una pareja de clase (#274) guarda su sesión solo en memoria', async () => {
    const touched: string[] = [];
    const spy = (name: string) => ({ getItem: () => (touched.push(name), null), setItem: () => void touched.push(name), removeItem: () => void touched.push(name), key: () => null, length: 0, clear: () => undefined });
    vi.stubGlobal('localStorage', spy('localStorage'));
    vi.stubGlobal('sessionStorage', spy('sessionStorage'));
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('sin red')));
    const token = ['eyJhbGciOiJIUzI1NiJ9', btoa(JSON.stringify({ sub: 'kid-leo', exp: Math.floor(Date.now() / 1000) + 3600, aud: 'authenticated' })).replace(/=+$/, ''), 'firma'].join('.');
    const client = createSupabaseClient('https://x.supabase.co', 'clave-publica', 'pair');
    expect(client).not.toBeNull();
    // Sin red, setSession falla al pedir el usuario; lo que importa es que no escriba en ningún almacén del navegador.
    await client?.auth.setSession({ access_token: token, refresh_token: 'sin-refresco' }).catch(() => undefined);
    await client?.auth.signOut({ scope: 'local' }).catch(() => undefined);
    expect(touched).toEqual([]);
  });
});
