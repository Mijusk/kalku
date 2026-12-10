/**
 * Auditoría de accesibilidad (issue #154): WCAG 2.1 AA con axe sobre las
 * pantallas en HTML de la web compilada (apps/game/dist).
 *
 *   npm run build && npm run a11y -w @kalku/game
 *
 * Falla si axe encuentra algún problema «serious» o «critical». El mundo en
 * canvas no se audita: lo que hay que leer o pulsar va siempre en HTML.
 */
import { preview } from 'vite';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const BLOCKING = new Set(['serious', 'critical']);

const server = await preview({ preview: { port: 4317, strictPort: true }, logLevel: 'error' });
const base = 'http://localhost:4317';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();

/** Abre un combate de prueba directamente (`?prueba` deja ver el juego). */
async function startBattle() {
  await page.goto(`${base}/?prueba`);
  await page.waitForFunction(() => 'kalkuGame' in window);
  await page.evaluate(() => {
    const game = /** @type {any} */ (window).kalkuGame;
    for (const s of game.scene.getScenes(true)) s.scene.stop();
    game.scene.start('battle');
  });
}

/** En el combate de prueba: una carta, dos fallos (999 nunca es la respuesta) y queda Uni o «Ver cómo se hace». */
async function stuckInBattle() {
  await startBattle();
  await page.locator('.btn-spell:not([class*="btn-face-shield"]):not(.btn-face-chain):not(.btn-rescue)').first().click({ force: true });
  await page.waitForSelector('.keypad');
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 3; k++) await page.locator('.keypad .key', { hasText: /^9$/ }).click({ force: true });
    await page.locator('.panel-help .btn-primary').click({ force: true });
  }
  await page.waitForSelector('.btn-uni');
}

/** Las pantallas que se auditan y cómo llegar a cada una. */
const screens = [
  { name: 'Título', go: () => page.goto(`${base}/?prueba`), ready: '.btn-play' },
  { name: 'Combate: elegir ataque', go: startBattle, ready: '.btn-spell' },
  {
    name: 'Combate: ejercicio y teclado',
    go: async () => {
      await startBattle();
      // La primera carta (lo que aprende) se escribe con el teclado; el Escudo se elige entre 3.
      await page.locator('.btn-spell:not([class*="btn-face-shield"]):not(.btn-face-chain):not(.btn-rescue)').first().click({ force: true });
    },
    ready: '.keypad',
  },
  { name: 'Combate: atascado (Uni o ver cómo se hace)', go: stuckInBattle, ready: '.btn-uni' },
  {
    name: 'Combate: Uni la hace contigo',
    go: async () => {
      await stuckInBattle();
      await page.locator('.btn-uni').click({ force: true });
    },
    ready: '.uni-box',
  },
  {
    name: 'Combate: ver cómo se hace',
    go: async () => {
      await stuckInBattle();
      await page.getByRole('button', { name: 'Ver cómo se hace' }).click({ force: true });
    },
    ready: '.uni-done',
  },
  {
    name: 'Álbum: sabias y sabios',
    go: async () => {
      await page.goto(`${base}/?prueba`);
      await page.waitForFunction(() => 'kalkuGame' in window);
      await page.evaluate(() => {
        // Casamayor ya conocida: se ve su ficha entera (cromo, lo que contó, fuente y truco).
        const raw = localStorage.getItem('kalku:progress');
        const saved = raw ? JSON.parse(raw) : {};
        localStorage.setItem('kalku:progress', JSON.stringify({ ...saved, scholars: ['casamayor'] }));
        const game = /** @type {any} */ (window).kalkuGame;
        for (const s of game.scene.getScenes(true)) s.scene.stop();
        game.scene.start('collection');
      });
      await page.getByRole('tab', { name: /Sabias y sabios/ }).click({ force: true });
      await page.locator('.album-slot[data-owned="true"]').first().click({ force: true });
    },
    ready: '.scholar-facts',
  },
  {
    name: 'Ajustes',
    go: async () => {
      await startBattle();
      await page.waitForSelector('.btn-spell');
      await page.getByRole('button', { name: 'Ajustes' }).click({ force: true });
    },
    ready: '.panel [role="dialog"], .settings, input[type="checkbox"], [role="switch"]',
  },
  {
    name: 'Zona de adultos',
    go: async () => {
      await page.goto(`${base}/?prueba`);
      await page.getByRole('button', { name: 'Familias y docentes' }).click({ force: true });
    },
    ready: '#ui button',
  },
  { name: 'Familias y docentes', go: () => page.goto(`${base}/docentes`), ready: 'main, body' },
  { name: 'Privacidad', go: () => page.goto(`${base}/privacidad`), ready: 'main, body' },
  { name: 'Baja del resumen', go: () => page.goto(`${base}/baja`), ready: 'main, body' },
  { name: 'Accesibilidad', go: () => page.goto(`${base}/accesibilidad`), ready: 'main, body' },
  { name: 'Pizarra', go: () => page.goto(`${base}/?pizarra`), ready: 'button' },
];

let failures = 0;
/** Pasa axe a la página tal como está y cuenta los problemas graves. */
async function audit(label) {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = result.violations.filter((v) => BLOCKING.has(v.impact ?? ''));
  console.log(`${bad.length ? '✗' : '✓'} ${label}`);
  for (const v of bad) {
    console.log(`   [${v.impact}] ${v.id}: ${v.help}`);
    for (const node of v.nodes.slice(0, 5)) console.log(`      ${node.target.join(' ')}`);
  }
  failures += bad.length;
}

for (const screen of screens) {
  await screen.go();
  await page.waitForSelector(screen.ready, { timeout: 15000 });
  await page.waitForTimeout(800);
  await audit(screen.name);
}
// Las páginas de texto, también en catalán (el idioma cambia textos y lang).
for (const path of ['/privacidad?lang=ca', '/accesibilidad?lang=ca', '/docentes?lang=ca']) {
  await page.goto(`${base}${path}`);
  await page.waitForTimeout(500);
  await audit(path);
}

await browser.close();
await new Promise((r) => server.httpServer.close(r));
if (failures > 0) {
  console.error(`\n${failures} problemas de accesibilidad graves.`);
  process.exit(1);
}
console.log('\nSin problemas graves de accesibilidad.');
