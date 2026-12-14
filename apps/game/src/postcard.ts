import type { Locale } from '@kalku/exercises';
import { MONTH_NAMES, tr, trf, type StringKey } from './i18n';
import { checkNickname, NICKNAMES } from './nickname';

/**
 * Postal de mi casa (#183): una imagen de la habitación con el personaje y el
 * compañero, para enseñarla en persona. Aquí solo lo que se decide sin dibujar
 * (si sale el apodo, la fecha, el nombre del archivo y los marcos); el dibujo
 * está en `ui/postcardCanvas.ts`. Nada se envía ni se guarda.
 */

/** Tamaño de la imagen: horizontal, A6 (148 × 105 mm) a unos 254 ppp. */
export const POSTCARD = {
  width: 1480,
  height: 1050,
  /** Cada píxel del dibujo de la habitación, 7 de la postal (escala entera: no se emborrona). */
  scale: 7,
} as const;

/**
 * Si el apodo sale en la postal:
 * - `on`: es uno de los apodos propuestos; sale, y se puede quitar.
 * - `off`: lo escribió a mano, de una palabra; no sale, pero se puede poner.
 * - `never`: no hay, tiene dos palabras o más (puede ser un nombre real) o es un aparato de clase.
 */
export type PostcardNicknameMode = 'on' | 'off' | 'never';

export interface PostcardNickname {
  readonly mode: PostcardNicknameMode;
  /** El apodo listo para escribir (vacío si `never`). */
  readonly nickname: string;
}

const norm = (s: string): string => s.trim().toLocaleLowerCase('es');
const PROPOSED = new Set(NICKNAMES.flatMap((n) => [norm(n.es), norm(n.ca)]));

/** Decide si el apodo se ofrece en la postal según de dónde sale (debate de #183). */
export function postcardNickname(raw: string | null | undefined, classDevice: boolean): PostcardNickname {
  if (classDevice || !raw) return { mode: 'never', nickname: '' };
  const check = checkNickname(raw);
  if (!check.ok || check.looksLikeName) return { mode: 'never', nickname: '' };
  return { mode: PROPOSED.has(norm(check.nickname)) ? 'on' : 'off', nickname: check.nickname };
}

/** Mes y año con letras («diciembre de 2026» / «desembre de 2026»): sin día ni hora. */
export function postcardDate(date: Date, locale: Locale): string {
  const month = MONTH_NAMES[locale][date.getMonth()] ?? '';
  return trf('postcardDate', locale, { month, year: date.getFullYear() });
}

/** Nombre del archivo: solo la fecha, nunca el apodo. */
export function postcardFileName(date: Date): string {
  return `kalku-postal-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}.png`;
}

export interface PostcardText {
  readonly title: string;
  /** «Zorro y Sumus Brote», «Con Sumus Brote», «Zorro» o vacío. */
  readonly footer: string;
  readonly date: string;
}

/** Todo lo que se escribe en la postal. Nada más: ni nivel, ni región, ni castillos, ni Cifras. */
export function postcardText(opts: { locale: Locale; date: Date; nickname?: string; companion?: string }): PostcardText {
  const { locale, nickname, companion } = opts;
  let footer = '';
  if (nickname && companion) footer = trf('postcardBoth', locale, { name: nickname, companion });
  else if (companion) footer = trf('postcardWith', locale, { companion });
  else if (nickname) footer = nickname;
  return { title: tr('postcardTitle', locale), footer, date: postcardDate(opts.date, locale) };
}

export type PostcardFrameId = 'wood' | 'flowers' | 'stars' | 'waves';

/** Un marco: colores y el adorno que se repite por el borde. Todos libres desde el principio. */
export interface PostcardFrame {
  readonly id: PostcardFrameId;
  readonly name: StringKey;
  /** Fondo del borde, su sombra y el contorno. */
  readonly band: string;
  readonly shade: string;
  readonly outline: string;
  /** Color del papel de dentro y de las letras. */
  readonly paper: string;
  readonly ink: string;
  /** El adorno del borde y sus colores. */
  readonly motif: 'planks' | 'flower' | 'star' | 'wave';
  readonly accent: readonly string[];
}

export const POSTCARD_FRAMES: readonly PostcardFrame[] = [
  { id: 'wood', name: 'postcardFrameWood', band: '#a8703e', shade: '#7c4f2a', outline: '#1c2430', paper: '#fbf3e0', ink: '#3a2a1c', motif: 'planks', accent: ['#c68b52', '#5e3a1e'] },
  { id: 'flowers', name: 'postcardFrameFlowers', band: '#8fcf6a', shade: '#5f9e45', outline: '#1c2430', paper: '#fdf8ec', ink: '#2c4a22', motif: 'flower', accent: ['#f27ea0', '#fff3a0', '#ffffff'] },
  { id: 'stars', name: 'postcardFrameStars', band: '#2e3a78', shade: '#1f2752', outline: '#10142c', paper: '#f4f1ff', ink: '#2e3a78', motif: 'star', accent: ['#ffd84a', '#fff6c4'] },
  { id: 'waves', name: 'postcardFrameWaves', band: '#4aa3d8', shade: '#2f78a8', outline: '#1c2430', paper: '#f0f9ff', ink: '#1f4f72', motif: 'wave', accent: ['#e8f7ff', '#9ad4f2'] },
];

export function postcardFrame(id: PostcardFrameId): PostcardFrame {
  return POSTCARD_FRAMES.find((f) => f.id === id) ?? POSTCARD_FRAMES[0]!;
}
