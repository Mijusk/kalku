import { buyFromMerchant, merchantNextStock, merchantStock, setPiece, type Outfit } from '@kalku/content';
import { sfx } from '../audio/sound';
import { gotPiece, showItemGet } from './itemToast';
import { tr, trf } from '../i18n';
import { heroCanvas, wardrobeOf } from '../items';
import { loadProgress, saveProgress } from '../progress';
import './sparks.css';
import { leave } from './transitions';
import { drawMapSprite } from '@kalku/art';
import { withIcon } from './icons';

/**
 * El carro de Bartola, la viajera (#180): las piezas que trae hoy (4 de 6),
 * por Cifras, y lo que traerá la próxima vez. Sin cuenta atrás ni «solo hoy»:
 * todo vuelve en una semana como mucho. Al comprar, se lo pone.
 */
export function openMerchantPanel(container: HTMLElement, day: string, onOutfit: (outfit: Outfit) => void): Promise<void> {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'settings tecla-panel merchant-panel';
    root.setAttribute('role', 'dialog');
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    const locale = loadProgress().locale;
    root.setAttribute('aria-label', tr('merchantTitle', locale));
    let said = '';

    const render = (): void => {
      const progress = loadProgress();
      const state = wardrobeOf(progress);
      const stock = merchantStock(day);
      const allOwned = stock.every((p) => state.owned.includes(p.id));

      const hello = el('p', 'tecla-hello');
      hello.append(el('strong', '', `${tr('merchantName', locale)}: `), document.createTextNode(said || tr(allOwned ? 'merchantAllOwned' : 'merchantHello', locale)));
      const have = el('p', 'tecla-have', trf('merchantHave', locale, { n: progress.coins }));

      const items = el('div', 'tecla-items');
      for (const piece of stock) {
        if (piece.get?.kind !== 'merchant') continue;
        const price = piece.get.price;
        const owned = state.owned.includes(piece.id);
        const card = el('div', owned ? 'tecla-item is-owned' : 'tecla-item');
        const priceText = el('span', 'tecla-price', trf('merchantPrice', locale, { n: price }));
        const action = document.createElement('button');
        action.type = 'button';
        if (owned) {
          action.className = 'btn btn-small';
          action.textContent = tr('merchantOwned', locale);
          action.disabled = true;
        } else if (progress.coins >= price) {
          action.className = 'btn btn-primary btn-small';
          action.textContent = tr('merchantBuy', locale);
          action.addEventListener('click', () => {
            const now = loadProgress();
            const r = buyFromMerchant(wardrobeOf(now), now.coins, piece.id, day);
            if (!r.ok) return;
            now.coins = r.coins;
            now.owned = r.owned;
            now.outfit = setPiece(now.outfit, piece.layer, piece.id);
            saveProgress(now);
            sfx('chest');
            onOutfit(now.outfit);
            void showItemGet([gotPiece(piece, 'itemGotWearing')]);
            said = tr('merchantThanks', locale);
            render();
          });
        } else {
          action.className = 'btn btn-small';
          action.textContent = trf('merchantNeed', locale, { n: price - progress.coins });
          action.disabled = true;
        }
        card.append(heroCanvas(setPiece(progress.outfit, piece.layer, piece.id), 'tecla-hero'), el('span', 'tecla-name', piece.name[locale]), priceText, action);
        items.append(card);
      }

      // Lo que traerá la próxima vez: nada se pierde por no venir hoy.
      const next = merchantNextStock(day).map((p) => p.name[locale]);
      const later = el('p', 'merchant-next', `${trf('merchantNext', locale, { list: next.join(', ') })} ${tr('merchantDays', locale)}`);

      const bye = document.createElement('button');
      bye.type = 'button';
      bye.className = 'btn btn-primary';
      bye.textContent = tr('merchantBye', locale);
      bye.addEventListener('click', () => {
        leave(root);
        resolve();
      });
      root.replaceChildren(withIcon(el('p', 'panel-title', tr('merchantTitle', locale)), { art: 'merchant-cart', draw: () => drawMapSprite('merchant-cart') }, 36), hello, have, items, later, bye);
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
