import { badgeFor, footprints, type MateLook } from '@kalku/online';
import { bestGear, castleProgress, CASTLES, getGadget, growthOf, growthStage, isBigGadget, OUTFIT_LAYERS, parseOutfit, piecesForLayer, randomOutfit, GEAR, CREATURES, BIG_GADGETS, type Outfit } from '@kalku/content';
import type { Rng } from '@kalku/exercises';
import type { PlayerProgress } from '../progress';

/**
 * Lo que los compañeros ven de mí: atuendo, bambas, criatura, artilugio e
 * insignia de aventurero. Nada de mates: ni curso, ni nivel, ni aciertos.
 */
export function myLook(p: PlayerProgress): MateLook {
  const won = CASTLES.filter((c) => castleProgress(p.castles, c.id).won).length;
  const shoes = bestGear(p.gear, 'shoes')?.id;
  const gadget = p.backpack.big.at(-1);
  return {
    outfit: { ...p.outfit },
    badge: badgeFor(footprints(won)),
    ...(shoes ? { shoes } : {}),
    ...(gadget ? { gadget } : {}),
    ...(p.companion ? { companion: { id: p.companion.id, stage: growthStage(growthOf(p.collection, p.companion.id)), ...(p.companion.shiny ? { shiny: true } : {}) } } : {}),
  };
}

/** El atuendo de un compañero, comprobado: una pieza que este aparato no conoce sale como la del principio. */
export const mateOutfit = (look: MateLook): Outfit => parseOutfit(look.outfit);

/** Una clave por aspecto: dos compañeros iguales comparten dibujo. */
export function lookKey(look: MateLook): string {
  const o = mateOutfit(look);
  return `mate-${[...OUTFIT_LAYERS.map((l) => o[l]), o.hairColor ?? '', o.favColor ?? '', look.shoes ?? ''].join('|')}`;
}

/** Un compañero inventado para la clase simulada: vestido al azar, con cosas de las que se consiguen jugando. */
export function randomLook(rng: Rng): MateLook {
  const outfit: Outfit = {
    ...randomOutfit(rng),
    ...(rng.chance(0.45) ? { hat: rng.pick(piecesForLayer('hat')).id } : {}),
    ...(rng.chance(0.45) ? { back: rng.pick(piecesForLayer('back')).id } : {}),
    ...(rng.chance(0.3) ? { clothes: rng.pick(piecesForLayer('clothes')).id } : {}),
  };
  const wild = CREATURES.filter((c) => c.guest === undefined && c.visitor !== true);
  const badge = rng.pick([0, 1, 1, 2, 2, 2, 3, 3, 4, 5]);
  return {
    outfit: { ...outfit },
    badge,
    ...(rng.chance(0.4) ? { shoes: rng.pick(GEAR.filter((g) => g.track === 'shoes')).id } : {}),
    ...(rng.chance(0.6) ? { gadget: rng.pick(BIG_GADGETS).id } : {}),
    ...(rng.chance(0.5) ? { companion: { id: rng.pick(wild).id, stage: rng.pick([1, 1, 2, 3] as const) } } : {}),
  };
}

/** El artilugio de la ficha, si este aparato lo conoce. */
export function lookGadget(look: MateLook) {
  const g = look.gadget === undefined ? undefined : getGadget(look.gadget);
  return g && isBigGadget(g) ? g : undefined;
}
