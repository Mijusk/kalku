/**
 * Recorre el creador de personaje (debate del 14 dic 2026) en ordenador y
 * móvil y deja capturas: modelos con el personaje «borrado», cada pestaña,
 * el pañuelo, «¡Sorpréndeme!» y «¡Así soy yo!».
 *
 *   npm run dev            # en otra terminal
 *   npm run personaje -w @kalku/game -- /tmp/personaje
 */
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? '/tmp/cap/out'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [name, ctx] of [['ordenador', { viewport: { width: 1366, height: 768 } }], ['movil', devices['Pixel 7']]]) {
  const context = await browser.newContext({ ...ctx, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto('http://localhost:5173/');
  await page.waitForSelector('.btn-play', { timeout: 30000 });
  await page.evaluate(() => window.kalkuGame.scene.getScenes(true).forEach((s) => s.scene.stop()));
  await page.evaluate(() => window.kalkuGame.scene.start('create'));
  for (let i = 0; i < 6 && !(await page.locator('.create-panel').isVisible().catch(() => false)); i++) {
    await page.waitForTimeout(700);
    await page.locator('.dialog').first().click({ force: true }).catch(() => undefined);
  }
  await page.waitForSelector('.create-panel'); await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}-1-gris-modelos.png` });
  const tabs = ['body', 'hair', 'clothes', 'accessory'];
  for (const [i, t] of tabs.entries()) {
    await page.locator(`.create-tab[data-tab="${t}"]`).click();
    await page.locator('.create-option').nth(2 + i).click();
    if (t === 'hair' || t === 'clothes') await page.locator('.create-color').nth(3 + i).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${name}-${i + 2}-${t}.png` });
  }
  await page.locator('.create-tab[data-tab="hair"]').click();
  await page.locator('.create-option').nth(8).click(); // pañuelo
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${name}-6-panuelo.png` });
  await page.locator('.create-tab[data-tab="models"]').click();
  await page.locator('.create-surprise').click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${name}-7-sorpresa.png` });
  await page.locator('.create-done').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}-8-asi-soy-yo.png` });
  console.log(name, errs);
  await context.close();
}
await browser.close();
