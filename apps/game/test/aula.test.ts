import { afterEach, describe, expect, it, vi } from 'vitest';
import { AULA_KEY, AULA_PREFIX, HOME_NICKNAME_KEY, readAula, scopedStorage } from '../src/aula';

/** Un `Storage` de mentira que se porta como el del navegador. */
function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
  };
}

const dump = (s: Storage): Record<string, string> => Object.fromEntries(Array.from({ length: s.length }, (_, i) => [s.key(i) ?? '', s.getItem(s.key(i) ?? '') ?? '']));

/**
 * Abre el juego en `url` con el servidor puesto (inventado) y los almacenes dados. Devuelve los módulos recién cargados y todo lo que
 * han intentado pedir por la red.
 */
async function open(url: string, local: Storage, session = fakeStorage()) {
  vi.resetModules();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://servidor-de-prueba.invalid');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'clave-de-prueba');
  const asked: string[] = [];
  vi.stubGlobal('fetch', (input: RequestInfo | URL) => {
    asked.push(input instanceof Request ? input.url : String(input));
    return Promise.reject(new TypeError('sin red'));
  });
  const { search, hash } = new URL(url, 'https://kalku.invalid');
  const policies: string[] = [];
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('location', { search, hash });
  vi.stubGlobal('document', { createElement: () => ({}), head: { append: (m: { content: string }) => policies.push(m.content) } });
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('window', globalThis);
  const aula = await import('../src/aula');
  aula.startAula(window);
  return { aula, asked, policies, supabase: await import('../src/supabase'), sync: await import('../src/sync'), progress: await import('../src/progress'), family: await import('../src/family') };
}

type Game = Awaited<ReturnType<typeof open>>;

/** Lo que hace un niño que empieza: se pone apodo, gana cifras, contesta una cuenta y vuelve a abrir el juego. */
async function play({ sync, progress }: Game): Promise<void> {
  await sync.startSync();
  await sync.createAccount('Estrella');
  const p = progress.loadProgress();
  p.coins = 7;
  progress.saveProgress(p);
  await sync.sendAnswer(p, { kind: 'answer', skill: 'add-within-10', seed: 's', given: 5, exercise: { a: 2, b: 3, c: 5, hidden: 'c' }, helped: false, slot: 'current', hintsUsed: 0 });
  await sync.flushPending();
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('partida de clase sin cuenta (?aula)', () => {
  it('con el servidor puesto, no le pide nada', async () => {
    const game = await open('/?aula=3', fakeStorage());
    await play(game);
    expect(game.asked).toEqual([]);
    expect(game.supabase.getSupabase()).toBeNull();
    expect(game.supabase.getAdultSupabase()).toBeNull();
    expect(game.supabase.createPartnerClient()).toBeNull();
    expect(game.family.appFamilyBackend()).toBeNull();
    // Y el navegador corta lo que se escapara.
    expect(game.policies).toEqual(["connect-src 'self'"]);
    expect(game.progress.loadProgress().coins).toBe(7);
  });

  it('sin el enlace, lo mismo sí pide la cuenta (si no, la prueba de arriba no probaría nada)', async () => {
    const game = await open('/', fakeStorage());
    await play(game);
    expect(game.asked.some((u) => u.startsWith('https://servidor-de-prueba.invalid/auth/'))).toBe(true);
    expect(game.policies).toEqual([]);
  });

  it('lo jugado en clase no se sube al abrir luego el juego sin el enlace', async () => {
    const device = fakeStorage();
    await play(await open('/?aula=3', device));
    const later = await open('/', device);
    expect(later.aula.aula()).toEqual({ grade: 3 });
    expect(later.progress.loadProgress().coins).toBe(7);
    await play(later);
    expect(later.asked).toEqual([]);
  });

  it('si el aparato ya tenía una partida con cuenta, no se ve, no se toca y sigue siendo la de siempre sin el enlace', async () => {
    const home = { 'kalku:nickname': 'Cometa', 'kalku:progress': JSON.stringify({ version: 1, coins: 99 }), 'sb-x-auth-token': '{"de":"casa"}' };
    const device = fakeStorage(home);
    const inClass = await open('/?aula=3', device);
    expect(inClass.progress.loadProgress().coins).toBe(0);
    await play(inClass);
    expect(inClass.asked).toEqual([]);
    expect(dump(device)).toMatchObject(home);
    const atHome = await open('/', device);
    expect(atHome.aula.aula()).toBeNull();
    expect(atHome.progress.loadProgress().coins).toBe(99);
    // Y con el enlace otra vez, sigue la de clase.
    expect((await open('/?aula=3', device)).progress.loadProgress().coins).toBe(7);
  });

  it('al salir, el aparato deja de acordarse y la partida se queda', async () => {
    const device = fakeStorage();
    const game = await open('/?aula=3', device);
    await play(game);
    game.aula.leaveAula();
    expect((await open('/', device)).aula.aula()).toBeNull();
    expect((await open('/?aula=3', device)).progress.loadProgress().coins).toBe(7);
  });

  it('un alumno que había entrado con tarjeta en la misma pestaña no cuenta como dentro', async () => {
    const session = fakeStorage({ 'kalku:class-active': '00000000-0000-4000-8000-000000000000' });
    await open('/?aula=3', fakeStorage(), session);
    expect(sessionStorage.getItem('kalku:class-active')).toBeNull();
    expect(session.getItem('kalku:class-active')).not.toBeNull();
  });
});

describe('cuándo toca la partida de clase', () => {
  const nothing = fakeStorage();
  const remembers = fakeStorage({ [AULA_KEY]: '3' });

  it('el curso sale del enlace; con uno que no existe sigue siendo de clase y lo elige el niño', () => {
    expect(readAula('?aula=3', '', nothing)).toEqual({ grade: 3 });
    expect(readAula('?aula=0', '', nothing)).toEqual({ grade: 0 });
    for (const wrong of ['?aula', '?aula=', '?aula=9', '?aula=tercero']) expect(readAula(wrong, '', nothing), wrong).toEqual({ grade: null });
    expect(readAula('', '', nothing)).toBeNull();
  });

  it('el enlace manda sobre lo que recuerde el aparato', () => {
    expect(readAula('?aula=5', '', remembers)).toEqual({ grade: 5 });
    expect(readAula('', '', remembers)).toEqual({ grade: 3 });
    // La tarjeta de clase, la pizarra y el correo del adulto necesitan el juego de siempre.
    expect(readAula('?clase', '', remembers)).toBeNull();
    expect(readAula('?pizarra', '', remembers)).toBeNull();
    expect(readAula('', '#access_token=x', remembers)).toBeNull();
  });

  it('la clave del apodo es la misma que usa el juego', async () => {
    expect(HOME_NICKNAME_KEY).toBe((await import('../src/sync')).NICKNAME_KEY);
  });
});

describe('el cajón de la partida de clase', () => {
  it('guarda con su prefijo, solo ve lo suyo y borrar no toca lo demás', () => {
    const real = fakeStorage({ 'kalku:progress': 'casa' });
    const box = scopedStorage(real, AULA_PREFIX);
    box.setItem('kalku:progress', 'clase');
    box.setItem('kalku:mano', '1');
    expect(box.getItem('kalku:progress')).toBe('clase');
    expect(box.length).toBe(2);
    expect([box.key(0), box.key(1), box.key(2)]).toEqual(['kalku:progress', 'kalku:mano', null]);
    box.removeItem('kalku:mano');
    expect(box.getItem('kalku:mano')).toBeNull();
    box.clear();
    expect(box.length).toBe(0);
    expect(dump(real)).toEqual({ 'kalku:progress': 'casa' });
  });
});
