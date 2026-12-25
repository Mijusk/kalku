import { sceneLines } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { describe, expect, it } from 'vitest';
import { tr } from '../src/i18n';

/**
 * En el primer combate, Uni nombra la carta por lo que pone en su etiqueta. Si
 * se cambia una de las dos, el niño busca una carta que se llama de otra forma.
 */
describe('la carta «Fuerte» de la que habla Uni', () => {
  const said = (id: 'first-battle-hit' | 'first-battle-hit-strong', locale: Locale): string =>
    sceneLines(id, 'older').map((l) => l.text[locale]).join(' ');

  it('se llama igual que la etiqueta de la carta, en los dos idiomas', () => {
    for (const locale of ['es', 'ca'] as const) expect(said('first-battle-hit-strong', locale)).toContain(`«${tr('cardStrong', locale)}»`);
  });

  it('sin una en pantalla, no la nombra', () => {
    for (const locale of ['es', 'ca'] as const) expect(said('first-battle-hit', locale)).not.toContain(tr('cardStrong', locale));
  });
});
