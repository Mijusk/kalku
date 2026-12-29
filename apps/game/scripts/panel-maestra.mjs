/**
 * El panel de la maestra con la sala en marcha: dos móviles y su panel. Un
 * aviso que llega, separar a dos, juntarlos, «¡Ojos a la pizarra!», cerrar con
 * un aviso sin mirar y lo que pasa cuando el panel se va. Al final, una clase
 * simulada de 30 para ver el panel lleno.
 *
 *   npm run dev -w @kalku/class-room     # en una terminal: la sala
 *   npm run dev                          # en otra: el juego
 *   node apps/game/scripts/panel-maestra.mjs --aparato ordenador --salida /tmp/panel-maestra
 *
 * Opciones: --aparato ordenador|iphone|ipad (el de la maestra), --idioma ca.
 */
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []));
const url = args.url ?? 'http://localhost:5173/';
const locale = args.idioma ?? 'es';
const kind = args.aparato ?? 'ordenador';
const out = args.salida ?? 'revision-pantallas/panel-maestra';
mkdirSync(out, { recursive: true });
const APARATOS = {
  ordenador: { viewport: { width: 1366, height: 768 } },
  iphone: { ...devices['iPhone 13'], viewport: { width: 390, height: 664 } },
  ipad: { ...devices['iPad (gen 7)'] },
};
const room = `ws://127.0.0.1:${args.sala ?? 8799}/sala/panel${Date.now()}`;
const problems = new Set();
const check = (ok, what) => {
  console.log(`${ok ? 'bien' : 'MAL '}  ${what}`);
  if (!ok) problems.add(what);
};
const eventually = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false);

const browser = await chromium.launch();
async function open(name, device, query) {
  const context = await browser.newContext(device);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => problems.add(`${name}: ${e.message}`));
  await page.addInitScript(
    ([lang, nick]) => {
      if (localStorage.getItem('kalku:progress')) return;
      localStorage.setItem('kalku:progress', JSON.stringify({ version: 1, locale: lang, grade: 4, band: 'older' }));
      localStorage.setItem('kalku:nickname', nick);
    },
    [locale, name],
  );
  await page.goto(`${url}?${query}&prueba`);
  return page;
}
const entry = `clase-viva=${encodeURIComponent(room)}&clave=local`;
const inMap = async (page) => {
  await page.waitForFunction(() => window.kalkuGame?.scene.isActive('world') && document.querySelector('.live-talk:not([hidden])'), undefined, { timeout: 30000 });
  for (let quiet = 0; quiet < 6; quiet++) {
    await page.waitForTimeout(200);
    const next = await page.$('.dialog-next');
    if (!next) continue;
    quiet = 0;
    await next.click({ timeout: 1000 }).catch(() => undefined);
  }
};
const matesOf = (page) => page.evaluate(() => [...window.kalkuGame.registry.get('live-class').mates.values()].map((m) => m.mate.nick));

const teacher = await open('Maestra', APARATOS[kind], `${entry}&maestra=panel`);
await teacher.waitForSelector('.room-doors button');
const [luna, rayo] = await Promise.all(['Luna', 'Rayo'].map((n) => open(n, APARATOS.iphone, entry)));
await Promise.all([inMap(luna), inMap(rayo)]);
const text = (page, css) => page.$eval(css, (e) => e.textContent).catch(() => '');
check(await eventually(teacher, () => document.querySelectorAll('.room-mate').length === 2), 'la maestra ve a los dos, y ella no sale en el mapa');
check((await matesOf(luna)).join() === 'Rayo', 'Luna solo ve a Rayo');

await luna.evaluate(() => {
  const live = window.kalkuGame.registry.get('live-class');
  live.tell([...live.mates.keys()][0]);
});
check(await eventually(teacher, () => document.querySelector('.room-private-button')?.dataset.unseen === 'true'), 'el aviso llega al panel');
const outside = await teacher.evaluate(() => [...document.querySelectorAll('.room-panel > :not(.room-mates)')].map((e) => e.innerText).join(' '));
check(!/Luna|Rayo/.test(outside), 'sin abrir «Solo para ti» no se lee de quién es');
await teacher.screenshot({ path: `${out}/${kind}-${locale}-1-aviso.png`, fullPage: true });

await teacher.click('[data-key="open"]');
check((await teacher.$('[data-key="see"]')) !== null, 'al cerrar con un aviso sin mirar, pregunta');
await teacher.screenshot({ path: `${out}/${kind}-${locale}-2-cerrar.png` });
await teacher.click('[data-key="see"]');
check(/Luna.*Rayo/.test(await text(teacher, '.room-notice-who')), 'dentro se lee quién avisa y de quién');
await teacher.screenshot({ path: `${out}/${kind}-${locale}-3-solo-para-ti.png`, fullPage: true });

await teacher.click('[data-key="split-1"]');
const see = (page, n) => page.waitForFunction((k) => window.kalkuGame.registry.get('live-class')?.mates.size === k, n, { timeout: 8000 }).then(() => true, () => false);
check((await Promise.all([see(luna, 0), see(rayo, 0)])).every(Boolean), 'al separarlos dejan de verse los dos');
await rayo.reload();
await inMap(rayo);
check(await see(rayo, 0), 'recargar no lo deshace');
await teacher.click('[data-key="seen-1"]');
check(await eventually(teacher, () => document.querySelector('.room-private-button')?.dataset.unseen === 'false'), '«Ya lo he mirado» quita la marca');
await teacher.screenshot({ path: `${out}/${kind}-${locale}-4-separados.png`, fullPage: true });
await teacher.click('[data-key^="join-"]');
check((await Promise.all([see(luna, 1), see(rayo, 1)])).every(Boolean), 'al juntarlos vuelven a verse');
await teacher.selectOption('[data-key="roomSplitA"]', 'Rayo');
await teacher.selectOption('[data-key="roomSplitB"]', 'Luna');
await teacher.click('[data-key="split"]');
check(await see(luna, 0), 'también se separan eligiéndolos de la lista');

await teacher.click('[data-key="freeze"]');
check(await eventually(luna, () => document.querySelector('.live-veil') !== null), '«¡Ojos a la pizarra!» tapa el juego');
await teacher.click('[data-key="freeze"]');
check(await eventually(luna, () => document.querySelector('.live-veil') === null), 'y lo destapa');
await teacher.click('[data-key="open"]');
check(await eventually(luna, () => !window.kalkuGame.registry.get('live-class').flags.open), 'cerrar el mapa lo cierra para todos');
await teacher.reload();
check(await eventually(teacher, () => document.querySelectorAll('.room-mate').length === 2), 'al recargar el panel, todo sigue igual');

const full = await open('Menta', APARATOS[kind], 'clase-viva=demo&maestra=panel');
await full.waitForSelector('.room-mate', { timeout: 30000 });
await full.waitForTimeout(6000);
await full.click('.room-private-button');
await full.waitForTimeout(300);
await full.screenshot({ path: `${out}/${kind}-${locale}-5-clase-entera.png`, fullPage: true });
const bad = await full.evaluate(() => {
  const list = [];
  const panel = document.querySelector('.room-panel');
  if (panel.scrollWidth > panel.clientWidth + 1) list.push('el panel se sale por un lado');
  for (const b of panel.querySelectorAll('button:not([hidden]), select, summary')) {
    const r = b.getBoundingClientRect();
    if (r.width > 0 && r.height < 47.5) list.push(`botón pequeño «${b.textContent}» ${Math.round(r.height)}`);
  }
  return list;
});
for (const b of bad) problems.add(b);
console.log(`avisos:\n  ${[...problems].join('\n  ') || 'ninguno'}`);
await browser.close();
process.exit(problems.size > 0 ? 1 : 0);
