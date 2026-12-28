import { characterName, exchangeSparks, REGION_STORIES, regionOpen, setPiece, sparkBalance, sparkPieces, sparksFoundIn, sparksIn, type Outfit } from '@kalku/content';
import { sfx } from '../audio/sound';
import { gotPiece, showItemGet } from './itemToast';
import { tr, trf } from '../i18n';
import { heroCanvas, wardrobeOf } from '../items';
import { loadProgress, saveProgress } from '../progress';
import { sparkIcon } from './SparkPanel';
import './sparks.css';
import { leave } from './transitions';

/**
 * El cambio de la abuela Tecla (#119): las chispitas perdidas por objetos que
 * se llevan puestos (1, 2, 3, 5 y 8 chispitas). Nada se compra con Cifras ni
 * con dinero (regla 1). Al cambiar, se lo pone y se ve en el mapa. Con
 * `onAttic`, también se sube desde aquí a su desván (los minijuegos).
 */
export function openTeclaPanel(container: HTMLElement, onOutfit: (outfit: Outfit) => void, onAttic?: () => void): Promise<void> {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'settings tecla-panel';
    root.setAttribute('role', 'dialog');
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    const locale = loadProgress().locale;
    root.setAttribute('aria-label', tr('teclaTitle', locale));
    let said = '';

    const render = (): void => {
      const progress = loadProgress();
      const balance = sparkBalance(progress.sparks, progress.owned);
      const state = wardrobeOf(progress);

      const hello = el('p', 'tecla-hello');
      hello.append(el('strong', '', `${characterName('tecla')[locale]}: `), document.createTextNode(said || tr('teclaHello', locale)));

      const have = el('p', 'tecla-have');
      have.append(sparkIcon(), document.createTextNode(balance === 1 ? tr('teclaHaveOne', locale) : trf('teclaHave', locale, { n: balance })));

      const found = el('ul', 'tecla-found');
      for (const region of REGION_STORIES) {
        if (!regionOpen(progress.story, region.id)) continue;
        found.append(el('li', '', trf('teclaFound', locale, { region: region.name[locale], n: sparksFoundIn(progress.sparks, region.id), total: sparksIn(region.id) })));
      }

      const items = el('div', 'tecla-items');
      for (const piece of sparkPieces()) {
        if (piece.get?.kind !== 'sparks') continue;
        const price = piece.get.price;
        const owned = state.owned.includes(piece.id);
        const card = el('div', owned ? 'tecla-item is-owned' : 'tecla-item');
        const priceText = el('span', 'tecla-price');
        priceText.append(sparkIcon(), document.createTextNode(price === 1 ? tr('teclaPriceOne', locale) : trf('teclaPrice', locale, { n: price })));
        const action = document.createElement('button');
        action.type = 'button';
        if (owned) {
          action.className = 'btn btn-small';
          action.textContent = tr('teclaOwned', locale);
          action.disabled = true;
        } else if (balance >= price) {
          action.className = 'btn btn-primary btn-small';
          action.textContent = tr('teclaSwap', locale);
          action.addEventListener('click', () => {
            const now = loadProgress();
            const r = exchangeSparks(wardrobeOf(now), now.sparks, piece.id);
            if (!r.ok) return;
            now.owned = r.owned;
            now.outfit = setPiece(now.outfit, piece.layer, piece.id);
            saveProgress(now);
            onOutfit(now.outfit);
            void showItemGet([gotPiece(piece, 'itemGotWearing')]);
            said = tr('teclaThanks', locale);
            render();
          });
        } else {
          action.className = 'btn btn-small';
          action.textContent = price - balance === 1 ? tr('teclaNeedOne', locale) : trf('teclaNeed', locale, { n: price - balance });
          action.disabled = true;
        }
        card.append(heroCanvas(setPiece(progress.outfit, piece.layer, piece.id), 'tecla-hero'), el('span', 'tecla-name', piece.name[locale]), priceText, action);
        items.append(card);
      }

      const bye = document.createElement('button');
      bye.type = 'button';
      bye.className = 'btn btn-primary';
      bye.textContent = tr('teclaBye', locale);
      bye.addEventListener('click', () => {
        leave(root);
        resolve();
      });
      const parts = [el('p', 'panel-title', tr('teclaTitle', locale)), hello, have, found, items];
      if (onAttic) {
        const attic = document.createElement('button');
        attic.type = 'button';
        attic.className = 'btn tecla-attic';
        attic.textContent = tr('atticGoUp', locale);
        attic.addEventListener('click', () => {
          onAttic();
          leave(root);
          resolve();
        });
        parts.push(attic);
      }
      root.replaceChildren(...parts, bye);
      bye.focus();
    };

    render();
    container.append(root);
    root.querySelector<HTMLElement>('.btn-primary')?.focus();
  });
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
