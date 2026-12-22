import type { Locale } from '@kalku/exercises';
import { tr } from '../i18n';
import { icon } from './icons';

export interface HudState {
  locale: Locale;
  coins: number;
  /** Experiencia total; de ella salen el nivel y la barra. */
  xp: number;
  gems: number;
  skillName: string;
  /** Dominio de la habilidad actual, 0–100. */
  mastery: number;
}

/** Marcador superior del combate: Cifras y gemas. */
export class Hud {
  private readonly root: HTMLElement;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    container.append(this.root);
  }

  /** De 5 a 8 años, el combate va sin marcador (#260). */
  setHidden(hidden: boolean): void {
    this.root.hidden = hidden;
  }

  /**
   * Solo Cifras y diamantes (debate del 20 dic 2026, H24): el nivel, la
   * habilidad y la barra de dominio son medidores de evaluación y no van a la
   * vista del niño mientras lucha (generan prisa y la habilidad no siempre era
   * la de la cuenta que salía). Siguen en «Mis poderes» y en los informes.
   */
  update(state: HudState): void {
    const coins = document.createElement('span');
    coins.className = 'hud-coins';
    coins.textContent = ` ${state.coins} ${tr('coins', state.locale)}`;
    coins.prepend(icon('coin', 24));

    const gems = document.createElement('span');
    gems.className = 'hud-gems';
    gems.textContent = ` ${state.gems}`;
    gems.prepend(icon('gem', 24));
    gems.setAttribute('aria-label', `${state.gems} ${tr('gemsWord', state.locale)}`);

    this.root.replaceChildren(coins, gems);
  }
}
