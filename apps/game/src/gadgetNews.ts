import { drawGadget } from '@kalku/art';
import {
  autoEquip,
  backpackSlots,
  castleProgress,
  gadgetLevel,
  gadgetsOwned,
  getBigGadget,
  getGadget,
  getCastle,
  getGear,
  hintsFrom,
  upgradeOfCastle,
  type DuelUpgrade,
  type GadgetId,
  type GadgetProgress,
} from '@kalku/content';
import { tr, trf } from './i18n';
import { saveProgress, type PlayerProgress } from './progress';
import { playScenes } from './storyFlow';
import { banner } from './ui/fx';
import { gotGear, showItemGet, type GotItem } from './ui/itemToast';

/**
 * Lo nuevo de la mochila (debate de la mochila, 10 dic): cada artilugio
 * ganado sale con «¡Has conseguido…!» (el personaje lo levanta) y entra solo
 * en la mochila si cabe; un grande que pasa a reluciente, con un cartel; y la
 * Bici de Bruno, regalo de la Torre de las Restas. Lo que se tiene sale de lo
 * que ya ha hecho (castillos, revanchas, secretos, álbum, medallas, fichas):
 * aquí solo se apunta lo que ya se ha enseñado.
 */

/** Lo que mira `gadgetsOwned`. */
export function gadgetProgress(p: PlayerProgress): GadgetProgress {
  return { castles: p.castles, treasures: p.treasures, collection: p.collection, study: p.study, medals: p.medals };
}

/** Los artilugios que tiene ahora (grandes y pequeños). */
export function ownedGadgets(p: PlayerProgress): GadgetId[] {
  return gadgetsOwned(gadgetProgress(p));
}

/** Así se apunta en `gadgetsSeen` que ya se enseñó la bici regalada. */
export const BIKE_GIFT_SEEN = 'gift:bici-justita';
const BIKE_GIFT = 'bici-justita';

/** Como mucho tantos «¡Has conseguido…!» seguidos; lo demás, en un cartel (quien vuelve tras mucho tiempo). */
const MAX_TOASTS = 4;

/** Lo que hay que enseñar ahora, sin tocar nada (para los tests y para saber si hay algo). */
export function gadgetNews(p: PlayerProgress): { fresh: GadgetId[]; shiny: GadgetId[]; bike: boolean; owned: GadgetId[] } {
  const owned = ownedGadgets(p);
  const fresh = owned.filter((id) => !p.gadgetsSeen.includes(id));
  const shiny = owned.filter((id) => {
    const g = getBigGadget(id);
    return g !== undefined && !p.gadgetsShiny.includes(id) && gadgetLevel(g, p.profile, p.gadgetsShiny) !== 'normal';
  });
  const gift = getGear(BIKE_GIFT);
  const bike = gift?.giftFrom !== undefined && castleProgress(p.castles, gift.giftFrom).won && p.gear.includes(BIKE_GIFT) && !p.gadgetsSeen.includes(BIKE_GIFT_SEEN);
  return { fresh, shiny, bike, owned };
}

/**
 * De 5 a 8 años (#260, debate de correcciones, duda 3), lo nuevo de la mochila
 * y las mejoras de los castillos no salen en mitad de la aventura: se enseñan
 * en casa («Mi casa» brilla). Fuera de casa, lo nuevo solo entra en la mochila.
 */
export function holdsForHome(p: Pick<PlayerProgress, 'band'>, atHome: boolean): boolean {
  return p.band === 'young' && !atHome;
}

/** Así se apunta en `gadgetsSeen` que ya se enseñó en casa la mejora de un castillo (Brote). */
export const upgradeSeen = (castle: string): string => `upgrade:${castle}`;

/** Brote: mejoras de castillos ganados (o pasados por la historia) que aún no se han enseñado en casa. */
export function upgradesWaiting(p: PlayerProgress): DuelUpgrade[] {
  if (p.band !== 'young') return [];
  return Object.keys(p.castles)
    .filter((id) => castleProgress(p.castles, id).won && !p.gadgetsSeen.includes(upgradeSeen(id)))
    .map((id) => upgradeOfCastle(id))
    .filter((u): u is DuelUpgrade => u !== undefined);
}

/** Brote: hay algo esperando en casa (el botón «Mi casa» brilla). */
export function homeNewsWaiting(p: PlayerProgress): boolean {
  if (p.band !== 'young') return false;
  const news = gadgetNews(p);
  return news.fresh.length > 0 || upgradesWaiting(p).length > 0;
}

/**
 * Enseña lo nuevo y lo guarda. La promesa se cumple cuando ya no queda nada
 * en pantalla. Si no hay nada nuevo, no hace nada.
 *
 * La bici de Bruno solo se da en el mapa (`bike: true`, lo de siempre): Bruno
 * te la trae con su escena; en el combate o dentro del castillo espera.
 * De 5 a 8 años, fuera de casa (`atHome` falso), solo sale la bici: lo demás
 * entra en la mochila y se enseña en casa.
 */
export async function announceGadgets(p: PlayerProgress, options: { bike?: boolean; atHome?: boolean } = {}): Promise<void> {
  const all = gadgetNews(p);
  const hold = holdsForHome(p, options.atHome === true);
  if (hold && (all.fresh.length > 0 || all.shiny.length > 0)) {
    // Entra ya en la mochila (para el combate siguiente) y el reluciente se queda; el «¡Has conseguido…!» espera a casa.
    p.backpack = autoEquip(p.backpack, all.fresh, all.owned, backpackSlots(p.band, p.castles));
    p.gadgetsShiny = [...p.gadgetsShiny, ...all.shiny];
    saveProgress(p);
  }
  const news = { ...all, fresh: hold ? [] : all.fresh, shiny: hold ? [] : all.shiny, bike: all.bike && options.bike !== false };
  if (news.fresh.length === 0 && news.shiny.length === 0 && !news.bike) return;
  const locale = p.locale;
  // Entra solo en la mochila si hay sitio (y no choca con lo que ya lleva).
  p.backpack = autoEquip(p.backpack, news.fresh, news.owned, backpackSlots(p.band, p.castles));
  p.gadgetsSeen = [...p.gadgetsSeen, ...news.fresh, ...(news.bike ? [BIKE_GIFT_SEEN] : [])];
  p.gadgetsShiny = [...p.gadgetsShiny, ...news.shiny];
  saveProgress(p);
  // Sin pantalla (tests, servidor) solo se apunta.
  if (typeof document === 'undefined') return;
  // Bruno la trae él, con su escena, antes de levantarla.
  if (news.bike) await playScenes(['bruno-bike']);

  const items: GotItem[] = [];
  let hints = 0;
  for (const id of news.fresh) {
    const g = getGadget(id);
    if (!g) continue;
    items.push({ name: g.name, art: drawGadget(id), line: g.line });
    hints += hintsFrom(g.source).length;
  }
  const gift = getGear(BIKE_GIFT);
  if (news.bike && gift) items.push({ ...gotGear(gift), line: gift.blurb });
  const shown = items.slice(0, MAX_TOASTS);
  const more = items.length - shown.length;
  const after: string[] = [];
  if (more > 0) after.push(trf('gadgetsMore', locale, { n: more }));
  for (const id of news.shiny) {
    const g = getBigGadget(id);
    if (g) after.push(trf('gadgetShinyNow', locale, { name: g.name[locale] }));
  }
  if (hints > 0) after.push(tr('trickHintNew', locale));
  await showItemGet(shown);
  for (const text of after) {
    banner(text, 'streak', 2200);
    await new Promise((resolve) => setTimeout(resolve, 2400));
  }
}

/**
 * «Lo nuevo» al entrar en casa (Brote, #260): los artilugios que esperaban, las
 * mejoras de los botones de los castillos ganados (o pasados por la historia,
 * #261) y las estrellas de su prueba. Cada cosa sale una vez.
 */
export async function announceHomeNews(p: PlayerProgress): Promise<void> {
  const upgrades = upgradesWaiting(p);
  await announceGadgets(p, { bike: false, atHome: true });
  if (upgrades.length === 0) return;
  p.gadgetsSeen = [...p.gadgetsSeen, ...upgrades.map((u) => upgradeSeen(u.castle))];
  saveProgress(p);
  if (typeof document === 'undefined') return;
  const locale = p.locale;
  const lines: string[] = [];
  for (const u of upgrades) {
    lines.push(trf('upgradeNew', locale, { name: u.name[locale] }));
    const exam = p.exams[u.castle];
    const castle = getCastle(u.castle);
    if (exam && castle) lines.push(trf('homeCastleStars', locale, { castle: castle.name[locale], stars: `${'{icon:star}'.repeat(exam.stars)}${'{icon:star:off}'.repeat(3 - exam.stars)}` }));
  }
  for (const text of lines) {
    banner(text, 'streak', 2600);
    await new Promise((resolve) => setTimeout(resolve, 2800));
  }
}
