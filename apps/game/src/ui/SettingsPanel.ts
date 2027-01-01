import type { Locale } from '@kalku/exercises';
import { tr } from '../i18n';
import type { PlayerProgress } from '../progress';
import { AdultsPanel } from './AdultsPanel';
import { leave } from './transitions';

export interface SettingsCallbacks {
  /** Se llama tras cada cambio, con `progress` ya modificado. */
  onChange(): void;
  onClose(): void;
  /** Se borraron los datos del niño: hay que volver a empezar como un niño nuevo. */
  onDeleted(): void;
}

export interface SettingsOptions {
  /**
   * Abierto a mitad de combate: sin el cambio de historia (cambiaba la criatura
   * y el duelo a medias, revisión del 13 dic). Lo demás, igual.
   */
  inBattle?: boolean;
}

/** Pantalla de ajustes en HTML. Botones de 48 px o más; cada cambio se aplica al instante. */
export class SettingsPanel {
  private readonly root: HTMLElement;
  /** Resto de la interfaz, inerte mientras el diálogo está abierto. */
  private readonly inerted: Element[];

  constructor(
    container: HTMLElement,
    private readonly progress: PlayerProgress,
    private readonly callbacks: SettingsCallbacks,
    private readonly options: SettingsOptions = {},
  ) {
    this.root = document.createElement('div');
    this.root.className = 'settings';
    this.root.setAttribute('role', 'dialog');
    this.inerted = Array.from(container.children);
    for (const el of this.inerted) el.setAttribute('inert', '');
    container.append(this.root);
    this.render();
    this.root.querySelector('button')?.focus();
  }

  private render(): void {
    const { progress } = this;
    const locale = progress.locale;
    const s = progress.settings;
    const change = (apply: () => void) => () => {
      // Al repintar se sustituyen los botones: devolvemos el foco al equivalente.
      const buttons = Array.from(this.root.querySelectorAll('button'));
      const focused = buttons.indexOf(document.activeElement as HTMLButtonElement);
      apply();
      this.callbacks.onChange();
      this.render();
      if (focused >= 0) this.root.querySelectorAll('button')[focused]?.focus();
    };

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-primary';
    // «Volver» en una franja pegada abajo: siempre a la vista aunque la lista no quepa.
    const footer = document.createElement('div');
    footer.className = 'settings-footer';
    footer.append(close);
    close.textContent = tr('back', locale);
    close.addEventListener('click', () => {
      leave(this.root);
      for (const el of this.inerted) el.removeAttribute('inert');
      this.callbacks.onClose();
    });

    const adultsButton = document.createElement('button');
    adultsButton.type = 'button';
    adultsButton.className = 'btn btn-small';
    adultsButton.textContent = tr('titleAdults', locale);
    adultsButton.addEventListener('click', () => {
      new AdultsPanel(this.root, locale, {
        onClose: () => this.render(),
        onDeleted: () => {
          this.root.remove();
          for (const el of this.inerted) el.removeAttribute('inert');
          this.callbacks.onDeleted();
        },
      });
    });

    this.root.replaceChildren(
      title(tr('settings', locale)),
      item(tr('languageLabel', locale), [
        choice('Castellano', progress.locale === 'es', change(() => (progress.locale = 'es'))),
        choice('Català', progress.locale === 'ca', change(() => (progress.locale = 'ca'))),
      ]),
      item(tr('timer', locale), [
        choice(tr('on', locale), s.timed, change(() => (s.timed = true))),
        choice(tr('off', locale), !s.timed, change(() => (s.timed = false))),
      ]),
      item(tr('textSize', locale), [
        choice(tr('normal', locale), s.textSize === 'normal', change(() => (s.textSize = 'normal'))),
        choice(tr('large', locale), s.textSize === 'large', change(() => (s.textSize = 'large'))),
      ]),
      item(tr('autoVoice', locale), [
        choice(tr('on', locale), s.autoVoice, change(() => (s.autoVoice = true))),
        choice(tr('off', locale), !s.autoVoice, change(() => (s.autoVoice = false))),
      ]),
      item(tr('lessMotion', locale), [
        choice(tr('on', locale), s.lessMotion, change(() => (s.lessMotion = true))),
        choice(tr('off', locale), !s.lessMotion, change(() => (s.lessMotion = false))),
      ]),
      item(tr('sound', locale), [
        choice(tr('on', locale), s.sound, change(() => (s.sound = true))),
        choice(tr('off', locale), !s.sound, change(() => (s.sound = false))),
      ]),
      item(tr('music', locale), [
        choice(tr('on', locale), s.music, change(() => (s.music = true))),
        choice(tr('off', locale), !s.music, change(() => (s.music = false))),
      ]),
      ...(this.options.inBattle
        ? []
        : [
            item(tr('storyBand', locale), [
              choice(tr('bandYoung', locale), progress.band === 'young', change(() => (progress.band = 'young'))),
              choice(tr('bandOlder', locale), progress.band === 'older', change(() => (progress.band = 'older'))),
            ]),
          ]),
      privacyLink(tr('privacy', locale), locale),
      adultsButton,
      homeButton(tr('titleHome', locale)),
      footer,
    );
  }
}

/** Vuelve a la pantalla de inicio (recarga el juego: todo está guardado). */
function homeButton(label: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn-small';
  b.textContent = label;
  b.addEventListener('click', () => window.location.assign(window.location.pathname));
  return b;
}

/** Enlace a la política de privacidad (página aparte, sin Phaser). */
function privacyLink(label: string, locale: Locale): HTMLAnchorElement {
  const a = document.createElement('a');
  a.className = 'btn btn-small';
  a.href = `/privacidad.html?lang=${locale}`;
  a.textContent = label;
  return a;
}

function title(text: string): HTMLElement {
  const h = document.createElement('p');
  h.className = 'panel-title';
  h.textContent = text;
  return h;
}

let itemCount = 0;

function item(label: string, buttons: HTMLElement[]): HTMLElement {
  const node = document.createElement('div');
  node.className = 'settings-item';
  const l = document.createElement('span');
  l.className = 'settings-label';
  l.id = `settings-label-${itemCount++}`;
  l.textContent = label;
  const row = document.createElement('div');
  row.className = 'row';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-labelledby', l.id);
  row.append(...buttons);
  node.append(l, row);
  return node;
}

function choice(label: string, selected: boolean, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn-small';
  b.textContent = label;
  b.setAttribute('aria-pressed', String(selected));
  b.addEventListener('click', onClick);
  return b;
}

