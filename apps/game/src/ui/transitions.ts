import Phaser from 'phaser';
import { clearCelebrations } from './celebrations';
import { motionLevel } from './motion';
import { curtainPlan, EASE_AWAY, EASE_IN_PLACE, MOTION_MS, panelFrames, sheetFrames, type CurtainKind, type CurtainPlan, type MotionLevel } from './transitionPlan';

/**
 * Transiciones entre pantallas (debate del 11 dic 2026, docs/DECISIONS.md):
 *
 * - Cambio de escena: una cortina HTML verde oscuro tapa a la vez el canvas y
 *   el panel, la escena cambia detrás y la cortina no se abre hasta que la
 *   nueva está montada. Al entrar en un combate, un círculo se cierra sobre el
 *   personaje; al volver, se abre desde él. Si tarda, se ven tres puntos vivos.
 * - Ventanas de pantalla entera (Mapa, Misiones, Mochila, Ajustes…): entran
 *   desde la derecha y se van hacia la derecha (`leave`).
 * - El panel del lado que aparece a mitad de escena entra deslizándose, y el
 *   juego cambia de tamaño en un solo fotograma (sin zoom, que marea).
 * - Con «reducir movimiento», todo es un fundido corto de opacidad.
 *
 * Solo se animan `transform` y `opacity` (y el radio del círculo), para que
 * vaya fluido en los Chromebooks de clase.
 */

let curtain: HTMLElement | null = null;
/** true desde que se empieza a cerrar la cortina hasta que se ha abierto del todo. */
let curtainUp = false;
/** En qué momento va la cortina: cerrándose, tapando (la escena nueva se monta) o abriéndose. */
let phase: 'idle' | 'closing' | 'closed' | 'opening' = 'idle';
/** La escena que se espera detrás de la cortina (cambia si la nueva salta enseguida a otra). */
let target = '';
let irisReady = false;

/** true mientras la cortina tapa o destapa la pantalla. */
export function isSwitchingScene(): boolean {
  return curtainUp;
}

function canAnimate(el: Element): boolean {
  return typeof el.animate === 'function';
}

function getCurtain(): HTMLElement {
  if (curtain?.isConnected) return curtain;
  const node = document.createElement('div');
  node.className = 'curtain';
  node.setAttribute('aria-hidden', 'true');
  const alive = document.createElement('div');
  alive.className = 'curtain-alive';
  alive.append(document.createElement('span'), document.createElement('span'), document.createElement('span'));
  node.append(alive);
  document.body.append(node);
  curtain = node;
  return node;
}

/** El radio del círculo se anima como propiedad registrada; sin soporte, el combate usa el fundido. */
function registerIris(): void {
  try {
    CSS.registerProperty({ name: '--iris', syntax: '<length>', inherits: false, initialValue: '0px' });
    irisReady = true;
  } catch {
    // Ya registrada (recarga en caliente) o navegador sin soporte.
    irisReady = typeof CSS !== 'undefined' && CSS.supports('mask-image', 'radial-gradient(circle, #000, transparent)');
  }
}

/** Centro del canvas en pantalla: la cámara sigue al personaje, así que es donde está él. */
function irisCenter(node: HTMLElement): number {
  const canvas = document.querySelector('#game canvas');
  const rect = canvas?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
  node.style.setProperty('--ix', `${Math.round(x)}px`);
  node.style.setProperty('--iy', `${Math.round(y)}px`);
  // Radio que tapa toda la pantalla desde ese centro.
  return Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))) + 8;
}

async function play(node: HTMLElement, kind: CurtainKind, direction: 'close' | 'open', ms: number): Promise<void> {
  for (const a of node.getAnimations()) a.cancel();
  const iris = kind === 'iris' && irisReady;
  node.classList.toggle('curtain-iris', iris);
  node.style.opacity = '1';
  if (iris) {
    const r = `${irisCenter(node)}px`;
    const frames = direction === 'close' ? [{ '--iris': r }, { '--iris': '0px' }] : [{ '--iris': '0px' }, { '--iris': r }];
    await node.animate(frames, { duration: ms, easing: direction === 'close' ? EASE_AWAY : EASE_IN_PLACE, fill: 'forwards' }).finished.catch(() => undefined);
    return;
  }
  const frames = direction === 'close' ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }];
  await node.animate(frames, { duration: ms, easing: direction === 'close' ? EASE_AWAY : EASE_IN_PLACE, fill: 'forwards' }).finished.catch(() => undefined);
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Espera a que la escena `key` termine su `create` (con un tope, por si algo falla). */
function waitForCreate(game: Phaser.Game, key: string): Promise<void> {
  const scene = game.scene.getScene(key);
  if (!scene) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, 3000);
    scene.events.once(Phaser.Scenes.Events.CREATE, () => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

async function runCurtain(plan: CurtainPlan, game: Phaser.Game, first: string, start: () => void): Promise<void> {
  const node = getCurtain();
  curtainUp = true;
  phase = 'closing';
  node.classList.add('curtain-on');
  // Un toque o un Intro repetido no atraviesa la cortina ni pulsa nada de la pantalla vieja.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  try {
    await play(node, plan.close, 'close', plan.closeMs);
    // Si la pantalla nueva tarda en montarse, a los 400 ms se ven tres puntos vivos (CSS).
    node.classList.add('curtain-closed');
    phase = 'closed';
    let to = first;
    target = to;
    let created = waitForCreate(game, to);
    start();
    await created;
    // La escena nueva puede saltar a otra en su `create` (p. ej. el castillo que ya no existe → mapa).
    while (target !== to) {
      to = target;
      created = waitForCreate(game, to);
      await created;
    }
    // Un par de fotogramas para que el panel y el canvas se coloquen antes de destapar.
    await nextFrame();
    await nextFrame();
    node.classList.remove('curtain-closed');
    phase = 'opening';
    await play(node, plan.open, 'open', plan.openMs);
  } finally {
    for (const a of node.getAnimations()) a.cancel();
    node.style.opacity = '0';
    node.classList.remove('curtain-on', 'curtain-closed', 'curtain-iris');
    curtainUp = false;
    phase = 'idle';
  }
}

/**
 * Engancha la cortina a todos los `this.scene.start(…)` del juego: así cada
 * escena sigue llamando a `start` como siempre y ninguna tiene que acordarse.
 */
function patchSceneStart(game: Phaser.Game): void {
  const proto = Phaser.Scenes.ScenePlugin.prototype;
  const original = proto.start;
  proto.start = function patchedStart(this: Phaser.Scenes.ScenePlugin, key?: string | Phaser.Scene, data?: object): Phaser.Scenes.ScenePlugin {
    const from = this.key;
    const to = typeof key === 'string' ? key : key === undefined ? from : key.sys.settings.key;
    // Los avisos que esperaban eran de la escena vieja (la gema y subir de nivel, no).
    if (to !== from) clearCelebrations();
    const plan = curtainPlan(from, to, motionLevel());
    if (plan.close === 'none' || !canAnimate(document.body)) return original.call(this, key, data);
    // Ya se está cerrando la cortina (doble toque, dos avisos a la vez): gana el primero.
    if (phase === 'closing') return this;
    // Detrás de la cortina la escena nueva salta a otra: se cambia ya y la cortina la espera.
    if (phase === 'closed') {
      target = to;
      return original.call(this, key, data);
    }
    // Abriéndose: se cambia sin cortina (no se hace esperar al niño otra vez).
    if (phase === 'opening') return original.call(this, key, data);
    // La escena vieja se queda quieta detrás de la cortina: sin moverse ni recibir teclas.
    if (this.isActive(from)) this.pause(from);
    void runCurtain(plan, game, to, () => original.call(this, key, data));
    return this;
  };
}

/**
 * Phaser solo mira cada medio segundo si ha cambiado el hueco del juego: al
 * salir el panel del lado el juego se quedaba con el tamaño viejo y luego
 * saltaba. Ahora se recoloca en el mismo fotograma.
 */
/**
 * Recoloca el juego en su hueco. `refresh()` solo no basta: usa el tamaño del
 * hueco que Phaser apuntó la última vez, y si alguien lo había leído sin
 * recolocar, el juego se quedaba más ancho que su hueco (cortado por los lados).
 */
function fitNow(game: Phaser.Game): void {
  game.scale.getParentBounds();
  game.scale.refresh();
}

function watchGameSize(game: Phaser.Game): void {
  const host = document.getElementById('game');
  if (!host || typeof ResizeObserver === 'undefined') return;
  let last = { w: host.clientWidth, h: host.clientHeight };
  new ResizeObserver(() => {
    const now = { w: host.clientWidth, h: host.clientHeight };
    if (now.w === last.w && now.h === last.h) return;
    last = now;
    fitNow(game);
    // Un fotograma después, otra vez: si el panel aún se estaba colocando, el juego se
    // quedaba con el ancho de antes y salía cortado por los lados (revisión en aparatos).
    requestAnimationFrame(() => fitNow(game));
  }).observe(host);
  // Al girar el móvil, algunos navegadores cambian el tamaño en varios pasos (la barra de
  // direcciones aparece y se va después): se recoloca otra vez un poco más tarde. En un móvil
  // de verdad girado, el dibujo se quedaba más grande que su hueco y salía cortado (16 dic).
  const later = (): void => {
    fitNow(game);
    window.setTimeout(() => fitNow(game), 120);
    window.setTimeout(() => fitNow(game), 450);
  };
  window.addEventListener('orientationchange', later);
  window.addEventListener('resize', later);
  window.visualViewport?.addEventListener('resize', later);
  screen.orientation?.addEventListener?.('change', later);
}

/** De qué lado sale el panel: a la derecha en horizontal y pantallas anchas, debajo en vertical. */
function panelSide(): 'right' | 'bottom' {
  const app = document.getElementById('app');
  return app && getComputedStyle(app).flexDirection === 'row' ? 'right' : 'bottom';
}

function animateIn(el: HTMLElement): void {
  if (curtainUp || !canAnimate(el)) return;
  const motion = motionLevel();
  if (el.classList.contains('settings')) {
    const { frames, ms, easing } = sheetFrames('in', motion);
    el.animate(frames, { duration: ms, easing });
  } else if (el.classList.contains('panel') && el.parentElement?.id === 'ui') {
    const { frames, ms, easing } = panelFrames(panelSide(), motion);
    el.animate(frames, { duration: ms, easing });
  }
}

/** Las ventanas y paneles nuevos entran animados, sin tocar cada panel. */
function watchNewPanels(): void {
  const ui = document.getElementById('ui');
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) if (node instanceof HTMLElement) animateIn(node);
    }
  });
  // En todo #ui: algunas ventanas (los adultos en la portada) van dentro de otra caja.
  if (ui) observer.observe(ui, { childList: true, subtree: true });
  observer.observe(document.body, { childList: true });
}

function leaveFrames(el: HTMLElement, motion: MotionLevel): { frames: Keyframe[]; ms: number; easing: string } {
  if (el.classList.contains('settings')) return sheetFrames('out', motion);
  if (motion === 'less') return { frames: [{ opacity: 1 }, { opacity: 0 }], ms: MOTION_MS.reduced, easing: 'linear' };
  // El panel del lado se va por donde vino; el resto se funde bajando un poco.
  const away = el.classList.contains('panel') && el.parentElement?.id === 'ui' ? (panelSide() === 'right' ? 'translateX(64px)' : 'translateY(24px)') : 'translateY(8px)';
  return { frames: [{ opacity: 1 }, { opacity: 0, transform: away }], ms: MOTION_MS.sheetOut, easing: EASE_AWAY };
}

/**
 * Quita una ventana o panel con su animación de salida (las ventanas se van
 * hacia la derecha). Deja de recibir toques al momento: lo de debajo responde
 * ya, sin esperar a que acabe.
 */
export function leave(el: HTMLElement): void {
  if (!el.isConnected) return;
  if (curtainUp || !canAnimate(el)) {
    el.remove();
    return;
  }
  el.setAttribute('inert', '');
  el.style.pointerEvents = 'none';
  const { frames, ms, easing } = leaveFrames(el, motionLevel());
  const done = (): void => el.remove();
  el.animate(frames, { duration: ms, easing, fill: 'forwards' }).finished.then(done, done);
}

/** Pone en marcha las transiciones. Se llama una vez, al crear el juego. */
export function installTransitions(game: Phaser.Game): void {
  registerIris();
  patchSceneStart(game);
  watchGameSize(game);
  watchNewPanels();
}
