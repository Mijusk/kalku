import { describe, expect, it } from 'vitest';
import { applyAnswer, createProfile, masteredSkills, SKILLS, type MasteryProfile, type SkillId } from '@kalku/exercises';
import {
  CASTLES,
  challengeDamage,
  DUEL,
  DUEL_UPGRADES,
  duelKit,
  HEART_PIECES,
  HEARTS,
  KNOWLEDGE,
  knowledgeLevel,
  knowledgeMax,
  healSaved,
  levelUpHeal,
  nextKnowledgeStep,
  parseKnowledge,
  powers,
  ROOMS,
  startHearts,
  takeHit,
  wildcardsPerBattle,
  winCastle,
  type CastlesState,
  type PowersInput,
} from '../src/index.js';

/** Perfil que domina las `n` primeras habilidades del currículo. */
function masteringFirst(n: number): MasteryProfile {
  const profile = createProfile();
  for (const skill of SKILLS.slice(0, n)) profile[skill.id] = { mastery: 100, attempts: 20, correct: 18 };
  return profile;
}

const won = (...ids: string[]): CastlesState => ids.reduce<CastlesState>((state, id) => winCastle(state, id), {});
const fresh: PowersInput = { band: 'young', roomsDone: [], castles: {}, knowledge: 0 };

describe('💎 Saber (#223)', () => {
  it('cuenta las habilidades dominadas, también las que dio la prueba de nivel', () => {
    expect(knowledgeLevel(0, createProfile())).toBe(0);
    expect(knowledgeLevel(0, masteringFirst(7))).toBe(7);
    expect(knowledgeMax()).toBe(SKILLS.length);
  });

  it('guarda la mejor marca: aunque baje el dominio de una habilidad, Saber no baja', () => {
    const profile = masteringFirst(5);
    const best = knowledgeLevel(0, profile);
    expect(best).toBe(5);
    // Falla varias veces una dominada: deja de estar dominada…
    let worse = profile;
    const first = SKILLS[0]!.id as SkillId;
    for (let i = 0; i < 5; i += 1) worse = applyAnswer(worse, first, { correct: false, helped: false, slot: 'review' });
    expect(masteredSkills(worse)).toHaveLength(4);
    // …pero el poder se queda en 5.
    expect(knowledgeLevel(best, worse)).toBe(5);
  });

  it('se lee sin fiarse: entero de 0 al número de habilidades', () => {
    expect(parseKnowledge(undefined)).toBe(0);
    expect(parseKnowledge('7')).toBe(0);
    expect(parseKnowledge(-3)).toBe(0);
    expect(parseKnowledge(2.5)).toBe(0);
    expect(parseKnowledge(6)).toBe(6);
    expect(parseKnowledge(999)).toBe(SKILLS.length);
  });

  it('el reto pega 14, 16, 18 y 20 con 0, 4, 10 y 16 habilidades dominadas, y nunca baja al dominar más', () => {
    expect(KNOWLEDGE.base).toBe(DUEL.damage.challenge);
    expect([0, 3, 4, 9, 10, 15, 16, 25].map(challengeDamage)).toEqual([14, 14, 16, 16, 18, 18, 20, 20]);
    for (let n = 1; n <= SKILLS.length; n += 1) expect(challengeDamage(n)).toBeGreaterThanOrEqual(challengeDamage(n - 1));
    expect(nextKnowledgeStep(0)).toEqual({ mastered: 4, challenge: 16 });
    expect(nextKnowledgeStep(12)).toEqual({ mastered: 16, challenge: 20 });
    expect(nextKnowledgeStep(16)).toBeUndefined();
  });

  it('el kit del duelo lleva el reto con Saber; las mejoras de castillo no lo tocan', () => {
    expect(duelKit({}).challenge).toBe(14);
    expect(duelKit({}, 10).challenge).toBe(18);
    expect(duelKit(won('castillo-sumas', 'torre-restas'), 16)).toMatchObject({ challenge: 20, shield: 'red', starCard: true });
  });
});

describe('«Mis poderes» (#224)', () => {
  it('cinco filas en orden, cada una con texto en es y ca, sin rapidez ni nada que comprar', () => {
    const rows = powers(fresh);
    expect(rows.map((r) => r.id)).toEqual(['hearts', 'shield', 'cards', 'chain', 'knowledge']);
    for (const band of ['young', 'older'] as const) {
      for (const input of [{ ...fresh, band }, { band, roomsDone: ROOMS.map((r) => r.id), castles: won(...CASTLES.map((c) => c.id)), knowledge: knowledgeMax() }]) {
        for (const row of powers(input)) {
          for (const text of [row.name, row.now, ...(row.next ? [row.next] : [])]) {
            expect(text.es, row.id).not.toBe('');
            expect(text.ca, row.id).not.toBe('');
            expect(`${text.es} ${text.ca}`).not.toMatch(/rápid|ràpid|velocidad|velocitat|compra|Cifras|Xifres/i);
          }
        }
      }
    }
  });

  it('de partida: 6 corazones de 8, Escudo azul, dos cartas, Cadena de 6, 8 y 16 y Saber a 0', () => {
    const [hearts, shield, cards, chain, knowledge] = powers(fresh);
    expect(hearts).toMatchObject({ have: 6, cells: 6 + HEART_PIECES.maxExtra });
    expect(hearts?.next?.es).toContain('4 salas');
    expect(shield).toMatchObject({ have: 1, cells: 3 });
    expect(shield?.next?.es).toBe('Siguiente: Escudo rojo, en Torre de las Restas.');
    expect(cards).toMatchObject({ have: 1, cells: 2 });
    expect(chain).toMatchObject({ have: 1, cells: 3 });
    expect(chain?.now.es).toBe('La Cadena pega 6, 8 y 16.');
    expect(chain?.now.ca).toBe('La Cadena pica 6, 8 i 16.');
    expect(knowledge).toMatchObject({ have: 0, cells: SKILLS.length, marks: [4, 10, 16] });
    expect(knowledge?.next?.es).toBe('Siguiente: domina 4 habilidades más y el reto pegará 16.');
  });

  it('las barras de botón salen de las mejoras de castillo: una casilla de partida y una por mejora', () => {
    for (const button of ['shield', 'cards', 'chain'] as const) {
      const row = powers(fresh).find((r) => r.id === button);
      expect(row?.cells, button).toBe(1 + DUEL_UPGRADES.filter((u) => u.button === button).length);
    }
    const all = powers({ ...fresh, castles: won(...CASTLES.map((c) => c.id)) });
    for (const row of all.filter((r) => r.id === 'shield' || r.id === 'cards' || r.id === 'chain')) {
      expect(row.have, row.id).toBe(row.cells);
      expect(row.next, row.id).toBeUndefined();
    }
    expect(all.find((r) => r.id === 'shield')?.now.es).toMatch(/^Escudo dorado: /);
  });

  it('cada poder respeta su tope y nunca baja con más salas, más castillos o más habilidades', () => {
    let before = powers(fresh);
    let castles: CastlesState = {};
    const rooms: string[] = [];
    for (let step = 0; step < Math.max(ROOMS.length, CASTLES.length, SKILLS.length); step += 1) {
      const room = ROOMS[step];
      if (room) rooms.push(room.id);
      const castle = CASTLES[step];
      if (castle) castles = winCastle(castles, castle.id);
      const after = powers({ band: 'older', roomsDone: rooms, castles, knowledge: step + 1 });
      after.forEach((row, i) => {
        expect(row.have, row.id).toBeGreaterThanOrEqual(before[i]?.have ?? 0);
        expect(row.have, row.id).toBeLessThanOrEqual(row.cells);
      });
      before = after;
    }
    expect(before.find((r) => r.id === 'hearts')).toMatchObject({ have: 8, cells: 8, next: undefined });
    expect(before.find((r) => r.id === 'knowledge')).toMatchObject({ have: SKILLS.length, next: undefined });
    // Un número raro de Saber no rompe la barra.
    expect(powers({ ...fresh, knowledge: 999 }).find((r) => r.id === 'knowledge')?.have).toBe(SKILLS.length);
  });

  it('los comodines son una línea fija: 3 de 5 a 8 años y 2 de 8 a 12', () => {
    expect(wildcardsPerBattle('young')).toBe(3);
    expect(wildcardsPerBattle('older')).toBe(2);
  });
});

describe('subir de nivel cura 1 ♥ (#225, acta del Guardián)', () => {
  const hurt = takeHit(startHearts('young', 6), 2).state;
  const battle = { boss: false, exam: false };

  it('en un combate normal cura 1 al momento', () => {
    expect(levelUpHeal(hurt, 0, battle)).toEqual({ state: { ...hurt, hearts: 5 }, healed: 1, saved: 0 });
  });

  it('en el jefe, el Guardián o una prueba no cura dentro: deja 1 guardado para el final', () => {
    for (const place of [{ boss: true, exam: false }, { boss: false, exam: true }, { boss: true, exam: true }]) {
      const out = levelUpHeal(hurt, 0, place);
      expect(out.state).toBe(hurt);
      expect(out.healed).toBe(0);
      expect(out.saved).toBe(1);
    }
  });

  it('al acabar el combate se suma lo guardado, sin pasar del máximo, gane o pierda', () => {
    expect(healSaved(hurt, 1)).toEqual({ state: { ...hurt, hearts: 5 }, healed: 1 });
    const empty = { ...hurt, hearts: 0 };
    expect(healSaved(empty, 1).state.hearts).toBe(1);
    const full = startHearts('young', undefined, 2);
    expect(healSaved(full, 1)).toEqual({ state: full, healed: 0 });
    expect(healSaved({ ...full, hearts: full.max - 1 }, 3).state.hearts).toBe(full.max);
    expect(healSaved(hurt, 0)).toEqual({ state: hurt, healed: 0 });
    expect(healSaved(hurt, Number.NaN)).toEqual({ state: hurt, healed: 0 });
  });

  it('fuera del combate (puzles, acertijos, cofre) cura 1 al momento, sin tope por combate', () => {
    const world = { boss: false, exam: false, world: true };
    expect(levelUpHeal(hurt, 0, world)).toEqual({ state: { ...hurt, hearts: 5 }, healed: 1, saved: 0 });
    // El tope de 1 por combate no cuenta fuera: aunque ya se curara antes, cura otra vez.
    expect(levelUpHeal(hurt, 5, world).healed).toBe(1);
    // También los corazones de más de los trocitos, pero nunca por encima del máximo.
    const extra = startHearts('older', 7, 2);
    expect(levelUpHeal(extra, 0, world).state.hearts).toBe(8);
    const full = startHearts('older', undefined, 2);
    expect(levelUpHeal(full, 0, world)).toEqual({ state: full, healed: 0, saved: 0 });
  });

  it('en un combate normal, dentro del tope de 1 recuperado por combate, y nunca por encima del máximo', () => {
    expect(HEARTS.healPerBattle).toBe(1);
    expect(levelUpHeal(hurt, 1, battle).healed).toBe(0);
    const full = startHearts('young', undefined);
    expect(levelUpHeal(full, 0, battle)).toEqual({ state: full, healed: 0, saved: 0 });
  });
});
