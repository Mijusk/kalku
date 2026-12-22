/**
 * Recorre la entrada al juego (portada → curso → prólogo → primer minuto →
 * personaje → entrenamiento → mapa) en un navegador de verdad y deja una
 * captura de cada momento. Sirve para ver el primer minuto en un aparato sin
 * jugarlo a mano (debate de la entrada, 13 dic 2026).
 *
 *   npm run dev            # en otra terminal: el juego en http://localhost:5173
 *   npm run entrada -w @kalku/game -- --curso 4 --aparato movil --falla 1 --salida /tmp/entrada-4
 *
 * Opciones: --curso 0..6 · --aparato ordenador | movil | movil-horizontal ·
 * --idioma es | ca · --falla 0 | 1 (falla la primera cuenta, para ver la ayuda
 * y la frase de Tecla para quien necesitó ayuda) · --combate 0 | 1 (sigue con
 * los primeros turnos del primer combate: el gesto que se aprende late) ·
 * --salida DIR · --url URL · --video 1 (graba la partida en vídeo en DIR/video,
 * para sacar fotogramas con ffmpeg y revisarla casi fotograma a fotograma).
 * Necesita `npm run dev`: las respuestas las apunta `src/testHook.ts`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const grade = Number(args.curso ?? 4);
const device = args.aparato ?? 'ordenador';
const locale = args.idioma ?? 'es';
const failFirst = args.falla === '1';
const fight = args.combate === '1';
const out = args.salida ?? `/tmp/entrada-${grade}-${device}`;
const url = args.url ?? 'http://localhost:5173/';
mkdirSync(out, { recursive: true });

const contexts = {
  ordenador: { viewport: { width: 1366, height: 768 } },
  movil: { ...devices['Pixel 7'] },
  'movil-horizontal': { ...devices['Pixel 7 landscape'] },
};
const browser = await chromium.launch();
const base = contexts[device] ?? contexts.ordenador;
const context = await browser.newContext({
  ...base,
  deviceScaleFactor: 1,
  ...(args.video === '1' ? { recordVideo: { dir: `${out}/video`, size: base.viewport } } : {}),
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const t0 = Date.now();
const log = [];
let n = 0;
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  n += 1;
  const file = `${String(n).padStart(3, '0')}-${name}.png`;
  await page.screenshot({ path: `${out}/${file}` });
  log.push([Math.round((Date.now() - t0) / 1000), name]);
};
const visible = (sel) => page.locator(sel).first().isVisible().catch(() => false);
const scenes = () => page.evaluate(() => window.kalkuGame?.scene.getScenes(true).map((s) => s.scene.key) ?? []);

await page.goto(url);
await page.waitForSelector('.btn-play', { timeout: 30000 });
if (locale === 'ca') await page.locator('.btn-title', { hasText: /Català|Catalán/ }).first().click({ force: true }).catch(() => undefined);
await shot('portada');
await page.locator('.btn-play').click({ force: true });
await page.waitForSelector('.btn-grade');
await wait(1200);
await shot('curso');
await page.locator('.btn-grade').nth(grade).click({ force: true });
await wait(1200);
if (await visible('.btn-read-choice')) {
  await wait(800);
  await shot('te-leo-yo');
  await page.locator('.btn-read-choice.btn-primary').click({ force: true });
}

let lastKey = '';
let failed = false;
let walked = false;
let trained = false;
const deadline = Date.now() + 6 * 60 * 1000;
while (Date.now() < deadline) {
  await wait(350);
  const active = await scenes();
  const state = await page.evaluate(() => ({
    dialog: document.querySelector('.dialog .dialog-text')?.textContent ?? '',
    who: document.querySelector('.dialog')?.getAttribute('data-who') ?? '',
    count: Boolean(document.querySelector('.prologue-rescue-choice')),
    spell: Boolean(document.querySelector('#ui .btn-spell:not([disabled])')),
    keypad: Boolean(document.querySelector('#ui .keypad')),
    question: document.querySelector('#ui .exercise-line')?.textContent ?? '',
    create: Boolean(document.querySelector('#ui .btn-primary')) && !document.querySelector('#ui .keypad'),
    answer: window.kalkuRespuesta,
  }));
  // En el mapa se anda hasta Tecla, que da el entrenamiento (paquete 2, 22 dic 2026).
  if (active.includes('world') && !active.includes('placement')) {
    if (!walked) {
      walked = true;
      await wait(1500);
      await shot('mapa');
      await page.keyboard.down('ArrowDown');
      const until = Date.now() + 8000;
      while (Date.now() < until && !(await scenes()).includes('placement')) await wait(150);
      await page.keyboard.up('ArrowDown');
      continue;
    }
    if (!state.dialog && trained) {
      await wait(1500);
      if (await visible('.dialog .dialog-text')) continue;
      await shot('mapa-tras-entrenar');
      break;
    }
  }
  if (active.includes('placement')) trained = true;
  const scene = active.includes('placement') ? 'placement' : (active.filter((k) => k !== 'boot')[0] ?? '');
  if (state.dialog) {
    // Un grito puede irse solo durante la espera: leer sin esperar al globo.
    await wait(900);
    const key = `${scene}:${state.who}:${(await page.evaluate(() => document.querySelector('.dialog .dialog-text')?.textContent ?? '')).slice(0, 24)}`;
    if (key !== lastKey) {
      lastKey = key;
      await shot(`${scene}-${state.who}`);
    }
    // Los gritos no tienen «Seguir»: pasan solos, como los vería el niño (paquete 2, 22 dic 2026).
    await page.evaluate(() => document.querySelector('.dialog-next:not([hidden])')?.click());
    continue;
  }
  if (state.count) {
    const key = `count:${state.answer}`;
    if (key === lastKey) continue;
    lastKey = key;
    await wait(600);
    await shot(`${scene}-contar`);
    const buttons = page.locator('.prologue-rescue-choice');
    const texts = await buttons.allTextContents();
    const right = texts.findIndex((t) => Number(t) === state.answer);
    if (failFirst && !failed) {
      failed = true;
      await buttons.nth(right === 0 ? 1 : 0).click({ force: true });
      await wait(1500);
      await shot(`${scene}-contar-juntos`);
      await page.waitForSelector('.prologue-rescue-choice:not([disabled])');
      await wait(4500);
    }
    await page.locator('.prologue-rescue-choice', { hasText: String(state.answer) }).first().click({ force: true }).catch(() => undefined);
    await wait(700);
    await shot(`${scene}-contado`);
    continue;
  }
  if (state.spell) {
    await wait(500);
    await shot(`${scene}-carta`);
    await page.locator('#ui .btn-spell:not([disabled])').first().click({ force: true });
    continue;
  }
  if (state.keypad && state.answer !== undefined) {
    const key = `kp:${scene}:${state.question}`;
    if (key === lastKey) continue;
    lastKey = key;
    await wait(400);
    await shot(`${scene}-cuenta`);
    if (failFirst && !failed) {
      failed = true;
      await page.keyboard.type(String(Number(state.answer) + 1));
      await page.keyboard.press('Enter');
      await wait(900);
      await shot(`${scene}-pista`);
    }
    await page.keyboard.type(String(state.answer));
    await page.keyboard.press('Enter');
    await wait(900);
    if (scene === 'prologue') await shot(`${scene}-chispa`);
    continue;
  }
  if (scene === 'create' && state.create) {
    await shot('personaje');
    await page.locator('#ui .btn-primary').last().click({ force: true });
    continue;
  }
  if (scene === 'placement' && (await visible('#ui .btn-primary'))) {
    await shot('entrenamiento-fin');
    await page.locator('#ui .btn-primary').last().click({ force: true });
    continue;
  }
  // Momentos sin botón (el gomazo, el vuelo de la tapa): una captura de vez en cuando.
  if ((scene === 'prologue' || scene === 'placement') && lastKey !== `anim:${Math.floor(Date.now() / 1500)}`) {
    lastKey = `anim:${Math.floor(Date.now() / 1500)}`;
    await shot(`${scene}-animacion`);
  }
}
// El primer combate (rescatar al Sumus Brote): unos turnos, para ver qué gesto late en cada momento.
if (fight) {
  await page.evaluate(() => {
    const world = window.kalkuGame.scene.getScene('world');
    world.scene.start('battle', { wandererId: -1, data: { creature: 'sumus-brote', skill: 'add-within-10', slot: 'current' }, story: { where: 'first' } });
  });
  let turns = 0;
  const until = Date.now() + 3 * 60 * 1000;
  while (Date.now() < until && turns < 8) {
    await wait(500);
    if (!(await scenes()).includes('battle')) break;
    const state = await page.evaluate(() => ({
      dialog: Boolean(document.querySelector('.dialog .dialog-text')),
      spell: [...document.querySelectorAll('#ui .btn-spell:not([disabled])')].map((b) => ({ g: b.getAttribute('data-gesture'), pulse: b.className.includes('btn-face-pulse') })),
      choice: Boolean(document.querySelector('#ui .shield-choice, #ui .btn-choice')),
      keypad: Boolean(document.querySelector('#ui .keypad')),
      answer: window.kalkuRespuesta,
    }));
    if (state.dialog) {
      await wait(900);
      await shot('combate-uni');
      await page.evaluate(() => document.querySelector('.dialog-next:not([hidden])')?.click());
      continue;
    }
    if (state.spell.length > 0) {
      await wait(400);
      await shot('combate-gestos');
      const pick = state.spell.find((b) => b.pulse) ?? state.spell[0];
      await page.locator(`#ui .btn-spell[data-gesture="${pick.g}"]`).first().click({ force: true });
      turns += 1;
      continue;
    }
    if (state.answer !== undefined) {
      const choice = page.locator('#ui button', { hasText: new RegExp(`^${state.answer}$`) }).first();
      if (await choice.isVisible().catch(() => false)) await choice.click({ force: true });
      else if (state.keypad) {
        await page.keyboard.type(String(state.answer));
        await page.keyboard.press('Enter');
      }
      await wait(1500);
    }
  }
}

writeFileSync(`${out}/registro.json`, JSON.stringify({ grade, device, locale, failFirst, log, errors }, null, 2));
await context.close();
console.log(`${grade}.º ${device}: ${log.length} capturas, ${errors.length} errores → ${out}`);
if (errors.length) console.log(errors.join('\n'));
await browser.close();
