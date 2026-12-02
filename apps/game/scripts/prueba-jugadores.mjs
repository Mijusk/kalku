/**
 * Fase 2 de la prueba con jugadores simulados (docs/PRUEBA-JUGADORES.md):
 * 4 niños por curso de 1.º a 6.º (2 en móvil y 2 en ordenador; en cada
 * pareja, uno fuerte y otro justito para su curso). Lanza cada uno con
 * `jugador-simulado.mjs` y junta sus informes en prueba-jugadores/resumen.md.
 *
 *   npm run dev                                   # en otra terminal
 *   npm run jugadores -w @kalku/game              # los 24, de 3 en 3, 6 minutos cada uno
 *   npm run jugadores -w @kalku/game -- --minutos 4 --a-la-vez 4 --cursos 1,2
 *
 * El móvil se reparte: el fuerte en vertical y el justito en horizontal, para
 * probar las dos formas de cogerlo.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..', 'prueba-jugadores');
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []),
);
const minutes = args.minutos ?? '6';
const parallel = Number(args['a-la-vez'] ?? 3);
const grades = (args.cursos ?? '1,2,3,4,5,6').split(',').map(Number);
const url = args.url ?? 'http://localhost:5173/';

const players = grades.flatMap((grade) => [
  { grade, device: 'ordenador', level: 'fuerte' },
  { grade, device: 'ordenador', level: 'justito' },
  { grade, device: 'movil', level: 'fuerte' },
  { grade, device: 'movil-horizontal', level: 'justito' },
]).map((p) => ({ ...p, id: `${p.grade}-${p.device}-${p.level}` }));

function run(p) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [join(here, 'jugador-simulado.mjs'), '--curso', String(p.grade), '--aparato', p.device, '--nivel', p.level, '--modo', 'juego', '--minutos', minutes, '--id', p.id, '--url', url],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let log = '';
    child.stdout.on('data', (d) => (log += d));
    child.stderr.on('data', (d) => (log += d));
    child.on('close', (code) => {
      console.log(code === 0 ? log.trim().split('\n').pop() : `${p.id}: terminó con error ${code}\n${log.slice(-800)}`);
      resolve();
    });
  });
}

const queue = [...players];
await Promise.all(
  Array.from({ length: parallel }, async () => {
    while (queue.length) await run(queue.shift());
  }),
);

// ---------- Resumen con números (lo cualitativo lo escribe Claude mirando las capturas) ----------
const rows = [];
const layout = new Map();
const stuck = [];
const errors = new Map();
for (const p of players) {
  const file = join(root, p.id, 'informe.json');
  if (!existsSync(file)) {
    rows.push(`| ${p.id} | sin informe | | | | | |`);
    continue;
  }
  const r = JSON.parse(readFileSync(file, 'utf8'));
  const views = Object.keys(r.views);
  const story = r.final?.progress?.story;
  rows.push(
    `| ${p.id} | ${r.answers.asked} | ${r.accuracy ?? '-'} % | ${r.battles.rescued} | ${story ? `${story.region} paso ${story.step}` : '-'} | ${views.length} | ${r.stuck.length} | ${r.errors.length} |`,
  );
  for (const [view, v] of Object.entries(r.views)) {
    for (const issue of v.layout) {
      const key = `${view} · ${issue}`;
      layout.set(key, [...(layout.get(key) ?? []), p.id]);
    }
  }
  for (const s of r.stuck) stuck.push(`- ${p.id}: atasco en **${s.view}** (captura \`${p.id}/${s.file}\`): ${s.text.slice(0, 120)}`);
  for (const e of r.errors) errors.set(e.text, [...(errors.get(e.text) ?? []), p.id]);
}

const md = [
  `# Prueba con ${players.length} jugadores simulados`,
  '',
  `Fecha: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · ${minutes} minutos cada uno.`,
  '',
  '| Jugador | Ejercicios | A la primera | Rescates | Dónde acabó | Pantallas vistas | Atascos | Errores |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows,
  '',
  '## Atascos',
  '',
  ...(stuck.length ? stuck : ['Ninguno.']),
  '',
  '## Errores de JavaScript',
  '',
  ...(errors.size ? [...errors].map(([text, who]) => `- (${who.length}) ${text.slice(0, 200)} — ${who.join(', ')}`) : ['Ninguno.']),
  '',
  '## Problemas de pantalla (automáticos, por repetición)',
  '',
  ...([...layout].sort((a, b) => b[1].length - a[1].length).map(([issue, who]) => `- (${who.length}) ${issue}`) || []),
  '',
].join('\n');
writeFileSync(join(root, 'resumen.md'), md);
console.log(`Resumen en ${join(root, 'resumen.md')}`);
