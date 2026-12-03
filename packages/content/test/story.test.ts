import { describe, expect, it } from 'vitest';
import {
  advanceStory,
  chaptersDone,
  CHARACTERS,
  currentStep,
  END_STEP,
  fillText,
  hasTool,
  isStoryDone,
  LEGACY_STEPS,
  NEW_STORY,
  npcAnchor,
  npcVisible,
  objectiveText,
  parseStory,
  REGION_STORIES,
  regionStory,
  SCENES,
  serializeStory,
  STORY,
  stepIndex,
  toolOfScene,
  TOOL_IDS,
  TOOLS,
  validateStory,
  zonesOpenedByStory,
  zonesOpenedSoFar,
  ZONES,
  type StoryEvent,
  type StoryState,
} from '../src/index.js';

/** Juega la historia entera con los eventos justos, como lo haría un niño. */
function playAll(): { state: StoryState; log: ReturnType<typeof advanceStory>[] } {
  const picked: StoryEvent = { type: 'picked' };
  const events: StoryEvent[] = [
    { type: 'prologueSeen' },
    { type: 'created' },
    { type: 'trained' },
    { type: 'battleWon', where: 'wild' },
    { type: 'talked', npc: 'bruno' },
    // Los cinco huecos del puente.
    picked,
    picked,
    picked,
    picked,
    picked,
    { type: 'talked', npc: 'pedrolo' },
    { type: 'castleWon', castle: 'castillo-sumas' },
    { type: 'talked', npc: 'tecla' },
    { type: 'talked', npc: 'lina' },
    { type: 'battleWon', where: 'crystal', crystal: 2 },
    { type: 'battleWon', where: 'crystal', crystal: 0 },
    { type: 'battleWon', where: 'crystal', crystal: 1 },
    { type: 'talked', npc: 'lina' },
    // Las tres capas de zarzas.
    picked,
    picked,
    picked,
    { type: 'talked', npc: 'lina' },
    { type: 'castleWon', castle: 'torre-restas' },
    { type: 'battleWon', where: 'boss' },
  ];
  let state = NEW_STORY;
  const log = [];
  for (const e of events) {
    const out = advanceStory(state, e);
    expect(out.changed, JSON.stringify(e)).toBe(true);
    log.push(out);
    state = out.state;
  }
  return { state, log };
}

describe('datos de la historia', () => {
  it('son válidos', () => {
    expect(validateStory()).toEqual([]);
  });

  it('todos los diálogos existen en castellano y catalán', () => {
    for (const [id, lines] of Object.entries(SCENES)) {
      expect(lines.length, id).toBeGreaterThan(0);
      for (const line of lines) {
        expect(line.text.es.trim(), id).not.toBe('');
        expect(line.text.ca.trim(), id).not.toBe('');
        expect(CHARACTERS.some((c) => c.id === line.who), id).toBe(true);
      }
    }
  });

  it('cada paso apunta a escenas y zonas que existen', () => {
    for (const step of STORY) {
      for (const scene of [step.intro, step.outro]) if (scene) expect(SCENES[scene], `${step.id} → ${scene}`).toBeDefined();
      if (step.opensZone) expect(ZONES.some((z) => z.id === step.opensZone), step.id).toBe(true);
    }
  });
});

describe('advanceStory', () => {
  it('se puede jugar de principio a fin', () => {
    const { state, log } = playAll();
    expect(isStoryDone(state)).toBe(true);
    expect(log.at(-1)?.finished).toBe(true);
    expect(log.at(-1)?.scenes).toContain('finale');
    expect(chaptersDone(state)).toBe(6);
  });

  it('abre las tres zonas en orden: puente, cueva y muralla de zarzas', () => {
    const { log } = playAll();
    expect(log.map((o) => o.zoneOpened).filter(Boolean)).toEqual(['puente-roto', 'cueva', 'muralla-zarzas']);
  });

  it('avisa de cada capítulo terminado una vez', () => {
    const { log } = playAll();
    expect(log.map((o) => o.chapterDone).filter((c) => c !== undefined)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('los sellos de los castillos dan su herramienta con el diálogo del final', () => {
    const { log } = playAll();
    const tools = log.flatMap((o) => o.scenes).map(toolOfScene).filter(Boolean);
    expect(tools).toEqual(['plank', 'trufa', 'block']);
  });

  it('cuenta los huecos del puente de uno en uno y saca los diálogos a mitad', () => {
    let state: StoryState = { region: 'pradera-uno', step: stepIndex('bridge'), count: 0, crystals: [] };
    const first = advanceStory(state, { type: 'picked' });
    expect(first.item).toEqual({ id: 'plank', have: 1, need: 5 });
    expect(first.scenes).toEqual([]);
    state = first.state;
    expect(objectiveText(state, 'es')?.counter).toBe('1/5');
    const scenes: string[] = [];
    for (let i = 0; i < 4; i++) {
      const out = advanceStory(state, { type: 'picked' });
      scenes.push(...out.scenes);
      state = out.state;
    }
    expect(scenes).toEqual(['bridge-tachon', 'bridge-twist', 'bruno-fixes']);
    expect(currentStep(state)?.id).toBe('meet-pedrolo');
  });

  it('el castillo solo se gana con su Guardián', () => {
    const state: StoryState = { region: 'pradera-uno', step: stepIndex('castle-sumas'), count: 0, crystals: [] };
    expect(advanceStory(state, { type: 'castleWon', castle: 'torre-restas' }).changed).toBe(false);
    expect(advanceStory(state, { type: 'battleWon', where: 'boss' }).changed).toBe(false);
    const won = advanceStory(state, { type: 'castleWon', castle: 'castillo-sumas' });
    expect(won.chapterDone).toBe(3);
    expect(won.scenes).toEqual(['aina-bell']);
  });

  it('un cristal ya encendido no cuenta dos veces', () => {
    const start: StoryState = { step: stepIndex('crystals'), count: 0, crystals: [] };
    const once = advanceStory(start, { type: 'battleWon', where: 'crystal', crystal: 1 });
    const twice = advanceStory(once.state, { type: 'battleWon', where: 'crystal', crystal: 1 });
    expect(twice.changed).toBe(false);
    expect(twice.state).toBe(once.state);
  });

  it('hablar con quien no toca no cambia nada', () => {
    const state: StoryState = { step: stepIndex('meet-bruno'), count: 0, crystals: [] };
    expect(advanceStory(state, { type: 'talked', npc: 'lina' }).changed).toBe(false);
    expect(advanceStory(state, { type: 'battleWon', where: 'boss' }).changed).toBe(false);
  });

  it('no muta el estado que recibe', () => {
    const state: StoryState = { step: stepIndex('crystals'), count: 0, crystals: [] };
    const copy = structuredClone(state);
    advanceStory(state, { type: 'battleWon', where: 'crystal', crystal: 0 });
    expect(state).toEqual(copy);
  });

  it('perder nunca hace retroceder: no hay evento de derrota y ningún evento baja el paso', () => {
    const all: StoryEvent[] = [
      { type: 'prologueSeen' },
      { type: 'created' },
      { type: 'trained' },
      { type: 'battleWon', where: 'wild' },
      { type: 'battleWon', where: 'crystal', crystal: 0 },
      { type: 'battleWon', where: 'boss' },
      { type: 'talked', npc: 'tecla' },
      { type: 'riddleSolved' },
      { type: 'picked' },
      { type: 'castleWon', castle: 'castillo-sumas' },
      { type: 'castleWon', castle: 'torre-restas' },
    ];
    for (let step = 0; step <= STORY.length; step++) {
      for (const e of all) {
        const out = advanceStory({ step, count: 0, crystals: [] }, e);
        expect(out.state.step).toBeGreaterThanOrEqual(step);
      }
    }
  });
});

describe('estado guardado', () => {
  it('corrige lo que no es válido', () => {
    expect(parseStory(undefined)).toEqual(NEW_STORY);
    expect(parseStory({ step: -3 })).toEqual(NEW_STORY);
    expect(parseStory({ step: 999 }).step).toBe(STORY.length);
    expect(parseStory({ stepId: 'bridge', step: 0, count: 99 }).count).toBe(4);
    expect(parseStory({ stepId: 'crystals', step: 0, crystals: [0, 0, 7, 'x'] }).crystals).toEqual([0]);
  });

  it('las zonas abiertas salen del paso', () => {
    expect(zonesOpenedByStory(NEW_STORY)).toEqual([]);
    expect(zonesOpenedByStory({ step: stepIndex('meet-pedrolo'), count: 0, crystals: [] })).toEqual(['puente-roto']);
    expect(zonesOpenedByStory({ step: STORY.length, count: 0, crystals: [] })).toHaveLength(3);
  });

  it('la tarjeta de misión dice qué toca', () => {
    expect(currentStep(NEW_STORY)?.kind).toBe('prologue');
    expect(objectiveText({ step: stepIndex('meet-bruno'), count: 0, crystals: [] }, 'ca')?.title).toContain('Bruno');
    expect(objectiveText({ step: STORY.length, count: 0, crystals: [] }, 'es')).toBeUndefined();
  });
});

describe('fillText', () => {
  it('pone el apodo y, si no hay, «Calculista»', () => {
    expect(fillText('¡Hola, {apodo}!', 'Luna', 'es')).toBe('¡Hola, Luna!');
    expect(fillText('Hola, {apodo}!', undefined, 'ca')).toBe('Hola, Calculista!');
  });
});

describe('pasos por nombre (#196)', () => {
  it('cada paso de cada región vuelve al mismo sitio al guardarlo y leerlo', () => {
    for (const region of REGION_STORIES) {
      for (let step = 0; step <= region.steps.length; step++) {
        const state: StoryState = { region: region.id, step, count: 0, crystals: [] };
        const saved = serializeStory(state);
        expect(saved.stepId, `${region.id} ${step}`).toBe(region.steps[step]?.id ?? END_STEP);
        expect(parseStory(JSON.parse(JSON.stringify(saved))), `${region.id} ${step}`).toEqual(state);
      }
    }
  });

  it('un guardado de antes, en cualquier paso, carga en un paso que existe', () => {
    for (const [id, legacy] of Object.entries(LEGACY_STEPS)) {
      const region = regionStory(id);
      expect(region.id).toBe(id);
      for (let step = 0; step < legacy.length; step++) {
        for (const count of [0, 1, 2, 9]) {
          const loaded = parseStory({ region: id, step, count, crystals: [0, 1, 2] });
          expect(loaded.step, `${id} ${step}`).toBeGreaterThanOrEqual(0);
          expect(loaded.step, `${id} ${step}`).toBeLessThan(region.steps.length);
          const now = region.steps[loaded.step];
          expect(loaded.count).toBeLessThanOrEqual(Math.max(0, (now?.count ?? 1) - 1));
        }
      }
    }
  });

  it('quien había terminado una región la sigue teniendo terminada', () => {
    for (const [id, legacy] of Object.entries(LEGACY_STEPS)) {
      expect(isStoryDone(parseStory({ region: id, step: legacy.length, count: 0, crystals: [] })), id).toBe(true);
      expect(isStoryDone(parseStory({ region: id, step: 99, count: 0, crystals: [] })), id).toBe(true);
    }
  });

  it('cada paso de antes que sigue existiendo se llama igual en la lista nueva', () => {
    for (const [id, legacy] of Object.entries(LEGACY_STEPS)) {
      const ids = regionStory(id).steps.map((s) => s.id);
      for (const old of legacy) expect(ids, `${id}: ${old.id} → ${old.to ?? old.id}`).toContain(old.to ?? old.id);
    }
  });

  it('nunca se pierde una zona que ya estaba abierta', () => {
    // Quien tenía la cueva abierta (Pradera de cinco capítulos) vuelve a Pedrolo, pero la cueva sigue en las zonas guardadas.
    const before = parseStory({ step: 8, count: 1, crystals: [0] });
    expect(currentStep(before)?.id).toBe('meet-pedrolo');
    expect(zonesOpenedSoFar(before)).toContain('puente-roto');
    // Las zonas de una región terminada se suman siempre.
    const forest: StoryState = { region: 'bosque-decenas', step: 0, count: 0, crystals: [] };
    expect(zonesOpenedSoFar(forest)).toEqual(expect.arrayContaining(['puente-roto', 'cueva', 'muralla-zarzas']));
  });

  it('los tablones ganados antes en combates cuentan como huecos ya cerrados', () => {
    const loaded = parseStory({ step: 5, count: 2, crystals: [] });
    expect(currentStep(loaded)?.id).toBe('bridge');
    expect(loaded.count).toBe(2);
    expect(parseStory({ step: 6, count: 0, crystals: [] }).count).toBe(3);
  });
});

describe('herramientas y personajes del mapa', () => {
  it('cada herramienta sale de un paso que existe y se tiene al pasarlo', () => {
    for (const tool of TOOL_IDS) {
      const from = TOOLS[tool];
      const at = stepIndex(from.step, from.region);
      expect(at, tool).toBeGreaterThanOrEqual(0);
      expect(hasTool({ region: from.region, step: at, count: 0, crystals: [] }, tool), tool).toBe(false);
      expect(hasTool({ region: from.region, step: at + 1, count: 0, crystals: [] }, tool), tool).toBe(true);
      expect(toolOfScene(regionStory(from.region).steps[at]?.outro ?? 'prologue'), tool).toBe(tool);
    }
  });

  it('las herramientas de antes valen en las regiones de después', () => {
    const lake: StoryState = { region: 'lago-reparto', step: 0, count: 0, crystals: [] };
    for (const tool of ['plank', 'trufa', 'block', 'rope', 'boots'] as const) expect(hasTool(lake, tool), tool).toBe(true);
    expect(hasTool(lake, 'basket')).toBe(false);
  });

  it('Trufa aparece al liberarla y Lina se va a la puerta de la torre', () => {
    const pradera = regionStory('pradera-uno');
    const at = (id: string): StoryState => ({ region: 'pradera-uno', step: stepIndex(id), count: 0, crystals: [] });
    expect(npcVisible(pradera, 'trufa', at('lina-light'))).toBe(false);
    expect(npcVisible(pradera, 'trufa', at('brambles'))).toBe(true);
    expect(npcAnchor(pradera, 'lina', at('brambles'))).toMatchObject({ gate: 'cueva' });
    expect(npcAnchor(pradera, 'lina', at('lina-tower'))).toMatchObject({ zone: 'muralla-zarzas' });
    expect(npcVisible(pradera, 'borroncito', at('boss'))).toBe(false);
    expect(npcVisible(pradera, 'borroncito', { region: 'pradera-uno', step: pradera.steps.length, count: 0, crystals: [] })).toBe(true);
  });

  it('cada puzle de piezas tiene quien lo pide en el mapa', () => {
    for (const region of REGION_STORIES) {
      for (const step of region.steps.filter((s) => s.kind === 'pick')) {
        expect(step.npc, step.id).toBeDefined();
        expect(region.npcs[step.npc ?? 'tecla'], step.id).toBeDefined();
        expect(step.look, step.id).toBeDefined();
      }
    }
  });
});
