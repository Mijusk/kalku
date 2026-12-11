import { createProfile } from '@kalku/exercises';
import { describe, expect, it } from 'vitest';
import {
  CALM,
  FRUSTRATION,
  SCENES,
  SCENES_OLDER,
  STOP_BELL,
  easierSkill,
  isFrustrated,
  missesYouSadly,
  moodAskDue,
  moodOffers,
  newStopBell,
  noteCorrect,
  noteMiss,
  noteTap,
  snoozeStopBell,
  stopBellDue,
} from '../src/index.js';

const MIN = 60_000;

describe('detector de frustración (#263)', () => {
  it('tres fallos rápidos seguidos lo hacen saltar', () => {
    let s = CALM;
    s = noteMiss(s, 1200);
    s = noteMiss(s, 900);
    expect(isFrustrated(s)).toBe(false);
    s = noteMiss(s, 1500);
    expect(isFrustrated(s)).toBe(true);
  });

  it('un fallo pensado o un acierto lo vuelven a cero', () => {
    let s = noteMiss(noteMiss(CALM, 1000), 1000);
    s = noteMiss(s, FRUSTRATION.fastMissMs + 1);
    expect(s.fastMisses).toBe(0);
    s = noteMiss(noteMiss(CALM, 1000), 1000);
    expect(noteCorrect()).toEqual(CALM);
  });

  it('ser lento nunca cuenta como frustración', () => {
    let s = CALM;
    for (let i = 0; i < 20; i++) s = noteMiss(s, 30_000);
    expect(isFrustrated(s)).toBe(false);
  });

  it('ocho toques en 2,5 s son toques al azar; espaciados, no', () => {
    let s = CALM;
    for (let i = 0; i < FRUSTRATION.taps; i++) s = noteTap(s, i * 200);
    expect(isFrustrated(s)).toBe(true);
    let slow = CALM;
    for (let i = 0; i < 30; i++) slow = noteTap(slow, i * 600);
    expect(isFrustrated(slow)).toBe(false);
  });

  it('no muta el estado que recibe', () => {
    const s = { fastMisses: 1, taps: [1] };
    noteMiss(s, 100);
    noteTap(s, 200);
    expect(s).toEqual({ fastMisses: 1, taps: [1] });
  });

  it('la cuenta fácil nunca es más difícil que la de ahora', () => {
    const p = createProfile();
    expect(easierSkill(p, 'add-within-10')).toBe('add-within-10');
    expect(easierSkill(p, 'sub-within-20-borrow')).toBe('add-within-20-carry');
    p['add-within-10'] = { ...p['add-within-10'], mastery: 90 };
    p['sub-within-10'] = { ...p['sub-within-10'], mastery: 80 };
    expect(easierSkill(p, 'mult-6-7')).toBe('sub-within-10');
  });
});

describe('campana de parar (#263)', () => {
  it('Brote a los 15 minutos, Aventura a los 30', () => {
    expect(STOP_BELL.young.first).toBe(15);
    expect(STOP_BELL.young.latest).toBeLessThanOrEqual(20);
    expect(STOP_BELL.older.first).toBe(30);
    const young = newStopBell('young');
    expect(stopBellDue(young, 14 * MIN, true)).toBe(false);
    expect(stopBellDue(young, 15 * MIN, true)).toBe(true);
    const older = newStopBell('older');
    expect(stopBellDue(older, 20 * MIN, true)).toBe(false);
    expect(stopBellDue(older, 30 * MIN, true)).toBe(true);
  });

  it('solo suena en un buen sitio, nunca a mitad de algo', () => {
    expect(stopBellDue(newStopBell('young'), 40 * MIN, false)).toBe(false);
  });

  it('«Un poco más» la deja para dentro de 10 (Brote) o 15 minutos (Aventura)', () => {
    const y = snoozeStopBell(newStopBell('young'), 'young', 16 * MIN);
    expect(stopBellDue(y, 25 * MIN, true)).toBe(false);
    expect(stopBellDue(y, 26 * MIN, true)).toBe(true);
    const o = snoozeStopBell(newStopBell('older'), 'older', 31 * MIN);
    expect(y.nextAt).toBe(26);
    expect(o.nextAt).toBe(46);
  });
});

describe('caritas que sirven (#263)', () => {
  it('nunca en los 5 primeros minutos ni más de una vez cada 10', () => {
    expect(moodAskDue(4 * MIN, undefined, false)).toBe(false);
    expect(moodAskDue(6 * MIN, undefined, false)).toBe(true);
    expect(moodAskDue(12 * MIN, 6 * MIN, false)).toBe(false);
    expect(moodAskDue(16 * MIN, 6 * MIN, false)).toBe(true);
  });

  it('siempre después de que la criatura se escape', () => {
    expect(moodAskDue(1 * MIN, undefined, true)).toBe(true);
    expect(moodAskDue(7 * MIN, 6 * MIN, true)).toBe(true);
  });

  it('la carita triste ofrece parar, una cuenta fácil o respirar; las otras, nada', () => {
    expect(moodOffers('sad')).toEqual(['stop', 'easy', 'breathe']);
    expect(moodOffers('ok')).toEqual([]);
    expect(moodOffers('happy')).toEqual([]);
  });
});

describe('nadie te echa de menos con pena (#263)', () => {
  it('reconoce las frases de culpa en es y ca', () => {
    for (const t of ['¡Te he echado de menos!', 'Trufa te echa de menos', '¿Dónde estabas?', 'Uni está triste porque no vienes', 'T’he trobat a faltar', 'On eres?', 'La Trufa està trista perquè no vens']) {
      expect(missesYouSadly(t), t).toBe(true);
    }
    for (const t of ['¡Hola otra vez!', 'Trufa se queda jugando tranquila', 'Fins aviat!']) expect(missesYouSadly(t), t).toBe(false);
  });

  it('ningún diálogo de la historia (Brote y Aventura, es y ca) hace sentir culpa por no venir', () => {
    for (const scenes of [SCENES, SCENES_OLDER]) {
      for (const [id, lines] of Object.entries(scenes)) {
        for (const line of lines) {
          for (const text of [line.text.es, line.text.ca]) expect(missesYouSadly(text), `${id}: ${text}`).toBe(false);
        }
      }
    }
  });
});
