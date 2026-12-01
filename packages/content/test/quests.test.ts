import { createRng } from '@kalku/exercises';
import { generateRegion, isReachable, isWalkable, REGIONS } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import {
  advanceQuest,
  anchorPoint,
  clueText,
  countSpots,
  FIND_STEPS,
  findClue,
  followClue,
  nextQuest,
  parseQuest,
  QUEST_TEMPLATES,
  questReward,
  questTemplate,
  questText,
  REGION_STORIES,
  takenTiles,
  validateQuests,
  type Quest,
} from '../src/index.js';

describe('encargos de los personajes', () => {
  it('los datos son válidos', () => {
    expect(validateQuests()).toEqual([]);
  });

  it('nunca se acaban y nunca repiten personaje dos veces seguidas', () => {
    const rng = createRng(7);
    let quest: Quest | undefined;
    for (let i = 0; i < 5000; i++) {
      const next = nextQuest(rng, quest);
      expect(next.npc).not.toBe(quest?.npc);
      const t = questTemplate(next.template);
      expect(t).toBeDefined();
      const [min, max] = t?.count?.young ?? [t?.min ?? 99, t?.max ?? -1];
      expect(next.need).toBeGreaterThanOrEqual(min);
      expect(next.need).toBeLessThanOrEqual(max);
      expect(next.reward).toBeGreaterThan(0);
      quest = next;
    }
  });

  it('primero se habla con quien lo pide; luego cuenta lo que toca', () => {
    let q: Quest = { template: 'lina-rescue', npc: 'lina', kind: 'rescue', need: 2, have: 0, accepted: false, reward: 30 };
    expect(advanceQuest(q, { type: 'battleWon', rescued: true }).changed).toBe(false);
    expect(advanceQuest(q, { type: 'talked', npc: 'bruno' }).changed).toBe(false);
    q = advanceQuest(q, { type: 'talked', npc: 'lina' }).quest;
    expect(q.accepted).toBe(true);
    // Ganar sin rescatar no cuenta para Lina.
    expect(advanceQuest(q, { type: 'battleWon', rescued: false }).changed).toBe(false);
    q = advanceQuest(q, { type: 'battleWon', rescued: true }).quest;
    const end = advanceQuest(q, { type: 'battleWon', rescued: true });
    expect(end.done).toBe(true);
    expect(end.quest.have).toBe(2);
  });

  it('no muta el encargo y nunca baja el contador', () => {
    const q: Quest = { template: 'bruno-planks', npc: 'bruno', kind: 'collect', need: 3, have: 1, accepted: true, reward: 40 };
    const copy = { ...q };
    const out = advanceQuest(q, { type: 'riddleSolved' });
    expect(q).toEqual(copy);
    expect(out.quest.have).toBe(1);
  });

  it('los textos ponen la cantidad', () => {
    const t = QUEST_TEMPLATES[0];
    if (!t) throw new Error('sin encargos');
    expect(questText(t.objective, 3, 'es')).toContain('3');
    expect(questText(t.objective, 3, 'ca')).not.toContain('{n}');
  });

  it('el guardado se corrige o se descarta', () => {
    expect(parseQuest(null)).toBeNull();
    expect(parseQuest({ template: 'no-existe' })).toBeNull();
    expect(parseQuest({ template: 'bruno-planks', need: 99, have: 99, accepted: true })).toEqual({
      template: 'bruno-planks', npc: 'bruno', kind: 'collect', need: 4, have: 3, accepted: true, reward: 50,
    });
  });
});

describe('encargos de llevar, contar y buscar (#147)', () => {
  const regionOf = (npc: string) => REGION_STORIES.find((r) => r.npcs[npc as keyof typeof r.npcs] !== undefined);
  const mapOf = (regionId: string) => {
    const spec = REGIONS.find((r) => r.id === regionId);
    if (!spec) throw new Error(regionId);
    return generateRegion(spec, spec.seed);
  };

  it('cada personaje tiene dos tipos o más, y llevar va a alguien de la misma región', () => {
    for (const npc of new Set(QUEST_TEMPLATES.map((q) => q.npc))) {
      expect(new Set(QUEST_TEMPLATES.filter((q) => q.npc === npc).map((q) => q.kind)).size, npc).toBeGreaterThanOrEqual(2);
    }
    for (const q of QUEST_TEMPLATES.filter((x) => x.kind === 'deliver')) {
      expect(q.to).toBeDefined();
      expect(regionOf(q.to ?? '')?.id, q.id).toBe(regionOf(q.npc)?.id);
    }
  });

  it('el siguiente intenta no repetir tipo; contar y buscar llevan semilla y contar, cuántas según la edad', () => {
    for (const band of ['young', 'older'] as const) {
      const rng = createRng(11);
      let quest: Quest | undefined;
      for (let i = 0; i < 3000; i++) {
        const next = nextQuest(rng, quest, QUEST_TEMPLATES, band);
        expect(next.npc).not.toBe(quest?.npc);
        expect(next.kind).not.toBe(quest?.kind);
        const t = questTemplate(next.template);
        if (next.kind === 'count' || next.kind === 'find') expect(Number.isInteger(next.seed)).toBe(true);
        else expect(next.seed).toBeUndefined();
        if (t?.count) {
          expect(next.need).toBeGreaterThanOrEqual(t.count[band][0]);
          expect(next.need).toBeLessThanOrEqual(t.count[band][1]);
        }
        expect(next.reward).toBe(questReward(next.kind, next.need));
        quest = next;
      }
    }
  });

  it('contar: con la misma semilla, las mismas cosas en el mismo sitio, todas en hierba que se pisa y se ve', () => {
    for (const t of QUEST_TEMPLATES.filter((q) => q.kind === 'count')) {
      const story = regionOf(t.npc);
      if (!story || !t.count) throw new Error(t.id);
      const map = mapOf(story.id);
      const anchor = story.npcs[t.npc];
      const center = anchor ? anchorPoint(map, anchor) : undefined;
      if (!center) throw new Error(t.id);
      const taken = takenTiles(map, story.id);
      const needs = [...new Set([...range(t.count.young), ...range(t.count.older)])];
      for (let seed = 0; seed < 60; seed++) {
        for (const need of needs) {
          const spots = countSpots(map, center, need, seed, taken);
          expect(spots, `${t.id} semilla ${seed}, ${need}`).toHaveLength(need);
          expect(new Set(spots.map((p) => `${p.x},${p.y}`)).size).toBe(need);
          for (const p of spots) {
            expect(['grass', 'tallGrass'], `${t.id} (${p.x}, ${p.y})`).toContain(map.tiles[p.y * map.width + p.x]);
            expect(taken.has(`${p.x},${p.y}`)).toBe(false);
            expect(Math.abs(p.x - center.x) + Math.abs(p.y - center.y)).toBeGreaterThanOrEqual(2);
            // Se ve desde quien lo pide: cabe en la pantalla (30 × 17 casillas), también con el teclado al lado.
            expect(Math.abs(p.x - center.x)).toBeLessThanOrEqual(9);
            expect(Math.abs(p.y - center.y)).toBeLessThanOrEqual(6);
          }
          expect(isReachable(map, map.entrance, spots[0] ?? center)).toBe(true);
          if (seed < 3) expect(countSpots(map, center, need, seed, taken)).toEqual(spots);
        }
      }
    }
    // Recorre 60 semillas por encargo: en la CI pasa de los 5 s por defecto.
  }, 30_000);

  it('buscar: la pista lleva, paso a paso, a una casilla a la que se llega andando', () => {
    for (const t of QUEST_TEMPLATES.filter((q) => q.kind === 'find')) {
      const story = regionOf(t.from ?? t.npc);
      if (!story) throw new Error(t.id);
      const map = mapOf(story.id);
      const anchor = story.npcs[t.from ?? t.npc];
      const from = anchor ? anchorPoint(map, anchor) : undefined;
      if (!from) throw new Error(t.id);
      const taken = takenTiles(map, story.id);
      for (const band of ['young', 'older'] as const) {
        for (let seed = 0; seed < 200; seed++) {
          const clue = findClue(map, from, seed, band, taken);
          expect(clue, `${t.id} ${band} ${seed}`).toBeDefined();
          if (!clue) continue;
          const steps = Math.abs(clue.dx) + Math.abs(clue.dy);
          expect(steps).toBeGreaterThanOrEqual(FIND_STEPS[band].min);
          expect(steps).toBeLessThanOrEqual(FIND_STEPS[band].max);
          const path = followClue(from, clue.dx, clue.dy);
          expect(path.at(-1)).toEqual(clue.tile);
          for (const p of path) expect(isWalkable(map.tiles[p.y * map.width + p.x]), `${t.id} paso (${p.x}, ${p.y})`).toBe(true);
          expect(isReachable(map, map.entrance, clue.tile)).toBe(true);
          expect(taken.has(`${clue.tile.x},${clue.tile.y}`)).toBe(false);
          if (seed < 3) expect(findClue(map, from, seed, band, taken)).toEqual(clue);
        }
      }
    }
  });

  it('las pistas se leen en los dos idiomas', () => {
    expect(clueText({ dx: 4, dy: -2 }, 'es')).toBe('4 pasos a la derecha y 2 pasos hacia arriba');
    expect(clueText({ dx: -1, dy: 3 }, 'ca')).toBe("1 pas a l'esquerra i 3 passos cap avall");
    expect(clueText({ dx: 0, dy: 1 }, 'es')).toBe('1 paso hacia abajo');
    const t = questTemplate('bruno-hammer');
    if (!t) throw new Error('sin martillo');
    expect(questText(t.objective, 1, 'ca', clueText({ dx: 2, dy: 0 }, 'ca'))).toBe("Busca el martell: des d'en Bruno, 2 passos a la dreta");
  });

  it('llevar se cumple al llegar a quien lo recibe; contar, con el número justo (fallar no cambia nada); buscar, al pisarlo', () => {
    const deliver: Quest = { template: 'tecla-scarf', npc: 'tecla', kind: 'deliver', need: 1, have: 0, accepted: true, reward: 20 };
    expect(advanceQuest(deliver, { type: 'talked', npc: 'tecla' }).changed).toBe(false);
    expect(advanceQuest(deliver, { type: 'battleWon', rescued: true }).changed).toBe(false);
    expect(advanceQuest(deliver, { type: 'talked', npc: 'lina' }).done).toBe(true);
    const count: Quest = { template: 'olma-mushrooms', npc: 'olma', kind: 'count', need: 7, have: 0, accepted: true, reward: 30, seed: 5 };
    const wrong = advanceQuest(count, { type: 'counted', answer: 6 });
    expect(wrong.changed).toBe(false);
    expect(wrong.quest).toEqual(count);
    expect(advanceQuest(count, { type: 'counted', answer: 7 }).done).toBe(true);
    // Sin aceptar, nada cuenta.
    expect(advanceQuest({ ...count, accepted: false }, { type: 'counted', answer: 7 }).changed).toBe(false);
    const find: Quest = { template: 'cuco-feather', npc: 'cuco', kind: 'find', need: 1, have: 0, accepted: true, reward: 30, seed: 9 };
    expect(advanceQuest(find, { type: 'riddleSolved' }).changed).toBe(false);
    expect(advanceQuest(find, { type: 'found' }).done).toBe(true);
  });

  it('el guardado de un tipo nuevo se lee bien y uno roto se descarta', () => {
    const count = { template: 'olma-mushrooms', npc: 'olma', kind: 'count', need: 14, have: 0, accepted: true, reward: 30, seed: 42 };
    expect(parseQuest(JSON.parse(JSON.stringify(count)))).toEqual(count);
    expect(parseQuest({ ...count, need: 999 })?.need).toBe(24);
    expect(parseQuest({ ...count, seed: undefined })).toBeNull();
    expect(parseQuest({ ...count, seed: -3 })).toBeNull();
    expect(parseQuest({ ...count, seed: 'x' })).toBeNull();
    expect(parseQuest({ template: 'cuco-feather', seed: 3, have: 5, accepted: true })).toEqual({ template: 'cuco-feather', npc: 'cuco', kind: 'find', need: 1, have: 0, accepted: true, reward: 30, seed: 3 });
    expect(parseQuest({ template: 'pedrolo-stone', accepted: true, seed: 3 })).toEqual({ template: 'pedrolo-stone', npc: 'pedrolo', kind: 'deliver', need: 1, have: 0, accepted: true, reward: 20 });
  });

  it('el premio son Cifras y el encargo no lleva XP', () => {
    for (const t of QUEST_TEMPLATES) {
      const q = nextQuest(createRng(1), undefined, [t]);
      expect(q.reward).toBeGreaterThan(0);
      expect(Object.keys(q)).not.toContain('xp');
    }
  });
});

function range([a, b]: readonly [number, number]): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}
