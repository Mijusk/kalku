import Phaser from 'phaser';
import { characterName, FAVORS_SOURCE, MEDALS, regionDone, albumPages, chooseCompanion, collectionStatus, EVENTS_ALBUM, EXPLORER_RANKS, explorerRank, gemStatus, getEvent, pointsToNextRank, regionStory, shinySprite, studyCard, studyPoints, studyTaskText, TREASURE_SOURCES, type CreatureDefinition } from '@kalku/content';
import { getSkill } from '@kalku/exercises';
import { drawChest, drawMapSprite, gridToRgba, OBJECT_PX } from '@kalku/art';
import type { Locale } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { applySettings, loadProgress, saveProgress } from '../progress';
import { sfx } from '../audio/sound';
import { gemCanvas } from '../ui/gemCanvas';
import '../ui/medals.css';

/** Color de la silueta de las criaturas que faltan. */
const SILHOUETTE = '#1b2a1f';

/**
 * Colección de criaturas rescatadas, como un álbum con una página por región
 * (y otra para los invitados de temporada): las que ya tienes con su dibujo y
 * su nombre (brillantes, con su pegatina), y las que faltan en silueta. Solo se mira; no da
 * ventaja en el combate. Todo es HTML, como el resto de textos.
 */
export class CollectionScene extends Phaser.Scene {
  constructor() {
    super('collection');
  }

  create(): void {
    const progress = loadProgress();
    const locale = progress.locale;
    applySettings(progress.settings);
    this.cameras.main.setBackgroundColor('#2d4a35');

    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Falta el contenedor #ui');
    ui.replaceChildren();

    const status = collectionStatus(progress.collection);
    const rescued = status.filter((s) => s.rescued).length;
    const shinies = status.filter((s) => s.shiny).length;

    const root = document.createElement('div');
    root.className = 'collection';
    const title = document.createElement('p');
    title.className = 'panel-title';
    title.textContent = `${tr('collection', locale)} · ${rescued}/${status.length} ${tr('collectionCount', locale)}${shinies > 0 ? ` · ✨ ${shinies} ${tr('shinyCount', locale)}` : ''}`;
    const note = document.createElement('p');
    note.className = 'panel-note';
    note.textContent = tr('companionNote', locale);
    root.append(title, this.rankLine(locale));
    if (rescued > 0) root.append(note);
    const companionButtons: { id: string; button: HTMLButtonElement }[] = [];
    const refreshCompanion = (): void => {
      const current = loadProgress().companion?.id;
      for (const { id, button } of companionButtons) {
        const on = id === current;
        button.setAttribute('aria-pressed', String(on));
        button.textContent = tr(on ? 'companionActive' : 'companionChoose', locale);
      }
    };

    // Álbum: una página por región (y la de los invitados de temporada), con su pegatina al completarla.
    for (const page of albumPages(progress.collection)) {
      const heading = document.createElement('p');
      heading.className = 'album-heading';
      const pageName = page.id === EVENTS_ALBUM ? tr('albumEvents', locale) : regionStory(page.id).name[locale];
      heading.textContent = `${pageName} · ${page.entries.filter((e) => e.rescued).length}/${page.entries.length}`;
      if (page.complete) {
        const sticker = document.createElement('span');
        sticker.className = 'album-sticker';
        sticker.textContent = `⭐ ${tr('albumComplete', locale)}`;
        heading.append(' ', sticker);
      }
      const grid = document.createElement('ul');
      grid.className = 'collection-grid';
      for (const { creature, rescued: has, shiny } of page.entries) {
        const item = document.createElement('li');
        item.className = 'collection-item';
        item.dataset.rescued = String(has);
        const name = document.createElement('span');
        name.className = 'collection-name';
        name.textContent = has ? creature.name[locale] : '?';
        const picture = this.drawCreature(creature, has, locale, shiny);
        if (!has) picture.setAttribute('aria-hidden', 'true');
        item.append(picture, name);
        const card = studyCard(progress.study, creature.id);
        if (card?.complete) {
          const done = document.createElement('span');
          done.className = 'album-study-done';
          done.textContent = `⭐ ${tr('studyCompleteTag', locale)}`;
          item.append(done);
        }
        if (has) {
          // Compañero: solo compañía por el mapa y en el combate, sin ventaja.
          const pick = document.createElement('button');
          pick.type = 'button';
          pick.className = 'btn btn-small companion-button';
          pick.addEventListener('click', () => {
            const p = loadProgress();
            p.companion = p.companion?.id === creature.id ? null : (chooseCompanion(p.collection, creature.id) ?? null);
            saveProgress(p);
            sfx(p.companion ? 'quest' : 'tap');
            refreshCompanion();
          });
          companionButtons.push({ id: creature.id, button: pick });
          item.append(pick);
        }
        if (shiny) {
          const badge = document.createElement('span');
          badge.className = 'album-shiny';
          badge.textContent = `✨ ${tr('shinyTag', locale)}`;
          item.append(badge);
        }
        const event = creature.guest === undefined ? undefined : getEvent(creature.guest);
        if (!has) {
          // Pista de dónde sale: el evento de las invitadas o lo que hay que practicar.
          const hint = document.createElement('span');
          hint.className = 'gem-hint';
          hint.textContent = event ? `${tr('guestHint', locale)}: ${event.name[locale]}` : `${tr('studyHint', locale)}: ${getSkill(creature.skill).name[locale]}`;
          item.append(hint);
        }
        if (card) {
          const open = document.createElement('button');
          open.type = 'button';
          open.className = 'btn btn-small study-button';
          open.textContent = `📖 ${tr('studyOpen', locale)} ${card.done}/${card.tasks.length}`;
          open.addEventListener('click', () => {
            sfx('tap');
            this.showStudy(creature, has, shiny, locale, root);
          });
          item.append(open);
        }
        grid.append(item);
      }
      root.append(heading, grid);
    }

    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'btn btn-primary';
    back.textContent = tr('back', locale);
    back.addEventListener('click', () => this.scene.start('world'));

    // Cambiar el personaje cuando quiera, sin perder nada.
    const outfit = document.createElement('button');
    outfit.type = 'button';
    outfit.className = 'btn btn-small';
    outfit.textContent = tr('createChange', locale);
    outfit.addEventListener('click', () => this.scene.start('create', { fromSettings: true }));

    const gems = gemStatus(progress.gems);
    const gemsTitle = document.createElement('p');
    gemsTitle.className = 'panel-title';
    gemsTitle.textContent = `${tr('myGems', locale)} · ${gems.filter((g) => g.earned).length}/${gems.length}`;
    const gemGrid = document.createElement('ul');
    gemGrid.className = 'collection-grid gem-grid';
    for (const { skill, earned } of gems) {
      const item = document.createElement('li');
      item.className = 'collection-item gem-item';
      item.dataset.earned = String(earned);
      const name = document.createElement('span');
      name.className = 'collection-name';
      name.textContent = skill.name[locale];
      item.append(gemCanvas(skill, earned, 'gem-sprite'), name);
      if (!earned) {
        const hint = document.createElement('span');
        hint.className = 'gem-hint';
        hint.textContent = `${tr('gemHint', locale)}: ${skill.name[locale]}`;
        item.append(hint);
      }
      gemGrid.append(item);
    }

    const treasuresTitle = document.createElement('p');
    treasuresTitle.className = 'panel-title';
    // Cofres de las zonas y secretos de las botas de saltos (#140).
    const owned = TREASURE_SOURCES.filter((z) => progress.treasures.includes(z.treasure.id)).length;
    treasuresTitle.textContent = `${tr('treasures', locale)} · ${owned}/${TREASURE_SOURCES.length}`;
    const treasureGrid = document.createElement('ul');
    treasureGrid.className = 'collection-grid gem-grid';
    for (const zone of TREASURE_SOURCES) {
      const has = progress.treasures.includes(zone.treasure.id);
      const item = document.createElement('li');
      item.className = 'collection-item gem-item';
      item.dataset.earned = String(has);
      const name = document.createElement('span');
      name.className = 'collection-name';
      name.textContent = has ? zone.treasure.name[locale] : '?';
      item.append(this.chestCanvas(has), name);
      if (!has) {
        const hint = document.createElement('span');
        hint.className = 'gem-hint';
        hint.textContent = zone.id === FAVORS_SOURCE.id ? tr('favorsHint', locale) : `${tr('treasureHint', locale)}: ${zone.name[locale]}`;
        item.append(hint);
      }
      treasureGrid.append(item);
    }

    root.append(gemsTitle, gemGrid, treasuresTitle, treasureGrid, ...this.medalSection(locale), outfit, back);
    ui.append(root);
    refreshCompanion();
  }

  /**
   * Medallas partidas (#146): las hechas, enteras; las mitades que lleva en la
   * mochila, con quién tiene la otra; y las demás, en silueta con dónde buscar.
   */
  private medalSection(locale: Locale): HTMLElement[] {
    const progress = loadProgress();
    const state = progress.medals;
    const title = document.createElement('p');
    title.className = 'panel-title';
    title.textContent = `${tr('medalsTitle', locale)} · ${state.done.length}/${MEDALS.length}`;
    const grid = document.createElement('ul');
    grid.className = 'collection-grid gem-grid medal-grid';
    for (const medal of MEDALS) {
      const done = state.done.includes(medal.id);
      const half = !done && state.halves.includes(medal.id);
      const item = document.createElement('li');
      item.className = 'collection-item gem-item';
      item.dataset.earned = String(done);
      item.dataset.medal = medal.id;
      const name = document.createElement('span');
      name.className = 'collection-name';
      name.textContent = done ? medal.name[locale] : half ? trf('medalInBag', locale, { n: medal.mine }) : '?';
      item.append(this.medalCanvas(done ? 'whole' : half ? 'half' : 'none'), name);
      if (!done) {
        const region = regionStory(medal.region).name[locale];
        const open = regionDone(progress.story, medal.region);
        const hint = document.createElement('span');
        hint.className = 'gem-hint';
        hint.textContent = half
          ? trf('medalHolderHint', locale, { npc: characterName(medal.npc)[locale], region })
          : trf(open ? 'medalHiddenHint' : 'medalLockedHint', locale, { region });
        item.append(hint);
      }
      grid.append(item);
    }
    return [title, grid];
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
  private rankLine(locale: Locale): HTMLElement {
    const study = loadProgress().study;
    const rank = EXPLORER_RANKS[explorerRank(study)];
    const missing = pointsToNextRank(study);
    const next = EXPLORER_RANKS[explorerRank(study) + 1];
    const line = document.createElement('p');
    line.className = 'study-rank';
    line.textContent = `🔍 ${tr('studyRank', locale)}: ${rank?.name[locale] ?? ''} · ${trf('studyPoints', locale, { n: studyPoints(study) })}. ${
      missing !== undefined && next ? trf('studyNext', locale, { n: missing, rank: next.name[locale].toLowerCase() }) : tr('studyTopRank', locale)
    }`;
    return line;
  }

  /** Ficha de estudio de una criatura (#145): sus tareas, hechas o no, y el dato curioso si está completa. */
  private showStudy(creature: CreatureDefinition, rescued: boolean, shiny: boolean, locale: Locale, root: HTMLElement): void {
    const card = studyCard(loadProgress().study, creature.id);
    if (!card) return;
    root.querySelector('.study-overlay')?.remove();
    const overlay = document.createElement('div');
    overlay.className = 'study-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    const box = document.createElement('div');
    box.className = 'study-card';
    const title = document.createElement('p');
    title.className = 'study-title';
    title.textContent = `${tr('studyTitle', locale)} · ${rescued ? creature.name[locale] : '?'}`;
    overlay.setAttribute('aria-label', title.textContent);
    const picture = this.drawCreature(creature, rescued, locale, shiny);
    picture.classList.add('study-sprite');
    const about = document.createElement('p');
    about.className = 'study-about';
    about.textContent = rescued ? creature.description[locale] : tr('studyUnknown', locale);
    const list = document.createElement('ul');
    list.className = 'study-tasks';
    for (const { task, done, count } of card.tasks) {
      const li = document.createElement('li');
      li.dataset.done = String(done);
      const counted = task.n !== undefined && !done ? ` (${count}/${task.n})` : '';
      li.textContent = `${done ? '✅' : '⬜'} ${studyTaskText(task, creature)[locale]}${counted}`;
      list.append(li);
    }
    const fact = document.createElement('p');
    fact.className = 'study-fact';
    fact.dataset.open = String(card.complete);
    fact.textContent = card.complete ? `⭐ ${tr('studyFact', locale)}: ${card.entry.fact[locale]}` : `🔒 ${tr('studyFactLocked', locale)}`;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-primary';
    close.textContent = tr('studyClose', locale);
    const shut = (): void => {
      overlay.remove();
      window.removeEventListener('keydown', onKey);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') shut();
    };
    close.addEventListener('click', shut);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) shut();
    });
    window.addEventListener('keydown', onKey);
    box.append(title, picture, about, list, fact, close);
    overlay.append(box);
    root.append(overlay);
    close.focus();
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
  private drawCreature(creature: CreatureDefinition, rescued: boolean, locale: Locale, shiny = false): HTMLCanvasElement {
    const frame = this.textures.getFrame(rescued && shiny ? shinySprite(creature.sprite) : creature.sprite, 0);
    const canvas = document.createElement('canvas');
    canvas.className = 'collection-sprite';
    canvas.width = frame.cutWidth;
    canvas.height = frame.cutHeight;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', rescued ? creature.name[locale] : '?');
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
