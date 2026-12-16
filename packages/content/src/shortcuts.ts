import type { Localized } from '@kalku/exercises';
import type { PlacedShortcut, ShortcutSpec } from '@kalku/world';
import type { ToolId } from './story/story.js';
import { parseKnownIds } from './zones.js';

/**
 * Atajos con sello (#237; acta del debate del mapa, tema 5): un paso corto por
 * donde ahora no se pasa (el río, un barranco) que se abre una vez, con el
 * puzle de la herramienta de un sello. Dos por región: uno con la herramienta
 * de la región y otro con una de más adelante (en el Lago, que es la última
 * región, con una de antes: debate de la parte 3). Dónde va cada uno lo decide
 * el generador del mapa (`@kalku/world`, `RegionSpec.shortcuts`); aquí, con qué
 * se abre y cómo se llama. Ninguno hace falta para acabar (#205): solo acortan.
 */
export interface ShortcutDefinition {
  /** El mismo id que en `RegionSpec.shortcuts` del mapa. */
  readonly id: string;
  readonly region: string;
  readonly name: Localized;
  /** Con qué se abre (su puzle es el de la herramienta, `TOOLS[tool].puzzle`). */
  readonly tool: ToolId;
}

export const SHORTCUTS: readonly ShortcutDefinition[] = [
  { id: 'atajo-pradera-tablones', region: 'pradera-uno', name: { es: 'Puente de tablones', ca: 'Pont de taulons' }, tool: 'plank' },
  { id: 'atajo-pradera-piedras', region: 'pradera-uno', name: { es: 'Piedras del río', ca: 'Pedres del riu' }, tool: 'boots' },
  { id: 'atajo-bosque-cuerda', region: 'bosque-decenas', name: { es: 'Cuerda del barranco', ca: 'Corda del barranc' }, tool: 'rope' },
  { id: 'atajo-bosque-piedras', region: 'bosque-decenas', name: { es: 'Piedras del río', ca: 'Pedres del riu' }, tool: 'boots' },
  { id: 'atajo-montes-saltos', region: 'montes-tablas', name: { es: 'Piedras de saltos', ca: 'Pedres de salts' }, tool: 'boots' },
  { id: 'atajo-montes-compuerta', region: 'montes-tablas', name: { es: 'Compuerta del arroyo', ca: 'Comporta del rierol' }, tool: 'basket' },
  { id: 'atajo-lago-compuerta', region: 'lago-reparto', name: { es: 'Compuerta del lago', ca: "Comporta de l'estany" }, tool: 'basket' },
  // Hasta el 15 dic era de tablones (el Lago era la última región); ahora, la balanza del Valle baja un puente de contrapeso.
  { id: 'atajo-lago-tablones', region: 'lago-reparto', name: { es: 'Puente de contrapeso', ca: 'Pont de contrapès' }, tool: 'scale' },
  { id: 'atajo-valle-balanza', region: 'valle-mercado', name: { es: 'Puente de la balanza', ca: 'Pont de la balança' }, tool: 'scale' },
  // Hasta el 15 dic era de tablones (el Valle era la última región); ahora, las baldosas del espejo hacen el puente.
  { id: 'atajo-valle-tablones', region: 'valle-mercado', name: { es: 'Puente de baldosas', ca: 'Pont de rajoles' }, tool: 'shapes' },
  { id: 'atajo-costa-formas', region: 'costa-espejos', name: { es: 'Puente de baldosas', ca: 'Pont de rajoles' }, tool: 'shapes' },
  // Hasta el 15 dic era de contrapeso (la Costa era la última región); ahora, el viento de las Cumbres empuja el puente colgante.
  { id: 'atajo-costa-balanza', region: 'costa-espejos', name: { es: 'Puente colgante', ca: 'Pont penjant' }, tool: 'wind' },
  { id: 'atajo-cumbres-viento', region: 'cumbres-viento', name: { es: 'Puente colgante', ca: 'Pont penjant' }, tool: 'wind' },
  { id: 'atajo-cumbres-baldosas', region: 'cumbres-viento', name: { es: 'Puente de baldosas', ca: 'Pont de rajoles' }, tool: 'shapes' },
];

/** Los atajos de una región. */
export function shortcutsIn(region: string): ShortcutDefinition[] {
  return SHORTCUTS.filter((s) => s.region === region);
}

export function getShortcut(id: string): ShortcutDefinition | undefined {
  return SHORTCUTS.find((s) => s.id === id);
}

/** Atajos abiertos (ids), de los que existen. Solo se suman: lo abierto sigue abierto. */
export function parseShortcuts(raw: unknown): string[] {
  return parseKnownIds(raw, new Set(SHORTCUTS.map((s) => s.id)));
}

/**
 * Si una herramienta puede abrir lo que cruza un atajo: los tablones y la
 * cesta (una compuerta) la balanza (un puente levadizo con contrapeso) las baldosas del espejo (un puente de baldosas) y el viento (un puente colgante), el agua; las botas, piedras sobre el agua o un
 * barranco; la cuerda, un barranco; Trufa, una fila de árboles (zarzas); el
 * poder de quitar bloques, rocas.
 */
export function toolOpens(tool: ToolId, spot: Pick<PlacedShortcut, 'barrier' | 'opensTo'>): boolean {
  switch (tool) {
    case 'plank':
    case 'basket':
    case 'scale':
    case 'shapes':
    case 'wind':
      return spot.barrier === 'water' && spot.opensTo === 'path';
    case 'boots':
      return (spot.barrier === 'water' && spot.opensTo === 'ford') || spot.barrier === 'cliff';
    case 'rope':
      return spot.barrier === 'cliff';
    case 'trufa':
      return spot.barrier === 'trees';
    case 'block':
    case 'split':
      return spot.barrier === 'rocks';
  }
}

/** Comprueba los atajos contra los del mapa: los mismos ids, nombres en es y ca, y una herramienta que abre lo que cruzan. */
export function validateShortcuts(specs: readonly { readonly id: string; readonly shortcuts?: readonly ShortcutSpec[] }[], defs: readonly ShortcutDefinition[] = SHORTCUTS): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const d of defs) {
    if (ids.has(d.id)) errors.push(`Atajo repetido: ${d.id}`);
    ids.add(d.id);
    if (!d.name.es.trim() || !d.name.ca.trim()) errors.push(`Atajo ${d.id}: falta el nombre en es o ca`);
    const spec = specs.find((r) => r.id === d.region)?.shortcuts?.find((s) => s.id === d.id);
    if (!spec) {
      errors.push(`Atajo ${d.id}: no está en el mapa de ${d.region}`);
      continue;
    }
    const opensTo = spec.barrier === 'cliff' ? 'stairs' : spec.barrier === 'water' && spec.ford === true ? 'ford' : 'path';
    if (!toolOpens(d.tool, { barrier: spec.barrier, opensTo })) errors.push(`Atajo ${d.id}: ${d.tool} no abre ${spec.barrier}`);
  }
  for (const r of specs) for (const s of r.shortcuts ?? []) if (!ids.has(s.id)) errors.push(`Atajo del mapa sin datos: ${s.id}`);
  return errors;
}
