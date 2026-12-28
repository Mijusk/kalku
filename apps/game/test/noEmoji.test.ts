import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ICONS } from '@kalku/art';
import { ICON_MARK, ICON_WORDS, plainText, splitIconText } from '../src/iconText';
import { STRINGS } from '../src/i18n';

/**
 * Regla de Luis (14 dic 2026): nada de emojis ni emoticonos; todo icono es
 * pixel art dibujado por código (`drawIcon` en `@kalku/art`). Este test busca
 * símbolos pictográficos en el código del juego, comentarios incluidos.
 * Los signos de las cuentas (+ − × ÷ = < > → ←) no son símbolos de este tipo y se quedan.
 * Desde la tercera entrega (15 dic) es estricto: ni un solo símbolo, ningún fichero exento.
 */
const FORBIDDEN = /[\p{So}\p{Extended_Pictographic}]\u{FE0F}?|[\u{FE0F}\u{20E3}]/gu;
/** Permitidos: el hueco de la cuenta y las líneas de los separadores de comentarios. */
const ALLOWED = /[▢\u{2500}-\u{257F}]/u;

const ROOT = join(__dirname, '..', '..', '..');
const DIRS = ['apps/game/src', 'packages/content/src', 'packages/exercises/src', 'packages/art/src', 'packages/world/src', 'packages/online/src', 'supabase/functions'];
const EXT = /\.(ts|css|html)$/;


function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (EXT.test(name)) out.push(path);
  }
  return out;
}

function offending(text: string): { line: number; ch: string }[] {
  const out: { line: number; ch: string }[] = [];
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(FORBIDDEN)) if (!ALLOWED.test(m[0])) out.push({ line: i + 1, ch: m[0] });
  });
  return out;
}

describe('sin emojis en el juego', () => {
  const all = [...DIRS.flatMap((d) => files(join(ROOT, d))), ...readdirSync(join(ROOT, 'apps/game')).filter((n) => n.endsWith('.html')).map((n) => join(ROOT, 'apps/game', n))];
  const found = new Map<string, { line: number; ch: string }[]>();
  for (const f of all) {
    const hits = offending(readFileSync(f, 'utf8'));
    if (hits.length > 0) found.set(relative(ROOT, f), hits);
  }

  it('ningún fichero tiene emojis ni símbolos pictográficos (tampoco en comentarios)', () => {
    const hits = [...found].map(([f, list]) => `${f}: ${list.slice(0, 5).map((h) => `${h.line} ${h.ch}`).join(', ')}`);
    expect(hits, 'Usa un icono de @kalku/art (drawIcon / icon() / {icon:x}) o una palabra, nunca un emoji').toEqual([]);
  });

  it('la regla distingue emojis de signos de las cuentas', () => {
    expect(offending('♥ ⚡ 🛡️ ✓ ★ ●').length).toBe(6);
    expect(offending('3 + 4 − 1 × 2 ÷ 5 = 8 → ← < > ▢ ─── «hola» · …')).toEqual([]);
  });
});

describe('iconos dentro de una frase', () => {
  it('cada icono tiene su palabra para la voz, en es y ca', () => {
    for (const id of ICONS) {
      expect(ICON_WORDS[id].es.length, id).toBeGreaterThan(0);
      expect(ICON_WORDS[id].ca.length, id).toBeGreaterThan(0);
    }
  });

  it('parte el texto en trozos y lee la palabra', () => {
    expect(splitIconText('−1 {icon:heart} y {icon:nada}')).toEqual([{ text: '−1 ' }, { icon: 'heart' }, { text: ' y {icon:nada}' }]);
    expect(plainText('Te quedan 3 {icon:heart}', 'ca')).toBe('Te quedan 3 cor');
  });

  it('las marcas de los textos usan iconos que existen', () => {
    for (const [key, value] of Object.entries(STRINGS)) {
      for (const text of [value.es, value.ca]) for (const m of text.matchAll(ICON_MARK)) expect((ICONS as readonly string[]).includes(m[1] ?? ''), `${key}: ${m[0]}`).toBe(true);
    }
  });
});
