import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Cabeceras de Cloudflare Pages (issue #153): las que pide el ENS para la web. */
const text = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');

/** Las cabeceras de una ruta del fichero `_headers`. */
function headersFor(route: string): Map<string, string> {
  const out = new Map<string, string>();
  let inRoute = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('#') || line.trim() === '') continue;
    if (!line.startsWith(' ')) {
      inRoute = line.trim() === route;
      continue;
    }
    if (!inRoute) continue;
    const i = line.indexOf(':');
    out.set(line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim());
  }
  return out;
}

describe('cabeceras de seguridad', () => {
  const all = headersFor('/*');

  it('todas las rutas llevan las cabeceras básicas', () => {
    for (const name of [
      'content-security-policy',
      'strict-transport-security',
      'x-content-type-options',
      'x-frame-options',
      'referrer-policy',
      'permissions-policy',
    ]) {
      expect(all.has(name), name).toBe(true);
    }
    expect(all.get('x-content-type-options')).toBe('nosniff');
    expect(all.get('strict-transport-security')).toMatch(/max-age=\d{8,}/);
  });

  it('la CSP no deja cargar scripts de terceros ni en línea', () => {
    const csp = all.get('content-security-policy') ?? '';
    const directives = new Map(
      csp.split(';').map((d) => {
        const [name = '', ...values] = d.trim().split(/\s+/);
        return [name, values] as const;
      }),
    );
    expect(directives.get('default-src')).toEqual(["'self'"]);
    expect(directives.get('script-src')).toEqual(["'self'"]);
    expect(directives.get('object-src')).toEqual(["'none'"]);
    expect(directives.get('frame-ancestors')).toEqual(["'none'"]);
    // Solo se habla con el propio dominio y con Supabase.
    for (const src of directives.get('connect-src') ?? []) {
      expect(src === "'self'" || /^(https|wss):\/\/\*\.supabase\.co$/.test(src), src).toBe(true);
    }
  });

  it('sin cámara, micrófono ni ubicación', () => {
    const policy = all.get('permissions-policy') ?? '';
    for (const feature of ['camera', 'microphone', 'geolocation']) {
      expect(policy).toContain(`${feature}=()`);
    }
  });
});
