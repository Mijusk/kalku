import { PAIR } from '@kalku/content';
import { createProfile, SKILL_IDS, type MasteryProfile } from '@kalku/exercises';
import { NICKNAMES } from './nickname';

/**
 * Compañeros de pareja guardados en el aparato (#182; Luis, 11 dic: sí, como
 * mucho 3). Solo un apodo de la lista del juego (su posición en `NICKNAMES`,
 * nunca un texto escrito), el curso, la XP y el dominio. Se quedan en este
 * aparato: no pasan por `sync.ts` ni por la cola de envíos (`kalku:queue`), y
 * en un aparato de clase no se crean. Un adulto los borra en «Para adultos».
 */
export const PAIR_KEY = 'kalku:pareja';

export interface PairProfile {
  id: string;
  /** Posición del apodo en `NICKNAMES`. */
  nick: number;
  grade: number;
  xp: number;
  profile: MasteryProfile;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStore(): Store | undefined {
  return typeof localStorage === 'undefined' ? undefined : localStorage;
}

const int = (v: unknown, min: number, max: number): number | undefined => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : undefined);

function parseMastery(raw: unknown): MasteryProfile {
  const profile = createProfile();
  if (typeof raw !== 'object' || raw === null) return profile;
  for (const skill of SKILL_IDS) {
    const r = (raw as Record<string, unknown>)[skill];
    if (typeof r !== 'object' || r === null) continue;
    const { mastery, attempts, correct } = r as Record<string, unknown>;
    const m = typeof mastery === 'number' && Number.isFinite(mastery) ? Math.min(100, Math.max(0, mastery)) : 0;
    const a = int(attempts, 0, 1_000_000) ?? 0;
    const c = Math.min(a, int(correct, 0, 1_000_000) ?? 0);
    profile[skill] = { mastery: m, attempts: a, correct: c };
  }
  return profile;
}

/** Lee los compañeros sin fiarse de lo guardado: lo raro se descarta y nunca hay más de `PAIR.maxProfiles`. */
export function parsePairProfiles(raw: unknown): PairProfile[] {
  const list = typeof raw === 'object' && raw !== null && Array.isArray((raw as { profiles?: unknown }).profiles) ? (raw as { profiles: unknown[] }).profiles : [];
  const out: PairProfile[] = [];
  for (const item of list) {
    if (typeof item !== 'object' || item === null) continue;
    const r = item as Record<string, unknown>;
    const nick = int(r.nick, 0, NICKNAMES.length - 1);
    const grade = int(r.grade, 0, 6);
    if (typeof r.id !== 'string' || r.id.length === 0 || r.id.length > 64 || nick === undefined || grade === undefined) continue;
    if (out.some((p) => p.id === r.id)) continue;
    out.push({ id: r.id, nick, grade, xp: int(r.xp, 0, 100_000_000) ?? 0, profile: parseMastery(r.profile) });
    if (out.length >= PAIR.maxProfiles) break;
  }
  return out;
}

export function loadPairProfiles(store: Store | undefined = defaultStore()): PairProfile[] {
  try {
    const raw = store?.getItem(PAIR_KEY);
    return raw ? parsePairProfiles(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function write(list: readonly PairProfile[], store: Store | undefined): void {
  try {
    if (list.length === 0) store?.removeItem(PAIR_KEY);
    else store?.setItem(PAIR_KEY, JSON.stringify({ profiles: list.slice(0, PAIR.maxProfiles) }));
  } catch {
    // Modo privado o almacenamiento lleno: se juega igual, solo no se guarda.
  }
}

/** Crea un compañero. Devuelve `null` si ya hay `PAIR.maxProfiles`. */
export function addPairProfile(o: { nick: number; grade: number; profile: MasteryProfile; id?: string }, store: Store | undefined = defaultStore()): PairProfile | null {
  const list = loadPairProfiles(store);
  if (list.length >= PAIR.maxProfiles) return null;
  const made: PairProfile = { id: o.id ?? crypto.randomUUID(), nick: o.nick, grade: o.grade, xp: 0, profile: o.profile };
  write([...list, made], store);
  return made;
}

/** Guarda lo que ha aprendido un compañero (su dominio y su XP). Si ya no existe, no hace nada. */
export function savePairProfile(updated: PairProfile, store: Store | undefined = defaultStore()): void {
  const list = loadPairProfiles(store);
  if (!list.some((p) => p.id === updated.id)) return;
  write(
    list.map((p) => (p.id === updated.id ? updated : p)),
    store,
  );
}

export function removePairProfile(id: string, store: Store | undefined = defaultStore()): void {
  write(
    loadPairProfiles(store).filter((p) => p.id !== id),
    store,
  );
}
