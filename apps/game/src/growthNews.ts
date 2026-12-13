import { cropGrid, drawCreatureFrame } from '@kalku/art';
import { addGrowth, getCreature, GROWTH, growthChange, growthOf, growthStage, shinyLook, type CreatureId, type GrowthChange, type GrowthStage } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { tr, trf, type StringKey } from './i18n';
import type { PlayerProgress } from './progress';
import { banner } from './ui/fx';
import { showItemGet, type GotItem } from './ui/itemToast';

/**
 * Tu equipo crece (#177): lo que ha crecido la compañera al acabar un
 * combate y el «¡Ha crecido!» cuando cambia de forma. Sale siempre al acabar
 * (nunca a mitad), gane o pierda; en el jefe y el Guardián espera a volver
 * al mapa o al castillo, después de sus escenas.
 */

export const STAGE_NAME: Readonly<Record<GrowthStage, StringKey>> = { 1: 'growthStage1', 2: 'growthStage2', 3: 'growthStage3' };

/** Nombre de la forma en el idioma del niño. */
export function stageName(stage: GrowthStage, locale: Locale): string {
  return tr(STAGE_NAME[stage], locale);
}

/** Suma las cuentas resueltas a la compañera (si hay) y dice qué ha cambiado. No guarda: lo hace quien llama. */
export function growCompanion(progress: PlayerProgress, resolved: number): (GrowthChange & { id: CreatureId }) | undefined {
  const id = progress.companion?.id;
  if (!id || resolved <= 0) return undefined;
  const before = growthOf(progress.collection, id);
  progress.collection = addGrowth(progress.collection, id, resolved);
  const change = growthChange(before, growthOf(progress.collection, id));
  return { ...change, id };
}

/** «¡Ha crecido!»: el personaje levanta a su compañera ya en la forma nueva. */
export function gotGrowth(id: CreatureId, count: number, shiny: boolean, young: boolean): GotItem {
  const creature = getCreature(id);
  const stage = growthStage(count);
  const look = shiny ? shinyLook(creature.look) : creature.look;
  const both = (key: StringKey, vars: Record<string, string | number> = {}): { es: string; ca: string } => ({ es: trf(key, 'es', vars), ca: trf(key, 'ca', vars) });
  return {
    title: both('growthTitle'),
    name: { es: trf('growthName', 'es', { name: creature.name.es, stage: stageName(stage, 'es') }), ca: trf('growthName', 'ca', { name: creature.name.ca, stage: stageName(stage, 'ca') }) },
    art: cropGrid(drawCreatureFrame(look, 0, stage)),
    // De 5 a 8, sin números; de 8 a 12, cuánto ayuda ahora.
    line: young ? both('growthYoungLine') : both('growthNowHits', { n: GROWTH.damage[stage] }),
    // Es un momento grande: un poco más que un objeto normal (2,2 s); de 5 a 8 la voz lo lee.
    ms: young ? 3400 : 3000,
  };
}

let pending: { item: GotItem; tip?: string }[] = [];

/** Apunta lo que hay que enseñar al acabar (si ha cambiado de forma o ha llegado al tope). */
export function queueGrowthNews(progress: PlayerProgress, change: (GrowthChange & { id: CreatureId }) | undefined): void {
  if (!change || !change.grew) return;
  const shiny = progress.companion?.shiny === true;
  const name = getCreature(change.id).name[progress.locale];
  pending.push({ item: gotGrowth(change.id, change.after, shiny, progress.band === 'young'), ...(change.full ? { tip: trf('growthFullTip', progress.locale, { name }) } : {}) });
}

/** Enseña lo apuntado (en el combate, al acabar; si no, al volver al mapa o al castillo). */
export function flushGrowthNews(): void {
  const now = pending;
  pending = [];
  for (const { item, tip } of now) {
    void showItemGet([item]).then(() => {
      if (tip) banner(tip, 'info', 3600);
    });
  }
}
