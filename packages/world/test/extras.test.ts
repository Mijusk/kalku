import { describe, expect, it } from 'vitest';
import {
  generateRegion,
  isWalkable,
  openGate,
  openShortcut,
  REGIONS,
  SHORTCUT_MIN_SAVED,
  SHORTCUT_SAVING,
  TUNNEL_SAVING,
  TUNNEL_SPAN,
  walkFrom,
  type Point,
  type RegionMap,
} from '../src/index.js';

/**
 * Hito 13, parte 3: atajos con sello (#237) y secretos escondidos (#238). En
 * el mapa de verdad de cada región salen todos; con otras semillas, los que
 * salen cumplen igual las reglas. Nada de esto hace falta para acabar: el mapa
 * se genera con los atajos cerrados y todo se alcanza andando sin ellos.
 */

const SEEDS = Array.from({ length: 15 }, (_, i) => i * 104_729 + 3);
const at = (map: { width: number }, p: Point): number => p.y * map.width + p.x;

/** El mapa con todas las zonas abiertas (los atajos, como estén). */
function opened<T extends RegionMap>(map: T): T {
  let m = map;
  for (const p of map.places) if (p.gate) m = openGate(m, p.gate);
  return m;
}

function walk(map: RegionMap, from: Point, to: Point): number {
  return walkFrom(map.tiles, map.width, map.height, [at(map, from)])[at(map, to)] ?? -1;
}

/** Lo que se tiene que poder pisar sin abrir ningún atajo: los lugares, sus puertas y las postas. */
function mustReach(map: RegionMap): Point[] {
  return [...map.places.flatMap((p) => [p.link, ...(p.door ? [p.door] : [])]), ...(map.posts ?? []).map((p) => p.at)];
}

function shortcutsOk(map: RegionMap, label: string): void {
  const m = opened(map);
  const reach = walkFrom(m.tiles, m.width, m.height, [at(m, map.entrance)]);
  // Ninguno hace falta: con todos cerrados se llega a todo.
  for (const p of mustReach(map)) expect(reach[at(m, p)], `${label}: (${p.x}, ${p.y}) sin atajos`).toBeGreaterThanOrEqual(0);
  for (const s of map.shortcuts ?? []) {
    // Cerrado no se pisa; las dos puntas sí, y se llega a las dos por el camino largo.
    for (const c of s.cells) expect(isWalkable(m.tiles[at(m, c)]), `${label} ${s.id}`).toBe(false);
    for (const e of s.ends) expect(reach[at(m, e)], `${label} ${s.id} punta (${e.x}, ${e.y})`).toBeGreaterThanOrEqual(0);
    for (const l of s.landing) expect(isWalkable(m.tiles[at(m, l)]), `${label} ${s.id} rellano`).toBe(true);
    // Abierto, el viaje entre sus dos sitios baja al menos un 30 % (y 10 casillas).
    const before = walk(m, s.from, s.to);
    const after = walk(openShortcut(m, s), s.from, s.to);
    expect(before, `${label} ${s.id}`).toBe(s.walk);
    expect(after, `${label} ${s.id}`).toBe(s.walkOpen);
    expect(after, `${label} ${s.id}`).toBeLessThanOrEqual(before * (1 - SHORTCUT_SAVING));
    expect(before - after, `${label} ${s.id}`).toBeGreaterThanOrEqual(SHORTCUT_MIN_SAVED);
    for (const c of s.cells) expect(openShortcut(m, s).tiles[at(m, c)]).toBe(s.opensTo);
  }
}

function hiddenOk(map: RegionMap, label: string): void {
  const m = opened(map);
  const reach = walkFrom(m.tiles, m.width, m.height, [at(m, map.entrance)]);
  for (const h of map.hidden ?? []) {
    for (const p of [...h.passage, ...h.pocket, ...h.exits]) expect(reach[at(m, p)], `${label} ${h.id} (${p.x}, ${p.y})`).toBeGreaterThanOrEqual(0);
    if (h.kind === 'tunnel') {
      // Dos bocas, cada una con una sola casilla que se pisa delante; por fuera queda lejos.
      expect(h.passage).toHaveLength(2);
      const [a, b] = h.passage;
      const [oa, ob] = h.exits;
      if (!a || !b || !oa || !ob) throw new Error(`${label} ${h.id}: túnel sin bocas`);
      const span = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      expect(span).toBeGreaterThanOrEqual(TUNNEL_SPAN.min);
      expect(span).toBeLessThanOrEqual(TUNNEL_SPAN.max);
      // Sin el túnel (las bocas cerradas), por fuera se anda mucho más.
      const closed = m.tiles.slice();
      closed[at(m, a)] = h.disguise;
      closed[at(m, b)] = h.disguise;
      const around = walkFrom(closed, m.width, m.height, [at(m, oa)])[at(m, ob)] ?? -1;
      expect(around - span, `${label} ${h.id}`).toBeGreaterThanOrEqual(TUNNEL_SAVING);
      for (const mouth of [a, b]) {
        const next = [-m.width, m.width, -1, 1].filter((d) => isWalkable(m.tiles[at(m, mouth) + d]));
        expect(next, `${label} ${h.id} boca (${mouth.x}, ${mouth.y})`).toHaveLength(1);
      }
    } else {
      // Un claro de 3 × 3 con su cofre, al que solo se llega por su paso.
      expect(h.pocket).toHaveLength(9);
      expect(h.chest).toBeDefined();
      const shut = m.tiles.slice();
      for (const p of h.passage) shut[at(m, p)] = h.disguise;
      const without = walkFrom(shut, m.width, m.height, [at(m, map.entrance)]);
      for (const p of h.pocket) expect(without[at(m, p)], `${label} ${h.id}: el claro se ve sin el paso`).toBe(-1);
    }
  }
}

describe('atajos con sello (#237)', () => {
  it('en el mapa de verdad, dos por región: acortan al menos un 30 % y ninguno hace falta para acabar', () => {
    for (const spec of REGIONS) {
      const map = generateRegion(spec, spec.seed);
      expect((map.shortcuts ?? []).map((s) => s.id).sort(), spec.id).toEqual((spec.shortcuts ?? []).map((s) => s.id).sort());
      expect(map.shortcuts, spec.id).toHaveLength(2);
      shortcutsOk(map, spec.id);
    }
  });

  it('con otras semillas, los que salen cumplen igual y nunca hacen falta', () => {
    for (const spec of REGIONS) for (const seed of SEEDS) shortcutsOk(generateRegion(spec, seed), `${spec.id} ${seed}`);
  });

  it('abrir un atajo no cambia el mapa que recibe', () => {
    const spec = REGIONS[0];
    if (!spec) throw new Error('sin regiones');
    const map = generateRegion(spec, spec.seed);
    const s = map.shortcuts?.[0];
    if (!s) throw new Error('sin atajo');
    const before = map.tiles.slice();
    const open = openShortcut(map, s);
    expect(map.tiles).toEqual(before);
    expect(open.tiles).not.toEqual(before);
  });
});

describe('secretos escondidos y túneles (#238)', () => {
  it('en el mapa de verdad, tres por región: se llega a todos, el claro solo por su paso y el túnel ahorra camino', () => {
    for (const spec of REGIONS) {
      const map = generateRegion(spec, spec.seed);
      expect((map.hidden ?? []).map((h) => h.id).sort(), spec.id).toEqual((spec.hidden ?? []).map((h) => h.id).sort());
      expect(map.hidden, spec.id).toHaveLength(3);
      expect((map.hidden ?? []).some((h) => h.kind === 'tunnel'), spec.id).toBe(true);
      hiddenOk(map, spec.id);
    }
  });

  it('con otras semillas, los que salen cumplen igual', () => {
    for (const spec of REGIONS) for (const seed of SEEDS) hiddenOk(generateRegion(spec, seed), `${spec.id} ${seed}`);
  });

  it('con la misma semilla, los mismos atajos y secretos en el mismo sitio', () => {
    for (const spec of REGIONS) {
      const a = generateRegion(spec, spec.seed);
      const b = generateRegion(spec, spec.seed);
      expect(a.shortcuts).toEqual(b.shortcuts);
      expect(a.hidden).toEqual(b.hidden);
    }
  });
});
