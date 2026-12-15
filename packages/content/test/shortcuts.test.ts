import { describe, expect, it } from 'vitest';
import { generateRegion, REGIONS } from '@kalku/world';
import {
  getHidden,
  gridCellOf,
  HIDDEN_CHEST_COINS,
  HIDDEN_SECRETS,
  hiddenIn,
  mapGrid,
  MEDAL_CHEST_COINS,
  parseHidden,
  parseShortcuts,
  REGION_STORIES,
  regionIndex,
  SHORTCUTS,
  shortcutsIn,
  TOOLS,
  toolOpens,
  validateHidden,
  validateShortcuts,
  veletaClue,
} from '../src/index.js';

describe('atajos con sello (#237)', () => {
  it('cuadran con el mapa: los mismos ids, nombres en es y ca, y una herramienta que abre lo que cruzan', () => {
    expect(validateShortcuts(REGIONS)).toEqual([]);
  });

  it('dos por región: uno con la herramienta de la región y otro con una de más adelante (en la última región, de antes)', () => {
    const last = REGION_STORIES[REGION_STORIES.length - 1]?.id;
    for (const story of REGION_STORIES) {
      const list = shortcutsIn(story.id);
      expect(list, story.id).toHaveLength(2);
      const here = regionIndex(story.id);
      expect(list.some((s) => TOOLS[s.tool].region === story.id), story.id).toBe(true);
      const other = list.find((s) => TOOLS[s.tool].region !== story.id);
      expect(other, story.id).toBeDefined();
      if (!other) continue;
      if (story.id === last) expect(regionIndex(TOOLS[other.tool].region)).toBeLessThan(here);
      else expect(regionIndex(TOOLS[other.tool].region), story.id).toBeGreaterThan(here);
    }
  });

  it('en el mapa de verdad, cada atajo sale y su herramienta lo abre', () => {
    for (const spec of REGIONS) {
      const map = generateRegion(spec, spec.seed);
      for (const def of shortcutsIn(spec.id)) {
        const placed = map.shortcuts?.find((s) => s.id === def.id);
        expect(placed, def.id).toBeDefined();
        if (placed) expect(toolOpens(def.tool, placed), def.id).toBe(true);
      }
    }
  });

  it('el guardado: solo ids que existen, sin repetir', () => {
    expect(parseShortcuts(['atajo-lago-compuerta', 'atajo-lago-compuerta', 'atajo-luna', 3])).toEqual(['atajo-lago-compuerta']);
    expect(parseShortcuts('nada')).toEqual([]);
    expect(SHORTCUTS.length).toBe(12);
  });
});

describe('secretos escondidos (#238)', () => {
  it('cuadran con el mapa: tres por región, con nombre en es y ca', () => {
    expect(validateHidden(REGIONS)).toEqual([]);
    for (const story of REGION_STORIES) expect(hiddenIn(story.id), story.id).toHaveLength(3);
    expect(getHidden('escondido-lago-tunel')?.region).toBe('lago-reparto');
  });

  it('el cofre da menos Cifras que el de una medalla', () => {
    expect(HIDDEN_CHEST_COINS).toBeGreaterThan(0);
    expect(HIDDEN_CHEST_COINS).toBeLessThan(MEDAL_CHEST_COINS);
  });

  it('el guardado: solo ids que existen, sin repetir', () => {
    expect(parseHidden(['escondido-pradera-arbol', 'escondido-pradera-arbol', 'otro', null])).toEqual(['escondido-pradera-arbol']);
    expect(HIDDEN_SECRETS.length).toBe(18);
  });
});

describe('la cuadrícula y la veleta (#238)', () => {
  it('cuadros de media pantalla con letras y números, que cubren la parte de dentro del mapa', () => {
    for (const spec of REGIONS) {
      const map = generateRegion(spec, spec.seed);
      const grid = mapGrid(map);
      const inner = map.interior ?? { x: 0, y: 0, width: map.width, height: map.height };
      expect(grid.cells).toHaveLength(grid.columns * grid.rows);
      expect(grid.cells.reduce((n, c) => n + c.area.width * c.area.height, 0)).toBe(inner.width * inner.height);
      for (const c of grid.cells) {
        expect(c.area.width).toBeLessThanOrEqual(15);
        expect(c.area.height).toBeLessThanOrEqual(8);
      }
      expect(grid.cells[0]?.label).toBe('A1');
    }
  });

  it('la veleta señala el cuadro del primer secreto escondido que falta, y nada cuando ya están todos', () => {
    for (const spec of REGIONS) {
      const map = generateRegion(spec, spec.seed);
      const all = (map.hidden ?? []).map((h) => h.id);
      const first = veletaClue(map, []);
      expect(first?.hidden.id).toBe(all[0]);
      const p = first?.hidden.passage[0];
      if (!first || !p) throw new Error(spec.id);
      expect(first.cell).toEqual(gridCellOf(map, p));
      expect(p.x).toBeGreaterThanOrEqual(first.cell.area.x);
      expect(p.x).toBeLessThan(first.cell.area.x + first.cell.area.width);
      expect(veletaClue(map, all.slice(0, 1))?.hidden.id).toBe(all[1]);
      expect(veletaClue(map, all)).toBeUndefined();
    }
  });
});
