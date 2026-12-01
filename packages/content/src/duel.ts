import type { Rng } from '@kalku/exercises';
import type { CreatureFamily } from './creatures.js';
import type { Band } from './story/scenes.js';

/**
 * Duelo con estrategia, «Leer al bicho» (1 dic 2026, opción A elegida por
 * Luis): encima de la criatura se ve qué hará en este turno y el niño elige
 * entre varios hechizos para contestarle. Cada hechizo sigue siendo un
 * ejercicio a su nivel y sin reloj.
 *
 * Reglas que no cambian:
 * - Solo un fallo quita corazones (el primero de cada cuenta), como siempre.
 *   Acertar nunca cuesta un corazón: el golpe que anuncia la criatura se
 *   esquiva acertando. El golpe fuerte quita 2 si se falla.
 * - Nada de esto toca Cifras, XP ni dominio: solo cambia lo que pasa en el
 *   combate (cuánto daño, si se cura, si se esconde).
 *
 * Qué hace cada hechizo (al acertar):
 * - Chispa: daño normal (habilidad actual).
 * - Rayo: más daño, con un ejercicio de reto.
 * - Escudo: no hace daño, con un ejercicio de repaso; para el siguiente
 *   golpe y, si es un golpe fuerte, se lo devuelve (rebota).
 * - Enredo (solo 8–12 años): poco daño, pero le frena el plan: no carga, no
 *   se cura y no se puede esconder.
 *
 * Qué puede anunciar la criatura:
 * - Atacar: si fallas, −1 corazón.
 * - Cargar: no hace nada ahora, pero el turno siguiente es un golpe fuerte.
 * - Golpe fuerte: si fallas, −2 corazones. Si tienes escudo, rebota y le hace daño.
 * - Curarse: al acabar el turno recupera vida.
 * - Esconderse: la Chispa y el Rayo no le dan este turno.
 */

export type SpellId = 'chispa' | 'rayo' | 'escudo' | 'enredo';
export type IntentId = 'attack' | 'charge' | 'smash' | 'heal' | 'hide';

/** Números del duelo: único sitio donde viven. Se afinarán en el piloto. */
export const DUEL = {
  /** Daño de cada hechizo al acertar (antes de la debilidad). Fijo: la rapidez no lo cambia (regla 3). */
  damage: { chispa: 8, rayo: 12, escudo: 0, enredo: 4 } as Readonly<Record<SpellId, number>>,
  /** Daño que se lleva la criatura cuando su golpe fuerte rebota en el escudo. */
  bounce: 12,
  /** Vida que recupera al curarse. */
  heal: 8,
  /** Corazones que quita un fallo según lo que anuncia (el primer fallo de cada cuenta). */
  missHearts: { attack: 1, charge: 1, smash: 2, heal: 1, hide: 1 } as Readonly<Record<IntentId, number>>,
} as const;

/** Hechizos de cada edad: los de 5–8 años, tres; los de 8–12, los cuatro. */
export function spellsFor(band: Band): SpellId[] {
  return band === 'young' ? ['chispa', 'rayo', 'escudo'] : ['chispa', 'rayo', 'escudo', 'enredo'];
}

/** Qué ejercicio pide cada hechizo: el de ahora, uno de reto o uno de repaso. */
export function spellSlot(spell: SpellId): 'current' | 'challenge' | 'review' {
  if (spell === 'rayo') return 'challenge';
  if (spell === 'escudo') return 'review';
  return 'current';
}

/**
 * Cómo se comporta cada familia (pesos de lo que anuncia). Los Sumus cargan,
 * los Restus se esconden, los Multiplus cargan y se curan, los Repartus se
 * esconden y se curan y los Problemus cambian de plan. Una familia nueva sin entrada usa `default`.
 */
const BEHAVIOUR: Record<Band, Partial<Record<CreatureFamily, Partial<Record<IntentId, number>>>> & { default: Partial<Record<IntentId, number>> }> = {
  young: {
    sumus: { attack: 6, charge: 4 },
    default: { attack: 7, charge: 3 },
  },
  older: {
    sumus: { attack: 40, charge: 35, heal: 10, hide: 15 },
    restus: { attack: 40, hide: 35, charge: 15, heal: 10 },
    multiplus: { attack: 35, charge: 30, heal: 25, hide: 10 },
    repartus: { attack: 40, hide: 25, heal: 20, charge: 15 },
    problemus: { attack: 25, charge: 25, heal: 25, hide: 25 },
    default: { attack: 45, charge: 25, heal: 15, hide: 15 },
  },
};

/**
 * Jefes: un patrón fijo por fase, que se repite y se puede aprender.
 * El golpe fuerte va siempre detrás de cargar.
 */
const BOSS_PATTERNS: Record<Band, readonly (readonly IntentId[])[]> = {
  young: [
    ['attack', 'charge', 'smash', 'attack'],
    ['charge', 'smash', 'attack', 'attack'],
    ['attack', 'charge', 'smash', 'charge', 'smash'],
  ],
  older: [
    ['attack', 'charge', 'smash', 'heal'],
    ['hide', 'attack', 'charge', 'smash'],
    ['charge', 'smash', 'heal', 'hide', 'attack'],
  ],
};

export interface IntentContext {
  band: Band;
  /** Familia de la criatura, o `boss` para el jefe. */
  who: CreatureFamily | 'boss';
  /** Lo que anunció en el turno anterior (sin nada, es su primer turno). */
  previous: IntentId | undefined;
  /** Si el Enredo le frenó el plan del turno anterior. */
  stopped: boolean;
  /** Si le falta vida (curarse con la vida llena no tiene sentido). */
  hurt: boolean;
  /** Turno dentro de la fase del jefe (desde 0). */
  turn: number;
  /** Fase del jefe (desde 0). */
  phase: number;
  /** Primer combate (tutorial): solo ataca, sin sorpresas. */
  tutorial: boolean;
}

/** Lo que anunciará la criatura en este turno. Con la misma semilla, siempre lo mismo. */
export function nextIntent(ctx: IntentContext, rng: Rng): IntentId {
  if (ctx.tutorial) return 'attack';
  // Tras cargar llega el golpe fuerte, salvo que el Enredo la haya frenado.
  if (ctx.previous === 'charge' && !ctx.stopped) return 'smash';
  if (ctx.who === 'boss') {
    const patterns = BOSS_PATTERNS[ctx.band];
    const pattern = patterns[Math.min(ctx.phase, patterns.length - 1)] ?? ['attack'];
    const planned = pattern[ctx.turn % pattern.length] ?? 'attack';
    // Un golpe fuerte sin carga (porque el Enredo la frenó) se queda en un ataque.
    if (planned === 'smash') return 'attack';
    return planned === 'heal' && !ctx.hurt ? 'attack' : planned;
  }
  // Empieza siempre atacando, para que el primer turno sea fácil de leer.
  if (ctx.previous === undefined) return 'attack';
  const table = BEHAVIOUR[ctx.band];
  const weights = table[ctx.who] ?? table.default;
  const options = (Object.entries(weights) as [IntentId, number][]).filter(([id]) => {
    if (id === 'heal' && !ctx.hurt) return false;
    // No se esconde dos veces seguidas ni carga justo después de un golpe fuerte.
    if (id === 'hide' && ctx.previous === 'hide') return false;
    if (id === 'charge' && ctx.previous === 'smash') return false;
    return true;
  });
  const total = options.reduce((n, [, w]) => n + w, 0);
  let roll = rng.next() * total;
  for (const [id, weight] of options) {
    roll -= weight;
    if (roll < 0) return id;
  }
  return options[options.length - 1]?.[0] ?? 'attack';
}

/** Qué pasa en el combate cuando el niño acierta su hechizo. */
export interface SpellOutcome {
  /** Daño a la criatura (ya con la debilidad). */
  damage: number;
  /** Se ha escondido y la Chispa o el Rayo no le han dado. */
  dodged: boolean;
  /** El Enredo le ha frenado el plan (cargar, curarse o esconderse). */
  stopped: boolean;
  /** El Escudo se levanta. */
  shield: boolean;
}

/** `weak` es el multiplicador de debilidad (1 si no lo es). */
export function castSpell(spell: SpellId, intent: IntentId, weak: number): SpellOutcome {
  const base = DUEL.damage[spell];
  const hidden = intent === 'hide' && (spell === 'chispa' || spell === 'rayo');
  const stopped = spell === 'enredo' && (intent === 'charge' || intent === 'heal' || intent === 'hide');
  return {
    damage: hidden ? 0 : Math.round(base * weak),
    dodged: hidden,
    stopped,
    shield: spell === 'escudo',
  };
}

/**
 * El final del turno, según lo que anunció: un golpe fuerte que no ha caído
 * por un fallo se estrella contra el escudo (rebota) o se esquiva; y si iba a
 * curarse y nadie la ha frenado, se cura.
 */
export interface TurnEnd {
  /** El golpe fuerte rebota en el escudo: daño a la criatura y el escudo se gasta. */
  bounce: number;
  /** El golpe fuerte se esquiva (se acertó y no había escudo). */
  dodgedSmash: boolean;
  /** Vida que recupera. */
  heal: number;
}

export function endTurn(intent: IntentId, input: { stopped: boolean; shield: boolean; smashLanded: boolean }): TurnEnd {
  if (intent === 'smash' && !input.smashLanded) {
    return input.shield ? { bounce: DUEL.bounce, dodgedSmash: false, heal: 0 } : { bounce: 0, dodgedSmash: true, heal: 0 };
  }
  if (intent === 'heal' && !input.stopped) return { bounce: 0, dodgedSmash: false, heal: DUEL.heal };
  return { bounce: 0, dodgedSmash: false, heal: 0 };
}

/**
 * El hechizo que mejor contesta a lo que anuncia (para dar una pista a los de
 * 5–8 años): Escudo contra el golpe fuerte, Enredo contra cargar, curarse o
 * esconderse (si lo tiene) y, si no, Chispa.
 */
export function counterSpell(intent: IntentId, spells: readonly SpellId[]): SpellId {
  if (intent === 'smash' && spells.includes('escudo')) return 'escudo';
  if ((intent === 'charge' || intent === 'heal' || intent === 'hide') && spells.includes('enredo')) return 'enredo';
  if (intent === 'charge' && spells.includes('escudo')) return 'escudo';
  return 'chispa';
}
