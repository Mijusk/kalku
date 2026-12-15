import type { Localized } from '@kalku/exercises';
import type { IconId } from '@kalku/art';
import { castleProgress, getCastle, type CastlesState } from './castles.js';
import { DUEL } from './duel.js';
import { DUEL_UPGRADES, type DuelButtonKind, type DuelUpgrade } from './duelUpgrades.js';
import { HEARTS, maxHearts } from './hearts.js';
import { challengeDamage, KNOWLEDGE, knowledgeMax, nextKnowledgeStep } from './knowledge.js';
import { extraHearts, HEART_PIECES, heartPieces, piecesTowardNext } from './rooms.js';
import type { Band } from './story/scenes.js';

/**
 * «Mis poderes» (#224, debate del 10 dic, tema 2): lo que el niño ya ha ganado
 * aprendiendo, puesto en barras. Nada de esto se compra (regla 1), no hay
 * poder de rapidez (regla 3) y no hay botones de «mejorar».
 *
 * - Corazones: de 6 a 8 con los trocitos de corazón de las salas (`rooms.ts`).
 * - Escudo, Cartas y Cadena: las mejoras de botón de los castillos
 *   (`duelUpgrades.ts`), una fila por botón. Cada fila empieza con una casilla
 *   (lo de partida) y tiene una más por mejora de su botón: un castillo nuevo
 *   con mejora alarga su barra solo.
 * - Saber: habilidades dominadas, con marcas donde sube el reto (`knowledge.ts`).
 *
 * Los comodines no son una barra: no suben ni bajan (`wildcardsPerBattle`).
 */

export type PowerId = 'hearts' | 'shield' | 'cards' | 'chain' | 'knowledge';

export interface PowerRow {
  id: PowerId;
  icon: IconId;
  name: Localized;
  /** Casillas llenas. */
  have: number;
  /** Casillas de la barra. */
  cells: number;
  /** Casillas con marca (en Saber, donde sube el reto). */
  marks: readonly number[];
  /** Lo que hace ahora, en una frase corta. */
  now: Localized;
  /** Dónde se gana lo siguiente, o `undefined` si la barra está llena. */
  next: Localized | undefined;
}

/** Lo que hace falta del progreso para calcular los poderes. */
export interface PowersInput {
  band: Band;
  roomsDone: readonly string[];
  castles: CastlesState;
  /** Saber: la mejor marca de habilidades dominadas (`knowledgeLevel`). */
  knowledge: number;
}

/** Lo que hace cada botón sin ninguna mejora. */
const BASE_LINE: Record<DuelButtonKind, Localized> = {
  shield: { es: 'Escudo azul: para el golpe de este turno.', ca: 'Escut blau: atura el cop d’aquest torn.' },
  cards: { es: 'Dos cartas en cada turno.', ca: 'Dues cartes a cada torn.' },
  chain: {
    es: `La Cadena pega ${DUEL.chain.plain.join(', ').replace(/, (\d+)$/, ' y $1')}.`,
    ca: `La Cadena pica ${DUEL.chain.plain.join(', ').replace(/, (\d+)$/, ' i $1')}.`,
  },
};

const BUTTON_ROW: Record<DuelButtonKind, { id: PowerId; icon: IconId; name: Localized }> = {
  shield: { id: 'shield', icon: 'shield', name: { es: 'Escudo', ca: 'Escut' } },
  cards: { id: 'cards', icon: 'card', name: { es: 'Cartas', ca: 'Cartes' } },
  chain: { id: 'chain', icon: 'bolt', name: { es: 'Cadena', ca: 'Cadena' } },
};

function upgradeNext(u: DuelUpgrade): Localized {
  const castle = getCastle(u.castle)?.name ?? { es: u.castle, ca: u.castle };
  return { es: `Siguiente: ${u.name.es}, en ${castle.es}.`, ca: `Següent: ${u.name.ca}, a ${castle.ca}.` };
}

/** Una fila de botón del duelo: una casilla de partida y una por mejora de ese botón. */
function buttonRow(button: DuelButtonKind, castles: CastlesState): PowerRow {
  const upgrades = DUEL_UPGRADES.filter((u) => u.button === button);
  const won = upgrades.filter((u) => castleProgress(castles, u.castle).won);
  const last = won[won.length - 1];
  const missing = upgrades.find((u) => !won.includes(u));
  return {
    ...BUTTON_ROW[button],
    have: 1 + won.length,
    cells: 1 + upgrades.length,
    marks: [],
    now: last ? { es: `${last.name.es}: ${lowerFirst(last.line.es)}`, ca: `${last.name.ca}: ${lowerFirst(last.line.ca)}` } : BASE_LINE[button],
    next: missing ? upgradeNext(missing) : undefined,
  };
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function heartsRow(band: Band, roomsDone: readonly string[]): PowerRow {
  const pieces = heartPieces(roomsDone);
  const max = maxHearts(band, extraHearts(pieces));
  const toward = piecesTowardNext(pieces);
  const left = toward ? toward.need - toward.have : 0;
  return {
    id: 'hearts',
    icon: 'heart',
    name: { es: 'Corazones', ca: 'Cors' },
    have: max,
    cells: HEARTS.base[band] + HEART_PIECES.maxExtra,
    marks: [],
    now: { es: `Llevas ${max} corazones como máximo.`, ca: `Portes ${max} cors com a màxim.` },
    next: toward
      ? left === 1
        ? { es: 'Siguiente: termina 1 sala más y tendrás un corazón más.', ca: 'Següent: acaba 1 sala més i tindràs un cor més.' }
        : { es: `Siguiente: termina ${left} salas más y tendrás un corazón más.`, ca: `Següent: acaba ${left} sales més i tindràs un cor més.` }
      : undefined,
  };
}

function knowledgeRow(knowledge: number): PowerRow {
  const cells = knowledgeMax();
  const have = Math.min(cells, Math.max(0, Math.floor(knowledge)));
  const step = nextKnowledgeStep(have);
  const left = step ? step.mastered - have : 0;
  return {
    id: 'knowledge',
    icon: 'gem',
    name: { es: 'Saber', ca: 'Saber' },
    have,
    cells,
    marks: KNOWLEDGE.steps.map((s) => s.mastered),
    now: knowledgeNow(have),
    next: step
      ? left === 1
        ? { es: `Siguiente: domina 1 habilidad más y el reto pegará ${step.challenge}.`, ca: `Següent: domina 1 habilitat més i el repte picarà ${step.challenge}.` }
        : { es: `Siguiente: domina ${left} habilidades más y el reto pegará ${step.challenge}.`, ca: `Següent: domina ${left} habilitats més i el repte picarà ${step.challenge}.` }
      : have < cells
        ? { es: 'Cada habilidad que dominas llena una casilla.', ca: 'Cada habilitat que domines omple una casella.' }
        : undefined,
  };
}

function knowledgeNow(have: number): Localized {
  const hit = challengeDamage(have);
  if (have === 0) return { es: `Aún no dominas ninguna habilidad: el reto pega ${hit}.`, ca: `Encara no domines cap habilitat: el repte pica ${hit}.` };
  if (have === 1) return { es: `Dominas 1 habilidad: el reto pega ${hit}.`, ca: `Domines 1 habilitat: el repte pica ${hit}.` };
  return { es: `Dominas ${have} habilidades: el reto pega ${hit}.`, ca: `Domines ${have} habilitats: el repte pica ${hit}.` };
}

/** Las cinco filas de «Mis poderes», en orden: corazones, Escudo, Cartas, Cadena y Saber. */
export function powers(input: PowersInput): PowerRow[] {
  return [heartsRow(input.band, input.roomsDone), buttonRow('shield', input.castles), buttonRow('cards', input.castles), buttonRow('chain', input.castles), knowledgeRow(input.knowledge)];
}

/** Comodines de Uni en un combate normal (la línea fija de debajo de las barras): no suben ni bajan. */
export function wildcardsPerBattle(band: Band): number {
  return DUEL.wildcards.battle[band];
}
