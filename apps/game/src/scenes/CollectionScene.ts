import Phaser from 'phaser';
import {
  BELLS_TOTAL,
  bellsBack,
  castleProgress,
  CASTLES,
  characterName,
  chooseCompanion,
  EVENTS_ALBUM,
  EXPLORER_RANKS,
  explorerRank,
  FAVORS_SOURCE,
  gemStatus,
  getEvent,
  MEDALS,
  pointsToNextRank,
  regionDone,
  regionOpen,
  regionStory,
  sealsWon,
  scholarLines,
  scholarPlace,
  scholarsInGame,
  shinySprite,
  rescueProgress,
  studyCard,
  studyPoints,
  studyTaskText,
  TREASURE_SOURCES,
  type CastleDefinition,
  type CreatureDefinition,
  type ScholarDefinition,
  growthLeaves,
  growthLevel,
  growthOf,
  growthStage,
  nextLevelAt,
  GROWTH,
  type GrowthStage,
} from '@kalku/content';
import { getSkill } from '@kalku/exercises';
import { drawCastle, drawChest, drawMapSprite, gridToRgba, OBJECT_PX, type Grid } from '@kalku/art';
import type { Locale } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { applySettings, loadProgress, saveProgress } from '../progress';
import { sfx } from '../audio/sound';
import { creatureStageTexture } from '../art/textures';
import { stageName } from '../growthNews';
import { banner } from '../ui/fx';
import { glyph, pips, richText, withIcon } from '../ui/icons';
import { reducedMotion } from '../ui/motion';
import { gemCanvas } from '../ui/gemCanvas';
import { scholarCardCanvas } from '../ui/scholarCanvas';
import { speak } from '../speech';
import { openPowersPanel } from '../ui/PowersPanel';
import { openBackpackPanel, readyTricks } from '../ui/BackpackPanel';
import { albumSections, firstPick, openingSection, turnPage, type AlbumSection } from '../album';
import '../ui/medals.css';
import '../ui/album.css';
import '../ui/scholars.css';

/** Color de la silueta de las criaturas que faltan. */
const SILHOUETTE = '#1b2a1f';

/** Colores de las pestañas del álbum, como separadores de un archivador. */
const TAB_COLORS = ['#ffd166', '#9be08a', '#8fd3ff', '#ffb0cb', '#c9b6ff', '#ffb38a', '#a8e6cf', '#f6a6a6'];

/** Por qué página iba: al volver al álbum en la misma partida se abre por ahí. */
let lastSection: string | undefined;

/** Una pegatina del álbum: su hueco en la página y lo que se ve al tocarla. */
interface Sticker {
  owned: boolean;
  label: string;
  /** Marcas pequeñas en la esquina (brillante, ficha completa, compañera). */
  badges: string;
  picture: () => HTMLCanvasElement;
  detail: () => HTMLElement[];
}

/**
 * Colección como un libro de pegatinas a pantalla completa (antes era una
 * columna a la derecha y la mitad de la pantalla quedaba vacía). Pestañas para
 * cada región, los invitados, las gemas, los tesoros y las medallas; a la
 * izquierda las pegatinas de la página y a la derecha la que se ha tocado, en
 * grande, con su ficha de estudio. En pantallas estrechas se ve una página y la
 * pegatina se abre encima. Solo se mira: no da ventaja en el combate.
 */
/** Ya se le ha dicho en esta sesión que puede elegir un compañero que crezca con él. */
const PICK_TIP_KEY = 'kalku:aviso-companero';
/** Las pestañas ya se han deslizado para enseñar que hay más (una vez por sesión). */
const TABS_PEEK_KEY = 'kalku:pestanas-vistas';

export class CollectionScene extends Phaser.Scene {
  private locale: Locale = 'es';
  private book: HTMLElement | undefined;
  private tabs: { id: string; button: HTMLButtonElement }[] = [];
  private page: HTMLElement | undefined;
  private detail: HTMLElement | undefined;
  private sections: AlbumSection[] = [];
  private section = '';
  private stickers: Sticker[] = [];
  private slots: HTMLButtonElement[] = [];
  private picked = 0;
  /** «Mis poderes» está abierto encima: las teclas del álbum no hacen nada. */
  private powersOpen = false;

  private readonly onKey = (e: KeyboardEvent): void => {
    if (this.powersOpen) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      // Dentro de la página, las flechas mueven entre pegatinas; en el resto, pasan página.
      const inGrid = document.activeElement instanceof HTMLElement && document.activeElement.classList.contains('album-slot');
      if (inGrid) return;
      e.preventDefault();
      this.turn(e.key === 'ArrowRight' ? 1 : -1, true);
    } else if (e.key === 'Escape') {
      if (this.book?.dataset.detail === 'open') this.closeDetail();
      else this.scene.start('world');
    }
  };

  constructor() {
    super('collection');
  }

  create(): void {
    const progress = loadProgress();
    this.locale = progress.locale;
    applySettings(progress.settings);
    this.cameras.main.setBackgroundColor('#1b2a1f');

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();

    this.sections = albumSections(progress);
    this.section = openingSection(this.sections, lastSection, progress.at);

    const book = document.createElement('div');
    book.className = 'album-book';
    book.dataset.detail = 'closed';
    this.book = book;

    const spread = document.createElement('div');
    spread.className = 'album-spread';
    const page = document.createElement('section');
    page.className = 'album-page album-page-left';
    page.id = 'album-page';
    page.setAttribute('role', 'tabpanel');
    const detail = document.createElement('aside');
    detail.className = 'album-page album-detail';
    detail.setAttribute('aria-live', 'polite');
    spread.append(page, detail);
    this.page = page;
    this.detail = detail;

    const tabs = this.tabBar();
    book.append(this.topBar(), tabs, spread);
    ui.append(book);
    this.peekTabs(tabs);
    // Tiene criaturas y ninguna le acompaña: se le dice una vez (#177).
    if (progress.collection.length > 0 && !progress.companion && sessionStorage.getItem(PICK_TIP_KEY) === null) {
      sessionStorage.setItem(PICK_TIP_KEY, '1');
      this.time.delayedCall(600, () => banner(tr('companionPickTip', this.locale), 'info', 3600));
    }
    this.showSection(this.section, 0);

    window.addEventListener('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKey);
      this.book = undefined;
    });
  }

  /** Arriba: cuántas lleva, su rango de exploración y los botones de salir. */
  private topBar(): HTMLElement {
    const locale = this.locale;
    const progress = loadProgress();
    const status = this.sections.filter((s) => s.kind === 'creatures');
    const rescued = status.reduce((n, s) => n + s.have, 0);
    const total = status.reduce((n, s) => n + s.total, 0);
    const shinies = progress.collection.filter((e) => e.shiny !== undefined).length;

    const bar = document.createElement('header');
    bar.className = 'album-top';
    const text = document.createElement('div');
    text.className = 'album-top-text';
    const title = document.createElement('h1');
    title.className = 'album-title';
    richText(title, `${tr('collection', locale)} · ${rescued}/${total} ${tr('collectionCount', locale)}${shinies > 0 ? ` · {icon:sparkle} ${shinies} ${tr('shinyCount', locale)}` : ''}`, locale);
    text.append(title, this.rankLine());

    const actions = document.createElement('div');
    actions.className = 'album-top-actions';
    // Cambiar el personaje cuando quiera, sin perder nada.
    const outfit = document.createElement('button');
    outfit.type = 'button';
    outfit.className = 'btn btn-small';
    outfit.textContent = tr('createChange', locale);
    outfit.addEventListener('click', () => this.scene.start('create', { fromSettings: true }));
    // «Mis poderes» (#224): lo ganado aprendiendo, en barras. Solo se mira.
    const powersButton = document.createElement('button');
    powersButton.type = 'button';
    powersButton.className = 'btn btn-small album-powers';
    powersButton.textContent = tr('powersOpen', locale);
    withIcon(powersButton, 'star', 24);
    powersButton.addEventListener('click', () => {
      sfx('tap');
      void this.openPowers(powersButton);
    });
    // La mochila: los artilugios y el cuaderno de trucos (mochila, 10 dic). La chispita: un truco listo para probar.
    const backpackButton = document.createElement('button');
    backpackButton.type = 'button';
    backpackButton.className = 'btn btn-small album-backpack';
    backpackLabel(backpackButton, locale);
    backpackButton.addEventListener('click', () => {
      sfx('tap');
      void this.openBackpack(backpackButton);
    });
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'btn btn-primary btn-small album-back';
    back.textContent = tr('back', locale);
    back.addEventListener('click', () => this.scene.start('world'));
    actions.append(powersButton, backpackButton, outfit, back);

    bar.append(text, actions);
    return bar;
  }

  /** Abre «Mis poderes» encima del álbum; al cerrar, el foco vuelve al botón. */
  private async openPowers(from: HTMLButtonElement): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    this.powersOpen = true;
    // El álbum de detrás no se puede tocar ni alcanzar con el tabulador mientras está abierto.
    this.book?.setAttribute('inert', '');
    await openPowersPanel(ui, loadProgress());
    this.book?.removeAttribute('inert');
    this.powersOpen = false;
    if (from.isConnected) from.focus();
  }

  /** Abre la mochila encima del álbum; al cerrar, el foco vuelve al botón. */
  private async openBackpack(from: HTMLButtonElement): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    this.powersOpen = true;
    // El álbum de detrás no se puede tocar ni alcanzar con el tabulador mientras está abierto.
    this.book?.setAttribute('inert', '');
    await openBackpackPanel(ui);
    this.book?.removeAttribute('inert');
    this.powersOpen = false;
    backpackLabel(from, this.locale);
    if (from.isConnected) from.focus();
  }

  /** Pestañas: una por página, con un dibujito, el nombre y cuántas lleva. */
  private tabBar(): HTMLElement {
    const nav = document.createElement('div');
    nav.className = 'album-tabs';
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', tr('albumPages', this.locale));
    this.tabs = this.sections.map((section, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'album-tab';
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', 'album-page');
      button.dataset.complete = String(section.complete);
      button.style.setProperty('--tab', TAB_COLORS[index % TAB_COLORS.length] ?? '#fff');
      const name = document.createElement('span');
      name.className = 'album-tab-name';
      name.textContent = this.sectionName(section);
      const count = document.createElement('span');
      count.className = 'album-tab-count';
      richText(count, `${section.complete ? '{icon:star} ' : ''}${section.have}/${section.total}`, this.locale);
      button.append(this.tabIcon(section), name, count);
      button.addEventListener('click', () => {
        if (section.id === this.section) return;
        sfx('tap');
        this.showSection(section.id, index > this.sectionIndex() ? 1 : -1);
      });
      nav.append(button);
      return { id: section.id, button };
    });
    return nav;
  }

  /**
   * Si las pestañas no caben, se deslizan un poco y vuelven, una vez por sesión:
   * así se ve que hay más (en la revisión del 13 dic nadie lo descubría).
   */
  private peekTabs(nav: HTMLElement): void {
    // Con «Menos movimiento» no se mueve: queda la última pestaña difuminada.
    if (reducedMotion() || sessionStorage.getItem(TABS_PEEK_KEY) !== null) return;
    this.time.delayedCall(700, () => {
      const vertical = nav.scrollHeight > nav.clientHeight + 4 && nav.scrollWidth <= nav.clientWidth + 4;
      const room = vertical ? nav.scrollHeight - nav.clientHeight : nav.scrollWidth - nav.clientWidth;
      if (room < 24 || !nav.isConnected) return;
      sessionStorage.setItem(TABS_PEEK_KEY, '1');
      const by = Math.min(room, 72);
      const back = { left: nav.scrollLeft, top: nav.scrollTop };
      nav.scrollBy(vertical ? { top: by, behavior: 'smooth' } : { left: by, behavior: 'smooth' });
      this.time.delayedCall(700, () => nav.scrollTo({ ...back, behavior: 'smooth' }));
    });
  }

  private sectionIndex(id = this.section): number {
    return this.sections.findIndex((s) => s.id === id);
  }

  private sectionName(section: AlbumSection): string {
    const locale = this.locale;
    switch (section.kind) {
      case 'creatures':
        return section.id === EVENTS_ALBUM ? tr('albumEvents', locale) : regionStory(section.id).name[locale];
      case 'seals':
        return tr('sealsTitle', locale);
      case 'scholars':
        return tr('scholarsTitle', locale);
      case 'gems':
        return tr('myGems', locale);
      case 'treasures':
        return tr('treasures', locale);
      case 'medals':
        return tr('medalsTitle', locale);
    }
  }

  /** Dibujito de la pestaña: la primera criatura de la página (en silueta si falta), una gema, un cofre o una medalla. */
  private tabIcon(section: AlbumSection): HTMLCanvasElement {
    let icon: HTMLCanvasElement;
    if (section.kind === 'creatures') {
      const first = section.page.entries.find((e) => e.rescued) ?? section.page.entries[0];
      icon = first ? this.drawCreature(first.creature, first.rescued) : document.createElement('canvas');
    } else if (section.kind === 'gems') {
      const first = gemStatus(loadProgress().gems).find((g) => g.earned) ?? gemStatus([])[0];
      icon = first ? gemCanvas(first.skill, first.earned, '') : document.createElement('canvas');
    } else if (section.kind === 'seals') {
      const castle = CASTLES[0];
      icon = castle ? this.castleCanvas(castle, section.have > 0) : document.createElement('canvas');
    } else if (section.kind === 'scholars') {
      const met = new Set(loadProgress().scholars);
      const first = scholarsInGame().find((s) => met.has(s.id)) ?? scholarsInGame()[0];
      icon = first ? scholarCardCanvas(first.id, met.has(first.id), '') : document.createElement('canvas');
    } else if (section.kind === 'treasures') {
      icon = this.chestCanvas(section.have > 0);
    } else {
      icon = this.medalCanvas(section.have > 0 ? 'whole' : 'none');
    }
    icon.className = 'album-tab-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.removeAttribute('role');
    return icon;
  }

  /** Pasar página con las flechas (o el teclado). */
  private turn(step: 1 | -1, withSound: boolean): void {
    const next = turnPage(this.sections, this.section, step);
    if (next === this.section) return;
    if (withSound) sfx('tap');
    this.closeDetail();
    this.showSection(next, step);
    this.tabs.find((t) => t.id === next)?.button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** Dibuja la página `id`. `direction` es hacia dónde se pasa la hoja (0, sin animación). */
  private showSection(id: string, direction: -1 | 0 | 1, keepPick = false): void {
    const section = this.sections.find((s) => s.id === id);
    const page = this.page;
    if (!section || !page) return;
    this.section = id;
    lastSection = id;
    for (const { id: tabId, button } of this.tabs) {
      const on = tabId === id;
      button.setAttribute('aria-selected', String(on));
      button.tabIndex = on ? 0 : -1;
    }
    this.stickers = this.stickersFor(section);
    if (!keepPick || this.picked >= this.stickers.length) this.picked = firstPick(this.stickers.map((s) => s.owned));

    const head = document.createElement('div');
    head.className = 'album-page-head';
    const prev = this.turnButton(-1);
    const next = this.turnButton(1);
    const titleBox = document.createElement('div');
    const title = document.createElement('h2');
    title.className = 'album-page-title';
    title.textContent = this.sectionName(section);
    const count = document.createElement('p');
    count.className = 'album-page-count';
    count.textContent = `${section.have}/${section.total}`;
    if (section.complete) {
      const sticker = document.createElement('span');
      sticker.className = 'album-sticker';
      richText(sticker, `{icon:star} ${tr('albumComplete', this.locale)}`, this.locale);
      count.append(' ', sticker);
    }
    titleBox.append(title, count);
    head.append(prev, titleBox, next);
    page.setAttribute('aria-label', title.textContent);

    const grid = document.createElement('ul');
    grid.className = 'album-stickers';
    grid.dataset.kind = section.kind;
    this.slots = this.stickers.map((sticker, index) => {
      const li = document.createElement('li');
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'album-slot';
      slot.dataset.owned = String(sticker.owned);
      const picture = sticker.picture();
      picture.classList.add('album-slot-picture');
      const name = document.createElement('span');
      name.className = 'album-slot-name';
      name.textContent = sticker.label;
      slot.append(picture, name);
      if (sticker.badges) {
        const badges = document.createElement('span');
        badges.className = 'album-slot-badges';
        richText(badges, sticker.badges, this.locale);
        badges.setAttribute('aria-hidden', 'true');
        slot.append(badges);
      }
      slot.addEventListener('click', () => {
        sfx('tap');
        this.pick(index, true);
      });
      slot.addEventListener('keydown', (e) => this.moveInGrid(e, index));
      li.append(slot);
      grid.append(li);
      return slot;
    });

    page.replaceChildren(head, grid);
    page.scrollTop = 0;
    if (direction !== 0) {
      page.classList.remove('album-turn-next', 'album-turn-prev');
      void page.offsetWidth;
      page.classList.add(direction > 0 ? 'album-turn-next' : 'album-turn-prev');
    }
    this.pick(this.picked, false);
  }

  private turnButton(step: 1 | -1): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'album-turn-button';
    button.append(glyph({ icon: 'arrow', dir: step > 0 ? 'right' : 'left' }, 36));
    button.setAttribute('aria-label', tr(step > 0 ? 'albumNext' : 'albumPrev', this.locale));
    button.addEventListener('click', () => this.turn(step, true));
    return button;
  }

  /** Flechas dentro de la cuadrícula de pegatinas: de una a la siguiente. */
  private moveInGrid(e: KeyboardEvent, index: number): void {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = this.slots[index + step];
    if (next) next.focus();
    else this.turn(step, true);
  }

  /** Enseña de cerca la pegatina `index`. En pantallas estrechas, `open` la abre encima de la página. */
  private pick(index: number, open: boolean): void {
    const sticker = this.stickers[index];
    const detail = this.detail;
    if (!sticker || !detail) return;
    this.picked = index;
    this.slots.forEach((slot, i) => slot.setAttribute('aria-current', String(i === index)));
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-small album-detail-close';
    close.textContent = tr('studyClose', this.locale);
    withIcon(close, 'close', 24);
    close.addEventListener('click', () => {
      sfx('tap');
      this.closeDetail();
    });
    detail.replaceChildren(close, ...sticker.detail());
    detail.scrollTop = 0;
    if (open && this.book && window.matchMedia('(max-width: 699px)').matches) {
      this.book.dataset.detail = 'open';
      close.focus();
    }
  }

  private closeDetail(): void {
    if (!this.book || this.book.dataset.detail !== 'open') return;
    this.book.dataset.detail = 'closed';
    this.slots[this.picked]?.focus();
  }

  /**
   * Cómo crece (#177): su forma y, de 8 a 12, el nivel y la barra hasta el
   * siguiente; de 5 a 8, hojitas sin números. Debajo, las tres formas (las que
   * aún no tiene, en silueta). Nunca se compara con nadie.
   */
  /** Hacia la brillante (#180): cuántas veces se ha rescatado; de 5 a 8, puntitos en vez de números. */
  private shinyGoal(creature: CreatureDefinition): HTMLElement | undefined {
    const locale = this.locale;
    const progress = loadProgress();
    const goal = rescueProgress(progress.collection.find((e) => e.id === creature.id));
    if (goal.shiny || creature.visitor === true) return undefined;
    const box = document.createElement('p');
    box.className = 'album-shiny-goal';
    if (goal.due) {
      richText(box, trf('shinyGoalDue', locale, { name: creature.name[locale] }), locale);
      return box;
    }
    const young = progress.band === 'young';
    richText(box, young ? tr('shinyGoalYoung', locale) : trf('shinyGoal', locale, { need: goal.need, done: goal.done }), locale);
    if (young) {
      const dots = document.createElement('span');
      dots.className = 'album-shiny-dots';
      dots.setAttribute('aria-label', `${goal.done} / ${goal.need}`);
      dots.append(...pips('pip', goal.done, goal.need));
      box.append(dots);
    }
    return box;
  }

  private growthSection(creature: CreatureDefinition, shiny: boolean): HTMLElement {
    const locale = this.locale;
    const progress = loadProgress();
    const young = progress.band === 'young';
    const count = growthOf(progress.collection, creature.id);
    const stage = growthStage(count);
    const box = document.createElement('section');
    box.className = 'album-growth';
    const title = document.createElement('h3');
    title.className = 'album-growth-title';
    richText(title, `{icon:sprout} ${tr('growthHowTitle', locale)} · ${stageName(stage, locale)}${young ? '' : ` · ${trf('growthLevel', locale, { n: growthLevel(count) })}`}`, locale);
    box.append(title);
    if (count >= GROWTH.max) {
      const full = document.createElement('p');
      full.className = 'album-growth-full';
      richText(full, `{icon:star} ${tr('growthFull', locale)}`, locale);
      box.append(full);
    } else if (young) {
      const leaves = growthLeaves(count);
      if (leaves) {
        const row = document.createElement('p');
        row.className = 'album-growth-leaves';
        row.setAttribute('role', 'img');
        row.setAttribute('aria-label', trf('growthLeaves', locale, { n: leaves.filled, total: leaves.total }));
        row.append(...pips('sprout', leaves.filled, leaves.total));
        box.append(row);
      }
    } else {
      const next = nextLevelAt(count);
      if (next) {
        const bar = document.createElement('progress');
        bar.className = 'album-growth-bar';
        bar.max = next.to - next.from;
        bar.value = count - next.from;
        bar.setAttribute('aria-label', trf('growthLevel', locale, { n: growthLevel(count) + 1 }));
        box.append(bar);
      }
    }
    const forms = document.createElement('div');
    forms.className = 'album-growth-forms';
    for (const s of [1, 2, 3] as const) {
      const fig = document.createElement('figure');
      fig.className = 'album-growth-form';
      fig.dataset.reached = String(s <= stage);
      const pic = this.drawCreature(creature, s <= stage, shiny, s);
      pic.setAttribute('aria-label', s <= stage ? stageName(s, locale) : '?');
      const cap = document.createElement('figcaption');
      cap.textContent = s <= stage ? stageName(s, locale) : '?';
      fig.append(pic, cap);
      forms.append(fig);
    }
    const how = document.createElement('p');
    how.className = 'album-detail-note';
    how.textContent = tr('growthHowNote', locale);
    box.append(forms, how);
    return box;
  }

  /** Las pegatinas de una página del álbum. */
  private stickersFor(section: AlbumSection): Sticker[] {
    switch (section.kind) {
      case 'creatures':
        return section.page.entries.map(({ creature, rescued, shiny }) => this.creatureSticker(creature, rescued, shiny));
      case 'seals':
        return this.sealStickers();
      case 'scholars':
        return this.scholarStickers();
      case 'gems':
        return this.gemStickers();
      case 'treasures':
        return this.treasureStickers();
      case 'medals':
        return this.medalStickers();
    }
  }

  private creatureSticker(creature: CreatureDefinition, rescued: boolean, shiny: boolean): Sticker {
    const locale = this.locale;
    const progress = loadProgress();
    const card = studyCard(progress.study, creature.id);
    const companion = rescued && progress.companion?.id === creature.id;
    return {
      owned: rescued,
      label: rescued ? creature.name[locale] : '?',
      badges: `${shiny ? '{icon:sparkle}' : ''}${card?.complete ? '{icon:star}' : ''}${companion ? '{icon:paw}' : ''}`,
      picture: () => this.drawCreature(creature, rescued, shiny),
      detail: () => this.creatureDetail(creature, rescued, shiny),
    };
  }

  /** La criatura en grande: quién es, si te acompaña y su ficha de estudio. */
  private creatureDetail(creature: CreatureDefinition, rescued: boolean, shiny: boolean): HTMLElement[] {
    const locale = this.locale;
    const progress = loadProgress();
    const out: HTMLElement[] = [];
    const picture = this.drawCreature(creature, rescued, shiny);
    picture.classList.add('album-detail-picture');
    const name = document.createElement('h2');
    name.className = 'album-detail-name';
    name.textContent = rescued ? creature.name[locale] : '?';
    out.push(picture, name);

    const card = studyCard(progress.study, creature.id);
    if (shiny || card?.complete) {
      const tags = document.createElement('p');
      tags.className = 'album-detail-tags';
      if (shiny) {
        const badge = document.createElement('span');
        badge.className = 'album-shiny';
        richText(badge, `{icon:sparkle} ${tr('shinyTag', locale)}`, locale);
        tags.append(badge);
      }
      if (card?.complete) {
        const done = document.createElement('span');
        done.className = 'album-study-done';
        richText(done, `{icon:star} ${tr('studyCompleteTag', locale)}`, locale);
        tags.append(done);
      }
      out.push(tags);
    }

    const about = document.createElement('p');
    about.className = 'album-detail-about';
    about.textContent = rescued ? creature.description[locale] : tr('studyUnknown', locale);
    out.push(about);

    if (rescued) {
      // Compañera: solo compañía por el mapa y en el combate, sin ventaja.
      const on = progress.companion?.id === creature.id;
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'btn btn-small companion-button';
      pick.setAttribute('aria-pressed', String(on));
      richText(pick, tr(on ? 'companionActive' : 'companionChoose', locale), locale);
      pick.addEventListener('click', () => {
        const p = loadProgress();
        p.companion = p.companion?.id === creature.id ? null : (chooseCompanion(p.collection, creature.id) ?? null);
        saveProgress(p);
        sfx(p.companion ? 'quest' : 'tap');
        // Repinta la página (la huella cambia de pegatina) sin moverse de esta.
        const open = this.book?.dataset.detail === 'open';
        this.showSection(this.section, 0, true);
        if (open && this.book) this.book.dataset.detail = 'open';
        this.detail?.querySelector<HTMLButtonElement>('.companion-button')?.focus();
      });
      const note = document.createElement('p');
      note.className = 'album-detail-note';
      note.textContent = tr('companionNote', locale);
      out.push(pick, note, this.growthSection(creature, shiny));
      const goal = this.shinyGoal(creature);
      if (goal) out.push(goal);
    } else {
      // Pista de dónde sale: el evento de las invitadas o lo que hay que practicar.
      const event = creature.guest === undefined ? undefined : getEvent(creature.guest);
      const hint = document.createElement('p');
      hint.className = 'album-detail-hint';
      hint.textContent = creature.visitor === true ? tr('brincoHint', locale) : event ? `${tr('guestHint', locale)}: ${event.name[locale]}` : `${tr('studyHint', locale)}: ${getSkill(creature.skill).name[locale]}`;
      out.push(hint);
    }

    if (card) {
      const study = document.createElement('section');
      study.className = 'album-study';
      const title = document.createElement('h3');
      title.className = 'album-study-title';
      richText(title, `{icon:book} ${tr('studyTitle', locale)} · ${card.done}/${card.tasks.length}`, locale);
      const list = document.createElement('ul');
      list.className = 'study-tasks';
      for (const { task, done, count } of card.tasks) {
        const li = document.createElement('li');
        li.dataset.done = String(done);
        const counted = task.n !== undefined && !done ? ` (${count}/${task.n})` : '';
        richText(li, `{icon:check${done ? '' : ':off'}} ${studyTaskText(task, creature)[locale]}${counted}`, locale);
        list.append(li);
      }
      const fact = document.createElement('p');
      fact.className = 'study-fact';
      fact.dataset.open = String(card.complete);
      richText(fact, card.complete ? `{icon:star} ${tr('studyFact', locale)}: ${card.entry.fact[locale]}` : `{icon:lock} ${tr('studyFactLocked', locale)}`, locale);
      study.append(title, list, fact);
      out.push(study);
    }
    return out;
  }

  /**
   * Libro de sellos (#201): un sello por castillo, con la fachada del castillo,
   * las estrellas de su prueba y el poder que da en el mapa. Se entiende sin
   * leer mucho: dibujo, estrellas y poder.
   */
  private sealStickers(): Sticker[] {
    const locale = this.locale;
    const progress = loadProgress();
    const won = new Map(sealsWon(progress.castles, progress.exams).map((s) => [s.castle.id, s]));
    const bells = trf('bellsCount', locale, { n: bellsBack(progress.castles).length, total: BELLS_TOTAL });
    return CASTLES.map((castle) => {
      const seal = won.get(castle.id);
      const has = seal !== undefined;
      const stars = seal ? '{icon:star}'.repeat(seal.stars) + '{icon:star:off}'.repeat(3 - seal.stars) : '';
      // Un castillo de una región aún cerrada no se nombra: sorpresa.
      const known = has || castleProgress(progress.castles, castle.id).keys.length > 0 || regionOpen(progress.story, castle.region);
      return {
        owned: has,
        label: has ? castle.seal.name[locale] : known ? castle.name[locale] : '?',
        badges: seal ? '{icon:star}'.repeat(seal.stars) : '',
        picture: () => this.castleCanvas(castle, has),
        detail: () => {
          const picture = this.castleCanvas(castle, has);
          picture.classList.add('album-detail-picture');
          const name = document.createElement('h2');
          name.className = 'album-detail-name';
          name.textContent = has ? castle.seal.name[locale] : known ? castle.name[locale] : '?';
          const out: HTMLElement[] = [picture, name];
          if (seal) {
            const starLine = document.createElement('p');
            starLine.className = 'album-detail-stars';
            richText(starLine, stars, locale, 36);
            starLine.setAttribute('aria-label', `${seal.stars}/3`);
            const power = document.createElement('p');
            power.className = 'album-detail-about';
            power.textContent = `${trf('sealPower', locale, { power: castle.seal.powerName[locale] })}. ${castle.seal.powerLine[locale]}`;
            out.push(starLine, power);
          } else {
            const hint = document.createElement('p');
            hint.className = 'album-detail-hint';
            hint.textContent = known ? `${tr('sealsLocked', locale)}. ${tr('sealsEmpty', locale)}` : tr('sealsEmpty', locale);
            out.push(hint);
          }
          const bellLine = document.createElement('p');
          bellLine.className = 'album-detail-hint';
          richText(bellLine, `{icon:bell} ${bells}`, locale);
          out.push(bellLine);
          return out;
        },
      };
    });
  }

  /**
   * Sabias y sabios (docs/SABIOS.md): un cromo por persona de los castillos
   * que ya existen. La que ya conoce, con su ficha: oficio, de dónde era y
   * cuándo vivió, lo que le contó (marcado «Es verdad», con la fuente escrita,
   * sin enlaces) y el truco del castillo. La que no, en silueta con dónde
   * espera, o sin nombrar el castillo si aún no se ve en el mapa.
   */
  private scholarStickers(): Sticker[] {
    const locale = this.locale;
    const progress = loadProgress();
    const met = new Set(progress.scholars);
    return scholarsInGame().map((scholar) => {
      const has = met.has(scholar.id);
      return {
        owned: has,
        label: has ? scholar.short[locale] : '?',
        badges: '',
        picture: () => scholarCardCanvas(scholar.id, has, 'scholar-card'),
        detail: () => (has ? this.scholarDetail(scholar) : this.scholarMissing(scholar)),
      };
    });
  }

  private scholarDetail(scholar: ScholarDefinition): HTMLElement[] {
    const locale = this.locale;
    const progress = loadProgress();
    const picture = scholarCardCanvas(scholar.id, true, 'scholar-card album-detail-picture');
    const name = document.createElement('h2');
    name.className = 'album-detail-name';
    name.textContent = scholar.name[locale];
    const facts = document.createElement('p');
    facts.className = 'scholar-facts';
    facts.textContent = `${scholar.job[locale]} · ${scholar.from[locale]} · ${scholar.years[locale]}`;
    const fact = document.createElement('p');
    fact.className = 'album-detail-about';
    fact.textContent = scholar.fact[locale];

    const told = document.createElement('section');
    told.className = 'scholar-told';
    const toldTitle = document.createElement('h3');
    toldTitle.textContent = tr('scholarTold', locale);
    const isTrue = document.createElement('span');
    isTrue.className = 'scholar-true';
    richText(isTrue, `{icon:check} ${tr('scholarTrue', locale)}`, locale);
    const lines = scholarLines(scholar, progress.band).map((line) => {
      const p = document.createElement('p');
      p.textContent = line.who === 'uni' ? `${characterName('uni')[locale]}: ${line.text[locale]}` : line.text[locale];
      return p;
    });
    const source = document.createElement('p');
    source.className = 'scholar-source';
    source.textContent = `${tr(scholar.sources.length > 1 ? 'scholarSources' : 'scholarSource', locale)}: ${scholar.sources.map((s) => s.name[locale]).join(' · ')}`;
    told.append(toldTitle, isTrue, ...lines, source);

    const tip = document.createElement('section');
    tip.className = 'scholar-tip';
    const tipTitle = document.createElement('h3');
    richText(tipTitle, `{icon:bulb} ${tr('scholarTip', locale)}`, locale);
    const tipText = document.createElement('p');
    tipText.textContent = scholar.tip[locale];
    tip.append(tipTitle, tipText);

    // Para quien aún lee poco: lo lee en voz alta.
    const listen = document.createElement('button');
    listen.type = 'button';
    listen.className = 'btn btn-small';
    listen.textContent = tr('scholarListen', locale);
    withIcon(listen, 'sound', 24);
    listen.addEventListener('click', () => {
      sfx('tap');
      speak([scholar.name[locale], scholar.fact[locale], ...scholarLines(scholar, progress.band).map((l) => l.text[locale])].join('. '), locale);
    });
    return [picture, name, facts, fact, listen, told, tip];
  }

  private scholarMissing(scholar: ScholarDefinition): HTMLElement[] {
    const locale = this.locale;
    const progress = loadProgress();
    const picture = scholarCardCanvas(scholar.id, false, 'scholar-card album-detail-picture');
    const name = document.createElement('h2');
    name.className = 'album-detail-name';
    name.textContent = '?';
    const castle = CASTLES.find((c) => c.id === scholar.place);
    // Si su castillo ya se ve (región abierta o alguna llave), se dice dónde espera; si no, sorpresa.
    const known = castle !== undefined && (regionOpen(progress.story, castle.region) || castleProgress(progress.castles, castle.id).keys.length > 0);
    const hint = document.createElement('p');
    hint.className = 'album-detail-hint';
    hint.textContent = known ? trf('scholarWaits', locale, { place: scholarPlace(scholar)[locale] }) : tr('scholarHidden', locale);
    return [picture, name, hint];
  }

  /** La fachada del castillo (con su campana si ya se ganó); en silueta si aún no hay sello. */
  private castleCanvas(castle: CastleDefinition, won: boolean): HTMLCanvasElement {
    return this.gridCanvas(drawCastle(castle.style, 5, 4, won), !won, 'castle-seal-sprite');
  }

  /** Un dibujo por código en un canvas HTML; en silueta si `silhouette`. */
  private gridCanvas(grid: Grid, silhouette: boolean, className: string): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.className = className;
    canvas.width = grid.width;
    canvas.height = grid.height;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const image = ctx.createImageData(grid.width, grid.height);
      const data = gridToRgba(grid);
      if (silhouette) {
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 0) continue;
          data[i] = 0x1b;
          data[i + 1] = 0x2a;
          data[i + 2] = 0x1f;
        }
      }
      image.data.set(data);
      ctx.putImageData(image, 0, 0);
    }
    return canvas;
  }

  private gemStickers(): Sticker[] {
    const locale = this.locale;
    return gemStatus(loadProgress().gems).map(({ skill, earned }) => ({
      owned: earned,
      label: skill.name[locale],
      badges: '',
      picture: () => gemCanvas(skill, earned, 'gem-sprite'),
      detail: () => {
        const picture = gemCanvas(skill, earned, 'album-detail-picture');
        const name = document.createElement('h2');
        name.className = 'album-detail-name';
        name.textContent = skill.name[locale];
        const about = document.createElement('p');
        about.className = earned ? 'album-detail-about' : 'album-detail-hint';
        about.textContent = earned ? tr('gemEarned', locale) : `${tr('gemHint', locale)}: ${skill.name[locale]}`;
        return [picture, name, about];
      },
    }));
  }

  private treasureStickers(): Sticker[] {
    const locale = this.locale;
    const owned = new Set(loadProgress().treasures);
    // Cofres de las zonas, secretos de las botas de saltos (#140) y el de la cadena de favores.
    return TREASURE_SOURCES.map((zone) => {
      const has = owned.has(zone.treasure.id);
      return {
        owned: has,
        label: has ? zone.treasure.name[locale] : '?',
        badges: '',
        picture: () => this.chestCanvas(has),
        detail: () => {
          const picture = this.chestCanvas(has);
          picture.className = 'album-detail-picture';
          const name = document.createElement('h2');
          name.className = 'album-detail-name';
          name.textContent = has ? zone.treasure.name[locale] : '?';
          const about = document.createElement('p');
          about.className = has ? 'album-detail-about' : 'album-detail-hint';
          about.textContent = has
            ? trf('treasureFound', locale, { place: zone.name[locale] })
            : zone.id === FAVORS_SOURCE.id
              ? tr('favorsHint', locale)
              : `${tr('treasureHint', locale)}: ${zone.name[locale]}`;
          return [picture, name, about];
        },
      };
    });
  }

  /**
   * Medallas partidas (#146): las hechas, enteras; las mitades que lleva en la
   * mochila, con quién tiene la otra; y las demás, en silueta con dónde buscar.
   */
  private medalStickers(): Sticker[] {
    const locale = this.locale;
    const progress = loadProgress();
    const state = progress.medals;
    return MEDALS.map((medal) => {
      const done = state.done.includes(medal.id);
      const half = !done && state.halves.includes(medal.id);
      const kind = done ? 'whole' : half ? 'half' : 'none';
      const label = done ? medal.name[locale] : half ? trf('medalInBag', locale, { n: medal.mine }) : '?';
      const region = regionStory(medal.region).name[locale];
      const hint = done
        ? tr('medalWhole', locale)
        : half
          ? trf('medalHolderHint', locale, { npc: characterName(medal.npc)[locale], region })
          : trf(regionDone(progress.story, medal.region) ? 'medalHiddenHint' : 'medalLockedHint', locale, { region });
      return {
        owned: done,
        label,
        badges: half ? '½' : '',
        picture: () => this.medalCanvas(kind),
        detail: () => {
          const picture = this.medalCanvas(kind);
          picture.className = 'album-detail-picture';
          const name = document.createElement('h2');
          name.className = 'album-detail-name';
          name.textContent = label;
          const about = document.createElement('p');
          about.className = done ? 'album-detail-about' : 'album-detail-hint';
          about.textContent = hint;
          return [picture, name, about];
        },
      };
    });
  }

  /** La medalla entera, la media que lleva o la silueta de la medalla. */
  private medalCanvas(kind: 'whole' | 'half' | 'none'): HTMLCanvasElement {
    const grid = drawMapSprite(kind === 'half' ? 'medal-half' : 'medal');
    const canvas = document.createElement('canvas');
    canvas.className = 'medal-sprite';
    canvas.width = grid.width;
    canvas.height = grid.height;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const image = ctx.createImageData(grid.width, grid.height);
      const data = gridToRgba(grid);
      if (kind === 'none') {
        // Silueta: solo la forma, del color de las criaturas que faltan.
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 0) continue;
          data[i] = 0x1b;
          data[i + 1] = 0x2a;
          data[i + 2] = 0x1f;
        }
      }
      image.data.set(data);
      ctx.putImageData(image, 0, 0);
    }
    return canvas;
  }

  /** Rango de exploración (#145): la lupa que tiene, sus puntos y cuánto falta para la siguiente. */
  private rankLine(): HTMLElement {
    const locale = this.locale;
    const study = loadProgress().study;
    const rank = EXPLORER_RANKS[explorerRank(study)];
    const missing = pointsToNextRank(study);
    const next = EXPLORER_RANKS[explorerRank(study) + 1];
    const line = document.createElement('p');
    line.className = 'study-rank';
    line.textContent = `${tr('studyRank', locale)}: ${rank?.name[locale] ?? ''} · ${trf('studyPoints', locale, { n: studyPoints(study) })}. ${
      missing !== undefined && next ? trf('studyNext', locale, { n: missing, rank: next.name[locale].toLowerCase() }) : tr('studyTopRank', locale)
    }`;
    withIcon(line, { gadget: 'lupa' }, 24);
    return line;
  }

  /** Cofre dibujado por código: abierto si ya tienes el tesoro, cerrado si no. */
  private chestCanvas(open: boolean): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.className = 'gem-sprite';
    canvas.width = OBJECT_PX;
    canvas.height = OBJECT_PX;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const image = ctx.createImageData(OBJECT_PX, OBJECT_PX);
      image.data.set(gridToRgba(drawChest(open)));
      ctx.putImageData(image, 0, 0);
    }
    return canvas;
  }

  /** Primer fotograma de la criatura en un canvas HTML; en silueta si no está rescatada. */
  private drawCreature(creature: CreatureDefinition, rescued: boolean, shiny = false, stage?: GrowthStage): HTMLCanvasElement {
    // Rescatada, en la forma que tiene (#177); sin rescatar, la silueta de siempre.
    const form = stage ?? (rescued ? growthStage(growthOf(loadProgress().collection, creature.id)) : 1);
    const key = creatureStageTexture(this, creature.id, form, rescued && shiny) ?? (rescued && shiny ? shinySprite(creature.sprite) : creature.sprite);
    const frame = this.textures.getFrame(key, 0);
    const canvas = document.createElement('canvas');
    canvas.className = 'collection-sprite';
    canvas.width = frame.cutWidth;
    canvas.height = frame.cutHeight;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', rescued ? creature.name[this.locale] : '?');
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.cutWidth, frame.cutHeight);
    if (!rescued) {
      // Solo los píxeles dibujados: la silueta conserva la forma y pierde el color.
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = SILHOUETTE;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    return canvas;
  }
}

/** «Mochila», con un destello si hay un truco listo para probar. */
function backpackLabel(button: HTMLElement, locale: Locale): void {
  const ready = readyTricks(loadProgress()) > 0;
  richText(button, `{icon:bag} ${tr('backpackOpen', locale)}${ready ? ' {icon:sparkle}' : ''}`, locale);
  button.setAttribute('aria-label', tr('backpackOpen', locale));
}
