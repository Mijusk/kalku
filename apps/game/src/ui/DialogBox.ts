import { portraitCanvas } from './spriteCanvas';
import { characterName, fillText, PORTRAITS_BY_CHARACTER, type DialogLine } from '@kalku/content';
import type { Locale, Localized } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr } from '../i18n';
import { hasVoice, speak, stopSpeaking } from '../speech';
import { reducedMotion } from './fx';
import { glyph } from './icons';

export interface DialogOptions {
  locale: Locale;
  nickname: string | undefined;
  /** Lee cada globo en voz alta (ajuste «Voz automática»). */
  voice: boolean;
  /** Botón «Saltar» para las escenas largas. */
  skippable?: boolean;
  /** Se llama al enseñar cada globo (el prólogo cambia de viñeta). */
  onLine?: (index: number) => void;
  /**
   * En el bocadillo de la escena (sobre el juego) en vez de abajo a pantalla
   * entera: en el combate, Uni habla sin tapar el teclado ni las cartas
   * (revisión del 13 dic, «una cosa por pantalla»).
   */
  inScene?: boolean;
}

/** Velocidad del texto letra a letra (ms por letra). */
const TYPE_MS = 22;

let open: HTMLElement | undefined;
/** Cierra el globo que está abierto (como si se acabara): lo usa el «Saltar» del prólogo. */
let closeOpen: (() => void) | undefined;

/** Cierra el diálogo abierto, si hay, y resuelve su promesa. */
export function closeDialog(): void {
  closeOpen?.();
}

/** true mientras hay un diálogo en pantalla (el mapa no mueve al personaje). */
export function dialogOpen(): boolean {
  return open?.isConnected === true;
}

/**
 * Un globo con quien habla ya resuelto: su id (para el estilo), su nombre y su
 * retrato. Sirve para quien no es un personaje de la historia (las sabias y
 * sabios de los castillos).
 */
export interface SpokenLine {
  who: string;
  name: Localized;
  portrait?: () => HTMLCanvasElement;
  text: Localized;
}

/**
 * Enseña los globos de una escena uno detrás de otro, abajo de la pantalla,
 * con el retrato y el nombre de quien habla, en letra clara. El texto sale
 * letra a letra; un toque (o Enter o espacio) lo completa y otro pasa al
 * siguiente. Se resuelve al terminar (o al tocar «Saltar»).
 */
export function playDialog(lines: readonly DialogLine[], options: DialogOptions): Promise<void> {
  return playLines(
    lines.map((line) => {
      const pid = PORTRAITS_BY_CHARACTER[line.who];
      return { who: line.who, name: characterName(line.who), text: line.text, ...(pid ? { portrait: () => portraitCanvas(pid, 'dialog-portrait') } : {}) };
    }),
    options,
  );
}

/** Como `playDialog`, con quien habla ya resuelto (`SpokenLine`). */
export function playLines(lines: readonly SpokenLine[], options: DialogOptions): Promise<void> {
  open?.remove();
  return new Promise((resolve) => {
    if (lines.length === 0) {
      resolve();
      return;
    }
    const { locale } = options;
    const root = document.createElement('div');
    const host = options.inScene ? document.getElementById('game') : null;
    root.className = host ? 'dialog dialog-in-scene' : 'dialog';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-live', 'polite');
    const box = document.createElement('div');
    box.className = 'dialog-box';
    const portrait = document.createElement('div');
    portrait.className = 'dialog-portrait-slot';
    const body = document.createElement('div');
    body.className = 'dialog-body';
    const name = document.createElement('p');
    name.className = 'dialog-name';
    const text = document.createElement('p');
    text.className = 'dialog-text';
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn-primary dialog-next';
    body.append(name, text);
    box.append(portrait, body, next);
    // Un solo icono de «repetir», siempre en la misma esquina del globo (revisión del 13 dic).
    if (hasVoice(locale)) {
      const repeat = document.createElement('button');
      repeat.type = 'button';
      repeat.className = 'dialog-repeat';
      repeat.append(glyph('sound', 36));
      repeat.setAttribute('aria-label', tr('dialogRepeat', locale));
      repeat.addEventListener('click', (e) => {
        e.stopPropagation();
        speak(full, locale);
      });
      box.append(repeat);
    }
    root.append(box);
    if (options.skippable) {
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'btn btn-small dialog-skip';
      skip.textContent = tr('skip', locale);
      skip.addEventListener('click', (e) => {
        e.stopPropagation();
        finish();
      });
      root.append(skip);
    }
    (host ?? document.getElementById('app'))?.append(root);
    open = root;
    closeOpen = () => finish();

    let index = 0;
    let full = '';
    let shown = 0;
    let timer: number | undefined;

    const typing = (): boolean => shown < full.length;

    const show = (): void => {
      const line = lines[index];
      if (!line) return finish();
      full = fillText(line.text[locale], options.nickname, locale);
      const who = line.name[locale];
      name.textContent = who;
      name.hidden = who === '';
      root.dataset.who = line.who;
      portrait.replaceChildren(...(line.portrait ? [line.portrait()] : []));
      portrait.hidden = !line.portrait;
      const last = index === lines.length - 1;
      next.textContent = last ? tr('dialogDone', locale) : tr('dialogNext', locale);
      if (!last) next.append(' ', glyph('arrow', 24));
      options.onLine?.(index);
      if (options.voice) speak(full, locale);
      if (reducedMotion()) {
        shown = full.length;
        text.textContent = full;
        return;
      }
      shown = 0;
      text.textContent = '';
      window.clearInterval(timer);
      timer = window.setInterval(() => {
        shown += 1;
        text.textContent = full.slice(0, shown);
        if (shown % 3 === 0) sfx('talk');
        if (!typing()) window.clearInterval(timer);
      }, TYPE_MS);
    };

    const advance = (): void => {
      if (typing()) {
        // Primer toque: el texto sale entero.
        shown = full.length;
        text.textContent = full;
        window.clearInterval(timer);
        return;
      }
      index += 1;
      if (index >= lines.length) finish();
      else show();
    };

    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        advance();
      }
    };

    function finish(): void {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKey, true);
      stopSpeaking();
      root.remove();
      if (open === root) {
        open = undefined;
        closeOpen = undefined;
      }
      resolve();
    }

    root.addEventListener('click', (e) => {
      e.stopPropagation();
      advance();
    });
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    window.addEventListener('keydown', onKey, true);
    show();
    next.focus();
  });
}
