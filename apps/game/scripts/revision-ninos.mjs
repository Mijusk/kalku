/**
 * Revisión con 18 niños simulados (3 por curso, de 1.º a 6.º), cada uno con
 * su forma de jugar: explorador (creativo, abre todo), metódico (sigue la
 * flecha y lee) y despistado (le cuesta, se distrae, se salta textos).
 * Los aparatos y el idioma van rotando. Ver docs/PRUEBA-JUGADORES.md.
 *
 *   npm run dev
 *   node apps/game/scripts/revision-ninos.mjs --minutos 12 --a-la-vez 3
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const minutes = args.minutos ?? '12';
const parallel = Number(args['a-la-vez'] ?? 3);
const out = args.salida ?? join(here, '..', '..', '..', 'prueba-jugadores', 'revision');
const only = args.solo ? args.solo.split(',') : null;

// [curso, nombre, perfil, nivel, acierto, aparato, idioma]
export const KIDS = [
  [1, 'Martina', 'explorador', 'fuerte', 0.8, 'tablet', 'es'],
  [1, 'Pol', 'metodico', 'fuerte', 0.88, 'ordenador', 'ca'],
  [1, 'Yasmin', 'despistado', 'justito', 0.55, 'movil', 'es'],
  [2, 'Leo', 'explorador', 'fuerte', 0.78, 'movil', 'ca'],
  [2, 'Carla', 'metodico', 'fuerte', 0.9, 'tablet', 'es'],
  [2, 'Iker', 'despistado', 'justito', 0.55, 'ordenador', 'es'],
  [3, 'Nora', 'explorador', 'fuerte', 0.8, 'ordenador', 'es'],
  [3, 'Arnau', 'metodico', 'fuerte', 0.88, 'iphone', 'ca'],
  [3, 'Bilal', 'despistado', 'justito', 0.58, 'movil-horizontal', 'es'],
  [4, 'Lucía', 'explorador', 'fuerte', 0.78, 'movil-horizontal', 'es'],
  [4, 'Marc', 'metodico', 'fuerte', 0.86, 'ordenador', 'es'],
  [4, 'Aina', 'despistado', 'justito', 0.55, 'tablet', 'ca'],
  [5, 'Hugo', 'explorador', 'fuerte', 0.8, 'iphone', 'es'],
  [5, 'Júlia', 'metodico', 'fuerte', 0.9, 'movil', 'ca'],
  [5, 'Daniel', 'despistado', 'justito', 0.6, 'ordenador', 'es'],
  [6, 'Sara', 'explorador', 'fuerte', 0.82, 'ordenador', 'ca'],
  [6, 'Álex', 'metodico', 'fuerte', 0.88, 'movil-horizontal', 'es'],
  [6, 'Ona', 'despistado', 'justito', 0.6, 'iphone', 'es'],
].map(([grade, name, profile, level, right, device, lang], i) => ({ grade, name, profile, level, right, device, lang, id: `${grade}-${name.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase()}-${profile}`, seed: 7000 + i * 37 }));

function run(k) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [join(here, 'jugador-simulado.mjs'), '--curso', String(k.grade), '--aparato', k.device, '--nivel', k.level, '--perfil', k.profile, '--acierto', String(k.right), '--idioma', k.lang, '--modo', 'juego', '--minutos', minutes, '--id', k.id, '--semilla', String(k.seed), '--salida', join(out, k.id), '--url', args.url ?? 'http://localhost:5173/'],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let log = '';
    child.stdout.on('data', (d) => (log += d));
    child.stderr.on('data', (d) => (log += d));
    child.on('close', (code) => {
      console.log(code === 0 ? log.trim().split('\n').pop() : `${k.id}: error ${code}\n${log.slice(-800)}`);
      resolve();
    });
  });
}

const queue = KIDS.filter((k) => !only || only.includes(k.id));
await Promise.all(Array.from({ length: parallel }, async () => { while (queue.length) await run(queue.shift()); }));
