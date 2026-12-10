import { CASTLE_PLANS, motifHint, motifHintLevel, type Band, type MotifHint } from '@kalku/content';
import type { Exercise, Locale } from '@kalku/exercises';
import './motifHint.css';

/**
 * La pista que dibuja la cosa contable del castillo (acta del debate del 10
 * dic, punto 6): «Como los ramos: junta 3 flores y 2 flores», con el dibujo
 * grande en HTML (no en el canvas: se escala nítido y los números van en
 * letra clara). Solo dentro de un castillo, desde la primera pista en Brote y
 * desde la segunda en Aventura, y solo si la cuenta es de la familia del
 * castillo (si no, sale la pista de siempre).
 */
export function castleHintPicture(castleId: string | undefined, exercise: Exercise, level: number, band: Band, locale: Locale): HTMLElement | undefined {
  if (!castleId) return undefined;
  const plan = CASTLE_PLANS[castleId];
  if (!plan || level < motifHintLevel(band)) return undefined;
  const hint = motifHint(plan.motif, exercise);
  return hint ? drawHint(hint, locale) : undefined;
}

function node(className: string, text = ''): HTMLElement {
  const n = document.createElement('span');
  n.className = className;
  if (text) n.textContent = text;
  return n;
}

/** Cosas sueltas (flores, peldaños, bellotas, gotas): `n` puntos de la clase `kind`. */
function items(kind: string, n: number, crossed = 0): HTMLElement[] {
  return Array.from({ length: n }, (_, i) => node(`motif-item motif-${kind}${i >= n - crossed ? ' motif-crossed' : ''}`));
}

function drawHint(hint: MotifHint, locale: Locale): HTMLElement {
  const figure = document.createElement('figure');
  figure.className = `motif-hint motif-hint-${hint.kind}`;
  const art = document.createElement('div');
  art.className = 'motif-hint-art';
  art.setAttribute('aria-hidden', 'true');
  for (const [i, group] of hint.groups.entries()) {
    if (i > 0) art.append(node('motif-join', hint.kind === 'bunch' || hint.kind === 'tens' ? '+' : ''));
    const box = node('motif-group');
    if (hint.kind === 'tens') {
      // Cajas de diez y las sueltas (con su número debajo, en letra clara).
      const crates = node('motif-crates');
      for (let c = 0; c < Math.floor(group.n / 10); c++) {
        const crate = node('motif-crate');
        crate.append(...items('acorn', 10));
        crates.append(crate);
      }
      const loose = node('motif-loose');
      loose.append(...items('acorn', group.n % 10));
      box.append(crates, loose, node('motif-number', String(group.n)));
    } else if (hint.kind === 'rows') {
      // El macizo: filas de `per` flores.
      const bed = node('motif-bed');
      bed.style.gridTemplateColumns = `repeat(${group.per ?? 1}, auto)`;
      bed.append(...items('flower', group.n));
      box.append(bed);
    } else if (hint.kind === 'channels') {
      // Las gotas por repartir arriba y los canales vacíos abajo.
      const drops = node('motif-drops');
      drops.append(...items('drop', group.n));
      const channels = node('motif-channels');
      for (let c = 0; c < (group.per ?? 1); c++) channels.append(node('motif-channel'));
      box.append(drops, channels);
    } else if (hint.kind === 'steps') {
      const stairs = node('motif-stairs');
      stairs.append(...items('step', group.n, group.crossed ?? 0));
      box.append(stairs, node('motif-number', String(group.n)));
    } else {
      const bunch = node('motif-bunch');
      bunch.append(...items('flower', group.n));
      box.append(bunch, node('motif-number', String(group.n)));
    }
    art.append(box);
  }
  const caption = document.createElement('figcaption');
  caption.textContent = hint.text[locale];
  figure.append(art, caption);
  return figure;
}
