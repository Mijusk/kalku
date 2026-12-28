import { bannerAt, FACES, PHRASES, DIRECT_PHRASES, type Face, type PhraseId } from '@kalku/online';
import { drawBanner, drawCharacter, drawLantern, type IconId } from '@kalku/art';
import { CREATURES } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { heroArt } from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { glyph, withIcon, type Glyph } from '../ui/icons';
import type { LiveClass, LiveMate } from './liveClass';
import { lookGadget, mateOutfit } from './look';

/** Las ventanas pequeñas de «Mi clase en directo»: hablar, la ficha de un compañero y contestar. Nunca tapan el mapa entero. */

export const phraseText = (id: PhraseId, locale: Locale): string => tr(`livePhrase_${id}` as StringKey, locale);
export const faceText = (id: Face, locale: Locale): string => tr(`liveFace_${id}` as StringKey, locale);
const FACE_ICON: Readonly<Record<Face, IconId>> = { happy: 'faceHappy', focused: 'faceFocused', tired: 'faceTired' };
export const faceGlyph = (id: Face): Glyph => FACE_ICON[id];

/** El banderín `n` como dibujo para la interfaz. */
export function bannerGlyph(n: number): Glyph {
  const { color, motif } = bannerAt(n);
  return { art: `banner-${color}-${motif}`, draw: () => drawBanner(color, motif) };
}

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `btn btn-small ${className}`;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

/** Una ventana pequeña abajo. Solo hay una a la vez; tocar el mapa la cierra. */
export class LiveSheet {
  private root: HTMLElement | undefined;

  constructor(private readonly host: () => HTMLElement | null) {}

  get open(): boolean {
    return this.root?.isConnected === true;
  }

  close = (): void => {
    this.root?.remove();
    this.root = undefined;
  };

  private show(kind: string, label: string, focus: boolean, ...children: HTMLElement[]): HTMLElement {
    this.close();
    const root = el('div', `live-sheet live-sheet-${kind}`);
    root.setAttribute('role', focus ? 'dialog' : 'status');
    root.setAttribute('aria-label', label);
    root.append(...children);
    // Tocar la ventana no mueve al personaje.
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
    });
    this.host()?.append(root);
    this.root = root;
    if (focus) root.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    return root;
  }

  /** Las seis frases. Las que se le dicen a alguien van a `near`, quien está al lado. */
  phrases(live: LiveClass, locale: Locale, near: LiveMate | undefined): void {
    const grid = el('div', 'live-phrases');
    for (const id of PHRASES) {
      const direct = DIRECT_PHRASES.has(id);
      const b = button(phraseText(id, locale), 'live-phrase', () => {
        sfx('tap');
        live.say(id, direct ? near?.mate.id : undefined);
        this.close();
      });
      if (direct) {
        b.disabled = near === undefined;
        if (near) {
          withIcon(b, bannerGlyph(near.mate.banner), 24);
          b.setAttribute('aria-label', `${trf('liveTo', locale, { name: near.mate.nick })} ${phraseText(id, locale)}`);
        }
      }
      grid.append(b);
    }
    const children = [el('p', 'live-title', tr('liveTalkTitle', locale)), grid];
    if (!near) children.push(el('p', 'live-hint', tr('liveNobody', locale)));
    this.show('talk', tr('liveTalkTitle', locale), true, ...children);
  }

  /** La ficha de un compañero: quién es, qué lleva y qué se le puede decir. Ni una palabra de mates. */
  mate(live: LiveClass, m: LiveMate, locale: Locale): void {
    const { mate } = m;
    const head = el('div', 'live-card-head');
    const outfit = mateOutfit(mate);
    const shoes = mate.shoes ? [mate.shoes] : [];
    const hero = glyph({ art: `card-${mate.id}-${JSON.stringify(mate.outfit)}-${shoes.join()}`, draw: () => drawCharacter(heroArt(outfit, shoes), 0) }, 64);
    const name = el('p', 'live-title', mate.nick);
    withIcon(name, bannerGlyph(mate.banner), 36);
    head.append(hero, name);

    const things = el('ul', 'live-things');
    const thing = (label: string, value: string, g: Glyph): void => {
      const li = el('li', 'live-thing');
      li.append(glyph(g, 36));
      const words = el('span', 'live-thing-words');
      words.append(el('span', 'live-thing-label', label), el('span', 'live-thing-value', value));
      li.append(words);
      things.append(li);
    };
    thing(tr('liveMateBadge', locale), tr(`liveBadge${mate.badge}` as StringKey, locale), { art: `lantern-${mate.badge}`, draw: () => drawLantern(mate.badge) });
    const gadget = lookGadget(mate);
    if (gadget) thing(tr('liveMateCarries', locale), gadget.name[locale], { gadget: gadget.id });
    const creature = CREATURES.find((c) => c.id === mate.companion?.id);
    if (creature) thing(tr('liveMateWith', locale), creature.name[locale], 'paw');

    const say = el('div', 'live-phrases');
    const note = el('p', 'live-hint');
    note.setAttribute('role', 'status');
    for (const id of ['jugamos', 'ahora-no', 'que-chulo'] as const) {
      const b = button(phraseText(id, locale), 'live-phrase', () => {
        sfx('tap');
        live.say(id, DIRECT_PHRASES.has(id) ? mate.id : undefined);
        this.close();
      });
      b.disabled = !live.canTalk();
      say.append(b);
    }
    const quiet = el('div', 'live-quiet');
    // Dos toques: uno para pedirlo y otro para confirmarlo.
    const twice = (key: StringKey, done: StringKey, run: () => void): HTMLButtonElement => {
      let sure = false;
      const b = button(tr(key, locale), 'live-quiet-button', () => {
        if (!sure) {
          sure = true;
          b.textContent = tr('liveSure', locale);
          return;
        }
        run();
        this.show('note', tr(done, locale), false, el('p', 'live-title', tr(done, locale)));
        window.setTimeout(this.close, 2500);
      });
      return b;
    };
    quiet.append(
      twice('liveRest', 'liveRestDone', () => live.rest(mate.id)),
      twice('liveTell', 'liveTellDone', () => live.tell(mate.id)),
    );
    this.show('card', trf('liveMateLabel', locale, { name: mate.nick }), true, head, things, say, note, quiet, button(tr('liveClose', locale), 'live-close', this.close));
  }

  /** Alguien te pregunta «¿Jugamos?». No contestar también vale: se va sola. */
  asked(live: LiveClass, m: LiveMate, locale: Locale): void {
    const text = trf('liveAsk', locale, { name: m.mate.nick });
    const title = withIcon(el('p', 'live-title', text), bannerGlyph(m.mate.banner), 36);
    const no = button(phraseText('ahora-no', locale), 'live-phrase', () => {
      sfx('tap');
      live.say('ahora-no', m.mate.id);
      this.close();
    });
    const { corro } = live.flags;
    const yes = button(tr('liveCorroYes', locale), 'btn-primary live-phrase live-yes', () => {
      sfx('tap');
      live.play(m.mate.id);
      this.close();
    });
    const row = el('div', 'live-phrases');
    row.append(...(corro ? [yes] : []), no);
    this.show('ask', text, false, title, el('p', 'live-hint', tr(corro ? 'liveCorroAsk' : 'liveCorroOff', locale)), row);
    this.fade(20_000);
  }

  /** Alguien cerca pregunta «¿Cómo vas?»: tres caritas, si se quiere. */
  how(live: LiveClass, m: LiveMate, locale: Locale): void {
    const text = trf('liveHow', locale, { name: m.mate.nick });
    const row = el('div', 'live-faces');
    for (const id of FACES) {
      const b = button(faceText(id, locale), 'live-face', () => {
        sfx('tap');
        live.face(id);
        this.close();
      });
      row.append(withIcon(b, faceGlyph(id), 36));
    }
    this.show('how', text, false, withIcon(el('p', 'live-title', text), bannerGlyph(m.mate.banner), 36), row);
    this.fade(8000);
  }

  note(text: string): void {
    this.show('note', text, false, el('p', 'live-title', text));
    this.fade(2500);
  }

  private fade(ms: number): void {
    const mine = this.root;
    window.setTimeout(() => {
      if (mine && this.root === mine) this.close();
    }, ms);
  }
}
