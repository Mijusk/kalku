import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONSENT_AGE } from '@kalku/content';
import { describe, expect, it } from 'vitest';
import { tr, trf, type StringKey } from '../src/i18n';

// Las claves de la cuenta de familia (#47): todas existen en es y ca, sin vacíos.
const FAMILY_KEYS: StringKey[] = [
  'familyTitle', 'familyEmail', 'familyEmailInvalid', 'familySendLink', 'familyEntering', 'familyRemove', 'familyRemoved',
  'familyJoined', 'familyShowCode', 'familyCodeInput', 'familySignOut',
  'familyWorking', 'familyUnavailable', 'familyErrInvalidCode', 'familyErrInFamily', 'familyErrFull', 'familyErrNotAdult',
  'familyErrNoChild', 'familyErrNetwork',
];

// Pantalla de inicio y flujos guiados: todo texto nuevo existe en los dos idiomas.
const GUIDED_KEYS: StringKey[] = [
  'titleTagline', 'titlePlay', 'titleContinue', 'titleHello', 'titleAdults', 'titleHome', 'setupStep',
  'adultsHubTitle', 'adultsHubIntro', 'adultsFamilyCard', 'adultsFamilyCardText', 'adultsTeacherCard', 'adultsTeacherCardText',
  'adultsDataCard', 'adultsDataCardText', 'adultsPrivacyCard', 'adultsPrivacyCardText', 'adultsDataIntro',
  'mailTitle', 'mailStep1', 'mailStep2', 'mailStep3', 'mailResend', 'mailResent', 'mailOther',
  'familyIntroTitle', 'familyBenefit1', 'familyBenefit2', 'familyBenefit3', 'familyNoPassword', 'familyHomeTitle',
  'familyEmptyTitle', 'familyEmptyText', 'familyAddChild', 'familyAddAnother', 'familyHereBanner', 'familyAddHere',
  'familyChildStats', 'familyNotPlayed', 'familyPlayAs', 'familyPlayingHere', 'familyOptions', 'familyOptionsTitle',
  'familyRemoveText', 'familyWithdrawHelp', 'familySummaryTitle', 'familyAddWhereTitle', 'familyAddWhereHere',
  'familyAddWhereHereText', 'familyAddWhereOther', 'familyAddWhereOtherText', 'familyAddWhereNew', 'familyCodeTitle',
  'familyCodeStep1', 'familyCodeStep2', 'familyCodeStep3', 'familyCodeStep4', 'familyNext', 'familyConsentTitle',
  'familyConsentWhy', 'familyConsentSave', 'familyConsentNot', 'familyConsentProof', 'familyConsentGo', 'familyAddedTitle',
  'familyShowCodeHelp', 'familyDeviceCodeTitle', 'familyDeviceCodeStep', 'familyDone',
  'teacherIntroTitle', 'teacherBenefit1', 'teacherBenefit2', 'teacherBenefit3', 'teacherNoPassword', 'teacherStartTitle',
  'teacherStartJoin', 'teacherStartJoinText', 'teacherStartCreate', 'teacherStartCreateText', 'teacherStartTry',
  'teacherStartTryText', 'teacherCreateHelp', 'teacherMore',
];

describe('textos de la pantalla de inicio y los flujos guiados', () => {
  it('existen en castellano y catalán, y el catalán no copia las frases largas', () => {
    for (const key of GUIDED_KEYS) {
      expect(tr(key, 'es').trim().length, `${key} es`).toBeGreaterThan(0);
      expect(tr(key, 'ca').trim().length, `${key} ca`).toBeGreaterThan(0);
      if (tr(key, 'es').length > 30) expect(tr(key, 'ca'), key).not.toBe(tr(key, 'es'));
    }
  });

  it('las marcas {name}, {n}… son las mismas en los dos idiomas', () => {
    const marks = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
    for (const key of GUIDED_KEYS) expect(marks(tr(key, 'ca')), key).toEqual(marks(tr(key, 'es')));
  });

  it('trf cambia las marcas por sus valores', () => {
    expect(trf('setupStep', 'es', { n: 2, total: 3 })).toBe('Paso 2 de 3');
    expect(trf('titleHello', 'ca', { name: 'Rayo' })).toBe('Hola de nou, Rayo!');
  });
});

const ZONE_KEYS: StringKey[] = ['zoneNeedGem', 'zoneNeedLevel', 'zoneOpened', 'zoneTreasure', 'treasures', 'treasureHint'];

describe('textos de las zonas', () => {
  it('existen en castellano y catalán', () => {
    for (const key of ZONE_KEYS) {
      expect(tr(key, 'es').trim().length, `${key} es`).toBeGreaterThan(0);
      expect(tr(key, 'ca').trim().length, `${key} ca`).toBeGreaterThan(0);
    }
  });
});

describe('textos de la cuenta de familia', () => {
  it('existen en castellano y catalán', () => {
    for (const key of FAMILY_KEYS) {
      expect(tr(key, 'es').trim().length, `${key} es`).toBeGreaterThan(0);
      expect(tr(key, 'ca').trim().length, `${key} ca`).toBeGreaterThan(0);
    }
  });

  it('el catalán no es una copia del castellano en las frases largas', () => {
    for (const key of FAMILY_KEYS) {
      if (tr(key, 'es').length > 30) expect(tr(key, 'ca'), key).not.toBe(tr(key, 'es'));
    }
  });
});

// Panel de dominio del docente (#55): todos los textos existen en es y ca.
describe('textos del panel de dominio', () => {
  const KEYS: StringKey[] = [
    'progressOpen', 'progressTitle', 'progressIntro', 'progressEmpty', 'progressStudent', 'progressFlag', 'progressFlagShort',
    'progressBackToClass', 'progressBackToTable', 'progressInProgress', 'progressNoneInProgress', 'progressSessions',
    'progressNoSessions', 'progressSessionLine', 'progressNotStarted',
  ];
  it('están en es y ca', () => {
    for (const key of KEYS) {
      expect(tr(key, 'es').trim().length, `${key} es`).toBeGreaterThan(0);
      expect(tr(key, 'ca').trim().length, `${key} ca`).toBeGreaterThan(0);
    }
  });
});

// Puzles de números (#117) y salas (#118): todos los textos en es y ca, con las mismas marcas.
const PUZZLE_KEYS: StringKey[] = [
  'puzzleBridge', 'puzzleScale', 'puzzleRiver', 'puzzleCart', 'puzzleBridgeHow', 'puzzleScaleHow', 'puzzleRiverHow',
  'puzzleCartBuild', 'puzzleCartFill', 'puzzleLimit', 'puzzleLimitOne', 'puzzleRiverFives', 'puzzleUndo', 'puzzleReset', 'puzzleReady',
  'puzzleHere', 'puzzleHopBack', 'puzzleHopForward', 'puzzlePlank', 'puzzleWeight', 'puzzleBar', 'puzzleCube',
  'puzzlePlaced', 'puzzleBarsCubes', 'puzzleNoFit', 'puzzleNoMore', 'puzzleCartFull', 'puzzleRegroup', 'puzzleTooLight',
  'puzzleTooHeavy', 'puzzleRiverWrong', 'puzzleUniPlaces', 'puzzleUniRemoves', 'puzzleUniHops', 'puzzleReveal',
  'puzzleSolved', 'puzzleAnother', 'puzzleBalanced', 'puzzleBridgeDone', 'puzzleCartDone', 'puzzleFrogDone',
  'puzzleStones', 'puzzleStonesClimb', 'puzzleStonesCount', 'puzzleStonesHidden', 'puzzleStonesNext', 'puzzleStonesHowMany',
  'puzzleStonesJump', 'puzzleStonesSink', 'puzzleStonesWrongCount', 'puzzleStonesAtTop', 'puzzleStonesHint1', 'puzzleStonesHint2',
  'puzzleUniLifts', 'puzzleUniClimbs', 'puzzleStonesDone', 'stonesNeedBoots', 'secretFound', 'shieldTitle', 'shieldCracked',
  'roomFound', 'roomStep', 'roomAssisted', 'roomTwist', 'roomNext', 'roomDone', 'roomPiece', 'roomPieces', 'roomNewHeart',
  'roomAllHearts', 'roomAgain',
  'sparkTitle', 'sparkCount', 'sparkCountBlocks', 'sparkBlocksLegend', 'sparkOdd', 'sparkSeries', 'sparkOrder', 'sparkPlates',
  'sparkPlateLabel', 'sparkWrong', 'sparkHintCountDots', 'sparkHintCountBlocks', 'sparkHintOdd', 'sparkHintUp', 'sparkHintDown',
  'sparkHintDouble', 'sparkHintOrder', 'sparkHintPlates', 'sparkGot', 'sparkHave', 'sparkHaveOne', 'sparkTecla', 'sparkLater',
  'sparkContinue', 'teclaTitle', 'teclaHello', 'teclaHave', 'teclaHaveOne', 'teclaFound', 'teclaPrice', 'teclaPriceOne', 'teclaSwap',
  'teclaOwned', 'teclaNeed', 'teclaNeedOne', 'teclaThanks', 'teclaBye', 'lockSparks',
  'mapButton', 'mapTitle', 'mapClose', 'mapYou', 'mapRoomOff', 'mapRoomOn', 'mapRoomDone', 'mapSpark', 'mapSparks', 'mapRooms',
  'mapHearts', 'mapVillage', 'mapCamp', 'mapRefuge', 'mapArena', 'landmarkTower', 'landmarkTree', 'landmarkStone', 'mapHint',
  'adultsPizarraCard', 'adultsPizarraCardText', 'teacherPizarraText', 'pizarraTitle', 'pizarraIntro', 'pizarraNote', 'pizarraSkill',
  'pizarraMinutes', 'pizarraMinutesN', 'pizarraTeams', 'pizarraTeamsLess', 'pizarraTeamsMore', 'pizarraBoss', 'pizarraSoundOn',
  'pizarraStart', 'pizarraContinue', 'pizarraContinueLeft', 'pizarraNew', 'pizarraLevel1', 'pizarraLevel2', 'pizarraLevel3',
  'pizarraTurn', 'pizarraChoose', 'pizarraReveal', 'pizarraHow', 'pizarraAsk', 'pizarraHits', 'pizarraOneHit', 'pizarraNoHits',
  'pizarraLeft', 'pizarraLeftOne', 'pizarraMinutesLeft', 'pizarraLastTurn', 'pizarraShrinks', 'pizarraStop', 'pizarraSavedTitle',
  'pizarraSavedText', 'pizarraSavedTextOne', 'pizarraMore', 'pizarraExit', 'pizarraWonTitle', 'pizarraWonText', 'pizarraAgain',
  'pizarraDiplomas', 'diplomaCount', 'diplomaLess', 'diplomaMore', 'diplomaClass', 'diplomaClassHint', 'diplomaPrint', 'diplomaSheets',
  'diplomaTitle', 'diplomaName', 'diplomaBody', 'diplomaSkill', 'diplomaClassLine',
  // Sesión corta del docente y clase en directo (#127).
  'teacherErrSession', 'pizarraMode', 'pizarraModeOffline', 'pizarraModeLive', 'pizarraLiveIntro', 'pizarraLiveLogin', 'pizarraLiveGoLogin',
  'pizarraLiveNoClasses', 'pizarraLiveLoading', 'pizarraLiveOffline', 'pizarraLiveClass', 'pizarraLivePlayers', 'pizarraPlayersLess',
  'pizarraPlayersMore', 'pizarraLivePlay', 'pizarraLiveHits', 'pizarraLiveWaiting', 'pizarraLiveStop', 'pizarraLiveEndText',
  'pizarraLiveEndTextOne', 'pizarraLiveSignOut', 'classLive', 'classLiveHelp', 'sessionStart', 'sessionEnd',
  // Reto de clase de la semana (#128).
  'weeklyTitle', 'weeklyHits', 'weeklyHitsOne', 'weeklyWon', 'weeklyNote', 'classWeekly', 'classWeeklyHelp', 'classWeeklyTurnOn',
  'classWeeklyTurnOff', 'classWeeklyIsOff', 'classWeeklyStatus',
];

describe('textos de los puzles', () => {
  it('existen en castellano y catalán, con las mismas marcas', () => {
    const marks = (text: string): string[] => text.match(/\{\w+\}/g) ?? [];
    for (const key of PUZZLE_KEYS) {
      expect(tr(key, 'es').trim().length, `${key} es`).toBeGreaterThan(0);
      expect(tr(key, 'ca').trim().length, `${key} ca`).toBeGreaterThan(0);
      expect(marks(tr(key, 'ca')), key).toEqual(marks(tr(key, 'es')));
    }
  });
});

describe('edad de consentimiento (#129)', () => {
  it('los textos la toman de CONSENT_AGE, sin escribir el número a mano', () => {
    const age = /menor(?:es|s)? de (\d+) (?:años|anys)/;
    expect(readFileSync(join(__dirname, '../src/i18n.ts'), 'utf8')).not.toMatch(age);
    expect(tr('familyConsentWhy', 'es').match(age)?.[1]).toBe(String(CONSENT_AGE));
    expect(tr('familyConsentWhy', 'ca').match(age)?.[1]).toBe(String(CONSENT_AGE));
  });
});

describe('nadie te echa de menos con pena (#263)', () => {
  it('ningún texto de la interfaz hace sentir culpa por no venir', async () => {
    const { STRINGS } = await import('../src/i18n');
    const { missesYouSadly } = await import('@kalku/content');
    for (const [key, value] of Object.entries(STRINGS)) {
      for (const text of [value.es, value.ca]) expect(missesYouSadly(text), `${key}: ${text}`).toBe(false);
    }
  });

  it('ningún texto mete prisa ni dice que algo no vuelve; Bartola y las brillantes no dicen «raro» (#180)', async () => {
    const { STRINGS } = await import('../src/i18n');
    const { hurries } = await import('@kalku/content');
    for (const [key, value] of Object.entries(STRINGS)) {
      for (const text of [value.es, value.ca]) expect(hurries(text), `${key}: ${text}`).toBe(false);
    }
    const surprises = Object.entries(STRINGS).filter(([key]) => key.startsWith('merchant') || key.startsWith('shiny') || key === 'lockMerchant');
    expect(surprises.length).toBeGreaterThan(12);
    for (const [key, value] of surprises) {
      for (const text of [value.es, value.ca]) expect(/\b(rar[oa]s?|rareza|especial|exclusiv)/i.test(text), `${key}: ${text}`).toBe(false);
    }
  });

  it('cada regla de la torre tiene nombre y frase corta: ≤ 6 palabras de 5 a 8 años, ≤ 10 de 8 a 12 (#181)', async () => {
    const { STRINGS } = await import('../src/i18n');
    const { TOWER_RULES } = await import('@kalku/content');
    const { towerRuleName, towerRuleText } = await import('../src/towerText');
    const words = (t: string): number => t.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
    for (const rule of [...TOWER_RULES, 'top' as const]) {
      for (const [key, max] of [[towerRuleName(rule), 3], [towerRuleText(rule, true), 6], [towerRuleText(rule, false), 10]] as const) {
        const value = STRINGS[key];
        expect(value, key).toBeDefined();
        for (const text of [value.es, value.ca]) expect(words(text), `${key}: ${text}`).toBeLessThanOrEqual(max);
      }
    }
  });

  it('ningún texto de la interfaz señala al que va por detrás («abierto por tu maestra», «pendientes») (#261)', async () => {
    const { STRINGS } = await import('../src/i18n');
    const { singlesOut } = await import('@kalku/content');
    for (const [key, value] of Object.entries(STRINGS)) {
      for (const text of [value.es, value.ca]) expect(singlesOut(text), `${key}: ${text}`).toBe(false);
    }
  });

  it('en la pareja nunca hay culpas ni comparaciones entre los dos (#182)', async () => {
    const { STRINGS } = await import('../src/i18n');
    const { blames } = await import('@kalku/content');
    const pair = Object.entries(STRINGS).filter(([key]) => key.startsWith('pair'));
    expect(pair.length).toBeGreaterThan(20);
    for (const [key, value] of pair) {
      for (const text of [value.es, value.ca]) expect(blames(text), `${key}: ${text}`).toBe(false);
    }
  });

  it('el Corro: en los dos idiomas, con las mismas marcas y sin culpas, prisas ni «has perdido»', async () => {
    const { STRINGS } = await import('../src/i18n');
    const { blames } = await import('@kalku/content');
    const marks = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
    const corro = Object.entries(STRINGS).filter(([key]) => key.startsWith('corro'));
    expect(corro.length).toBeGreaterThan(50);
    for (const [key, value] of corro) {
      expect(marks(value.ca), key).toEqual(marks(value.es));
      for (const text of [value.es, value.ca]) {
        expect(text.trim().length, key).toBeGreaterThan(0);
        expect(blames(text), `${key}: ${text}`).toBe(false);
        expect(/perdido|perdut|derrota|rápid|ràpid/i.test(text), `${key}: ${text}`).toBe(false);
      }
    }
  });

  it('el compañero que crece nunca compara, nunca echa de menos y no dice «evolucionar» (#177)', async () => {
    const { STRINGS } = await import('../src/i18n');
    const { COMPARES, missesYouSadly } = await import('@kalku/content');
    const growth = Object.entries(STRINGS).filter(([key]) => key.startsWith('growth') || key.startsWith('buddy') || key.startsWith('companion'));
    expect(growth.length).toBeGreaterThan(15);
    for (const [key, value] of growth) {
      for (const text of [value.es, value.ca]) {
        expect(missesYouSadly(text), `${key}: ${text}`).toBe(false);
        expect(COMPARES.some((r) => r.test(text)), `${key}: ${text}`).toBe(false);
        expect(/evoluci|evolucion/i.test(text), `${key}: ${text}`).toBe(false);
      }
    }
  });
});
