import Phaser from 'phaser';
import { TOWER_ART } from '@kalku/art';
import { dateKey, getPiece, ruleNow, TOWER, towerPlan, towerToday, type TowerFloor, type TowerState } from '@kalku/content';
import { currentSkill } from '@kalku/exercises';
import { playMusic, sfx } from '../audio/sound';
import { createHeroTexture, HERO_KEY, towerTexture } from '../art/textures';
import { tr, trf } from '../i18n';
import { voiceOn } from '../ownPace';
import { applySettings, loadProgress, type PlayerProgress } from '../progress';
import { hasVoice, speak } from '../speech';
import { TOWER_RULE_ICON, TOWER_RULE_TONE, towerRuleName, towerRuleText } from '../towerText';
import { banner, clearFx, confetti, reducedMotion } from '../ui/fx';
import { glyph, withIcon } from '../ui/icons';
import { gotPiece, showItemGet } from '../ui/itemToast';
import '../ui/tower.css';
import { TOWER_METER_KEY, TOWER_RESULT_KEY, type EncounterData, type TowerResult } from '../worldState';
import { burst, drawBattleBackground, ensureFxTextures } from './battleFx';
import { battleGameSize, fitGameView } from './battleLayout';

/** Dónde se dibuja la torre al empezar y su escala más grande (luego se coloca según el hueco). */
const TOWER_AT = { x: 170, y: 262, scale: 3 } as const;

/**
 * La Torre del día por dentro (#181): los diez pisos de hoy con la regla de
 * cada uno en su puerta, el siguiente que toca y el botón para subir. Se vuelve
 * aquí tras cada piso (el rellano); en el Mirador (piso 5) se ofrece descansar.
 * Arriba, la cumbre se celebra con un regalo. Sin prisa: lo de hoy se queda
 * hasta salir y mañana hay pisos nuevos; no subir no quita nada.
 */
export class TowerScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  /** El día de esta torre (si pasa la medianoche dentro, sigue siendo la misma). */
  private day = '';
  private root: HTMLElement | undefined;

  constructor() {
    super('tower');
  }

  init(data: { day?: string } | undefined): void {
    this.day = data?.day ?? dateKey(new Date());
  }

  create(): void {
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    ensureFxTextures(this);
    playMusic('story');
    clearFx();
    const state = towerToday(this.progress.tower, this.day);
    const tower = this.add.image(TOWER_AT.x, TOWER_AT.y, towerTexture(state.floor)).setOrigin(0.5, 1).setScale(TOWER_AT.scale).setDepth(1);
    createHeroTexture(this, this.progress.outfit);
    const hero = this.add.image(TOWER_AT.x + 90, TOWER_AT.y, HERO_KEY, 0).setOrigin(0.5, 1).setScale(3).setDepth(1);

    const result = this.registry.get(TOWER_RESULT_KEY) as TowerResult | undefined;
    this.registry.remove(TOWER_RESULT_KEY);
    const fresh = result && result.day === this.day ? result : undefined;
    this.buildPanel(state, fresh);
    // Llena su hueco como el combate (sin bandas), también al volver de un piso o al girar el móvil.
    let backdrop: Phaser.GameObjects.Graphics | undefined;
    fitGameView(this, document.getElementById('game'), (size) => {
      backdrop?.destroy();
      backdrop = drawBattleBackground(this, size.width, size.height);
      const scale = Math.max(1.5, Math.min(TOWER_AT.scale, (size.height - 24) / TOWER_ART.height));
      const x = Math.round(size.width * 0.38);
      const y = size.height - 8;
      tower.setScale(scale).setPosition(x, y);
      hero.setScale(scale).setPosition(x + 30 * scale, y);
    }, (w, h) => battleGameSize(w, h, window.innerWidth < window.innerHeight));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.root?.remove();
      this.root = undefined;
    });
    if (fresh?.summit) this.celebrateSummit(tower, fresh.summit);
    else if (fresh?.won && !reducedMotion()) this.tweens.add({ targets: tower, scaleY: tower.scaleY * 1.04, duration: 160, yoyo: true });
  }

  /** Cumbre: el banderín sube, los números del 1 al 10 en chispas y un solo regalo en la mano (4 s, se salta tocando). */
  private celebrateSummit(tower: Phaser.GameObjects.Image, summit: NonNullable<TowerResult['summit']>): void {
    const locale = this.progress.locale;
    sfx('win');
    confetti(80);
    banner(tr('towerSummit', locale), 'win', 2400);
    if (!reducedMotion()) {
      for (let n = 1; n <= TOWER.floors; n++) {
        this.time.delayedCall(n * 120, () => burst(this, tower.x - 12 + (n % 3) * 12, tower.y - 30 - n * 18, 'star', 4));
      }
    }
    const piece = summit.piece ? getPiece(summit.piece) : undefined;
    this.time.delayedCall(1600, () => {
      if (!this.scene.isActive()) return;
      if (piece) void showItemGet([gotPiece(piece)]);
      else if (summit.coins > 0) banner(`+${summit.coins} ${tr('coins', locale)}`, 'streak', 2200);
    });
  }

  private buildPanel(state: TowerState, result: TowerResult | undefined): void {
    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    const locale = this.progress.locale;
    const young = this.progress.band === 'young';
    const plan = towerPlan(this.day);
    const root = el('div', 'panel tower-panel');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', tr('towerName', locale));
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.root = root;

    root.append(withIcon(el('p', 'panel-title tower-title', tr('towerName', locale)), 'castle', 24));
    if (state.floor === 0 && state.losses === 0) root.append(el('p', 'tower-intro', tr(young ? 'towerIntroYoung' : 'towerIntro', locale)));

    // Los pisos, de arriba abajo: hechos (con su marca), el que toca y los de después (con su regla en la puerta).
    const list = el('ol', 'tower-floors');
    list.setAttribute('reversed', '');
    for (const floor of [...plan.floors].reverse()) {
      const done = floor.floor <= state.floor;
      const next = floor.floor === state.floor + 1;
      const li = el('li', 'tower-floor');
      li.dataset.state = done ? 'done' : next ? 'next' : 'later';
      li.dataset.tone = TOWER_RULE_TONE[floor.rule];
      li.append(el('span', 'tower-floor-num', String(floor.floor)), iconSpan('tower-floor-icon', glyph(TOWER_RULE_ICON[floor.rule], 24)), el('span', 'tower-floor-name', tr(towerRuleName(floor.rule), locale)));
      if (done) li.append(iconSpan('tower-floor-done', glyph('check', 24)));
      if (floor.floor === TOWER.lookout) li.append(iconSpan('tower-floor-lookout', glyph({ gadget: 'catalejo' }, 24)));
      list.append(li);
    }

    const actions = el('div', 'tower-actions');
    const leaveButton = button(tr('backToMap', locale), 'btn', () => this.leave());
    const next = plan.floors[state.floor];
    if (!next) {
      // Arriba: se acabó por hoy, sin prisa.
      root.append(list, el('p', 'tower-done', tr('towerDone', locale)), el('p', 'tower-tomorrow', tr('towerTomorrow', locale)));
      actions.append(leaveButton);
      root.append(actions);
      ui.append(root);
      return;
    }
    const rule = ruleNow(next, state.losses);
    const detail = el('div', 'tower-next');
    detail.dataset.tone = rule === undefined ? 'easy' : TOWER_RULE_TONE[rule];
    const phrase = rule === undefined ? tr('towerRuleNone', locale) : tr(towerRuleText(rule, young), locale);
    detail.append(iconSpan('tower-next-icon', glyph(rule === undefined ? { portrait: 'uni' } : TOWER_RULE_ICON[rule], 48)), el('p', 'tower-next-text', `${trf('towerFloorLabel', locale, { n: next.floor })}: ${phrase}`));
    if (!young) detail.append(el('p', 'tower-hearts', trf('towerHearts', locale, { n: TOWER.hearts[this.progress.band] })));
    // En el Mirador (justo después del piso 5) se ofrece descansar: es un buen sitio para parar.
    if (result?.won && result.floor === TOWER.lookout) root.append(withIcon(el('p', 'tower-lookout', tr('towerLookout', locale)), { gadget: 'catalejo' }, 24));
    const climb = button(result?.won && result.floor === TOWER.lookout ? tr('towerGoOn', locale) : trf('towerClimb', locale, { n: next.floor }), 'btn btn-primary', () => this.climb(next, state));
    const rest = result?.won && result.floor === TOWER.lookout ? button(tr('towerRest', locale), 'btn', () => this.leave()) : leaveButton;
    actions.append(climb, rest);
    root.append(detail, actions, list);
    ui.append(root);
    requestAnimationFrame(() => {
      climb.focus({ preventScroll: true });
      // Si la lista de pisos se desliza (móvil en vertical), que se vea el piso que toca.
      const now = list.querySelector<HTMLElement>('[data-state="next"]');
      if (now && list.scrollHeight > list.clientHeight) list.scrollTop = now.offsetTop - list.offsetTop - list.clientHeight / 2 + now.offsetHeight / 2;
    });
    // De 5 a 8 años la regla se oye siempre; de 8 a 12, con la voz automática.
    if ((young || voiceOn(this.progress)) && hasVoice(locale)) speak(phrase, locale);
  }

  /** Sube al piso que toca: un minicombate con su criatura y su regla. */
  private climb(floor: TowerFloor, state: TowerState): void {
    sfx('door');
    const data: EncounterData = {
      wandererId: -1,
      data: { creature: floor.creature, skill: currentSkill(this.progress.profile), slot: 'current' },
      tower: { day: this.day, floor: floor.floor, rule: ruleNow(floor, state.losses), losses: state.losses },
    };
    this.scene.start('battle', data);
  }

  /** Vuelve al mapa: el Chispómetro de la torre se vacía (el piso de hoy se queda). */
  private leave(): void {
    this.registry.remove(TOWER_METER_KEY);
    sfx('door');
    this.scene.start('world');
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Un hueco con un dibujo dentro (la regla del piso, la marca de hecho). */
function iconSpan(className: string, image: HTMLImageElement): HTMLSpanElement {
  const node = el('span', className);
  node.append(image);
  return node;
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}
