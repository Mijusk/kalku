import type Phaser from 'phaser';
import type { ServerMessage } from '@kalku/online';
import { finishRegion } from '../dev/devActions';
import { tr } from '../i18n';
import { loadProgress, saveProgress } from '../progress';
import { nickname } from '../storyFlow';
import { SimulatedClass, SocketLink } from './link';
import { LiveClass, type ClassLink } from './liveClass';
import { myLook } from './look';
import { LIVE_CHANGED, LIVE_KEY } from './key';
import './live.css';

/**
 * Enciende «Mi clase en directo» para probarla. Solo existe con
 * `__DEV_TOOLS__` (en local y en las vistas previas): la web publicada no
 * descarga nada de esto. Se abre desde el panel de desarrollo o con
 * `?clase-viva=demo`; `?clase-viva=ws://…` se conecta a una sala de verdad en
 * el propio ordenador, para medir.
 */
export interface LiveSession {
  readonly live: LiveClass;
  /** La clase simulada (si no, es una sala en un servidor): el panel de desarrollo hace de maestra. */
  readonly simulated: SimulatedClass | undefined;
}

let session: LiveSession | undefined;
let veil: HTMLElement | undefined;

export function liveSession(): LiveSession | undefined {
  return session;
}

export function startLive(game: Phaser.Game, server?: string): LiveSession {
  stopLive(game);
  const progress = loadProgress();
  const hello = { nick: nickname() ?? tr('liveYou', progress.locale), look: myLook(progress) };
  const clock = (): number => performance.now();
  const box: { live?: LiveClass } = {};
  // Lo que llegue antes de estar montado (la bienvenida) espera su turno.
  const early: ServerMessage[] = [];
  const deliver = (m: ServerMessage): void => void (box.live ? box.live.receive(m) : early.push(m));
  const simulated = server ? undefined : new SimulatedClass(deliver, clock, { ...hello, locale: progress.locale });
  const link: ClassLink = simulated ?? new SocketLink(server ?? '', deliver, hello);
  const live = new LiveClass(link, clock);
  box.live = live;
  for (const m of early) live.receive(m);
  session = { live, simulated };
  live.on((e) => {
    if (e.t === 'flags') showVeil(live);
  });
  game.registry.set(LIVE_KEY, live);
  game.events.emit(LIVE_CHANGED);
  return session;
}

export function stopLive(game: Phaser.Game): void {
  if (!session) return;
  session.live.close();
  session = undefined;
  veil?.remove();
  veil = undefined;
  game.registry.remove(LIVE_KEY);
  game.events.emit(LIVE_CHANGED);
}

/** «Ojos a la pizarra»: tapa el juego entero, esté donde esté el niño, hasta que la maestra lo quita. */
function showVeil(live: LiveClass): void {
  if (!live.flags.frozen || !live.flags.open) {
    veil?.remove();
    veil = undefined;
    return;
  }
  if (veil) return;
  const locale = loadProgress().locale;
  veil = document.createElement('div');
  veil.className = 'live-veil';
  veil.setAttribute('role', 'alert');
  const title = document.createElement('p');
  title.className = 'live-veil-title';
  title.textContent = tr('liveFrozen', locale);
  const hint = document.createElement('p');
  hint.textContent = tr('liveFrozenHint', locale);
  veil.append(title, hint);
  document.body.append(veil);
}

// Con el juego parado, las teclas tampoco hacen nada.
window.addEventListener(
  'keydown',
  (e) => {
    if (!veil) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  },
  { capture: true },
);

/** `?clase-viva=…`: entra directamente en el mapa con la clase encendida. */
export function autostart(game: Phaser.Game): void {
  const wanted = new URLSearchParams(window.location.search).get('clase-viva');
  if (wanted === null) return;
  const go = (): void => {
    const title = game.scene.getScene('title');
    if (!title?.scene.isActive()) return void window.setTimeout(go, 100);
    const progress = loadProgress();
    // En un aparato sin partida se empieza con la primera región ya en color, para ver la clase sin pasar el prólogo.
    if (!progress.placementDone && progress.story.step === 0) {
      progress.placementDone = true;
      finishRegion(progress);
      saveProgress(progress);
    }
    startLive(game, /^wss?:\/\//.test(wanted) ? wanted : undefined);
    title.scene.start('world');
  };
  go();
}
