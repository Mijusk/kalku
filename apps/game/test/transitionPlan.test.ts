import { describe, expect, it } from 'vitest';
import { curtainPlan, MOTION_MS, panelFrames, sheetFrames } from '../src/ui/transitionPlan';

describe('transiciones entre pantallas', () => {
  it('la primera carga no se anima', () => {
    expect(curtainPlan(undefined, 'title', 'full').close).toBe('none');
    expect(curtainPlan('boot', 'title', 'full')).toEqual({ close: 'none', open: 'none', closeMs: 0, openMs: 0 });
  });

  it('entre pantallas, cortina que se funde: salir más rápido que entrar', () => {
    const plan = curtainPlan('title', 'grade', 'full');
    expect(plan.close).toBe('fade');
    expect(plan.open).toBe('fade');
    expect(plan.closeMs).toBeLessThan(plan.openMs);
  });

  it('el círculo solo se cierra al entrar en un combate andando y se abre al volver', () => {
    expect(curtainPlan('world', 'battle', 'full').close).toBe('iris');
    expect(curtainPlan('castle', 'battle', 'full').close).toBe('iris');
    expect(curtainPlan('world', 'battle', 'full').open).toBe('fade');
    expect(curtainPlan('battle', 'world', 'full').open).toBe('iris');
    expect(curtainPlan('battle', 'world', 'full').close).toBe('fade');
    expect(curtainPlan('boot', 'battle', 'full').close).toBe('none');
    expect(curtainPlan('world', 'collection', 'full').close).toBe('fade');
  });

  it('con «reducir movimiento» todo es un fundido corto, sin círculo ni deslizamientos', () => {
    const plan = curtainPlan('world', 'battle', 'less');
    expect(plan).toEqual({ close: 'fade', open: 'fade', closeMs: MOTION_MS.reduced, openMs: MOTION_MS.reduced });
    for (const { frames } of [sheetFrames('in', 'less'), sheetFrames('out', 'less'), panelFrames('right', 'less')]) {
      for (const f of frames) expect(f.transform).toBeUndefined();
    }
  });

  it('nada hace esperar más de 0,3 s en un sentido', () => {
    for (const ms of Object.entries(MOTION_MS).filter(([k]) => k !== 'slowHint').map(([, v]) => v)) expect(ms).toBeLessThanOrEqual(300);
    for (const [from, to] of [['world', 'battle'], ['battle', 'world'], ['title', 'grade']] as const) {
      const plan = curtainPlan(from, to, 'full');
      expect(plan.closeMs + plan.openMs).toBeLessThanOrEqual(500);
    }
  });

  it('las ventanas entran desde la derecha y se van hacia la derecha', () => {
    expect(sheetFrames('in', 'full').frames[0]?.transform).toMatch(/^translateX\(\d/);
    expect(sheetFrames('out', 'full').frames.at(-1)?.transform).toMatch(/^translateX\(\d/);
    expect(sheetFrames('out', 'full').frames.at(-1)?.opacity).toBe(0);
  });
});
