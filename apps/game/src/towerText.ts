import type { IconId } from '@kalku/art';
import type { TowerRule } from '@kalku/content';
import type { StringKey } from './i18n';

/** Icono de cada regla de la Torre del día (#181): se ve en la puerta del piso y en el cartel del combate. */
export const TOWER_RULE_ICON: Readonly<Record<TowerRule | 'top', IconId>> = {
  sleepy: 'sleep',
  chainReady: 'bolt',
  shielded: 'shield',
  smash: 'boom',
  oneCard: 'card',
  review: 'repeat',
  challenge: 'star',
  maniaNow: 'trick',
  echo: 'link',
  mirror: 'mirror',
  top: 'castle',
};

const KEY: Readonly<Record<TowerRule | 'top', string>> = {
  sleepy: 'Sleepy',
  chainReady: 'ChainReady',
  shielded: 'Shielded',
  smash: 'Smash',
  oneCard: 'OneCard',
  review: 'Review',
  challenge: 'Challenge',
  maniaNow: 'ManiaNow',
  echo: 'Echo',
  mirror: 'Mirror',
  top: 'Top',
};

/** Nombre corto de la regla (la lista de pisos). */
export function towerRuleName(rule: TowerRule | 'top'): StringKey {
  return `towerRule${KEY[rule]}` as StringKey;
}

/** La frase de la regla: más corta de 5 a 8 años. */
export function towerRuleText(rule: TowerRule | 'top', young: boolean): StringKey {
  return `towerRule${KEY[rule]}${young ? 'Young' : 'Older'}` as StringKey;
}

/** Reglas de respiro (se pintan en verde) y duras (en naranja); nunca en rojo. */
export const TOWER_RULE_TONE: Readonly<Record<TowerRule | 'top', 'easy' | 'hard' | 'plain'>> = {
  sleepy: 'easy',
  chainReady: 'easy',
  mirror: 'easy',
  shielded: 'hard',
  smash: 'hard',
  oneCard: 'hard',
  challenge: 'hard',
  review: 'plain',
  maniaNow: 'plain',
  echo: 'plain',
  top: 'hard',
};
