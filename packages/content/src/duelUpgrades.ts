import type { Localized } from '@kalku/exercises';
import { castleProgress, getCastle, type CastlesState } from './castles.js';
import { BASE_KIT, DUEL, type DuelKit } from './duel.js';
import { challengeDamage } from './knowledge.js';

/**
 * Mejoras de los botones del duelo (#214, docs/GUION-3.md, «Cada castillo
 * mejora un botón»). Cada castillo ganado cambia la cara de uno de los tres
 * botones; nunca añade botones. Como salen de los castillos ganados, un
 * guardado viejo las recibe solas (`withCastlesSoFar` da por ganados los
 * castillos que la historia ya dejó atrás). Solo se ganan aprendiendo (regla 1).
 */

export type DuelUpgradeId = 'starCard' | 'redShield' | 'reserve' | 'tableChain' | 'goldShield' | 'halfCells' | 'weightCard' | 'lighthouse' | 'forecast';
/** El botón que cambia: las cartas, el Escudo o la Cadena. */
export type DuelButtonKind = 'cards' | 'shield' | 'chain';

export interface DuelUpgrade {
  id: DuelUpgradeId;
  /** El castillo que la da al ganar a su Guardián. */
  castle: string;
  button: DuelButtonKind;
  name: Localized;
  /** Qué hace, en una frase corta. */
  line: Localized;
}

export const DUEL_UPGRADES: readonly DuelUpgrade[] = [
  {
    id: 'starCard',
    castle: 'castillo-sumas',
    button: 'cards',
    name: { es: 'Carta estrella', ca: 'Carta estrella' },
    line: { es: 'El reto a la primera llena 2 casillas.', ca: 'El repte a la primera omple 2 caselles.' },
  },
  {
    id: 'redShield',
    castle: 'torre-restas',
    button: 'shield',
    name: { es: 'Escudo rojo', ca: 'Escut vermell' },
    line: { es: 'Al parar, devuelve 4 (10 si es golpe fuerte).', ca: 'En aturar, torna 4 (10 si és un cop fort).' },
  },
  {
    id: 'reserve',
    castle: 'castillo-decenas',
    button: 'chain',
    name: { es: 'Reserva del ábaco', ca: 'Reserva de l’àbac' },
    line: { es: 'Con el Chispómetro lleno, los aciertos se guardan para la próxima Cadena.', ca: 'Amb l’Espurnòmetre ple, els encerts es guarden per a la propera Cadena.' },
  },
  {
    id: 'tableChain',
    castle: 'fortaleza-tablas',
    button: 'chain',
    name: { es: 'Cadena en tabla', ca: 'Cadena en taula' },
    line: { es: 'La Cadena pega 6, 12 y 18.', ca: 'La Cadena pica 6, 12 i 18.' },
  },
  {
    id: 'goldShield',
    castle: 'palacio-reparto',
    button: 'shield',
    name: { es: 'Escudo dorado', ca: 'Escut daurat' },
    line: { es: 'Parar a la primera un golpe fuerte cura 1 corazón.', ca: 'Aturar a la primera un cop fort cura 1 cor.' },
  },
  {
    id: 'halfCells',
    castle: 'molino-trozos',
    button: 'chain',
    name: { es: 'Medias casillas', ca: 'Mitges caselles' },
    line: { es: 'Acertar con pista llena media casilla del Chispómetro.', ca: 'Encertar amb pista omple mitja casella de l’Espurnòmetre.' },
  },
  {
    id: 'weightCard',
    castle: 'castillo-mercado',
    button: 'cards',
    name: { es: 'Carta de peso', ca: 'Carta de pes' },
    line: { es: 'La carta de reto pega 4 más.', ca: 'La carta de repte pica 4 més.' },
  },
  {
    // Debate de cuatro (15 dic): sin ventana de tiempo; es una decisión del turno, no un reflejo.
    id: 'lighthouse',
    castle: 'castillo-espejos',
    button: 'shield',
    name: { es: 'Luz de faro', ca: 'Llum de far' },
    line: { es: 'Parar un golpe fuerte deslumbra a la criatura: le devuelve 6.', ca: 'Aturar un cop fort enlluerna la criatura: li torna 6.' },
  },
  {
    // Debate de cuatro (15 dic): como el parte del tiempo, se ve lo que hará la criatura en su próximo turno.
    id: 'forecast',
    castle: 'observatorio-nubes',
    button: 'cards',
    name: { es: 'Previsión de las cartas', ca: 'Previsió de les cartes' },
    line: { es: 'Ves lo que hará la criatura en su próximo turno, como el parte del tiempo.', ca: 'Veus què farà la criatura al seu proper torn, com el temps de la tele.' },
  },
];

/** Lo que pega de más la carta de reto con la Carta de peso (Castillo del Mercado). */
export const WEIGHT_CARD_BONUS = 4;

/** Las mejoras que ya tiene: las de los castillos cuyo Guardián ha ganado. */
export function upgradesWon(castles: CastlesState): DuelUpgrade[] {
  return DUEL_UPGRADES.filter((u) => castleProgress(castles, u.castle).won);
}

/** La mejora que da un castillo, si da alguna. */
export function upgradeOfCastle(castleId: string): DuelUpgrade | undefined {
  return DUEL_UPGRADES.find((u) => u.castle === castleId);
}

/**
 * El kit del duelo con las mejoras ganadas. El Escudo dorado también devuelve,
 * como el rojo. `knowledge`: Saber (habilidades dominadas, mejor marca), que
 * sube el golpe del reto (#223).
 */
export function duelKit(castles: CastlesState, knowledge = 0): DuelKit {
  const won = new Set(upgradesWon(castles).map((u) => u.id));
  return {
    shield: won.has('goldShield') ? 'gold' : won.has('redShield') ? 'red' : BASE_KIT.shield,
    starCard: won.has('starCard'),
    reserve: won.has('reserve'),
    chain: won.has('tableChain') ? DUEL.chain.table : BASE_KIT.chain,
    challenge: challengeDamage(knowledge) + (won.has('weightCard') ? WEIGHT_CARD_BONUS : 0),
    ...(won.has('halfCells') ? { halfCells: true } : {}),
    ...(won.has('lighthouse') ? { light: true } : {}),
    ...(won.has('forecast') ? { forecast: true } : {}),
  };
}

/** Errores de los datos (para el test): cada mejora de un castillo que existe, sin repetir castillo ni id. */
export function validateUpgrades(upgrades: readonly DuelUpgrade[] = DUEL_UPGRADES): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const castles = new Set<string>();
  for (const u of upgrades) {
    if (!getCastle(u.castle)) errors.push(`${u.id}: el castillo ${u.castle} no existe`);
    if (ids.has(u.id)) errors.push(`${u.id}: repetida`);
    if (castles.has(u.castle)) errors.push(`${u.castle}: da dos mejoras`);
    if (!u.name.es || !u.name.ca || !u.line.es || !u.line.ca) errors.push(`${u.id}: falta texto en es o ca`);
    ids.add(u.id);
    castles.add(u.castle);
  }
  return errors;
}
