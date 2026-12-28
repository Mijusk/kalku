import { hex, newGrid, setPx, type Grid } from '@kalku/art';

/**
 * La tapa de olla de la abuela Tecla en el botón Escudo (remates de la
 * entrada, 14 dic 2026; acta en `debate-entrada/remates/acta.md`). Es la
 * misma tapa que para el borrado en la entrada y que se repinta en el
 * entrenamiento: el niño ve que su Escudo es esa tapa. Se dibuja por código,
 * de frente, en casillas de 1 px que el CSS agranda sin suavizar, con contorno oscuro,
 * luz arriba a la izquierda y un detalle de forma por color (el color nunca
 * es la única pista): azul lisa, roja con franja, dorada con remaches. En la
 * entrada, el hueco vacío: solo la silueta, a trazos.
 */
export type LidKind = 'blue' | 'red' | 'gold' | 'empty' | 'spent';

const W = 14;
const H = 14;
const OUTLINE = '#1b1b2a';

const PAINT: Readonly<Record<Exclude<LidKind, 'empty'>, { base: string; light: string; shade: string; detail: string }>> = {
  blue: { base: '#7fc8ff', light: '#d4eeff', shade: '#3f8fd0', detail: '#3f8fd0' },
  red: { base: '#ff7a6b', light: '#ffd2cb', shade: '#c4473a', detail: '#fff1d6' },
  // Gastada (los Escudos ya sacados en el Corro).
  spent: { base: '#b9bcc4', light: '#dcdee3', shade: '#8d9099', detail: '#8d9099' },
  gold: { base: '#ffd23f', light: '#fff4b8', shade: '#c9971a', detail: '#8a5a00' },
};

/** Distancia al centro de la tapa, en casillas. */
function radius(x: number, y: number): number {
  return Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2);
}

/**
 * ¿Esta casilla es de la tapa? Dibujada de frente (pulir mirando a Prodigy,
 * 20 dic 2026, acta punto 20): un escudo redondo con el asa en el centro. De
 * lado parecía una campana, igual que la campana del guardián.
 */
function inside(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < W && y < H && radius(x, y) <= 6.6;
}

/**
 * El pomo del centro: un botón redondo de 4 × 4 con brillo. Una barra oscura (como la tapa de la
 * entrada) se leía como un signo menos en el botón, y aquí los signos son de las cartas.
 */
function knob(x: number, y: number): boolean {
  const corner = (x === 5 || x === 8) && (y === 5 || y === 8);
  return x >= 5 && x <= 8 && y >= 5 && y <= 8 && !corner;
}

/** El brillo del pomo, arriba a la izquierda. */
function knobLight(x: number, y: number): boolean {
  return (x === 6 || x === 7) && (y === 6 || y === 7);
}

/** El color de una casilla de la tapa (`undefined`: transparente). */
function colorAt(kind: LidKind, x: number, y: number): string | undefined {
  if (!inside(x, y)) return undefined;
  const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
  if (kind === 'empty') return edge && (x + y) % 2 === 0 ? '#c9ccd6' : undefined;
  if (edge) return OUTLINE;
  const p = PAINT[kind];
  const r = radius(x, y);
  if (kind === 'gold' && ((x === 2 && y === 6) || (x === 11 && y === 7) || (x === 6 && y === 2) || (x === 7 && y === 11))) return p.detail;
  if (knob(x, y)) return knobLight(x, y) ? (x === 6 && y === 6 ? '#ffffff' : p.light) : OUTLINE;
  if (kind === 'red' && (y === 9 || y === 10) && r < 4.6) return p.detail;
  if (r > 4.6 && r <= 5.6) return x + y < H - 1 ? p.light : p.shade;
  return x + y < 8 ? p.light : p.base;
}

/** La tapa como dibujo de `@kalku/art`, para usarla donde va cualquier icono (`Glyph`). */
export function lidGrid(kind: LidKind): Grid {
  const g = newGrid(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const color = colorAt(kind, x, y);
      if (color) setPx(g, x, y, hex(color));
    }
  }
  return g;
}

const cache = new Map<LidKind, string | undefined>();

/** La tapa como imagen (data URL), o `undefined` si el navegador no puede dibujarla (entonces sale el icono del escudo). */
export function lidIconUrl(kind: LidKind): string | undefined {
  if (cache.has(kind)) return cache.get(kind);
  let url: string | undefined;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const color = colorAt(kind, x, y);
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
      url = canvas.toDataURL('image/png');
    }
  } catch {
    url = undefined;
  }
  cache.set(kind, url);
  return url;
}
