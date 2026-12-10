import { describe, expect, it } from 'vitest';
import { drawScholarCard, drawScholarObject, drawScholarPortrait, EMPTY, hex, SCHOLAR_ART, SCHOLAR_CARD, SCHOLAR_IDS, SCHOLAR_PX, validateScholarArt } from '../src/index.js';

describe('dibujos de las sabias y sabios', () => {
  it('los datos son válidos', () => {
    expect(validateScholarArt()).toEqual([]);
  });

  it('cada retrato y cada objeto pinta algo, con contorno oscuro', () => {
    for (const id of SCHOLAR_IDS) {
      for (const g of [drawScholarPortrait(id), drawScholarObject(id)]) {
        expect(g.width, id).toBe(SCHOLAR_PX);
        const painted = Array.from(g.px).filter((c) => c !== EMPTY);
        expect(painted.length, id).toBeGreaterThan(40);
        expect(painted.includes(0x1b2a1f), id).toBe(true);
      }
    }
  });

  it('todas tienen la misma cara que el resto de Kalku: dos ojos con brillo en las mismas filas, sin rasgos exagerados', () => {
    for (const id of SCHOLAR_IDS) {
      const rows = SCHOLAR_ART[id].portrait.rows;
      expect(rows[6], id).toContain('skksskks');
      expect(rows[7], id).toContain('skwsskws');
    }
  });

  it('el cromo mide 24×40; sin conocerla, sale en silueta y sin sus colores', () => {
    for (const id of SCHOLAR_IDS) {
      const met = drawScholarCard(id, true);
      const unknown = drawScholarCard(id, false);
      expect([met.width, met.height]).toEqual([SCHOLAR_CARD.width, SCHOLAR_CARD.height]);
      const skin = hex(SCHOLAR_ART[id].portrait.palette.s ?? '#000000');
      expect(Array.from(met.px).includes(skin), id).toBe(true);
      expect(Array.from(unknown.px).includes(skin), id).toBe(false);
    }
  });
});
