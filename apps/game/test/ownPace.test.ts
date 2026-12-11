import { describe, expect, it } from 'vitest';
import { castleExamQueue, EXAM_HALF } from '@kalku/content';
import { defaultProgress, fromServerRows, parseProgress, toServerRows } from '../src/progress';
import { applyClassOwnPace, fetchClassOwnPace, ownPaceOn, voiceOn } from '../src/ownPace';

/**
 * «A mi ritmo» (#262): un sí/no de la familia o del docente, sin motivo. Por
 * fuera se ve igual; cambia la voz, la prueba y los corazones.
 *
 * El orden importa: `applyClassOwnPace` recuerda lo último que dijo el servidor.
 */
describe('«a mi ritmo» (#262)', () => {
  it('apagado por defecto, y un guardado viejo sin el campo sigue apagado', () => {
    const p = defaultProgress();
    expect(p.settings.ownPace).toBe(false);
    expect(p.settings.ownPaceClass).toBe(false);
    expect(ownPaceOn(p)).toBe(false);
    const { ownPace: _a, ownPaceClass: _b, ...old } = p.settings;
    expect(ownPaceOn(parseProgress({ ...p, settings: old }))).toBe(false);
    expect(parseProgress({ ...p, settings: { ...p.settings, ownPace: 'sí' } }).settings.ownPace).toBe(false);
  });

  it('la familia lo enciende en «Para adultos»: y la voz va siempre', () => {
    const p = defaultProgress();
    p.settings = { ...p.settings, ownPace: true, autoVoice: false };
    expect(ownPaceOn(p)).toBe(true);
    expect(voiceOn(p)).toBe(true);
  });

  it('sin «a mi ritmo», la voz es la de Ajustes', () => {
    const p = defaultProgress();
    p.settings = { ...p.settings, autoVoice: false };
    expect(voiceOn(p)).toBe(false);
    p.settings = { ...p.settings, autoVoice: true };
    expect(voiceOn(p)).toBe(true);
  });

  it('sin red no cambia nada', () => {
    const p = defaultProgress();
    expect(applyClassOwnPace(p, undefined)).toBe(false);
    expect(p.settings.ownPaceClass).toBe(false);
  });

  it('lo enciende el docente: se apunta en la partida y manda sobre lo guardado', () => {
    const p = defaultProgress();
    expect(applyClassOwnPace(p, true)).toBe(true);
    expect(p.settings.ownPaceClass).toBe(true);
    expect(ownPaceOn(p)).toBe(true);
    // Otra escena con la partida vieja en memoria también lo ve encendido.
    expect(ownPaceOn(defaultProgress())).toBe(true);
    expect(applyClassOwnPace(p, true)).toBe(false);
  });

  it('el docente lo apaga, pero lo que encendió la familia sigue', () => {
    const p = defaultProgress();
    p.settings = { ...p.settings, ownPace: true, ownPaceClass: true };
    expect(applyClassOwnPace(p, false)).toBe(true);
    expect(p.settings.ownPaceClass).toBe(false);
    expect(ownPaceOn(p)).toBe(true);
    expect(ownPaceOn({ settings: { ...p.settings, ownPace: false } })).toBe(false);
  });

  it('pregunta al servidor solo un sí/no y, si algo falla, no sabe nada', async () => {
    const ok = { rpc: () => Promise.resolve({ data: true, error: null }) };
    const bad = { rpc: () => Promise.resolve({ data: null, error: { message: 'x' } }) };
    const odd = { rpc: () => Promise.resolve({ data: 'sí', error: null }) };
    const down = { rpc: () => Promise.reject(new Error('sin red')) };
    expect(await fetchClassOwnPace(ok)).toBe(true);
    expect(await fetchClassOwnPace(bad)).toBeUndefined();
    expect(await fetchClassOwnPace(odd)).toBeUndefined();
    expect(await fetchClassOwnPace(down)).toBeUndefined();
    expect(await fetchClassOwnPace(null)).toBeUndefined();
  });

  it('la mitad de la prueba se guarda, viaja al servidor y vuelve; si es rara, se descarta', () => {
    const queue = castleExamQueue('castillo-sumas', 3);
    const half = { id: 'prueba-1', castle: 'castillo-sumas', queue, answers: queue.slice(0, EXAM_HALF).map((skill) => ({ skill, firstTry: true })) };
    const p = { ...defaultProgress(), examHalf: half };
    expect(parseProgress(JSON.parse(JSON.stringify(p))).examHalf).toEqual(half);
    const { extra, rows } = toServerRows(p);
    expect(fromServerRows(extra, rows).examHalf).toEqual(half);
    expect(parseProgress({ ...p, examHalf: { ...half, answers: [] } }).examHalf).toBeNull();
    expect(defaultProgress().examHalf).toBeNull();
  });
});
