import type Phaser from 'phaser';
import { createRng, randomSeed } from '@kalku/exercises';
import type { ServerMessage, TeacherCommand } from '@kalku/online';
import { randomOutfit } from '@kalku/content';
import { finishRegion } from '../dev/devActions';
import { BIKE_GIFT_SEEN, gadgetNews } from '../gadgetNews';
import { tr } from '../i18n';
import { loadProgress, saveProgress } from '../progress';
import { nickname } from '../storyFlow';
import { SimulatedClass, SocketLink, testNicks } from './link';
import { CorroLiveScene } from './CorroLiveScene';
import { LiveClass, type ClassLink, type LinkStatus } from './liveClass';
import { myLook } from './look';
import { LIVE_CHANGED, LIVE_KEY } from './key';
import './live.css';

/**
 * Enciende «Mi clase en directo» para probarla. Solo existe con
 * `__DEV_TOOLS__` (en local y en las vistas previas): la web publicada no
 * descarga nada de esto. Se abre desde el panel de desarrollo o con
 * `?clase-viva=demo`. Con `?clase-viva=wss://…/sala/prueba&clave=…` entra en
 * una sala de verdad (`apps/class-room`) con otros aparatos; el que además
 * lleva `&maestra=1` puede dar las órdenes de la maestra.
 */
export interface LiveSession {
  readonly live: LiveClass;
  /** La clase simulada (si no, es una sala en un servidor). */
  readonly simulated: SimulatedClass | undefined;
  /** Las órdenes de la maestra, si este aparato puede darlas. */
  readonly teacher: ((command: TeacherCommand) => void) | undefined;
  /** El enlace para que entre otro aparato en la misma sala. */
  readonly invite: string | undefined;
}

let session: LiveSession | undefined;
let veil: HTMLElement | undefined;

export function liveSession(): LiveSession | undefined {
  return session;
}

/** Una sala en un servidor. */
export interface LiveServer {
  url: string;
  key: string;
  teacher: boolean;
}

export function startLive(game: Phaser.Game, server?: LiveServer): LiveSession {
  stopLive(game);
  if (!game.scene.getScene('corro-live')) game.scene.add('corro-live', CorroLiveScene);
  const progress = loadProgress();
  const hello = { nick: nickname() ?? testNick(progress.locale), look: myLook(progress) };
  const clock = (): number => performance.now();
  const box: { live?: LiveClass } = {};
  // Lo que llegue antes de estar montado (la bienvenida) espera su turno.
  const early: ServerMessage[] = [];
  const deliver = (m: ServerMessage): void => void (box.live ? box.live.receive(m) : early.push(m));
  let status: LinkStatus = 'on';
  const onStatus = (s: LinkStatus): void => {
    status = s;
    box.live?.setStatus(s);
  };
  const simulated = server ? undefined : new SimulatedClass(deliver, clock, { ...hello, locale: progress.locale });
  const socket = server ? new SocketLink({ ...server, ...hello }, deliver, onStatus) : undefined;
  const link = (simulated ?? socket) as ClassLink;
  const live = new LiveClass(link, clock, server === undefined);
  live.status = status;
  box.live = live;
  for (const m of early) live.receive(m);
  session = {
    live,
    simulated,
    teacher: simulated ? (c) => simulated.teacher(c) : server?.teacher ? (c) => socket?.teacher(c) : undefined,
    invite: server ? inviteUrl(server) : undefined,
  };
  live.on((e) => {
    if (e.t === 'flags') showVeil(live);
    if (e.t === 'duel') dropStray(game, live);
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

/** Se ha aceptado un duelo cuando ya se estaba en otra cosa (un combate, la casa): se suelta, para que el otro no espere. */
function dropStray(game: Phaser.Game, live: LiveClass): void {
  const n = live.duel?.n;
  window.setTimeout(() => {
    const here = game.scene.getScenes(true).some((s) => ['boot', 'title', 'world', 'corro-live'].includes(s.scene.key));
    if (live.duel?.n === n && !here) live.quit();
  }, 3000);
}

/** El enlace para otro aparato: la misma sala, sin las órdenes de la maestra. */
function inviteUrl(server: LiveServer): string {
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set('clase-viva', server.url);
  url.searchParams.set('clave', server.key);
  return url.toString();
}

const NICK_KEY = 'kalku:clase-viva-apodo';

/** Un apodo de prueba para el aparato que aún no tiene, el mismo mientras no se cierre la pestaña. */
function testNick(locale: 'es' | 'ca'): string {
  const list = testNicks(locale);
  const saved = Number(sessionStorage.getItem(NICK_KEY) ?? NaN);
  const n = Number.isInteger(saved) ? saved : createRng(randomSeed()).int(0, list.length - 1);
  sessionStorage.setItem(NICK_KEY, String(n));
  return list[n % list.length] ?? '';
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
  const query = new URLSearchParams(window.location.search);
  const wanted = query.get('clase-viva');
  if (wanted === null) return;
  const go = (): void => {
    const title = game.scene.getScene('title');
    if (!title?.scene.isActive()) return void window.setTimeout(go, 100);
    const progress = loadProgress();
    // En un aparato sin partida se empieza con la primera región ya en color, para ver la clase sin pasar el prólogo.
    if (!progress.placementDone && progress.story.step === 0) {
      progress.placementDone = true;
      finishRegion(progress);
      // Cada aparato, con su aspecto: si no, los tres móviles serían el mismo muñeco.
      progress.outfit = randomOutfit(createRng(randomSeed()), progress.outfit);
      saveProgress(progress);
      // Los regalos de esa región, ya vistos: se entra directamente en el mapa, sin globos.
      const ready = loadProgress();
      ready.gadgetsSeen = [...ready.gadgetsSeen, ...gadgetNews(ready).fresh, BIKE_GIFT_SEEN];
      saveProgress(ready);
    }
    startLive(game, /^wss?:\/\//.test(wanted) ? { url: wanted, key: query.get('clave') ?? '', teacher: query.get('maestra') === '1' } : undefined);
    title.scene.start('world');
  };
  go();
}
