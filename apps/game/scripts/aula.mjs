/**
 * Comprueba en un navegador de verdad que la partida de clase sin cuenta
 * (`?aula=3`, `src/aula.ts`) no manda nada fuera. Compila el juego con un
 * servidor inventado (`.invalid` no existe nunca), juega el principio y apunta
 * todo lo que intente salir de la propia web. Sin el enlace, el mismo camino sí
 * lo intenta: si no, la prueba no probaría nada.
 *
 *   npm run aula -w @kalku/game -- /tmp/aula                   # con chromium
 *   npm run aula -w @kalku/game -- /tmp/aula firefox webkit    # webkit es el de Safari y el iPad
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { build, preview } from 'vite';

process.env.VITE_SUPABASE_URL = 'https://servidor-de-prueba.invalid';
process.env.VITE_SUPABASE_ANON_KEY = 'clave-de-prueba';
const out = process.argv[2] ?? join(tmpdir(), 'kalku-aula');
const browsers = process.argv.length > 3 ? process.argv.slice(3) : ['chromium'];
mkdirSync(out, { recursive: true });
const dist = mkdtempSync(join(tmpdir(), 'kalku-aula-web-'));
await build({ logLevel: 'error', build: { outDir: dist, emptyOutDir: true } });
const server = await preview({ build: { outDir: dist }, preview: { port: 5221, strictPort: true }, logLevel: 'error' });
const base = 'http://localhost:5221';
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'bien' : 'MAL '}  ${what}`);
  if (!ok) failures.push(what);
};

/** Más que la espera de la subida (1,5 s, `createPusher`): si algo fuera a salir, ya lo habría intentado. */
const SETTLE_MS = 2500;

/** Un aparato nuevo. `outside` junta lo que intenta salir de la propia web; nada llega a salir. */
async function device(browser, viewport = { width: 360, height: 740 }) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const outside = [];
  context.on('request', (r) => {
    if (/^(https?|wss?):/.test(r.url()) && !r.url().startsWith(base)) outside.push(`${r.method()} ${r.url()}`);
  });
  await context.route((url) => url.origin !== base, (route) => route.abort());
  context.setDefaultTimeout(10_000);
  const page = await context.newPage();
  context.on('weberror', (e) => check(false, `error en la página: ${e.error()}`));
  /** Lo que hay de verdad en el aparato, sin el cajón de la partida de clase por medio. */
  const stored = async () => Object.fromEntries(((await context.storageState()).origins[0]?.localStorage ?? []).map((i) => [i.name, i.value]));
  return { context, page, outside, stored };
}

const title = (page) => page.waitForSelector('.btn-play');
/** El botón de jugar late: no se espera a que se quede quieto. */
const start = (page) => page.locator('.btn-play').click({ force: true });
/** Las pantallas nuevas no hacen caso al primer toque (`tapGuard.ts`): se insiste, como haría un niño. */
async function untilGone(target) {
  await target.waitFor();
  for (let i = 0; i < 20 && (await target.count()) > 0; i++) {
    await target.click({ force: true, timeout: 500 }).catch(() => undefined);
    await target.page().waitForTimeout(200);
  }
}
const inScene = (page, key) => page.waitForFunction((k) => window.kalkuGame?.scene.isActive(k), key);

/** Empieza de cero y salta el prólogo y el personaje (no tienen nada que ver con el guardado), hasta el mapa. */
async function play(page, path) {
  await page.goto(`${base}/${path}`);
  await title(page);
  await start(page);
  const grid = page.locator('.grade-grid');
  await grid.waitFor();
  const askedGrade = (await page.locator('.read-grid').count()) === 0;
  if (askedGrade) await untilGone(page.locator('.btn-grade:not(.btn-read-choice)').nth(3));
  await untilGone(page.locator('.btn-read-choice').last());
  await inScene(page, 'prologue');
  const grade = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('kalku:progress'));
    localStorage.setItem('kalku:progress', JSON.stringify({ ...p, story: undefined, placementDone: true, coins: 7 }));
    return p.grade;
  });
  await page.reload();
  await title(page);
  await start(page);
  await page.waitForFunction(() => document.querySelector('.nickname-input') || window.kalkuGame.scene.isActive('world'));
  const askedNickname = (await page.locator('.nickname-input').count()) > 0;
  if (askedNickname) {
    await page.locator('.settings .row .btn').first().click();
    await page.locator('.settings .btn-primary').click();
  }
  await inScene(page, 'world');
  await page.waitForTimeout(SETTLE_MS);
  return { grade, askedGrade, askedNickname };
}

/** Pasa la cuenta de la zona de adultos. */
async function adults(page) {
  await page.locator('.title-footer .btn').last().click();
  const sum = (await page.locator('.settings').innerText()).match(/(\d+)\s*×\s*(\d+)/);
  await page.locator('.settings input').fill(String(Number(sum[1]) * Number(sum[2])));
  await page.locator('.settings .btn-primary').click();
  await page.locator('.choice-card').first().waitFor();
}

const coins = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('kalku:progress') ?? '{}').coins ?? 0);

/** Con el enlace: directo a 3.º, no sale nada, el aparato se acuerda y un adulto puede borrar o salir. */
async function classDevice(browser, tag) {
  const { context, page: first, outside } = await device(browser);
  const got = await play(first, '?aula=3&prueba');
  check(got.grade === 3 && !got.askedGrade && !got.askedNickname, `${tag}: con el enlace entra en 3.º sin preguntar curso ni apodo`);
  check(outside.length === 0, `${tag}: con el enlace no sale nada (${outside.length})`);
  await first.screenshot({ path: `${out}/${tag}-mapa.png` });
  const leaked = await first.evaluate(() => fetch('https://servidor-de-prueba.invalid/').then(() => 'sale', (e) => String(e)));
  check(outside.length === 0 && leaked !== 'sale', `${tag}: aunque algo lo intentara, el navegador lo corta`);

  // Otro día, en otra pestaña y sin el enlace (la app instalada abre la raíz).
  const page = await context.newPage();
  await first.close();
  await page.goto(`${base}/`);
  await title(page);
  check(page.url().endsWith('?aula=3') && (await page.locator('link[rel="manifest"]').count()) === 0, `${tag}: la dirección vuelve a llevar el enlace y no ofrece la app`);
  const text = await page.locator('.title-actions').innerText();
  check((await coins(page)) === 7 && text.includes('solo en este aparato'), `${tag}: sin el enlace, el aparato sigue en la partida de clase`);
  await page.waitForTimeout(SETTLE_MS);
  check(outside.length === 0, `${tag}: y sigue sin salir nada`);

  await adults(page);
  await page.screenshot({ path: `${out}/${tag}-adultos.png` });
  await page.locator('.choice-card').first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${tag}-adultos-clase.png` });
  await page.locator('.settings .btn-danger').click();
  await Promise.all([page.waitForEvent('load'), page.locator('.settings .btn-danger').click()]);
  await title(page);
  check((await coins(page)) === 0, `${tag}: borrar deja la partida de clase a cero`);
  await adults(page);
  await page.locator('.choice-card').first().click();
  await Promise.all([page.waitForEvent('load'), page.locator('.settings .btn:not(.btn-danger)').first().click()]);
  await title(page);
  check((await page.locator('.title-actions .btn').count()) === 2, `${tag}: al salir vuelve la portada de siempre, con «Entro con mi clase»`);
  await context.close();
}

/** Sin el enlace, el mismo camino sí abre una cuenta; y con él, la partida de casa no se ve ni se toca. */
async function homeDevice(browser, tag) {
  const { context, page, outside, stored } = await device(browser);
  const got = await play(page, '?prueba');
  check(got.askedGrade && got.askedNickname, `${tag}: sin el enlace se pregunta curso y apodo, como siempre`);
  check(outside.some((r) => r.includes('/auth/')), `${tag}: sin el enlace sí se intenta abrir la cuenta (${outside.length})`);
  const before = await stored();
  outside.length = 0;
  await page.goto(`${base}/?aula=3&prueba`);
  await title(page);
  check((await coins(page)) === 0, `${tag}: en un aparato con partida de casa, la de clase empieza aparte`);
  await page.waitForTimeout(SETTLE_MS);
  check(outside.length === 0, `${tag}: y con el enlace no sale nada, aunque hubiera cuenta`);
  // «Volver» desde la privacidad (Ajustes o zona de adultos) abre «/»: en esta pestaña sigue siendo la clase.
  await adults(page);
  await page.locator('.choice-card.choice-grey').click();
  await page.waitForURL(/privacidad/);
  await page.locator('a[href="/"]').first().click();
  await title(page);
  await page.waitForTimeout(SETTLE_MS);
  check((await coins(page)) === 0 && outside.length === 0, `${tag}: volver a la portada no lleva a la partida de casa (${outside.length})`);
  const after = await stored();
  check(Object.keys(before).length > 0 && Object.entries(before).every(([k, v]) => after[k] === v), `${tag}: la partida de casa queda igual`);
  const later = await context.newPage();
  await later.goto(`${base}/`);
  await title(later);
  check((await coins(later)) === 7, `${tag}: y otro día, sin el enlace, vuelve la de casa`);
  await context.close();
}

/** La portada de clase, en los dos idiomas y en cada pantalla: todo cabe. */
async function covers(browser, tag) {
  const sizes = { 'movil-estrecho': [320, 568], movil: [360, 740], 'movil-girado': [740, 360], tableta: [1024, 768] };
  for (const [name, [width, height]] of Object.entries(sizes)) {
    const { context, page } = await device(browser, { width, height });
    await page.goto(`${base}/?aula=3`);
    await title(page);
    for (const locale of ['es', 'ca']) {
      if (locale === 'ca') await page.locator('.title-footer .btn').first().click();
      await page.waitForTimeout(500);
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll('.title-content *')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight;
          })
          .map((e) => e.className),
      );
      check(cut.length === 0, `${tag}: portada en ${name} (${locale}): cabe ${cut.join(', ')}`);
      await page.screenshot({ path: `${out}/${tag}-portada-${name}-${locale}.png` });
    }
    await context.close();
  }
}

await Promise.all(
  browsers.map(async (name) => {
    const browser = await playwright[name].launch();
    // Aparatos distintos, sin nada en común: a la vez.
    for (const r of await Promise.allSettled([classDevice(browser, name), homeDevice(browser, name), covers(browser, name)])) {
      if (r.status === 'rejected') check(false, `${name}: ${r.reason}`);
    }
    await browser.close();
  }),
);
await server.close();
rmSync(dist, { recursive: true, force: true });
console.log(failures.length ? `\n${failures.length} cosas mal` : `\nTodo bien. Capturas en ${out}`);
process.exit(failures.length ? 1 : 0);
