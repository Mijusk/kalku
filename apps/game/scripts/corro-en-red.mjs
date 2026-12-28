/**
 * Duelos del Corro entre aparatos de verdad (cada uno, un navegador aparte)
 * con la sala en marcha: un duelo entero, la Lupa, la revancha, un corte en
 * mitad de la cuenta, recargar, salir a medias y la maestra cerrando el mapa.
 * Entre cada móvil y la sala hay un cable de mentira que se puede cortar.
 *
 *   npm run dev -w @kalku/class-room     # en una terminal: la sala
 *   npm run dev                          # en otra: el juego
 *   node apps/game/scripts/corro-en-red.mjs --aparatos iphone,android-alto,iphone-h --salida /tmp/corro-en-red
 *
 * Opciones: --idioma ca, --quieto si (menos movimiento).
 */
import { mkdirSync } from 'node:fs';
import net from 'node:net';
import { chromium, devices } from 'playwright';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []));
const url = args.url ?? 'http://localhost:5173/';
const port = Number(args.sala ?? 8799);
const out = args.salida ?? 'revision-pantallas/corro-en-red';
const locale = args.idioma ?? 'es';
mkdirSync(out, { recursive: true });
const APARATOS = {
  iphone: { ...devices['iPhone 13'], viewport: { width: 390, height: 664 } },
  'iphone-se': { ...devices['iPhone SE'], viewport: { width: 375, height: 553 } },
  'iphone-h': { ...devices['iPhone 13 landscape'], viewport: { width: 750, height: 340 } },
  'android-alto': { ...devices['Pixel 7'], viewport: { width: 412, height: 891 } },
  ipad: { ...devices['iPad (gen 7)'] },
  ordenador: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
};
const kinds = (args.aparatos ?? 'iphone,android-alto,ordenador').split(',');
const room = `corro${Date.now()}`;
const problems = new Set();
const check = (ok, what) => {
  console.log(`${ok ? 'bien' : 'MAL '}  ${what}`);
  if (!ok) problems.add(what);
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** El cable de un móvil a la sala. */
function cable() {
  const open = new Set();
  let cut = false;
  const server = net.createServer((phone) => {
    if (cut) return void phone.destroy();
    const far = net.connect(port, '127.0.0.1');
    open.add(phone).add(far);
    phone.pipe(far).pipe(phone);
    for (const [s, other] of [[phone, far], [far, phone]]) s.on('error', () => undefined).on('close', () => (other.destroy(), open.delete(s)));
  });
  return new Promise((ready) =>
    server.listen(0, '127.0.0.1', () =>
      ready({
        port: server.address().port,
        cut: () => {
          cut = true;
          for (const s of open) s.destroy();
        },
        join: () => (cut = false),
        close: () => server.close(),
      }),
    ),
  );
}

const browser = await chromium.launch();
async function phone(i, nick, teacher = false) {
  const wire = await cable();
  const context = await browser.newContext({ ...APARATOS[kinds[i % kinds.length]], reducedMotion: args.quieto ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => problems.add(`${nick}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load|net::|WebSocket/.test(m.text()) && problems.add(`${nick}: ${m.text()}`));
  await page.addInitScript(
    ([lang, name]) => {
      if (localStorage.getItem('kalku:progress')) return;
      // Como un móvil nuevo: la prueba lo deja en el mapa, con la primera región ya hecha.
      localStorage.setItem('kalku:progress', JSON.stringify({ version: 1, locale: lang, grade: 4, band: 'older' }));
      localStorage.setItem('kalku:nickname', name);
      localStorage.setItem('kalku:corro', JSON.stringify({ mine: { training: 0, lens: true, day: '', duels: {} }, partners: {} }));
    },
    [locale, nick],
  );
  await page.goto(`${url}?clase-viva=${encodeURIComponent(`ws://127.0.0.1:${wire.port}/sala/${room}`)}&clave=local&prueba${teacher ? '&maestra=1' : ''}`);
  const p = { page, wire, nick, shots: new Set(), context };
  await inMap(p);
  return p;
}
async function inMap(p) {
  await p.page.waitForFunction(() => window.kalkuGame?.scene.isActive('world') && document.querySelector('.live-talk:not([hidden])'), undefined, { timeout: 30000 });
  // Los avisos de la partida de prueba (regalos, historia) no son de aquí.
  for (let quiet = 0; quiet < 8; quiet++) {
    await pause(200);
    const next = await p.page.$('.dialog-next');
    if (!next) continue;
    quiet = 0;
    await next.click({ timeout: 1000 }).catch(() => undefined);
  }
}
const state = (p) => p.page.evaluate(() => document.querySelector('#ui .corro-panel')?.dataset.state ?? '');
async function shot(p, id) {
  if (p.shots.has(id)) return;
  p.shots.add(id);
  await pause(900);
  await p.page.screenshot({ path: `${out}/${p.nick}-${String(p.shots.size).padStart(2, '0')}-${id}.png` });
  const bad = await p.page.evaluate(() => {
    const panel = document.querySelector('#ui .corro-panel');
    const list = [];
    if (panel && panel.scrollHeight > panel.clientHeight + 2) list.push(`el panel se desplaza ${panel.scrollHeight - panel.clientHeight}px`);
    for (const b of document.querySelectorAll('#ui .corro-panel button, .live-sheet button')) {
      const r = b.getBoundingClientRect();
      if (r.width < 47.5 || r.height < 47.5) list.push(`botón pequeño «${b.textContent}» ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1) list.push(`botón fuera «${b.textContent}»`);
    }
    return list;
  });
  for (const b of bad) problems.add(`${p.nick} ${id}: ${b}`);
}
async function until(p, wanted, ms = 20000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if ([wanted].flat().includes(await state(p))) return true;
    await pause(80);
  }
  await p.page.screenshot({ path: `${out}/${p.nick}-parado.png` });
  throw new Error(`${p.nick} no llega a ${wanted}: está en «${await state(p)}»`);
}
/** Pregunta «¿Jugamos?» y el otro dice «¡Vale!», todo con el dedo. */
async function ask(a, b) {
  await a.page.click('.live-talk');
  await shot(a, 'hablar');
  // Con tres en el mapa, «el de al lado» puede ser cualquiera: se pregunta a quien toca en la prueba.
  await a.page.keyboard.press('Escape');
  await a.page.evaluate((nick) => {
    const live = window.kalkuGame.registry.get('live-class');
    live.say('jugamos', [...live.mates.values()].find((m) => m.mate.nick === nick).mate.id);
  }, b.nick);
  await b.page.waitForSelector('.live-yes');
  await shot(b, 'me-preguntan');
  await b.page.click('.live-yes');
}
async function rules(p) {
  await until(p, ['corro-rules', 'corro-choose']);
  if ((await state(p)) !== 'corro-rules') return;
  await p.page.click('.corro-rules-ok');
  await until(p, 'corro-choose');
}
const pick = async (p, g) => {
  await until(p, 'corro-choose');
  await shot(p, 'elegir');
  await p.page.click(`.corro-pick[data-gesture="${g}"]`);
};
/** Hace la cuenta. `how`: bien, o fallando hasta que Uni la hace. */
async function sum(p, how = 'bien') {
  await until(p, 'exercise');
  await shot(p, 'cuenta');
  for (let n = 0; n < 12; n++) {
    const s = await state(p);
    if (s === 'exercise') {
      const answer = await p.page.evaluate(() => window.kalkuRespuesta);
      const miss = how === 'mal' && n < 9;
      const choice = await p.page.$('.btn-chance');
      if (choice) await p.page.click(`.btn-chance[data-value="${miss ? (answer % 3) + 1 : answer}"]`);
      else {
        for (const d of String(miss ? answer + 1 : answer)) await p.page.keyboard.press(d);
        await p.page.keyboard.press('Enter');
      }
    } else if (s === 'stuck') await p.page.click('.panel .btn-uni');
    else if (s === 'how') await p.page.click('.panel .btn-primary');
    else return;
    await pause(150);
  }
}
async function reveal(...all) {
  for (const p of all) {
    await until(p, 'corro-reveal-state');
    await shot(p, 'los-dos-gestos');
    await p.page.click('.corro-next');
  }
}
const score = (p) => p.page.$$eval('.corro-end-side b', (l) => l.map((b) => Number(b.textContent)));

let failed = false;
const phones = [];
try {
  const a = await phone(0, 'Rayo');
  const b = await phone(1, 'Nutria');
  const c = await phone(2, 'Olmo', true);
  phones.push(a, b, c);
  await shot(c, 'mapa');

  await ask(a, b);
  await rules(a);
  await rules(b);
  await pause(800);
  await shot(c, 'los-otros-juegan');
  check(await c.page.evaluate(() => document.querySelectorAll('.live-flag').length > 1), 'el tercero sigue viendo a los dos en el mapa');
  await pick(a, 'shield');
  await sum(a, 'mal');
  await until(a, 'corro-wait');
  await shot(a, 'esperar');
  check((await state(b)) === 'corro-choose', 'quien elige no nota que el otro ya ha acabado');
  await pick(b, 'card');
  await sum(b);
  await reveal(a, b);
  check((await a.page.textContent('.corro-side-0 b')) === '4', 'gana el gesto aunque la cuenta la haya hecho Uni');

  // La Lupa: el otro elige después, y se puede cambiar.
  await until(a, 'corro-choose');
  await a.page.click('.corro-lens-use');
  await shot(a, 'lupa-puesta');
  await pick(a, 'card');
  await until(a, 'corro-wait');
  await shot(a, 'lupa-mirando');
  await pick(b, 'chain');
  await a.page.waitForSelector('.corro-lens-says');
  await shot(a, 'lupa-dice');
  await pick(a, 'shield');
  await Promise.all([sum(a), sum(b)]);
  await reveal(a, b);
  check((await a.page.evaluate(() => JSON.parse(localStorage.getItem('kalku:corro')).mine.lens)) === false, 'la Lupa se gasta al mirar');

  // Un corte en mitad de la cuenta: se sigue contando y al volver no se ha perdido nada.
  await pick(a, 'card');
  await pick(b, 'chain');
  await until(a, 'exercise');
  a.wire.cut();
  await pause(1500);
  await shot(a, 'sin-conexion');
  await shot(b, 'el-otro-sin-conexion');
  await sum(a);
  await sum(b);
  a.wire.join();
  await reveal(a, b);
  check(true, 'un corte en mitad de la cuenta no pierde nada');

  // Recargar el juego en la última ronda.
  await pick(b, 'shield');
  await a.page.reload();
  await until(a, 'corro-choose', 40000);
  await shot(a, 'tras-recargar');
  await pick(a, 'chain');
  await Promise.all([sum(a), sum(b)]);
  await reveal(a, b);
  await until(a, 'corro-end');
  await until(b, 'corro-end');
  await shot(a, 'final');
  await shot(b, 'final');
  const [sa, sb] = [await score(a), await score(b)];
  check(sa[0] === sb[1] && sa[1] === sb[0] && sa[0] > 0, `los dos ven las mismas losas (${sa} y ${sb})`);

  await a.page.click('.corro-rematch');
  await b.page.waitForFunction(() => document.querySelector('.corro-note')?.textContent?.includes('Rayo'));
  await shot(b, 'quiere-revancha');
  await b.page.click('.corro-rematch');
  await until(a, 'corro-choose');
  await until(b, 'corro-choose');
  check(true, 'la revancha empieza cuando la piden los dos');

  // Salir a medias.
  await a.page.click('.corro-foot .btn-quiet');
  await shot(a, 'salir');
  await a.page.click('.panel .corro-actions .btn:not(.btn-primary)');
  await until(b, 'corro-ask');
  await shot(b, 'el-otro-se-ha-ido');
  await b.page.click('.panel .btn-primary');
  await inMap(a);
  await inMap(b);
  check(true, 'tras salir, los dos vuelven al mapa');

  // La maestra cierra el mapa con un duelo en marcha.
  await pause(3500);
  await ask(b, a);
  await until(a, 'corro-choose');
  await until(b, 'corro-choose');
  await c.page.click('.dev-toggle');
  const order = (label) => c.page.locator('.dev-panel button', { hasText: label }).click();
  await order('ojos a la pizarra');
  await a.page.waitForSelector('.live-veil');
  await order('seguir jugando');
  await a.page.waitForSelector('.live-veil', { state: 'detached' });
  await order('cerrar el mapa');
  await until(a, 'corro-ask');
  await until(b, 'corro-ask');
  await shot(a, 'mapa-cerrado');
  check(true, 'al cerrar el mapa, el duelo se acaba para los dos');
} catch (e) {
  failed = true;
  console.log(`se ha parado: ${String(e).split('\n').slice(0, 3).join(' ')}`);
  for (const p of phones) await p.page.screenshot({ path: `${out}/${p.nick}-parado.png` }).catch(() => undefined);
}
for (const p of phones) {
  await p.context.close();
  p.wire.close();
}
await browser.close();
console.log(`avisos:\n  ${[...problems].join('\n  ') || 'ninguno'}`);
process.exit(failed || problems.size > 0 ? 1 : 0);
