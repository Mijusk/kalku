/**
 * Capturas del mapa de cada región (acta del debate del mapa, apartado 5):
 * la región entera a una casilla por cada 16 píxeles y lo que ve el niño en
 * el ordenador, en el móvil en horizontal y en el móvil en vertical, y la
 * pantalla de mapa en cada uno. Sirve
 * para comparar antes y después de cambiar el generador del mapa.
 *
 *   npm run dev            # en otra terminal: el juego en http://localhost:5173
 *   npm run capturas-mapa -w @kalku/game -- --salida /ruta/capturas --etiqueta despues
 *
 * Opciones:
 *   --salida DIR       carpeta de las capturas (por defecto capturas-mapa/, en la raíz)
 *   --etiqueta TEXTO   se añade al nombre de cada fichero (por ejemplo, antes o despues)
 *   --url URL          por defecto http://localhost:5173/
 *   --regiones a,b     solo estas regiones (ids), por defecto las cuatro
 *
 * Usa `window.kalkuGame`, que solo existe con `npm run dev` (o con `?prueba`).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const url = args.url ?? 'http://localhost:5173/';
const out = args.salida ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'capturas-mapa');
const label = args.etiqueta ? `-${args.etiqueta}` : '';
const regions = (args.regiones ?? 'pradera-uno,bosque-decenas,montes-tablas,lago-reparto').split(',');
mkdirSync(out, { recursive: true });

/** Aparatos: ordenador, móvil en horizontal y móvil en vertical. */
const VIEWS = [
  { name: 'ordenador', viewport: { width: 1280, height: 720 }, mobile: false },
  { name: 'movil-horizontal', viewport: { width: 844, height: 390 }, mobile: true },
  { name: 'movil', viewport: { width: 390, height: 844 }, mobile: true },
];

/** Partida con la historia de las cuatro regiones terminada: así se puede estar en cualquiera. */
function save(region) {
  return JSON.stringify({
    version: 1,
    locale: 'es',
    placementDone: true,
    nickname: 'Prueba',
    story: { region: 'lago-reparto', step: 999, count: 0, crystals: [] },
    at: region,
  });
}

/** Abre el mapa de la región y espera a que esté dibujado. */
async function openWorld(page, region) {
  await page.goto(url);
  await page.evaluate(([key, value]) => {
    localStorage.setItem(key, value);
    sessionStorage.setItem('kalku:gira-visto', '1');
  }, ['kalku:progress', save(region)]);
  await page.goto(url);
  await page.waitForFunction(() => 'kalkuGame' in window);
  await page.evaluate(() => {
    const game = /** @type {any} */ (window).kalkuGame;
    for (const s of game.scene.getScenes(true)) s.scene.stop();
    game.scene.start('world');
  });
  await page.waitForFunction(() => {
    const world = /** @type {any} */ (window).kalkuGame.scene.getScene('world');
    return world?.sys.isActive() && world.region !== undefined;
  });
  // Lo que se anuncia al entrar (artilugios nuevos) sale a los 1,4 s.
  await page.waitForTimeout(2000);
  await closeDialogs(page);
}

/**
 * Cierra lo que sale al entrar (diálogos de la historia y «¡Has conseguido…!»
 * de los objetos nuevos) hasta que el mapa deja de estar ocupado.
 */
async function closeDialogs(page) {
  for (let k = 0; k < 40; k++) {
    const busy = await page.evaluate(() => /** @type {any} */ (window).kalkuGame.scene.getScene('world').storyBusy);
    const next = page.locator('.dialog-next');
    const item = page.locator('.item-get');
    if ((await next.count()) > 0 && (await next.first().isVisible())) await next.first().click();
    else if ((await item.count()) > 0) await item.first().dispatchEvent('pointerdown');
    else if (!busy) return;
    await page.waitForTimeout(300);
  }
}

/** Pone al personaje junto al primer lugar de la región (el pueblo, el campamento…). */
async function standAtFirstPlace(page) {
  await page.evaluate(() => {
    const world = /** @type {any} */ (window).kalkuGame.scene.getScene('world');
    const place = world.region.places[0];
    const tile = { x: place.link.x, y: place.link.y + 1 };
    world.tile = tile;
    world.route = [];
    world.hero.setPosition(tile.x * 16 + 8, tile.y * 16 + 8);
  });
  await page.waitForTimeout(800);
}

const browser = await chromium.launch();
const problems = [];
for (const region of regions) {
  for (const view of VIEWS) {
    const context = await browser.newContext({ viewport: view.viewport, isMobile: view.mobile, hasTouch: view.mobile, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`${region} ${view.name}: ${e.message}`));
    await openWorld(page, region);
    await standAtFirstPlace(page);
    await page.screenshot({ path: join(out, `${region}-vista-${view.name}${label}.png`) });
    // La pantalla de mapa (#120, #232): la región en pequeño con los nombres de los barrios.
    await page.evaluate(() => {
      const world = /** @type {any} */ (window).kalkuGame.scene.getScene('world');
      void world.openMap();
    });
    await page.waitForSelector('.map-panel', { timeout: 5000 }).catch(() => problems.push(`${region} ${view.name}: no se abre la pantalla de mapa`));
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, `${region}-pantalla-mapa-${view.name}${label}.png`) });
    await context.close();
  }

  // La región entera: el juego del tamaño del mapa, la cámara quieta arriba a la izquierda y una foto del lienzo.
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${region} entero: ${e.message}`));
  await openWorld(page, region);
  await page.evaluate(() => {
    const game = /** @type {any} */ (window).kalkuGame;
    const world = game.scene.getScene('world');
    const width = world.region.width * 16;
    const height = world.region.height * 16;
    game.scale.setGameSize(width, height);
    const camera = world.cameras.main;
    camera.stopFollow();
    camera.setSize(width, height);
    camera.setZoom(1);
    camera.setScroll(0, 0);
  });
  await page.waitForTimeout(800);
  const png = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const game = /** @type {any} */ (window).kalkuGame;
        game.renderer.snapshot((image) => resolve(image.src));
      }),
  );
  writeFileSync(join(out, `${region}-mapa-entero${label}.png`), Buffer.from(String(png).split(',')[1] ?? '', 'base64'));
  await context.close();
  console.log(`✓ ${region}`);
}
await browser.close();
if (problems.length > 0) {
  console.error(`\nErrores en la página:\n${problems.join('\n')}`);
  process.exit(1);
}
