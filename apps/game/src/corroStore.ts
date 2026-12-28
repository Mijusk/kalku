import { corroForGrade, NEW_CORRO, NEW_TRAINING, parseCorro, parseTraining, trainCorro, type CorroSaved, type CorroTraining } from '@kalku/content';
import { loadPairProfiles } from './pairProfiles';
import type { PlayerProgress } from './progress';

/**
 * Lo del Corro que se guarda **solo en este aparato**: las cuentas para la
 * próxima Lupa, si ya la tiene y los duelos de hoy. No pasa por `sync.ts`, no
 * se envía y no dice quién ganó. Lo de los compañeros guardados va con su id;
 * lo de un invitado o un compañero de clase no se guarda.
 */
export const CORRO_KEY = 'kalku:corro';

export interface CorroStore {
  mine: CorroSaved;
  /** Lo entrenado por cada compañero guardado en el aparato (`pairProfiles.ts`). */
  partners: Readonly<Record<string, CorroTraining>>;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): Store | undefined {
  return typeof localStorage === 'undefined' ? undefined : localStorage;
}

/** Lee lo guardado sin fiarse. `known`: los compañeros que siguen en el aparato; lo de los borrados se va con ellos. */
export function parseCorroStore(raw: unknown, known: readonly string[]): CorroStore {
  if (typeof raw !== 'object' || raw === null) return { mine: NEW_CORRO, partners: {} };
  const { mine, partners } = raw as Record<string, unknown>;
  const out: Record<string, CorroTraining> = {};
  if (typeof partners === 'object' && partners !== null) {
    for (const id of known) if (Object.hasOwn(partners, id)) out[id] = parseTraining((partners as Record<string, unknown>)[id]);
  }
  return { mine: parseCorro(mine), partners: out };
}

export function loadCorro(store: Store | undefined = defaultStore(), known: readonly string[] = loadPairProfiles().map((p) => p.id)): CorroStore {
  try {
    const raw = store?.getItem(CORRO_KEY);
    return parseCorroStore(raw ? JSON.parse(raw) : undefined, known);
  } catch {
    return parseCorroStore(undefined, known);
  }
}

export function saveCorro(saved: CorroStore, store: Store | undefined = defaultStore()): void {
  try {
    store?.setItem(CORRO_KEY, JSON.stringify(saved));
  } catch {
    // Modo privado o almacenamiento lleno: se juega igual, solo no se guarda.
  }
}

export function partnerTraining(saved: CorroStore, id: string): CorroTraining {
  return saved.partners[id] ?? NEW_TRAINING;
}

/** Una cuenta de lo que aprende el dueño de la partida, resuelta en cualquier sitio. Devuelve si con ella ha ganado la Lupa. */
export function trainMine(store: Store | undefined = defaultStore()): boolean {
  const saved = loadCorro(store);
  const out = trainCorro(saved.mine);
  if (out.saved !== saved.mine) saveCorro({ ...saved, mine: out.saved }, store);
  return out.earned;
}

/** ¿Se le enseña el Corro al dueño de esta partida? */
export function corroOpen(progress: Pick<PlayerProgress, 'grade' | 'band'>): boolean {
  return corroForGrade(progress.grade, progress.band);
}
