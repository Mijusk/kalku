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
    await page.locator('.keypad .key-ok').click({ force: true });
  }
  await page.waitForSelector('.btn-uni');
}

/** El Corro (arena): desde la sala, con las reglas ya leídas, se pulsa cada botón de `buttons`. */
async function startCorro(...buttons) {
  await page.goto(`${base}/?prueba`);
  await page.waitForFunction(() => 'kalkuGame' in window);
  await page.evaluate(() => {
    const game = /** @type {any} */ (window).kalkuGame;
    for (const s of game.scene.getScenes(true)) s.scene.stop();
    game.scene.start('corro');
  });
  for (const name of buttons) await page.getByRole('button', { name }).first().click({ force: true });
}

/** Las pantallas que se auditan y cómo llegar a cada una. */
const screens = [
  { name: 'Título', go: () => page.goto(`${base}/?prueba`), ready: '.btn-play' },
  { name: 'Corro: cómo se juega', go: () => startCorro(), ready: '.corro-panel' },
  { name: 'Corro: la sala', go: () => startCorro('¡Entendido!'), ready: ".corro-panel[data-state='corro-lobby']" },
  { name: 'Corro: elegir gesto', go: () => startCorro('¡Entendido!', 'Jugar con Nora'), ready: '.corro-pick' },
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
    // La manía de la criatura (#216): se fuerza que la anuncie y se toca su botón.
    name: 'Combate: la manía de la criatura',
    go: async () => {
      await startBattle();
      await page.waitForSelector('.btn-spell');
      await page.evaluate(() => {
        const s = /** @type {any} */ (window).kalkuGame.scene.getScene('battle');
        s.intent = { id: 'mania' };
        s.showActions();
      });
      await page.locator('[data-gesture="mania"]').click({ force: true });
    },
    ready: '.mania-ask',
  },
  {
    // El rescate exacto (#215): con poca vida, se construye la chispa justa con piedras.
    name: 'Combate: rescate exacto con piedras',
    go: async () => {
      await startBattle();
      await page.waitForSelector('.btn-spell');
      await page.evaluate(() => {
        const s = /** @type {any} */ (window).kalkuGame.scene.getScene('battle');
        s.enemy.hp = 1;
        s.showActions();
      });
      await page.locator('[data-gesture="rescue"]').click({ force: true });
      await page.locator('.spark-stone').first().click({ force: true });
    },
    ready: '.spark-stones',
  },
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
    name: 'Mis poderes',
    go: async () => {
      await page.goto(`${base}/?prueba`);
      await page.waitForFunction(() => 'kalkuGame' in window);
      await page.evaluate(() => {
        const game = /** @type {any} */ (window).kalkuGame;
        for (const s of game.scene.getScenes(true)) s.scene.stop();
        game.scene.start('collection');
      });
      await page.getByRole('button', { name: /Mis poderes/ }).click({ force: true });
    },
    ready: '.powers',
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
  // La escuela (#266, #268, #269): papeles para el aula y la escena de clase en la pizarra.
  { name: 'Papeles para el aula', go: () => page.goto(`${base}/papel`), ready: '.paper-card' },
  { name: 'Guardián en papel', go: () => page.goto(`${base}/papel?que=guardian&castillo=castillo-sumas&hoja=4821`), ready: '.exam-sheet' },
  { name: 'Carta a casa', go: () => page.goto(`${base}/papel?que=carta&castillo=torre-restas&copias=both`), ready: '.letter-sheet' },
  { name: 'Camino de clase', go: () => page.goto(`${base}/papel?que=camino&castillo=fortaleza-tablas`), ready: '.route-sheet' },
  { name: 'Pizarra: elegir la escena de clase', go: () => page.goto(`${base}/?pizarra&escena=castillo-sumas:2`), ready: '.pizarra-go' },
  {
    name: 'Pizarra: la escena de clase en grande',
    go: async () => {
      await page.goto(`${base}/?pizarra&escena=castillo-sumas:2`);
      await page.waitForSelector('.pizarra-go');
      await page.locator('.pizarra-go').click();
    },
    ready: '.class-scene-text',
  },
  // Al final: cambian la partida guardada (llaves del Castillo de las Sumas, 2 corazones y una derrota).
  { name: 'Castillo: salón del trono con el consejo de Uni', go: () => startCastle({ castle: 'castillo-sumas', won: false, smashTaken: true }), ready: '.castle-uni' },
  {
    name: 'Castillo: la sabia se presenta la primera vez',
    go: () => startCastle(undefined, false),
    ready: '.dialog',
  },
  { name: 'Castillo por dentro: se anda, con «Ir» y las cerraduras que cuentan', go: () => startCastle(), ready: '.castle-go-button' },
  {
    name: 'Castillo: el plano con las salas y el trono',
    go: async () => {
      await startCastle();
      await page.locator('.castle-map-button').click({ force: true });
    },
    ready: '.castle-plan',
  },
  {
    name: 'Castillo: el portero cura antes del Guardián',
    go: async () => {
      await startCastle();
      await page.locator('.castle-map-button').click({ force: true });
      await page.locator('.castle-throne').click({ force: true });
      await page.waitForSelector('.castle-panel:not([hidden]) .castle-smash');
      await page.locator('.castle-panel .btn-primary').first().click({ force: true });
    },
    ready: '.keypad',
  },
  { name: 'Desván de Tecla: la sala', go: () => startAttic(), ready: '.attic-today' },
  { name: 'Desván: El Número Fantasma, escribir', go: async () => (await startAttic({ game: 'ghost', twist: 'pair' }), await page.locator('.attic-main').click({ force: true })), ready: '.attic-boxes' },
  { name: 'Desván: El Camino Justo', go: () => startAttic({ game: 'path', twist: 'truffle' }), ready: '.attic-board' },
  { name: 'Desván: A Ojo, colocar', go: () => startAttic({ game: 'eye', twist: 'place' }), ready: '.attic-line' },
  { name: 'Desván: A Ojo, leer', go: () => startAttic({ game: 'eye', twist: 'read' }), ready: '.attic-keypad' },
  // Lo último: el aparato se acuerda de la partida de clase sin cuenta y ya no abre la de siempre.
  { name: 'Partida de clase: portada', go: () => page.goto(`${base}/?aula=3&prueba`), ready: '.btn-play' },
  {
    name: 'Partida de clase: borrar o salir',
    go: async () => {
      await page.goto(`${base}/?aula=3&prueba`);
      await page.getByRole('button', { name: 'Familias y docentes' }).click({ force: true });
      const [, a, b] = (await page.locator('.settings').innerText()).match(/(\d+) × (\d+)/) ?? [];
      await page.locator('.settings input').fill(String(Number(a) * Number(b)));
      await page.locator('.settings .btn-primary').click({ force: true });
      await page.locator('.choice-card').first().click({ force: true });
    },
    ready: '.settings .btn-danger',
  },
];

/** Abre el Desván de Tecla y, si se pide, una versión concreta en modo práctica. */
async function startAttic(pick) {
  await page.goto(`${base}/?prueba`);
  await page.waitForFunction(() => 'kalkuGame' in window);
  await page.evaluate(() => {
    const game = /** @type {any} */ (window).kalkuGame;
    for (const s of game.scene.getScenes(true)) s.scene.stop();
    game.scene.start('attic');
  });
  await page.waitForSelector('.attic-today');
  if (pick) await page.evaluate((p) => /** @type {any} */ (window).kalkuGame.scene.getScene('attic').startPlay(p, false), pick);
  // Tras cambiar de pantalla, el botón grande no hace caso durante 400 ms (doble toque).
  await page.waitForTimeout(500);
}

/**
 * Abre el Castillo de las Sumas con el trono abierto, 2 corazones y una derrota con Aina (`result`: lo que pasó al volver).
 * `met`: Casamayor ya conocida; si no, su retrato se presenta solo al entrar y tapa el castillo.
 */
async function startCastle(result, met = true) {
  await page.goto(`${base}/?prueba`);
  await page.evaluate((met) => {
    const keys = ['patio', 'galeria', 'biblioteca', 'puerta-que-habla'];
    localStorage.setItem('kalku:progress', JSON.stringify({ version: 1, locale: 'es', placementDone: true, hearts: 2, castles: { 'castillo-sumas': { keys, won: false, losses: 1 } }, scholars: met ? ['casamayor'] : [] }));
  }, met);
  await page.goto(`${base}/?prueba`);
  await page.waitForFunction(() => 'kalkuGame' in window);
  await page.evaluate((r) => {
    const game = /** @type {any} */ (window).kalkuGame;
    for (const s of game.scene.getScenes(true)) s.scene.stop();
    if (r) game.registry.set('castleResult', r);
    game.scene.start('castle', { castle: 'castillo-sumas' });
  }, result);
  await page.waitForSelector('.castle-hud-name');
  // Se anda por dentro: al volver con llaves, «Lo que llevas despertado» dura 2 s como mucho.
  if (!result) await page.waitForTimeout(2200);
}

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
for (const path of ['/privacidad?lang=ca', '/accesibilidad?lang=ca', '/docentes?lang=ca', '/papel?lang=ca', '/papel?que=guardian&castillo=torre-restas&hoja=1234&lang=ca', '/papel?que=carta&castillo=castillo-sumas&lang=ca', '/papel?que=camino&castillo=castillo-sumas&lang=ca']) {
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
