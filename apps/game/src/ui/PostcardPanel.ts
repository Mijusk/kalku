import type Phaser from 'phaser';
import { randomSeed } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { checkAdultGate, createAdultGate } from '../adultGate';
import { CLASS_DEVICE_KEY, isClassDevice } from '../classDevice';
import { tr } from '../i18n';
import { POSTCARD_FRAMES, postcardFileName, postcardNickname, type PostcardFrame } from '../postcard';
import type { PlayerProgress } from '../progress';
import { NICKNAME_KEY } from '../sync';
import { drawPostcard } from './postcardCanvas';
import { leave } from './transitions';
import { withIcon } from './icons';
import './postcard.css';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, content?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function btn(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', `btn ${className}`, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** ¿Este aparato es de clase? Entonces el apodo nunca sale en la postal. */
function classDeviceNow(): boolean {
  try {
    return isClassDevice(window.location.search, window.sessionStorage) || window.localStorage.getItem(CLASS_DEVICE_KEY) === '1';
  } catch {
    return true;
  }
}

function storedNickname(): string | null {
  try {
    return window.localStorage.getItem(NICKNAME_KEY);
  } catch {
    return null;
  }
}

/** Guarda la postal como PNG con un enlace `blob:` (sin servidor, sin metadatos añadidos). */
function download(canvas: HTMLCanvasElement, date: Date): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = postcardFileName(date);
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
}

/** Imprime solo la postal, a tamaño A6 apaisado (ver `postcard.css`). */
function print(canvas: HTMLCanvasElement): void {
  document.querySelectorAll('.postcard-print').forEach((e) => e.remove());
  const img = el('img', 'postcard-print');
  img.alt = '';
  img.src = canvas.toDataURL('image/png');
  document.body.append(img);
  document.body.classList.add('printing-postcard');
  const cleanup = (): void => {
    img.remove();
    document.body.classList.remove('printing-postcard');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  // Que la imagen esté lista antes de abrir el diálogo.
  if (img.complete) window.print();
  else img.addEventListener('load', () => window.print(), { once: true });
}

/**
 * «Hacer postal» (#183): pantalla completa con la postal grande, cuatro
 * marcos libres, el interruptor del apodo (solo si se puede ofrecer) y
 * «Descargar» e «Imprimir». En Brote, guardar o imprimir lo hace un adulto
 * (la cuenta de adultos). Nada se envía ni se guarda.
 */
export function openPostcardPanel(scene: Phaser.Scene, progress: PlayerProgress): Promise<void> {
  const locale = progress.locale;
  const young = progress.band === 'young';
  const offer = postcardNickname(storedNickname(), classDeviceNow());
  const date = new Date();
  let frame: PostcardFrame = POSTCARD_FRAMES[0]!;
  let withNickname = offer.mode === 'on';
  let unlocked = !young;
  let canvas: HTMLCanvasElement | undefined;

  return new Promise((resolve) => {
    const root = el('div', 'postcard');
    root.dataset.band = progress.band;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'postcard-title');
    root.addEventListener('pointerdown', (e) => e.stopPropagation());

    const title = el('h1', 'postcard-title', tr('postcardOpen', locale));
    title.id = 'postcard-title';
    const preview = el('img', 'postcard-preview');
    preview.alt = tr('postcardAlt', locale);
    const side = el('div', 'postcard-side');

    const redraw = (): void => {
      canvas = drawPostcard(scene, progress, { frame, nickname: withNickname ? offer.nickname : undefined, date, locale });
      preview.src = canvas.toDataURL('image/png');
    };

    const frames = el('div', 'postcard-frames');
    frames.setAttribute('role', 'radiogroup');
    frames.setAttribute('aria-label', tr('postcardFrame', locale));
    const frameButtons = POSTCARD_FRAMES.map((f) => {
      const b = btn(tr(f.name, locale), 'btn-small postcard-frame', () => {
        frame = f;
        sfx('tap');
        paintFrames();
        redraw();
      });
      b.setAttribute('role', 'radio');
      b.style.setProperty('--frame-band', f.band);
      b.dataset.frame = f.id;
      return b;
    });
    const paintFrames = (): void => {
      for (const b of frameButtons) b.setAttribute('aria-checked', String(b.dataset.frame === frame.id));
    };
    frames.append(...frameButtons);
    paintFrames();

    const nick =
      offer.mode === 'never'
        ? undefined
        : (() => {
            const b = btn('', 'btn-small btn-switch postcard-nickname', () => {
              withNickname = !withNickname;
              sfx('tap');
              paintNick();
              redraw();
            });
            b.setAttribute('role', 'switch');
            return b;
          })();
    const paintNick = (): void => {
      if (!nick) return;
      nick.setAttribute('aria-checked', String(withNickname));
      nick.dataset.on = String(withNickname);
      nick.textContent = `${tr('postcardNickname', locale)}: ${tr(withNickname ? 'postcardNicknameOn' : 'postcardNicknameOff', locale)}`;
    };
    paintNick();

    const actions = el('div', 'postcard-actions');
    const family = el('p', 'postcard-family', tr('postcardFamily', locale));
    const done = (): void => {
      window.removeEventListener('keydown', onKey, true);
      leave(root);
      resolve();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      done();
    };
    const back = btn(tr('postcardBack', locale), 'postcard-back', () => {
      sfx('door');
      done();
    });

    /** Los botones de guardar; en Brote, antes, la cuenta de adultos. */
    const paintActions = (): void => {
      if (!unlocked) {
        actions.replaceChildren(
          btn(tr('postcardAskAdult', locale), 'btn-primary postcard-adult', () => {
            sfx('tap');
            showGate();
          }),
        );
        return;
      }
      actions.replaceChildren(
        withIcon(
          btn(tr('postcardDownload', locale), 'btn-primary postcard-download', () => {
            if (!canvas) return;
            sfx('tap');
            download(canvas, date);
          }),
          { icon: 'arrow', dir: 'down' },
          24,
        ),
        btn(tr('postcardPrint', locale), 'postcard-print-btn', () => {
          if (!canvas) return;
          sfx('tap');
          print(canvas);
        }),
      );
    };
    const showGate = (): void => {
      const gate = createAdultGate(randomSeed());
      const input = el('input', 'nickname-input postcard-gate-input');
      input.inputMode = 'numeric';
      input.setAttribute('aria-label', tr('adultsGateAnswer', locale));
      input.placeholder = tr('adultsGateAnswer', locale);
      const feedback = el('p', 'panel-feedback', '');
      feedback.setAttribute('role', 'status');
      const enter = btn(tr('adultsEnter', locale), 'btn-primary', () => {
        if (checkAdultGate(gate, input.value)) {
          unlocked = true;
          paintActions();
          return;
        }
        feedback.textContent = tr('adultsGateWrong', locale);
        feedback.dataset.kind = 'bad';
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') enter.click();
      });
      const cancel = btn(tr('back', locale), 'btn-small', () => paintActions());
      const box = el('div', 'postcard-gate');
      box.append(el('p', 'postcard-gate-title', tr('adultsGateTitle', locale)), el('p', 'postcard-gate-sum', `${gate.a} × ${gate.b}`), input, feedback, enter, cancel);
      actions.replaceChildren(box);
      input.focus();
    };
    paintActions();

    side.append(frames, ...(nick ? [nick] : []), actions, family, back);
    const body = el('div', 'postcard-body');
    body.append(preview, side);
    root.append(title, body);
    document.getElementById('ui')?.append(root);
    window.addEventListener('keydown', onKey, true);
    redraw();
    back.focus({ preventScroll: true });
  });
}
