/**
 * Etiquetas de números encima del dibujo (el puente, la balanza, el río…).
 * El dibujo va en el canvas, pero los números van en HTML con letra redonda
 * y clara (docs/DECISIONS.md), colocados sobre su punto del juego. Se
 * recolocan solos si cambia el tamaño de la pantalla.
 */
export type TagKind = 'plain' | 'missing' | 'start' | 'small' | 'sign';

export interface CanvasTag {
  /** Identificador estable, para no rehacer la etiqueta en cada cambio. */
  id: string;
  text: string;
  /** Punto del juego (coordenadas de Phaser) donde va el centro de la etiqueta. */
  x: number;
  y: number;
  kind?: TagKind;
}

/** Tamaño de letra en píxeles del juego, antes de escalar a la pantalla. */
const FONT: Record<TagKind, number> = { plain: 11, missing: 12, start: 10, small: 8, sign: 12 };

export class CanvasTags {
  private readonly nodes = new Map<string, HTMLElement>();
  private items: readonly CanvasTag[] = [];
  private lastRect = '';

  /** `gameWidth`: ancho del juego, o una función si cambia (el mapa y el castillo toman la forma de la pantalla). */
  constructor(private readonly gameWidth: number | (() => number)) {}

  /** Pone exactamente estas etiquetas (crea, cambia o quita las que haga falta). */
  set(items: readonly CanvasTag[]): void {
    const host = document.getElementById('game');
    if (!host) return;
    const keep = new Set(items.map((t) => t.id));
    for (const [id, node] of this.nodes) {
      if (!keep.has(id)) {
        node.remove();
        this.nodes.delete(id);
      }
    }
    for (const item of items) {
      let node = this.nodes.get(item.id);
      if (!node) {
        node = document.createElement('div');
        node.setAttribute('aria-hidden', 'true');
        host.append(node);
        this.nodes.set(item.id, node);
      }
      node.className = `puzzle-tag puzzle-tag-${item.kind ?? 'plain'}`;
      if (node.textContent !== item.text) node.textContent = item.text;
    }
    this.items = items;
    this.lastRect = '';
    this.layout();
  }

  /** Recoloca las etiquetas si el canvas se ha movido o ha cambiado de tamaño (se llama en cada fotograma). */
  layout(): void {
    const host = document.getElementById('game');
    const canvas = host?.querySelector('canvas');
    if (!host || !canvas) return;
    const hostRect = host.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    const key = `${rect.left - hostRect.left},${rect.top - hostRect.top},${rect.width}`;
    if (key === this.lastRect) return;
    this.lastRect = key;
    const scale = rect.width / (typeof this.gameWidth === 'number' ? this.gameWidth : this.gameWidth());
    for (const item of this.items) {
      const node = this.nodes.get(item.id);
      if (!node) continue;
      node.style.left = `${rect.left - hostRect.left + item.x * scale}px`;
      node.style.top = `${rect.top - hostRect.top + item.y * scale}px`;
      node.style.fontSize = `${Math.max(11, Math.min(24, FONT[item.kind ?? 'plain'] * scale))}px`;
    }
  }

  destroy(): void {
    for (const node of this.nodes.values()) node.remove();
    this.nodes.clear();
    this.items = [];
  }
}
