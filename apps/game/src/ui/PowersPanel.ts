import { powers, wildcardsPerBattle, type PowerRow } from '@kalku/content';
import { levelProgress, type Locale } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { heroCanvas } from '../items';
import type { PlayerProgress } from '../progress';
import { hasVoice, speak, stopSpeaking } from '../speech';
import './powers.css';
import { leave } from './transitions';
import { glyph, iconButton, richText, withIcon } from './icons';

/** Lo que dice una fila en voz alta (y su etiqueta para el lector de pantalla). */
function rowSpeech(row: PowerRow, locale: Locale): string {
  return [row.name[locale], row.now[locale], row.next ? row.next[locale] : tr('powersMax', locale)].join('. ');
}

/** La barra de casillas, sin porcentajes. Las marcas (en Saber) dicen dónde sube el reto. */
function cells(row: PowerRow, locale: Locale): HTMLElement {
  const bar = document.createElement('span');
  bar.className = 'power-cells';
  bar.dataset.many = String(row.cells > 10);
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', trf('powersCells', locale, { n: row.have, max: row.cells }));
  for (let i = 1; i <= row.cells; i += 1) {
    const cell = document.createElement('span');
    cell.className = 'power-cell';
    cell.dataset.on = String(i <= row.have);
    if (row.marks.includes(i)) cell.dataset.mark = 'true';
    bar.append(cell);
  }
  return bar;
}

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

/**
 * «Mis poderes» / «Els meus poders» (#224): lo que el niño ya ha ganado
 * aprendiendo, en cinco barras (corazones, Escudo, Cartas, Cadena y Saber) y
 * una línea fija con los comodines. Solo se mira: sin botones de comprar ni de
 * mejorar, y sin nada de rapidez (reglas 1 y 3). De 5 a 8 años, sin números:
 * iconos, casillas y voz.
 */
export function openPowersPanel(container: HTMLElement, progress: PlayerProgress): Promise<void> {
  const locale = progress.locale;
  const young = progress.band === 'young';
  const voice = hasVoice(locale);
  const rows = powers({ band: progress.band, roomsDone: progress.roomsDone, castles: progress.castles, knowledge: progress.knowledge });
  const level = levelProgress(progress.xp);
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'powers';
    root.dataset.band = progress.band;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'powers-title');
    root.addEventListener('pointerdown', (e) => e.stopPropagation());

    // Arriba (o a la izquierda): el personaje, su nivel y la barra de experiencia.
    const hero = el('section', 'powers-hero');
    const title = el('h1', 'powers-title', tr('powersTitle', locale));
    title.id = 'powers-title';
    const levelLine = el('p', 'powers-level', `${tr('level', locale)} ${level.level}`);
    const xp = document.createElement('span');
    xp.className = 'progress-bar powers-xp';
    xp.setAttribute('role', 'img');
    xp.setAttribute('aria-label', level.max ? tr('powersXpMax', locale) : trf('powersXp', locale, { n: level.xpToNext, next: level.level + 1 }));
    const fill = document.createElement('span');
    fill.style.width = `${Math.round(100 * level.fraction)}%`;
    xp.append(fill);
    const heal = richText(el('p', 'powers-heal'), tr('powersLevelHeal', locale), locale);
    const heroText = el('div', 'powers-hero-text');
    heroText.append(title, levelLine, xp, heal);
    hero.append(heroCanvas(progress.outfit, 'powers-hero-pic'), heroText);

    // Las cinco filas.
    const list = el('ul', 'powers-list');
    for (const row of rows) {
      const li = el('li', 'power');
      li.dataset.power = row.id;
      li.dataset.full = String(row.have >= row.cells);
      const icon = el('span', 'power-icon');
      icon.append(glyph(row.icon, 36));
      icon.setAttribute('aria-hidden', 'true');
      const body = el('div', 'power-body');
      const head = el('p', 'power-name', row.name[locale]);
      if (!young) head.append(el('span', 'power-count', `${row.have}/${row.cells}`));
      body.append(head, cells(row, locale));
      if (young) {
        // Sin números a la vista: lo dice la voz (y el lector de pantalla).
        body.append(el('p', 'visually-hidden', `${row.now[locale]} ${row.next ? row.next[locale] : tr('powersMax', locale)}`));
      } else {
        body.append(el('p', 'power-now', row.now[locale]));
        body.append(el('p', 'power-next', row.next ? row.next[locale] : tr('powersMax', locale)));
      }
      li.append(icon, body);
      if (voice) {
        const say = iconButton('sound', 'btn-speaker power-speak', () => speak(rowSpeech(row, locale), locale), trf('powersListenRow', locale, { name: row.name[locale] }));
        li.append(say);
      }
      list.append(li);
    }

    // Debajo: los comodines (no suben ni bajan: no son una barra), el pie y los botones.
    const n = wildcardsPerBattle(progress.band);
    const wildcards = el('p', 'powers-wildcards');
    const wildText = trf('powersWildcards', locale, { n });
    if (young) {
      const faces = el('span', 'powers-wild-faces');
      faces.append(...Array.from({ length: n }, () => glyph({ portrait: 'uni' }, 36)));
      faces.setAttribute('aria-hidden', 'true');
      wildcards.append(faces, el('span', 'visually-hidden', wildText), el('span', 'powers-wild-text', tr('powersWildcardsYoung', locale)));
      wildcards.lastElementChild?.setAttribute('aria-hidden', 'true');
    } else {
      wildcards.append(glyph({ portrait: 'uni' }, 24), document.createTextNode(` ${wildText}`));
      wildcards.classList.add('has-icon');
    }
    const foot = el('p', 'powers-foot', tr('powersFoot', locale));
    const actions = el('div', 'powers-actions');
    const close = el('button', 'btn btn-primary', tr('back', locale)) as HTMLButtonElement;
    close.type = 'button';
    const done = (): void => {
      stopSpeaking();
      window.removeEventListener('keydown', onKey, true);
      leave(root);
      resolve();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      done();
    };
    close.addEventListener('click', done);
    if (voice) {
      const all = withIcon(el('button', 'btn', tr('powersListen', locale)) as HTMLButtonElement, 'sound');
      all.type = 'button';
      all.addEventListener('click', () => {
        const parts = [tr('powersTitle', locale), `${tr('level', locale)} ${level.level}`, tr('powersLevelHeal', locale), ...rows.map((r) => rowSpeech(r, locale)), wildText, tr('powersFoot', locale)];
        speak(parts.join('. '), locale);
      });
      actions.append(all);
    }
    actions.append(close);
    const side = el('div', 'powers-side');
    side.append(wildcards, foot, actions);

    root.append(hero, list, side);
    container.append(root);
    window.addEventListener('keydown', onKey, true);
    // Sin desplazar: si la lista no cabe, se empieza viendo el personaje, no el final.
    close.focus({ preventScroll: true });
  });
}
