import { describe, expect, it } from 'vitest';
import { SKILLS } from '@kalku/exercises';
import { bandForGrade, COLD_OPEN_BOSS_HP, coldOpenStrikes, GRADES, SCENES, SCENES_OLDER, type SceneId } from '../src/index.js';

describe('primer minuto: el duelo contra el Borrón', () => {
  const order = SKILLS.map((s) => s.id);

  it('cada curso tiene dos cuentas de su nivel, la segunda igual o más difícil', () => {
    for (const grade of GRADES) {
      const [first, second] = coldOpenStrikes(grade, bandForGrade(grade));
      expect(order.indexOf(first.skill), `${grade}`).toBeGreaterThanOrEqual(0);
      expect(order.indexOf(second.skill), `${grade}`).toBeGreaterThanOrEqual(order.indexOf(first.skill));
      expect(first.strong).toBe(false);
      expect(second.strong).toBe(true);
    }
  });

  it('los pequeños empiezan con sumas hasta 10 y los mayores nunca con algo más difícil que las tablas fáciles', () => {
    expect(coldOpenStrikes(0, 'young')[0].skill).toBe('add-within-10');
    expect(coldOpenStrikes(1, 'young')[0].skill).toBe('add-within-10');
    const easyTables = order.indexOf('mult-3-4');
    for (const grade of GRADES) {
      for (const strike of coldOpenStrikes(grade, bandForGrade(grade))) expect(order.indexOf(strike.skill)).toBeLessThanOrEqual(easyTables);
    }
  });

  it('sin curso, según el tramo de la historia', () => {
    expect(coldOpenStrikes(null, 'young')).toEqual(coldOpenStrikes(1, 'young'));
    expect(coldOpenStrikes(null, 'older')).toEqual(coldOpenStrikes(3, 'older'));
  });

  it('las chispas apenas mueven la vida del Borrón: se nota que no basta', () => {
    const total = coldOpenStrikes(3, 'older').reduce((sum, s) => sum + s.damage, 0);
    expect(total / COLD_OPEN_BOSS_HP).toBeLessThan(0.1);
  });

  it('las escenas del duelo existen en los dos tramos y en los dos idiomas, sin apodo (aún no hay)', () => {
    const ids: SceneId[] = ['prologue', 'cold-open-wake', 'cold-open-hit', 'cold-open-eaten', 'cold-open-rescue'];
    for (const scenes of [SCENES, SCENES_OLDER]) {
      for (const id of ids) {
        expect(scenes[id].length, id).toBeGreaterThan(0);
        for (const line of scenes[id]) {
          expect(line.text.es, id).not.toContain('{apodo}');
          expect(line.text.ca, id).not.toContain('{apodo}');
        }
      }
    }
  });

  it('se llega al duelo enseguida: el prólogo son dos viñetas', () => {
    expect(SCENES.prologue).toHaveLength(2);
    expect(SCENES_OLDER.prologue).toHaveLength(2);
  });
});
