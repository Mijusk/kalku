import { CORRO, CORRO_GESTURES, type CorroGesture, type CorroHand, type CorroRound } from '@kalku/content/corro';
import type { Direction, Point } from '@kalku/world';

/**
 * Los mensajes de «Mi clase en directo» entre el aparato de cada niño y la
 * sala. Todo lo que otro niño puede llegar a ver está en este fichero: no hay
 * ningún campo de texto libre que salga del aparato de un niño, así que nadie
 * puede escribir nada. El apodo lo pone la sala con la lista de la clase.
 */

/** Las seis frases (debate del 28 dic 2026). No hay más, ni texto libre. */
export const PHRASES = ['hola', 'como-vas', 'jugamos', 'que-chulo', 'ahora-no', 'adios'] as const;
export type PhraseId = (typeof PHRASES)[number];
/** Las que se le dicen a alguien concreto: solo las ve esa persona. */
export const DIRECT_PHRASES: ReadonlySet<PhraseId> = new Set<PhraseId>(['jugamos', 'ahora-no']);

/** La carita con la que se contesta, si se quiere, a «¿Cómo vas?»: contenta, concentrada o cansada. */
export const FACES = ['happy', 'focused', 'tired'] as const;
export type Face = (typeof FACES)[number];

/** Un paso por letra, para que un camino entero quepa en un mensaje corto. */
const STEP_LETTERS: Readonly<Record<string, Point>> = { u: { x: 0, y: -1 }, d: { x: 0, y: 1 }, l: { x: -1, y: 0 }, r: { x: 1, y: 0 } };
const LETTER: Readonly<Record<Direction, string>> = { up: 'u', down: 'd', left: 'l', right: 'r' };

export const LIMITS = {
  /** Pasos de un solo mensaje. */
  steps: 64,
  /** Lo que puede tardar un paso (ms): de la bici más rápida a andar. */
  stepMs: { min: 50, max: 220 },
  /** La casilla más lejana que se acepta (los mapas miden 96 como mucho). */
  coord: 255,
} as const;

/** Las casillas de un camino como letras. Se corta donde dos casillas no se tocan. */
export function encodeSteps(from: Point, path: readonly Point[]): string {
  let at = from;
  let out = '';
  for (const p of path) {
    const dx = p.x - at.x;
    const dy = p.y - at.y;
    const dir: Direction | undefined = dx === 1 && dy === 0 ? 'right' : dx === -1 && dy === 0 ? 'left' : dx === 0 && dy === 1 ? 'down' : dx === 0 && dy === -1 ? 'up' : undefined;
    if (!dir || out.length >= LIMITS.steps) break;
    out += LETTER[dir];
    at = p;
  }
  return out;
}

/** Las casillas de unas letras, desde `from` (sin incluirla). */
export function decodeSteps(from: Point, steps: string): Point[] {
  const out: Point[] = [];
  let at = from;
  for (const letter of steps) {
    const d = STEP_LETTERS[letter];
    if (!d) break;
    at = { x: at.x + d.x, y: at.y + d.y };
    out.push(at);
  }
  return out;
}

/** Donde acaba un camino. */
export function endOf(from: Point, steps: string): Point {
  return decodeSteps(from, steps).at(-1) ?? from;
}

/** Lo que se ve de un compañero. Aquí no hay nivel, aciertos, tiempos ni derrotas, y no los puede haber. */
export interface MateLook {
  /** Atuendo, tal cual lo guarda el juego (ids de piezas). */
  readonly outfit: Readonly<Record<string, string>>;
  /** Bambas que se ven en los pies, si tiene. */
  readonly shoes?: string;
  /** La criatura que le acompaña y su forma. */
  readonly companion?: { readonly id: string; readonly stage: 1 | 2 | 3; readonly shiny?: boolean };
  /** El artilugio que enseña en su ficha (el último grande que ha ganado), si tiene. */
  readonly gadget?: string;
  /** Insignia de aventurero, de 0 a 5 (ver `badge.ts`). */
  readonly badge: number;
}

export interface Mate extends MateLook {
  readonly id: number;
  readonly nick: string;
  /** Número del banderín (ver `banner.ts`). */
  readonly banner: number;
  readonly x: number;
  readonly y: number;
  /** Tiene una ventana abierta (una cuenta, la tienda, la mochila…): se ve igual para todas. */
  readonly busy?: boolean;
}

// ---------------------------------------------------------------- del aparato a la sala

export type ClientMessage =
  /** Entra en el mapa de una región, en esa casilla. */
  | { readonly t: 'enter'; readonly region: string; readonly x: number; readonly y: number }
  /** Echa a andar: desde dónde, los pasos y lo que tarda cada uno. */
  | { readonly t: 'go'; readonly x: number; readonly y: number; readonly s: string; readonly ms: number }
  | { readonly t: 'say'; readonly p: PhraseId; readonly to?: number }
  | { readonly t: 'face'; readonly f: Face }
  | { readonly t: 'busy'; readonly on: boolean }
  /** «Descansar de este compañero»: dejan de verse. */
  | { readonly t: 'rest'; readonly id: number }
  /** «Avisar a mi maestra». */
  | { readonly t: 'tell'; readonly id: number }
  /** «¡Vale!» a quien ha preguntado «¿Jugamos?»: empieza un duelo del Corro. */
  | { readonly t: 'play'; readonly id: number }
  /** Su gesto en esta ronda. `lens`: con la Lupa. `again`: el cambio tras mirar con ella. */
  | { readonly t: 'pick'; readonly r: number; readonly g: CorroGesture; readonly lens?: boolean; readonly again?: boolean }
  /** Ha acabado su cuenta de esta ronda. No dice cómo: la sala no lo sabe. */
  | { readonly t: 'ready'; readonly r: number }
  /** Quiere la revancha. */
  | { readonly t: 'rematch' }
  /** Sale del duelo (a medias o ya acabado). */
  | { readonly t: 'quit' };

// ---------------------------------------------------------------- de la sala al aparato

/** Lo que está abierto ahora. Lo decide el docente. */
export interface RoomFlags {
  readonly open: boolean;
  /** «Ojos a la pizarra»: todo quieto. */
  readonly frozen: boolean;
  readonly phrases: boolean;
  /** Se pueden empezar duelos del Corro. */
  readonly corro: boolean;
}

/** Lo que le toca ahora: elegir, esperar a la Lupa, su cuenta, esperar a enseñar los gestos o el final. */
export type DuelTurn = 'choose' | 'look' | 'sum' | 'wait' | 'end';
/** Cómo ha acabado: las cuatro rondas, el otro ha salido, se le ha cortado la conexión o la maestra ha cerrado el mapa. */
export type DuelOver = 'done' | 'left' | 'cut' | 'closed';

/**
 * El duelo como lo ve uno de los dos: él es siempre el primero de cada pareja.
 * Llega entero cada vez, así que al volver de un corte basta con el último. Del
 * otro solo sale lo que está a la vista de los dos (`duel.ts`).
 */
export interface DuelView {
  readonly t: 'duel';
  /** Distinto en cada duelo. */
  readonly n: number;
  readonly rival: { readonly nick: string; readonly banner: number; readonly look: MateLook };
  readonly turn: DuelTurn;
  readonly round: number;
  readonly hands: readonly [CorroHand, CorroHand];
  readonly tiles: readonly [number, number];
  readonly history: readonly CorroRound[];
  /** Aún puede usar una Lupa en este duelo. */
  readonly lens: boolean;
  /** Mi gesto de esta ronda. */
  readonly pick?: CorroGesture;
  /** El gesto que mi Lupa le ha tachado. */
  readonly crossed?: CorroGesture;
  /** Mi Lupa no ha podido mirar en esta ronda: me la guardo. */
  readonly kept?: boolean;
  readonly over?: DuelOver;
  /** Duelos que quedan hoy con este compañero. */
  readonly left: number;
  /** Quién ha pedido ya la revancha. */
  readonly again?: readonly [boolean, boolean];
  /** Al otro se le ha cortado la conexión: se le espera un poco. */
  readonly away?: boolean;
  /** Acabado el duelo, el otro ya ha vuelto al mapa. */
  readonly gone?: boolean;
}

// ---------------------------------------------------------------- el panel del docente

/** Un niño, como sale en el panel del docente. */
export interface Named {
  readonly nick: string;
  readonly banner: number;
}

/** Qué hace: anda por el mapa, está con una cuenta o una ventana, juega al Corro, se le ha cortado la conexión o aún no ha llegado al mapa. */
export type MateState = 'map' | 'busy' | 'duel' | 'away' | 'out';
/** Por qué no se ven dos: uno de ellos lo ha pedido (no se dice cuál), uno seguía al otro tras un «Ahora no», o los ha separado el docente. */
export type ApartWhy = 'asked' | 'follow' | 'teacher';

/** Un «Avisar a mi maestra». Lleva los apodos, no los números: sigue ahí aunque alguno salga de la sala. */
export interface Notice {
  readonly n: number;
  readonly from: Named;
  readonly about: Named;
  /** Cuándo (reloj de la sala, ms). */
  readonly at: number;
  /** El docente ya lo ha mirado. */
  readonly seen: boolean;
}

/** Lo que ve el docente. No se guarda y no dice nada de mates. */
export interface TeacherView {
  readonly flags: RoomFlags;
  readonly present: readonly (Named & { readonly id: number; readonly state: MateState; /** Ha jugado al Corro con alguien. */ readonly played: boolean })[];
  readonly told: readonly Notice[];
  /** Parejas que ahora no se ven. */
  readonly apart: readonly { readonly a: Named; readonly b: Named; readonly why: ApartWhy }[];
}

export type TeacherCommand =
  | { readonly t: 'open' | 'freeze' | 'phrases' | 'corro'; readonly on: boolean }
  /** Separa a dos (o deja que se vean otra vez). Por apodo, para que valga aunque salgan y vuelvan. */
  | { readonly t: 'apart'; readonly a: string; readonly b: string; readonly on: boolean }
  /** Ha mirado ese aviso. */
  | { readonly t: 'seen'; readonly n: number };

/** De la sala al panel del docente. */
export interface TeacherMessage {
  readonly t: 'sala';
  readonly view: TeacherView;
}

export type MoveEntry = readonly [id: number, x: number, y: number, steps: string, ms: number];
export type SayEntry = readonly [id: number, phrase: PhraseId, toYou: 0 | 1];

/** Todo lo que ha pasado desde el último latido, junto en un mensaje. */
export interface TickMessage {
  readonly t: 'tick';
  readonly join?: readonly Mate[];
  readonly left?: readonly number[];
  readonly move?: readonly MoveEntry[];
  readonly say?: readonly SayEntry[];
  readonly face?: readonly (readonly [id: number, face: Face])[];
  readonly busy?: readonly (readonly [id: number, on: 0 | 1])[];
}

export type ServerMessage =
  | { readonly t: 'welcome'; readonly you: number; readonly banner: number; readonly nick: string; readonly flags: RoomFlags; /** Vuelve de un corte y su duelo sigue. */ readonly resumed?: boolean }
  /** Los que hay ahora en esta región (al entrar en ella). */
  | { readonly t: 'here'; readonly region: string; readonly mates: readonly Mate[] }
  | { readonly t: 'flags'; readonly flags: RoomFlags }
  /** Una petición que la sala no ha dejado pasar (para que el botón se apague un rato). */
  | { readonly t: 'wait'; readonly what: 'say' | 'ask' | 'play'; readonly id?: number }
  | DuelView
  | TickMessage;

// ---------------------------------------------------------------- leer lo que llega

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCoord = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= LIMITS.coord;
const isRound = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < CORRO.rounds;
const isId = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0;

/** Un mensaje del aparato, comprobado campo a campo, o `undefined` si no vale. Nunca se copia nada que no esté aquí. */
export function parseClientMessage(raw: unknown): ClientMessage | undefined {
  if (!isObject(raw)) return undefined;
  switch (raw.t) {
    case 'enter':
      if (typeof raw.region !== 'string' || !/^[a-z0-9-]{1,40}$/.test(raw.region) || !isCoord(raw.x) || !isCoord(raw.y)) return undefined;
      return { t: 'enter', region: raw.region, x: raw.x, y: raw.y };
    case 'go': {
      if (!isCoord(raw.x) || !isCoord(raw.y) || typeof raw.s !== 'string' || typeof raw.ms !== 'number' || !Number.isFinite(raw.ms)) return undefined;
      if (raw.s.length === 0 || raw.s.length > LIMITS.steps || !/^[udlr]+$/.test(raw.s)) return undefined;
      const end = endOf({ x: raw.x, y: raw.y }, raw.s);
      if (!isCoord(end.x) || !isCoord(end.y)) return undefined;
      return { t: 'go', x: raw.x, y: raw.y, s: raw.s, ms: Math.round(Math.min(LIMITS.stepMs.max, Math.max(LIMITS.stepMs.min, raw.ms))) };
    }
    case 'say': {
      const p = PHRASES.find((x) => x === raw.p);
      if (!p) return undefined;
      const to = isId(raw.to) ? raw.to : undefined;
      if (DIRECT_PHRASES.has(p) && to === undefined) return undefined;
      return DIRECT_PHRASES.has(p) ? { t: 'say', p, to: to as number } : { t: 'say', p };
    }
    case 'face': {
      const f = FACES.find((x) => x === raw.f);
      return f ? { t: 'face', f } : undefined;
    }
    case 'busy':
      return typeof raw.on === 'boolean' ? { t: 'busy', on: raw.on } : undefined;
    case 'rest':
    case 'tell':
    case 'play':
      return isId(raw.id) ? { t: raw.t, id: raw.id } : undefined;
    case 'pick': {
      const g = CORRO_GESTURES.find((x) => x === raw.g);
      return g && isRound(raw.r) ? { t: 'pick', r: raw.r, g, lens: raw.lens === true, again: raw.again === true } : undefined;
    }
    case 'ready':
      return isRound(raw.r) ? { t: 'ready', r: raw.r } : undefined;
    case 'rematch':
    case 'quit':
      return { t: raw.t };
    default:
      return undefined;
  }
}

/** Una orden del docente, comprobada, o `undefined` si no vale. */
export function parseTeacherCommand(raw: unknown): TeacherCommand | undefined {
  if (!isObject(raw)) return undefined;
  if (raw.t === 'seen') return isId(raw.n) ? { t: 'seen', n: raw.n } : undefined;
  if (typeof raw.on !== 'boolean') return undefined;
  if (raw.t === 'open' || raw.t === 'freeze' || raw.t === 'phrases' || raw.t === 'corro') return { t: raw.t, on: raw.on };
  if (raw.t === 'apart' && typeof raw.a === 'string' && typeof raw.b === 'string') return { t: 'apart', a: raw.a, b: raw.b, on: raw.on };
  return undefined;
}

/** El aspecto que manda un aparato, limpio: solo ids cortos y números conocidos. */
export function parseLook(raw: unknown): MateLook {
  const o = isObject(raw) ? raw : {};
  const id = (v: unknown): string | undefined => (typeof v === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(v) ? v : undefined);
  const outfit: Record<string, string> = {};
  if (isObject(o.outfit)) {
    for (const [k, v] of Object.entries(o.outfit).slice(0, 16)) {
      const key = id(k);
      const value = id(v);
      if (key && value) outfit[key] = value;
    }
  }
  const badge = typeof o.badge === 'number' && Number.isInteger(o.badge) ? Math.min(5, Math.max(0, o.badge)) : 0;
  const shoes = id(o.shoes);
  const gadget = id(o.gadget);
  const c = isObject(o.companion) ? o.companion : undefined;
  const cid = c ? id(c.id) : undefined;
  const stage = c?.stage === 2 || c?.stage === 3 ? c.stage : 1;
  return {
    outfit,
    badge,
    ...(shoes ? { shoes } : {}),
    ...(gadget ? { gadget } : {}),
    ...(cid ? { companion: { id: cid, stage, ...(c?.shiny === true ? { shiny: true } : {}) } } : {}),
  };
}
