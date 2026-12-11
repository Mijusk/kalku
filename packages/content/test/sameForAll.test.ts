import { describe, expect, it } from 'vitest';
import { castleProgress, castlesSoFar, duelKit, SCENES, SCENES_OLDER, singlesOut, stepIndex, upgradeOfCastle, upgradesWon, withCastlesSoFar, BASE_KIT } from '../src/index.js';

describe('lo que abre el docente se ve igual para todos (#261)', () => {
  it('la regla pilla las frases que señalan', () => {
    for (const t of [
      'Abierto por tu maestra',
      'Este camino te lo ha abierto tu profe',
      'Obert pel teu mestre',
      'Tienes 3 castillos pendientes',
      'Tens 2 castells pendents',
      'Te has saltado el castillo',
      'Vas atrasado',
    ]) {
      expect(singlesOut(t), t).toBe(true);
    }
    for (const t of ['¡Atajo abierto!', 'Drecera oberta!', 'Borradores pendientes de revisión legal', '¡Tecla ha abierto un camino!']) expect(singlesOut(t), t).toBe(false);
  });

  it('ningún diálogo de la historia (Brote y Aventura, es y ca) señala al que va por detrás', () => {
    for (const scenes of [SCENES, SCENES_OLDER]) {
      for (const [id, lines] of Object.entries(scenes)) {
        for (const line of lines) {
          for (const text of [line.text.es, line.text.ca]) expect(singlesOut(text), `${id}: ${text}`).toBe(false);
        }
      }
    }
  });

  it('quien se salta un castillo recibe su mejora básica: no llega peor armado', () => {
    const past = { region: 'pradera-uno', step: stepIndex('tecla-trufa', 'pradera-uno'), count: 0, crystals: [] };
    expect(castlesSoFar(past)).toEqual(['castillo-sumas']);
    const castles = withCastlesSoFar({}, past);
    expect(castleProgress(castles, 'castillo-sumas').won).toBe(true);
    const upgrade = upgradeOfCastle('castillo-sumas');
    expect(upgrade).toBeDefined();
    expect(upgradesWon(castles).map((u) => u.id)).toEqual([upgrade?.id]);
    // El mismo kit que quien le ganó al Guardián.
    expect(duelKit(castles)).toEqual(duelKit({ 'castillo-sumas': { keys: [], won: true } }));
    expect(duelKit(castles)).not.toEqual(BASE_KIT);
  });
});
