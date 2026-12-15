import { missionText, pizarraBoss, pizarraNames, weeklyBoss, weeklyGoal, weeklyLeft, type WeeklyStatus } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { missionProgress } from '../missions';
import type { PlayerProgress } from '../progress';
import { fetchMyWeekly } from '../weeklyChallenge';
import { spriteCanvas } from './spriteCanvas';
import { leave } from './transitions';
import { glyph } from './icons';

/**
 * Reto de la clase (#128): el jefe de la semana y el total de golpes de toda la
 * clase. Ni nombres ni lo que ha hecho cada uno.
 */
export function weeklySection(status: WeeklyStatus, locale: Locale): HTMLElement {
  const box = document.createElement('section');
  box.className = 'weekly-challenge';
  const region = weeklyBoss(status.weekStart ?? '');
  const names = pizarraNames(region);
  const left = weeklyLeft(status.students, status.hits);
  const goal = weeklyGoal(status.students);
  const won = left === 0;
  const head = document.createElement('div');
  head.className = 'weekly-head';
  const info = pizarraBoss(region);
  const name = document.createElement('p');
  name.className = 'weekly-name';
  name.textContent = won ? names.rescued[locale] : names.boss[locale];
  head.append(spriteCanvas(won ? info.becomes : info.sprite, 'weekly-boss-pic'), name);
  const hits = document.createElement('p');
  hits.className = 'mission-text';
  hits.textContent = status.hits === 1 ? tr('weeklyHitsOne', locale) : trf('weeklyHits', locale, { n: status.hits });
  const bar = document.createElement('span');
  bar.className = 'progress-bar';
  const fill = document.createElement('span');
  fill.style.width = `${Math.min(100, Math.round((100 * status.hits) / goal))}%`;
  bar.append(fill);
  const rest = document.createElement('p');
  rest.className = 'mission-count';
  rest.textContent = won ? trf('weeklyWon', locale, { name: names.boss[locale] }) : left === 1 ? tr('pizarraLeftOne', locale) : trf('pizarraLeft', locale, { n: left });
  const note = document.createElement('p');
  note.className = 'panel-feedback';
  note.textContent = tr('weeklyNote', locale);
  box.append(head, hits, bar, rest, note);
  return box;
}

/**
 * Panel «Misiones» del mapa: las 3 de hoy y la de la semana, con su barra.
 * Sin cuenta atrás ni rachas: solo lo que lleva (regla 2 y 3).
 */
export function openMissionsPanel(container: HTMLElement, progress: PlayerProgress, weekly: Promise<WeeklyStatus | null | undefined> = fetchMyWeekly()): Promise<void> {
  const locale = progress.locale;
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'settings missions-panel';
    root.setAttribute('role', 'dialog');
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    const title = (text: string): HTMLElement => {
      const p = document.createElement('p');
      p.className = 'panel-title';
      p.textContent = text;
      return p;
    };
    const list = (weekly: boolean): HTMLElement => {
      const ul = document.createElement('ul');
      ul.className = 'missions-list';
      for (const { mission, have, done } of missionProgress(progress).filter((m) => m.mission.weekly === weekly)) {
        const li = document.createElement('li');
        li.className = 'mission';
        li.dataset.done = String(done);
        const text = document.createElement('span');
        text.className = 'mission-text';
        text.textContent = missionText(mission, locale);
        if (done) text.prepend(glyph('check', 24), ' ');
        const bar = document.createElement('span');
        bar.className = 'progress-bar';
        const fill = document.createElement('span');
        fill.style.width = `${Math.round((100 * have) / mission.need)}%`;
        bar.append(fill);
        const count = document.createElement('span');
        count.className = 'mission-count';
        count.textContent = `${have}/${mission.need} · +${mission.reward} ${tr('coins', locale)}`;
        li.append(text, bar, count);
        ul.append(li);
      }
      return ul;
    };
    const note = document.createElement('p');
    note.className = 'panel-feedback';
    note.textContent = tr('missionsNote', locale);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-primary';
    close.textContent = tr('back', locale);
    close.addEventListener('click', () => {
      leave(root);
      resolve();
    });
    // El reto de la clase, si el docente lo ha encendido (llega del servidor; sin red, no sale).
    const classSlot = document.createElement('div');
    classSlot.className = 'weekly-slot';
    root.append(title(tr('missionsToday', locale)), list(false), title(tr('missionsWeek', locale)), list(true), classSlot, note, close);
    container.append(root);
    close.focus({ preventScroll: true });
    void weekly.then((status) => {
      if (status && status.on && root.isConnected) classSlot.replaceChildren(title(tr('weeklyTitle', locale)), weeklySection(status, locale));
    });
  });
}
