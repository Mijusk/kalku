import type { CreatureId } from '@kalku/content';
import type { Rng, Slot, SkillId } from '@kalku/exercises';
import type { Point, WildlifeState } from '@kalku/world';

/** Lo que lleva cada criatura visible del mapa: qué es y qué ejercicios hay que resolver. */
export interface WildData {
  creature: CreatureId;
  skill: SkillId;
  slot: Slot;
  /** Brillante: solo cambia el color (#101). */
  shiny?: boolean;
}

/**
 * Estado del mapa que sobrevive al combate: la escena del mapa se recrea al
 * volver, así que posición, criaturas y semilla se guardan en el registro
 * de Phaser (solo en memoria, no se persiste).
 */
export interface WorldState {
  /** Región del mapa: si se cambia de región, el estado guardado ya no vale. */
  region: string;
  tile: Point;
  wildlife: WildlifeState<WildData>;
  rng: Rng;
}

/** De dónde sale un combate de la historia (docs/HISTORIA.md). */
export interface StoryBattle {
  /**
   * first = primer rescate guiado (con las explicaciones de Uni). castle = el
   * combate de una llave de un castillo (hito 11); guardian = el Guardián del trono.
   */
  where: 'wild' | 'first' | 'crystal' | 'boss' | 'castle' | 'guardian';
  crystal?: number;
  /** Castillo y sala de la llave (castle) o castillo del Guardián (guardian). */
  castle?: string;
  room?: string;
  /** Revancha con el Guardián ya ganado: sin nota. */
  rematch?: boolean;
  /** Repetir la prueba con el Guardián ya ganado: con nota (nunca baja). */
  retest?: boolean;
}

/** Datos con los que el mapa lanza un combate. `wandererId` −1 = no es una criatura del mapa. */
export interface EncounterData {
  wandererId: number;
  data: WildData;
  story?: StoryBattle;
}

/** Cómo acabó el último combate, para que el mapa lo cuente en la historia al volver. */
export interface BattleResult {
  won: boolean;
  rescued: boolean;
  story: StoryBattle;
}

export const BATTLE_RESULT_KEY = 'battleResult';

/** Un resultado de la historia que el mapa tiene que enseñar al volver (por ejemplo, la puerta abriéndose tras los acertijos). */
export const PENDING_OUTCOME_KEY = 'pendingOutcome';

export const WORLD_STATE_KEY = 'worldState';

/** Un encargo que avanzó fuera del mapa (los acertijos de Pedrolo) y que el mapa tiene que enseñar al volver. */
export const PENDING_QUEST_KEY = 'pendingQuest';

/** Región a la que se acaba de llegar por primera vez: el mapa nuevo cuenta su llegada. */
export const ARRIVAL_KEY = 'arrival';

/** Cómo acabó lo último que se hizo dentro de un castillo (una llave), para que el plano lo cuente al volver. */
export interface CastleResult {
  castle: string;
  room?: string;
  won: boolean;
  /** Duelo con el Guardián perdido tras recibir su golpe fuerte sin parar: Uni da un consejo en el trono. */
  smashTaken?: boolean;
}

export const CASTLE_RESULT_KEY = 'castleResult';
