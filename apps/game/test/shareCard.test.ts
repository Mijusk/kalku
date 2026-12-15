import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Vista previa al compartir el enlace: lo que necesitan WhatsApp, Telegram y compañía. */
const root = join(__dirname, '..');
const read = (file: string): string => readFileSync(join(root, file), 'utf8');
const meta = (html: string, key: string): string | undefined =>
  new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(html)?.[1];

describe('miniatura al compartir', () => {
  it('es un PNG de 1200×630 que pesa menos de 300 KB', () => {
    const file = join(root, 'public', 'miniatura.png');
    const png = readFileSync(file);
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
    expect(statSync(file).size).toBeLessThan(300 * 1024);
  });

  for (const page of ['index.html', 'docentes.html']) {
    it(`${page} lleva título, descripción e imagen con dirección absoluta`, () => {
      const html = read(page);
      for (const key of ['og:title', 'og:description', 'og:type', 'og:url', 'twitter:card', 'description']) {
        expect(meta(html, key), key).toBeTruthy();
      }
      expect(meta(html, 'og:image')).toBe('%KALKU_URL%/miniatura.png');
      expect(meta(html, 'og:image:width')).toBe('1200');
      expect(meta(html, 'og:image:height')).toBe('630');
      expect(meta(html, 'twitter:card')).toBe('summary_large_image');
    });
  }
});
