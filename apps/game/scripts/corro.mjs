/**
 * Juega duelos enteros del Corro por la interfaz (contra Nora y dos en un
 * aparato), con aciertos, fallos y ayudas de Uni, y comprueba que siempre se
 * llega al final. Guarda una captura de cada pantalla distinta.
 *
 *   npm run dev            # en otra terminal
 *   node apps/game/scripts/corro.mjs --aparato iphone --idioma ca --salida /tmp/corro
 *
 * Opciones: --velocidad 1 | 2 | 4 (por defecto 2), --quieto si (menos movimiento), --corto si (un duelo contra Nora en vez de tres).
 */
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []));
const url = args.url ?? 'http://localhost:5173/';
const out = args.salida ?? 'revision-pantallas/corro';
const locale = args.idioma ?? 'es';
const APARATOS = {
  iphone: { ...devices['iPhone 13'], viewport: { width: 390, height: 664 } },
  'iphone-se': { ...devices['iPhone SE'], viewport: { width: 375, height: 553 } },
  'iphone-h': { ...devices['iPhone 13 landscape'], viewport: { width: 750, height: 340 } },
  'mini-h': { ...devices['iPhone SE landscape'], viewport: { width: 568, height: 256 } },
  'android-alto': { ...devices['Pixel 7'], viewport: { width: 412, height: 891 } },
  ipad: { ...devices['iPad (gen 7)'] },
  'ipad-h': { ...devices['iPad (gen 7) landscape'] },
  ordenador: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
};
const names = (args.aparato ?? 'ordenador').split(',');

const browser = await chromium.launch();
let failed = 0;
for (const name of names) {
  const dir = `${out}/${name}-${locale}`;
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ ...APARATOS[name], reducedMotion: args.quieto ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load|net::/.test(m.text()) && errors.push(m.text()));
  await page.addInitScript((lang) => {
    if (localStorage.getItem('kalku:progress')) return;
    const progress = { version: 1, locale: lang, grade: 4, band: 'older', placementDone: true, nickname: 'Rayo', coins: 100, story: { region: 'lago-reparto', step: 999, count: 0, crystals: [] }, at: 'pradera-uno' };
    localStorage.setItem('kalku:progress', JSON.stringify(progress));
    localStorage.setItem('kalku:nickname', 'Rayo');
  }, locale);
  await page.goto(`${url}?corro&prueba&velocidad=${args.velocidad ?? 2}`);
  await page.waitForSelector('.corro-panel[data-state="corro-rules"]', { timeout: 30000 });
  await page.waitForTimeout(600);
  const shots = new Set();
  const problems = new Set();
  const shot = async (id) => {
    if (shots.has(id)) return;
    shots.add(id);
    await page.waitForTimeout(id.startsWith('corro-') ? 1100 : 350);
    await page.screenshot({ path: `${dir}/${String(shots.size).padStart(2, '0')}-${id}.png` });
    const bad = await page.evaluate(() => {
      const list = [];
      const panel = document.querySelector('#ui .panel');
      if (!panel) return list;
      if (panel.scrollHeight > panel.clientHeight + 2) list.push(`el panel se desplaza ${panel.scrollHeight - panel.clientHeight}px`);
      for (const b of panel.querySelectorAll('button')) {
        const r = b.getBoundingClientRect();
        if (r.width < 47.5 || r.height < 47.5) list.push(`botón pequeño «${b.textContent}» ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1) list.push(`botón fuera «${b.textContent}»`);
        if (b.scrollWidth > b.clientWidth + 1) list.push(`texto que no cabe «${b.textContent}»`);
      }
      return list;
    });
    for (const b of bad) problems.add(`${id}: ${b}`);
  };
  let sums = 0;
  /** Hace lo que toque en la pantalla de ahora. Devuelve el estado. */
  const step = async (mode) => {
    const state = await page.evaluate(() => document.querySelector('#ui .corro-panel')?.dataset.state ?? '');
    if (state === 'exercise') {
      const uni = await page.evaluate(() => Boolean(document.querySelector('#ui .uni-box')));
      await shot(uni ? 'uni' : `cuenta-${mode}`);
      sums += 1;
      const answer = await page.evaluate(() => window.kalkuRespuesta);
      const choice = await page.$('.btn-chance');
      const miss = !uni && sums % 7 < 2;
      if (choice) await page.click(`.btn-chance[data-value="${miss ? (answer % 3) + 1 : answer}"]`);
      else {
        for (const d of String(miss ? answer + 1 : answer)) await page.keyboard.press(d);
        await page.keyboard.press('Enter');
      }
    } else if (state === 'stuck') {
      await shot('atasco');
      await page.click(sums % 2 ? '.panel .btn-uni' : '.panel .btn-small');
    } else if (state === 'how') {
      await shot('como');
      await page.click('.panel .btn-primary');
    } else if (state === 'corro-pass') {
      await shot('pasar');
      await page.click('.corro-pass');
    } else if (state === 'corro-choose') {
      const last = await page.$('.corro-last');
      await shot(last ? `elegir-ultima-${mode}` : `elegir-${mode}`);
      if (await page.$('.corro-lens-use')) {
        await shot('lupa');
        await page.click('.corro-lens-use');
        await shot('lupa-usada');
      }
      const picks = await page.$$('.corro-pick:not(:disabled)');
      await picks[sums % picks.length].click();
    } else if (state === 'corro-reveal-state') {
      await shot(`corro-reveal-${mode}`);
      await page.click('.corro-next');
    } else await page.waitForTimeout(100);
    return state;
  };
  const only = args.corto;
  const until = async (state, mode) => {
    const start = Date.now();
    while (Date.now() - start < 60000) if ((await step(mode)) === state) return true;
    problems.add(`no se llega a ${state} (${mode})`);
    failed += 1;
    return false;
  };
  const results = [];
  try {
    await shot('reglas');
    await page.click('.corro-rules-ok');
    await shot('entrada');
    await page.click('.corro-train');
    await until('corro-ask', 'entreno');
    await shot('corro-lupa-ganada');
    await page.click('.panel .btn-primary');
    for (let n = 0; n < (only ? 1 : 3); n++) {
      if (!(await until('corro-end', 'nora'))) break;
      await shot(`corro-end-nora-${n}`);
      results.push(await page.textContent('.corro-end-title'));
      if (!only && (await page.$('.corro-rematch'))) await page.click('.corro-rematch');
    }
    await page.click('.panel > .btn-small');
    await shot('entrada-sin-duelos');
    await page.click('.corro-pair');
    await page.click('.pair-guest');
    await page.click('.pair-grade >> nth=5');
    await page.waitForSelector('.corro-panel');
    await until('corro-end', 'dos');
    await shot('corro-end-dos');
    results.push(await page.textContent('.corro-end-title'));
  } catch (e) {
    failed += 1;
    problems.add(`se ha parado: ${String(e).split('\n')[0]}`);
    await page.screenshot({ path: `${dir}/parado.png` });
  }
  const saved = await page.evaluate(() => localStorage.getItem('kalku:corro'));
  console.log(`${name} ${locale}: ${results.join(' | ')}\n  guardado ${saved}\n  avisos:\n    ${[...problems].join('\n    ') || 'ninguno'}\n  errores: ${errors.join('; ') || 'ninguno'}`);
  if (errors.length > 0) failed += 1;
  await context.close();
}
await browser.close();
process.exit(failed > 0 ? 1 : 0);
