/**
 * Rendimiento del mapa (acta del debate del mapa, apartado 5; issue #228):
 * con el procesador 4 veces más lento (como un móvil de gama baja), mide las
 * imágenes por segundo mientras el personaje anda por cada región y lo que
 * tarda el mapa en volver a estar listo (como al volver de un combate).
 *
 *   npm run dev            # en otra terminal: el juego en http://localhost:5173
 *   npm run rendimiento-mapa -w @kalku/game -- --segundos 12
 *
 * Opciones:
 *   --url URL          por defecto http://localhost:5173/
 *   --segundos N       cuánto rato anda en cada región (por defecto 10)
 *   --lento N          cuántas veces más lento va el procesador (por defecto 4)
 *   --regiones a,b     solo estas regiones (ids), por defecto las cuatro
 *   --vertical         con el móvil en vertical (390 × 844) en vez de en horizontal (#253)
 *
 * Falla (código 1) si la media de imágenes por segundo andando baja de 30.
 */
import { chromium } from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const url = args.url ?? 'http://localhost:5173/';
const seconds = Number(args.segundos ?? 10);
const slowdown = Number(args.lento ?? 4);
const regions = (args.regiones ?? 'pradera-uno,bosque-decenas,montes-tablas,lago-reparto').split(',');
const MIN_FPS = 30;
const viewport = 'vertical' in args ? { width: 390, height: 844 } : { width: 844, height: 390 };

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

const browser = await chromium.launch();
const rows = [];
for (const region of regions) {
  // Un móvil en horizontal (es donde más casillas se ven a la vez) o, con --vertical, en vertical.
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(url);
  await page.evaluate(([key, value]) => {
    localStorage.setItem(key, value);
    sessionStorage.setItem('kalku:gira-visto', '1');
  }, ['kalku:progress', save(region)]);
  await page.goto(url);
  await page.waitForFunction(() => 'kalkuGame' in window);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: slowdown });

  // Lo que tarda el mapa en estar listo: la primera vez y la segunda (como al volver de un combate).
  const ready = [];
  for (let i = 0; i < 3; i++) {
    ready.push(
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            const game = /** @type {any} */ (window).kalkuGame;
            for (const s of game.scene.getScenes(true)) s.scene.stop();
            const world = game.scene.getScene('world');
            const start = performance.now();
            world.events.once('create', () => resolve(performance.now() - start));
            game.scene.start('world');
          }),
      ),
    );
    await page.waitForTimeout(600);
  }
  // Se cierran los diálogos y los «¡Has conseguido…!» que salen al entrar (a los 1,4 s), hasta que el mapa queda libre.
  await page.waitForTimeout(2000);
  for (let k = 0; k < 40; k++) {
    const busy = await page.evaluate(() => /** @type {any} */ (window).kalkuGame.scene.getScene('world').storyBusy);
    const next = page.locator('.dialog-next');
    const item = page.locator('.item-get');
    if ((await next.count()) > 0 && (await next.first().isVisible())) await next.first().click();
    else if ((await item.count()) > 0) await item.first().dispatchEvent('pointerdown');
    else if (!busy) break;
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => document.querySelectorAll('.banner').forEach((n) => n.remove()));

  // Anda: toca lejos a un lado y a otro (va andando hasta allí) y apunta las imágenes por segundo.
  const { got: samples, walked } = await page.evaluate(
    async (ms) => {
      const game = /** @type {any} */ (window).kalkuGame;
      const world = game.scene.getScene('world');
      const got = [];
      const targets = [
        { x: world.region.width - 2, y: Math.floor(world.region.height / 2) },
        { x: 1, y: Math.floor(world.region.height / 3) },
        { x: Math.floor(world.region.width / 2), y: world.region.height - 2 },
        { x: Math.floor(world.region.width / 2), y: 1 },
      ];
      const start = performance.now();
      let frames = 0;
      let last = start;
      let t = 0;
      await new Promise((resolve) => {
        const tick = () => {
          frames++;
          const now = performance.now();
          if (now - last >= 500) {
            got.push((frames * 1000) / (now - last));
            frames = 0;
            last = now;
          }
          if (world.route.length === 0 && !world.moving) {
            const target = targets[t++ % targets.length];
            world.storyBusy = false;
            world.input.emit('pointerdown', { worldX: target.x * 16 + 8, worldY: target.y * 16 + 8 });
          }
          if (now - start < ms) requestAnimationFrame(tick);
          else resolve(undefined);
        };
        requestAnimationFrame(tick);
      });
      return { got, walked: world.steps };
    },
    seconds * 1000,
  );
  const sorted = [...samples].sort((a, b) => a - b);
  const avg = samples.reduce((a, b) => a + b, 0) / Math.max(1, samples.length);
  rows.push({
    region,
    'listo 1.ª (ms)': Math.round(ready[0]),
    'listo al volver (ms)': Math.round((ready[1] + ready[2]) / 2),
    'img/s media': Math.round(avg),
    'img/s peor 10 %': Math.round(sorted[Math.floor(sorted.length * 0.1)] ?? 0),
    'casillas andadas': walked,
  });
  await context.close();
}
await browser.close();
console.log(`Procesador ${slowdown}× más lento, móvil ${'vertical' in args ? 'en vertical' : 'en horizontal'} (${viewport.width} × ${viewport.height}), ${seconds} s andando por región:`);
console.table(rows);
if (rows.some((r) => r['img/s media'] < MIN_FPS)) {
  console.error(`Alguna región baja de ${MIN_FPS} imágenes por segundo.`);
  process.exit(1);
}
