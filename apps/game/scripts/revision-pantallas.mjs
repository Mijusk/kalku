/**
 * Revisión de pantallas en muchos aparatos (pulido en móvil y tableta, dic 2026):
 * abre cada pantalla del juego directamente (con `window.kalkuGame`) en
 * móviles pequeños y grandes, en vertical y en horizontal, en tableta y en
 * ordenador; hace una captura de cada una y apunta lo que se ve mal (botones
 * fuera o tapados, texto cortado, scroll de lado, el dibujo demasiado pequeño).
 *
 *   npm run dev            # en otra terminal: el juego en http://localhost:5173
 *   npm run pantallas -w @kalku/game -- --aparatos iphone-se,ipad --vistas battle,world
 *
 * Opciones:
 *   --aparatos a,b    solo estos aparatos (por defecto todos; ver APARATOS)
 *   --vistas a,b      solo estas pantallas (por defecto todas; ver VISTAS)
 *   --salida DIR      por defecto revision-pantallas/, en la raíz (no se sube a GitHub)
 *   --url URL         por defecto http://localhost:5173/
 *
 * Deja <salida>/<aparato>/<vista>.png y <salida>/informe.md con los avisos.
 * Los avisos automáticos pueden ser falsos: se comprueban en la captura.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const url = args.url ?? 'http://localhost:5173/';
const out = args.salida ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'revision-pantallas');

/** El hueco que deja de verdad el navegador (sin barras) en cada aparato. */
const phone = (base, width, height) => ({ ...devices[base], viewport: { width, height } });
const APARATOS = {
  'iphone-se': phone('iPhone SE', 375, 553),
  'iphone-se-h': phone('iPhone SE landscape', 667, 323),
  // El más pequeño girado con las barras del navegador: se cortaba el teclado (23 dic).
  'mini-h': phone('iPhone SE landscape', 568, 256),
  iphone: phone('iPhone 13', 390, 664),
  'iphone-h': phone('iPhone 13 landscape', 750, 340),
  'iphone-max': phone('iPhone 15 Pro Max', 430, 740),
  'android-pequeno': phone('Galaxy S9+', 360, 640),
  pixel: { ...devices['Pixel 7'] },
  // Móvil Android alto (1080 × 2340, como el de Luis): en el navegador y como app instalada (22 dic).
  'android-alto': phone('Pixel 7', 412, 780),
  'android-alto-app': phone('Pixel 7', 412, 891),
  'pixel-h': { ...devices['Pixel 7 landscape'] },
  ipad: { ...devices['iPad (gen 7)'] },
  'ipad-h': { ...devices['iPad (gen 7) landscape'] },
  ordenador: { viewport: { width: 1366, height: 768 } },
  'ordenador-pequeno': { viewport: { width: 1024, height: 600 } },
};

/** Partida avanzada: las cuatro regiones terminadas, para poder abrir cualquier pantalla. */
const ADVANCED = {
  version: 1,
  locale: 'es',
  grade: 3,
  placementDone: true,
  nickname: 'Prueba',
  coins: 640,
  story: { region: 'lago-reparto', step: 999, count: 0, crystals: [] },
  at: 'pradera-uno',
};

const run = (fn, data) => async (page) => page.evaluate(fn, data);
const startScene = (key, data) =>
  run(
    ([k, d]) => {
      const game = window.kalkuGame;
      for (const s of game.scene.getScenes(true)) s.scene.stop();
      game.scene.start(k, d ?? undefined);
    },
    [key, data ?? null],
  );
/** Pulsa el primer botón visible cuyo texto (o etiqueta, si es solo un icono) contiene `text`. */
const tap = (text) =>
  run((t) => {
    const b = [...document.querySelectorAll('button')].find((e) => e.getClientRects().length && `${e.textContent ?? ''} ${e.getAttribute('aria-label') ?? ''}`.includes(t));
    b?.click();
    return Boolean(b);
  }, text);
/** Pasa los diálogos que salen solos al llegar (noticias del mapa, Uni…), como haría el niño. */
async function dismiss(page) {
  for (let i = 0; i < 8; i++) {
    const more = await page.evaluate(() => {
      const b = document.querySelector('.dialog-next');
      if (b instanceof HTMLElement && b.getClientRects().length) return b.click(), true;
      return false;
    });
    if (!more) return;
    await page.waitForTimeout(450);
  }
}
/** Abre el mapa y pasa los avisos de llegada. */
const openWorld = async (page) => {
  await startScene('world')(page);
  await page.waitForTimeout(1800);
  // Hasta que el mapa esté libre (sin diálogos ni avisos de llegada en curso).
  for (let i = 0; i < 20; i++) {
    await dismiss(page);
    const busy = await page.evaluate(() => {
      const w = window.kalkuGame.scene.getScene('world');
      return Boolean(w?.storyBusy || w?.encounterStarted);
    });
    if (!busy) break;
    await page.waitForTimeout(600);
  }
  await page.waitForTimeout(2500);
};
/** Abre el mapa y luego el botón de la mochila `item`. */
const fromBackpack = (item) => async (page) => {
  await openWorld(page);
  await tap('Mochila')(page);
  await page.waitForTimeout(500);
  await tap(item)(page);
};

/** Cada pantalla: con qué partida empieza y cómo se llega. */
const VISTAS = [
  { id: 'title', fresh: true },
  { id: 'title-adultos', fresh: true, go: tap('Familias y docentes') },
  { id: 'grade', fresh: true, go: startScene('grade') },
  { id: 'prologue', fresh: true, go: startScene('prologue'), wait: 2500 },
  { id: 'create', go: startScene('create', { fromSettings: true }) },
  { id: 'nickname', go: startScene('nickname') },
  { id: 'placement', go: startScene('placement'), wait: 2500 },
  { id: 'world-llegada', go: startScene('world'), wait: 2500 },
  { id: 'world', go: openWorld },
  { id: 'world-mochila', go: async (p) => (await openWorld(p), await tap('Mochila')(p)) },
  { id: 'world-bosque', save: { at: 'bosque-decenas' }, go: openWorld },
  { id: 'world-lago', save: { at: 'lago-reparto' }, go: openWorld },
  // Mapa gris del principio, camino del primer rescate: tarjeta con el dibujo y la flecha dorada (H07, H18, H19).
  { id: 'world-primer-rescate', save: { story: { region: 'pradera-uno', step: 3, count: 0, crystals: [] } }, go: openWorld },
  { id: 'artilugios', go: fromBackpack('Artilugios') },
  { id: 'misiones', go: fromBackpack('Misiones') },
  { id: 'mapa', go: fromBackpack('Mapa') },
  { id: 'armario', go: fromBackpack('Armario') },
  { id: 'casa-mia', go: fromBackpack('Mi casa'), wait: 3000 },
  { id: 'ajustes', go: async (p) => (await startScene('battle')(p), await p.waitForTimeout(3000), await tap('Ajustes')(p)) },
  { id: 'poderes', go: async (p) => (await startScene('collection')(p), await p.waitForTimeout(2000), await tap('Mis poderes')(p)) },
  { id: 'medallas', go: async (p) => (await startScene('collection')(p), await p.waitForTimeout(2000), await tap('Medallas')(p)) },
  { id: 'collection', go: startScene('collection'), wait: 2000 },
  { id: 'gemas', go: async (p) => (await startScene('collection')(p), await p.waitForTimeout(2000), await tap('Mis gemas')(p)) },
  { id: 'corro-reglas', go: startScene('corro'), wait: 1500 },
  { id: 'corro', go: async (p) => (await startScene('corro')(p), await p.waitForTimeout(1500), await tap('¡Entendido!')(p)) },
  { id: 'corro-gesto', go: async (p) => (await startScene('corro')(p), await p.waitForTimeout(1500), await tap('¡Entendido!')(p), await p.waitForTimeout(600), await tap('Jugar con Nora')(p)), wait: 1200 },
  { id: 'battle', go: startScene('battle'), wait: 3000 },
  {
    id: 'battle-ejercicio',
    go: async (p) => {
      await startScene('battle')(p);
      await p.waitForTimeout(3000);
      await p.evaluate(() => {
        const b = [...document.querySelectorAll('.spell-card, .spell, button')].find((e) => e.offsetParent && /Suma|Resta|Chispa|Cartas|Multipl|Divid/.test(e.textContent ?? ''));
        b?.click();
      });
    },
  },
  {
    // Con un número escrito: tiene que salir dentro de la cajita de la cuenta (16 dic).
    id: 'battle-escrito',
    go: async (p) => {
      await VISTAS.find((v) => v.id === 'battle-ejercicio').go(p);
      await p.waitForTimeout(1500);
      await p.evaluate(() => {
        const key = [...document.querySelectorAll('.keypad .key')].find((k) => k.textContent === '5');
        key?.click();
        key?.click();
      });
    },
  },
  {
    // Tras fallar: la pista y el globo de Uni no pueden tapar el teclado (H28, H41; 22 dic).
    id: 'battle-fallo',
    go: async (p) => {
      await VISTAS.find((v) => v.id === 'battle-ejercicio').go(p);
      await p.waitForTimeout(1500);
      const wrong = await p.evaluate(() => String(Number(window.kalkuRespuesta ?? 0) + 1));
      await p.keyboard.type(wrong);
      await p.keyboard.press('Enter');
      await p.waitForTimeout(1800);
    },
  },
  {
    // El primer fallo del primer combate: el globo de Uni sale en la escena y el teclado sigue a mano (H28, H41).
    id: 'battle-primer-fallo',
    go: async (p) => {
      await startScene('battle', { wandererId: -1, data: { creature: 'sumus-brote', skill: 'add-within-10', slot: 'current' }, story: { where: 'first' } })(p);
      for (let i = 0; i < 12; i += 1) {
        await p.waitForTimeout(800);
        if (await p.evaluate(() => Boolean(document.querySelector('#ui .keypad')))) break;
        await p.evaluate(() => {
          const next = document.querySelector('.dialog-next:not([hidden])');
          if (next) return next.click();
          document.querySelector('#ui .btn-spell:not([disabled])')?.click();
        });
      }
      // Elige un número que no es (con opciones) o lo escribe (con teclado).
      const typed = await p.evaluate(() => {
        const answer = Number(window.kalkuRespuesta ?? 0);
        const wrong = [...document.querySelectorAll('#ui button')].find((b) => b.getClientRects().length && /^\d+$/.test((b.textContent ?? '').trim()) && Number(b.textContent) !== answer && !b.closest('.keypad'));
        wrong?.click();
        return wrong ? '' : String(answer + 1);
      });
      if (typed) {
        await p.keyboard.type(typed);
        await p.keyboard.press('Enter');
      }
      await p.waitForTimeout(2200);
    },
  },
  { id: 'riddle', go: startScene('riddle'), wait: 2500 },
  { id: 'surprise', go: startScene('surprise'), wait: 2500 },
  { id: 'rest', go: startScene('rest'), wait: 2500 },
  { id: 'home', go: startScene('home'), wait: 2500 },
  { id: 'puzzle', go: startScene('puzzle', {}), wait: 2500 },
  { id: 'pick', go: startScene('pick', { kind: 'secret', id: 'secreto-pradera' }), wait: 2500 },
  { id: 'castle', go: startScene('castle', { castle: 'castillo-sumas' }), wait: 3000 },
  { id: 'tower', go: startScene('tower'), wait: 2500 },
  // El Desván de Tecla: la sala y el juego de hoy (las doce versiones, en `npm run desvan`).
  { id: 'desvan', go: startScene('attic'), wait: 2500 },
  { id: 'desvan-juego', go: async (p) => (await startScene('attic')(p), await p.waitForTimeout(1500), await tap('Jugar')(p)) },
  { id: 'pair', go: startScene('pair'), wait: 2500 },
  { id: 'classLogin', go: startScene('classLogin'), wait: 2000 },
];

const chosenDevices = args.aparatos ? args.aparatos.split(',') : Object.keys(APARATOS);
const chosenViews = args.vistas ? VISTAS.filter((v) => args.vistas.split(',').includes(v.id)) : VISTAS;

/** Lo que se ve mal en la pantalla, mirado desde dentro del navegador. */
async function audit(page) {
  return page.evaluate(() => {
    const issues = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const visible = (e) => {
      const r = e.getBoundingClientRect();
      const st = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
    };
    const label = (e) => (e.getAttribute('aria-label') || e.textContent || String(e.className)).trim().replace(/\s+/g, ' ').slice(0, 40);
    const scrollerOf = (e) => {
      let s = e.parentElement;
      while (s && !(s.scrollHeight > s.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
      return s;
    };
    if (document.documentElement.scrollWidth > vw + 2) issues.push(`Scroll de lado (${document.documentElement.scrollWidth}px en ${vw}px).`);
    const pageScrolls = document.scrollingElement.scrollHeight > vh + 2;
    if (pageScrolls) issues.push(`La página entera se desplaza (${document.scrollingElement.scrollHeight}px en ${vh}px).`);
    for (const b of [...document.querySelectorAll('button')].filter((x) => visible(x) && !x.closest('.dev-panel, .dev-toggle, [inert]') && label(x) !== 'DEV')) {
      const r = b.getBoundingClientRect();
      const reachable = Boolean(scrollerOf(b));
      if (!reachable && (r.left < -2 || r.top < -2 || r.right > vw + 2 || r.bottom > vh + 2)) issues.push(`Botón cortado o fuera: «${label(b)}».`);
      if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      if ((r.height < 44 || r.width < 44) && !b.classList.contains('key')) issues.push(`Botón pequeño (${Math.round(r.width)}×${Math.round(r.height)}): «${label(b)}».`);
      const top = document.elementFromPoint(Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), Math.min(vh - 1, Math.max(0, r.top + r.height / 2)));
      const modal = top?.closest('[role="dialog"], .dialog, .settings, .modal, .panel, .item-get, .level-up');
      if (top && !(modal && !modal.contains(b)) && top !== b && !b.contains(top) && !top.contains(b) && !top.closest('.dev-tools')) issues.push(`Botón tapado por «${label(top)}»: «${label(b)}».`);
    }
    for (const e of [...document.querySelectorAll('#ui *, body > div:not(#app) *')].filter(visible)) {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      // Lo escondido a propósito para el lector de pantalla no cuenta.
      if (e.getBoundingClientRect().width <= 2) continue;
      const st = getComputedStyle(e);
      if ((st.overflow === 'hidden' || st.textOverflow === 'ellipsis' || st.overflowX === 'hidden') && e.scrollWidth > e.clientWidth + 3) issues.push(`Texto cortado: «${label(e)}».`);
      if (parseFloat(st.fontSize) < 12 && e.textContent.trim().length > 3) issues.push(`Letra muy pequeña (${st.fontSize}): «${label(e)}».`);
      const r = e.getBoundingClientRect();
      if ((r.bottom > vh + 4 || r.right > vw + 4) && !scrollerOf(e)) issues.push(`Texto fuera de la pantalla: «${label(e)}».`);
    }
    const canvas = document.querySelector('#game canvas');
    const game = document.getElementById('game');
    if (canvas && game && game.getBoundingClientRect().height > 20) {
      const r = canvas.getBoundingClientRect();
      if (r.height < vh * 0.22 && r.height < 200) issues.push(`El dibujo se ve muy bajito (${Math.round(r.width)}×${Math.round(r.height)} px).`);
    }
    const scenes = window.kalkuGame ? window.kalkuGame.scene.getScenes(true).map((s) => s.scene.key) : [];
    return { issues: [...new Set(issues)], scenes };
  });
}

const browser = await chromium.launch();
const report = [];
for (const name of chosenDevices) {
  const opts = APARATOS[name];
  if (!opts) throw new Error(`Aparato desconocido: ${name}`);
  mkdirSync(join(out, name), { recursive: true });
  const context = await browser.newContext({ ...opts, locale: 'es-ES' });
  // Como en un móvil de verdad, hay voz en castellano y catalán: así sale el altavoz de
  // las cuentas (Chromium sin pantalla no trae voces y el altavoz no se veía; 16 dic).
  await context.addInitScript(() => {
    if (!('speechSynthesis' in window)) return;
    const voices = ['es-ES', 'ca-ES'].map((lang) => ({ lang, localService: true, name: lang, voiceURI: lang, default: false }));
    window.speechSynthesis.getVoices = () => voices;
    window.speechSynthesis.speak = () => undefined;
  });
  for (const view of chosenViews) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(url);
      await page.evaluate(
        ([save]) => {
          localStorage.clear();
          sessionStorage.clear();
          if (save) localStorage.setItem('kalku:progress', save);
          sessionStorage.setItem('kalku:gira-visto', '1');
        },
        [view.fresh ? null : JSON.stringify({ ...ADVANCED, ...(view.save ?? {}) })],
      );
      await page.goto(url);
      await page.addStyleTag({ content: '.dev-toggle, .dev-panel { display: none !important; }' });
      await page.waitForFunction(() => 'kalkuGame' in window, null, { timeout: 20000 });
      await page.waitForTimeout(1500);
      if (view.go) await view.go(page);
      await page.waitForTimeout(view.wait ?? 1500);
      const { issues, scenes } = await audit(page);
      await page.screenshot({ path: join(out, name, `${view.id}.png`) });
      report.push({ device: name, view: view.id, scenes, issues, errors });
    } catch (e) {
      report.push({ device: name, view: view.id, scenes: [], issues: [], errors: [`No se pudo abrir: ${e.message.split('\n')[0]}`] });
    }
    await page.close();
  }
  await context.close();
  process.stdout.write(`${name} hecho\n`);
}
await browser.close();

writeFileSync(join(out, 'informe.json'), JSON.stringify(report, null, 2));
const lines = ['# Revisión de pantallas', ''];
for (const v of chosenViews) {
  const rows = report.filter((r) => r.view === v.id && (r.issues.length || r.errors.length));
  if (!rows.length) continue;
  lines.push(`## ${v.id}`, '');
  for (const r of rows) lines.push(`- **${r.device}** (${r.scenes.join(', ')}): ${[...r.issues, ...r.errors.map((e) => `Error: ${e}`)].join(' · ')}`);
  lines.push('');
}
writeFileSync(join(out, 'informe.md'), lines.join('\n'));
console.log(`Hecho: ${join(out, 'informe.md')}`);
