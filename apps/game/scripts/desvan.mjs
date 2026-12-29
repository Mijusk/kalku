/**
 * Juega solo al Desván de Tecla: las doce versiones de los tres minijuegos, cada
 * una con un intento entero (a veces falla, a propósito), y guarda capturas.
 * Las jugadas buenas las apunta `src/testHook.ts` en `window.kalkuDesvan`
 * (solo con `npm run dev`).
 *
 *   npm run dev            # en otra terminal: el juego en http://localhost:5173
 *   npm run desvan -w @kalku/game -- --aparatos iphone,ipad,ordenador --idioma ca
 *
 * Opciones: --aparatos a,b · --idioma es|ca · --curso 0–6 · --dias 0,1,2 (cuáles
 * de las doce versiones) · --letra grande · --salida DIR · --url URL
 *
 * Deja <salida>/<aparato>-<idioma>-c<curso>/<día>-<juego>-<momento>.png y avisa
 * si algo no cabe, si un botón es pequeño o si la página da un error.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const url = args.url ?? 'http://localhost:5173/';
const out = args.salida ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'revision-pantallas', 'desvan');
const locale = args.idioma ?? 'es';
const grade = Number(args.curso ?? 3);
const days = (args.dias ?? '0,1,2,3,4,5,6,7,8,9,10,11').split(',').map(Number);

const phone = (base, width, height) => ({ ...devices[base], viewport: { width, height } });
const APARATOS = {
  'iphone-se': phone('iPhone SE', 375, 553),
  'iphone-se-h': phone('iPhone SE landscape', 667, 323),
  iphone: phone('iPhone 13', 390, 664),
  'iphone-h': phone('iPhone 13 landscape', 750, 340),
  'android-pequeno': phone('Galaxy S9+', 360, 640),
  'android-alto': phone('Pixel 7', 412, 780),
  ipad: { ...devices['iPad (gen 7)'] },
  'ipad-h': { ...devices['iPad (gen 7) landscape'] },
  ordenador: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 },
  chromebook: { viewport: { width: 1366, height: 640 } },
};
const wanted = (args.aparatos ?? 'iphone').split(',');

const save = {
  version: 1,
  locale,
  grade,
  band: grade <= 2 ? 'young' : 'older',
  placementDone: true,
  nickname: 'Prueba',
  collection: [],
  story: { region: 'lago-reparto', step: 999, count: 0, crystals: [] },
  at: 'pradera-uno',
};

const warnings = [];
const browser = await chromium.launch();
for (const name of wanted) {
  const context = await browser.newContext(APARATOS[name]);
  await context.addInitScript(
    ([progress, letra]) => {
      if (localStorage.getItem('kalku:progress')) return;
      localStorage.setItem('kalku:progress', JSON.stringify({ ...progress, ...(letra === 'grande' ? { settings: { textSize: 'large' } } : {}) }));
    },
    [save, args.letra ?? ''],
  );
  // Chromium sin pantalla no trae voces: se fingen para que se vea el altavoz.
  await context.addInitScript(() => {
    if (!('speechSynthesis' in window)) return;
    const voices = ['es-ES', 'ca-ES'].map((lang) => ({ lang, localService: true, name: lang, voiceURI: lang, default: false }));
    window.speechSynthesis.getVoices = () => voices;
    window.speechSynthesis.speak = () => undefined;
    window.SpeechSynthesisUtterance = class {};
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => warnings.push(`${name}: error de la página: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::/.test(m.text()) && warnings.push(`${name}: ${m.text()}`));
  const dir = join(out, `${name}-${locale}-c${grade}${args.letra ? '-grande' : ''}`);
  mkdirSync(dir, { recursive: true });

  /** Captura y mira que el panel quepa entero y que los botones sean grandes. */
  const shot = async (id) => {
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(dir, `${id}.png`) });
    const bad = await page.evaluate(() => {
      const list = [];
      const panel = document.querySelector('.attic-panel');
      if (!panel) return ['no está el panel del desván'];
      if (document.documentElement.scrollWidth > window.innerWidth + 1) list.push('la página se desplaza de lado');
      const box = panel.getBoundingClientRect();
      if (panel.scrollWidth > panel.clientWidth + 1) list.push(`el panel se sale de lado ${panel.scrollWidth - panel.clientWidth} px`);
      const hidden = Math.max(panel.scrollHeight - panel.clientHeight, box.bottom - window.innerHeight, (document.querySelector('#ui')?.scrollHeight ?? 0) - window.innerHeight);
      if (panel.dataset.view !== 'lobby' && hidden > 2) list.push(`hay que bajar ${Math.round(hidden)} px`);
      for (const b of panel.querySelectorAll('button, summary')) {
        const r = b.getBoundingClientRect();
        if (r.width && (r.width < 47.5 || r.height < 47.5)) list.push(`botón pequeño (${Math.round(r.width)}×${Math.round(r.height)}): ${b.textContent || b.getAttribute('aria-label')}`);
      }
      const sign = document.querySelector('.attic-sign')?.getBoundingClientRect();
      const game = document.querySelector('#game')?.getBoundingClientRect();
      if (sign && game && (sign.left < game.left - 1 || sign.right > game.right + 1 || sign.top < game.top - 1)) list.push('el cartel del fantasma se corta');
      if (game && game.height < 90) list.push(`el dibujo queda en ${Math.round(game.height)} px de alto`);
      return list;
    });
    for (const b of new Set(bad)) warnings.push(`${name} · ${id}: ${b}`);
  };
  const hint = () => page.evaluate(() => window.kalkuDesvan);
  const click = (selector) => page.locator(selector).first().click({ force: true });
  const typeKeys = async (text) => {
    for (const d of text) await page.locator('.attic-panel .key', { hasText: new RegExp(`^${d}$`) }).click({ force: true });
    await click('.attic-panel .key-ok');
  };
  const other = (text) => [...text].map((d) => String((Number(d) + 1) % 10)).join('');

  /** Un tablero: arrastra el dedo por el camino (o por medio, para fallar). */
  const drag = async (path) => {
    const cells = await page.locator('.attic-cell').evaluateAll((all) => all.map((c) => c.getBoundingClientRect()).map((r) => [r.x + r.width / 2, r.y + r.height / 2]));
    await page.mouse.move(...cells[path[0]]);
    await page.mouse.down();
    for (const cell of path.slice(1)) await page.mouse.move(...cells[cell], { steps: 3 });
    await page.mouse.up();
  };

  for (const n of days) {
    await page.goto(url);
    await page.evaluate((d) => localStorage.setItem('kalku:dev-desvan', String(d)), n);
    await page.goto(`${url}?desvan`);
    await page.waitForSelector('.attic-panel[data-view="lobby"]', { timeout: 20000 });
    // El botón DEV no sale en las capturas (en la web publicada no existe).
    await page.addStyleTag({ content: '.dev-toggle { display: none; }' });
    await page.waitForTimeout(1700);
    const id = String(n).padStart(2, '0');
    await shot(`${id}-0-sala`);
    await click('.attic-today .attic-main');
    let last = '';
    for (let step = 0; step < 40; step++) {
      // Tras cambiar de pantalla, el botón grande no hace caso durante 400 ms.
      await page.waitForTimeout(430);
      if (await page.locator('.attic-panel[data-view="result"]').count()) break;
      const h = await hint();
      if (!h) {
        // Respuesta corregida: «Siguiente».
        if (step < 12) await shot(`${id}-${last}-corregido`);
        await click('.attic-panel .attic-main');
        continue;
      }
      last = h.game;
      if (h.game === 'ghost') {
        if (h.phase === 'look') {
          await shot(`${id}-ghost-mirar${step}`);
          await click('.attic-panel .attic-main');
        } else {
          if (step < 4) await shot(`${id}-ghost-escribir`);
          // Falla el primer vistazo del tercer fantasma.
          await typeKeys(step === 7 ? other(h.answer) : h.answer);
        }
      } else if (h.game === 'path') {
        if (step === 0) {
          await shot(`${id}-path-tablero`);
          await drag(h.path.slice(0, 2));
          await click('.attic-panel .attic-main');
          await shot(`${id}-path-falta`);
          await page.locator('.attic-hint').click();
          await shot(`${id}-path-pista`);
          await page.locator('.attic-actions .btn', { hasText: /Borrar|Esborrar/ }).click({ force: true });
        }
        await drag(h.path);
        await click('.attic-panel .attic-main');
        await shot(`${id}-path-justo${step}`);
        // Si hay uno más largo, se queda con este.
        const keep = page.locator('.attic-actions .btn', { hasText: /Me quedo|Em quedo/ });
        await (await keep.count() ? keep.first() : page.locator('.attic-panel .attic-main')).click({ force: true });
      } else {
        const aim = async (at) => {
          if (h.read) {
            const to = await page.locator('.attic-tick.is-end').last().innerText();
            await typeKeys(String(Math.max(0, Math.round((at - h.at) * Number(to.replace(/\./g, '')) + h.answer))));
            return;
          }
          const box = await page.locator('.attic-track').boundingBox();
          await page.mouse.click(box.x + box.width * at, box.y + 4);
          await click('.attic-panel .attic-main');
        };
        if (step === 0) {
          await shot(`${id}-eye-recta`);
          await aim(h.at > 0.5 ? h.at - 0.35 : h.at + 0.35);
          await shot(`${id}-eye-ayuda`);
          await aim(h.at);
        } else await aim(Math.min(1, h.at + 0.05));
      }
    }
    if (!(await page.locator('.attic-panel[data-view="result"]').count())) warnings.push(`${name} · ${id}: el intento no ha llegado al final`);
    await shot(`${id}-9-final`);
    process.stdout.write(`${name} ${id} ${last}: ${await page.locator('.attic-score').innerText().catch(() => '—')}\n`);
  }
  await context.close();
}
await browser.close();
console.log(warnings.length ? `\nAvisos:\n- ${[...new Set(warnings)].join('\n- ')}` : '\nSin avisos.');
console.log(`Capturas en ${out}`);
process.exit(warnings.some((w) => /error|no ha llegado/.test(w)) ? 1 : 0);
