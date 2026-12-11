import { CASTLES, characterName, fillText, parsePaperCode, parseSkillList, sceneLines, type Band, type SceneId } from '@kalku/content';
import type { Locale, SkillId } from '@kalku/exercises';

/**
 * Papeles para el aula (#266, #268, #269): lo que dice el enlace de la página
 * `/papel` (qué papel, qué castillo, código de hoja…). No se guarda nada: todo
 * va en el enlace, así se puede volver a imprimir igual.
 */
export type PaperKind = 'guardian' | 'carta' | 'camino';
export const PAPER_KINDS: readonly PaperKind[] = ['guardian', 'carta', 'camino'];

/** Copias de la carta en la hoja: las dos en catalán, en castellano o una de cada. */
export type LetterCopies = 'ca' | 'es' | 'both';

/** De dónde se llega: el panel de docentes o «Para adultos» del juego (para el botón de volver). */
export type PaperFrom = 'docentes' | 'juego';

export interface PaperQuery {
  kind: PaperKind | null;
  castle: string;
  /** Código de hoja del Guardián en papel; `null` si falta o no vale (se pone uno nuevo). */
  code: number | null;
  onlyA: boolean;
  atLevel: SkillId[];
  copies: LetterCopies;
  from: PaperFrom;
}

export function parsePaperQuery(search: string, locale: Locale): PaperQuery {
  const p = new URLSearchParams(search);
  const kind = p.get('que');
  const castle = p.get('castillo');
  const copies = p.get('copias');
  return {
    kind: (PAPER_KINDS as readonly string[]).includes(kind ?? '') ? (kind as PaperKind) : null,
    castle: CASTLES.some((c) => c.id === castle) ? (castle as string) : (CASTLES[0]?.id ?? ''),
    code: parsePaperCode(p.get('hoja')),
    onlyA: p.get('solo-a') === '1',
    atLevel: parseSkillList(p.get('nivel')),
    copies: copies === 'ca' || copies === 'es' || copies === 'both' ? copies : locale,
    from: p.get('desde') === 'juego' ? 'juego' : 'docentes',
  };
}

/** El enlace de un papel (lo que se pone en la barra al cambiar algo). */
export function paperUrl(q: PaperQuery, locale: Locale): string {
  const p = new URLSearchParams();
  if (q.kind) p.set('que', q.kind);
  if (q.kind) p.set('castillo', q.castle);
  if (q.kind === 'guardian') {
    if (q.code !== null) p.set('hoja', String(q.code));
    if (q.onlyA) p.set('solo-a', '1');
    if (q.atLevel.length > 0) p.set('nivel', q.atLevel.join(','));
  }
  if (q.kind === 'carta') p.set('copias', q.copies);
  if (q.from === 'juego') p.set('desde', 'juego');
  p.set('lang', locale);
  return `/papel.html?${p.toString()}`;
}

/** Los idiomas de las dos medias hojas de la carta. */
export function letterLocales(copies: LetterCopies): [Locale, Locale] {
  return copies === 'both' ? ['ca', 'es'] : [copies, copies];
}

/** Un código de hoja nuevo de cuatro cifras a partir de una semilla. */
export function codeFromSeed(seed: number): number {
  return 1000 + ((seed >>> 0) % 9000);
}

/** El enlace que proyecta la escena de una sesión del camino de clase en el modo pizarra. */
export function sceneLink(castle: string, session: number, locale: Locale): string {
  return `/?pizarra&escena=${encodeURIComponent(`${castle}:${session}`)}&lang=${locale}`;
}

/** Cómo se presenta una escena en la guía: quién habla y el principio de lo primero que se dice. */
export function sceneSummary(id: SceneId, locale: Locale, band: Band = 'older', max = 90): string {
  const lines = sceneLines(id, band);
  const who = [...new Set(lines.map((l) => characterName(l.who)[locale]).filter((n) => n !== ''))];
  const first = fillText(lines[0]?.text[locale] ?? '', undefined, locale);
  const excerpt = first.length > max ? `${first.slice(0, max - 1).trimEnd()}…` : first;
  return who.length > 0 ? `${who.join(', ')} · «${excerpt}»` : `«${excerpt}»`;
}
