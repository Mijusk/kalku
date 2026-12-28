import type { ApartWhy, MateState, Named, TeacherCommand, TeacherView } from '@kalku/online';
import type { Locale } from '@kalku/exercises';
import { tr, trf, type StringKey } from '../i18n';
import { qrSvg } from '../ui/cards';
import { button, switchButton, text } from '../ui/dom';
import { withIcon } from '../ui/icons';
import type { LinkStatus } from './liveClass';
import { bannerGlyph } from './livePanels';
import './teacherPanel.css';

/**
 * El panel de la maestra de «Mi clase en directo»: abrir, parar y cerrar el
 * mapa, ver quién está y atender los avisos.
 *
 * El ordenador de la maestra suele verse en la pizarra, así que lo que señala a
 * un niño (los avisos, quién está separado, quién no ha jugado con nadie) va en
 * «Solo para ti», cerrado hasta que ella lo abre; fuera solo se ve cuántos
 * avisos hay, nunca de quién.
 */
export interface TeacherPanelOptions {
  locale: Locale;
  command: (command: TeacherCommand) => void;
  /** El enlace para que entre otro aparato, si es una sala en un servidor. */
  invite?: string | undefined;
  /** De la hora de la sala a la de verdad (ms). */
  clock?: (at: number) => number;
  /** Volver al mapa (en la clase simulada, el panel se abre encima). */
  onClose?: () => void;
}

const STATE_KEY: Readonly<Record<MateState, StringKey>> = { map: 'roomStateMap', busy: 'roomStateBusy', duel: 'roomStateDuel', away: 'roomStateAway', out: 'roomStateOut' };
const WHY_KEY: Readonly<Record<ApartWhy, StringKey>> = { asked: 'roomWhyAsked', follow: 'roomWhyFollow', teacher: 'roomWhyTeacher' };
/** Un trozo de «Solo para ti». */
type Part = 'notices' | 'split' | 'apart' | 'alone';

export class TeacherPanel {
  readonly root = document.createElement('main');
  private view: TeacherView | undefined;
  private linkStatus: LinkStatus = 'connecting';
  private open = false;
  /** Se ha pedido cerrar el mapa con avisos sin mirar. */
  private closing = false;
  private readonly oldTitle = document.title;

  private readonly state = text('room-state', '');
  private readonly doors = document.createElement('div');
  private readonly mates = document.createElement('ul');
  private readonly privateButton: HTMLButtonElement;
  private readonly privateBox = document.createElement('section');
  private readonly parts: Readonly<Record<Part, HTMLElement>>;
  /** Lo último que se ha pintado en cada sitio: no se toca lo que no cambia, para que un botón no desaparezca bajo el dedo. */
  private readonly painted = new Map<HTMLElement, string>();

  constructor(private readonly o: TeacherPanelOptions) {
    const { locale } = o;
    this.root.className = 'room-panel';
    this.root.lang = locale;
    this.state.setAttribute('role', 'status');
    this.doors.className = 'room-doors';
    this.mates.className = 'room-mates';
    this.privateButton = button('btn room-private-button', '', () => this.toggle(!this.open));
    this.privateBox.className = 'room-private';
    this.privateBox.hidden = true;
    this.privateBox.setAttribute('aria-label', tr('roomPrivate', locale));
    const part = (): HTMLElement => {
      const box = document.createElement('div');
      box.className = 'room-part';
      return box;
    };
    this.parts = { notices: part(), split: part(), apart: part(), alone: part() };
    this.privateBox.append(this.parts.notices, this.parts.split, this.parts.apart, this.parts.alone);

    const title = document.createElement('h1');
    title.className = 'room-title';
    title.textContent = tr('roomTitle', locale);
    const head = document.createElement('header');
    head.className = 'room-head';
    head.append(title, this.state);
    if (o.onClose) head.append(button('btn btn-small', tr('roomBack', locale), o.onClose));
    this.root.append(head, this.doors, this.privateButton, this.privateBox, this.mates);
    if (o.invite) {
      const more = document.createElement('details');
      more.className = 'room-invite';
      const label = document.createElement('summary');
      label.textContent = tr('roomInvite', locale);
      more.append(label, qrSvg(o.invite));
      this.root.append(more);
    }
    window.addEventListener('beforeunload', this.warn);
    this.paint();
  }

  destroy(): void {
    window.removeEventListener('beforeunload', this.warn);
    document.title = this.oldTitle;
    this.root.remove();
  }

  update(view: TeacherView): void {
    this.view = view;
    this.paint();
  }

  setStatus(status: LinkStatus): void {
    this.linkStatus = status;
    this.paint();
  }

  private get unseen(): number {
    return this.view?.told.filter((t) => !t.seen).length ?? 0;
  }

  /** Los avisos no se guardan: antes de salir con alguno sin mirar, el navegador pregunta. */
  private readonly warn = (e: BeforeUnloadEvent): void => {
    if (this.unseen > 0) e.preventDefault();
  };

  private toggle(open: boolean): void {
    this.open = open;
    this.closing = false;
    this.paint();
  }

  // ------------------------------------------------------------ pintar

  /** Vuelve a pintar `box` solo si `key` ha cambiado, y deja el foco donde estaba. */
  private fill(box: HTMLElement, key: unknown, build: () => (Node | string)[]): void {
    const now = JSON.stringify(key);
    if (this.painted.get(box) === now) return;
    this.painted.set(box, now);
    const focus = document.activeElement instanceof HTMLElement && box.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
    box.replaceChildren(...build());
    if (focus) box.querySelector<HTMLElement>(`[data-key="${CSS.escape(focus)}"]`)?.focus();
  }

  private paint(): void {
    const { locale } = this.o;
    const v = this.linkStatus === 'on' ? this.view : undefined;
    const { unseen } = this;
    const here = v?.present.filter((p) => p.state !== 'away').length ?? 0;
    this.state.textContent = !v
      ? tr(this.linkStatus === 'refused' ? 'roomRefused' : 'roomConnecting', locale)
      : `${tr(!v.flags.open ? 'roomClosed' : v.flags.frozen ? 'roomFrozen' : 'roomOpen', locale)} ${here === 1 ? tr('roomCountOne', locale) : trf('roomCount', locale, { n: here })}`;
    this.state.dataset.kind = !v ? 'info' : v.flags.open && !v.flags.frozen ? 'good' : 'stop';
    document.title = `${unseen > 0 ? `(${unseen}) ` : ''}${tr('roomTitle', locale)}`;

    this.fill(this.doors, [v?.flags, this.closing, this.closing && unseen], () => (v ? this.doorButtons(v, unseen) : []));

    this.privateButton.hidden = !v;
    this.privateButton.dataset.unseen = String(unseen > 0);
    this.privateButton.setAttribute('aria-expanded', String(this.open));
    this.privateButton.textContent = `${tr(this.open ? 'roomPrivateHide' : 'roomPrivate', locale)}${unseen === 0 ? '' : ` · ${unseen === 1 ? tr('roomNoticeOne', locale) : trf('roomNoticeMany', locale, { n: unseen })}`}`;
    this.privateBox.hidden = !this.open || !v;
    if (this.open && v) this.paintPrivate(v);

    this.fill(this.mates, v?.present.map(({ id, nick, banner, state }) => [id, nick, banner, state]) ?? [], () =>
      [...(v?.present ?? [])]
        .sort((a, b) => a.nick.localeCompare(b.nick, locale))
        .map((p) => {
          const li = document.createElement('li');
          li.className = 'room-mate';
          li.dataset.state = p.state;
          li.append(this.name(p), text('room-mate-state', tr(STATE_KEY[p.state], locale)));
          return li;
        }),
    );
  }

  /** El apodo con su banderín. */
  private name(p: Named): HTMLElement {
    const span = document.createElement('span');
    span.className = 'room-name';
    span.textContent = p.nick;
    return withIcon(span, bannerGlyph(p.banner), 24);
  }

  private keyed<T extends HTMLElement>(key: string, el: T): T {
    el.dataset.key = key;
    return el;
  }

  private doorButtons({ flags }: TeacherView, unseen: number): HTMLElement[] {
    const { locale, command } = this.o;
    const shut = (): void => {
      this.closing = false;
      command({ t: 'open', on: false });
      this.paint();
    };
    if (this.closing) {
      const ask = text('room-ask', unseen === 1 ? tr('roomCloseAskOne', locale) : trf('roomCloseAsk', locale, { n: unseen }));
      ask.setAttribute('role', 'alert');
      return [ask, this.keyed('see', button('btn btn-primary', tr('roomCloseSee', locale), () => this.toggle(true))), this.keyed('open', button('btn', tr('roomCloseAnyway', locale), shut))];
    }
    if (!flags.open) return [this.keyed('open', button('btn btn-primary', tr('roomDoOpen', locale), () => command({ t: 'open', on: true })))];
    const texts = { on: tr('roomOn', locale), off: tr('roomOff', locale) };
    return [
      this.keyed('freeze', button(`btn ${flags.frozen ? 'btn-primary' : 'btn-rescue'}`, tr(flags.frozen ? 'roomDoGo' : 'roomDoFreeze', locale), () => command({ t: 'freeze', on: !flags.frozen }))),
      this.keyed('phrases', switchButton(tr('roomPhrases', locale), flags.phrases, texts, (on) => command({ t: 'phrases', on }))),
      this.keyed('corro', switchButton(tr('roomCorro', locale), flags.corro, texts, (on) => command({ t: 'corro', on }))),
      this.keyed(
        'open',
        button('btn', tr('roomDoClose', locale), () => {
          if (this.unseen === 0) return shut();
          this.closing = true;
          this.paint();
        }),
      ),
    ];
  }

  private heading(key: StringKey): HTMLElement {
    const h = document.createElement('h2');
    h.className = 'room-subtitle';
    h.textContent = tr(key, this.o.locale);
    return h;
  }

  private paintPrivate(v: TeacherView): void {
    const { locale, command } = this.o;
    const apart = (a: string, b: string): boolean => v.apart.some((p) => (p.a.nick === a && p.b.nick === b) || (p.a.nick === b && p.b.nick === a));

    this.fill(this.parts.notices, [v.told, v.told.map((t) => apart(t.from.nick, t.about.nick))], () => {
      const list = document.createElement('ul');
      list.className = 'room-notices';
      // Primero los que faltan por mirar; dentro, el último arriba.
      for (const t of [...v.told].sort((a, b) => Number(a.seen) - Number(b.seen) || b.n - a.n)) {
        const li = document.createElement('li');
        li.className = 'room-notice';
        li.dataset.seen = String(t.seen);
        const who = document.createElement('p');
        who.className = 'room-notice-who';
        const hour = new Date(this.o.clock?.(t.at) ?? t.at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
        who.append(this.name(t.from), ` ${tr('roomNoticeAbout', locale)} `, this.name(t.about), ` · ${hour}`);
        const row = document.createElement('div');
        row.className = 'room-row';
        if (apart(t.from.nick, t.about.nick)) row.append(text('room-done', tr('roomNoticeApart', locale)));
        else row.append(this.keyed(`split-${t.n}`, button('btn btn-small', tr('roomSplit', locale), () => command({ t: 'apart', a: t.from.nick, b: t.about.nick, on: true }))));
        if (t.seen) row.append(text('room-done', tr('roomSeen', locale)));
        else row.append(this.keyed(`seen-${t.n}`, button('btn btn-small btn-primary', tr('roomDoSeen', locale), () => command({ t: 'seen', n: t.n }))));
        li.append(who, row);
        list.append(li);
      }
      const nothing = v.told.length === 0;
      return [this.heading('roomNotices'), nothing ? text('room-hint', tr('roomNoNotices', locale)) : list, text('room-hint', tr('roomNoticeHelp', locale))];
    });

    const nicks = [...v.present].map((p) => p.nick).sort((a, b) => a.localeCompare(b, locale));
    this.fill(this.parts.split, nicks, () => {
      const old = [...this.parts.split.querySelectorAll('select')].map((s) => s.value);
      const [a, b] = (['roomSplitA', 'roomSplitB'] as const).map((key, i) => {
        const select = this.keyed(key, document.createElement('select'));
        select.className = 'room-select';
        select.setAttribute('aria-label', tr(key, locale));
        select.append(new Option(tr(key, locale), ''), ...nicks.map((n) => new Option(n, n)));
        if (nicks.includes(old[i] ?? '')) select.value = old[i] ?? '';
        select.addEventListener('change', () => ready());
        return select;
      }) as [HTMLSelectElement, HTMLSelectElement];
      const go = this.keyed('split', button('btn btn-small', tr('roomSplit', locale), () => {
        command({ t: 'apart', a: a.value, b: b.value, on: true });
        a.value = b.value = '';
        ready();
      }));
      const ready = (): void => void (go.disabled = a.value === '' || b.value === '' || a.value === b.value);
      ready();
      const row = document.createElement('div');
      row.className = 'room-row';
      row.append(a, b, go);
      return [this.heading('roomSplitTitle'), row, text('room-hint', tr('roomSplitHelp', locale))];
    });

    this.fill(this.parts.apart, v.apart, () => {
      if (v.apart.length === 0) return [];
      const list = document.createElement('ul');
      list.className = 'room-notices';
      for (const p of v.apart) {
        const li = document.createElement('li');
        li.className = 'room-notice';
        const who = document.createElement('p');
        who.className = 'room-notice-who';
        who.append(this.name(p.a), ` ${tr('roomAnd', locale)} `, this.name(p.b), ` · ${tr(WHY_KEY[p.why], locale)}`);
        li.append(who, this.keyed(`join-${p.a.nick}-${p.b.nick}`, button('btn btn-small', tr('roomJoin', locale), () => command({ t: 'apart', a: p.a.nick, b: p.b.nick, on: false }))));
        list.append(li);
      }
      return [this.heading('roomApart'), list];
    });

    // Solo dice algo cuando ya ha jugado alguien: si no, serían todos.
    const alone = v.flags.corro && v.present.some((p) => p.played) ? v.present.filter((p) => !p.played) : [];
    this.fill(this.parts.alone, alone.map((p) => p.nick), () => {
      if (alone.length === 0) return [];
      const names = document.createElement('p');
      names.className = 'room-names';
      names.append(...alone.map((p) => this.name(p)));
      return [this.heading('roomAlone'), names, text('room-hint', tr('roomAloneHelp', locale))];
    });
  }
}
