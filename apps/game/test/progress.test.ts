import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProfile } from '@kalku/exercises';
import { defaultProgress, fromServerRows, loadProgress, parseProgress, toServerRows } from '../src/progress';
import { MAP_VERSION } from '../src/mapNews';

function stubStorage(value: unknown): void {
  const raw = typeof value === 'string' ? value : JSON.stringify(value);
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: () => undefined });
}

afterEach(() => vi.unstubAllGlobals());

describe('placementDone al cargar', () => {
  it('sin guardado, la prueba está pendiente', () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    expect(loadProgress().placementDone).toBe(false);
  });

  it('un guardado sin el campo y sin intentos sigue pendiente', () => {
    const { placementDone: _omit, ...old } = defaultProgress();
    stubStorage(old);
    expect(loadProgress().placementDone).toBe(false);
  });

  it('un guardado antiguo con intentos cuenta como hecho', () => {
    const { placementDone: _omit, ...old } = defaultProgress();
    const profile = createProfile();
    profile['add-within-10'] = { mastery: 8, attempts: 1, correct: 1 };
    stubStorage({ ...old, profile });
    expect(loadProgress().placementDone).toBe(true);
  });

  it('respeta true y false guardados', () => {
    stubStorage({ ...defaultProgress(), placementDone: true });
    expect(loadProgress().placementDone).toBe(true);
    stubStorage({ ...defaultProgress(), placementDone: false });
    expect(loadProgress().placementDone).toBe(false);
  });

  it('un valor corrupto se ignora', () => {
    stubStorage({ ...defaultProgress(), placementDone: 'sí' });
    expect(loadProgress().placementDone).toBe(false);
  });

  it('un guardado ilegible da el progreso por defecto', () => {
    stubStorage('{no es json');
    expect(loadProgress().placementDone).toBe(false);
  });
});

describe('colección al cargar', () => {
  it('un guardado antiguo sin colección se carga con la colección vacía', () => {
    const { collection: _omit, ...old } = defaultProgress();
    stubStorage(old);
    expect(loadProgress().collection).toEqual([]);
  });

  it('conserva las criaturas rescatadas y descarta las desconocidas', () => {
    stubStorage({
      ...defaultProgress(),
      collection: [
        { id: 'sumus-brote', date: '2026-11-06' },
        { id: 'dragon', date: '2026-11-06' },
      ],
    });
    expect(loadProgress().collection).toEqual([{ id: 'sumus-brote', date: '2026-11-06' }]);
  });
});

describe('zonas abiertas y tesoros al cargar', () => {
  it('un guardado antiguo sin zonas se carga vacío', () => {
    const { zonesOpened: _z, treasures: _t, ...old } = defaultProgress();
    stubStorage(old);
    expect(loadProgress().zonesOpened).toEqual([]);
    expect(loadProgress().treasures).toEqual([]);
  });

  it('conserva las zonas y tesoros conocidos y descarta lo demás', () => {
    stubStorage({ ...defaultProgress(), zonesOpened: ['cueva', 'cueva', 'nada', 7], treasures: ['tesoro-cueva', 'x'] });
    expect(loadProgress().zonesOpened).toEqual(['cueva']);
    expect(loadProgress().treasures).toEqual(['tesoro-cueva']);
    stubStorage({ ...defaultProgress(), zonesOpened: 'cueva', treasures: { a: 1 } });
    expect(loadProgress().zonesOpened).toEqual([]);
    expect(loadProgress().treasures).toEqual([]);
  });
});

describe('cadena de favores al cargar (#148)', () => {
  it('un guardado tocado no salta eslabones ni da el árbol sin terminarla', () => {
    // Pradera Uno sin terminar: la cadena no ha empezado.
    stubStorage({ ...defaultProgress(), favors: { step: 99 }, treasures: ['arbol-favores', 'tesoro-cueva'] });
    expect(loadProgress().favors).toEqual({ step: 0 });
    expect(loadProgress().treasures).toEqual(['tesoro-cueva']);
    // En los Montes, terminada, sí.
    const montes = { region: 'montes-tablas', step: 0, count: 0, crystals: [] };
    stubStorage({ ...defaultProgress(), story: montes, at: 'montes-tablas', favors: { step: 7 }, treasures: ['arbol-favores'] });
    expect(loadProgress().favors).toEqual({ step: 7 });
    expect(loadProgress().treasures).toEqual(['arbol-favores']);
  });
});

describe('XP del personaje', () => {
  it('un guardado antiguo sin xp empieza en 0', () => {
    expect(parseProgress({ version: 1, coins: 5 }).xp).toBe(0);
  });

  it('valores corruptos (negativos, texto, NaN) dan 0 y los decimales se redondean hacia abajo', () => {
    for (const bad of [-10, 'mucha', Number.NaN, null, {}]) expect(parseProgress({ version: 1, xp: bad }).xp).toBe(0);
    expect(parseProgress({ version: 1, xp: 450.8 }).xp).toBe(450);
  });

  it('va en children.extra y vuelve del servidor', () => {
    const p = defaultProgress();
    p.xp = 777;
    const { extra, rows } = toServerRows(p);
    expect(extra.xp).toBe(777);
    expect(fromServerRows(JSON.parse(JSON.stringify(extra)), rows).xp).toBe(777);
  });
});

describe('ida y vuelta con el servidor', () => {
  it('PlayerProgress → filas → PlayerProgress sin pérdidas', () => {
    const p = defaultProgress();
    p.coins = 42;
    p.xp = 1234;
    p.gems = ['add-within-10'];
    p.locale = 'ca';
    p.placementDone = true;
    p.settings = { timed: false, textSize: 'large', autoVoice: true, sound: false, music: true, ownPace: false, ownPaceClass: false, lessMotion: true };
    p.encounters = { sumus: 3 };
    p.profile['add-within-10'] = { mastery: 37.5, attempts: 10, correct: 8 };
    const { extra, rows } = toServerRows(p);
    // Pasa por JSON, como en la red.
    const back = fromServerRows(JSON.parse(JSON.stringify(extra)), JSON.parse(JSON.stringify(rows)));
    expect(back).toEqual(p);
  });

  it('el recuerdo de la entrada no sale del aparato', () => {
    const p = defaultProgress();
    p.coldOpen = { said: ['7 + 5', '6 × 2'], helped: false };
    expect(JSON.stringify(toServerRows(p).extra)).not.toContain('7 + 5');
    expect('coldOpen' in toServerRows(p).extra).toBe(false);
  });

  it('el extra no lleva el dominio ni datos personales', () => {
    const { extra } = toServerRows(defaultProgress());
    expect(Object.keys(extra).sort()).toEqual(['collection', 'coins', 'xp', 'encounters', 'gems', 'locale', 'placementDone', 'placementRest', 'settings', 'zonesOpened', 'treasures', 'story', 'at', 'outfit', 'grade', 'band', 'quest', 'missions', 'owned', 'surpriseDay', 'brincoDay', 'tower', 'towerSummits', 'coinDay', 'companion', 'home', 'roomsSeen', 'roomsDone', 'sparks', 'exams', 'study', 'medals', 'favors', 'gear', 'riding', 'hearts', 'examHalf', 'castles', 'meter', 'knowledge', 'scholars', 'backpack', 'tricks', 'gadgetsSeen', 'gadgetsShiny', 'chalk', 'trotamundos', 'shieldParries', 'bossLeft', 'posts', 'shortcuts', 'hidden', 'mapVersion'].sort());
  });

  it('💎 Saber guarda la mejor marca: nunca baja y cuenta lo dominado al leer (#223)', () => {
    const p = defaultProgress();
    for (const id of ['add-within-10', 'add-within-20-no-carry', 'sub-within-10'] as const) p.profile[id] = { mastery: 100, attempts: 20, correct: 18 };
    // Al leer, cuenta lo dominado aunque no se hubiera guardado la marca.
    expect(parseProgress({ ...p, knowledge: 0 }).knowledge).toBe(3);
    // La mejor marca se queda aunque el dominio baje.
    expect(parseProgress({ ...p, knowledge: 7 }).knowledge).toBe(7);
    // Un dato raro no sirve.
    expect(parseProgress({ ...p, knowledge: 'muchas' }).knowledge).toBe(3);
  });

  it('las postas de Uni encendidas (#235) se guardan y se leen sin fiarse', () => {
    expect(defaultProgress().posts).toEqual([]);
    expect(parseProgress({ version: 1, posts: ['pradera-uno:prado', 7, 'pradera-uno:prado', 'bosque-decenas:claro'] }).posts).toEqual(['pradera-uno:prado', 'bosque-decenas:claro']);
    expect(parseProgress({ version: 1, posts: 'x' }).posts).toEqual([]);
    const back = fromServerRows(toServerRows({ ...defaultProgress(), posts: ['lago-reparto:islas'] }).extra, []);
    expect(back.posts).toEqual(['lago-reparto:islas']);
  });

  it('guarda los atajos abiertos y los secretos escondidos encontrados (#237, #238): solo ids que existen', () => {
    const p = parseProgress({ version: 1, shortcuts: ['atajo-lago-compuerta', 'atajo-luna', 'atajo-lago-compuerta'], hidden: ['escondido-bosque-tunel', 4] });
    expect(p.shortcuts).toEqual(['atajo-lago-compuerta']);
    expect(p.hidden).toEqual(['escondido-bosque-tunel']);
    expect(defaultProgress().shortcuts).toEqual([]);
    expect(defaultProgress().hidden).toEqual([]);
    const back = fromServerRows(toServerRows({ ...defaultProgress(), shortcuts: ['atajo-bosque-cuerda'], hidden: ['escondido-lago-arbol'] }).extra, []);
    expect(back.shortcuts).toEqual(['atajo-bosque-cuerda']);
    expect(back.hidden).toEqual(['escondido-lago-arbol']);
  });

  it('guarda la versión del mapa (#252): quien empieza ya tiene el mapa grande y un guardado de antes, el de antes', () => {
    expect(defaultProgress().mapVersion).toBe(MAP_VERSION);
    // Un guardado de antes del mapa grande no la tiene: es la versión 1, sin perder nada de lo demás.
    const old = parseProgress({ version: 1, placementDone: true, coins: 120, shortcuts: ['atajo-bosque-cuerda'] });
    expect(old.mapVersion).toBe(1);
    expect(old.coins).toBe(120);
    expect(old.shortcuts).toEqual(['atajo-bosque-cuerda']);
    expect(parseProgress({ version: 1, mapVersion: 'dos' }).mapVersion).toBe(1);
    expect(parseProgress({ version: 1, mapVersion: 99 }).mapVersion).toBe(MAP_VERSION);
    const back = fromServerRows(toServerRows({ ...defaultProgress(), mapVersion: 1 }).extra, []);
    expect(back.mapVersion).toBe(1);
  });

  it('las sabias y sabios conocidos se guardan y se leen sin fiarse (ids que no existen, fuera)', () => {
    expect(defaultProgress().scholars).toEqual([]);
    expect(parseProgress({ version: 1, scholars: ['casamayor', 'casamayor', 'nadie', 7, 'ahmes'] }).scholars).toEqual(['casamayor', 'ahmes']);
    expect(parseProgress({ version: 1, scholars: 'x' }).scholars).toEqual([]);
    const back = fromServerRows(toServerRows({ ...defaultProgress(), scholars: ['gerberto'] }).extra, []);
    expect(back.scholars).toEqual(['gerberto']);
  });

  it('el Chispómetro se guarda y se lee sin fiarse (pasa al combate siguiente)', () => {
    expect(defaultProgress().meter).toEqual({ sparks: 0, reserve: 0 });
    expect(parseProgress({ version: 1, band: 'young', meter: { sparks: 9, reserve: 9 } }).meter).toEqual({ sparks: 3, reserve: 1 });
    expect(parseProgress({ version: 1, band: 'older', meter: { sparks: 2, reserve: 1 } }).meter).toEqual({ sparks: 2, reserve: 1 });
    expect(parseProgress({ version: 1, meter: 'x' }).meter).toEqual({ sparks: 0, reserve: 0 });
  });

  it('el dominio nunca baja de 0 ni sube de 100, y los aciertos no superan los intentos', () => {
    const p = defaultProgress();
    p.profile['add-within-10'] = { mastery: 250, attempts: 3, correct: 9 };
    p.profile['sub-within-10'] = { mastery: -5, attempts: -2, correct: 1 };
    const { rows } = toServerRows(p);
    const add = rows.find((r) => r.skill === 'add-within-10');
    const sub = rows.find((r) => r.skill === 'sub-within-10');
    expect(add).toMatchObject({ mastery: 100, attempts: 3, correct: 3 });
    expect(sub).toMatchObject({ mastery: 0, attempts: 0, correct: 0 });
  });

  it('datos corruptos del servidor se ignoran', () => {
    const back = fromServerRows('basura', [
      { skill: 'no-existe', mastery: 50, attempts: 1, correct: 1 },
      { skill: 'add-within-10', mastery: 'x', attempts: null, correct: {} },
    ]);
    // Sin versión del mapa, se toma por un guardado de antes del mapa grande (#252); no ha jugado, así que no se le avisa.
    expect(back).toEqual({ ...defaultProgress(), mapVersion: 1 });
    const odd = fromServerRows({ coins: 'mucho', gems: [1, 'a'], locale: 'fr' }, []);
    expect(odd.coins).toBe(0);
    expect(odd.xp).toBe(0);
    expect(odd.gems).toEqual(['a']);
    expect(odd.locale).toBe('es');
  });

  it('el dominio como texto (numeric) se entiende', () => {
    const back = fromServerRows({}, [{ skill: 'add-within-10', mastery: '40.5', attempts: 5, correct: 4 }]);
    expect(back.profile['add-within-10']).toEqual({ mastery: 40.5, attempts: 5, correct: 4 });
  });
});
describe('outfit al cargar', () => {
  it('sin guardado, el atuendo por defecto', () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    expect(loadProgress().outfit).toEqual(defaultProgress().outfit);
  });

  it('un guardado sin outfit carga el de por defecto', () => {
    const { outfit: _omit, ...old } = defaultProgress();
    stubStorage(old);
    expect(loadProgress().outfit).toEqual(defaultProgress().outfit);
  });

  it('el atuendo guardado se carga', () => {
    const outfit = { ...defaultProgress().outfit, body: 'piel-4', accessory: 'gafas' };
    stubStorage({ ...defaultProgress(), outfit });
    expect(loadProgress().outfit).toEqual(outfit);
  });

  it('piezas inventadas se sustituyen', () => {
    stubStorage({ ...defaultProgress(), outfit: { body: 'x', hair: 'pelo-largo' } });
    const o = loadProgress().outfit;
    expect(o.hair).toBe('pelo-largo');
    expect(o.body).toBe(defaultProgress().outfit.body);
  });
});

describe('región donde está el niño (`at`)', () => {
  it('por defecto, Pradera Uno', () => {
    expect(defaultProgress().at).toBe('pradera-uno');
    expect(parseProgress({ version: 1 }).at).toBe('pradera-uno');
  });

  it('solo vale una región ya empezada: no se puede saltar al bosque editando el guardado', () => {
    expect(parseProgress({ version: 1, at: 'bosque-decenas' }).at).toBe('pradera-uno');
    const forest = { region: 'bosque-decenas', step: 2, count: 0, crystals: [] };
    expect(parseProgress({ version: 1, story: forest, at: 'bosque-decenas' }).at).toBe('bosque-decenas');
    expect(parseProgress({ version: 1, story: forest, at: 'pradera-uno' }).at).toBe('pradera-uno');
    expect(parseProgress({ version: 1, story: forest }).at).toBe('bosque-decenas');
  });
});

describe('objetos en el guardado', () => {
  it('guarda lo comprado, el día del cofre y el contador de Cifras', () => {
    const p = { ...defaultProgress(), owned: ['gorra-azul'], surpriseDay: '2026-11-27', coinDay: { day: '2026-11-27', mastered: 40 } };
    const back = parseProgress(JSON.parse(JSON.stringify(p)));
    expect(back.owned).toEqual(['gorra-azul']);
    expect(back.surpriseDay).toBe('2026-11-27');
    expect(back.coinDay).toEqual({ day: '2026-11-27', mastered: 40 });
  });
  it('no deja llevar puesto lo que no se tiene (guardado tocado a mano)', () => {
    const p = { ...defaultProgress(), outfit: { ...defaultProgress().outfit, hat: 'gorra-azul', back: 'capa-dorada' } };
    const back = parseProgress(JSON.parse(JSON.stringify(p)));
    expect(back.outfit.hat).toBe('sin-sombrero');
    expect(back.outfit.back).toBe('sin-capa');
  });
  it('los tesoros recogidos antes de esta versión ya se pueden poner', () => {
    const p = { ...defaultProgress(), treasures: ['tesoro-puerta'], outfit: { ...defaultProgress().outfit, hat: 'corona-piedra' } };
    expect(parseProgress(JSON.parse(JSON.stringify(p))).outfit.hat).toBe('corona-piedra');
  });
});

describe('equipo para moverse', () => {
  it('guarda bambas y bici y descarta lo que no existe o le falta la pieza anterior', () => {
    const back = parseProgress({ ...defaultProgress(), gear: ['bambas-ligeras', 'cohete', 'bici-ruedas'], riding: true });
    expect(back.gear).toEqual(['bambas-ligeras']);
    expect(back.riding).toBe(true);
    expect(parseProgress({ ...defaultProgress(), riding: 'sí' }).riding).toBe(false);
    // Los corazones guardados entre combates: un número de 0 en adelante; si no, llenos (null).
    expect(parseProgress({ ...defaultProgress(), hearts: 2 }).hearts).toBe(2);
    expect(parseProgress({ ...defaultProgress(), hearts: 0 }).hearts).toBe(0);
    expect(parseProgress({ ...defaultProgress(), hearts: 'muchos' }).hearts).toBeNull();
    expect(defaultProgress().hearts).toBeNull();
  });
});
