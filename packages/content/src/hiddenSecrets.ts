import type { Localized } from '@kalku/exercises';
import type { HiddenSpec, PlacedHidden, Point, RegionMap } from '@kalku/world';
import { HALF_SCREEN } from './mapSpots.js';
import { parseKnownIds } from './zones.js';

/**
 * Secretos escondidos (#238; acta del debate del mapa, tema 5): tres por
 * región, que solo encuentra quien busca. Un claro con un cofre detrás de un
 * árbol hueco, de un mirador o de una cascada, o un túnel entre dos bocas.
 * Dónde va cada uno lo decide el generador (`RegionSpec.hidden`); aquí, cómo
 * se llama. Ninguno hace falta para acabar.
 *
 * En Aventura (8–12 años), la pantalla de mapa tiene una cuadrícula con letras
 * (columnas) y números (filas), de media pantalla cada cuadro, y la veleta
 * señala el cuadro del primer secreto escondido que falta: buscar cabe siempre
 * en una pantalla (debate de la parte 3).
 */
export interface HiddenDefinition {
  /** El mismo id que en `RegionSpec.hidden` del mapa. */
  readonly id: string;
  readonly region: string;
  readonly name: Localized;
}

/** Cifras del cofre de un secreto escondido (o por pasar el túnel la primera vez). Menos que el de una medalla (30). */
export const HIDDEN_CHEST_COINS = 20;

export const HIDDEN_SECRETS: readonly HiddenDefinition[] = [
  { id: 'escondido-pradera-arbol', region: 'pradera-uno', name: { es: 'Árbol hueco', ca: 'Arbre buit' } },
  { id: 'escondido-pradera-cascada', region: 'pradera-uno', name: { es: 'Detrás de la cascada', ca: 'Darrere la cascada' } },
  { id: 'escondido-pradera-tunel', region: 'pradera-uno', name: { es: 'Madriguera', ca: 'Cau' } },
  { id: 'escondido-bosque-arbol', region: 'bosque-decenas', name: { es: 'Árbol hueco', ca: 'Arbre buit' } },
  { id: 'escondido-bosque-mirador', region: 'bosque-decenas', name: { es: 'Mirador del norte', ca: 'Mirador del nord' } },
  { id: 'escondido-bosque-tunel', region: 'bosque-decenas', name: { es: 'Túnel del corazón', ca: 'Túnel del cor' } },
  { id: 'escondido-montes-mirador', region: 'montes-tablas', name: { es: 'Mirador de la cima', ca: 'Mirador del cim' } },
  { id: 'escondido-montes-pino', region: 'montes-tablas', name: { es: 'Pino hueco', ca: 'Pi buit' } },
  { id: 'escondido-montes-tunel', region: 'montes-tablas', name: { es: 'Túnel del roquedal', ca: 'Túnel del rocam' } },
  { id: 'escondido-lago-cascada', region: 'lago-reparto', name: { es: 'Detrás de la cascada', ca: 'Darrere la cascada' } },
  { id: 'escondido-lago-arbol', region: 'lago-reparto', name: { es: 'Árbol hueco', ca: 'Arbre buit' } },
  { id: 'escondido-lago-tunel', region: 'lago-reparto', name: { es: 'Túnel de la gruta', ca: 'Túnel de la gruta' } },
  { id: 'escondido-valle-arbol', region: 'valle-mercado', name: { es: 'Árbol hueco de los telares', ca: 'Arbre buit dels telers' } },
  { id: 'escondido-valle-cascada', region: 'valle-mercado', name: { es: 'Detrás de la cascada', ca: 'Darrere la cascada' } },
  { id: 'escondido-valle-tunel', region: 'valle-mercado', name: { es: 'Túnel de los bancales', ca: 'Túnel dels bancals' } },
  { id: 'escondido-costa-arbol', region: 'costa-espejos', name: { es: 'Árbol hueco de las dunas', ca: 'Arbre buit de les dunes' } },
  { id: 'escondido-costa-cascada', region: 'costa-espejos', name: { es: 'Detrás de la cascada', ca: 'Darrere la cascada' } },
  { id: 'escondido-costa-tunel', region: 'costa-espejos', name: { es: 'Túnel del acantilado', ca: 'Túnel del penya-segat' } },
  { id: 'escondido-cumbres-mirador', region: 'cumbres-viento', name: { es: 'Mirador de la cima', ca: 'Mirador del cim' } },
  { id: 'escondido-cumbres-pino', region: 'cumbres-viento', name: { es: 'Pino hueco de los pastos', ca: 'Pi buit de les pastures' } },
  { id: 'escondido-cumbres-tunel', region: 'cumbres-viento', name: { es: 'Túnel del collado', ca: 'Túnel del coll' } },
];

export function hiddenIn(region: string): HiddenDefinition[] {
  return HIDDEN_SECRETS.filter((h) => h.region === region);
}

export function getHidden(id: string): HiddenDefinition | undefined {
  return HIDDEN_SECRETS.find((h) => h.id === id);
}

/** Secretos escondidos ya encontrados (ids), de los que existen. Solo se suman. */
export function parseHidden(raw: unknown): string[] {
  return parseKnownIds(raw, new Set(HIDDEN_SECRETS.map((h) => h.id)));
}

/** Un cuadro de la cuadrícula de la pantalla de mapa: su letra (columna), su número (fila) y lo que ocupa. */
export interface GridCell {
  readonly column: string;
  readonly row: number;
  readonly label: string;
  readonly area: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * La cuadrícula de la pantalla de mapa: cuadros de media pantalla
 * (`HALF_SCREEN`, 15 × 8 casillas) sobre la parte de dentro del mapa (sin el
 * borde), con letras de izquierda a derecha y números de arriba abajo.
 */
export function mapGrid(map: Pick<RegionMap, 'width' | 'height' | 'interior'>): { columns: number; rows: number; cells: GridCell[] } {
  const area = map.interior ?? { x: 0, y: 0, width: map.width, height: map.height };
  const columns = Math.ceil(area.width / HALF_SCREEN.width);
  const rows = Math.ceil(area.height / HALF_SCREEN.height);
  const cells: GridCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const x = area.x + c * HALF_SCREEN.width;
      const y = area.y + r * HALF_SCREEN.height;
      const column = LETTERS[c] ?? '?';
      cells.push({ column, row: r + 1, label: `${column}${r + 1}`, area: { x, y, width: Math.min(HALF_SCREEN.width, area.x + area.width - x), height: Math.min(HALF_SCREEN.height, area.y + area.height - y) } });
    }
  }
  return { columns, rows, cells };
}

/** El cuadro de la cuadrícula donde cae un punto (el del borde, el cuadro más cercano). */
export function gridCellOf(map: Pick<RegionMap, 'width' | 'height' | 'interior'>, p: Point): GridCell | undefined {
  const { cells } = mapGrid(map);
  const area = map.interior ?? { x: 0, y: 0, width: map.width, height: map.height };
  const x = Math.min(Math.max(p.x, area.x), area.x + area.width - 1);
  const y = Math.min(Math.max(p.y, area.y), area.y + area.height - 1);
  return cells.find((c) => x >= c.area.x && x < c.area.x + c.area.width && y >= c.area.y && y < c.area.y + c.area.height);
}

/** Lo que dice la veleta: el cuadro del primer secreto escondido de la región que aún no ha encontrado (undefined si ya los tiene todos). */
export function veletaClue(map: Pick<RegionMap, 'width' | 'height' | 'interior' | 'hidden'>, found: readonly string[]): { hidden: PlacedHidden; cell: GridCell } | undefined {
  const next = (map.hidden ?? []).find((h) => !found.includes(h.id));
  const at = next?.passage[0];
  if (!next || !at) return undefined;
  const cell = gridCellOf(map, at);
  return cell ? { hidden: next, cell } : undefined;
}

/** Comprueba los secretos escondidos contra los del mapa: los mismos ids y nombres en es y ca. */
export function validateHidden(specs: readonly { readonly id: string; readonly hidden?: readonly HiddenSpec[] }[], defs: readonly HiddenDefinition[] = HIDDEN_SECRETS): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const d of defs) {
    if (ids.has(d.id)) errors.push(`Secreto escondido repetido: ${d.id}`);
    ids.add(d.id);
    if (!d.name.es.trim() || !d.name.ca.trim()) errors.push(`Secreto escondido ${d.id}: falta el nombre en es o ca`);
    if (!specs.find((r) => r.id === d.region)?.hidden?.some((h) => h.id === d.id)) errors.push(`Secreto escondido ${d.id}: no está en el mapa de ${d.region}`);
  }
  for (const r of specs) for (const h of r.hidden ?? []) if (!ids.has(h.id)) errors.push(`Secreto escondido del mapa sin datos: ${h.id}`);
  return errors;
}
