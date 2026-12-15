/**
 * La tapa de olla de la abuela Tecla en el botón Escudo (remates de la
 * entrada, 14 dic 2026; acta en `debate-entrada/remates/acta.md`). Es la
 * misma tapa que para el borrado en la entrada y que se repinta en el
 * entrenamiento: el niño ve que su Escudo es esa tapa. Se dibuja por código,
 * en casillas de 1 px que el CSS agranda sin suavizar, con contorno oscuro,
 * luz arriba a la izquierda y un detalle de forma por color (el color nunca
 * es la única pista): azul lisa, roja con franja, dorada con remaches. En la
 * entrada, el hueco vacío: solo la silueta, a trazos.
 */
export type LidKind = 'blue' | 'red' | 'gold' | 'empty';

const W = 16;
const H = 12;
const OUTLINE = '#1b1b2a';

const PAINT: Readonly<Record<Exclude<LidKind, 'empty'>, { base: string; light: string; shade: string; detail: string }>> = {
  blue: { base: '#7fc8ff', light: '#d4eeff', shade: '#3f8fd0', detail: '#3f8fd0' },
  red: { base: '#ff7a6b', light: '#ffd2cb', shade: '#c4473a', detail: '#fff1d6' },
  gold: { base: '#ffd23f', light: '#fff4b8', shade: '#c9971a', detail: '#8a5a00' },
};

/** ¿Esta casilla es de la tapa? Una cúpula baja con su borde y el asa arriba. */
function inside(x: number, y: number): boolean {
  if (y === 10 || y === 11) return x >= 0 && x < W && !(y === 11 && (x === 0 || x === W - 1));
  if (y >= 1 && y <= 2) return x >= 6 && x <= 9;
  const dx = (x + 0.5 - W / 2) / (W / 2 - 0.5);
  const dy = (y + 0.5 - 10.5) / 7;
  return y >= 3 && y < 10 && dx * dx + dy * dy <= 1;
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
          if (!inside(x, y)) continue;
          const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
          let color: string | undefined;
          if (kind === 'empty') color = edge && (x + y) % 2 === 0 ? '#c9ccd6' : undefined;
          else {
            const p = PAINT[kind];
            if (edge) color = OUTLINE;
            else if (y === 10) color = p.shade;
            else if (x < 6 && y < 7) color = p.light;
            else color = p.base;
            if (!edge && kind === 'red' && y === 7) color = p.detail;
            if (!edge && kind === 'gold' && y === 8 && (x === 3 || x === 8 || x === 12)) color = p.detail;
            if (!edge && kind === 'blue' && y === 4 && x >= 7 && x <= 8) color = p.detail;
          }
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
