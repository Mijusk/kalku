import { describe, expect, it } from 'vitest';
import { GUARD_MS, tapCounts } from '../src/ui/tapGuard';

/** Qué toques cuentan, si caen en estos momentos (ms) desde que sale la pantalla. */
const counted = (times: readonly number[]): number[] => times.filter((t, i) => tapCounts(t, i === 0 ? Infinity : t - (times[i - 1] ?? 0)));

describe('toques que se escapan de la pantalla anterior', () => {
  it('un doble toque no pulsa nada de la pantalla nueva', () => {
    expect(counted([50])).toEqual([]);
    expect(counted([700])).toEqual([]);
  });

  it('una ráfaga que empezó antes no cuenta, pero el toque siguiente sí', () => {
    expect(counted([100, 400, 700, 1000])).toEqual([]);
    expect(counted([100, 400, 700, 1300])).toEqual([1300]);
  });

  it('quien mira y toca una vez no nota nada', () => {
    expect(counted([800])).toEqual([800]);
    expect(counted([2500])).toEqual([2500]);
  });

  it('nadie se queda sin poder tocar, aunque no pare', () => {
    const taps = Array.from({ length: 12 }, (_, i) => i * 200);
    expect(counted(taps)[0]).toBe(GUARD_MS);
  });
});
