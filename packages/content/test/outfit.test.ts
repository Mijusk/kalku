import { describe, expect, it } from 'vitest';
import { drawCharacter, getPx } from '@kalku/art';
import {
  DEFAULT_OUTFIT,
  getPiece,
  liftPose,
  type Outfit,
  OUTFIT_LAYERS,
  OUTFIT_PIECES,
  outfitPieces,
  parseOutfit,
  piecesForLayer,
  setPiece,
  validateOutfitPieces,
  outfitArt,
  randomOutfit,
  setColor,
  STARTER_MODELS,
  starterPieces,
  HAIR_COLORS,
  FAV_COLORS,
} from '../src/index.js';
import { createRng } from '@kalku/exercises';

describe('piezas', () => {
  it('son válidas: ids únicos, capa válida, nombres es/ca y dibujos que caben', () => {
    expect(validateOutfitPieces()).toEqual([]);
  });
  it('al empezar (debate del 14 dic): 6 pieles, 9 peinados con el pañuelo, 6 ropas, 6 detalles y «nada» en espalda y sombrero', () => {
    const body = starterPieces('body');
    expect(body).toHaveLength(6);
    expect(new Set(body.map((p) => p.art.colors.s)).size).toBe(6);
    expect(starterPieces('hair')).toHaveLength(9);
    expect(starterPieces('clothes')).toHaveLength(6);
    expect(starterPieces('accessory')).toHaveLength(6);
    expect(starterPieces('accessory').some((p) => p.id === 'nada' && p.art.rows.length === 0)).toBe(true);
    expect(starterPieces('back').map((p) => p.id)).toEqual(['sin-capa']);
    expect(starterPieces('hat').map((p) => p.id)).toEqual(['sin-sombrero']);
  });
  it('cada peinado y cada prenda del principio tiene su propio dibujo (no solo otro color)', () => {
    for (const layer of ['hair', 'clothes'] as const) {
      const shapes = starterPieces(layer).map((p) => JSON.stringify([p.art.rows, p.behind?.rows ?? []]));
      expect(new Set(shapes).size).toBe(shapes.length);
    }
  });
  it('el cuerpo, el pelo y la piel nunca se compran: cada niño se ve como quiera desde el principio', () => {
    for (const layer of ['body', 'hair'] as const) expect(piecesForLayer(layer).every((p) => p.get === undefined)).toBe(true);
  });
  it('validateOutfitPieces avisa de ids repetidos', () => {
    const first = OUTFIT_PIECES[0];
    if (!first) throw new Error('sin piezas');
    expect(validateOutfitPieces([first, first]).length).toBeGreaterThan(0);
  });
});

describe('DEFAULT_OUTFIT', () => {
  it('tiene una pieza por capa, de esa capa, y el cuerpo es uno de los tonos', () => {
    const pieces = outfitPieces(DEFAULT_OUTFIT);
    expect(pieces.map((p) => p.layer)).toEqual([...OUTFIT_LAYERS]);
    expect(piecesForLayer('body').map((p) => p.id)).toContain(DEFAULT_OUTFIT.body);
  });
  it('se puede dibujar', () => {
    const g = drawCharacter(pieces(DEFAULT_OUTFIT), 0);
    expect(g.px.some((c) => c !== -1)).toBe(true);
  });
});

function pieces(o: typeof DEFAULT_OUTFIT) {
  return outfitPieces(o).map((p) => p.art);
}

describe('cambiar una pieza cambia el personaje', () => {
  it('otro tono de piel pinta la cara de otro color y deja la ropa igual', () => {
    const dark = setPiece(DEFAULT_OUTFIT, 'body', 'piel-4');
    const a = drawCharacter(pieces(DEFAULT_OUTFIT), 0);
    const b = drawCharacter(pieces(dark), 0);
    expect(getPx(a, 5, 5)).not.toBe(getPx(b, 5, 5));
    expect(getPx(a, 6, 9)).toBe(getPx(b, 6, 9)); // camiseta
  });
  it('las gafas añaden píxeles', () => {
    const a = drawCharacter(pieces(DEFAULT_OUTFIT), 0);
    const b = drawCharacter(pieces(setPiece(DEFAULT_OUTFIT, 'accessory', 'gafas')), 0);
    expect(b.px).not.toEqual(a.px);
  });
});

describe('setPiece', () => {
  it('no muta el atuendo que recibe', () => {
    const before = { ...DEFAULT_OUTFIT };
    const next = setPiece(DEFAULT_OUTFIT, 'hair', 'pelo-largo');
    expect(DEFAULT_OUTFIT).toEqual(before);
    expect(next.hair).toBe('pelo-largo');
  });
  it('rechaza una pieza de otra capa o que no existe', () => {
    expect(() => setPiece(DEFAULT_OUTFIT, 'hair', 'gafas')).toThrow(RangeError);
    expect(() => setPiece(DEFAULT_OUTFIT, 'hair', 'inventada')).toThrow(RangeError);
  });
});

describe('parseOutfit', () => {
  it('acepta un atuendo válido', () => {
    const o = setPiece(setPiece(DEFAULT_OUTFIT, 'hair', 'pelo-pinchos'), 'accessory', 'gafas');
    expect(parseOutfit(JSON.parse(JSON.stringify(o)))).toEqual(o);
  });
  it('sustituye ids inventados y piezas de otra capa por la pieza por defecto', () => {
    expect(parseOutfit({ ...DEFAULT_OUTFIT, hair: 'inventado', clothes: 'gafas' })).toEqual(DEFAULT_OUTFIT);
  });
  it('datos corruptos dan el atuendo por defecto', () => {
    for (const raw of [undefined, null, 5, 'x', [], { body: 3, hair: null }]) expect(parseOutfit(raw)).toEqual(DEFAULT_OUTFIT);
  });
});

describe('liftPose (levantar un objeto)', () => {
  const lifted = (outfit: Outfit) => drawCharacter(liftPose(outfit), 0);
  const skinOf = (id: string): number => getPiece(id)?.art.colors.s ?? -1;

  it('los brazos suben por encima de la cabeza, con el tono de piel del niño', () => {
    for (const body of ['piel-1', 'piel-4']) {
      const g = lifted(setPiece(DEFAULT_OUTFIT, 'body', body));
      expect(getPx(g, 1, 2)).toBe(skinOf(body));
      expect(getPx(g, 14, 2)).toBe(skinOf(body));
    }
  });

  it('ya no hay brazos a los lados del cuerpo', () => {
    const standing = drawCharacter(outfitPieces(DEFAULT_OUTFIT).map((p) => p.art), 0);
    const g = lifted(DEFAULT_OUTFIT);
    expect(getPx(standing, 2, 10)).not.toBe(-1);
    expect(getPx(g, 2, 10)).toBe(-1);
    expect(getPx(g, 13, 10)).toBe(-1);
  });

  it('lleva puesto lo mismo: la ropa y el sombrero no cambian', () => {
    const outfit = DEFAULT_OUTFIT;
    const standing = drawCharacter(outfitPieces(outfit).map((p) => p.art), 0);
    const g = lifted(outfit);
    // La cara y la camiseta (columnas del centro) son iguales.
    for (let y = 0; y < 16; y++) for (let x = 5; x <= 10; x++) expect(getPx(g, x, y)).toBe(getPx(standing, x, y));
  });
});

describe('creador de personaje: colores, modelos y «¡Sorpréndeme!» (14 dic)', () => {
  const draw = (o: Outfit) => drawCharacter(outfitArt(o), 0);
  const base: Outfit = { ...DEFAULT_OUTFIT, hair: 'pelo-largo', clothes: 'ropa-vestido', accessory: 'pinza-flor' };

  it('el color de pelo pinta el pelo y el color favorito, la ropa', () => {
    const a = draw(base);
    const rubio = draw(setColor(base, 'hairColor', 'rubio'));
    const rosa = draw(setColor(base, 'favColor', 'rosa'));
    expect(rubio.px).not.toEqual(a.px);
    expect(rosa.px).not.toEqual(a.px);
    expect(rubio.px).toContain(Number.parseInt('e0b04a', 16));
    expect(rosa.px).toContain(Number.parseInt('ff6fa8', 16));
  });
  it('sin colores elegidos, cada pieza conserva el suyo (los guardados de antes se ven igual)', () => {
    expect(outfitArt(DEFAULT_OUTFIT)).toEqual(outfitPieces(DEFAULT_OUTFIT).map((p) => p.art));
  });
  it('la melena cae por detrás del cuerpo: asoma por los lados de los hombros', () => {
    const g = draw(setPiece(DEFAULT_OUTFIT, 'hair', 'pelo-largo'));
    const plain = draw(DEFAULT_OUTFIT);
    expect(getPx(g, 1, 8)).not.toBe(getPx(plain, 1, 8));
  });
  it('con pañuelo no salen la diadema ni la pinza', () => {
    const scarf = setPiece(base, 'hair', 'panuelo');
    expect(draw(scarf).px).toEqual(draw(setPiece(scarf, 'accessory', 'nada')).px);
  });
  it('setColor rechaza colores que no existen y no muta', () => {
    const before = { ...base };
    expect(() => setColor(base, 'hairColor', 'verde-moco')).toThrow(RangeError);
    setColor(base, 'favColor', 'rojo');
    expect(base).toEqual(before);
  });
  it('parseOutfit guarda los colores válidos y quita los inventados', () => {
    expect(parseOutfit({ ...base, hairColor: 'plata', favColor: 'morado' })).toEqual({ ...base, hairColor: 'plata', favColor: 'morado' });
    expect(parseOutfit({ ...base, hairColor: 'x', favColor: 3 })).toEqual(base);
  });
  it('los modelos usan solo piezas del principio, sin el pañuelo, y la mitad lleva pelo largo, coletas o falda', () => {
    expect(STARTER_MODELS).toHaveLength(6);
    for (const m of STARTER_MODELS) {
      for (const layer of OUTFIT_LAYERS) expect(getPiece(m[layer])?.get).toBeUndefined();
      expect(m.hair).not.toBe('panuelo');
      expect(() => outfitArt(m)).not.toThrow();
    }
    const long = STARTER_MODELS.filter((m) => ['pelo-largo', 'pelo-dos-coletas', 'pelo-trenzas', 'pelo-coleta', 'pelo-mono'].includes(m.hair) || ['ropa-vestido', 'ropa-falda'].includes(m.clothes));
    expect(long.length).toBeGreaterThanOrEqual(3);
  });
  it('«¡Sorpréndeme!» da solo piezas del principio, nunca el pañuelo, y conserva capa y sombrero', () => {
    const rng = createRng(42);
    const worn = { ...DEFAULT_OUTFIT, back: 'capa-roja', hat: 'gorra-azul' };
    const hairs = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const o = randomOutfit(rng, worn);
      hairs.add(o.hair);
      expect(o.hair).not.toBe('panuelo');
      expect(o.back).toBe('capa-roja');
      expect(o.hat).toBe('gorra-azul');
      for (const layer of ['body', 'hair', 'clothes', 'accessory'] as const) expect(getPiece(o[layer])?.get).toBeUndefined();
      expect(HAIR_COLORS.some((c) => c.id === o.hairColor)).toBe(true);
      expect(FAV_COLORS.some((c) => c.id === o.favColor)).toBe(true);
    }
    expect(hairs.size).toBe(8);
  });
});
