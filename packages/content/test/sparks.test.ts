import { describe, expect, it } from 'vitest';
import { generateRegion, isReachable, isWalkable, openShortcut, REGIONS } from '@kalku/world';
import {
  buyPiece,
  emptyHalfScreens,
  exchangeSparks,
  getPiece,
  halfScreenCells,
  inCell,
  mapThings,
  orderNext,
  parseOwned,
  parseSparkIds,
  shopPieces,
  SPARK_MAX,
  SPARK_PRICES,
  SPARK_TEMPLATES,
  sparkAnswerOk,
  sparkBalance,
  sparkPieces,
  sparkPuzzle,
  sparkCountFor,
  SPARKS,
  sparksIn,
  sparkSpots,
  sparksFoundIn,
  sparkTier,
  surpriseSpot,
  type SparkPuzzle,
  type SparkStone,
  type SparkTier,
  type WardrobeState,
} from '../src/index.js';

const TIERS: readonly SparkTier[] = [0, 1, 2, 3, 4];

describe('cuántas chispitas tiene cada región (#242)', () => {
  it('una por cada 200 casillas que se pisan, nunca menos de 12 (las de antes) ni más de 20', () => {
    expect(sparkCountFor(0)).toBe(SPARKS.min);
    expect(sparkCountFor(2_400)).toBe(12);
    expect(sparkCountFor(3_250)).toBe(16);
    expect(sparkCountFor(3_999)).toBe(20);
    expect(sparkCountFor(10_000)).toBe(SPARKS.max);
    expect(SPARKS.min).toBe(12);
    expect(SPARKS.max).toBe(20);
  });

  it('cada región de la historia tiene su número escrito (las de su mapa de verdad), y ninguna menos que antes', () => {
    for (const spec of REGIONS) expect(sparksIn(spec.id), spec.id).toBeGreaterThanOrEqual(12);
  });
});

describe('chispitas perdidas en el mapa (#119)', () => {
  for (const spec of REGIONS) {
    const map = generateRegion(spec, spec.seed);
    const spots = sparkSpots(map, spec.id);

    it(`en ${spec.id}: una chispita por cada ${SPARKS.tilesPerSpark} casillas que se pisan (${SPARKS.min}–${SPARKS.max}) o más, siempre las mismas y en el mismo sitio (#242)`, () => {
      const walkable = map.tiles.filter((t) => isWalkable(t)).length;
      expect(spots.length).toBeGreaterThanOrEqual(sparkCountFor(walkable));
      expect(spots).toHaveLength(sparksIn(spec.id));
      expect(sparkSpots(generateRegion(spec, spec.seed), spec.id)).toEqual(spots);
      expect(new Set(spots.map((s) => s.id)).size).toBe(spots.length);
      expect(new Set(spots.map((s) => `${s.tile.x},${s.tile.y}`)).size).toBe(spots.length);
    });

    it(`en ${spec.id}: en hierba o flores, fuera de los lugares, lejos de la entrada y alcanzables andando`, () => {
      for (const s of spots) {
        const tile = map.tiles[s.tile.y * map.width + s.tile.x];
        // En hierba alta o en el camino solo si en su media pantalla no hay hierba ni flores (#236, regla de `sparkSpots`).
        const cell = halfScreenCells(map).find((c) => inCell(c, s.tile));
        const greenHere = cell !== undefined && map.tiles.some((t, i) => (t === 'grass' || t === 'flowers') && inCell(cell, { x: i % map.width, y: Math.floor(i / map.width) }));
        expect(greenHere ? ['grass', 'flowers'] : ['grass', 'flowers', 'tallGrass', 'path']).toContain(tile);
        expect(Math.abs(s.tile.x - map.entrance.x) + Math.abs(s.tile.y - map.entrance.y)).toBeGreaterThanOrEqual(SPARKS.minFromEntrance);
        const inside = map.places.some((p) => s.tile.x >= p.x - 1 && s.tile.x <= p.x + p.width && s.tile.y >= p.y - 1 && s.tile.y <= p.y + p.height);
        expect(inside).toBe(false);
        expect(isReachable(map, map.entrance, s.tile)).toBe(true);
      }
    });

    it(`en ${spec.id}: abrir los atajos no mueve ninguna chispita (#237)`, () => {
      const open = (map.shortcuts ?? []).reduce((m, s) => openShortcut(m, s), map);
      expect(open.tiles).not.toEqual(map.tiles);
      expect(sparkSpots(open, spec.id)).toEqual(spots);
    });

    it(`en ${spec.id}: cada plantilla sale al menos dos veces`, () => {
      for (const t of SPARK_TEMPLATES) expect(spots.filter((s) => s.template === t).length).toBeGreaterThanOrEqual(2);
    });

    it(`en ${spec.id}: no hay ninguna media pantalla transitable sin nada a la vista (#120)`, () => {
      expect(emptyHalfScreens(map, [...spots.map((s) => s.tile), ...mapThings(map, spec.id)])).toEqual([]);
    });

    it(`en ${spec.id}: la regla aguanta con otras semillas del terreno`, () => {
      let empty = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const other = generateRegion(spec, seed);
        empty += emptyHalfScreens(other, [...sparkSpots(other, spec.id).map((s) => s.tile), ...mapThings(other, spec.id)]).length;
      }
      expect(empty).toBe(0);
    });

    it(`en ${spec.id}: el cofre sorpresa nunca tapa una chispita`, () => {
      const taken = new Set(spots.map((s) => `${s.tile.x},${s.tile.y}`));
      for (let d = 1; d <= 28; d++) {
        const spot = surpriseSpot(map, spec.id, `2027-02-${String(d).padStart(2, '0')}`);
        expect(spot).toBeDefined();
        if (spot) expect(taken.has(`${spot.x},${spot.y}`)).toBe(false);
      }
    });
  }
});

const value = (s: SparkStone): number => (s.op === undefined ? s.a : s.op === '+' ? s.a + (s.b ?? 0) : s.op === '−' ? s.a - (s.b ?? 0) : s.a * (s.b ?? 0));

/** Comprueba que un acertijo tiene solución, una sola, y números de su tramo. */
function checkPuzzle(p: SparkPuzzle): void {
  const max = SPARK_MAX[p.tier];
  const inRange = (n: number): void => {
    expect(Number.isInteger(n)).toBe(true);
    expect(n).toBeGreaterThanOrEqual(0);
    expect(n).toBeLessThanOrEqual(max);
  };
  const choices = (c: readonly number[], answer: number): void => {
    expect(c).toHaveLength(3);
    expect(new Set(c).size).toBe(3);
    expect(c).toContain(answer);
    c.forEach(inRange);
    expect(sparkAnswerOk(p, answer)).toBe(true);
    for (const other of c) if (other !== answer) expect(sparkAnswerOk(p, other)).toBe(false);
  };
  switch (p.template) {
    case 'count':
      expect(p.value).toBeGreaterThan(0);
      inRange(p.value);
      expect(p.answer).toBe(p.value);
      choices(p.choices, p.answer);
      // Hasta 2.º se cuentan puntos: como mucho 20.
      if (p.tier <= 1) expect(p.value).toBeLessThanOrEqual(20);
      break;
    case 'odd': {
      expect(p.stones).toHaveLength(4);
      const values = p.stones.map(value);
      p.stones.forEach((s, i) => expect(s.value).toBe(values[i]));
      const odd = values[p.answer] as number;
      expect(values.filter((v) => v === odd)).toHaveLength(1);
      expect(new Set(values.filter((v, i) => i !== p.answer)).size).toBe(1);
      expect(new Set(p.stones.map((s) => `${s.a}${s.op ?? ''}${s.b ?? ''}`)).size).toBe(4);
      for (const s of p.stones) {
        inRange(s.a);
        if (s.b !== undefined) inRange(s.b);
        inRange(s.value);
      }
      // Multiplicar, desde 3.º; restar, desde 1.º.
      if (p.tier <= 2) expect(p.stones.some((s) => s.op === '×')).toBe(false);
      if (p.tier === 0) expect(p.stones.some((s) => s.op === '−')).toBe(false);
      expect(sparkAnswerOk(p, p.answer)).toBe(true);
      break;
    }
    case 'series': {
      expect(p.numbers).toHaveLength(5);
      p.numbers.forEach(inRange);
      for (let i = 1; i < p.numbers.length; i++) {
        const prev = p.numbers[i - 1] as number;
        expect(p.numbers[i]).toBe(p.rule.kind === 'add' ? prev + p.rule.step : prev * 2);
      }
      expect(p.answer).toBe(p.numbers[p.hole]);
      expect(p.hole).toBeGreaterThan(0);
      if (p.tier <= 1) expect(p.hole).toBe(p.numbers.length - 1);
      if (p.tier < 4) expect(p.rule.kind).toBe('add');
      choices(p.choices, p.answer);
      break;
    }
    case 'order': {
      expect(p.numbers).toHaveLength(4);
      expect(new Set(p.numbers).size).toBe(4);
      p.numbers.forEach(inRange);
      expect([...p.answer]).toEqual([...p.numbers].sort((a, b) => a - b));
      expect(orderNext(p, [])).toBe(Math.min(...p.numbers));
      expect(orderNext(p, p.answer)).toBeUndefined();
      break;
    }
    case 'plates':
      inRange(p.left);
      inRange(p.right);
      expect(p.left).not.toBe(p.right);
      expect(Math.min(p.left, p.right)).toBeGreaterThan(0);
      expect(p.answer).toBe(Math.abs(p.left - p.right));
      // Hasta 1.º se ven las galletas: como mucho 10 por plato.
      if (p.tier <= 1) expect(Math.max(p.left, p.right)).toBeLessThanOrEqual(10);
      choices(p.choices, p.answer);
      break;
  }
}

describe('acertijos de las chispitas', () => {
  it('cada plantilla tiene solución y es de la edad del niño (miles de muestras)', () => {
    for (const template of SPARK_TEMPLATES) {
      for (const tier of TIERS) {
        for (let i = 0; i < 400; i++) {
          const p = sparkPuzzle({ id: `prueba:${i}`, template }, tier);
          expect(p.template).toBe(template);
          expect(p.tier).toBe(tier);
          checkPuzzle(p);
        }
      }
    }
  });

  it('misma chispita y mismo tramo → mismo acertijo', () => {
    for (const template of SPARK_TEMPLATES) {
      expect(sparkPuzzle({ id: 'pradera-uno:3', template }, 2)).toEqual(sparkPuzzle({ id: 'pradera-uno:3', template }, 2));
    }
  });

  it('las de los mapas de verdad también se pueden resolver', () => {
    for (const spec of REGIONS) {
      for (const spot of sparkSpots(generateRegion(spec, spec.seed), spec.id)) for (const tier of TIERS) checkPuzzle(sparkPuzzle(spot, tier));
    }
  });

  it('el tramo sale del curso (y sin curso, de la historia)', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((g) => sparkTier(g, 'young'))).toEqual([0, 1, 2, 3, 3, 4, 4]);
    expect(sparkTier(null, 'young')).toBe(1);
    expect(sparkTier(null, 'older')).toBe(3);
  });
});

describe('cambio con la abuela Tecla', () => {
  const fresh: WardrobeState = { owned: [], treasures: [], gems: [], xp: 0 };
  const found = (n: number): string[] => Array.from({ length: n }, (_, i) => `${REGIONS[i % 2]?.id}:${Math.floor(i / 2)}`);

  it('cinco objetos a 1, 2, 3, 5 y 8 chispitas, y hay chispitas de sobra para todos', () => {
    const pieces = sparkPieces();
    expect(pieces.map((p) => (p.get?.kind === 'sparks' ? p.get.price : -1))).toEqual([...SPARK_PRICES]);
    const total = SPARK_PRICES.reduce((a, b) => a + b, 0);
    expect(REGIONS.reduce((n, r) => n + sparksIn(r.id), 0)).toBeGreaterThan(total);
  });

  it('nada se compra con Cifras: no están en la tienda y la tienda no los vende', () => {
    const shop = new Set(shopPieces().map((p) => p.id));
    for (const p of sparkPieces()) {
      expect(shop.has(p.id)).toBe(false);
      expect(buyPiece(fresh, 1_000_000, p.id)).toEqual({ ok: false, reason: 'not-for-sale' });
    }
  });

  it('se cambia una vez, solo con chispitas suficientes, y no muta nada', () => {
    const [cheap, , third] = sparkPieces();
    if (!cheap || !third) throw new Error('faltan objetos');
    expect(exchangeSparks(fresh, [], cheap.id)).toEqual({ ok: false, reason: 'sparks' });
    const have = found(4);
    const r = exchangeSparks(fresh, have, third.id);
    expect(r).toEqual({ ok: true, owned: [third.id], left: 1 });
    expect(fresh.owned).toEqual([]);
    if (!r.ok) return;
    const after = { ...fresh, owned: r.owned };
    expect(exchangeSparks(after, have, third.id)).toEqual({ ok: false, reason: 'owned' });
    expect(sparkBalance(have, r.owned)).toBe(1);
    expect(exchangeSparks(after, have, cheap.id)).toEqual({ ok: true, owned: [third.id, cheap.id], left: 0 });
    expect(exchangeSparks(fresh, have, 'gorra-azul')).toEqual({ ok: false, reason: 'not-for-sparks' });
  });

  it('las chispitas que quedan nunca bajan de 0', () => {
    expect(sparkBalance([], sparkPieces().map((p) => p.id))).toBe(0);
  });

  it('lee lo guardado: solo chispitas que existen y sin repetir', () => {
    // Cada región, hasta su número de chispitas (Pradera 12, Bosque 22 con el rincón de #254).
    expect(parseSparkIds(['pradera-uno:0', 'pradera-uno:0', 'pradera-uno:12', 'bosque-decenas:21', 'bosque-decenas:22', 'luna:1', 3, 'pradera-uno'])).toEqual(['pradera-uno:0', 'bosque-decenas:21']);
    expect(parseSparkIds('nada')).toEqual([]);
    expect(sparksFoundIn(['pradera-uno:0', 'pradera-uno:4', 'bosque-decenas:1'], 'pradera-uno')).toBe(2);
  });

  it('los objetos cambiados se guardan con lo demás que tiene', () => {
    const ids = sparkPieces().map((p) => p.id);
    expect(parseOwned(ids)).toEqual(ids);
    for (const id of ids) expect(getPiece(id)).toBeDefined();
  });
});
