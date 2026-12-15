import { bestGear, buyGear, gearLock, gearTrack, hasBoots, speedBars, type GearItem, buyPiece, lockReason, ownsPiece, piecesForLayer, setPiece, shopPieces, wearPiece, type Outfit, type OutfitLayer, type OutfitPiece } from '@kalku/content';
import { sfx } from '../audio/sound';
import { gotGear, gotPiece, showItemGet } from './itemToast';
import { tr, trf, type StringKey } from '../i18n';
import { gearLockText, heroCanvas, lockText, riderCanvas, wardrobeOf } from '../items';
import { loadProgress, saveProgress } from '../progress';
import { confetti, reducedMotion } from './fx';
import { glyph, richText, SHOE_GLYPH } from './icons';
import './items.css';
import { leave } from './transitions';

/** Pestañas del armario, de lo que más se cambia a lo que menos. */
const TABS: readonly { layer: OutfitLayer; label: StringKey }[] = [
  { layer: 'hat', label: 'outfitHat' },
  { layer: 'back', label: 'outfitBack' },
  { layer: 'clothes', label: 'outfitClothes' },
  { layer: 'accessory', label: 'outfitAccessory' },
  { layer: 'hair', label: 'outfitHair' },
  { layer: 'body', label: 'outfitBody' },
];

export interface WardrobeOptions {
  /** `wardrobe`: ponerse lo que se tiene. `shop`: la tienda del pueblo (comprar con Cifras). */
  mode: 'wardrobe' | 'shop';
  /** Se llama cada vez que cambia lo que lleva puesto (para rehacer el personaje del mapa). */
  onOutfit: (outfit: Outfit) => void;
  /** Se llama al comprar bambas o bici (para rehacer el personaje y los botones del mapa). */
  onGear?: () => void;
}

/**
 * Armario y tienda: el personaje en grande arriba y las piezas en tarjetas
 * grandes con su dibujo. Lo que no se tiene sale con candado y el motivo en
 * letra clara («Desde el nivel 5»). En la tienda, tocar una pieza la prueba
 * en el personaje antes de comprarla. Nada de aquí cambia el combate.
 */
export function openWardrobe(container: HTMLElement, options: WardrobeOptions): Promise<void> {
  return new Promise((resolve) => {
    const progress = loadProgress();
    const locale = progress.locale;
    const shop = options.mode === 'shop';
    let tab: OutfitLayer = 'hat';
    /** En la tienda: la pieza que se está probando (aún sin comprar). */
    let trying: OutfitPiece | undefined;
    /** En la tienda: ropa o equipo para moverse (bambas y bici). */
    let shopTab: 'clothes' | 'gear' = 'clothes';
    /** En la pestaña de equipo: la pieza elegida (aún sin comprar). */
    let pickedGear: GearItem | undefined;

    const root = document.createElement('div');
    root.className = `settings wardrobe${shop ? ' wardrobe-shop' : ''}`;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', tr(shop ? 'shopTitle' : 'wardrobeTitle', locale));
    root.addEventListener('pointerdown', (e) => e.stopPropagation());

    const title = document.createElement('p');
    title.className = 'panel-title';
    title.textContent = tr(shop ? 'shopTitle' : 'wardrobeTitle', locale);
    const note = document.createElement('p');
    note.className = 'panel-note';
    note.textContent = tr(shop ? 'shopHello' : 'wardrobeNote', locale);
    const stage = document.createElement('div');
    stage.className = 'wardrobe-stage';
    const coins = document.createElement('p');
    coins.className = 'wardrobe-coins';
    const tabs = document.createElement('div');
    tabs.className = 'wardrobe-tabs';
    tabs.setAttribute('role', 'tablist');
    const grid = document.createElement('div');
    grid.className = 'wardrobe-grid';
    const feedback = document.createElement('p');
    feedback.className = 'panel-feedback';
    feedback.setAttribute('role', 'status');
    const buy = document.createElement('button');
    buy.type = 'button';
    buy.className = 'btn btn-primary wardrobe-buy';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn';
    close.textContent = tr('back', locale);
    close.addEventListener('click', () => {
      leave(root);
      resolve();
    });

    const say = (text: string, kind: 'good' | 'bad' | 'info'): void => {
      richText(feedback, text, locale);
      feedback.dataset.kind = kind;
    };

    /** Lo que se ve en el personaje grande: lo puesto, o la pieza que se prueba. */
    const shown = (): Outfit => (trying ? setPiece(progress.outfit, trying.layer, trying.id) : progress.outfit);

    const renderStage = (): void => {
      const big = shopTab === 'gear' ? gearStage() : heroCanvas(shown(), 'wardrobe-hero');
      if (!reducedMotion()) big.classList.add('wardrobe-hero-pop');
      stage.replaceChildren(big);
      richText(coins, `{icon:coin} ${trf('shopYouHave', locale, { n: progress.coins })}`, locale);
    };

    const card = (piece: OutfitPiece): HTMLButtonElement => {
      const state = wardrobeOf(progress);
      const owned = ownsPiece(piece, state);
      const lock = lockReason(piece, state);
      const wearing = progress.outfit[piece.layer] === piece.id;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wardrobe-card';
      b.dataset.owned = String(owned);
      // En la tienda, lo que se puede comprar ya no sale apagado; solo lo que pide nivel o gema.
      b.dataset.locked = String(!owned && !(shop && lock?.kind === 'price'));
      b.dataset.wearing = String(wearing);
      if (trying?.id === piece.id) b.dataset.trying = 'true';
      b.setAttribute('aria-pressed', String(wearing));
      const name = document.createElement('span');
      name.className = 'wardrobe-card-name';
      name.textContent = piece.name[locale];
      const status = document.createElement('span');
      status.className = 'wardrobe-card-status';
      if (wearing) richText(status, `{icon:check} ${tr('wardrobeWearing', locale)}`, locale);
      else if (owned) status.textContent = shop ? tr('shopOwned', locale) : '';
      else if (lock) richText(status, `${lock.kind === 'price' ? '{icon:coin}' : '{icon:lock}'} ${lock.kind === 'price' && shop ? `${lock.price}` : lockText(lock, locale)}`, locale);
      b.append(heroCanvas(setPiece(progress.outfit, piece.layer, piece.id), 'wardrobe-card-art'), name, status);
      b.addEventListener('click', () => choose(piece));
      return b;
    };

    const gearState = () => ({ owned: progress.gear, xp: progress.xp });

    /** El personaje grande con lo elegido: en bici, o con las bambas en los pies. */
    const gearStage = (): HTMLCanvasElement => {
      const bike = (pickedGear?.track === 'bike' ? pickedGear : bestGear(progress.gear, 'bike'))?.bike;
      if (pickedGear?.track === 'bike' && bike) return riderCanvas(progress.outfit, bike, 'wardrobe-hero wardrobe-hero-bike');
      const feet = (pickedGear?.track === 'shoes' ? pickedGear : bestGear(progress.gear, 'shoes'))?.feet;
      return heroCanvas(progress.outfit, 'wardrobe-hero', 0, feet ? [feet] : []);
    };

    const speedText = (speed: number): string => `${tr('gearSpeed', locale)} ${'{icon:bolt}'.repeat(speedBars(speed))}`;

    const gearCard = (item: GearItem): HTMLButtonElement => {
      const lock = gearLock(item, gearState());
      const owned = lock === undefined;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wardrobe-card gear-card';
      b.dataset.owned = String(owned);
      b.dataset.locked = String(!owned && lock.kind !== 'price');
      b.dataset.wearing = String(owned && bestGear(progress.gear, item.track)?.id === item.id);
      if (pickedGear?.id === item.id) b.dataset.trying = 'true';
      const art = item.bike ? riderCanvas(progress.outfit, item.bike, 'wardrobe-card-art gear-card-bike') : heroCanvas(progress.outfit, 'wardrobe-card-art', 0, item.feet ? [item.feet] : []);
      const name = document.createElement('span');
      name.className = 'wardrobe-card-name';
      name.textContent = item.name[locale];
      const speed = document.createElement('span');
      speed.className = 'gear-card-speed';
      richText(speed, speedText(item.speed), locale);
      const status = document.createElement('span');
      status.className = 'wardrobe-card-status';
      if (owned) richText(status, `{icon:check} ${tr('shopOwned', locale)}`, locale);
      else richText(status, lock.kind === 'price' ? `{icon:coin} ${lock.price}` : `{icon:lock} ${gearLockText(lock, locale)}`, locale);
      b.append(art, name, speed, status);
      b.addEventListener('click', () => {
        pickedGear = owned ? undefined : item;
        sfx('tap');
        if (owned) say(item.blurb[locale], 'info');
        else if (lock.kind === 'price') {
          const missing = lock.price - progress.coins;
          say(missing > 0 ? trf('shopNeedCoins', locale, { n: missing }) : `${item.name[locale]} · ${item.blurb[locale]}`, missing > 0 ? 'bad' : 'info');
        } else say(`{icon:lock} ${gearLockText(lock, locale)}`, 'info');
        renderStage();
        renderGrid();
      });
      return b;
    };

    /** Las botas de saltos de Cima: salen aquí, pero las da la historia (no se compran). */
    const bootsCard = (): HTMLElement => {
      const owned = hasBoots(progress.story);
      const c = document.createElement('div');
      c.className = 'wardrobe-card gear-card gear-card-boots';
      c.dataset.owned = String(owned);
      c.dataset.locked = String(!owned);
      const icon = document.createElement('span');
      icon.className = 'gear-card-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.append(glyph(SHOE_GLYPH, 36));
      const name = document.createElement('span');
      name.className = 'wardrobe-card-name';
      name.textContent = tr('gearBoots', locale);
      const note = document.createElement('span');
      note.className = 'gear-card-speed';
      note.textContent = tr('gearBootsBlurb', locale);
      const status = document.createElement('span');
      status.className = 'wardrobe-card-status';
      richText(status, owned ? `{icon:check} ${tr('gearBootsOwned', locale)}` : `{icon:lock} ${tr('gearBootsLock', locale)}`, locale);
      c.append(icon, name, note, status);
      return c;
    };

    const heading = (key: StringKey): HTMLElement => {
      const h = document.createElement('p');
      h.className = 'gear-heading';
      h.textContent = tr(key, locale);
      return h;
    };

    const renderGrid = (): void => {
      if (shop && shopTab === 'gear') {
        grid.replaceChildren(heading('gearShoes'), ...gearTrack('shoes').map(gearCard), bootsCard(), heading('gearBike'), ...gearTrack('bike').map(gearCard));
      } else {
        const pieces = shop ? shopPieces() : piecesForLayer(tab);
        grid.replaceChildren(...pieces.map(card));
      }
      for (const t of tabs.querySelectorAll<HTMLButtonElement>('button')) t.setAttribute('aria-selected', String(t.dataset.layer === (shop ? shopTab : tab)));
      note.textContent = tr(shop ? (shopTab === 'gear' ? 'gearNote' : 'shopHello') : 'wardrobeNote', locale);
      renderBuy();
    };

    const renderBuy = (): void => {
      if (shop && shopTab === 'gear') {
        const lock = pickedGear ? gearLock(pickedGear, gearState()) : undefined;
        buy.hidden = lock?.kind !== 'price';
        if (lock?.kind !== 'price') return;
        buy.textContent = trf('shopBuy', locale, { n: lock.price });
        buy.disabled = progress.coins < lock.price;
        return;
      }
      const lock = trying ? lockReason(trying, wardrobeOf(progress)) : undefined;
      // Solo se ofrece comprar lo que ya se puede comprar (sin nivel ni gema pendientes).
      buy.hidden = !shop || lock?.kind !== 'price';
      if (lock?.kind !== 'price') return;
      buy.textContent = trf('shopBuy', locale, { n: lock.price });
      buy.disabled = progress.coins < lock.price;
    };

    const wear = (piece: OutfitPiece): void => {
      const next = wearPiece(progress.outfit, wardrobeOf(progress), piece.id);
      if (!next) return;
      progress.outfit = next;
      saveProgress(progress);
      options.onOutfit(next);
    };

    const choose = (piece: OutfitPiece): void => {
      const state = wardrobeOf(progress);
      const lock = lockReason(piece, state);
      if (ownsPiece(piece, state)) {
        trying = undefined;
        wear(piece);
        sfx('tap');
        say('', 'info');
      } else if (shop) {
        // Probárselo es gratis; comprar lo deja puesto.
        trying = piece;
        if (lock?.kind === 'price') {
          const missing = lock.price - progress.coins;
          say(missing > 0 ? trf('shopNeedCoins', locale, { n: missing }) : `${piece.name[locale]} · ${lock.price} ${tr('coins', locale)}`, missing > 0 ? 'bad' : 'info');
        } else if (lock) {
          say(`{icon:lock} ${lockText(lock, locale)}`, 'info');
        }
      } else if (lock) {
        say(`{icon:lock} ${piece.name[locale]}: ${lockText(lock, locale)}`, 'info');
      }
      renderStage();
      renderGrid();
    };

    buy.addEventListener('click', () => {
      if (shopTab === 'gear') {
        buyPickedGear();
        return;
      }
      if (!trying) return;
      const result = buyPiece(wardrobeOf(progress), progress.coins, trying.id);
      if (!result.ok) {
        renderBuy();
        return;
      }
      progress.coins = result.coins;
      progress.owned = result.owned;
      const bought = trying;
      trying = undefined;
      wear(bought);
      sfx('chest');
      confetti(40);
      say(tr('shopBought', locale), 'good');
      void showItemGet([gotPiece(bought, 'itemGotWearing')]);
      renderStage();
      renderGrid();
      close.focus();
    });

    const buyPickedGear = (): void => {
      if (!pickedGear) return;
      const result = buyGear(gearState(), progress.coins, pickedGear.id);
      if (!result.ok) {
        renderBuy();
        return;
      }
      const bought = pickedGear;
      const upgrade = bought.track === 'bike' && bestGear(progress.gear, 'bike') !== undefined;
      progress.coins = result.coins;
      progress.gear = result.owned;
      // Una bici nueva o mejorada se estrena: sube directamente.
      if (bought.track === 'bike') progress.riding = true;
      pickedGear = undefined;
      saveProgress(progress);
      options.onGear?.();
      sfx('chest');
      confetti(40);
      say(tr(bought.track === 'shoes' ? 'gearBoughtShoes' : upgrade ? 'gearUpgraded' : 'gearBoughtBike', locale), 'good');
      void showItemGet([gotGear(bought)]);
      renderStage();
      renderGrid();
      close.focus();
    };

    if (shop) {
      for (const [id, label] of [['clothes', 'shopTabClothes'], ['gear', 'shopTabGear']] as const) {
        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'btn btn-small wardrobe-tab';
        t.dataset.layer = id;
        t.setAttribute('role', 'tab');
        t.textContent = tr(label, locale);
        t.addEventListener('click', () => {
          shopTab = id;
          trying = undefined;
          pickedGear = undefined;
          say('', 'info');
          renderStage();
          renderGrid();
        });
        tabs.append(t);
      }
    } else {
      for (const { layer, label } of TABS) {
        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'btn btn-small wardrobe-tab';
        t.dataset.layer = layer;
        t.setAttribute('role', 'tab');
        t.textContent = tr(label, locale);
        t.addEventListener('click', () => {
          tab = layer;
          say('', 'info');
          renderGrid();
        });
        tabs.append(t);
      }
    }

    // Comprar y Volver siempre a la vista: la lista de piezas es larga y en el móvil
    // la salida quedaba al final, debajo de todo (prueba con jugadores simulados).
    const actions = document.createElement('div');
    actions.className = 'wardrobe-actions';
    actions.append(buy, close);
    root.append(title, note, stage, ...(shop ? [coins, tabs] : [tabs]), grid, feedback, actions);
    container.append(root);
    renderStage();
    renderGrid();
    (shop ? close : tabs.querySelector<HTMLButtonElement>('button'))?.focus({ preventScroll: true });
  });
}
