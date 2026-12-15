import { drawGadget, drawGadgetSilhouette, gridToRgba, type Grid } from '@kalku/art';
import {
  BIG_GADGETS,
  SMALL_GADGETS,
  backpackSlots,
  characterName,
  equipBlock,
  equipGadget,
  gadgetAvailable,
  gadgetLevel,
  getBigGadget,
  getGadget,
  getSmallGadget,
  isBigGadget,
  overlapsIn,
  sourceText,
  trickPages,
  unequipGadget,
  type EquipBlock,
  type Gadget,
  type GadgetId,
  type GadgetSlot,
  type PocketColor,
  type TrickPage,
} from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { gadgetProgress, ownedGadgets } from '../gadgetNews';
import { tr, trf, type StringKey } from '../i18n';
import { loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { hasVoice, speak, stopSpeaking } from '../speech';
import { iconButton, richText, withIcon, type Glyph } from './icons';
import { stripIconMarks } from '../iconText';
import './backpack.css';
import { leave } from './transitions';

/**
 * La mochila (debate de la mochila, 10 dic): lo que lleva puesto (los
 * grandes van en la Mano, el Escudo o la Cadena; los pequeños, en bolsillos de
 * colores, uno por color), lo que tiene y lo que aún no (en silueta, con dónde
 * se gana) y, en la segunda pestaña, el cuaderno de trucos con los combos.
 * Nada se compra: todo se gana aprendiendo (regla 1). Pantalla completa, sin
 * huecos, letra clara; el pixel art solo en los dibujos.
 */

const SLOT_ICON: Record<GadgetSlot, string> = { hand: '{icon:hand}', shield: '{icon:shield}', chain: '{icon:bolt}' };
const SLOT_NAME: Record<GadgetSlot, StringKey> = { hand: 'backpackSlotHand', shield: 'backpackSlotShield', chain: 'backpackSlotChain' };
const POCKET_NAME: Record<PocketColor, StringKey> = {
  blue: 'pocketBlue',
  orange: 'pocketOrange',
  purple: 'pocketPurple',
  green: 'pocketGreen',
  brown: 'pocketBrown',
  travel: 'pocketTravel',
};
const BLOCK_TEXT: Record<EquipBlock, StringKey> = {
  notOwned: 'backpackNotOwned',
  full: 'backpackFull',
  sameSlot: 'backpackSameSlot',
  sameColor: 'backpackSameColor',
  travel: 'backpackTravel',
};

export type BackpackTab = 'pack' | 'tricks';

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

/** Un elemento con un texto que puede llevar `{icon:x}`. */
function rich(tag: string, className: string, text: string, locale: Locale): HTMLElement {
  return richText(el(tag, className), text, locale);
}

function btn(text: string, className: string, onClick: () => void, aria?: string, icon?: Glyph): HTMLButtonElement {
  const b = el('button', className, text) as HTMLButtonElement;
  if (icon) withIcon(b, icon, 24);
  b.type = 'button';
  if (aria) b.setAttribute('aria-label', aria);
  b.addEventListener('click', onClick);
  return b;
}

/** Un dibujo como canvas (se escala en pixel art con CSS). */
function art(grid: Grid, className: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = grid.width;
  canvas.height = grid.height;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(grid.width, grid.height);
    image.data.set(gridToRgba(grid));
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}

/** Dónde va: el engarce de un grande o el bolsillo de un pequeño. */
function placeText(g: Gadget, locale: Locale): string {
  if (isBigGadget(g)) return `${SLOT_ICON[g.slot]} ${tr(SLOT_NAME[g.slot], locale)}`;
  return tr(POCKET_NAME[g.color], locale);
}

/** Las páginas del cuaderno que ya se pueden leer y tienen las dos piezas puestas (la chispita). */
export function readyTricks(p: PlayerProgress): number {
  return trickPages(gadgetProgress(p), p.tricks, p.backpack, p.band).filter((t) => t.ready && !t.found).length;
}

export function openBackpackPanel(container: HTMLElement, opts: { tab?: BackpackTab } = {}): Promise<void> {
  const progress = loadProgress();
  const locale = progress.locale;
  const voice = hasVoice(locale);
  let tab: BackpackTab = opts.tab ?? 'pack';
  let selected: GadgetId | undefined;

  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'backpack';
    root.dataset.band = progress.band;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'backpack-title');
    root.addEventListener('pointerdown', (e) => e.stopPropagation());

    const top = el('header', 'backpack-top');
    const title = withIcon(el('h1', 'backpack-title', tr('backpackTitle', locale)), 'bag');
    title.id = 'backpack-title';
    const tabs = el('div', 'backpack-tabs');
    tabs.setAttribute('role', 'tablist');
    const packTab = btn(tr('backpackTabPack', locale), 'backpack-tab', () => show('pack'), undefined, 'bag');
    const trickTab = btn(tr('backpackTabTricks', locale), 'backpack-tab', () => show('tricks'), undefined, 'notebook');
    for (const t of [packTab, trickTab]) t.setAttribute('role', 'tab');
    tabs.append(packTab, trickTab);
    const done = (): void => {
      stopSpeaking();
      window.removeEventListener('keydown', onKey, true);
      leave(root);
      resolve();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      done();
    };
    const close = btn(tr('back', locale), 'btn btn-primary btn-small backpack-close', done);
    top.append(title, tabs, close);

    const body = el('div', 'backpack-body');
    body.setAttribute('role', 'tabpanel');
    root.append(top, body);

    function show(next: BackpackTab): void {
      if (next !== tab) sfx('tap');
      tab = next;
      stopSpeaking();
      render();
    }

    function render(): void {
      packTab.setAttribute('aria-selected', String(tab === 'pack'));
      trickTab.setAttribute('aria-selected', String(tab === 'tricks'));
      const spark = readyTricks(progress);
      richText(trickTab, `{icon:notebook} ${tr('backpackTabTricks', locale)}${spark > 0 ? ' {icon:sparkle}' : ''}`, locale);
      body.replaceChildren(...(tab === 'pack' ? packView() : trickView()));
    }

    /** Lo que tiene, lo que lleva y el detalle del que se ha tocado. */
    function packView(): HTMLElement[] {
      const owned = ownedGadgets(progress);
      const slots = backpackSlots(progress.band, progress.castles);
      const pack = progress.backpack;

      // Lo que lleva puesto: los huecos de grandes y de pequeños, llenos o libres.
      const worn = el('section', 'backpack-worn');
      worn.append(el('h2', 'backpack-h', tr('backpackWorn', locale)));
      const row = el('div', 'backpack-slots');
      const wornIds: (GadgetId | undefined)[] = [
        ...Array.from({ length: slots.big }, (_, i) => pack.big[i]),
        ...Array.from({ length: slots.small }, (_, i) => pack.small[i]),
      ];
      wornIds.forEach((id, i) => {
        const big = i < slots.big;
        const g = id ? getGadget(id) : undefined;
        if (!g || !id) {
          row.append(el('div', 'backpack-slot backpack-slot-empty', tr(big ? 'backpackEmptyBig' : 'backpackEmptySmall', locale)));
          return;
        }
        const card = btn('', `backpack-slot${selected === id ? ' is-selected' : ''}`, () => pick(id), g.name[locale]);
        card.append(art(drawGadget(id), 'backpack-art'), el('span', 'backpack-slot-name', g.name[locale]), rich('span', 'backpack-slot-place', placeText(g, locale), locale));
        if (isBigGadget(g) && levelOf(id) !== 'normal') card.append(rich('span', 'backpack-shiny', '{icon:sparkle}', locale));
        row.append(card);
      });
      worn.append(row);
      for (const line of overlapsIn(pack)) worn.append(rich('p', 'backpack-note', `{icon:bulb} ${line[locale]}`, locale));

      // Lo que tiene y lo que aún no (en silueta): grandes y pequeños.
      const all = el('section', 'backpack-all');
      const list = (title: string, items: readonly Gadget[]): void => {
        all.append(el('h2', 'backpack-h', title));
        const grid = el('div', 'backpack-grid');
        for (const g of items) {
          if (!gadgetAvailable(g)) continue;
          const have = owned.includes(g.id);
          const on = pack.big.includes(g.id as never) || pack.small.includes(g.id as never);
          const item = btn('', `backpack-item${have ? '' : ' is-missing'}${on ? ' is-on' : ''}${selected === g.id ? ' is-selected' : ''}`, () => pick(g.id), have ? g.name[locale] : `${tr('backpackMissing', locale)}: ${g.name[locale]}`);
          item.append(art(have ? drawGadget(g.id) : drawGadgetSilhouette(g.id), 'backpack-art'));
          item.append(el('span', 'backpack-item-name', have ? g.name[locale] : '?'));
          if (on) item.append(rich('span', 'backpack-on', '{icon:check}', locale));
          grid.append(item);
        }
        all.append(grid);
      };
      list(tr('backpackBig', locale), BIG_GADGETS);
      list(tr('backpackSmall', locale), SMALL_GADGETS);
      all.append(rich('p', 'backpack-note', `{icon:castle} ${tr('backpackMore', locale)}`, locale));

      // El tocado sale abajo, siempre a la vista (hoja pegada al borde), también con la pantalla girada.
      const detail = detailView(owned, slots);
      const foot = el('p', 'backpack-foot', tr('backpackFoot', locale));
      const side = el('div', 'backpack-side');
      side.append(worn, ...(selected ? [] : [detail]), foot);
      return [side, all, ...(selected ? [detail] : [])];
    }

    function levelOf(id: GadgetId): 'normal' | 'shiny' | 'gold' {
      const g = getBigGadget(id);
      return g ? gadgetLevel(g, progress.profile, progress.gadgetsShiny) : 'normal';
    }

    /** El artilugio tocado: qué hace, dónde va, cómo se gana y llevar o quitar. */
    function detailView(owned: readonly GadgetId[], slots: { big: number; small: number }): HTMLElement {
      const box = el('section', selected ? 'backpack-detail backpack-sheet' : 'backpack-detail');
      box.setAttribute('aria-live', 'polite');
      const g = selected ? getGadget(selected) : undefined;
      if (!g || !selected) {
        box.append(el('p', 'backpack-hint', tr(owned.length > 0 ? 'backpackPick' : 'backpackNone', locale)));
        return box;
      }
      const id = selected;
      const have = owned.includes(id);
      const head = el('div', 'backpack-detail-head');
      head.append(art(have ? drawGadget(id) : drawGadgetSilhouette(id), 'backpack-art backpack-art-big'));
      const text = el('div', 'backpack-detail-text');
      const name = el('h3', 'backpack-detail-name', g.name[locale]);
      const level = levelOf(id);
      if (have && level !== 'normal') name.append(' ', rich('span', 'backpack-level', `{icon:sparkle} ${tr('gadgetShiny', locale)}`, locale));
      text.append(name, rich('p', 'backpack-detail-place', placeText(g, locale), locale));
      head.append(text);
      box.append(head);
      const shown: string[] = [g.line[locale]];
      if (isBigGadget(g)) shown.push(`{icon:sparkle} ${g.shiny[locale]}`);
      if (!have) shown.push(`{icon:lock} ${sourceText(g.source)[locale]}`);
      for (const line of shown) box.append(rich('p', 'backpack-line', line, locale));
      const lines = shown.map(stripIconMarks);

      const actions = el('div', 'backpack-actions');
      const on = progress.backpack.big.includes(id as never) || progress.backpack.small.includes(id as never);
      if (on) {
        actions.append(btn(tr('backpackTakeOff', locale), 'btn', () => {
          progress.backpack = unequipGadget(progress.backpack, id);
          saved();
        }));
      } else if (have) {
        const block = equipBlock(progress.backpack, id, owned, slots);
        // Si choca con uno solo (el mismo botón, el mismo color o el único hueco), se cambia de un toque.
        const swap = block ? conflictOf(id, block, slots) : undefined;
        const other = swap ? getGadget(swap) : undefined;
        if (swap && other) {
          actions.append(btn(trf('backpackSwap', locale, { name: other.name[locale] }), 'btn btn-primary', () => {
            const freed = unequipGadget(progress.backpack, swap);
            progress.backpack = equipGadget(freed, id, owned, slots);
            sfx('itemGet');
            saved();
          }));
        } else if (block) actions.append(el('p', 'backpack-block', tr(BLOCK_TEXT[block], locale)));
        else
          actions.append(btn(tr('backpackWear', locale), 'btn btn-primary', () => {
            progress.backpack = equipGadget(progress.backpack, id, owned, slots);
            sfx('itemGet');
            saved();
          }));
      }
      if (voice) actions.append(iconButton('sound', 'btn-speaker backpack-speak', () => speak([g.name[locale], ...lines].join('. '), locale), tr('backpackListen', locale)));
      actions.append(iconButton('close', 'btn btn-quiet backpack-unpick', () => pick(id), tr('back', locale)));
      box.append(actions);
      return box;
    }

    /** Con qué choca: el grande del mismo botón, el pequeño del mismo color o, con un solo hueco, el que hay. */
    function conflictOf(id: GadgetId, block: EquipBlock, slots: { big: number; small: number }): GadgetId | undefined {
      const g = getGadget(id);
      if (!g) return undefined;
      const pack = progress.backpack;
      if (isBigGadget(g)) {
        if (block === 'sameSlot') return pack.big.find((b) => getBigGadget(b)?.slot === g.slot);
        return block === 'full' && slots.big === 1 ? pack.big[0] : undefined;
      }
      if (block === 'sameColor') return pack.small.find((x) => getSmallGadget(x)?.color === g.color);
      return block === 'full' && slots.small === 1 ? pack.small[0] : undefined;
    }

    function pick(id: GadgetId): void {
      sfx('tap');
      selected = selected === id ? undefined : id;
      render();
      body.querySelector<HTMLElement>('.backpack-detail .btn')?.focus({ preventScroll: true });
    }

    function saved(): void {
      saveProgress(progress);
      render();
    }

    /** El cuaderno de trucos: una página por combo; en blanco, con la pista, o descubierto. */
    function trickView(): HTMLElement[] {
      const pages = trickPages(gadgetProgress(progress), progress.tricks, progress.backpack, progress.band);
      const intro = el('p', 'backpack-note', tr('tricksIntro', locale));
      const grid = el('div', 'tricks');
      for (const page of pages) grid.append(trickCard(page));
      return [intro, grid];
    }

    function trickCard(page: TrickPage): HTMLElement {
      const c = page.combo;
      const card = el('article', `trick${page.found ? ' is-found' : ''}${page.ready && !page.found ? ' is-ready' : ''}`);
      const pieces = el('div', 'trick-pieces');
      const known = page.found || page.hintKnown;
      c.pieces.forEach((id, i) => {
        if (i > 0) pieces.append(el('span', 'trick-plus', '+'));
        pieces.append(art(page.found ? drawGadget(id) : drawGadgetSilhouette(id), 'backpack-art'));
      });
      card.append(pieces);
      if (page.found) {
        card.append(el('h3', 'trick-name', c.name[locale]), el('p', 'backpack-line', c.line[locale]));
      } else if (known) {
        const by = c.hint.by === 'scholar' ? tr('tricksScholar', locale) : characterName(c.hint.by)[locale];
        card.append(el('h3', 'trick-name', '???'), el('p', 'backpack-line', `«${c.hint.text[locale]}» — ${by}`));
        if (page.ready) card.append(rich('p', 'trick-ready', `{icon:sparkle} ${tr('tricksReady', locale)}`, locale));
      } else {
        card.append(el('h3', 'trick-name', '???'), el('p', 'backpack-line trick-blank', tr('tricksBlank', locale)));
      }
      if (c.band === 'older') card.append(el('p', 'trick-tag', tr('tricksOlder', locale)));
      if (voice && known) {
        const say = page.found ? `${c.name[locale]}. ${c.line[locale]}` : c.hint.text[locale];
        card.append(iconButton('sound', 'btn-speaker backpack-speak', () => speak(say, locale), tr('backpackListen', locale)));
      }
      return card;
    }

    render();
    container.append(root);
    window.addEventListener('keydown', onKey, true);
    close.focus({ preventScroll: true });
  });
}
