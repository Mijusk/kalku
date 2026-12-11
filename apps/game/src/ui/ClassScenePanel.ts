import { CASTLES, characterName, classRoute, fillText, PORTRAITS_BY_CHARACTER, sceneLines, type Band } from '@kalku/content';
import type { Locale } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { sceneSummary } from '../paper';
import type { ScenePick } from '../pizarra';
import { hasVoice, onVoicesChanged, speak, stopSpeaking } from '../speech';
import { button, checkRow } from './dom';
import { toggleGroup } from './PizarraPanel';
import { portraitCanvas } from './spriteCanvas';

/**
 * Escena de clase en el modo pizarra (#269, debate de la escuela, duda 5): la
 * escena de la semana del camino de clase, proyectada y escuchada por toda la
 * clase a la vez (una sola voz, la del ordenador del aula). Globos enteros y
 * muy grandes; los pasa el docente. No toca la partida de ningún niño.
 */

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', content?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

export interface ScenePickerCallbacks {
  onPlay(pick: ScenePick): void;
  onBack(): void;
}

/** Elegir castillo, sesión, tono y voz. */
export function showScenePicker(root: HTMLElement, locale: Locale, initial: ScenePick, callbacks: ScenePickerCallbacks): void {
  const pick: ScenePick = { ...initial };
  const castleField = el('label', 'pizarra-field');
  const castle = el('select', 'pizarra-select');
  for (const c of CASTLES) {
    const option = el('option', '', c.name[locale]);
    option.value = c.id;
    option.selected = c.id === pick.castle;
    castle.append(option);
  }
  castleField.append(el('span', 'pizarra-label', tr('paperCastle', locale)), castle);

  const sessionField = el('label', 'pizarra-field');
  const session = el('select', 'pizarra-select');
  sessionField.append(el('span', 'pizarra-label', tr('pizarraSceneSession', locale)), session);
  const fillSessions = (): void => {
    const route = classRoute(pick.castle);
    session.replaceChildren();
    for (const s of route?.sessions ?? []) {
      if (!s.scene) continue;
      const option = el('option', '', trf('pizarraSceneSessionN', locale, { n: s.index, who: sceneSummary(s.scene, locale, pick.band, 60) }));
      option.value = String(s.index);
      option.selected = s.index === pick.session;
      session.append(option);
    }
    if (!session.value) pick.session = Number(session.options[0]?.value ?? 1);
  };
  castle.addEventListener('change', () => {
    pick.castle = castle.value;
    pick.session = 1;
    fillSessions();
  });
  session.addEventListener('change', () => (pick.session = Number(session.value)));
  fillSessions();

  const bands: { value: Band; node: string }[] = [
    { value: 'young', node: tr('pizarraSceneYoung', locale) },
    { value: 'older', node: tr('pizarraSceneOlder', locale) },
  ];
  const band = toggleGroup(tr('pizarraSceneBand', locale), bands, pick.band, (b) => {
    pick.band = b;
    fillSessions();
  });
  const { row: voiceRow, input: voice } = checkRow('pizarra-scene-voice', tr('pizarraSceneVoice', locale));
  voiceRow.classList.add('pizarra-check');
  voice.checked = pick.voice;
  voice.addEventListener('change', () => (pick.voice = voice.checked));

  const play = button('btn btn-primary pizarra-go', tr('pizarraScenePlay', locale), () => callbacks.onPlay({ ...pick }));
  root.replaceChildren(
    el('h1', 'pizarra-setup-title', tr('pizarraSceneTitle', locale)),
    el('p', 'pizarra-intro', tr('pizarraSceneIntro', locale)),
    castleField,
    sessionField,
    band,
    voiceRow,
    play,
    button('btn btn-small', tr('back', locale), () => callbacks.onBack()),
  );
  play.focus();
}

export interface ScenePlayerCallbacks {
  onOther(): void;
  onExit(): void;
}

/**
 * Reproduce la escena de la sesión elegida. Devuelve la función que la para
 * (quita el teclado y la voz). Espacio, Intro o flecha derecha: siguiente;
 * flecha izquierda: anterior.
 */
export function playClassScene(root: HTMLElement, locale: Locale, pick: ScenePick, callbacks: ScenePlayerCallbacks): () => void {
  const route = classRoute(pick.castle);
  const scene = route?.sessions.find((s) => s.index === pick.session)?.scene;
  const lines = scene ? sceneLines(scene, pick.band) : [];
  let index = 0;
  const portrait = el('div', 'class-scene-portrait');
  const name = el('p', 'class-scene-name');
  const textNode = el('p', 'class-scene-text');
  textNode.setAttribute('aria-live', 'polite');
  const count = el('p', 'class-scene-count');
  const notice = el('p', 'panel-feedback class-scene-notice');
  notice.setAttribute('role', 'status');
  const prev = button('btn class-scene-prev', tr('pizarraScenePrev', locale), () => goTo(index - 1));
  const next = button('btn btn-primary class-scene-next', tr('pizarraSceneNext', locale), () => goTo(index + 1));
  const again = button('btn btn-small', tr('pizarraSceneRead', locale), () => read());
  const nav = el('div', 'class-scene-nav');
  nav.append(prev, next);
  const bubble = el('div', 'class-scene-bubble');
  const body = el('div', 'class-scene-body');
  body.append(name, textNode);
  bubble.append(portrait, body);

  const lineText = (i: number): string => fillText(lines[i]?.text[locale] ?? '', undefined, locale);
  const read = (): void => {
    if (pick.voice && hasVoice(locale)) speak(lineText(index), locale);
  };
  const checkVoice = (): void => {
    notice.textContent = pick.voice && !hasVoice(locale) ? tr('pizarraSceneNoVoice', locale) : '';
    again.hidden = !pick.voice || !hasVoice(locale);
  };
  const stopWatching = onVoicesChanged(checkVoice);

  const end = (): void => {
    stopSpeaking();
    const other = button('btn btn-primary', tr('pizarraSceneOther', locale), () => callbacks.onOther());
    root.replaceChildren(el('p', 'class-scene-end', tr('pizarraSceneEnd', locale)), other, button('btn btn-small', tr('pizarraExit', locale), () => callbacks.onExit()));
    other.focus();
  };

  const goTo = (i: number): void => {
    if (i >= lines.length) return end();
    index = Math.max(0, i);
    const line = lines[index];
    if (!line) return end();
    const pid = PORTRAITS_BY_CHARACTER[line.who];
    portrait.replaceChildren(...(pid ? [portraitCanvas(pid, 'class-scene-face')] : []));
    portrait.hidden = !pid;
    name.textContent = characterName(line.who)[locale];
    name.hidden = name.textContent === '';
    textNode.textContent = lineText(index);
    count.textContent = trf('pizarraSceneCount', locale, { n: index + 1, total: lines.length });
    prev.disabled = index === 0;
    read();
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      goTo(index + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      goTo(index - 1);
    }
  };
  document.addEventListener('keydown', onKey);

  root.replaceChildren(bubble, count, notice, nav, again, button('btn btn-small', tr('pizarraSceneOther', locale), () => callbacks.onOther()));
  checkVoice();
  goTo(0);
  next.focus();
  return () => {
    document.removeEventListener('keydown', onKey);
    stopWatching();
    stopSpeaking();
  };
}
