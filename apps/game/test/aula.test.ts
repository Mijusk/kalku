import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AULA_KEY, AULA_PREFIX, CARD_DEVICE_KEY, HOME_NICKNAME_KEY, readAula, scopedStorage } from '../src/aula';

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
 * han intentado pedir por la red. Sin `session`, es una pestaña nueva.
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
  const { search, hash, pathname } = new URL(url, 'https://kalku.invalid');
  const policies: string[] = [];
  const address = { now: url, manifest: true };
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('location', { search, hash, pathname });
  vi.stubGlobal('history', { replaceState: (_: unknown, __: string, to: string) => void (address.now = to) });
  vi.stubGlobal('document', {
    createElement: () => ({}),
    querySelector: () => ({ remove: () => void (address.manifest = false) }),
    head: { append: (m: { content: string }) => policies.push(m.content) },
  });
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('window', globalThis);
  const aula = await import('../src/aula');
  aula.startAula(window);
  return { aula, asked, policies, address, supabase: await import('../src/supabase'), sync: await import('../src/sync'), progress: await import('../src/progress'), family: await import('../src/family') };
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

  it('en la misma pestaña, volver a la portada no lleva a la partida de casa (muchos botones abren «/»)', async () => {
    const device = fakeStorage({ 'kalku:nickname': 'Cometa', 'kalku:progress': JSON.stringify({ version: 1, coins: 99 }) });
    const tab = fakeStorage();
    await play(await open('/?aula=3', device, tab));
    const back = await open('/', device, tab);
    expect(back.aula.aula()).toEqual({ grade: 3 });
    expect(back.progress.loadProgress().coins).toBe(7);
    await play(back);
    expect(back.asked).toEqual([]);
    // Otra pestaña, otro día: la de casa. Y si se borra esa partida, no aparece la de clase.
    expect((await open('/', device)).aula.aula()).toBeNull();
    device.removeItem('kalku:nickname');
    expect((await open('/', device)).aula.aula()).toBeNull();
  });

  it('cada curso tiene su partida: un enlace corregido o una tableta compartida no heredan la de otro curso', async () => {
    const device = fakeStorage();
    await play(await open('/?aula=5', device));
    const third = await open('/?aula=3', device);
    expect(third.progress.loadProgress().coins).toBe(0);
    expect((await open('/', device)).aula.aula()).toEqual({ grade: 3 });
    expect((await open('/?aula=5', device)).progress.loadProgress().coins).toBe(7);
  });

  it('la dirección lleva siempre el enlace de clase y no ofrece instalar la app que abre «/»', async () => {
    const device = fakeStorage();
    expect((await open('/?aula=3&prueba', device)).address).toEqual({ now: '/?aula=3&prueba', manifest: false });
    expect((await open('/?prueba', device)).address).toEqual({ now: '/?prueba=&aula=3', manifest: false });
    expect((await open('/', fakeStorage())).address).toEqual({ now: '/', manifest: true });
  });

  it('lo primero que carga el juego es la partida de clase', () => {
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    expect(/^import\s.*$/m.exec(main)?.[0]).toContain("'./aulaStart'");
    expect(readFileSync(new URL('../src/aulaStart.ts', import.meta.url), 'utf8')).toContain('startAula(window)');
  });

  it('al salir, el aparato deja de acordarse y la partida se queda', async () => {
    const device = fakeStorage();
    const tab = fakeStorage();
    const game = await open('/?aula=3', device, tab);
    await play(game);
    game.aula.leaveAula();
    expect((await open('/', device, tab)).aula.aula()).toBeNull();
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
    expect(readAula('?aula=3', '', nothing, nothing)).toEqual({ grade: 3 });
    expect(readAula('?aula=0', '', nothing, nothing)).toEqual({ grade: 0 });
    for (const wrong of ['?aula', '?aula=', '?aula=9', '?aula=tercero']) expect(readAula(wrong, '', nothing, nothing), wrong).toEqual({ grade: null });
    expect(readAula('', '', nothing, nothing)).toBeNull();
  });

  it('el enlace manda sobre lo que recuerde el aparato', () => {
    expect(readAula('?aula=5', '', remembers, remembers)).toEqual({ grade: 5 });
    expect(readAula('', '', remembers, nothing)).toEqual({ grade: 3 });
    // La tarjeta de clase, la pizarra y el correo del adulto necesitan el juego de siempre.
    expect(readAula('?clase', '', remembers, remembers)).toBeNull();
    expect(readAula('?pizarra', '', remembers, remembers)).toBeNull();
    expect(readAula('', '#access_token=x', remembers, remembers)).toBeNull();
  });

  it('la tarjeta de clase hace olvidar el enlace; un apodo de tarjeta abandonado no cuenta como partida de casa', async () => {
    const device = fakeStorage();
    const tab = fakeStorage();
    await open('/?aula=3', device, tab);
    await open('/?clase', device, tab);
    expect((await open('/', device, tab)).aula.aula()).toBeNull();
    const abandoned = fakeStorage({ [AULA_KEY]: '3', [HOME_NICKNAME_KEY]: 'Cometa', [CARD_DEVICE_KEY]: '1' });
    expect(readAula('', '', abandoned, nothing)).toEqual({ grade: 3 });
    expect(readAula('', '', fakeStorage({ [AULA_KEY]: '3', [HOME_NICKNAME_KEY]: 'Cometa' }), nothing)).toBeNull();
  });

  it('las claves son las mismas que usa el juego', async () => {
    expect(HOME_NICKNAME_KEY).toBe((await import('../src/sync')).NICKNAME_KEY);
    expect(CARD_DEVICE_KEY).toBe((await import('../src/classDevice')).CLASS_DEVICE_KEY);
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
