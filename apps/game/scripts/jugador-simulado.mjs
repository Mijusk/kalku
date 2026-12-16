/**
 * Jugador simulado (docs/PRUEBA-JUGADORES.md): un «niño» que juega a Kalku en
 * un navegador de verdad, pulsando lo que hay en pantalla como lo haría él, y
 * deja capturas, problemas de pantalla y un resumen de su partida.
 *
 *   npm run dev            # en otra terminal: el juego en http://localhost:5173
 *   npm run jugador -w @kalku/game -- --curso 3 --aparato movil --nivel justito --modo juego --minutos 6
 *
 * Opciones:
 *   --curso 1..6           curso del niño (elige la historia y el nivel de partida)
 *   --aparato iphone-se | iphone | iphone-max | iphone-horizontal | android-pequeno | movil | movil-horizontal
 *             | tablet-vertical | tablet | ordenador | ordenador-pequeno
 *   --perfil metodico | explorador | despistado   (forma de jugar; ver revision-ninos.mjs)
 *   --acierto 0..1         probabilidad de acertar a la primera (si no, sale del nivel)
 *   --idioma es | ca       pulsa «Català» en la portada si es ca
 *   --nivel fuerte | justito   (dentro de su curso: acierta más o menos)
 *   --modo recorrido | juego   recorrido = pasa por todas las pantallas a propósito (fase 1);
 *                              juego = juega libre un rato (fase 2)
 *   --minutos N            tiempo real de juego (por defecto 6)
 *   --semilla N            para repetir la misma partida
 *   --salida DIR           carpeta de capturas e informe (por defecto prueba-jugadores/<id>, en la raíz)
 *   --url URL              por defecto http://localhost:5173/
 *   --video 1              graba un vídeo de la partida en <salida>/video (para ver transiciones)
 *   --empezar-en R --pasos N  salta con el panel DEV a la región R (nombre en castellano) y pasa N pasos de su historia
 *   --velocidad N          el juego va N veces más deprisa (?velocidad=N, solo en dev) y el niño espera N veces menos
 *   --despues N            con --hasta-el-final, sigue jugando N minutos más tras salvar la última región
 *   --hasta-el-final 1     juega hasta terminar la historia de todas las regiones (o hasta --minutos) y apunta
 *                          en `historia` cuándo llega a cada paso (para ver dónde se atasca o se hace largo)
 *
 * Necesita `npm run dev`: las respuestas correctas las apunta `src/testHook.ts`,
 * que solo existe en desarrollo. El niño decide si acierta según su nivel.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';

// ---------- Opciones ----------
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const grade = Number(args.curso ?? 3);
const device = args.aparato ?? 'ordenador';
const level = args.nivel ?? 'fuerte';
/** Forma de jugar (revisión de 18 niños): metodico sigue la flecha y lee; explorador abre todo y se sale del camino; despistado se distrae, toca al azar y se salta textos. */
const profile = args.perfil ?? 'metodico';
const mode = args.modo ?? 'juego';
const minutes = Number(args.minutos ?? 6);
const seed = Number(args.semilla ?? grade * 1000 + (device === 'ordenador' ? 0 : device === 'movil' ? 100 : 200) + (level === 'fuerte' ? 1 : 2));
const id = args.id ?? `${grade}-${device}-${level}`;
const out = args.salida ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'prueba-jugadores', id);
const speed = Math.max(1, Number(args.velocidad ?? 1) || 1);
const untilEnd = Boolean(args['hasta-el-final']);
const baseUrl = args.url ?? 'http://localhost:5173/';
const startAt = args['empezar-en'] ?? '';
const startSteps = Number(args.pasos ?? 0) || 0;
let startedAt = false;
const url = speed > 1 ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}velocidad=${speed}` : baseUrl;
mkdirSync(out, { recursive: true });

// ---------- Azar con semilla (CLAUDE.md: nada aleatorio sin semilla) ----------
let s = seed >>> 0;
const rand = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];

/** Cuánto acierta a la primera: fuerte ≈ 85-90 %, justito ≈ 60-65 % (con un poco menos en problemas con texto). */
const baseRight = args.acierto ? Number(args.acierto) : level === 'fuerte' ? 0.88 : 0.62;

// ---------- Lo que se apunta ----------
const report = {
  id, grade, device, level, profile, baseRight, mode, seed, minutes,
  exercises: [], // [segundos, escena, pregunta, respuesta, dada, bien, intento]
  dialogs: [], // [segundos, escena, texto] (lo que tendría que leer)
  distractions: 0, randomTaps: 0, detours: 0, maxWrongStreak: 0, hearts: [],
  startedAt: new Date().toISOString(),
  views: {}, // vista → { first: captura, visits, layout: [problemas] }
  answers: { asked: 0, firstTryRight: 0, wrong: 0, hintsSeen: 0, byPlace: {} },
  battles: { started: 0, won: 0, escaped: 0, rescued: 0 },
  stuck: [], // atascos: { vista, captura, qué pasaba }
  errors: [], // errores de JavaScript
  notes: [], // cosas que ha «pensado» el niño (navegación confusa, etc.)
  timeline: [], // [segundos, vista]
  story: [], // [segundos, región, paso] cada vez que avanza la historia (con --hasta-el-final)
  speed,
};
const t0 = Date.now();
const secs = () => Math.round((Date.now() - t0) / 1000);
const note = (text) => {
  if (!report.notes.some((n) => n.text === text)) report.notes.push({ t: secs(), text });
};

// ---------- Navegador ----------
const browser = await chromium.launch();
/**
 * Aparatos (con el hueco real que deja el navegador, sin barras): sirven para
 * revisar cada pantalla en móviles pequeños y grandes, tabletas y ordenador.
 */
const phone = (base, width, height) => ({ ...devices[base], viewport: { width, height } });
const DEVICES = {
  'iphone-se': phone('iPhone SE', 375, 553),
  iphone: phone('iPhone 13', 390, 664),
  'iphone-max': phone('iPhone 15 Pro Max', 430, 740),
  'iphone-horizontal': phone('iPhone 13 landscape', 750, 340),
  'android-pequeno': phone('Galaxy S9+', 360, 640),
  movil: { ...devices['Pixel 7'] },
  'movil-horizontal': { ...devices['Pixel 7 landscape'] },
  'tablet-vertical': { ...devices['iPad (gen 7)'] },
  tablet: { ...devices['iPad (gen 7) landscape'] },
  ordenador: { viewport: { width: 1366, height: 768 } },
  'ordenador-pequeno': { viewport: { width: 1024, height: 600 } },
};
if (!DEVICES[device]) throw new Error(`Aparato desconocido: ${device}. Hay: ${Object.keys(DEVICES).join(', ')}`);
const contextOptions = DEVICES[device];
const context = await browser.newContext({ ...contextOptions, locale: 'es-ES', ...(args.video ? { recordVideo: { dir: join(out, 'video') } } : {}) });
const page = await context.newPage();
const touch = !device.startsWith('ordenador');
page.on('pageerror', (e) => report.errors.push({ t: secs(), text: e.message }));
page.on('console', (m) => {
  if (m.type() === 'error') report.errors.push({ t: secs(), text: m.text().slice(0, 300) });
});

let shots = 0;
async function shot(name) {
  const file = `${String(++shots).padStart(3, '0')}-${name}.png`;
  await page.screenshot({ path: join(out, file) }).catch(() => {});
  return file;
}
/** Lo que espera el niño (leer, pensar, que acabe algo): con --velocidad, N veces menos. */
const wait = (ms) => page.waitForTimeout(speed > 1 ? Math.max(40, ms / speed) : ms);

/** Pulsa en un punto de la pantalla como lo haría el niño (dedo o ratón). */
async function tapAt(x, y) {
  if (process.env.DEBUG) console.log('tap', Math.round(x), Math.round(y));
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
/** Pulsa un botón por su caja en pantalla (si está tapado por otra cosa, lo pulsa lo de encima, como en la vida real). */
async function tapBox(b) {
  const vp = page.viewportSize() ?? { width: 1366, height: 768 };
  if (b.text !== undefined && (b.y + b.h / 2 > vp.height || b.y + b.h / 2 < 0)) {
    // Fuera de la pantalla: el niño tiene que desplazar para encontrarlo (se apunta).
    note(`Para pulsar «${b.text}» hay que desplazar la pantalla (${device}).`);
    const moved = await page.evaluate((text) => {
      const el = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.textContent || '').trim().replace(/\s+/g, ' ').startsWith(text));
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    }, b.text);
    if (!moved) return;
    await wait(250);
    b = moved;
  }
  await tapAt(b.x + b.w / 2, b.y + b.h / 2);
}

// ---------- Leer la pantalla ----------
async function look() {
  return page.evaluate(async () => {
    const game = window.kalkuGame;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const visible = (e) => {
      const r = e.getBoundingClientRect();
      const st = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
    };
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    const buttons = [...document.querySelectorAll('button')]
      // Lo que hay detrás de una ventana abierta (inert) no se puede pulsar: un niño tampoco lo tocaría.
      .filter((b) => visible(b) && !b.disabled && !b.closest('.dev-tools, #dev-tools, [inert]') && b.textContent.trim() !== 'DEV')
      .map((b) => ({ text: (b.getAttribute('aria-label') || b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60), cls: b.className, pressed: b.getAttribute('aria-pressed') === 'true', ...box(b) }));
    const scenes = game ? game.scene.getScenes(true).map((sc) => sc.scene.key) : [];
    const has = (sel) => [...document.querySelectorAll(sel)].some(visible);
    const panelState = document.querySelector('.panel')?.dataset.state;
    const ui = document.getElementById('ui');
    const hud = /world-button|world-move|quest-card|world-hearts|rotate-hint|hud|gear-|btn-run|run-button|world-sign|toast|banner/;
    const layer = [...(ui?.children ?? [])].filter((e) => visible(e) && e.className && !hud.test(String(e.className))).map((e) => String(e.className).split(' ')[0]);
    const question = document.querySelector('.exercise-line, .count-question, .puzzle-ask, .puzzle-equation')?.textContent ?? '';
    const result = {
      question,
      layer,
      scenes,
      text: (ui?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 300),
      buttons,
      dialog: has('.dialog'),
      keypad: has('.keypad'),
      spells: has('.btn-spell'),
      pieces: has('.btn-piece'),
      panelState,
      answer: window.kalkuRespuesta,
      choice: window.kalkuEleccion,
      feedback: document.querySelector('.panel-feedback, .count-feedback')?.textContent ?? '',
      overlay: [...document.querySelectorAll('[role="dialog"], .modal, .item-get, .level-up, .gem-celebration')].filter(visible).map((e) => e.className).join(' '),
      vw,
      vh,
    };
    const world = game?.scene.isActive('world') ? game.scene.getScene('world') : undefined;
    if (world && world.hero) {
      const cam = world.cameras.main;
      const canvas = game.canvas.getBoundingClientRect();
      const scale = canvas.width / game.scale.width;
      const toScreen = (t) => {
        const c = world.centerOf(t);
        return { x: canvas.left + (cam.x + (c.x - cam.worldView.x) * cam.zoom) * scale, y: canvas.top + (cam.y + (c.y - cam.worldView.y) * cam.zoom) * scale };
      };
      const wanderers = world.state?.wildlife?.wanderers ?? [];
      const target = world.story?.target(wanderers, world.tile);
      const progress = JSON.parse(localStorage.getItem('kalku:progress') ?? 'null');
      // Por dónde va el camino hasta el objetivo: el niño toca el trozo de camino más lejano que ve.
      if (!window.__kalkuPath) {
        try {
          window.__kalkuPath = (await import('/@id/@kalku/world')).pathTo;
        } catch {
          window.__kalkuPath = () => [];
        }
      }
      const viaFor = (t) => {
        if (!t) return undefined;
        const path = window.__kalkuPath(world.region, world.tile, t) ?? [];
        for (let i = path.length - 1; i >= 0; i--) {
          const p = toScreen(path[i]);
          const hit = document.elementFromPoint(p.x, p.y);
          if (p.x > 4 && p.y > 4 && p.x < vw - 4 && p.y < vh - 4 && hit?.tagName === 'CANVAS') return { ...path[i], screen: p };
        }
        return undefined;
      };
      result.world = {
        tile: world.tile,
        hero: toScreen(world.tile),
        target: target ? { ...target, screen: toScreen(target), via: viaFor(target) } : undefined,
        shop: world.shopDoors?.[0] ? { ...world.shopDoors[0], screen: toScreen(world.shopDoors[0]), via: viaFor(world.shopDoors[0]) } : undefined,
        heal: world.healDoor ? { ...world.healDoor, screen: toScreen(world.healDoor), via: viaFor(world.healDoor) } : undefined,
        home: world.homeDoor ? { ...world.homeDoor, screen: toScreen(world.homeDoor), via: viaFor(world.homeDoor) } : undefined,
        moving: Boolean(world.moving) || (world.route?.length ?? 0) > 0,
        busy: Boolean(world.storyBusy) || Boolean(world.encounterStarted),
        canvas: { x: canvas.left, y: canvas.top, w: canvas.width, h: canvas.height },
        card: document.querySelector('.quest-card')?.textContent ?? '',
        hearts: document.querySelector('.world-hearts')?.getAttribute('aria-label') ?? '',
        hasProgress: Boolean(progress),
        dialogInDom: Boolean(document.querySelector('.dialog')),
        route: world.route?.length ?? 0,
        queued: world.queued,
        inputOn: world.input?.enabled,
        atTarget: target ? (() => { const p = toScreen(target); const e = document.elementFromPoint(p.x, p.y); return e ? `${e.tagName}.${e.className}` : null; })() : null,
      };
    }
    return result;
  });
}

/** Nombre corto de la vista actual (para capturas y para el informe). */
function viewName(st) {
  const main = st.scenes.filter((k) => k !== 'boot')[0] ?? 'sin-escena';
  let extra = '';
  if (st.dialog) extra = 'dialogo';
  else if (st.keypad) extra = 'ejercicio';
  else if (st.spells) extra = 'hechizos';
  else if (st.pieces) extra = 'piezas';
  else if (st.overlay) extra = st.overlay.split(' ')[0];
  else if (main === 'world' && st.layer.length) extra = st.layer[0];
  return extra ? `${main}:${extra}` : main;
}

/** Revisa lo que se ve: botones fuera de la pantalla, botones pequeños, texto cortado, scroll de lado y cosas tapadas. */
async function auditLayout() {
  return page.evaluate((isTouch) => {
    const issues = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const visible = (e) => {
      const r = e.getBoundingClientRect();
      const st = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
    };
    const label = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim().replace(/\s+/g, ' ').slice(0, 40);
    if (document.documentElement.scrollWidth > vw + 2) issues.push(`La página se mueve de lado (ancho ${document.documentElement.scrollWidth}px en ${vw}px).`);
    const buttons = [...document.querySelectorAll('#ui button, body > button, .dialog button')].filter((b) => visible(b) && label(b) !== 'DEV');
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      // Fuera de la pantalla solo cuenta si no se puede llegar desplazando (la página o una caja con scroll).
      let scroller = b.parentElement;
      while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
      const pageScrolls = document.scrollingElement.scrollHeight > vh + 2 && getComputedStyle(document.body).overflowY !== 'hidden';
      const reachable = Boolean(scroller) || pageScrolls;
      if (!reachable && (r.right < 2 || r.bottom < 2 || r.left > vw - 2 || r.top > vh - 2)) issues.push(`Botón fuera de la pantalla: «${label(b)}».`);
      else if (!reachable && (r.left < -2 || r.top < -2 || r.right > vw + 2 || r.bottom > vh + 2)) issues.push(`Botón cortado por el borde: «${label(b)}».`);
      if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const min = isTouch ? 44 : 40;
      if ((r.height < min || r.width < min) && !b.classList.contains('key')) issues.push(`Botón pequeño (${Math.round(r.width)}×${Math.round(r.height)} px): «${label(b)}».`);
      // ¿Qué hay encima del centro del botón? Si es otra cosa, no se puede pulsar.
      const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2));
      const cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
      const top = document.elementFromPoint(cx, cy);
      // Un panel o diálogo encima de todo tapa a propósito lo de debajo: solo cuenta si tapa algo de su misma capa.
      const modal = top?.closest('[role="dialog"], .dialog, .settings, .modal, .panel, .count-panel, .item-get, .level-up');
      const intended = modal && !modal.contains(b);
      if (top && !intended && top !== b && !b.contains(top) && !top.contains(b)) issues.push(`Botón tapado por «${label(top)}»: «${label(b)}».`);
    }
    for (const k of [...document.querySelectorAll('.key')].filter(visible)) {
      const r = k.getBoundingClientRect();
      if (r.height < 44 || r.width < 44) {
        issues.push(`Teclas del teclado pequeñas (${Math.round(r.width)}×${Math.round(r.height)} px).`);
        break;
      }
    }
    for (const e of [...document.querySelectorAll('#ui *')].filter(visible)) {
      if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      // Lo escondido a propósito para el lector de pantalla (el capítulo de la tarjeta) no cuenta.
      if (e.getBoundingClientRect().width <= 2) continue;
      const st = getComputedStyle(e);
      if ((st.overflow === 'hidden' || st.textOverflow === 'ellipsis' || st.overflowX === 'hidden') && e.scrollWidth > e.clientWidth + 3) {
        issues.push(`Texto cortado: «${label(e)}».`);
      }
      const size = parseFloat(st.fontSize);
      if (size < 13 && e.textContent.trim().length > 3) issues.push(`Letra muy pequeña (${size}px): «${label(e)}».`);
      const r = e.getBoundingClientRect();
      if (r.bottom > vh + 4 && st.position !== 'fixed' && !e.closest('[style*="overflow"]')) {
        // Fuera por abajo: solo cuenta si la caja que lo contiene no se puede desplazar.
        let scroller = e.parentElement;
        while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
        if (!scroller) issues.push(`Texto fuera de la pantalla por abajo: «${label(e)}».`);
      }
    }
    const canvas = document.querySelector('#game canvas');
    if (canvas) {
      const r = canvas.getBoundingClientRect();
      if (r.width < vw * 0.5 && r.height < vh * 0.5) issues.push(`El mundo se ve muy pequeño (${Math.round(r.width)}×${Math.round(r.height)} px).`);
    }
    return [...new Set(issues)].slice(0, 25);
  }, touch);
}

async function visit(st) {
  const name = viewName(st);
  const v = report.views[name];
  if (v) {
    v.visits += 1;
    return name;
  }
  await wait(400);
  const file = await shot(name.replace(/[:]/g, '_'));
  report.views[name] = { first: file, firstAt: secs(), visits: 1, layout: await auditLayout() };
  report.timeline.push([secs(), name]);
  return name;
}

// ---------- Cómo decide el niño ----------
const tries = new Map(); // ejercicio → intentos
let wrongStreak = 0;
let lastPrompt = '';

/** Pulsa un botón por su selector; si está fuera de la pantalla, el niño desplaza para verlo (y se apunta). */
async function tapLocator(locator, what) {
  const vh = page.viewportSize()?.height ?? 768;
  let b = await locator.boundingBox({ timeout: 2000 }).catch(() => null);
  if (!b) return;
  if (b.y + b.height > vh || b.y < 0) {
    note(`Para pulsar ${what} hay que desplazar la pantalla (no se ve entero en ${device}).`);
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    b = await locator.boundingBox();
    if (!b) return;
  }
  await tapBox({ x: b.x, y: b.y, w: b.width, h: b.height });
}

/** Escribe un número con el teclado de la pantalla (o con el del ordenador, a veces). */
async function typeNumber(n) {
  const digits = String(n).split('');
  const useKeyboard = !touch && rand() < 0.5;
  for (const d of digits) {
    if (useKeyboard) await page.keyboard.press(d);
    else {
      await tapLocator(page.locator('.keypad .key', { hasText: new RegExp(`^${d}$`) }).first(), 'las teclas de números');
    }
    await wait(120);
  }
  if (useKeyboard) await page.keyboard.press('Enter');
  else {
    await tapLocator(page.locator('.keypad .key-ok').first(), 'la tecla ✓');
  }
}

/** Un error creíble de un niño: se pasa o se queda corto por poco, o se lía con las decenas. */
function mistake(answer) {
  const options = [answer + 1, answer - 1, answer + 10, answer - 10, answer + 2, Number(String(answer).split('').reverse().join(''))];
  const ok = options.filter((x) => x >= 0 && x !== answer);
  return ok.length ? pick(ok) : answer + 1;
}

async function answerExercise(st) {
  // Mismo ejercicio = misma pregunta y misma respuesta (el texto del panel cambia al fallar).
  const prompt = `${st.scenes.join()}|${st.question || st.text.slice(0, 120)}`;
  const answer = st.answer;
  if (typeof answer !== 'number') {
    // Pantalla con teclado pero sin respuesta conocida (piedras del puzle): prueba números pequeños.
    note(`Teclado sin respuesta apuntada en ${viewName(st)} (el niño prueba a ojo).`);
    await typeNumber(1 + Math.floor(rand() * 10));
    return;
  }
  const key = `${prompt}#${answer}`;
  const n = (tries.get(key) ?? 0) + 1;
  tries.set(key, n);
  if (n === 1) {
    report.answers.asked += 1;
    const place = st.scenes.find((k) => k !== 'boot') ?? '?';
    report.answers.byPlace[place] = (report.answers.byPlace[place] ?? 0) + 1;
  }
  const story = /[a-záéíóú]{4,}.*\?/.test(st.text) && st.text.length > 60;
  const chance = n === 1 ? baseRight - (story && grade <= 2 ? 0.1 : 0) : n === 2 ? 0.75 : 0.95;
  // El justito a veces pide la pista antes de contestar la segunda vez.
  if (n === 2 && level === 'justito' && rand() < 0.6) {
    const hint = st.buttons.find((b) => /^Pista|^Pista$|💡/.test(b.text));
    if (hint) {
      await tapBox(hint);
      report.answers.hintsSeen += 1;
      await wait(700);
    }
  }
  const right = rand() < chance;
  if (n === 1 && right) report.answers.firstTryRight += 1;
  if (!right) report.answers.wrong += 1;
  wrongStreak = right ? 0 : wrongStreak + 1;
  report.maxWrongStreak = Math.max(report.maxWrongStreak, wrongStreak);
  report.exercises.push([secs(), st.scenes.find((k) => k !== 'boot') ?? '?', (st.question || st.text.slice(0, 80)).trim(), answer, right ? answer : 'mal', right, n]);
  if (n > 6) note(`Ejercicio repetido más de 6 veces sin salir (${viewName(st)}).`);
  lastPrompt = prompt;
  await wait(level === 'fuerte' ? 300 : 700);
  await typeNumber(right ? answer : mistake(answer));
}

async function chooseSpell(st) {
  const gestures = st.buttons.filter((b) => b.cls.includes('btn-spell'));
  const rescue = st.buttons.find((b) => b.cls.includes('btn-rescue'));
  if (rescue) {
    report.battles.rescued += 1;
    return tapBox(rescue);
  }
  if (!gestures.length) return;
  // Duelo de tres gestos: la Cadena en cuanto se puede; el fuerte para los golpes anunciados y, si no, la carta que más pega.
  const chain = gestures.find((b) => b.cls.includes('btn-face-chain'));
  if (chain) return tapBox(chain);
  const shield = gestures.find((b) => /btn-face-shield/.test(b.cls));
  const cards = gestures.filter((b) => b !== shield);
  // Desde los iconos sin emojis (15 dic) ya no pone «♥»: «Si no paras: −1».
  const attacks = /Si no paras|Si no pares|−\s?\d\s?♥/.test(st.text);
  const damage = (b) => Number((b.text.match(/: (\d+)/) ?? [])[1] ?? 0);
  const best = [...cards].sort((a, b) => damage(b) - damage(a))[0];
  const choice =
    level === 'fuerte'
      ? shield && attacks && rand() < 0.7
        ? shield
        : (best ?? gestures[0])
      : rand() < 0.5
        ? gestures[1] ?? gestures[0]
        : pick(gestures);
  await tapBox(choice);
}

/** El Escudo: elige entre 3 (acierta según su nivel, como al escribir). */
async function answerChoice(st, options, known) {
  const right = known ?? options.find((b) => valueOf(b.text) === st.answer);
  const good = rand() < (level === 'fuerte' ? 0.88 : 0.62);
  // Cuenta como pregunta (si no, el «% a la primera» pasaba del 100 %).
  report.answers.asked += 1;
  if (good) report.answers.firstTryRight += 1;
  else report.answers.wrong += 1;
  await wait(level === 'fuerte' ? 300 : 700);
  const wrong = options.filter((b) => b !== right);
  await tapBox(good && right ? right : pick(wrong.length ? wrong : options));
}

const findButton = (st, re) => st.buttons.find((b) => re.test(b.text));

/**
 * Pulsa lo que «sigue» en pantalla: Seguir, Vale, Continuar, el botón principal…
 * Primero el botón principal (el grande): «Seguir explorando» de un puzle vuelve
 * al mapa, no es el que sigue (#255: el niño se salía del puzle de los tablones
 * de Bruno cada vez que quería tocar «¡Listo!» o «Siguiente»).
 */
async function pressForward(st) {
  const forward = st.buttons.filter((x) => /^(Seguir|Continuar|Vale|¡Vale|Entendido|Listo|¡Listo|¡A jugar|Empezar|Aceptar|¡Genial|Genial|Cerrar|OK|D'acord|Entesos|Fet|Som-hi|Començar|Acceptar|Tancar|Molt bé)/i.test(x.text));
  const b =
    forward.find((x) => x.cls.includes('btn-primary')) ??
    st.buttons.find((x) => x.cls.includes('btn-primary') && !/DEV/.test(x.text)) ??
    forward.find((x) => !x.cls.includes('btn-quiet')) ??
    forward[0];
  if (b) {
    await tapBox(b);
    return true;
  }
  return false;
}

/** Sale de una pantalla de menú (álbum, armario, tienda, casa…). */
async function pressBack(st) {
  const b = findButton(st, /^(Volver|Salir|Cerrar|✕|×|Al mapa|Volver al mapa|Ir al mapa|Seguir jugando|Tornar|Sortir|Tancar|Al mapa|Seguir jugant|Ahora no|Ara no)/i) ?? st.buttons.find((x) => /back|close|exit/.test(x.cls));
  if (b) {
    await tapBox(b);
    return true;
  }
  await page.keyboard.press('Escape');
  return false;
}

/** En el mapa: ir hacia un sitio tocando el suelo (o con las flechas, en el ordenador, a veces). */
async function walkTowards(st, target) {
  const w = st.world;
  const c = w.canvas;
  let { x, y } = target.via?.screen ?? target.screen;
  const inside = x > c.x + 8 && x < c.x + c.w - 8 && y > c.y + 8 && y < c.y + c.h - 8 && x > 0 && y > 0 && x < st.vw && y < st.vh;
  if (!inside) {
    // Lo que hace un niño: tocar hacia donde apunta la flecha, un poco antes del borde.
    const dx = x - w.hero.x;
    const dy = y - w.hero.y;
    const len = Math.hypot(dx, dy) || 1;
    const reach = Math.min(c.w, c.h, st.vw, st.vh) * 0.38;
    x = w.hero.x + (dx / len) * reach;
    y = w.hero.y + (dy / len) * reach;
  }
  if (!touch && rand() < 0.3) {
    const dx = target.x - w.tile.x;
    const dy = target.y - w.tile.y;
    const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : dy > 0 ? 'ArrowDown' : 'ArrowUp';
    await page.keyboard.down(key);
    await wait(500);
    await page.keyboard.up(key);
    return;
  }
  await tapAt(x, y);
}

// Recorrido de la fase 1: lo que el niño abre a propósito, una vez cada cosa, cuando ya está en el mapa.
const tourPlan = ['Colección', 'Misiones', 'Armario', 'Mapa', 'tienda', 'casa-corazon', 'Mi casa', 'corazones'];
const tourDone = new Set();
let worldTicks = 0;
let healing = false;
let menuTicks = 0;
// Lo que fue a buscar en la Mochila: al tick siguiente toca esa casilla.
let bagWant;

async function inWorld(st) {
  const w = st.world;
  worldTicks += 1;
  // Recorrido: cada 12 vueltas en el mapa, abre la siguiente cosa del plan.
  if (bagWant) {
    const want = bagWant;
    bagWant = undefined;
    const item = findButton(st, new RegExp(`^${want}`, 'i'));
    if (item) {
      tourDone.add(want);
      await tapBox(item);
      menuTicks = 0;
      return;
    }
    note(`Abre la Mochila y no encuentra «${want}».`);
  }
  const wantsMenu = mode === 'recorrido' ? worldTicks > 20 && worldTicks % 8 === 0 : rand() < (profile === 'explorador' ? 0.12 : profile === 'despistado' ? 0.05 : 0.02);
  if (wantsMenu) {
    const next = mode === 'recorrido' ? tourPlan.find((p) => !tourDone.has(p)) : pick(['Colección', 'Misiones', 'Armario', 'Mapa', 'Mi casa', 'tienda']);
    if (next) {
      tourDone.add(next);
      if (next === 'tienda' && w.shop) return walkUntil('shop', 'la tienda', next);
      if (next === 'casa-corazon' && w.heal) return walkUntil('heal', 'la casa del corazón', next);
      if (next === 'corazones') {
        const h = st.buttons.find((b) => b.cls.includes('world-hearts'));
        if (h) await tapBox(h);
        return;
      }
      const b = findButton(st, new RegExp(`^${next}`, 'i'));
      if (b) {
        await tapBox(b);
        menuTicks = 0;
      } else {
        // Mapa limpio: Colección, Misiones, Armario, Mi casa y Mapa están dentro de la Mochila.
        const bag = findButton(st, /Mochila|Motxilla/i);
        if (bag) {
          tourDone.delete(next);
          worldTicks -= 1;
          bagWant = next;
          await tapBox(bag);
        } else note(`En el mapa no se encuentra el botón «${next}».`);
      }
      return;
    }
  }
  if (w.moving || w.busy) return;
  // Corazones: el fuerte va a curarse cuando le quedan 2; el justito, solo cuando no le queda ninguno.
  const hearts = w.hearts.match(/(\d+) de (\d+)/);
  if (hearts && w.heal && Number(hearts[1]) <= (level === 'fuerte' ? 2 : 0)) {
    if (!healing) note(`Se ha quedado con ${hearts[1]} corazones y va a la casa del corazón.`);
    healing = true;
    return walkUntil('heal', 'la casa del corazón');
  }
  healing = false;
  if (w.target && profile === 'explorador' && rand() < 0.25) {
    // Se sale del camino: va a ver otra cosa (la tienda, su casa, hierba al azar).
    report.detours += 1;
    const other = pick([w.shop, w.home, w.heal].filter(Boolean));
    if (other && rand() < 0.5) return walkTowards(st, other);
    return tapAt(w.canvas.x + w.canvas.w * (0.1 + rand() * 0.8), w.canvas.y + w.canvas.h * (0.1 + rand() * 0.8));
  }
  if (w.target) return walkTowards(st, w.target);
  // Sin objetivo: pasea hacia algo (la tienda, la casa) o al azar.
  const somewhere = pick([w.shop, w.heal, w.home].filter(Boolean));
  if (somewhere && rand() < 0.3) return walkTowards(st, somewhere);
  await tapAt(w.canvas.x + w.canvas.w * (0.2 + rand() * 0.6), w.canvas.y + w.canvas.h * (0.2 + rand() * 0.6));
}

/**
 * Anda hasta una puerta (shop, heal, home) varias vueltas seguidas, hasta que cambia la pantalla.
 * Si algo lo corta por el camino (un combate, un globo, la historia), el recorrido lo vuelve a intentar más tarde.
 */
async function walkUntil(key, label, tourKey) {
  for (let i = 0; i < 40; i++) {
    const st = await look();
    if (!st.world || st.dialog || st.keypad || st.overlay) return walkEnded(label, st, tourKey);
    if (!st.world.moving && st.world[key]) await walkTowards(st, st.world[key]);
    await wait(700);
    const after = await look();
    if (!after.world || after.overlay || after.dialog) return walkEnded(label, after, tourKey);
  }
  note(`No ha conseguido llegar andando a ${label}.`);
}

/** Apunta dónde ha acabado el paseo a una puerta: así el informe dice si llegó o si algo lo cortó (un combate, un globo…). */
async function walkEnded(label, st, tourKey) {
  // Si no ha llegado (lo ha cortado un combate, un globo o la historia), se vuelve a intentar más tarde.
  const arrived = st.scenes.includes('rest') || (!st.dialog && st.layer.includes('settings'));
  if (tourKey && !arrived) tourDone.delete(tourKey);
  const said = await page.evaluate(() => document.querySelector('.dialog-text')?.textContent?.slice(0, 60) ?? '');
  note(`Camino a ${label}: acaba en «${viewName(st)}»${said ? ` («${said}»)` : ''}.`);
}

/** Valor de una etiqueta como «4 × 5», «20» o «12 − 3» (para las chispitas de elegir). */
function valueOf(label) {
  const t = label.replace(/\s/g, '').replace(/×/g, '*').replace(/[−–]/g, '-').replace(/÷|:/g, '/');
  if (!/^[\d+\-*/().]+$/.test(t)) return undefined;
  try {
    return Function(`return (${t})`)();
  } catch {
    return undefined;
  }
}

/** Paneles de elegir entre botones (chispitas): el fuerte intenta razonar, el justito prueba. */
async function chooseOption(st, options) {
  const values = options.map((b) => valueOf(b.text));
  let choice;
  if (level === 'fuerte' || rand() < 0.4) {
    if (/distinta|diferent/i.test(st.text) && values.every((v) => v !== undefined)) {
      choice = options.find((_, i) => values.filter((v) => v === values[i]).length === 1);
    } else if (/menos a más|menys a més/i.test(st.text) && values.every((v) => v !== undefined)) {
      choice = options[values.indexOf(Math.min(...values))];
    }
  }
  await tapBox(choice ?? pick(options));
}

/**
 * Rescate (#215): toca 2 o 3 piedras que sumen justo la «chispa justa» y
 * «Comprobar». Antes las tocaba como si fueran opciones sueltas y nunca
 * comprobaba, así que el combate no acababa. El fuerte busca una forma que
 * encaje; el justito a veces prueba una piedra sin pensar.
 */
async function solveStones(st) {
  const m = st.text.match(/(?:sumen|sumin) (\d+)/i) ?? st.text.match(/(?:CHISPA JUSTA|ESPURNA JUSTA)\D*(\d+)/i);
  const stones = st.buttons.filter((b) => b.cls.includes('spark-stone')).map((b) => ({ b, value: Number(b.text.match(/(\d+)\s*$/)?.[1]) })); // «Piedra 2: 7» (aria-label)
  const check = st.buttons.find((b) => b.cls.includes('btn-primary'));
  if (!m || stones.some((x) => !Number.isFinite(x.value))) return tapBox(pick(stones).b);
  const target = Number(m[1]);
  const picked = stones.filter((x) => x.b.pressed);
  // Con multiplicar (desde 4.º): justo 2 piedras cuyo producto sea la chispa justa.
  if (/multiplicad/i.test(st.text)) { // «que, multiplicadas, den» (la cabecera puede decir «Problemas de multiplicar»)
    await wait(level === 'fuerte' ? 250 : 600);
    const product = picked.reduce((a, x) => a * x.value, 1);
    if (picked.length === 2 && product === target && check) return tapBox(check);
    if (picked.length >= 2 || (picked.length === 1 && target % picked[0].value !== 0)) return tapBox(pick(picked).b);
    const free = stones.filter((x) => !x.b.pressed);
    const thinks = level === 'fuerte' ? rand() < 0.9 : rand() < 0.6;
    let good;
    if (picked.length === 1) good = free.find((x) => x.value * picked[0].value === target);
    else for (const a of free) if (!good && free.some((c) => c !== a && a.value * c.value === target)) good = a;
    return tapBox((good && thinks ? good : pick(free)).b);
  }
  const sum = picked.reduce((a, x) => a + x.value, 0);
  await wait(level === 'fuerte' ? 250 : 600);
  if (picked.length >= 2 && sum === target && check) return tapBox(check);
  // Se ha pasado o ya lleva 3: suelta una y vuelve a probar.
  if (sum >= target || picked.length >= 3) return tapBox(pick(picked).b);
  const free = stones.filter((x) => !x.b.pressed && x.value <= target - sum);
  if (free.length === 0) return tapBox(picked.length ? pick(picked).b : pick(stones).b);
  const left = target - sum;
  const slots = 3 - picked.length;
  /** Una forma de llegar justo a lo que falta con las que quedan (en total, 2 o 3 piedras). */
  const way = (rest, from, path) => {
    if (rest === 0) return picked.length + path.length >= 2 ? path : undefined;
    if (path.length === slots) return undefined;
    for (let i = from; i < free.length; i++) {
      if (free[i].value > rest) continue;
      const found = way(rest - free[i].value, i + 1, [...path, free[i]]);
      if (found) return found;
    }
    return undefined;
  };
  const plan = way(left, 0, []);
  const thinks = level === 'fuerte' ? rand() < 0.9 : rand() < 0.6;
  await tapBox((plan && thinks ? plan[0] : pick(free)).b);
}

/**
 * Puzle de elegir piezas (tablones de Bruno, zarzas, atajos…): junta justo el
 * número del hueco con las piezas que quedan y toca «¡Listo!». El fuerte busca
 * una forma que encaje; el justito a veces prueba una pieza que cabe sin
 * pensar. Si se pasa, empieza de nuevo. Antes (#255) tocaba piezas al azar y
 * «Seguir explorando», y no acababa nunca el puzle.
 */
async function solvePick(st) {
  const m = st.text.match(/(?:Llevas|Portes) (\d+) de (\d+)/);
  const pieces = st.buttons.filter((b) => b.cls.includes('btn-piece')).map((b) => ({ b, value: Number(b.text) }));
  const ready = st.buttons.find((b) => b.cls.includes('btn-primary'));
  const restart = findButton(st, /^(Empezar de nuevo|Tornar a començar)/i);
  if (!m || pieces.length === 0 || pieces.some((p) => !Number.isFinite(p.value))) {
    if (!(await pressForward(st)) && pieces.length) await tapBox(pick(pieces).b);
    return;
  }
  const sum = Number(m[1]);
  const target = Number(m[2]);
  await wait(level === 'fuerte' ? 250 : 600);
  if (sum === target && ready) return tapBox(ready);
  if (sum > target) return tapBox(restart ?? pieces.find((p) => p.b.pressed)?.b ?? pick(pieces).b);
  const free = pieces.filter((p) => !p.b.pressed && p.value <= target - sum);
  if (free.length === 0) return tapBox(restart ?? pick(pieces).b);
  /** Primera pieza de una forma de llegar justo a lo que falta (búsqueda pequeña: hay 4 o 5 piezas). */
  const way = (left, from) => {
    for (let i = from; i < free.length; i++) {
      const v = free[i].value;
      if (v === left) return [free[i]];
      if (v < left) {
        const rest = way(left - v, i + 1);
        if (rest) return [free[i], ...rest];
      }
    }
    return undefined;
  };
  const plan = way(target - sum, 0);
  const thinks = level === 'fuerte' ? rand() < 0.9 : rand() < 0.6;
  if (plan && thinks) return tapBox(plan[0].b);
  if (!plan && rand() < 0.5 && restart) return tapBox(restart);
  await tapBox(pick(free).b);
}

/**
 * Puzles de piezas (puente, balanza, carro): mira el puzle de la escena y
 * pone la pieza que acerca sin pasarse; el que va justito a veces pone una
 * cualquiera. Si se pasa o se queda sin clavos, empieza de nuevo.
 */
async function solvePiecePuzzle(st) {
  const info = await page.evaluate(() => {
    const sc = window.kalkuGame?.scene.getScene('puzzle');
    const p = sc?.puzzle;
    if (!p || !['bridge', 'scale', 'cart'].includes(p.family)) return null;
    return { answer: p.answer, pieces: [...p.pieces], limit: p.limit ?? null, placed: [...(sc.placed ?? [])] };
  }).catch(() => null);
  if (!info) return false;
  const pieceBtns = st.buttons.filter((b) => b.cls.includes('btn-piece'));
  const restart = findButton(st, /^(Empezar de nuevo|Tornar a començar)/i);
  const sum = info.placed.reduce((a, b) => a + b, 0);
  await wait(level === 'fuerte' ? 300 : 700);
  if (sum === info.answer) return pressForward(st);
  const full = info.limit !== null && info.placed.length >= info.limit;
  if (sum > info.answer || full) {
    if (restart) await tapBox(restart);
    return true;
  }
  const left = info.answer - sum;
  const room = info.limit === null ? 99 : info.limit - info.placed.length;
  const minPieces = (n) => { let c = 0; for (const v of [...info.pieces].sort((a, b) => b - a)) { while (n >= v) { n -= v; c++; } } return n === 0 ? c : 99; };
  const best = [...info.pieces].sort((a, b) => b - a).find((v) => v <= left && minPieces(left - v) <= room - 1);
  const thinks = rand() < (level === 'fuerte' ? 0.9 : 0.6);
  const value = best !== undefined && thinks ? best : pick(info.pieces);
  const btn = pieceBtns.find((b) => b.text.trim().startsWith(String(value))) ?? pieceBtns.find((b) => (b.text.match(/\d+/) ?? [])[0] === String(value));
  if (!btn) return false;
  await tapBox(btn);
  return true;
}

/** La puerta de la zona de adultos: en el recorrido entra un adulto, mira y sale; un niño no sabe la cuenta. */
async function adultGate(st) {
  const m = st.text.match(/(\d+)\s*×\s*(\d+)/);
  const input = page.locator('#ui input').first();
  if (mode === 'recorrido' && m) {
    await input.fill(String(Number(m[1]) * Number(m[2])));
    const enter = findButton(st, /^Entrar$/);
    if (enter) await tapBox(enter);
    adultVisits += 1;
    return;
  }
  // Un niño curioso: escribe algo, ve que no entra y vuelve.
  if (!report.notes.some((n) => n.text.startsWith('El niño ha abierto'))) note('El niño ha abierto «Familias y docentes»: la cuenta de adultos le corta el paso (bien).');
  await input.fill(String(10 + Math.floor(rand() * 90)));
  await pressBack(st);
}
let adultVisits = 0;
let pizarraTicks = 0;
let adultTicks = 0;

// ---------- Bucle principal ----------
await page.goto(url);
await page.waitForFunction(() => 'kalkuGame' in window, null, { timeout: 30000 });
await wait(1500);

let deadline = t0 + minutes * 60_000;
let same = 0;
let lastKey = '';
let lastView = '';
let viewSince = Date.now();
let lastPulse = 0;

while (Date.now() < deadline) {
  let st;
  try {
    st = await look();
  } catch (e) {
    report.errors.push({ t: secs(), text: `No se puede leer la pantalla: ${e.message}` });
    await wait(1000);
    continue;
  }
  const view = await visit(st);
  if (untilEnd) {
    const now = await page.evaluate(() => {
      const raw = localStorage.getItem('kalku:progress');
      if (!raw) return null;
      try {
        const p = JSON.parse(raw);
        return { region: p.story?.region ?? '', step: p.story?.stepId ?? String(p.story?.step ?? ''), count: p.story?.count ?? 0, coins: p.coins, xp: p.xp, trotamundos: p.trotamundos === true };
      } catch {
        return null;
      }
    }).catch(() => null); // la página se ha recargado (p. ej. al cambiar el código con npm run dev)
    const last = report.story.at(-1);
    if (now && (!last || last[1] !== now.region || last[2] !== now.step)) {
      report.story.push([secs(), now.region, now.step, now.count, now.coins, now.xp, report.answers.asked]);
      console.log(`${id} ${Math.round(secs() / 60)} min: ${now.region} · ${now.step}`);
      await shot(`historia-${now.region}-${now.step}`);
      writeFileSync(join(out, 'informe.json'), JSON.stringify(report, null, 2));
    }
    // El final de 3.º: la Torre del Reloj ganada y vista la escena del Cero y Trotamundos.
    if (now && now.trotamundos && !report.endedAt) {
      await shot('final-trotamundos');
      note('Ha terminado la historia de todas las regiones y ha visto el final (Trotamundos).');
      report.endedAt = secs();
      // Con --despues N, sigue jugando N minutos más (encargos, torre, colección: el juego «sin fin»).
      const after = Number(args.despues ?? 0) * 60_000;
      if (!after) break;
      deadline = Math.min(deadline, Date.now() + after);
    }
  }
  if (untilEnd && Date.now() - lastPulse > 20_000) {
    // Cada 20 s: una captura de cómo va (ahora.png) y una línea en la consola, para seguir la partida desde fuera.
    lastPulse = Date.now();
    await page.screenshot({ path: join(out, 'ahora.png') }).catch(() => {});
    console.log(`${id} ${secs()}s · ${view} · ${st.text.slice(0, 90)}${st.world ? ` · casilla ${JSON.stringify(st.world.tile)} → ${JSON.stringify(st.world.target ?? null)}` : ''}`);
  }
  if (view !== lastView) {
    lastView = view;
    viewSince = Date.now();
  }
  // ¿Atascado? Misma pantalla, mismo texto y mismo sitio durante muchas vueltas.
  const key = `${view}|${st.text}|${JSON.stringify(st.world?.tile ?? '')}|${st.answer}`;
  same = key === lastKey ? same + 1 : 0;
  lastKey = key;
  if (same === 15) {
    const file = await shot(`atasco-${view.replace(/[:]/g, '_')}`);
    report.stuck.push({ t: secs(), view, file, text: st.text.slice(0, 160), buttons: st.buttons.map((b) => b.text).slice(0, 10) });
  }
  if (same >= 15 && same % 5 === 0) {
    // Lo que haría un niño: pulsar cualquier cosa para salir.
    if (!(await pressBack(st))) await pressForward(st);
    if (same > 40) {
      await page.goto(url);
      await wait(1500);
      same = 0;
    }
    await wait(500);
    continue;
  }

  const scene = st.scenes.find((k) => k !== 'boot') ?? '';
  if (st.world?.hearts && report.hearts.at(-1)?.[1] !== st.world.hearts) report.hearts.push([secs(), st.world.hearts]);
  if (profile === 'despistado' && scene !== 'title' && rand() < 0.06) {
    // Se distrae: mira a otro lado unos segundos o toca cualquier cosa.
    if (rand() < 0.5) {
      report.distractions += 1;
      await wait(3000 + rand() * 6000);
    } else {
      report.randomTaps += 1;
      await tapAt(st.vw * (0.05 + rand() * 0.9), st.vh * (0.05 + rand() * 0.9));
      await wait(400);
    }
    continue;
  }
  if (process.env.DEBUG) console.log(secs(), view, JSON.stringify(st.world ?? st.buttons.map((b) => b.text)).slice(-500));
  try {
    if (st.dialog) {
      const readDialog = () => page.evaluate(() => (document.querySelector('.dialog-text')?.textContent ?? document.querySelector('.dialog')?.textContent ?? '').replace(/\s+/g, ' ').trim());
      // Espera a que el texto termine de escribirse (sale letra a letra).
      let said = await readDialog();
      for (let i = 0; i < 10; i++) {
        await wait(300);
        const again = await readDialog().catch(() => said);
        if (again === said) break;
        said = again;
      }
      if (said && report.dialogs.at(-1)?.[2] !== said) {
        report.dialogs.push([secs(), scene, said.slice(0, 400)]);
        // Leer: el metódico lee todo; el explorador, por encima; el despistado casi nada (y a veces se lo salta).
        const cps = 4 + grade * 3; // letras por segundo según el curso
        const factor = profile === 'metodico' ? 1 : profile === 'explorador' ? 0.5 : 0.15;
        await wait(Math.min(5000, (said.length / cps) * 1000 * factor));
      }
      if (profile === 'despistado' && rand() < 0.3) {
        const skip = st.buttons.find((x) => /Saltar|Saltar-ho|⏭/.test(x.text));
        if (skip) {
          note('Se ha saltado la historia con «Saltar».');
          await tapBox(skip);
          continue;
        }
      }
      await wait(level === 'fuerte' ? 200 : 500);
      const b = st.buttons.find((x) => x.y > st.vh * 0.4 && /Seguir|▸|Saltar/.test(x.text)) ?? st.buttons.find((x) => /Seguir|▸/.test(x.text));
      if (b) await tapBox(b);
      else await page.keyboard.press('Space');
    } else if (st.buttons.some((b) => b.cls.includes('btn-chance'))) {
      // El azar (Observatorio de las Nubes): tres palabras en vez del teclado; la buena es la de la posición de la respuesta.
      const chance = st.buttons.filter((b) => b.cls.includes('btn-chance'));
      await answerChoice({ ...st, answer: undefined }, chance, chance[(st.answer ?? 0) - 1]);
    } else if (st.keypad) {
      await answerExercise(st);
    } else if (st.panelState === 'stuck' || st.panelState === 'how') {
      // Atascado tras dos fallos: llama a Uni si le quedan comodines; si no, mira cómo se hace y sigue.
      const b = st.buttons.find((x) => x.cls.includes('btn-uni')) ?? st.buttons.find((x) => /Ver cómo|Veure com|Entendido|Entesos/.test(x.text));
      if (b) await tapBox(b);
    } else if (st.spells && /Ajustes Idioma|Ajustos Idioma/.test(st.text)) {
      // Los ajustes abiertos encima del combate: vuelve al combate.
      await pressBack(st);
    } else if (st.spells) {
      if (!report.views.__battle || report.views.__battle !== st.text.slice(0, 20)) report.views.__battle = st.text.slice(0, 20);
      await chooseSpell(st);
    } else if (/Zona para adultos/.test(st.text) && (await page.locator('#ui input').count()) > 0) {
      await adultGate(st);
    } else if (scene === 'pizarra') {
      // El adulto del recorrido mira el modo pizarra un momento y vuelve a la portada (no es pantalla de niño).
      pizarraTicks += 1;
      if (pizarraTicks === 1) note('El adulto ha abierto el modo pizarra y ha vuelto a la portada.');
      if (pizarraTicks >= 3) {
        pizarraTicks = 0;
        await page.goto(url);
        await wait(1500);
      }
    } else if (scene === 'title' && (adultVisits > 0 || view === 'title:settings') && !st.buttons.some((b) => b.cls.includes('btn-play'))) {
      // Dentro de la zona de adultos: mira una opción (nunca «Borrar») y vuelve.
      adultTicks += 1;
      const safe = st.buttons.filter((b) => !/Borrar|Esborrar|Volver|Tornar|danger/i.test(b.text + b.cls));
      if (adultTicks <= 2 && safe.length) await tapBox(pick(safe));
      else await pressBack(st);
    } else if (st.panelState === 'choice' && st.buttons.some((b) => b.cls.includes('btn-choice'))) {
      await answerChoice(st, st.buttons.filter((b) => b.cls.includes('btn-choice')));
    } else if (st.buttons.some((b) => b.cls.includes('prologue-rescue-choice'))) {
      // Prólogo tierno (1.º-2.º): contar estrellas. Si ya las han contado juntos, toca el último número dicho.
      const opts = st.buttons.filter((b) => b.cls.includes('prologue-rescue-choice'));
      const countText = await page.evaluate(() => document.querySelector('.prologue-rescue-count')?.textContent ?? '');
      const counted = countText.match(/\d+/g);
      await wait(profile === 'metodico' ? 1500 : 600);
      const last = counted ? counted.at(-1) : null;
      const right = last ? opts.find((b) => b.text === last) : null;
      await tapBox(right && rand() < 0.95 ? right : pick(opts));
      await wait(1500);
    } else if (st.buttons.some((b) => b.cls.includes('mania-option'))) {
      // La manía (#216): elige la buena según su nivel (la apunta testHook.ts); si no, una al azar.
      const options = st.buttons.filter((b) => b.cls.includes('mania-option'));
      const right = options.find((b) => b.text === st.choice);
      await wait(level === 'fuerte' ? 400 : 900);
      await tapBox(right && rand() < baseRight ? right : pick(options));
    } else if (st.buttons.some((b) => b.cls.includes('spark-stone'))) {
      await solveStones(st);
    } else if (st.buttons.some((b) => /spark-choice|spark-stone|spark-number|btn-choice/.test(b.cls))) {
      await chooseOption(st, st.buttons.filter((b) => /spark-choice|spark-stone|spark-number|btn-choice/.test(b.cls)));
    } else if (scene === 'title') {
      const play = st.buttons.find((b) => b.cls.includes('btn-play'));
      const lang = st.buttons.find((b) => b.text === 'Català');
      if (args.idioma === 'ca' && lang) await tapBox(lang);
      else if (mode === 'recorrido' && !tourDone.has('adultos')) {
        tourDone.add('adultos');
        const adults = findButton(st, /Familias y docentes/);
        if (adults) await tapBox(adults);
      } else if (play) await tapBox(play);
    } else if (scene === 'grade') {
      const names = ['Infantil 5 años', '1.º', '2.º', '3.º', '4.º', '5.º', '6.º'];
      const namesCa = ['P5', '1r', '2n', '3r', '4t', '5è', '6è'];
      // «¿Te leo yo?» (13 dic): el niño acepta lo que viene marcado.
      const read = st.buttons.find((x) => x.cls.includes('btn-read-choice') && x.cls.includes('btn-primary'));
      if (read) {
        report.voice = /🔊/.test(read.text);
        await tapBox(read);
      } else {
        const b = st.buttons.find((x) => x.text === names[grade] || x.text === namesCa[grade]);
        if (b) await tapBox(b);
      }
    } else if (scene === 'nickname') {
      const choice = st.buttons.find((b) => b.cls.includes('btn-small') && !/Volver/.test(b.text));
      if (choice) await tapBox(choice);
      await wait(300);
      const go = (await look()).buttons.find((b) => b.cls.includes('btn-primary'));
      if (go) await tapBox(go);
    } else if (scene === 'create') {
      const arrows = st.buttons.filter((b) => b.cls.includes('create-arrow'));
      if (arrows.length && rand() < (profile === 'explorador' ? 0.85 : profile === 'metodico' ? 0.5 : 0.3)) await tapBox(pick(arrows));
      else await pressForward(st);
    } else if (scene === 'world' && st.world && startAt && !startedAt && !st.layer.length && !st.overlay) {
      // --empezar-en «Región» --pasos N: con el panel DEV, salta a un punto de la historia (para probar un castillo nuevo sin jugar todo lo de antes).
      startedAt = true;
      const clickDev = (text) => page.evaluate((t) => {
        const b = [...document.querySelectorAll('.dev-panel button')].find((x) => x.textContent.trim() === t);
        if (b) b.click();
        return Boolean(b);
      }, text);
      await page.evaluate(() => document.querySelector('.dev-toggle')?.click());
      await wait(300);
      const went = await clickDev(`Ir a ${startAt}`);
      for (let i = 0; i < startSteps; i++) {
        await wait(1200);
        await clickDev('Pasar este paso');
      }
      await wait(600);
      await page.evaluate(() => document.querySelector('.dev-toggle')?.click());
      note(went ? `Empieza en ${startAt}, paso ${startSteps} (panel DEV).` : `No se ha podido ir a ${startAt}.`);
      await wait(1500);
      continue;
    } else if (scene === 'world' && st.world) {
      // Un panel abierto encima del mapa (armario, tienda, misiones, mapa, colección…).
      const panelOpen = st.layer.length > 0 || Boolean(st.overlay);
      const faces = st.buttons.filter((b) => b.cls.includes('uni-care-face-btn'));
      if (faces.length) {
        // «¿Cómo vas?»: el despistado a veces dice que mal (así se prueba lo que ofrece Uni).
        const mood = profile === 'despistado' ? pick(['happy', 'ok', 'sad', 'sad']) : pick(['happy', 'happy', 'ok']);
        note(`Uni le pregunta cómo va y contesta «${mood}».`);
        await tapBox(faces.find((b) => b.cls.includes(`uni-care-${mood}`)) ?? faces[0]);
        continue;
      }
      // Campana de parar: el que se pasa el juego pide «Un poco más».
      const more = st.buttons.find((b) => /^(Un poco más|Una mica més)/.test(b.text));
      if (more) {
        note('Suena la campana de parar; pide «Un poco más».');
        await tapBox(more);
        continue;
      }
      // Región salvada: «Parar por hoy» o «Seguir jugando» (sin botón marcado). El que se pasa el juego sigue.
      const keepOn = st.buttons.find((b) => /^(Seguir jugando|Continuar jugant)/.test(b.text));
      if (keepOn) {
        note('Al salvar una región, Uni propone parar; sigue jugando.');
        await tapBox(keepOn);
        continue;
      }
      if (panelOpen && bagWant) {
        // La Mochila abierta: toca lo que iba a buscar (Colección, Armario…).
        const want = bagWant;
        bagWant = undefined;
        const item = findButton(st, new RegExp(`^${want}`, 'i'));
        if (item) {
          tourDone.add(want);
          await tapBox(item);
          menuTicks = 0;
          continue;
        }
        note(`Abre la Mochila y no encuentra «${want}».`);
      }
      if (panelOpen) {
        menuTicks += 1;
        // «Seguir explorando», «Continuar»…: el botón grande de seguir se pulsa antes que nada.
        const go = st.buttons.find((b) => b.cls.includes('btn-primary') && /^(¡?Seguir|¡?Seguimos|Continuar|¡?Vale|¡?Genial|Gracias|Seguim|Som-hi|D'acord|Continuem|Endavant|Genial)/i.test(b.text));
        if (go) {
          await tapBox(go);
          menuTicks = 0;
          continue;
        }
        if (menuTicks === 2) {
          // Mira algo dentro: una pestaña o una prenda.
          const inside = st.buttons.filter((b) => /tab|wardrobe-item|item|shop-item/.test(b.cls));
          if (inside.length) await tapBox(pick(inside));
        } else if (menuTicks >= 4) {
          await pressBack(st);
          menuTicks = 0;
        }
      } else await inWorld(st);
    } else if (['collection', 'home'].includes(scene)) {
      menuTicks += 1;
      if (menuTicks === 2) {
        const inside = st.buttons.filter((b) => !/Volver|Salir|Seguir|DEV/.test(b.text) && !b.cls.includes('btn-primary'));
        if (inside.length) await tapBox(pick(inside));
      } else if (profile === 'explorador' && menuTicks > 2 && menuTicks < 7) {
        const inside = st.buttons.filter((b) => !/Volver|Salir|Seguir|DEV/.test(b.text) && !b.cls.includes('btn-primary'));
        if (inside.length && rand() < 0.6) await tapBox(pick(inside));
      } else if (menuTicks >= (profile === 'explorador' ? 7 : 5)) {
        if (!(await pressBack(st))) await pressForward(st);
        menuTicks = 0;
      }
    } else if (scene === 'pair' && !st.keypad && !st.spells) {
      // «Jugar con alguien» sin nadie al lado: vuelve (dos veces si hace falta).
      note('Ha entrado en «Jugar con alguien» y ha vuelto.');
      const back = st.buttons.find((b) => /^(Volver|Tornar)/.test(b.text));
      if (back) await tapBox(back);
      else await pressBack(st);
    } else if (st.pieces && scene === 'puzzle' && (await solvePiecePuzzle(st))) {
      // resuelto un paso del puzle de piezas
    } else if (st.pieces && scene === 'pick') {
      await solvePick(st);
    } else if (st.pieces) {
      const pieces = st.buttons.filter((b) => b.cls.includes('btn-piece'));
      // Sin piezas que pulsar: el puzle está bloqueado un momento (inert) mientras se mueve algo; espera.
      if (pieces.length === 0) await wait(300);
      else if (rand() < 0.6) await tapBox(pick(pieces));
      else if (!(await pressForward(st))) await tapBox(pick(pieces));
    } else if (scene === '' && /Docentes y centros|Docents i centres|Para centros|Per a centres/.test(st.text)) {
      // Páginas de adultos fuera del juego (docentes, papeles): el adulto mira y vuelve al juego.
      if (!(await pressBack(st))) {
        await page.goto(url);
        await wait(1500);
      }
    } else if (scene === 'castle') {
      // Castillo por dentro: lo que diga el panel de abajo (hablar, empezar el reto…) y si no, «Ir» (Uni va delante).
      const inPanel = st.buttons.filter((b) => b.cls.includes('btn') && !/castle-go-button|castle-exit-button|castle-map-button|world-button/.test(b.cls));
      const go = st.buttons.find((b) => b.cls.includes('castle-go-button'));
      const forward = inPanel.find((b) => b.cls.includes('btn-primary')) ?? inPanel[0];
      if (forward) await tapBox(forward);
      else if (go) await tapBox(go);
      await wait(900);
    } else if (scene === 'title' || scene === '') {
      await pressForward(st);
    } else {
      // Cualquier otra pantalla: pulsa lo que «sigue»; si lleva mucho rato, intenta volver.
      if (Date.now() - viewSince > 25_000) await pressBack(st);
      else if (!(await pressForward(st))) await page.keyboard.press('Space');
    }
  } catch (e) {
    report.errors.push({ t: secs(), text: `Acción fallida en ${view}: ${String(e.message).split('\n')[0]}` });
  }
  if (scene === 'battle' && view !== report.__lastBattleView) report.__lastBattleView = view;
  await wait(st.world && !st.dialog ? 450 : 350);
}

// ---------- Resultado ----------
const final = await look().catch(() => ({ scenes: [], text: '' }));
await shot('final');
const progress = await page.evaluate(() => {
  for (const k of Object.keys(localStorage)) {
    if (/progress/i.test(k)) {
      try {
        const p = JSON.parse(localStorage.getItem(k));
        return { key: k, xp: p.xp, coins: p.coins, story: p.story, at: p.at, gems: p.gems?.length, collection: p.collection?.length ?? p.rescued?.length, hearts: p.hearts };
      } catch {
        return null;
      }
    }
  }
  return null;
});
delete report.views.__battle;
delete report.__lastBattleView;
report.final = { view: viewName(final), progress };
report.seconds = secs();
report.accuracy = report.answers.asked ? Math.round((report.answers.firstTryRight / report.answers.asked) * 100) : null;
writeFileSync(join(out, 'informe.json'), JSON.stringify(report, null, 2));
await browser.close();
console.log(
  `${id}: ${report.seconds}s · ${Object.keys(report.views).length} vistas · ${report.answers.asked} ejercicios (${report.accuracy ?? '-'} % a la primera) · ${report.stuck.length} atascos · ${report.errors.length} errores → ${out}`,
);
