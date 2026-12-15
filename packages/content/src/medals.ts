import type { Localized } from '@kalku/exercises';
import type { CreatureId } from './creatures.js';
import type { Anchor } from './story/regions.js';
import type { CharacterId } from './story/scenes.js';

/**
 * Medallas partidas (#146): un vecino guarda media medalla con un número y la
 * otra mitad está escondida en el mapa. Solo encaja el complemento: 7 con 3
 * para hacer 10 (Pradera Uno), 40 con 60 para hacer 100 (Bosque), en los
 * Montes el factor que falta (3 × 9 = 27) y en el Lago el divisor que falta
 * (24 ÷ 4 = 6). Al encajar, algo cambia en el
 * mapa: aparece un cofre o una criatura brillante que se puede rescatar.
 *
 * Reglas (con test):
 * - Pocas (3 por región) y siempre visibles: un icono sobre el vecino.
 * - Equivocarse no quita nada: «no encaja», una pista y otra vez.
 * - Los números son fijos, así que no cuentan para el dominio (como el temario).
 * - Cada mitad del niño solo encaja con la de su vecino, también probando las de otras regiones.
 */
export type MedalOp = '+' | '×' | '÷';

export type MedalReward =
  /** Un cofre con Cifras (cosméticas). */
  | { kind: 'chest'; at: Anchor }
  /** Una criatura brillante que espera en ese sitio hasta que se rescata. */
  | { kind: 'creature'; creature: CreatureId; at: Anchor };

export interface MedalDefinition {
  id: string;
  region: string;
  /** Quien guarda la otra mitad. */
  npc: CharacterId;
  op: MedalOp;
  /** El número de la mitad del vecino. */
  theirs: number;
  /** El número de la mitad del niño, escondida en el mapa. */
  mine: number;
  /** Dónde está la mitad del niño. */
  half: Anchor;
  reward: MedalReward;
  /** Nombre de la medalla entera. */
  name: Localized;
}

/** Cifras del cofre de una medalla. */
export const MEDAL_CHEST_COINS = 30;

const t = (es: string, ca: string): Localized => ({ es, ca });

export const MEDALS: readonly MedalDefinition[] = [
  // Pradera Uno: complementos a 10.
  {
    id: 'medalla-puente',
    region: 'pradera-uno',
    npc: 'bruno',
    op: '+',
    theirs: 7,
    mine: 3,
    half: { place: 'torre-reloj', dx: 5, dy: 4 },
    reward: { kind: 'chest', at: { place: 'pueblo-pradera', dx: -16, dy: -3 } },
    name: t('Medalla del puente', 'Medalla del pont'),
  },
  {
    id: 'medalla-cueva',
    region: 'pradera-uno',
    npc: 'lina',
    op: '+',
    theirs: 4,
    mine: 6,
    half: { entrance: true, dx: 3, dy: 16 },
    reward: { kind: 'chest', at: { place: 'arena-pradera', dx: 5, dy: 7 } },
    name: t('Medalla de la cueva', 'Medalla de la cova'),
  },
  {
    id: 'medalla-piedra',
    region: 'pradera-uno',
    npc: 'pedrolo',
    op: '+',
    theirs: 8,
    mine: 2,
    // Junto al camino de la arena, fuera de la muralla de zarzas (hito 11).
    half: { place: 'arena-pradera', dx: 7, dy: -2 },
    reward: { kind: 'creature', creature: 'sumus-trebol', at: { entrance: true, dx: 20, dy: 17 } },
    name: t('Medalla de piedra', 'Medalla de pedra'),
  },
  // Bosque de las Decenas: complementos a 100.
  {
    id: 'medalla-farolillo',
    region: 'bosque-decenas',
    npc: 'olma',
    op: '+',
    theirs: 40,
    mine: 60,
    half: { place: 'arena-bosque', dx: 2, dy: -14 },
    reward: { kind: 'chest', at: { place: 'campamento-bosque', dx: 8, dy: -11 } },
    name: t('Medalla del farolillo', 'Medalla del fanalet'),
  },
  {
    id: 'medalla-buho',
    region: 'bosque-decenas',
    npc: 'cuco',
    op: '+',
    theirs: 75,
    mine: 25,
    half: { entrance: true, dx: 5, dy: 8 },
    reward: { kind: 'chest', at: { entrance: true, dx: 12, dy: 17 } },
    name: t('Medalla del búho', 'Medalla del duc'),
  },
  {
    id: 'medalla-ovillo',
    region: 'bosque-decenas',
    npc: 'ovillo',
    op: '+',
    theirs: 35,
    mine: 65,
    half: { place: 'arena-bosque', dx: 9, dy: -4 },
    reward: { kind: 'creature', creature: 'restus-seta', at: { place: 'arena-bosque', dx: -3, dy: -16 } },
    name: t('Medalla del ovillo', 'Medalla del cabdell'),
  },
  // Montes de las Tablas: el factor que falta.
  {
    id: 'medalla-botas',
    region: 'montes-tablas',
    npc: 'cima',
    op: '×',
    theirs: 3,
    mine: 9,
    half: { place: 'refugio-montes', dx: 16, dy: -8 },
    reward: { kind: 'chest', at: { entrance: true, dx: -14, dy: -5 } },
    name: t('Medalla de las botas', 'Medalla de les botes'),
  },
  {
    id: 'medalla-eco',
    region: 'montes-tablas',
    npc: 'eco',
    op: '×',
    theirs: 4,
    mine: 8,
    half: { zone: 'paso-cristales', dx: -1, dy: -7 },
    reward: { kind: 'chest', at: { place: 'piedra-tablas', dx: 7, dy: -4 } },
    name: t('Medalla del eco', "Medalla de l'eco"),
  },
  {
    id: 'medalla-nieve',
    region: 'montes-tablas',
    npc: 'bolita',
    op: '×',
    theirs: 7,
    mine: 7,
    half: { place: 'arena-montes', dx: 17, dy: 8 },
    reward: { kind: 'creature', creature: 'multiplus-cumbre', at: { place: 'arena-montes', dx: -6, dy: 6 } },
    name: t('Medalla de la nieve', 'Medalla de la neu'),
  },
  // Lago del Reparto: el divisor que falta (la mitad del vecino es lo que se reparte).
  {
    id: 'medalla-remo',
    region: 'lago-reparto',
    npc: 'remo',
    op: '÷',
    theirs: 24,
    mine: 4,
    half: { place: 'muelle-lago', dx: -17, dy: 6 },
    reward: { kind: 'chest', at: { entrance: true, dx: 3, dy: 4 } },
    name: t('Medalla del barquero', 'Medalla del barquer'),
  },
  {
    id: 'medalla-nacar',
    region: 'lago-reparto',
    npc: 'nacar',
    op: '÷',
    theirs: 45,
    mine: 5,
    half: { zone: 'cala-compuertas', dx: 3, dy: 6 },
    reward: { kind: 'chest', at: { place: 'faro-lago', dx: -4, dy: 8 } },
    name: t('Medalla de la concha', 'Medalla de la petxina'),
  },
  {
    id: 'medalla-ola',
    region: 'lago-reparto',
    npc: 'rizo',
    op: '÷',
    theirs: 70,
    mine: 10,
    half: { place: 'arena-lago', dx: -6, dy: -4 },
    reward: { kind: 'creature', creature: 'repartus-ola', at: { place: 'arena-lago', dx: 13, dy: -6 } },
    name: t('Medalla de la ola', "Medalla de l'onada"),
  },
  // Valle del Mercado: lo que falta hasta 100 (céntimos de un metro o euros de un billete), como el cambio.
  {
    id: 'medalla-merce',
    region: 'valle-mercado',
    npc: 'merce',
    op: '+',
    theirs: 70,
    mine: 30,
    half: { place: 'plaza-mercado', dx: 12, dy: 4 },
    reward: { kind: 'chest', at: { entrance: true, dx: 3, dy: -4 } },
    name: t('Medalla de la tendera', 'Medalla de la botiguera'),
  },
  {
    id: 'medalla-teo',
    region: 'valle-mercado',
    npc: 'teo',
    op: '+',
    theirs: 50,
    mine: 50,
    half: { place: 'castillo-mercado', dx: 1, dy: 5 },
    reward: { kind: 'chest', at: { place: 'castillo-mercado', dx: 7, dy: 5 } },
    name: t('Medalla del telar', 'Medalla del teler'),
  },
  {
    id: 'medalla-ona',
    region: 'valle-mercado',
    npc: 'ona',
    op: '+',
    theirs: 80,
    mine: 20,
    half: { zone: 'fuente-cantaros', dx: 3, dy: 4 },
    reward: { kind: 'chest', at: { place: 'plaza-mercado', dx: -1, dy: -3 } },
    name: t('Medalla del cántaro', 'Medalla del càntir'),
  },
  // Costa de los Espejos: dos mitades que juntas dan la vuelta entera al borde de 18 palitos.
  {
    id: 'medalla-albert',
    region: 'costa-espejos',
    npc: 'albert',
    op: '+',
    theirs: 7,
    mine: 11,
    half: { place: 'puerto-faro', dx: 12, dy: 4 },
    reward: { kind: 'chest', at: { entrance: true, dx: 3, dy: -4 } },
    name: t('Medalla del faro', 'Medalla del far'),
  },
  {
    id: 'medalla-nerea',
    region: 'costa-espejos',
    npc: 'nerea',
    op: '+',
    theirs: 6,
    mine: 12,
    half: { place: 'castillo-espejos', dx: 1, dy: 5 },
    reward: { kind: 'chest', at: { place: 'castillo-espejos', dx: 7, dy: 5 } },
    name: t('Medalla de la red', 'Medalla de la xarxa'),
  },
  {
    id: 'medalla-lia',
    region: 'costa-espejos',
    npc: 'lia',
    op: '+',
    theirs: 4,
    mine: 14,
    half: { zone: 'charcas-espejo', dx: 4, dy: 4 },
    reward: { kind: 'chest', at: { place: 'puerto-faro', dx: -1, dy: -3 } },
    name: t('Medalla de la charca', 'Medalla de la bassa'),
  },
  // Cumbres del Viento: dos mitades que juntas son el total de la tabla (20).
  {
    id: 'medalla-estela',
    region: 'cumbres-viento',
    npc: 'estela',
    op: '+',
    theirs: 7,
    mine: 13,
    half: { place: 'refugio-cumbres', dx: -2, dy: -3 },
    reward: { kind: 'chest', at: { entrance: true, dx: -6, dy: -2 } },
    name: t('Medalla de la estrella', 'Medalla de l’estrella'),
  },
  {
    id: 'medalla-bernat',
    region: 'cumbres-viento',
    npc: 'bernat',
    op: '+',
    theirs: 4,
    mine: 16,
    half: { place: 'observatorio-nubes', dx: 1, dy: 5 },
    reward: { kind: 'chest', at: { place: 'observatorio-nubes', dx: 7, dy: 5 } },
    name: t('Medalla del rebaño', 'Medalla del ramat'),
  },
  {
    id: 'medalla-bolita',
    region: 'cumbres-viento',
    npc: 'bolita',
    op: '+',
    theirs: 3,
    mine: 17,
    half: { place: 'veleta-cumbres', dx: -2, dy: 2 },
    reward: { kind: 'chest', at: { place: 'arena-cumbres', dx: 12, dy: 4 } },
    name: t('Medalla de la cometa', 'Medalla de l’estel'),
  },
];

export function getMedal(id: string): MedalDefinition | undefined {
  return MEDALS.find((m) => m.id === id);
}

export function medalsIn(region: string): MedalDefinition[] {
  return MEDALS.filter((m) => m.region === region);
}

/** El número de la medalla entera (10, 100, el producto o el cociente). */
export function medalWhole(m: MedalDefinition): number {
  return medalJoin(m, m.mine);
}

/** Lo que dan la mitad del vecino y otra mitad juntas. Al dividir puede no ser entero (no se reparte justo). */
export function medalJoin(m: MedalDefinition, half: number): number {
  if (m.op === '+') return m.theirs + half;
  if (m.op === '×') return m.theirs * half;
  return m.theirs / half;
}

/** ¿Encaja esa mitad con la del vecino? */
export function medalFits(m: MedalDefinition, half: number): boolean {
  return medalJoin(m, half) === medalWhole(m);
}

export interface MedalsState {
  /** Medallas cuya mitad ya ha encontrado el niño (ids). */
  halves: string[];
  /** Medallas encajadas. */
  done: string[];
  /** Medallas cuyo premio ya se ha recogido. */
  claimed: string[];
}

export const NEW_MEDALS: MedalsState = { halves: [], done: [], claimed: [] };

/** Mitades que lleva en la mochila: encontradas y aún sin encajar. */
export function halvesInBag(state: MedalsState): MedalDefinition[] {
  return MEDALS.filter((m) => state.halves.includes(m.id) && !state.done.includes(m.id));
}

/** Recoger una mitad del mapa. No muta. */
export function pickHalf(state: MedalsState, id: string): MedalsState {
  if (!getMedal(id) || state.halves.includes(id)) return state;
  return { ...state, halves: [...state.halves, id] };
}

/**
 * Probar una mitad de la mochila (`half` = id de su medalla) con la del vecino de `medal`.
 * Si no encaja, el estado no cambia: no se pierde nada.
 */
export function tryMedal(state: MedalsState, medal: string, half: string): { state: MedalsState; fits: boolean } {
  const m = getMedal(medal);
  const h = getMedal(half);
  if (!m || !h || state.done.includes(medal) || !state.halves.includes(half) || state.done.includes(half)) return { state, fits: false };
  if (!medalFits(m, h.mine) || h.id !== m.id) return { state, fits: false };
  return { state: { ...state, done: [...state.done, medal] }, fits: true };
}

/** Premio recogido (el cofre abierto o la criatura rescatada). */
export function claimMedal(state: MedalsState, id: string): MedalsState {
  if (!state.done.includes(id) || state.claimed.includes(id)) return state;
  return { ...state, claimed: [...state.claimed, id] };
}

/** Lee el guardado sin fiarse: ids que no existen fuera, y nada encajado sin su mitad ni premio sin medalla. */
export function parseMedals(raw: unknown): MedalsState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return NEW_MEDALS;
  const r = raw as Record<string, unknown>;
  const ids = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && getMedal(x) !== undefined))] : []);
  const halves = ids(r.halves);
  const done = ids(r.done).filter((id) => halves.includes(id));
  const claimed = ids(r.claimed).filter((id) => done.includes(id));
  return { halves, done, claimed };
}

/** Comprueba los datos: errores en castellano, vacío si todo está bien. */
export function validateMedals(regions: readonly { id: string; npcs: Partial<Record<CharacterId, unknown>> }[], medals: readonly MedalDefinition[] = MEDALS): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const m of medals) {
    if (seen.has(m.id)) errors.push(`${m.id}: repetida`);
    seen.add(m.id);
    const region = regions.find((r) => r.id === m.region);
    if (!region) errors.push(`${m.id}: la región ${m.region} no existe`);
    else if (region.npcs[m.npc] === undefined) errors.push(`${m.id}: ${m.npc} no vive en ${m.region}`);
    if (!m.name.es.trim() || !m.name.ca.trim()) errors.push(`${m.id}: falta el nombre en es o ca`);
    if (!(Number.isInteger(m.theirs) && Number.isInteger(m.mine) && m.theirs > 0 && m.mine > 0)) errors.push(`${m.id}: números raros`);
    if (medalWhole(m) > 100) errors.push(`${m.id}: la medalla entera pasa de 100`);
    if (m.op === '÷' && m.theirs % m.mine !== 0) errors.push(`${m.id}: la división no es exacta`);
    // Cada mitad solo encaja con la suya, también las de otras regiones.
    for (const other of medals) if (other.id !== m.id && medalFits(m, other.mine)) errors.push(`${m.id}: también encaja la mitad de ${other.id}`);
  }
  for (const region of regions) {
    const here = medals.filter((m) => m.region === region.id);
    if (new Set(here.map((m) => m.npc)).size !== here.length) errors.push(`${region.id}: dos medallas del mismo vecino`);
  }
  return errors;
}
