import Phaser from 'phaser';
import {
  canFight,
  castleProgress,
  characterName,
  creaturesForSkill,
  extraHearts,
  getCastle,
  guardianLosses,
  guardianSmash,
  heartPieces,
  keyPicks,
  nextRoom,
  scholarOfCastle,
  throneHearts,
  throneOpen,
  winKey,
  type CastleDefinition,
  type CastleRoom,
  type KeyKind,
  type ScholarDefinition,
} from '@kalku/content';
import { createRng, randomSeed, type Rng } from '@kalku/exercises';
import type { MapSpriteId } from '@kalku/art';
import type { SceneId } from '@kalku/content';
import { playMusic, sfx } from '../audio/sound';
import { castleTexture, createHeroTexture, HERO_KEY, mapSpriteKey } from '../art/textures';
import { tr, trf, type StringKey } from '../i18n';
import { applySettings, loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { scholarLabel, visitScholar } from '../scholarVisit';
import { playScenes } from '../storyFlow';
import { banner, clearFx, confetti } from '../ui/fx';
import { scholarPortraitCanvas } from '../ui/scholarCanvas';
import { portraitCanvas, spriteCanvas } from '../ui/spriteCanvas';
import { CASTLE_RESULT_KEY, type CastleResult, type EncounterData } from '../worldState';
import type { RestSceneData } from './RestScene';
import { drawBattleBackground, ensureFxTextures } from './battleFx';
import { GAME_HEIGHT as H, GAME_WIDTH as W } from './BattleScene';
import '../ui/castle.css';
import '../ui/scholars.css';
import { announceGadgets } from '../gadgetNews';
import { openBackpackPanel } from '../ui/BackpackPanel';

export interface CastleSceneData {
  castle: string;
}

/** Nombre de cada forma de ganar una llave, para el plano. */
const KEY_LABEL: Readonly<Record<KeyKind, StringKey>> = {
  rescue: 'keyKindRescue',
  painting: 'keyKindPainting',
  room: 'keyKindRoom',
  choice: 'keyKindChoice',
  lookout: 'keyKindLookout',
};

/**
 * Dentro de un castillo (hito 11, #198–#201): el plano con sus salas, cada una
 * con su llave y quien la da, y el salón del trono. El plano es HTML (letra
 * clara, botones grandes); detrás, la fachada del castillo en pixel art.
 *
 * - La sala que toca brilla (Brote), pero se puede entrar en cualquiera.
 * - Salir a mitad no quita nada: las llaves ganadas se quedan.
 * - Con todas las llaves se abre el trono: el punto débil del Guardián está escrito al lado,
 *   con lo que quita su golpe fuerte (`guardianSmash`).
 * - Antes de cada duelo con el Guardián, el portero cura todos los corazones con
 *   una cuenta, como Olivia (acta del Guardián, 10 dic): para las llaves no.
 * - Con el castillo ganado: revancha sin nota o repetir la prueba (nunca baja).
 * - El retrato de su sabia o sabio (docs/SABIOS.md): la primera vez que se
 *   entra se presenta sola y da su cromo; luego se vuelve a escuchar desde el
 *   plano, y en el trono recuerda su truco para el Guardián. No da ventaja.
 */
export class CastleScene extends Phaser.Scene {
  private progress!: PlayerProgress;
  private castle!: CastleDefinition;
  private panel: HTMLElement | undefined;
  private rng!: Rng;

  constructor() {
    super('castle');
  }

  init(data: Partial<CastleSceneData> = {}): void {
    const castle = getCastle(data.castle);
    if (castle) this.castle = castle;
  }

  create(data: Partial<CastleSceneData> = {}): void {
    const castle = getCastle(data.castle) ?? this.castle;
    if (!castle) return void this.scene.start('world');
    this.castle = castle;
    this.progress = loadProgress();
    applySettings(this.progress.settings);
    ensureFxTextures(this);
    if (!this.textures.exists(HERO_KEY)) createHeroTexture(this, this.progress.outfit);
    playMusic('story');
    clearFx();
    this.rng = createRng(randomSeed());

    drawBattleBackground(this, W, H, 'cave');
    const won = castleProgress(this.progress.castles, castle.id).won;
    const facade = castle.style === 'restas' ? { w: 3, h: 5 } : { w: 5, h: 4 };
    this.add.image(W / 2, H / 2 - 10, castleTexture(this, castle.style, facade.w, facade.h, won)).setScale(facade.h === 5 ? 2.4 : 2.6).setAlpha(0.9);
    this.add.image(W / 2 + 120, H - 50, HERO_KEY, 0).setScale(3).setFlipX(true);
    this.add.image(W / 2 - 120, H - 54, mapSpriteKey(castle.guardian as MapSpriteId)).setScale(3).setAlpha(won ? 1 : 0.55);

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();
    this.panel = document.createElement('div');
    this.panel.className = 'panel castle-panel';
    ui.append(this.panel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.panel?.remove());

    // Primera entrada (sin una llave o un duelo que celebrar): el retrato se presenta solo.
    const fresh = this.registry.get(CASTLE_RESULT_KEY) === undefined;
    if (!this.applyResult()) this.showPlan();
    const scholar = scholarOfCastle(castle.id);
    if (fresh && scholar && !this.progress.scholars.includes(scholar.id)) void this.listenScholar(scholar, false);
    // El artilugio del castillo o de la revancha, si no salió ya en el combate (sin pisar al retrato que se presenta).
    else this.time.delayedCall(600, () => void announceGadgets(this.progress, { bike: false }));
  }

  /** Escucha al retrato (con su truco si `tip`) y vuelve a pintar el plano con su cromo ya ganado. */
  private async listenScholar(scholar: ScholarDefinition, tip: boolean): Promise<void> {
    await visitScholar(scholar, { tip });
    if (!this.scene.isActive()) return;
    this.progress = loadProgress();
    if (this.panel?.querySelector('.castle-plan')) this.showPlan();
  }

  /**
   * Lo que pasó en la última llave (combate, cuadro, puerta o sala): se apunta
   * y se celebra. Tras perder con el Guardián se vuelve al trono (devuelve true).
   */
  private applyResult(): boolean {
    const result = this.registry.get(CASTLE_RESULT_KEY) as CastleResult | undefined;
    this.registry.remove(CASTLE_RESULT_KEY);
    if (!result || result.castle !== this.castle.id) return false;
    // Duelo con el Guardián perdido: se vuelve al trono para intentarlo enseguida (con el consejo de Uni si no paró su golpe fuerte).
    if (!result.room) {
      if (result.won || castleProgress(this.progress.castles, this.castle.id).won) return false;
      this.showThrone(result.smashTaken === true);
      return true;
    }
    const locale = this.progress.locale;
    if (!result.won) {
      banner(tr('castleKeyFailed', locale), 'info', 2600);
      return false;
    }
    const before = castleProgress(this.progress.castles, this.castle.id).keys.length;
    this.progress.castles = winKey(this.progress.castles, this.castle.id, result.room);
    saveProgress(this.progress);
    if (castleProgress(this.progress.castles, this.castle.id).keys.length > before) {
      sfx('chest');
      confetti(50);
      banner(tr('castleKeyGot', locale), 'win', 2200);
    }
    return false;
  }

  /** El plano: las salas con su llave, el trono y salir. */
  private showPlan(): void {
    const panel = this.panel;
    if (!panel) return;
    const locale = this.progress.locale;
    const castle = this.castle;
    const state = castleProgress(this.progress.castles, castle.id);
    const next = nextRoom(this.progress.castles, castle);
    const title = el('p', 'panel-title', castle.name[locale]);
    const keys = el('p', 'castle-keys', trf('castleKeys', locale, { n: Math.min(state.keys.length, castle.keysForThrone), total: castle.keysForThrone }));
    const keyRow = el('div', 'castle-key-row');
    keyRow.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < castle.keysForThrone; i++) keyRow.append(el('span', i < state.keys.length ? 'castle-key castle-key-on' : 'castle-key', '🔑'));
    const plan = el('div', 'castle-plan');
    const scholar = scholarOfCastle(castle.id);
    if (scholar) plan.append(this.scholarCard(scholar));
    for (const room of castle.rooms) plan.append(this.roomCard(room, state.keys.includes(room.id), next !== 'throne' && next?.id === room.id));
    plan.append(this.throneCard(next === 'throne'));
    const children: HTMLElement[] = [title, keys, keyRow, plan];
    // Aventura: Nora va siempre un paso por delante y deja notas firmadas con un cero.
    if (this.progress.band === 'older' && !state.won) children.push(el('p', 'castle-nora', tr('castleNora', locale)));
    children.push(button(tr('castleBack', locale), 'btn btn-quiet', () => this.scene.start('world')));
    panel.replaceChildren(...children);
  }

  private roomCard(room: CastleRoom, have: boolean, isNext: boolean): HTMLElement {
    const locale = this.progress.locale;
    const card = button('', `castle-room${have ? ' castle-room-done' : ''}${isNext ? ' castle-room-next' : ''}`, () => this.showRoom(room));
    card.setAttribute('aria-label', `${room.name[locale]}. ${tr(KEY_LABEL[room.key], locale)}. ${tr(have ? 'castleKeyHave' : isNext ? 'castleKeyNext' : 'castleKeyLater', locale)}`);
    card.append(
      spriteCanvas(room.who.sprite, 'castle-room-art'),
      el('span', 'castle-room-name', room.name[locale]),
      el('span', 'castle-room-kind', tr(KEY_LABEL[room.key], locale)),
      el('span', 'castle-room-state', have ? `🔑 ${tr('castleKeyHave', locale)}` : isNext ? `✨ ${tr('castleKeyNext', locale)}` : ' '),
    );
    return card;
  }

  /** El retrato de su sabia o sabio: no da llave; se escucha cuando se quiera (y la primera vez, sola). */
  private scholarCard(scholar: ScholarDefinition): HTMLElement {
    const locale = this.progress.locale;
    const met = this.progress.scholars.includes(scholar.id);
    const card = button('', `castle-room castle-scholar${met ? '' : ' castle-scholar-new'}`, () => {
      sfx('tap');
      void this.listenScholar(scholar, true);
    });
    card.setAttribute('aria-label', scholarLabel(scholar, locale));
    card.append(
      scholarPortraitCanvas(scholar.id, 'castle-room-art castle-scholar-art'),
      el('span', 'castle-room-name', scholar.short[locale]),
      el('span', 'castle-room-kind', scholar.job[locale]),
      el('span', 'castle-room-state', met ? `🔊 ${tr('scholarListen', locale)}` : `✨ ${tr('scholarNew', locale)}`),
    );
    return card;
  }

  /** En el trono, el retrato pequeño de su sabia o sabio con el truco para el Guardián. */
  private scholarTip(): HTMLElement[] {
    const scholar = scholarOfCastle(this.castle.id);
    if (!scholar) return [];
    const locale = this.progress.locale;
    const box = el('div', 'castle-who castle-scholar-tip');
    box.append(scholarPortraitCanvas(scholar.id, 'castle-who-art castle-scholar-art'), el('p', 'castle-line', `${tr('scholarTip', locale)} (${scholar.short[locale]}): ${scholar.tip[locale]}`));
    return [box];
  }

  private throneCard(isNext: boolean): HTMLElement {
    const locale = this.progress.locale;
    const castle = this.castle;
    const open = throneOpen(this.progress.castles, castle);
    const won = castleProgress(this.progress.castles, castle.id).won;
    const guardian = characterName(castle.guardian)[locale];
    const state = won ? `🔔 ${tr('castleWonLabel', locale)}` : open ? trf('castleThroneOpen', locale, { guardian }) : trf('castleThroneLocked', locale, { n: castle.keysForThrone });
    const card = button('', `castle-room castle-throne${open ? '' : ' castle-room-locked'}${isNext ? ' castle-room-next' : ''}${won ? ' castle-room-done' : ''}`, () => this.showThrone());
    card.disabled = !open;
    card.setAttribute('aria-label', `${tr('castleThrone', locale)}. ${state}`);
    card.append(spriteCanvas(castle.guardian as MapSpriteId, 'castle-room-art'), el('span', 'castle-room-name', tr('castleThrone', locale)), el('span', 'castle-room-state', state));
    return card;
  }

  /** Una sala: quien da la llave dice lo suyo y se elige empezar (o, en la puerta, cómo). */
  private showRoom(room: CastleRoom): void {
    const panel = this.panel;
    if (!panel) return;
    const locale = this.progress.locale;
    const have = castleProgress(this.progress.castles, this.castle.id).keys.includes(room.id);
    const who = el('div', 'castle-who');
    who.append(spriteCanvas(room.who.sprite, 'castle-who-art'), el('p', 'castle-line', room.who.line[locale]));
    const actions: HTMLElement[] = [];
    if (room.key === 'choice') {
      actions.push(el('p', 'castle-choice', tr('castleChoiceAsk', locale)));
      actions.push(row(button(tr('castleChoiceQuestions', locale), 'btn btn-primary', () => this.startRiddles(room, 3, true)), button(tr('castleChoiceDuel', locale), 'btn btn-primary', () => this.startKeyBattle(room))));
    } else {
      actions.push(button(tr('castleGo', locale), 'btn btn-primary', () => this.startKey(room)));
    }
    panel.replaceChildren(
      el('p', 'panel-title', room.name[locale]),
      who,
      ...(have ? [el('p', 'castle-again', tr('castleKeyAgain', locale))] : []),
      ...actions,
      button(tr('back', locale), 'btn btn-quiet', () => this.showPlan()),
    );
    panel.querySelector<HTMLElement>('.btn-primary')?.focus();
  }

  /**
   * El salón del trono: el punto débil del Guardián, lo que quita su golpe
   * fuerte y el duelo (o, ya ganado, revancha y repetir la prueba). `tip`: se
   * acaba de perder sin parar el golpe fuerte; Uni lo recuerda.
   */
  private showThrone(tip = false): void {
    const panel = this.panel;
    const castle = this.castle;
    if (!panel || !throneOpen(this.progress.castles, castle)) return;
    const locale = this.progress.locale;
    const won = castleProgress(this.progress.castles, castle.id).won;
    const guardian = characterName(castle.guardian)[locale];
    const smash = guardianSmash(castle, guardianLosses(this.progress.castles, castle.id));
    const who = el('div', 'castle-who');
    const lines = el('div', 'castle-lines');
    lines.append(el('p', 'castle-line', `${tr('castleWeakness', locale)}: ${castle.weakness[locale]}`), el('p', 'castle-line castle-smash', trf('castleSmash', locale, { n: smash })));
    who.append(spriteCanvas(castle.guardian as MapSpriteId, 'castle-who-art'), lines);
    const uni = el('div', 'castle-who castle-uni');
    uni.setAttribute('role', 'status');
    uni.append(portraitCanvas('uni', 'castle-who-art castle-uni-art'), el('p', 'castle-line', trf('castleUniTip', locale, { n: smash })));
    const best = this.progress.exams[castle.id];
    panel.replaceChildren(
      el('p', 'panel-title', tr('castleThrone', locale)),
      who,
      // Tras perder sin parar el golpe fuerte, el consejo de Uni ocupa el sitio del truco (una sola ayuda en pantalla).
      ...(tip && !won ? [uni] : this.scholarTip()),
      ...(best ? [el('p', 'castle-best', `${'★'.repeat(best.stars)}${'☆'.repeat(3 - best.stars)}`)] : []),
      ...(won
        ? [row(button(tr('castleRematch', locale), 'btn btn-primary', () => void this.startGuardian({ rematch: true })), button(tr('castleRetest', locale), 'btn', () => void this.startGuardian({ retest: true })))]
        : [button(trf('castleFight', locale, { guardian }), 'btn btn-primary', () => void this.startGuardian({}))]),
      row(button(`🎒 ${tr('backpackOpen', locale)}`, 'btn', () => void this.openBackpack()), button(tr('back', locale), 'btn btn-quiet', () => this.showPlan())),
    );
    panel.querySelector<HTMLElement>('.btn-primary')?.focus();
  }

  /** 🎒 Antes del Guardián se prepara la mochila; al cerrar se vuelve al trono. */
  private async openBackpack(): Promise<void> {
    const ui = document.getElementById('ui');
    if (!ui) return;
    sfx('tap');
    await openBackpackPanel(ui);
    this.progress = loadProgress();
    this.showThrone();
  }

  private startKey(room: CastleRoom): void {
    if (room.key === 'painting') return this.startRiddles(room, 1, false);
    if (room.key === 'room') return void this.scene.start('puzzle', { castleRoom: { castle: this.castle.id, room: room.id } });
    this.startKeyBattle(room);
  }

  private startRiddles(room: CastleRoom, need: number, plain: boolean): void {
    sfx('step');
    this.scene.start('riddle', { castle: this.castle.id, room: room.id, need, plain });
  }

  /** Sin corazones no se lucha: hay que ir a curarse a la casa del corazón (lo ganado se queda). */
  private canFightNow(): boolean {
    if (canFight(loadProgress().hearts ?? undefined)) return true;
    sfx('wrong');
    banner(tr('heartsNone', this.progress.locale), 'info', 2600);
    return false;
  }

  /** Rescate, vigía o el duelo de la puerta: un combate con cuentas del motor (con repaso si sabe algo de antes). */
  private startKeyBattle(room: CastleRoom): void {
    if (!this.canFightNow()) return;
    const pick = keyPicks(this.progress.profile, this.rng, 1)[0] ?? { skill: 'add-within-10', slot: 'current' as const };
    const creature = this.rng.pick(creaturesForSkill(pick.skill)).id;
    const data: EncounterData = { wandererId: -1, data: { creature, skill: pick.skill, slot: pick.slot }, story: { where: 'castle', castle: this.castle.id, room: room.id } };
    this.scene.start('battle', data);
  }

  /**
   * Antes de cada duelo con el Guardián (también la revancha y repetir la
   * prueba): si falta algún corazón, el portero pide una cuenta como Olivia y
   * cura todos, también los de más, y el duelo empieza enseguida (en
   * `RestScene`). Con todos, «¡Suerte!» y se entra directo. Por eso entrar al
   * trono ya no pide tener un corazón (acta del Guardián, tema 2).
   */
  private async startGuardian(mode: { rematch?: boolean; retest?: boolean }): Promise<void> {
    const castle = this.castle;
    const data = this.guardianBattle(mode);
    const scenes: SceneId[] = !mode.rematch && !mode.retest ? [castle.scenes.throne] : [];
    const progress = loadProgress();
    const now = throneHearts(progress.band, progress.hearts ?? undefined, extraHearts(heartPieces(progress.roomsDone)));
    if ((progress.hearts ?? now.max) < now.max) {
      const doorman: RestSceneData = { doorman: { castle: castle.id, battle: data, scenes } };
      sfx('step');
      this.scene.start('rest', doorman);
      return;
    }
    banner(tr('doormanReady', this.progress.locale), 'win', 1800);
    if (scenes.length > 0) await playScenes(scenes);
    if (!this.scene.isActive()) return;
    this.scene.start('battle', data);
  }

  /** El combate con el Guardián: la criatura de relleno no se ve (el Guardián la sustituye). */
  private guardianBattle(mode: { rematch?: boolean; retest?: boolean }): EncounterData {
    const castle = this.castle;
    const pick = keyPicks(this.progress.profile, this.rng, 1)[0] ?? { skill: castle.skills[0] ?? 'add-within-10', slot: 'current' as const };
    const data: EncounterData = {
      wandererId: -1,
      data: { creature: 'problemus-cuentin', skill: pick.skill, slot: pick.slot },
      story: { where: 'guardian', castle: castle.id, ...(mode.rematch ? { rematch: true } : {}), ...(mode.retest ? { retest: true } : {}) },
    };
    return data;
  }
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function row(...children: HTMLElement[]): HTMLElement {
  const node = el('div', 'row');
  node.append(...children);
  return node;
}

function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  if (label) node.textContent = label;
  node.addEventListener('pointerdown', (e) => e.stopPropagation());
  node.addEventListener('click', onClick);
  return node;
}
