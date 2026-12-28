import type { Locale } from '@kalku/exercises';
import { isIconId, type IconId } from '@kalku/art';

/**
 * Iconos dentro de una frase (debate «sin emojis», 15 dic 2026): un texto
 * puede llevar `{icon:heart}` donde antes iba un emoji (`{icon:star:off}`: gastado o sin ganar). La interfaz lo pinta
 * como icono en pixel art (`richText` en `ui/icons.ts`); la voz y el lector
 * de pantalla leen la palabra (`plainText`).
 */
export const ICON_MARK = /\{icon:([a-z]+)(:off)?\}/g;

/** Lo que se lee en voz alta en lugar de cada icono. */
export const ICON_WORDS: Record<IconId, Record<Locale, string>> = {
  heart: { es: 'corazón', ca: 'cor' },
  shield: { es: 'escudo', ca: 'escut' },
  bolt: { es: 'rayo', ca: 'llamp' },
  sparkle: { es: 'brillo', ca: 'brillantor' },
  star: { es: 'estrella', ca: 'estrella' },
  pip: { es: 'punto', ca: 'punt' },
  coin: { es: 'Cifras', ca: 'Xifres' },
  gem: { es: 'gema', ca: 'gemma' },
  card: { es: 'carta', ca: 'carta' },
  bulb: { es: 'idea', ca: 'idea' },
  strike: { es: 'ataque', ca: 'atac' },
  charge: { es: 'carga', ca: 'càrrega' },
  boom: { es: 'golpe fuerte', ca: 'cop fort' },
  dizzy: { es: 'mareo', ca: 'mareig' },
  trick: { es: 'manía', ca: 'mania' },
  sleep: { es: 'descanso', ca: 'descans' },
  drop: { es: 'gota', ca: 'gota' },
  pencil: { es: 'lápiz', ca: 'llapis' },
  sound: { es: 'sonido', ca: 'so' },
  check: { es: 'hecho', ca: 'fet' },
  maybe: { es: 'quizá', ca: 'potser' },
  erase: { es: 'borrar', ca: 'esborrar' },
  close: { es: 'cerrar', ca: 'tancar' },
  arrow: { es: 'seguir', ca: 'seguir' },
  book: { es: 'libro', ca: 'llibre' },
  notebook: { es: 'cuaderno', ca: 'quadern' },
  lock: { es: 'cerrado', ca: 'tancat' },
  key: { es: 'llave', ca: 'clau' },
  bag: { es: 'mochila', ca: 'motxilla' },
  bell: { es: 'campana', ca: 'campana' },
  castle: { es: 'castillo', ca: 'castell' },
  map: { es: 'mapa', ca: 'mapa' },
  paw: { es: 'huella', ca: 'petjada' },
  sprout: { es: 'brote', ca: 'brot' },
  repeat: { es: 'repaso', ca: 'repàs' },
  link: { es: 'cadena', ca: 'cadena' },
  mirror: { es: 'espejo', ca: 'mirall' },
  balloon: { es: 'globo', ca: 'globus' },
  pair: { es: 'pareja', ca: 'parella' },
  hand: { es: 'mano', ca: 'mà' },
  gear: { es: 'ajustes', ca: 'ajustos' },
  talk: { es: 'hablar', ca: 'parlar' },
  faceHappy: { es: 'contenta', ca: 'contenta' },
  faceFocused: { es: 'concentrada', ca: 'concentrada' },
  faceTired: { es: 'cansada', ca: 'cansada' },
};

export type IconTextPart = { text: string } | { icon: IconId; off?: true };

/** Trozos de texto e iconos, en orden. Una marca con un nombre que no existe se deja como texto. */
export function splitIconText(text: string): IconTextPart[] {
  const out: IconTextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(ICON_MARK)) {
    const id = m[1];
    if (!isIconId(id)) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push(m[2] ? { icon: id, off: true } : { icon: id });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** El texto con la palabra de cada icono, para la voz y el lector de pantalla. */
export function plainText(text: string, locale: Locale): string {
  return text.replace(ICON_MARK, (all, id: string) => (isIconId(id) ? ICON_WORDS[id][locale] : all));
}

/** El texto sin las marcas de icono (para un `aria-label` cuando no se sabe el idioma). */
export function stripIconMarks(text: string): string {
  return text.replace(ICON_MARK, '').replace(/\s{2,}/g, ' ').trim();
}
