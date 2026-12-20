import { hex, OUTLINE, type BikeLook, type PieceArt } from '@kalku/art';
import { levelForXp } from '@kalku/exercises';

/**
 * Equipo para moverse por el mapa: bambas por niveles y una bici que se va
 * mejorando, de una «justita» a la más rápida. Solo cambia lo rápido que
 * anda el personaje por el mapa: nada de aquí toca los ejercicios ni el
 * combate (regla 1). Se compra con Cifras, que solo se ganan resolviendo,
 * y cada pieza pide un nivel del personaje y la anterior de su camino, así
 * que se va ganando poco a poco jugando. Nunca con dinero ni con anuncios.
 *
 * Las botas de saltos de Cima (Montes de las Tablas) son otra cosa: las da la
 * historia y sirven para subir piedras (`hasBoots`). En la tienda salen junto
 * a estas, pero no se compran.
 */

/** Los dos caminos de mejora: lo que se lleva en los pies y la bici. */
export type GearTrack = 'shoes' | 'bike';

export interface GearItem {
  readonly id: string;
  readonly track: GearTrack;
  readonly name: { readonly es: string; readonly ca: string };
  /** Una frase corta para la tarjeta de la tienda. */
  readonly blurb: { readonly es: string; readonly ca: string };
  /** Cuántas veces más rápido que andar descalzo de mejoras (1 = como al principio). */
  readonly speed: number;
  readonly price: number;
  readonly minLevel: number;
  /** Bambas: cómo se ven en los pies del personaje. */
  readonly feet?: PieceArt;
  /** Bici: cómo se ve (cada mejora cambia el dibujo). */
  readonly bike?: BikeLook;
  /**
   * No se vende: es un regalo de la historia al ganar ese castillo (la Bici de
   * Bruno, en la Torre de las Restas; guion de 3.º). `price` y `minLevel`
   * quedan como estaban para quien la compró antes.
   */
  readonly giftFrom?: string;
}

/** Correr (Mayúsculas, o solo al empujar el joystick un rato) multiplica la velocidad a pie. En bici no se suma. */
export const RUN_BOOST = 1.4;
/**
 * Corriendo nunca se pasa de aquí (debate del 20 dic 2026): la bici más lenta
 * (1,7) tiene que seguir siendo más rápida que cualquier carrera a pie.
 */
export const RUN_MAX = 1.6;
/** Tope de velocidad: más rápido no se ve bien el mapa ni se puede parar a tiempo. */
export const MAX_SPEED = 2.6;

const BLANK = '................';

/** Bambas en los pies: dos filas sobre los pies del personaje; con alas, una pluma a cada lado. */
function feet(color: string, lace: string, wings?: string): PieceArt {
  const rows = [...Array<string>(13).fill(BLANK)];
  rows.push(wings ? '..wwkbbk.kbbkww.' : '....kbbk.kbbk...');
  rows.push(wings ? '...wkllk.kllkw..' : '....kllk.kllk...');
  const colors: Record<string, number> = { k: OUTLINE, b: hex(color), l: hex(lace) };
  if (wings) colors.w = hex(wings);
  return { rows, colors };
}

/** En orden: cada pieza pide la anterior de su camino. De la más barata a la más cara. */
export const GEAR: readonly GearItem[] = [
  {
    id: 'bambas-ligeras',
    track: 'shoes',
    name: { es: 'Bambas ligeras', ca: 'Vambes lleugeres' },
    blurb: { es: 'Andas un poco más rápido.', ca: 'Camines una mica més de pressa.' },
    speed: 1.15,
    price: 150,
    minLevel: 2,
    feet: feet('#2f5fd0', '#ffffff'),
  },
  {
    id: 'bambas-carrera',
    track: 'shoes',
    name: { es: 'Bambas de carrera', ca: 'Vambes de cursa' },
    blurb: { es: 'Para cruzar la pradera en un momento.', ca: 'Per creuar la prada en un moment.' },
    speed: 1.3,
    price: 350,
    minLevel: 3,
    feet: feet('#e2552d', '#ffd84d'),
  },
  {
    id: 'botas-alas',
    track: 'shoes',
    name: { es: 'Botas con alas', ca: 'Botes amb ales' },
    blurb: { es: '¡Casi vuelas al andar!', ca: 'Gairebé voles en caminar!' },
    speed: 1.5,
    price: 700,
    minLevel: 5,
    feet: feet('#5bc0eb', '#ffd84d', '#ffffff'),
  },
  {
    id: 'bici-justita',
    track: 'bike',
    name: { es: 'Bici de Bruno', ca: 'Bici d’en Bruno' },
    blurb: { es: 'Hecha con los tablones que sobraron. Vieja, pero rueda.', ca: 'Feta amb els taulons que van sobrar. Vella, però roda.' },
    speed: 1.7,
    price: 500,
    minLevel: 4,
    bike: { frame: '#8a7a6a', rim: '#9aa3ad', rust: '#b5651d' },
    giftFrom: 'torre-restas',
  },
  {
    id: 'bici-ruedas',
    track: 'bike',
    name: { es: 'Ruedas nuevas', ca: 'Rodes noves' },
    blurb: { es: 'Mejora tu bici: ya no se tambalea.', ca: 'Millora la teva bici: ja no trontolla.' },
    speed: 1.95,
    price: 700,
    minLevel: 6,
    bike: { frame: '#3b6fb6', rim: '#e6edf3', basket: '#c9a46a' },
  },
  {
    id: 'bici-marchas',
    track: 'bike',
    name: { es: 'Bici con marchas', ca: 'Bici amb marxes' },
    blurb: { es: 'Mejora tu bici: con cambio de marchas.', ca: 'Millora la teva bici: amb canvi de marxes.' },
    speed: 2.25,
    price: 1000,
    minLevel: 8,
    bike: { frame: '#3f9b4a', rim: '#e6edf3', gears: true },
  },
  {
    id: 'bici-relampago',
    track: 'bike',
    name: { es: 'Bici relámpago', ca: 'Bici llampec' },
    blurb: { es: 'La más rápida de todo el mapa.', ca: 'La més ràpida de tot el mapa.' },
    speed: MAX_SPEED,
    price: 1400,
    minLevel: 10,
    bike: { frame: '#d9342b', rim: '#ffd84d', gears: true, bolt: true },
  },
];

export function getGear(id: string): GearItem | undefined {
  return GEAR.find((g) => g.id === id);
}

/** Las piezas de un camino, en orden. */
export function gearTrack(track: GearTrack): GearItem[] {
  return GEAR.filter((g) => g.track === track);
}

/** La pieza que hace falta antes de esta en su camino (o `undefined` si es la primera). */
export function previousGear(item: GearItem): GearItem | undefined {
  const track = gearTrack(item.track);
  return track[track.indexOf(item) - 1];
}

/** La mejor pieza que se tiene de un camino (la última), o `undefined`. */
export function bestGear(owned: readonly string[], track: GearTrack): GearItem | undefined {
  return gearTrack(track)
    .filter((g) => owned.includes(g.id))
    .at(-1);
}

/** Lo que hace falta del progreso para comprar equipo. */
export interface GearState {
  readonly owned: readonly string[];
  readonly xp: number;
}

/** Por qué no se puede comprar aún (o `price` si solo falta pagarla). */
export type GearLock =
  | { readonly kind: 'previous'; readonly item: GearItem }
  | { readonly kind: 'level'; readonly level: number }
  /** No se vende: la regala la historia al ganar ese castillo. */
  | { readonly kind: 'gift'; readonly castle: string }
  | { readonly kind: 'price'; readonly price: number };

/** Lo que falta para tener la pieza, o `undefined` si ya se tiene. Primero la anterior, luego el nivel. */
export function gearLock(item: GearItem, state: GearState): GearLock | undefined {
  if (state.owned.includes(item.id)) return undefined;
  if (item.giftFrom) return { kind: 'gift', castle: item.giftFrom };
  const before = previousGear(item);
  if (before && !state.owned.includes(before.id)) return { kind: 'previous', item: before };
  if (levelForXp(state.xp) < item.minLevel) return { kind: 'level', level: item.minLevel };
  return { kind: 'price', price: item.price };
}

export type GearBuyResult =
  | { readonly ok: true; readonly coins: number; readonly owned: string[] }
  | { readonly ok: false; readonly reason: 'unknown' | 'owned' | 'locked' | 'coins' };

/** Compra una pieza de equipo sin mutar nada: devuelve las Cifras que quedan y la lista nueva. */
export function buyGear(state: GearState, coins: number, id: string): GearBuyResult {
  const item = getGear(id);
  if (!item) return { ok: false, reason: 'unknown' };
  const lock = gearLock(item, state);
  if (!lock) return { ok: false, reason: 'owned' };
  if (lock.kind !== 'price') return { ok: false, reason: 'locked' };
  if (coins < lock.price) return { ok: false, reason: 'coins' };
  return { ok: true, coins: coins - lock.price, owned: [...state.owned, id] };
}

/**
 * El equipo que regala la historia (la Bici de Bruno al ganar la Torre de las
 * Restas): se añade a lo que tiene, en orden y sin repetir, sin mutar. Quien
 * ya la había comprado la sigue teniendo igual.
 */
export function withGiftedGear(owned: readonly string[], castlesWon: (castle: string) => boolean): string[] {
  const gifts = GEAR.filter((g) => g.giftFrom !== undefined && castlesWon(g.giftFrom) && !owned.includes(g.id)).map((g) => g.id);
  return gifts.length === 0 ? [...owned] : parseGear([...owned, ...gifts]);
}

/** Cómo se mueve ahora: con lo que tiene, si va en bici y si corre. */
export interface MoveState {
  readonly owned: readonly string[];
  readonly riding: boolean;
  readonly running: boolean;
}

/** ¿Va en bici de verdad? Solo si la tiene. */
export function isRiding(state: Pick<MoveState, 'owned' | 'riding'>): boolean {
  return state.riding && bestGear(state.owned, 'bike') !== undefined;
}

/**
 * Cuántas veces más rápido que al principio se mueve. En bici, lo que da su
 * bici; a pie, lo que dan sus bambas y, si corre, un poco más. Nunca pasa
 * del tope ni baja de 1.
 */
export function moveSpeed(state: MoveState): number {
  const bike = bestGear(state.owned, 'bike');
  if (state.riding && bike) return Math.min(MAX_SPEED, bike.speed);
  const shoes = bestGear(state.owned, 'shoes')?.speed ?? 1;
  const run = state.running ? Math.max(shoes, Math.min(RUN_MAX, shoes * RUN_BOOST)) : shoes;
  return Math.max(1, Math.min(MAX_SPEED, run));
}

/** Lo que tarda un paso de una casilla con esa velocidad (en ms enteros). */
export function stepDuration(baseMs: number, speed: number): number {
  return Math.round(baseMs / Math.max(1, speed));
}

/**
 * Rapidez para la tarjeta de la tienda, en rayitas: 1 más que las piezas que
 * van más despacio. Cada mejora tiene así una rayita más que la anterior.
 */
export function speedBars(speed: number): number {
  return 1 + GEAR.filter((g) => g.speed < speed).length;
}

/**
 * Lee la lista guardada: solo ids que existen, sin repetir, y en el orden del
 * camino. Una pieza sin la anterior (datos tocados a mano) no cuenta.
 */
export function parseGear(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set(raw.filter((id): id is string => typeof id === 'string'));
  const out: string[] = [];
  for (const track of ['shoes', 'bike'] as const) {
    for (const item of gearTrack(track)) {
      if (!ids.has(item.id)) break;
      out.push(item.id);
    }
  }
  return out;
}
