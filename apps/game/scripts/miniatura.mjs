/**
 * Genera la miniatura que sale al compartir el enlace de Kalku (WhatsApp,
 * Telegram, correo…): public/miniatura.png, 1200×630, dibujada por código
 * con @kalku/art (src/share/miniatura.ts). Se sube al repositorio; solo hay
 * que volver a generarla si cambia la portada.
 *
 *   npm run miniatura -w @kalku/game
 *
 * Arranca Vite solo para esta página (miniatura.html no entra en la web
 * publicada), la abre con Playwright y guarda la captura. Avisa si pesa más
 * de 300 KB, porque WhatsApp no enseña imágenes grandes.
 */
import { statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'miniatura.png');

const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 0 } });
await server.listen();
const address = server.httpServer?.address();
const port = typeof address === 'object' && address ? address.port : 5173;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:${port}/miniatura.html`);
  await page.waitForSelector('#card[data-ready="1"]');
  await page.locator('#card').screenshot({ path: out });
} finally {
  await browser.close();
  await server.close();
}
const kb = statSync(out).size / 1024;
console.log(`Miniatura guardada en ${out} (${kb.toFixed(0)} KB)`);
if (kb > 300) {
  console.error('Pesa más de 300 KB: WhatsApp puede no enseñarla.');
  process.exitCode = 1;
}
