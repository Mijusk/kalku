import { describe, expect, it } from 'vitest';
import { ANIMAL_PX, EMPTY, OUTLINE, SECRET_ANIMAL_IDS, drawGadget, drawPortrait, drawSecretAnimal, drawUniMood, hasGadgetArt, isSecretAnimalId } from '../src/index.js';

const key = (px: Int32Array): string => [...px].join(',');

describe('animales secretos y caras de Uni (sin emojis)', () => {
  it('seis animales de 16 × 16 con contorno', () => {
    expect(SECRET_ANIMAL_IDS).toEqual(['fox', 'owl', 'frog', 'whale', 'hedgehog', 'turtle']);
    for (const id of SECRET_ANIMAL_IDS) {
      const g = drawSecretAnimal(id);
      expect([g.width, g.height], id).toEqual([ANIMAL_PX, ANIMAL_PX]);
      expect([...g.px].includes(OUTLINE), id).toBe(true);
    }
    expect(isSecretAnimalId('whale')).toBe(true);
    expect(isSecretAnimalId('dog')).toBe(false);
  });

  it('cada animal tiene un color dominante distinto, para reconocerlo sin leer', () => {
    const dominant = SECRET_ANIMAL_IDS.map((id) => {
      const count = new Map<number, number>();
      for (const c of drawSecretAnimal(id).px) if (c !== EMPTY && c !== OUTLINE) count.set(c, (count.get(c) ?? 0) + 1);
      return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    });
    expect(new Set(dominant).size).toBe(SECRET_ANIMAL_IDS.length);
  });

  it('Uni tiene tres caras distintas y la de siempre no cambia', () => {
    const faces = (['happy', 'ok', 'sad'] as const).map((m) => key(drawUniMood(m).px));
    expect(new Set([...faces, key(drawPortrait('uni').px)]).size).toBe(4);
  });

  it('el catalejo ya tiene dibujo', () => {
    expect(hasGadgetArt('catalejo')).toBe(true);
    expect(drawGadget('catalejo').width).toBe(12);
  });
});
