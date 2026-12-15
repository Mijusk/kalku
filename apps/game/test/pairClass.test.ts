import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProfile } from '@kalku/exercises';
import { CLASS_ACTIVE_KEY, CLASS_STUDENT_KEY } from '../src/classDevice';
import { ClassLoginError, enterClass, leaveSharedDevice, type ClassLoginBackend } from '../src/classLogin';
import { tr, type StringKey } from '../src/i18n';
import { QUEUE_LS_KEY } from '../src/offlineQueue';
import { createPartnerSender, enterPairPartner, PAIR_CLASS, registerPartner, withServerSkills, type PartnerBackend } from '../src/pairClass';
import { AnswerRejected, type AnswerBody, type Backend, type KeyValueStore } from '../src/sync';

const CLASS = '11111111-1111-4111-8111-111111111111';

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}

const BODY: AnswerBody = { kind: 'answer', skill: 'add-within-10', seed: '1', given: 5, exercise: { a: 2, b: 3, c: 5, hidden: 'c' }, helped: false, slot: 'current', hintsUsed: 0 };

/** La clase en el servidor: Ana (ya ha jugado) y Leo (nunca ha jugado). Cada cliente tiene su sesión. */
function fakeClass() {
  const students = [
    { id: 's-ana', nickname: 'Ana', animal: 'owl', code: 'LUNA-47', childId: 'kid-ana', played: true },
    { id: 's-leo', nickname: 'Leo', animal: 'fox', code: 'PINO-12', childId: 'kid-leo', played: false },
  ];
  const server = { answers: [] as { child: string; body: AnswerBody }[], xp: { 'kid-ana': 40, 'kid-leo': 0 } as Record<string, number>, offline: false, unauthorized: false, hang: false };
  /** Un cliente de Supabase con su propia sesión (el del primero o el del segundo). */
  const client = () => {
    const state = { session: null as string | null, signedOut: 0, anon: 0, pushed: 0 };
    const login: ClassLoginBackend = {
      async listNicknames() {
        return students.map((s) => ({ id: s.id, nickname: s.nickname }));
      },
      async enterWithAnimal(classId, studentId, animal) {
        if (server.offline) throw new ClassLoginError('network');
        const s = students.find((x) => x.id === studentId);
        if (classId !== CLASS || !s || s.animal !== animal) throw new ClassLoginError('wrong');
        state.session = s.childId;
        return { childId: s.childId, nickname: s.nickname, studentId: s.id };
      },
      async enterWithCode(classId, code) {
        const s = students.find((x) => x.code === code);
        if (classId !== CLASS || !s) throw new ClassLoginError('wrong');
        state.session = s.childId;
        return { childId: s.childId, nickname: s.nickname, studentId: s.id };
      },
      async signOut() {
        state.session = null;
        state.signedOut++;
      },
    };
    const backend: Backend = {
      async userId() {
        return state.session;
      },
      async signInAnonymously() {
        state.anon++;
        throw new Error('nunca se crea una cuenta para el segundo');
      },
      async fetchChild(id) {
        if (server.offline) throw new Error('sin red');
        const s = students.find((x) => x.childId === id);
        return s ? { nickname: s.nickname, extra: { grade: 3, band: 'older', xp: server.xp[id] ?? 0, version: 1 } } : null;
      },
      async fetchProgress(id) {
        if (server.offline) throw new Error('sin red');
        const s = students.find((x) => x.childId === id);
        return s?.played ? [{ skill: 'add-within-10', mastery: 55, attempts: 12, correct: 9 }] : [];
      },
      async save(id, _nickname, extra) {
        state.pushed++;
        server.xp[id] = (extra as { xp: number }).xp;
      },
      async answer(body) {
        if (server.hang) return new Promise(() => undefined);
        if (server.offline) throw new Error('Failed to fetch');
        if (server.unauthorized) throw new AnswerRejected(401, 'unauthorized');
        if (!state.session) throw new AnswerRejected(401, 'no-session');
        server.answers.push({ child: state.session, body });
        return { 'add-within-10': { mastery: 60, attempts: 13, correct: 10 } };
      },
      async exportData() {
        return {};
      },
      async deleteAccount() {},
    };
    return { state, login, backend };
  };
  return { students, server, client };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** El aparato de clase con Ana dentro (el primero). */
async function anaInside() {
  const cls = fakeClass();
  const local = memoryStore();
  const session = memoryStore();
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  const first = cls.client();
  await enterClass(first.login, first.backend, local, session, CLASS, { kind: 'animal', studentId: 's-ana', animal: 'owl' });
  const before = { local: { ...local.data }, session: { ...session.data } };
  return { cls, local, session, first, before };
}

describe('pareja de clase: entrar el segundo (#274)', () => {
  it('guarda quién es el primero (para no ofrecerlo de compañero) y lo borra al salir', async () => {
    const { session, first, local } = await anaInside();
    expect(session.data[CLASS_STUDENT_KEY]).toBe('s-ana');
    await leaveSharedDevice(first.login, local, session, { flush: async () => {}, clearQueue: async () => {} });
    expect(session.data).toEqual({});
  });

  it('entra con su animal en su propio cliente y no toca nada del primero ni del aparato', async () => {
    const { cls, local, session, first, before } = await anaInside();
    const second = cls.client();
    const entry = await enterPairPartner(second.login, second.backend, CLASS, { kind: 'animal', studentId: 's-leo', animal: 'fox' }, { childId: 'kid-ana', studentId: 's-ana' });
    expect(entry).toMatchObject({ childId: 'kid-leo', nickname: 'Leo', studentId: 's-leo', level: null });
    // Cada uno con su sesión.
    expect(first.state.session).toBe('kid-ana');
    expect(second.state.session).toBe('kid-leo');
    // Nada del segundo en el aparato: ni sesión, ni apodo, ni progreso.
    expect(local.data).toEqual(before.local);
    expect(session.data).toEqual(before.session);
    expect(JSON.stringify(local.data)).not.toContain('Leo');
    expect(JSON.stringify(session.data)).not.toContain('kid-leo');
  });

  it('baja su nivel a memoria si ya ha jugado (su dominio y su curso)', async () => {
    const { cls } = await anaInside();
    cls.students[1]!.played = true;
    const second = cls.client();
    const entry = await enterPairPartner(second.login, second.backend, CLASS, { kind: 'code', code: 'PINO-12' }, { childId: 'kid-ana', studentId: 's-ana' });
    expect(entry.level?.grade).toBe(3);
    expect(entry.level?.profile['add-within-10']).toMatchObject({ mastery: 55, attempts: 12 });
  });

  it('el mismo niño no puede ser los dos: se cierra esa sesión y avisa', async () => {
    const { cls, first } = await anaInside();
    const second = cls.client();
    await expect(enterPairPartner(second.login, second.backend, CLASS, { kind: 'code', code: 'LUNA-47' }, { childId: 'kid-ana', studentId: 's-ana' })).rejects.toMatchObject({ code: 'self' });
    expect(second.state.session).toBeNull();
    expect(second.state.signedOut).toBe(1);
    expect(first.state.session).toBe('kid-ana');
    // Aunque no se sepa el id del niño (sin red al arrancar), basta con el alumno de la lista.
    const third = cls.client();
    await expect(enterPairPartner(third.login, third.backend, CLASS, { kind: 'animal', studentId: 's-ana', animal: 'owl' }, { childId: null, studentId: 's-ana' })).rejects.toMatchObject({ code: 'self' });
  });

  it('sin red al entrar, el error es de red (y se ofrece jugar como invitado)', async () => {
    const { cls } = await anaInside();
    cls.server.offline = true;
    const second = cls.client();
    await expect(enterPairPartner(second.login, second.backend, CLASS, { kind: 'animal', studentId: 's-leo', animal: 'fox' }, { childId: 'kid-ana', studentId: 's-ana' })).rejects.toMatchObject({ code: 'network' });
  });
});

describe('pareja de clase: las respuestas del segundo (#274)', () => {
  async function leoPlaying() {
    const ctx = await anaInside();
    const second = ctx.cls.client();
    await enterPairPartner(second.login, second.backend, CLASS, { kind: 'animal', studentId: 's-leo', animal: 'fox' }, { childId: 'kid-ana', studentId: 's-ana' });
    const sender = createPartnerSender(second.backend as PartnerBackend, 'kid-leo', () => second.login.signOut());
    return { ...ctx, second, sender };
  }

  it('cada respuesta va con la sesión del segundo, nunca por la cola de la app', async () => {
    const { cls, sender, local, before } = await leoPlaying();
    const skills = await sender.send(BODY);
    expect(cls.server.answers).toEqual([{ child: 'kid-leo', body: BODY }]);
    expect(skills?.['add-within-10']?.mastery).toBe(60);
    expect(local.data[QUEUE_LS_KEY]).toBeUndefined();
    expect(local.data).toEqual(before.local);
  });

  it('sin red se queda en memoria y sale al volver la red, con su sesión', async () => {
    const { cls, sender, local } = await leoPlaying();
    cls.server.offline = true;
    expect(await sender.send(BODY)).toBeNull();
    await sender.send({ ...BODY, seed: '2' });
    expect(sender.pending()).toBe(2);
    expect(local.data[QUEUE_LS_KEY]).toBeUndefined();
    cls.server.offline = false;
    await sender.retry();
    expect(sender.pending()).toBe(0);
    expect(cls.server.answers.map((a) => [a.child, a.body.kind === 'answer' && a.body.seed])).toEqual([
      ['kid-leo', '1'],
      ['kid-leo', '2'],
    ]);
  });

  it('nunca crea una cuenta ni sube el progreso del aparato con su sesión', async () => {
    const { cls, sender, second } = await leoPlaying();
    cls.server.unauthorized = true;
    await sender.send(BODY);
    expect(second.state.anon).toBe(0);
    expect(second.state.pushed).toBe(0);
    // Sin sesión válida no se reintenta: cuenta como no enviada.
    expect(sender.pending()).toBe(0);
    expect(sender.lost()).toBe(1);
  });

  it(`guarda como mucho ${PAIR_CLASS.maxQueue} sin enviar`, async () => {
    const { cls, sender } = await leoPlaying();
    cls.server.offline = true;
    for (let i = 0; i < PAIR_CLASS.maxQueue + 3; i++) await sender.send({ ...BODY, seed: String(i) });
    expect(sender.pending()).toBe(PAIR_CLASS.maxQueue);
    expect(sender.lost()).toBe(3);
  });

  it('al cerrar: envía lo pendiente y su XP, cierra su sesión y no queda nada', async () => {
    const { cls, sender, second, first, local, before } = await leoPlaying();
    cls.server.offline = true;
    await sender.send(BODY);
    sender.addXp(12);
    cls.server.offline = false;
    const result = await sender.close();
    expect(result.lost).toBe(0);
    expect(cls.server.answers).toHaveLength(1);
    expect(cls.server.xp['kid-leo']).toBe(12);
    expect(second.state.session).toBeNull();
    expect(first.state.session).toBe('kid-ana');
    expect(sender.closed).toBe(true);
    expect(local.data).toEqual(before.local);
    // Cerrar otra vez no hace nada nuevo.
    expect(await sender.close()).toEqual({ lost: 0 });
    expect(second.state.signedOut).toBe(1);
    // Ya cerrado, no envía nada.
    expect(await sender.send(BODY)).toBeNull();
    expect(cls.server.answers).toHaveLength(1);
  });

  it('si no llega en 3 s, lo pendiente se borra, se cuenta y la sesión se cierra igual', async () => {
    const { cls, sender, second } = await leoPlaying();
    cls.server.offline = true;
    await sender.send(BODY);
    await sender.send({ ...BODY, seed: '2' });
    cls.server.offline = false;
    cls.server.hang = true;
    vi.useFakeTimers();
    const done = sender.close();
    await vi.advanceTimersByTimeAsync(PAIR_CLASS.closeMs + 1000);
    const result = await done;
    expect(result.lost).toBe(2);
    expect(sender.pending()).toBe(0);
    expect(second.state.session).toBeNull();
  });

  it('«Salir» del aparato cierra antes al segundo', async () => {
    const { sender, second, first, local, session } = await leoPlaying();
    registerPartner(sender);
    await leaveSharedDevice(first.login, local, session, { flush: async () => {}, clearQueue: async () => {} });
    expect(sender.closed).toBe(true);
    expect(second.state.session).toBeNull();
    expect(local.data).toEqual({});
    expect(session.data).toEqual({});
  });

  it('el dominio que devuelve el servidor sustituye al de memoria', () => {
    const profile = createProfile();
    const next = withServerSkills(profile, { 'add-within-10': { mastery: 70, attempts: 3, correct: 3 } });
    expect(next['add-within-10']).toEqual({ mastery: 70, attempts: 3, correct: 3 });
    expect(profile['add-within-10']?.mastery).not.toBe(70);
    expect(withServerSkills(profile, null)).toBe(profile);
  });
});

describe('pareja de clase: textos (#274)', () => {
  const KEYS: StringKey[] = ['pairClassEnter', 'pairClassNote', 'pairClassPickName', 'pairClassAnimal', 'pairClassSelf', 'pairClassOffline', 'pairClassGrade', 'pairClassPending', 'pairClassSaving', 'pairClassLost', 'pairClassBye', 'pairClassAgain', 'pairClassOther', 'pairClassIdle'];
  it('existen en castellano y catalán y no culpan a nadie', () => {
    for (const key of KEYS) {
      expect(tr(key, 'es')).not.toBe('');
      expect(tr(key, 'ca')).not.toBe('');
      for (const text of [tr(key, 'es'), tr(key, 'ca')]) expect(/culpa|por tu|per la teva|has perdido|has perdut/i.test(text), text).toBe(false);
    }
  });
});

describe('aparato con alumno de clase', () => {
  it('la clave del alumno vive en sessionStorage junto a la clase activa', async () => {
    const { session } = await anaInside();
    expect(session.data[CLASS_ACTIVE_KEY]).toBe(CLASS);
    expect(session.data[CLASS_STUDENT_KEY]).toBe('s-ana');
  });
});
