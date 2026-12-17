import { CHARACTER_LAYERS, hex, OUTLINE, validatePiece, type CharacterLayer, type PieceArt } from '@kalku/art';
import type { Rng, SkillId } from '@kalku/exercises';

/** Las capas del personaje, de abajo a arriba. */
export const OUTFIT_LAYERS = CHARACTER_LAYERS;
export type OutfitLayer = CharacterLayer;

/**
 * Una pieza del personaje, como datos: su capa, su nombre en los dos idiomas
 * y su dibujo como texto. Añadir una pieza es añadir una entrada a `PIECES`;
 * no toca lógica.
 */
export interface OutfitPiece {
  readonly id: string;
  readonly layer: OutfitLayer;
  readonly name: { readonly es: string; readonly ca: string };
  readonly art: PieceArt;
  /** Cómo se consigue (sin campo: se tiene desde el principio). Ver `wardrobe.ts`. */
  readonly get?: PieceSource;
  /** Parte que va detrás del cuerpo (la melena que cae por la espalda, el pañuelo sobre los hombros). */
  readonly behind?: PieceArt;
  /** Las letras `r` (y `R`, más oscura) se pintan del color favorito del atuendo, si lo tiene. */
  readonly paint?: boolean;
  /** Tapa todo el pelo (el pañuelo): no se le ponen encima las piezas `onHair`. */
  readonly covers?: boolean;
  /** Va sobre el pelo (diadema, pinza): no sale con un peinado que lo tapa todo. */
  readonly onHair?: boolean;
  /** No sale en los modelos rápidos ni en «¡Sorpréndeme!» (el pañuelo: lo elige quien lo lleva). */
  readonly noRandom?: boolean;
}

/**
 * De dónde sale una pieza. Todas son solo estética: ninguna cambia el combate.
 * - `shop`: se compra con Cifras en la tienda del pueblo; con `minLevel` o `gem`,
 *   solo cuando se cumple (las Cifras se ganan aprendiendo, nunca con dinero).
 * - `treasure`: está en el cofre de una zona (id del tesoro de `zones.ts`).
 * - `level`: se gana al llegar a ese nivel.
 * - `gem`: se gana con la gema de dominio de esa habilidad.
 * - `gift`: sale en el cofre sorpresa del día, en el orden de la lista.
 * - `sparks`: la abuela Tecla la cambia por chispitas perdidas (`sparks.ts`).
 * - `brinco`: la regala Brinco al alcanzarle, en el orden de la lista (`brinco.ts`, #180).
 * - `merchant`: la vende Bartola, la viajera, los días que viene (`merchant.ts`, #180).
 */
export type PieceSource =
  | { readonly kind: 'shop'; readonly price: number; readonly minLevel?: number; readonly gem?: SkillId }
  | { readonly kind: 'treasure'; readonly treasure: string }
  | { readonly kind: 'level'; readonly level: number }
  | { readonly kind: 'gem'; readonly gem: SkillId }
  | { readonly kind: 'gift' }
  | { readonly kind: 'sparks'; readonly price: number }
  | { readonly kind: 'merchant'; readonly price: number }
  | { readonly kind: 'brinco' }
  | { readonly kind: 'tower' };

/**
 * Qué pieza lleva el personaje en cada capa (por id) y, si los ha elegido,
 * el color del pelo y el color favorito (ids de `HAIR_COLORS` y `FAV_COLORS`).
 * Sin color, cada pieza conserva el suyo (así los guardados de antes se ven igual).
 */
export type Outfit = Readonly<Record<OutfitLayer, string>> & {
  readonly hairColor?: string;
  readonly favColor?: string;
};

/** Un color con nombre para el creador de personaje. */
export interface NamedColor {
  readonly id: string;
  readonly name: { readonly es: string; readonly ca: string };
  readonly hex: string;
}

/** Colores de pelo naturales, para todo el mundo desde el principio (debate del 14 dic). Los de cuento se ganan. */
export const HAIR_COLORS: readonly NamedColor[] = [
  { id: 'negro', name: { es: 'Negro', ca: 'Negre' }, hex: '#2b2220' },
  { id: 'castano-oscuro', name: { es: 'Castaño oscuro', ca: 'Castany fosc' }, hex: '#4a2c1c' },
  { id: 'castano', name: { es: 'Castaño', ca: 'Castany' }, hex: '#7a4a2a' },
  { id: 'pelirrojo', name: { es: 'Pelirrojo', ca: 'Pèl-roig' }, hex: '#c4562a' },
  { id: 'rubio', name: { es: 'Rubio', ca: 'Ros' }, hex: '#e0b04a' },
  { id: 'plata', name: { es: 'Plateado', ca: 'Platejat' }, hex: '#c9ced8' },
];

/** Color favorito: pinta la ropa, el pañuelo y algunos detalles. Rosa y morado, para todos. */
export const FAV_COLORS: readonly NamedColor[] = [
  { id: 'rojo', name: { es: 'Rojo', ca: 'Vermell' }, hex: '#d9534f' },
  { id: 'naranja', name: { es: 'Naranja', ca: 'Taronja' }, hex: '#f0954a' },
  { id: 'amarillo', name: { es: 'Amarillo', ca: 'Groc' }, hex: '#f2c14e' },
  { id: 'verde', name: { es: 'Verde', ca: 'Verd' }, hex: '#4f9d3e' },
  { id: 'turquesa', name: { es: 'Turquesa', ca: 'Turquesa' }, hex: '#2fa39a' },
  { id: 'azul', name: { es: 'Azul', ca: 'Blau' }, hex: '#3b6fb6' },
  { id: 'morado', name: { es: 'Morado', ca: 'Lila' }, hex: '#7d4bb3' },
  { id: 'rosa', name: { es: 'Rosa', ca: 'Rosa' }, hex: '#ff6fa8' },
];

/** Un tono más oscuro del mismo color (sombra del pelo, pliegues de la ropa). */
function shade(color: number, f = 0.72): number {
  const r = Math.round(((color >> 16) & 255) * f);
  const g = Math.round(((color >> 8) & 255) * f);
  const b = Math.round((color & 255) * f);
  return (r << 16) | (g << 8) | b;
}


/** Cuerpo: cabeza, cara, brazos y piernas. Solo cambia el tono de piel. */
const BODY_ROWS = [
  '................',
  '....kkkkkkkk....',
  '...kssssssssk...',
  '...kssssssssk...',
  '...ksessssesk...',
  '...kssssssssk...',
  '....kssssssk....',
  '.....kkkkkk.....',
  '...kssssssssk...',
  '..kssssssssssk..',
  '..kssssssssssk..',
  '..kssssssssssk..',
  '....kssk.kssk...',
  '....kssk.kssk...',
  '....kssk.kssk...',
  '....kkkk.kkkk...',
];

const skin = (id: string, es: string, ca: string, color: string): OutfitPiece => ({
  id,
  layer: 'body',
  name: { es, ca },
  art: { rows: BODY_ROWS, colors: { k: OUTLINE, e: OUTLINE, s: hex(color) } },
});

const HAIR_TOP = ['....kkkkkkkk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '....hhhhhhhh....'];

const hair = (id: string, es: string, ca: string, color: string, rows: readonly string[], behind?: readonly string[]): OutfitPiece => {
  const colors = { k: OUTLINE, h: hex(color), H: shade(hex(color)) };
  return {
    id,
    layer: 'hair',
    name: { es, ca },
    art: { rows, colors },
    ...(behind ? { behind: { rows: [...Array<string>(8).fill(BLANK), ...behind], colors } } : {}),
  };
};

const BLANK = '................';

/** Color del contorno en hexadecimal, para las piezas que lo usan como color propio. */
const OUTLINE_HEX = '#1b1b24';

/** Convierte `{ letra: '#rrggbb' }` en colores de pieza; `k` es siempre el contorno. */
function colorsOf(colors: Readonly<Record<string, string>>): Record<string, number> {
  const out: Record<string, number> = { k: OUTLINE };
  for (const [ch, c] of Object.entries(colors)) out[ch] = c === OUTLINE_HEX ? OUTLINE : hex(c);
  return out;
}

type Colors = Readonly<Record<string, string>>;

const piece = (layer: OutfitLayer) => (id: string, es: string, ca: string, colors: Colors, rows: readonly string[], get?: PieceSource, paint?: boolean): OutfitPiece => {
  const c = colorsOf(colors);
  return {
    id,
    layer,
    name: { es, ca },
    art: { rows, colors: paint && c.r !== undefined ? { ...c, R: shade(c.r) } : c },
    ...(get ? { get } : {}),
    ...(paint ? { paint: true } : {}),
  };
};
const hat = piece('hat');
const accessory = piece('accessory');
/** Ropa: las 8 primeras filas (la cabeza) van vacías. */
const clothes = (id: string, es: string, ca: string, colors: Colors, rows: readonly string[], get?: PieceSource, paint?: boolean): OutfitPiece =>
  piece('clothes')(id, es, ca, colors, [...Array<string>(8).fill(BLANK), ...rows], get, paint);

/**
 * Capa: va detrás del cuerpo y asoma por los hombros, los lados y entre las
 * piernas. Con `sparkle`, lleva unos puntitos de ese color.
 */
function cape(id: string, es: string, ca: string, color: string, get: PieceSource, sparkle?: string): OutfitPiece {
  const rows = [
    ...Array<string>(6).fill(BLANK),
    // Estrecha arriba y con vuelo abajo (15 dic): sola, en «¡Has conseguido!» o en el armario, se lee como capa y no como un bloque.
    '....kkkkkkkk....',
    '...kcccccccck...',
    sparkle ? '...ksccccccck...' : '...kcccccccck...',
    '...kcccccccck...',
    '..kcccccccccck..',
    '..kcccccccccck..',
    sparkle ? '.kcccccccccccsk.' : '.kcccccccccccck.',
    sparkle ? '.kccccccsccccck.' : '.kcccccccccccck.',
    '.kcccccccccccck.',
    '.kkkkkkkkkkkkkk.',
  ];
  return piece('back')(id, es, ca, sparkle ? { c: color, s: sparkle } : { c: color }, rows, get);
}

const PIECES: readonly OutfitPiece[] = [
  skin('piel-0', 'Piel muy clara', 'Pell molt clara', '#fde7d6'),
  skin('piel-1', 'Piel clara', 'Pell clara', '#f8d9bd'),
  skin('piel-2', 'Piel media', 'Pell mitjana', '#e8b48a'),
  skin('piel-3', 'Piel morena', 'Pell morena', '#b9825a'),
  skin('piel-4', 'Piel oscura', 'Pell fosca', '#7a4b30'),
  skin('piel-5', 'Piel muy oscura', 'Pell molt fosca', '#5c3a26'),

  // Peinados (debate del 14 dic): ocho siluetas distintas, para todo el mundo. `h` es el color del pelo y `H`, su sombra.
  hair('pelo-corto', 'Pelo corto', 'Cabell curt', '#6b3e26', HAIR_TOP),
  hair('pelo-largo', 'Melena', 'Melena', '#2b2220', [
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '..khhhhhhhhhhk..',
    '..khhhhhhhhhhk..',
    '..kh........hk..',
    '..kh........hk..',
    '..kH........Hk..',
    '..kH........Hk..',
  ], ['.kHHhhhhhhhhHHk.', '.kHHHHHHHHHHHHk.', '.kkkkkkkkkkkkkk.']),
  hair('pelo-coleta', 'Coleta', 'Cua', '#7a4a2a', [
    '....kkkkkkkk.kk.',
    '...khhhhhhhhkhhk',
    '...khhhhhhhhkhHk',
    '....hhhhhhhh.kHk',
    '.............khk',
    '.............kHk',
    '..............k.',
  ]),
  hair('pelo-dos-coletas', 'Dos coletas', 'Dues cues', '#c4562a', [
    '....kkkkkkkk....',
    '.kkkhhhhhhhhkkk.',
    'khhkhhhhhhhhkhhk',
    'khHkhhhhhhhhkHhk',
    '.kk..........kk.',
  ]),
  hair('pelo-trenzas', 'Trenzas', 'Trenes', '#2b2220', [
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '..khhhhhhhhhhk..',
    '..khhhhhhhhhhk..',
    '..kh........hk..',
    '..kH........Hk..',
    '..kh........hk..',
    '..kH........Hk..',
    '..kh........hk..',
    '..kH........Hk..',
    '..kk........kk..',
  ]),
  hair('pelo-mono', 'Moño', 'Monyo', '#4a2c1c', [
    '......khhk......',
    '...kkkhHHhkkk...',
    '...khhhhhhhhk...',
    '....hhhhhhhh....',
  ]),
  hair('pelo-rizos', 'Rizos', 'Rínxols', '#2b2220', [
    '...kk.kkkk.kk...',
    '..khhkhhhhkhhk..',
    '.khhhhhhhhhhhhk.',
    '.khhHhhhhhhHhhk.',
    '.khh........hhk.',
    '.kHh........hHk.',
    '..kk........kk..',
  ]),
  hair('pelo-pinchos', 'Pelo de punta', 'Cabell de punta', '#d99a2b', [
    '..k..k.kk.k..k..',
    '..khhhhhhhhhhk..',
    '...khhhhhhhhk...',
    '....hhhhhhhh....',
  ]),
  {
    id: 'panuelo',
    layer: 'hair',
    name: { es: 'Pañuelo', ca: 'Mocador' },
    paint: true,
    covers: true,
    noRandom: true,
    art: {
      rows: [
        '....kkkkkkkk....',
        '...krrrrrrrrk...',
        '..krrrrrrrrrrk..',
        '..krrrrrrrrrrk..',
        '..krr......rrk..',
        '..krr......rrk..',
        '..kRrr....rrRk..',
        '..kRRrrrrrrRRk..',
      ],
      colors: { k: OUTLINE, r: hex('#2fa39a'), R: shade(hex('#2fa39a')) },
    },
    behind: { rows: [...Array<string>(8).fill(BLANK), '.kRRRRRRRRRRRRk.', '.kkRRRRRRRRRRkk.', '..kk........kk..'], colors: { k: OUTLINE, R: shade(hex('#2fa39a')) } },
  },

  // Ropa del principio (seis formas); `r` se pinta del color favorito. Pantalón vaquero `j`, cinturón marrón.
  {
    id: 'ropa-roja',
    layer: 'clothes',
    name: { es: 'Camiseta y pantalón', ca: 'Samarreta i pantalons' },
    paint: true,
    art: {
      rows: [
        ...Array<string>(8).fill(BLANK),
        '....rrrrrrrr....',
        '...rrrrrrrrrr...',
        '....rrrrrrrr....',
        '....yyyyyyyy....',
        '.....jj...jj....',
        '.....jj...jj....',
        '.....jj...jj....',
      ],
      colors: { r: hex('#d9534f'), R: shade(hex('#d9534f')), y: hex('#8a5a33'), j: hex('#34507e') },
    },
  },
  clothes('ropa-vestido', 'Vestido', 'Vestit', { r: '#2fa39a', w: '#f6f1e3' }, [
    '....rrrrrrrr....',
    '...rrrrrrrrrr...',
    '....rrrrrrrr....',
    '...rrrrrrwrrr...',
    '..krrrrrrrrrrk..',
    '..kkkkkkkkkkkk..',
    BLANK,
  ], undefined, true),
  clothes('ropa-falda', 'Falda y leotardos', 'Faldilla i leotards', { r: '#7d4bb3', w: '#f6f1e3' }, [
    '....wwwwwwww....',
    '...wwwwwwwwww...',
    '....wwwwwwww....',
    '...krrrrrrrrk...',
    '..krRrrRrrRrrk..',
    '.....RR...RR....',
    '.....ww...ww....',
  ], undefined, true),
  clothes('ropa-peto', 'Peto', 'Pantalons de pitet', { r: '#4f9d3e', w: '#f6f1e3' }, [
    '....wrwwwwrw....',
    '...wwrrrrrrww...',
    '....wrrrrrrw....',
    '....rrrrrrrr....',
    '.....rr...rr....',
    '.....rr...rr....',
    '.....RR...RR....',
  ], undefined, true),
  clothes('ropa-sudadera', 'Sudadera', 'Dessuadora', { r: '#f0954a', j: '#34507e' }, [
    '...RrrrrrrrrR...',
    '...rrrrrrrrrr...',
    '...rrRRRRRRrr...',
    '...rrrrrrrrrr...',
    '.....jj...jj....',
    '.....jj...jj....',
    '.....jj...jj....',
  ], undefined, true),
  {
    id: 'ropa-verde',
    layer: 'clothes',
    name: { es: 'Túnica', ca: 'Túnica' },
    paint: true,
    art: {
      rows: [
        ...Array<string>(8).fill(BLANK),
        '....rrrrrrrr....',
        '...rrrrrrrrrr...',
        '....rrrrrrrr....',
        '....dddddddd....',
        '....rrrR.Rrr....',
        BLANK,
        BLANK,
      ],
      colors: { r: hex('#4f9d3e'), R: shade(hex('#4f9d3e')), d: hex('#6e4527') },
    },
  },

  // Detalles del principio.
  {
    id: 'nada',
    layer: 'accessory',
    name: { es: 'Nada', ca: 'Res' },
    art: { rows: [], colors: {} },
  },
  {
    id: 'gafas',
    layer: 'accessory',
    name: { es: 'Gafas', ca: 'Ulleres' },
    art: {
      rows: [...Array<string>(3).fill(BLANK), '....kkk..kkk....', '....cekkkcek....', '....kkk..kkk....'],
      colors: { k: OUTLINE, c: hex('#bfe6ff'), e: OUTLINE },
    },
  },
  accessory('pecas', 'Pecas', 'Pigues', { p: '#b5653c' }, [...Array<string>(5).fill(BLANK), '....p.p..p.p....']),
  { ...accessory('diadema', 'Diadema', 'Diadema', { r: '#ff6fa8' }, [BLANK, BLANK, '...kRrrrrrrRk...'], undefined, true), onHair: true },
  { ...accessory('pinza-flor', 'Pinza de flor', 'Agulla de flor', { r: '#ff6fa8', y: '#ffd84d' }, [BLANK, '...........r....', '..........ryr...', '...........r....'], undefined, true), onHair: true },
  accessory('audifono', 'Audífono', 'Audiòfon', { r: '#3b6fb6' }, [...Array<string>(3).fill(BLANK), '............kk..', '.............rk.', '............krk.'], undefined, true),

  // Nada en la espalda ni en la cabeza: lo que lleva todo el mundo al empezar.
  { id: 'sin-capa', layer: 'back', name: { es: 'Nada', ca: 'Res' }, art: { rows: [], colors: {} } },
  { id: 'sin-sombrero', layer: 'hat', name: { es: 'Nada', ca: 'Res' }, art: { rows: [], colors: {} } },

  // Tienda del pueblo (Cifras). Solo estética.
  hat('gorra-azul', 'Gorra azul', 'Gorra blava', { b: '#3b6fb6', w: '#ffffff' }, ['....kkkkkkkk....', '...kbbbbbbbbk...', '...kbbwbbbbbk...', '...kkkkkkkkkbbk.'], { kind: 'shop', price: 120 }),
  clothes('ropa-impermeable', 'Chubasquero amarillo', 'Impermeable groc', { y: '#f2c14e', k: OUTLINE_HEX, b: '#3b6fb6' }, [
    '....yyyyyyyy....',
    '..yyyyyyyyyyyy..',
    '..yyyykyykyyyy..',
    '...yyyyyyyyyy...',
    '....yyyy.yyyy...',
    '.....bb...bb....',
    '.....bb...bb....',
  ], { kind: 'shop', price: 200 }),
  accessory('bufanda', 'Bufanda de rayas', 'Bufanda de ratlles', { r: '#d9534f', w: '#f6f1e3' }, [
    ...Array<string>(7).fill(BLANK),
    '....rwrwrwrw....',
    '....wrwrwrwr....',
    '..........rw....',
    '..........wr....',
  ], { kind: 'shop', price: 250 }),
  hat('sombrero-paja', 'Sombrero de paja', 'Barret de palla', { y: '#e8c66a', r: '#d9534f' }, ['....kyyyyyyk....', '....krrrrrrk....', '.kyyyyyyyyyyyyk.', '..kkkkkkkkkkkk..'], { kind: 'shop', price: 300 }),
  clothes('ropa-rayas', 'Jersey de rayas', 'Jersei de ratlles', { w: '#f6f1e3', n: '#2b4c8c', b: '#3b6fb6' }, [
    '....wwwwwwww....',
    '...nnnnnnnnnn...',
    '....wwwwwwww....',
    '....nnnnnnnn....',
    '.....bb...bb....',
    '.....bb...bb....',
    '.....bb...bb....',
  ], { kind: 'shop', price: 350 }),
  hat('gorro-lana', 'Gorro de lana', 'Barret de llana', { g: '#4f9d3e', w: '#f6f1e3' }, ['.......ww.......', '....kggggggk....', '...kggggggggk...', '...kwwwwwwwwk...'], { kind: 'shop', price: 400, minLevel: 3 }),
  cape('capa-roja', 'Capa roja', 'Capa vermella', '#c0392b', { kind: 'shop', price: 450 }),
  // Del Bosque de las Decenas (se venden en las dos tiendas).
  hat('gorro-bellota', 'Gorro de bellota', "Barret d'aglà", { b: '#9a6a3c', d: '#6e4527' }, ['.......kk.......', '....kddddddk....', '...kbdbdbdbdk...', '...kbbbbbbbbk...'], { kind: 'shop', price: 500, minLevel: 6 }),
  cape('capa-hojas', 'Capa de hojas', 'Capa de fulles', '#52b350', { kind: 'shop', price: 650, minLevel: 7 }, '#c3e66a'),
  cape('capa-estrellas', 'Capa de estrellas', "Capa d'estrelles", '#2b3a7a', { kind: 'shop', price: 800, minLevel: 6 }, '#ffd84d'),
  hat('sombrero-cifras', 'Sombrero de las cifras', 'Barret de les xifres', { p: '#6a3fa0', y: '#ffd84d' }, ['.......kk.......', '......kppk......', '.....kpyppk.....', '..kkkkkkkkkkkk..'], { kind: 'shop', price: 1000, minLevel: 8, gem: 'tens-units' }),

  // Tesoros de los cofres de las zonas: se llevan puestos.
  accessory('farol', 'Farol del puente', 'Fanal del pont', { y: '#ffd84d' }, [...Array<string>(8).fill(BLANK), '.............k..', '............kyk.', '............kyk.', '............kkk.'], { kind: 'treasure', treasure: 'tesoro-puente' }),
  accessory('colgante-cristal', 'Cristal de la cueva', 'Cristall de la cova', { c: '#8fe8ff' }, [...Array<string>(8).fill(BLANK), '.....k....k.....', '......k..k......', '.......cc.......'], { kind: 'treasure', treasure: 'tesoro-cueva' }),
  hat('corona-piedra', 'Corona de piedra', 'Corona de pedra', { p: '#a9a39a', g: '#8fe8ff' }, ['....k...k...k...', '...kpk.kpk.kpk..', '...kpppppppppk..', '...kpgpppppgpk..'], { kind: 'treasure', treasure: 'tesoro-puerta' }),
  accessory('farolillo', 'Farolillo de bolsillo', 'Fanalet de butxaca', { o: '#ff9a3c' }, [...Array<string>(8).fill(BLANK), '.k..............', 'kok.............', 'kok.............', 'kkk.............'], { kind: 'treasure', treasure: 'tesoro-farolillos' }),
  hat('sombrero-pluma', 'Sombrero con pluma de búho', 'Barret amb ploma de mussol', { b: '#6e4527', f: '#d7d0b8' }, ['..........ff....', '....kbbbbbkf....', '....kbbbbbbk....', '..kkkkkkkkkkkk..'], { kind: 'treasure', treasure: 'tesoro-arbol' }),
  accessory('bufanda-cima', 'Bufanda de la cima', 'Bufanda del cim', { r: '#d9453a', w: '#ffffff' }, [...Array<string>(8).fill(BLANK), '....krrwrrwrrk..', '....krk.........', '....kwk.........', '....kkk.........'], { kind: 'treasure', treasure: 'tesoro-cristales' }),
  accessory('cuerno-eco', 'Cuerno del eco', "Corn de l'eco", { y: '#e8c070' }, [...Array<string>(8).fill(BLANK), '............kk..', '...........kyk..', '..........kyyk..', '..........kkk...'], { kind: 'treasure', treasure: 'tesoro-eco' }),
  hat('sombrero-barquero', 'Sombrero de barquero', 'Barret de barquer', { y: '#f2d27a', b: '#2f6fb0' }, ['................', '....kyyyyyyk....', '....kbbbbbbk....', '..kkyyyyyyyykk..'], { kind: 'treasure', treasure: 'tesoro-cala' }),
  accessory('collar-nacar', 'Collar de nácar', 'Collaret de nacre', { w: '#f4f0ff', p: '#d9c8f0' }, [...Array<string>(8).fill(BLANK), '....k......k....', '.....kwpwpwk....', '.......kwk......'], { kind: 'treasure', treasure: 'tesoro-gruta' }),
  // Secretos de las regiones de antes, arriba de las piedras que solo se suben con las botas (#140).
  hat('corona-margaritas', 'Corona de margaritas', 'Corona de margarides', { w: '#ffffff', y: '#ffd84d', g: '#4f9a5c' }, ['....w...w...w...', '...wyw.wyw.wyw..', '...gwgggwgggwg..', '...kgggggggggk..'], { kind: 'treasure', treasure: 'tesoro-lago' }),
  hat('corona-hojas', 'Corona de hojas', 'Corona de fulles', { g: '#6cc04a', d: '#2f6b2a' }, ['....g..g..g.....', '...gdggdggdgg...', '...kddddddddk...', '...kgdgdgdgdk...'], { kind: 'treasure', treasure: 'tesoro-copa' }),
  // Secretos de la cesta del reparto (#167): compuertas escondidas en el Bosque y en los Montes.
  accessory('pez-suerte', 'Pez de la suerte', 'Peix de la sort', { o: '#ff9a3c', y: '#ffd84d' }, [...Array<string>(8).fill(BLANK), '..........k.k...', '.........kooyk..', '..........k.k...'], { kind: 'treasure', treasure: 'tesoro-arroyo' }),
  hat('gorro-pescador', 'Gorro de pescador', 'Barret de pescador', { g: '#6b8f5a', d: '#46603a' }, ['................', '....kggggggk....', '...kgggggggdk...', '..kkddddddddkk..'], { kind: 'treasure', treasure: 'tesoro-ibon' }),
  // Secretos de los poderes de los sellos de los castillos (#201): tablones, zarzas de Trufa, bloques y cuerda.
  hat('gorra-marinero', 'Gorra de marinero', 'Gorra de mariner', { w: '#f6f1e3', b: '#2f6fb0' }, ['................', '....kwwwwwwk....', '...kwwwwwwwwk...', '..kbbbbbbbbbbk..'], { kind: 'treasure', treasure: 'tesoro-embarcadero' }),
  hat('corona-moras', 'Corona de moras', 'Corona de mores', { g: '#4f9a5c', m: '#5b2a6e' }, ['....m...m...m...', '...mgm.mgm.mgm..', '...kgggggggggk..', '...kgmgggggmgk..'], { kind: 'treasure', treasure: 'tesoro-zarzal' }),
  hat('casco-minero', 'Casco de minero', 'Casc de miner', { y: '#f2c94c', l: '#fff6c8' }, ['.......ll.......', '....kyyllyyk....', '...kyyyyyyyyk...', '..kkkkkkkkkkkk..'], { kind: 'treasure', treasure: 'tesoro-derrumbe' }),
  hat('sombrero-explorador', 'Sombrero de explorador', "Barret d'explorador", { b: '#b08a5a', d: '#7a5a34' }, ['................', '.....kbbbbk.....', '....kddddddk....', '.kkbbbbbbbbbbkk.'], { kind: 'treasure', treasure: 'tesoro-cuerdas' }),
  hat('gorra-farero', 'Gorra de farero', 'Gorra de farer', { r: '#d9534f', w: '#f4f1ea' }, ['................', '....krrwwrrk....', '...krrwwwwrrk...', '..kkkkkkkkkkkk..'], { kind: 'treasure', treasure: 'tesoro-faro' }),
  hat('panuelo-tendera', 'Pañuelo de tendera', 'Mocador de botiguera', { r: '#c0392b', w: '#fff3e0' }, ['................', '....krrrrrrk....', '...krwrrrwrrk...', '..kkrrrrrrrrkk..'], { kind: 'treasure', treasure: 'tesoro-pesas' }),
  hat('gorra-espejos', 'Gorra de los espejos', 'Gorra dels miralls', { b: '#53a8e4', y: '#ffffff' }, ['................', '....kbbbbbbk....', '...kbbybbbbbk...', '..kkkkkkkkkkkk..'], { kind: 'treasure', treasure: 'tesoro-espejo' }),
  accessory('caracola', 'Caracola de la suerte', 'Cargola de la sort', { p: '#ffb0cb', w: '#fff2f6' }, [...Array<string>(8).fill(BLANK), '.kk.............', 'kppk............', 'kpwk............', '.kk.............'], { kind: 'treasure', treasure: 'tesoro-charcas' }),
  accessory('cantarito', 'Cantarito', 'Cantiret', { j: '#c87a4a', w: '#f4e1c8' }, [...Array<string>(8).fill(BLANK), '.kk.............', 'kjjk............', 'kjwk............', '.kk.............'], { kind: 'treasure', treasure: 'tesoro-fuente' }),
  hat('gorro-molinero', 'Gorro de molinero', 'Barret de moliner', { w: '#fbf6ea', c: '#e2d6bd' }, ['.....kwwwk......', '....kwwwwwk.....', '....kwwwwwwk....', '...kccccccccck..'], { kind: 'treasure', treasure: 'tesoro-roca' }),
  hat('gorro-nubes', 'Gorro de las nubes', 'Barret dels núvols', { w: '#ffffff', c: '#cfe3f4' }, ['.....kwk.kwk....', '....kwwwkwwwk...', '...kwwcwwwcwwk..', '..kkkkkkkkkkkk..'], { kind: 'treasure', treasure: 'tesoro-veleta' }),
  accessory('cometa-bolsillo', 'Cometa de bolsillo', 'Estel de butxaca', { r: '#e8524f', y: '#ffd84d' }, [...Array<string>(8).fill(BLANK), '.k..............', 'kryk............', '.k.k............', '...k............'], { kind: 'treasure', treasure: 'tesoro-collado' }),

  // Premios por aprender: subir de nivel y ganar gemas.
  cape('capa-bosque', 'Capa del bosque', 'Capa del bosc', '#2f6b2a', { kind: 'level', level: 3 }),
  hat('diadema-estrella', 'Diadema de estrella', "Diadema d'estrella", { y: '#ffd84d' }, ['.......y........', '......yyy.......', '...kkkkykkkkk...'], { kind: 'level', level: 5 }),
  cape('capa-dorada', 'Capa dorada', 'Capa daurada', '#d9a520', { kind: 'level', level: 10 }, '#fff3b0'),
  accessory('insignia-suma', 'Insignia de sumar', 'Insígnia de sumar', { y: '#ffd84d' }, [...Array<string>(8).fill(BLANK), '.......y........', '......yyy.......', '.......y........'], { kind: 'gem', gem: 'add-within-10' }),
  accessory('insignia-resta', 'Insignia de restar', 'Insígnia de restar', { c: '#8fe8ff' }, [...Array<string>(9).fill(BLANK), '......ccc.......'], { kind: 'gem', gem: 'sub-within-10' }),

  // Cofre sorpresa del día, en este orden (siempre algo que no se tiene).
  accessory('gafas-sol', 'Gafas de sol', 'Ulleres de sol', { d: '#1b1b2a', w: '#ffffff' }, [...Array<string>(4).fill(BLANK), '....dwdddwdd....'], { kind: 'gift' }),
  hat('lazo', 'Lazo', 'Llaç', { r: '#ff6fa8' }, [BLANK, '.........rr.rr..', '.........rrkrr..', '.........rr.rr..'], { kind: 'gift' }),
  hat('gorro-fiesta', 'Gorro de fiesta', 'Barret de festa', { w: '#ffffff', y: '#ffd84d', p: '#ff6fa8' }, ['.......w........', '......kyk.......', '.....kypyk......', '....kpypypk.....'], { kind: 'gift' }),
  clothes('ropa-pijama', 'Pijama de lunares', 'Pijama de pics', { p: '#9fc7f0', w: '#ffffff' }, [
    '....pppppppp....',
    '...ppwppppwpp...',
    '....pppppwpp....',
    '....pwpppppp....',
    '.....pp...pp....',
    '.....pw...pp....',
    '.....pp...wp....',
  ], { kind: 'gift' }),
  hat('antenas', 'Antenas de bicho', "Antenes d'insecte", { y: '#ffd84d' }, ['....y......y....', '.....k....k.....', '......k..k......'], { kind: 'gift' }),
  cape('capa-morada', 'Capa morada', 'Capa morada', '#7d4bb3', { kind: 'gift' }, '#ff9ed2'),

  // La abuela Tecla las cambia por chispitas perdidas (#119): 1, 2, 3, 5 y 8.
  accessory('pulsera-chispitas', 'Pulsera de chispitas', "Polsera d'espurnetes", { y: '#ffd84d', w: '#fff3b0' }, [...Array<string>(11).fill(BLANK), '..ywy...........'], { kind: 'sparks', price: 1 }),
  accessory('lupa', 'Lupa de detective', 'Lupa de detectiu', { c: '#9fd8f0', w: '#ffffff', b: '#8a5a33' }, [
    ...Array<string>(8).fill(BLANK),
    '............kkk.',
    '...........kcwck',
    '...........kccck',
    '............kkk.',
    '...........b....',
    '..........b.....',
  ], { kind: 'sparks', price: 2 }),
  hat('boina-chispitas', 'Boina de chispitas', "Boina d'espurnetes", { b: '#c0392b', y: '#ffd84d' }, ['.......kk.......', '....kbbbbbbk....', '...kbbbbbbybk...', '..kkkkkkkkkkkk..'], { kind: 'sparks', price: 3 }),
  clothes('chaleco-exploracion', 'Chaleco de exploración', "Armilla d'exploració", { v: '#8a6a3c', w: '#f6f1e3', b: '#4a5a7a' }, [
    '....vvwwwwvv....',
    '...vvvwwwwvvv...',
    '....vvwwwwvv....',
    '....vvvvvvvv....',
    '.....bb...bb....',
    '.....bb...bb....',
    '.....bb...bb....',
  ], { kind: 'sparks', price: 5 }),
  cape('capa-chispitas', 'Capa de chispitas', "Capa d'espurnetes", '#c2185b', { kind: 'sparks', price: 8 }, '#ffe14d'),

  // Brinco las regala al alcanzarle, en este orden (#180).
  hat('orejas-brinco', 'Orejas de Brinco', 'Orelles de Saltiró', { o: '#f0954a', p: '#ffc9a8' }, ['...kk......kk...', '..kopk....kopk..', '..kopk....kopk..', '...kkkkkkkkkk...'], { kind: 'brinco' }),
  cape('capa-pelusa', 'Capa de pelusa', 'Capa de borrissol', '#f0954a', { kind: 'brinco' }, '#fff1e0'),
  accessory('bufanda-cascabeles', 'Bufanda de cascabeles', 'Bufanda de picarols', { r: '#d9453a', y: '#ffd84d' }, [...Array<string>(8).fill(BLANK), '....krrrrrrrrk..', '....kyk..kyk....', '.....k....k.....'], { kind: 'brinco' }),
  clothes('ropa-huellas', 'Jersey de huellas', 'Jersei de petjades', { o: '#f0954a', w: '#fff1e0', d: '#6e4527' }, [
    '....oooooooo....',
    '...oowoooowoo...',
    '....ooowoooo....',
    '....owooooow....',
    '.....dd...dd....',
    '.....dd...dd....',
    '.....dd...dd....',
  ], { kind: 'brinco' }),

  // Bartola, la viajera, las trae en su carro los miércoles y sábados (#180): solo por Cifras.
  hat('sombrero-viajero', 'Sombrero de viajera', 'Barret de viatgera', { b: '#7a5a8c', r: '#e8a33c' }, ['................', '.....kbbbbk.....', '....krrrrrrk....', '.kkbbbbbbbbbbkk.'], { kind: 'merchant', price: 200 }),
  accessory('bufanda-caracol', 'Bufanda de caracol', 'Bufanda de cargol', { g: '#5fae8a', y: '#f2d27a' }, [...Array<string>(8).fill(BLANK), '....kgygygygk...', '....kgk.........', '....kyk.........', '....kgk.........', '....kkk.........'], { kind: 'merchant', price: 250 }),
  accessory('gafas-redondas', 'Gafas redondas', 'Ulleres rodones', { c: '#bfe6ff', d: '#3a2a1a' }, [...Array<string>(4).fill(BLANK), '...dccd.dccd....'], { kind: 'merchant', price: 300 }),
  hat('pluma-calma', 'Pluma de Calma', 'Ploma de Calma', { t: '#4fb3a9', w: '#f6f1e3' }, ['.........t......', '........tw......', '........t.......', '...kkkkkkkkkk...'], { kind: 'merchant', price: 350 }),
  cape('capa-remiendos', 'Capa de remiendos', 'Capa de pedaços', '#8a6a9c', { kind: 'merchant', price: 450 }, '#f2d27a'),
  clothes('ropa-poncho', 'Poncho de rayas', 'Ponxo de ratlles', { r: '#d96a3c', y: '#f2d27a', b: '#4a6fa5', d: '#6e4527' }, [
    '....rrrrrrrr....',
    '...ryyyyyyyyr...',
    '...rbbbbbbbbr...',
    '...ryyyyyyyyr...',
    '.....dd...dd....',
    '.....dd...dd....',
    '.....dd...dd....',
  ], { kind: 'merchant', price: 550 }),

  // La Torre del día las da al llegar arriba, una por cumbre y en este orden (#181).
  hat('gorro-veleta', 'Gorro de veleta', 'Barret de penell', { y: '#ffd84d', b: '#3a7bd5' }, ['.......kyk......', '........k.......', '.....kbbbbk.....', '...kkkkkkkkkk...'], { kind: 'tower' }),
  cape('capa-banderines', 'Capa de banderines', 'Capa de banderetes', '#3a7bd5', { kind: 'tower' }, '#ffd84d'),
  accessory('bufanda-ladrillos', 'Bufanda de ladrillos', 'Bufanda de maons', { r: '#c0573a', w: '#e8d8c0' }, [...Array<string>(8).fill(BLANK), '....krrwrrwrk...', '....krk.........', '....kwk.........', '....krk.........', '....kkk.........'], { kind: 'tower' }),
  clothes('ropa-peldanos', 'Peto de peldaños', "Pitet d'esglaons", { g: '#8a8f9c', l: '#c9ccd4', d: '#4a4f5c' }, [
    '....gggggggg....',
    '...gllllllllg...',
    '...gggggggggg...',
    '...gllllllllg...',
    '.....dd...dd....',
    '.....dd...dd....',
    '.....dd...dd....',
  ], { kind: 'tower' }),
  accessory('banderin-cumbre', 'Banderín de la cumbre', 'Banderí del cim', { r: '#ff6b4a', w: '#fff3e0' }, [...Array<string>(5).fill(BLANK), '.............rr.', '.............rwr', '.............k..', '.............k..', '.............k..'], { kind: 'tower' }),
  hat('corona-almenas', 'Corona de almenas', 'Corona de merlets', { g: '#b8b2a6', y: '#ffd84d' }, ['................', '....kgk..kgk....', '....kgggyggk....', '...kkkkkkkkkk...'], { kind: 'tower' }),
];

export const OUTFIT_PIECES: readonly OutfitPiece[] = PIECES;

/** Atuendo con el que empieza cualquier niño: una pieza por capa. */
export const DEFAULT_OUTFIT: Outfit = {
  back: 'sin-capa',
  body: 'piel-2',
  hair: 'pelo-corto',
  clothes: 'ropa-roja',
  accessory: 'nada',
  hat: 'sin-sombrero',
};

export function getPiece(id: string): OutfitPiece | undefined {
  return OUTFIT_PIECES.find((p) => p.id === id);
}

export function piecesForLayer(layer: OutfitLayer): OutfitPiece[] {
  return OUTFIT_PIECES.filter((p) => p.layer === layer);
}

/** Las piezas que lleva el atuendo, en orden de capas (la de arriba tapa a la de abajo). Para dibujarlo, `outfitArt`. */
export function outfitPieces(outfit: Outfit): OutfitPiece[] {
  return OUTFIT_LAYERS.map((layer) => {
    const piece = getPiece(outfit[layer]);
    if (piece?.layer !== layer) throw new RangeError(`La pieza «${outfit[layer]}» no es de la capa ${layer}`);
    return piece;
  });
}

/** Cómo dibujar un atuendo. */
export interface OutfitArtOptions {
  /** Capas que se dibujan «borradas» (en gris, como las dejó el Borrón): el creador de personaje las va pintando. */
  readonly gray?: ReadonlySet<OutfitLayer>;
}

/** Un color en gris claro, con la misma luz (lo «borrado»). El contorno se queda. */
function grayOf(color: number): number {
  if (color === OUTLINE) return color;
  const l = 0.3 * ((color >> 16) & 255) + 0.59 * ((color >> 8) & 255) + 0.11 * (color & 255);
  const v = Math.round(150 + l * 0.35);
  return (v << 16) | (v << 8) | v;
}

function recolor(art: PieceArt, change: (ch: string, color: number) => number): PieceArt {
  return { rows: art.rows, colors: Object.fromEntries(Object.entries(art.colors).map(([ch, c]) => [ch, change(ch, c)])) };
}

/**
 * Los dibujos del atuendo, listos para `drawCharacter`: con el color de pelo
 * y el color favorito aplicados, la parte de detrás del pelo antes del cuerpo
 * y sin las piezas que van sobre el pelo si el peinado lo tapa (el pañuelo).
 */
export function outfitArt(outfit: Outfit, options: OutfitArtOptions = {}): PieceArt[] {
  const pieces = outfitPieces(outfit);
  const hairColor = HAIR_COLORS.find((c) => c.id === outfit.hairColor);
  const favColor = FAV_COLORS.find((c) => c.id === outfit.favColor);
  const covered = pieces.some((p) => p.covers === true);
  const styled = (p: OutfitPiece, art: PieceArt): PieceArt => {
    let out = art;
    if (p.layer === 'hair' && hairColor && !p.paint) {
      const h = hex(hairColor.hex);
      out = recolor(out, (ch, c) => (ch === 'h' ? h : ch === 'H' ? shade(h) : c));
    }
    if (p.paint && favColor) {
      const r = hex(favColor.hex);
      out = recolor(out, (ch, c) => (ch === 'r' ? r : ch === 'R' ? shade(r) : c));
    }
    if (options.gray?.has(p.layer)) out = recolor(out, (_, c) => grayOf(c));
    return out;
  };
  const behind = pieces.flatMap((p) => (p.behind ? [styled(p, p.behind)] : []));
  const front = pieces.filter((p) => !(covered && p.onHair)).map((p) => styled(p, p.art));
  // La espalda (capa) va lo primero; luego lo de detrás del pelo; luego el resto.
  return [...front.slice(0, 1), ...behind, ...front.slice(1)];
}

/** El cuerpo sin los brazos de los lados, para la pose de levantar un objeto. */
const ARMLESS_ROWS = BODY_ROWS.map((row, y) => (y >= 9 && y <= 11 ? '...kssssssssk...' : row));

/** Los dos brazos levantados por encima de la cabeza, con las manos abiertas arriba. */
const RAISED_ARMS_ROWS = [
  BLANK,
  '.kk..........kk.',
  'kssk........kssk',
  'kssk........kssk',
  '.ksk........ksk.',
  '.ksk........ksk.',
  '.ksk........ksk.',
  '.ksk........ksk.',
  '.kss........ssk.',
  '..kk........kk..',
];

/**
 * El personaje con los brazos arriba, como cuando levanta algo que acaba de
 * conseguir: el mismo atuendo, pero el cuerpo sin los brazos de los lados y
 * los brazos (del tono de piel) dibujados encima de todo, por si el sombrero
 * es ancho.
 */
export function liftPose(outfit: Outfit, options: OutfitArtOptions = {}): PieceArt[] {
  const arts = outfitArt(outfit, options);
  const body = arts.find((a) => a.rows === BODY_ROWS);
  const skinColor = body?.colors.s ?? hex('#e8b48a');
  return [
    ...arts.map((a) => (a.rows === BODY_ROWS ? { rows: ARMLESS_ROWS, colors: a.colors } : a)),
    { rows: RAISED_ARMS_ROWS, colors: { k: OUTLINE, s: skinColor } },
  ];
}

/** Un atuendo con otro color de pelo o color favorito. No muta el que recibe; rechaza colores que no existen. */
export function setColor(outfit: Outfit, kind: 'hairColor' | 'favColor', id: string): Outfit {
  const list = kind === 'hairColor' ? HAIR_COLORS : FAV_COLORS;
  if (!list.some((c) => c.id === id)) throw new RangeError(`El color «${id}» no existe`);
  return { ...outfit, [kind]: id };
}

/** Un atuendo nuevo con otra pieza en su capa. No muta el que recibe; rechaza piezas de otra capa o que no existen. */
export function setPiece(outfit: Outfit, layer: OutfitLayer, id: string): Outfit {
  const piece = getPiece(id);
  if (piece?.layer !== layer) throw new RangeError(`La pieza «${id}» no es de la capa ${layer}`);
  return { ...outfit, [layer]: id };
}

/** Lee un atuendo guardado: lo desconocido, de otra capa o corrupto se sustituye por la pieza por defecto. */
export function parseOutfit(raw: unknown): Outfit {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const pick = (layer: OutfitLayer): string => {
    const id = r[layer];
    return typeof id === 'string' && getPiece(id)?.layer === layer ? id : DEFAULT_OUTFIT[layer];
  };
  const out: Outfit = Object.fromEntries(OUTFIT_LAYERS.map((layer) => [layer, pick(layer)])) as Record<OutfitLayer, string>;
  const hairColor = HAIR_COLORS.find((c) => c.id === r.hairColor)?.id;
  const favColor = FAV_COLORS.find((c) => c.id === r.favColor)?.id;
  return { ...out, ...(hairColor ? { hairColor } : {}), ...(favColor ? { favColor } : {}) };
}

/**
 * Modelos ya hechos del creador de personaje (debate del 14 dic): mezclados
 * en piel, pelo y ropa, sin parejas fijas, la mitad con siluetas de pelo largo
 * o falda. El personaje de partida es uno al azar.
 */
export const STARTER_MODELS: readonly Outfit[] = [
  { back: 'sin-capa', hat: 'sin-sombrero', body: 'piel-2', hair: 'pelo-largo', hairColor: 'castano', clothes: 'ropa-peto', favColor: 'verde', accessory: 'gafas' },
  { back: 'sin-capa', hat: 'sin-sombrero', body: 'piel-4', hair: 'pelo-rizos', hairColor: 'negro', clothes: 'ropa-sudadera', favColor: 'naranja', accessory: 'nada' },
  { back: 'sin-capa', hat: 'sin-sombrero', body: 'piel-1', hair: 'pelo-dos-coletas', hairColor: 'pelirrojo', clothes: 'ropa-vestido', favColor: 'turquesa', accessory: 'pecas' },
  { back: 'sin-capa', hat: 'sin-sombrero', body: 'piel-0', hair: 'pelo-corto', hairColor: 'rubio', clothes: 'ropa-roja', favColor: 'rosa', accessory: 'nada' },
  { back: 'sin-capa', hat: 'sin-sombrero', body: 'piel-5', hair: 'pelo-trenzas', hairColor: 'negro', clothes: 'ropa-falda', favColor: 'morado', accessory: 'pinza-flor' },
  { back: 'sin-capa', hat: 'sin-sombrero', body: 'piel-3', hair: 'pelo-pinchos', hairColor: 'castano-oscuro', clothes: 'ropa-verde', favColor: 'azul', accessory: 'audifono' },
];

/** Las piezas del principio de una capa (las que se tienen sin ganar nada). */
export function starterPieces(layer: OutfitLayer): OutfitPiece[] {
  return piecesForLayer(layer).filter((p) => p.get === undefined);
}

/** «¡Sorpréndeme!»: un atuendo al azar solo con piezas del principio, sin las `noRandom`. Conserva capa y sombrero. */
export function randomOutfit(rng: Rng, base: Outfit = DEFAULT_OUTFIT): Outfit {
  const pick = (layer: OutfitLayer): string => rng.pick(starterPieces(layer).filter((p) => p.noRandom !== true)).id;
  return {
    ...base,
    body: pick('body'),
    hair: pick('hair'),
    clothes: pick('clothes'),
    accessory: pick('accessory'),
    hairColor: rng.pick(HAIR_COLORS).id,
    favColor: rng.pick(FAV_COLORS).id,
  };
}

/** Comprueba las piezas: ids únicos y dibujos válidos. Devuelve los errores (vacío si todo bien). */
export function validateOutfitPieces(pieces: readonly OutfitPiece[] = OUTFIT_PIECES): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const p of pieces) {
    if (seen.has(p.id)) errors.push(`el id «${p.id}» está repetido`);
    seen.add(p.id);
    if (!OUTFIT_LAYERS.includes(p.layer)) errors.push(`${p.id}: la capa «${p.layer}» no existe`);
    if (p.name.es.trim() === '' || p.name.ca.trim() === '') errors.push(`${p.id}: falta el nombre en es o ca`);
    for (const e of validatePiece(p.art)) errors.push(`${p.id}: ${e}`);
  }
  return errors;
}
