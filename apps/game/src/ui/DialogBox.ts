import { portraitCanvas } from './spriteCanvas';
import { characterName, fillText, PORTRAITS_BY_CHARACTER, type DialogLine } from '@kalku/content';
import type { Locale, Localized } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr } from '../i18n';
import { hasVoice, speak, stopSpeaking } from '../speech';
import { reducedMotion } from './fx';
import { glyph } from './icons';
import { FRESH_MS, guardTaps } from './tapGuard';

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
   * Brote con voz (paquete 2, 22 dic 2026): cada globo pasa solo 1,5 s después de que la voz acabe de leerlo.
   * Sin voz (o si no llega a leerse), se queda el «Seguir» de siempre.
   */
  autoAfterVoice?: boolean;
  /**
   * En el bocadillo de la escena (sobre el juego) en vez de abajo a pantalla
   * entera: en el combate, Uni habla sin tapar el teclado ni las cartas
   * (revisión del 13 dic, «una cosa por pantalla»).
   */
  inScene?: boolean;
  /** El niño venía tocando para acelerar la escena: esos toques no pasan el primer globo. */
  guard?: boolean;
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

/** Cierra el globo de la escena, si lo hay (el de abajo, a pantalla entera, se queda). */
export function closeSceneDialog(): void {
  if (open?.isConnected && open.classList.contains('dialog-in-scene')) closeOpen?.();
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
  /** Grito corto: sin «Seguir», pasa solo (ver `DialogLine.shout`). */
  shout?: boolean;
}

/** Un grito sin voz se queda 1,5 s, o más si es largo (lo que tarda en leerse), hasta 4,5 s. */
export function shoutMs(text: string): number {
  return Math.min(4500, Math.max(1500, text.length * 50));
}
/** Tras la voz: medio segundo en un grito, 1,5 s en un globo normal de Brote. */
const AFTER_VOICE_SHOUT_MS = 500;
const AFTER_VOICE_MS = 1500;
/** Margen para la voz en un grito, por si el aparato no avisa de que ha acabado de leer. */
const VOICE_SLACK_MS = 2500;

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
      return { who: line.who, name: characterName(line.who), text: line.text, ...(line.shout ? { shout: true } : {}), ...(pid ? { portrait: () => portraitCanvas(pid, 'dialog-portrait') } : {}) };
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
        say();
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
    if (options.guard) guardTaps(root, FRESH_MS);
    open = root;
    closeOpen = () => finish();

    let index = 0;
    let full = '';
    let shown = 0;
    let timer: number | undefined;
    /** El paso solo de un grito (o de un globo de Brote tras la voz). */
    let auto: number | undefined;
    /** Cada lectura lleva su número: solo la última puede pasar el globo al acabar. */
    let reading = 0;

    const autoNext = (ms: number): void => {
      window.clearTimeout(auto);
      const at = index;
      auto = window.setTimeout(() => {
        if (index !== at || !root.isConnected) return;
        shown = full.length;
        window.clearInterval(timer);
        advance();
      }, ms);
    };

    /** Lee el globo; si pasa solo, al acabar la voz cuenta su espera. */
    const say = (): boolean => {
      const line = lines[index];
      const after = line?.shout ? AFTER_VOICE_SHOUT_MS : options.autoAfterVoice ? AFTER_VOICE_MS : undefined;
      const mine = ++reading;
      return speak(full, locale, after === undefined ? undefined : () => {
        if (mine === reading) autoNext(after);
      });
    };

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
      // Un grito no lleva «Seguir»: pasa solo y un toque lo adelanta (paquete 2, 22 dic 2026).
      next.hidden = line.shout === true;
      root.classList.toggle('dialog-shout', line.shout === true);
      window.clearTimeout(auto);
      options.onLine?.(index);
      const voiced = options.voice && say();
      // Con voz, el grito espera a que acabe; por si el aparato nunca avisa del final, pasa igual un poco después.
      if (line.shout) autoNext(voiced ? shoutMs(full) + VOICE_SLACK_MS : shoutMs(full));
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
      window.clearTimeout(auto);
      reading += 1;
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
    // El globo de la escena (Uni en el combate) no se queda el teclado: el niño sigue escribiendo la
    // respuesta y Intro la comprueba (H28, 22 dic 2026). «Seguir» se puede tocar o alcanzar con el tabulador.
    if (!host) window.addEventListener('keydown', onKey, true);
    show();
    if (!host) next.focus();
  });
}
