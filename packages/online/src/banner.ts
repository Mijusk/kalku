/**
 * El banderín de cada niño de la clase (debate del 28 dic 2026): un color y un
 * dibujo que no se repiten en la clase. Con 30 muñecos en la plaza, es como se
 * sabe quién es quién de un vistazo. Lo pone el juego, no se elige, para que
 * nadie se quede «el feo». El dibujo está en `@kalku/art` (`drawBanner`).
 */
export const BANNER_COLORS = ['amarillo', 'rosa', 'celeste', 'verde', 'morado', 'granate', 'marino'] as const;
export const BANNER_MOTIFS = ['luna', 'monte', 'flor', 'olas', 'hoja', 'ancla'] as const;

export type BannerColor = (typeof BANNER_COLORS)[number];
export type BannerMotif = (typeof BANNER_MOTIFS)[number];

/** Banderines distintos: tantos como niños caben en una clase, y sobran. */
export const BANNER_COUNT = BANNER_COLORS.length * BANNER_MOTIFS.length;

export interface Banner {
  readonly color: BannerColor;
  readonly motif: BannerMotif;
}

/**
 * El banderín número `n` (de 0 a 41). El color cambia en cada número y el
 * dibujo también, así los primeros de la clase se parecen lo menos posible.
 */
export function bannerAt(n: number): Banner {
  const i = ((Math.floor(n) % BANNER_COUNT) + BANNER_COUNT) % BANNER_COUNT;
  // 7 y 6 no tienen divisores comunes: (i mod 7, i mod 6) recorre las 42 parejas sin repetir ninguna.
  return { color: BANNER_COLORS[i % BANNER_COLORS.length] as BannerColor, motif: BANNER_MOTIFS[i % BANNER_MOTIFS.length] as BannerMotif };
}

/** El primer banderín libre a partir de `from`, o `undefined` si no queda ninguno. */
export function freeBanner(taken: ReadonlySet<number>, from = 0): number | undefined {
  for (let k = 0; k < BANNER_COUNT; k++) {
    const n = (((Math.floor(from) + k) % BANNER_COUNT) + BANNER_COUNT) % BANNER_COUNT;
    if (!taken.has(n)) return n;
  }
  return undefined;
}
