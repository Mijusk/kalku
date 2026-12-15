import { describe, expect, it } from 'vitest';
import { createProfile, createRng, SKILLS, type MasteryProfile, type SkillId } from '@kalku/exercises';
import {
  BASE_KIT,
  CASTLES,
  chainLinks,
  chargeMeter,
  creatureAction,
  DUEL,
  DUEL_UPGRADES,
  duelKit,
  EMPTY_METER,
  gestureGain,
  healHeart,
  NEW_STORY,
  parseCastles,
  spendMeter,
  startHearts,
  upgradeOfCastle,
  upgradesWon,
  validateUpgrades,
  winCastle,
  withCastlesSoFar,
  type CastlesState,
} from '../src/index.js';

function profileAt(upTo: SkillId): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS) {
    if (skill.id === upTo) break;
    profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  }
  return profile;
}

const won = (...ids: string[]): CastlesState => ids.reduce<CastlesState>((state, id) => winCastle(state, id), {});

describe('mejoras de botón de los castillos', () => {
  it('son datos: una por castillo que existe, con textos en es y ca', () => {
    expect(validateUpgrades()).toEqual([]);
    expect(DUEL_UPGRADES.map((u) => [u.castle, u.id])).toEqual([
      ['castillo-sumas', 'starCard'],
      ['torre-restas', 'redShield'],
      ['castillo-decenas', 'reserve'],
      ['fortaleza-tablas', 'tableChain'],
      ['palacio-reparto', 'goldShield'],
      ['molino-trozos', 'halfCells'],
      ['castillo-mercado', 'weightCard'],
      ['castillo-espejos', 'lighthouse'],
    ]);
    for (const castle of CASTLES) expect(upgradeOfCastle(castle.id), castle.id).toBeDefined();
    expect(validateUpgrades([...DUEL_UPGRADES, { ...DUEL_UPGRADES[0]!, castle: 'no-existe' }])).not.toEqual([]);
  });

  it('sin castillos ganados, el kit de partida: Escudo azul, Cadena de 6, 8 y 16', () => {
    expect(duelKit({})).toEqual(BASE_KIT);
    expect(BASE_KIT).toEqual({ shield: 'blue', starCard: false, reserve: false, chain: [6, 8, 16], challenge: 14 });
    // Tener llaves sin ganar al Guardián no da nada.
    expect(duelKit({ 'castillo-sumas': { keys: ['a'], won: false } })).toEqual(BASE_KIT);
  });

  it('Sumas: carta estrella, el reto acertado a la primera llena 2 casillas', () => {
    const kit = duelKit(won('castillo-sumas'));
    expect(kit.starCard).toBe(true);
    expect(gestureGain({ gesture: 'card', slot: 'challenge', firstTry: true }, kit)).toBe(DUEL.starGain);
    expect(gestureGain({ gesture: 'card', slot: 'current', firstTry: true }, kit)).toBe(1);
    expect(gestureGain({ gesture: 'card', slot: 'challenge', firstTry: false }, kit)).toBe(0);
    expect(gestureGain({ gesture: 'card', slot: 'challenge', firstTry: true }, BASE_KIT)).toBe(1);
  });

  it('Restas: Escudo rojo, al parar a la primera devuelve 4 (10 si era golpe fuerte)', () => {
    const kit = duelKit(won('castillo-sumas', 'torre-restas'));
    expect(kit.shield).toBe('red');
    expect(creatureAction('attack', { kind: kit.shield, firstTry: true })).toEqual({ hearts: 0, blocked: true, bounce: 4, heal: 0 });
    expect(creatureAction('smash', { kind: kit.shield, firstTry: true })).toEqual({ hearts: 0, blocked: true, bounce: 10, heal: 0 });
    // Escribiendo, después de fallar al elegir: para igual, pero sin rebote.
    expect(creatureAction('smash', { kind: kit.shield, firstTry: false })).toEqual({ hearts: 0, blocked: true, bounce: 0, heal: 0 });
  });

  it('Cifras: reserva en el ábaco (1 de 5 a 8, 2 de 8 a 12) que rellena hasta la mitad al gastar la Cadena', () => {
    const kit = duelKit(won('castillo-decenas'));
    expect(kit.reserve).toBe(true);
    let older = chargeMeter(EMPTY_METER, 'older', 4, kit);
    older = chargeMeter(older, 'older', 1, kit);
    older = chargeMeter(older, 'older', 1, kit);
    older = chargeMeter(older, 'older', 1, kit);
    expect(older).toEqual({ sparks: 4, reserve: 2 });
    expect(spendMeter(older, 'older')).toEqual({ sparks: 2, reserve: 0 });
    const young = chargeMeter(chargeMeter(EMPTY_METER, 'young', 3, kit), 'young', 2, kit);
    expect(young).toEqual({ sparks: 3, reserve: 1 });
    expect(spendMeter(young, 'young')).toEqual({ sparks: 1, reserve: 0 });
  });

  it('Tablas: la Cadena pega 6, 12 y 18', () => {
    const kit = duelKit(won('fortaleza-tablas'));
    expect(kit.chain).toEqual([6, 12, 18]);
    expect(chainLinks(profileAt('mult-6-7'), createRng(1), kit).map((l) => l.damage)).toEqual([6, 12, 18]);
  });

  it('Reparto: Escudo dorado, que además devuelve y cura 1 ♥ al parar a la primera un golpe fuerte (dentro del tope)', () => {
    const kit = duelKit(won('torre-restas', 'palacio-reparto'));
    expect(kit.shield).toBe('gold');
    expect(creatureAction('smash', { kind: 'gold', firstTry: true })).toEqual({ hearts: 0, blocked: true, bounce: 10, heal: 1 });
    expect(creatureAction('attack', { kind: 'gold', firstTry: true }).heal).toBe(0);
    expect(creatureAction('smash', { kind: 'gold', firstTry: false }).heal).toBe(0);
    // El tope: si ya ha recuperado un corazón en este combate (por ejemplo, otro golpe fuerte parado), no cura más.
    const hurt = startHearts('older', 3);
    expect(healHeart(hurt, 1).healed).toBe(0);
  });

  it('un guardado viejo recibe las mejoras de los castillos que la historia ya dejó atrás', () => {
    const old = withCastlesSoFar(parseCastles({}), { ...NEW_STORY, region: 'lago-reparto', step: 0 });
    expect(upgradesWon(old).map((u) => u.id)).toEqual(['starCard', 'redShield', 'reserve', 'tableChain']);
    expect(duelKit(old)).toEqual({ shield: 'red', starCard: true, reserve: true, chain: [6, 12, 18], challenge: 14 });
    expect(duelKit(withCastlesSoFar({}, NEW_STORY))).toEqual(BASE_KIT);
  });
});
