import { CASTLES, classRoutes } from '@kalku/content';
import { describe, expect, it } from 'vitest';
import { tr, type StringKey } from '../src/i18n';
import { codeFromSeed, letterLocales, paperUrl, parsePaperQuery, sceneLink, sceneSummary } from '../src/paper';
import { defaultScenePick, loadScenePick, parseScenePick, saveScenePick, sceneFromUrl, SCENE_KEY } from '../src/pizarra';

describe('papeles para el aula: el enlace (#266, #268, #269)', () => {
  it('lee el enlace sin fiarse y vuelve a escribirlo igual', () => {
    const q = parsePaperQuery('?que=guardian&castillo=torre-restas&hoja=4821&solo-a=1&nivel=sub-within-10,nada', 'ca');
    expect(q).toMatchObject({ kind: 'guardian', castle: 'torre-restas', code: 4821, onlyA: true, atLevel: ['sub-within-10'], from: 'docentes' });
    expect(parsePaperQuery(paperUrl(q, 'ca').split('?')[1] ?? '', 'ca')).toEqual(q);
  });

  it('lo que no vale vuelve a lo de siempre', () => {
    const q = parsePaperQuery('?que=nada&castillo=otro&hoja=12&copias=fr', 'es');
    expect(q.kind).toBeNull();
    expect(q.castle).toBe(CASTLES[0]?.id);
    expect(q.code).toBeNull();
    expect(q.copies).toBe('es');
  });

  it('la carta: dos copias en un idioma o una en cada', () => {
    expect(letterLocales('ca')).toEqual(['ca', 'ca']);
    expect(letterLocales('es')).toEqual(['es', 'es']);
    expect(letterLocales('both')).toEqual(['ca', 'es']);
  });

  it('un código nuevo siempre tiene cuatro cifras', () => {
    for (const seed of [0, 1, 8999, 9000, 4294967295]) {
      const code = codeFromSeed(seed);
      expect(code).toBeGreaterThanOrEqual(1000);
      expect(code).toBeLessThanOrEqual(9999);
    }
  });

  it('el enlace de «Proyectar en la pizarra» lo entiende el modo pizarra', () => {
    const link = sceneLink('castillo-sumas', 2, 'ca');
    expect(sceneFromUrl(link.slice(link.indexOf('?')))).toEqual({ castle: 'castillo-sumas', session: 2 });
  });

  it('cada sesión de cada camino tiene una escena que se puede presentar en es y ca', () => {
    for (const r of classRoutes()) {
      for (const s of r.sessions) {
        if (!s.scene) continue;
        for (const locale of ['es', 'ca'] as const) {
          const text = sceneSummary(s.scene, locale);
          expect(text, `${r.castle.id} ${s.index}`).toMatch(/«.+»/);
          expect(text).not.toContain('{apodo}');
        }
      }
    }
  });
});

describe('escena de clase: lo que recuerda el aparato del aula (#269)', () => {
  it('por defecto, el primer castillo en Aventura y con voz', () => {
    expect(defaultScenePick()).toMatchObject({ session: 1, band: 'older', voice: true });
  });

  it('lee lo guardado sin fiarse', () => {
    expect(parseScenePick({ castle: 'torre-restas', session: 2, band: 'young', voice: false })).toEqual({ castle: 'torre-restas', session: 2, band: 'young', voice: false });
    expect(parseScenePick({ castle: 'nada', session: 99 })).toEqual(defaultScenePick());
    expect(parseScenePick({ castle: 'torre-restas', session: 99 }).session).toBe(1);
  });

  it('se guarda y se lee en el aparato', () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    saveScenePick(store, { castle: 'palacio-reparto', session: 3, band: 'young', voice: true });
    expect(data.has(SCENE_KEY)).toBe(true);
    expect(loadScenePick(store)).toEqual({ castle: 'palacio-reparto', session: 3, band: 'young', voice: true });
  });
});

describe('textos de la escuela en es y ca', () => {
  const keys: StringKey[] = [
    'paperPageTitle', 'paperMenuTitle', 'paperMenuIntro', 'paperGuardianCard', 'paperGuardianCardText', 'paperLetterCard', 'paperLetterCardText',
    'paperRouteCard', 'paperRouteCardText', 'paperBack', 'paperOther', 'paperPrint', 'paperCastle', 'paperPreview', 'paperCode', 'paperCodeHelp',
    'paperNewCode', 'paperCodeBad', 'paperOnlyA', 'paperAtLevel', 'paperAtLevelHelp', 'paperSheet', 'paperName', 'paperDate', 'paperInstructions',
    'paperKeyTitle', 'paperKeyHow', 'paperKeyQuestion', 'paperKeyGrades', 'paperKeyRight', 'paperKeyAtLevel', 'paperKeyMeasures', 'paperKeyNotSaved',
    'paperKeyCode', 'paperCopies', 'paperCopiesCa', 'paperCopiesEs', 'paperCopiesBoth', 'paperCut', 'paperLetterHelp', 'paperRouteSummary',
    'paperRouteIntro', 'paperRouteSession', 'paperRouteScene', 'paperRouteProject', 'paperRouteDevices', 'paperRouteExtras', 'teacherPapersCard',
    'teacherPapersText', 'adultsLetterCard', 'adultsLetterCardText', 'esferaLegend', 'esferaNoCode', 'esferaTitle', 'esferaHelp', 'esferaCopy',
    'esferaCopied', 'esferaCopyFailed', 'esferaOwnPace', 'familyEffortTitle', 'familyEffortRead', 'pizarraSceneButton', 'pizarraSceneTitle',
    'pizarraSceneIntro', 'pizarraSceneSession', 'pizarraSceneSessionN', 'pizarraSceneBand', 'pizarraSceneYoung', 'pizarraSceneOlder',
    'pizarraSceneVoice', 'pizarraSceneNoVoice', 'pizarraScenePlay', 'pizarraSceneNext', 'pizarraScenePrev', 'pizarraSceneRead', 'pizarraSceneEnd',
    'pizarraSceneOther', 'pizarraSceneCount',
  ];

  it('existen en los dos idiomas y el catalán no copia las frases largas', () => {
    for (const key of keys) {
      expect(tr(key, 'es').trim(), key).not.toBe('');
      expect(tr(key, 'ca').trim(), key).not.toBe('');
      if (tr(key, 'es').length > 30) expect(tr(key, 'ca'), key).not.toBe(tr(key, 'es'));
    }
  });

  it('la hoja del niño nunca dice «examen» ni mete prisa', () => {
    for (const key of ['paperInstructions', 'paperName', 'paperDate', 'paperSheet'] as const) {
      for (const locale of ['es', 'ca'] as const) expect(tr(key, locale)).not.toMatch(/exam|minutos|minuts|rápido|ràpid/i);
    }
  });
});
