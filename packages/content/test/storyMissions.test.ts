import { describe, expect, it } from 'vitest';
import {
  advanceStory,
  characterName,
  currentStep,
  HELP_KINDS,
  missionHelper,
  parseStory,
  REGION_STORIES,
  SCENES,
  SCENES_OLDER,
  serializeStory,
  stepIndex,
  validateStory,
  type DialogLine,
  type SceneId,
  type StoryState,
} from '../src/index.js';

/**
 * Las misiones con historia (docs/MISIONES-3.md, debate del 10 dic 2026):
 * cada misión de ayudar dice para quién es y por qué, los globos son cortos y
 * los guardados de antes siguen valiendo.
 */
const BANDS = [
  { name: 'Brote', scenes: SCENES, maxWords: 20 },
  { name: 'Aventura', scenes: SCENES_OLDER, maxWords: 22 },
] as const;

const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;

/** Escenas que salen al empezar una misión de ayudar a alguien. */
const WHY_SCENES = new Set<SceneId>(REGION_STORIES.flatMap((r) => r.steps.map((s) => s.why)).filter((w): w is SceneId => w !== undefined));

describe('las cuatro preguntas', () => {
  it('toda misión de ayudar dice para quién es y qué escena lo cuenta', () => {
    expect(validateStory()).toEqual([]);
    for (const region of REGION_STORIES) {
      for (const step of region.steps.filter((s) => HELP_KINDS.has(s.kind))) {
        expect(step.helps, `${region.id}: ${step.id}`).toBeDefined();
        expect(step.why, `${region.id}: ${step.id}`).toBeDefined();
      }
    }
  });

  it('una región nueva sin «para quién» no pasa la validación', () => {
    const region = REGION_STORIES[1];
    if (!region) throw new Error('falta el bosque');
    const steps = region.steps.map((s) => (s.id === 'lanterns' ? { ...s, helps: undefined, why: undefined } : s));
    expect(validateStory([...REGION_STORIES.filter((r) => r.id !== region.id), { ...region, steps }])).toEqual([
      'bosque-decenas: lanterns: ¿para quién es la misión y qué escena lo cuenta?',
    ]);
  });

  it('quien pide la misión sale en los dos primeros globos, en los dos tonos y los dos idiomas', () => {
    for (const region of REGION_STORIES) {
      for (const step of region.steps) {
        if (!step.helps || !step.why) continue;
        const name = characterName(step.helps);
        for (const band of BANDS) {
          const first = (band.scenes[step.why] ?? []).slice(0, 2);
          for (const locale of ['es', 'ca'] as const) {
            const says = first.some((l: DialogLine) => l.who === step.helps || l.text[locale].includes(name[locale]));
            expect(says, `${band.name} ${locale}: ${region.id}/${step.id} (${step.why})`).toBe(true);
          }
        }
      }
    }
  });

  it('la tarjeta de misión sabe para quién es', () => {
    const lanterns: StoryState = { region: 'bosque-decenas', step: stepIndex('lanterns', 'bosque-decenas'), count: 0, crystals: [] };
    expect(missionHelper(lanterns)).toEqual({ who: 'olma', why: 'olma-path' });
    const eco: StoryState = { region: 'montes-tablas', step: stepIndex('ice-crystals', 'montes-tablas'), count: 0, crystals: [] };
    expect(missionHelper(eco)).toEqual({ who: 'eco', why: 'stones-climbed' });
    // Hablar con alguien o un castillo no es una misión de ayudar: la tarjeta no dice «para quién».
    expect(missionHelper({ region: 'bosque-decenas', step: stepIndex('meet-cuco', 'bosque-decenas'), count: 0, crystals: [] })).toBeUndefined();
  });
});

describe('las escenas de las misiones', () => {
  it('al empezar una misión se cuenta para quién es, sin repetir lo que acaba de salir', () => {
    // Tras la Fortaleza, Multina da el sello y Cima pide subir a ver a las marmotas.
    const montes: StoryState = { region: 'montes-tablas', step: stepIndex('castle-tablas', 'montes-tablas'), count: 0, crystals: [] };
    expect(advanceStory(montes, { type: 'castleWon', castle: 'fortaleza-tablas' }).scenes).toEqual(['multina-bell', 'cima-stones']);
    // Tras el Palacio, Mitad da el sello y Remo pide abrir las compuertas.
    const lago: StoryState = { region: 'lago-reparto', step: stepIndex('castle-reparto', 'lago-reparto'), count: 0, crystals: [] };
    expect(advanceStory(lago, { type: 'castleWon', castle: 'palacio-reparto' }).scenes).toEqual(['mitad-bell', 'remo-sluices']);
    // Si la escena de para quién es ya es el final del paso anterior, sale una vez.
    const bruno: StoryState = { region: 'pradera-uno', step: stepIndex('meet-bruno'), count: 0, crystals: [] };
    expect(advanceStory(bruno, { type: 'talked', npc: 'bruno' }).scenes).toEqual(['bruno-bridge']);
  });

  it('cada luz y cada objeto tiene su frase a mitad, y la última cuenta qué ha cambiado', () => {
    let state: StoryState = { region: 'bosque-decenas', step: stepIndex('lanterns', 'bosque-decenas'), count: 0, crystals: [] };
    const seen: SceneId[][] = [];
    for (const crystal of [0, 1, 2]) {
      const out = advanceStory(state, { type: 'battleWon', where: 'crystal', crystal });
      seen.push(out.scenes);
      state = out.state;
    }
    expect(seen).toEqual([['lantern-one'], ['lantern-two'], ['olma-lanterns']]);
    expect(currentStep(state)?.id).toBe('meet-cuco');
  });

  it('globos cortos: como mucho 20 palabras en Brote y 22 en Aventura, en los dos idiomas', () => {
    for (const band of BANDS) {
      for (const [id, lines] of Object.entries(band.scenes) as [SceneId, readonly DialogLine[]][]) {
        // El prólogo son tres viñetas con voz (la entrada del 13 dic): pueden llegar a 25 palabras.
        const max = id === 'prologue' ? 25 : band.maxWords;
        for (const line of lines) {
          for (const locale of ['es', 'ca'] as const) {
            expect(words(line.text[locale]), `${band.name} ${id} ${locale}: ${line.text[locale]}`).toBeLessThanOrEqual(max);
          }
        }
      }
    }
  });

  it('la entrada y el primer encargo se entienden con 6 años: una idea por globo (12 palabras en Brote, 14 en Aventura) y dos globos seguidos como mucho', () => {
    // De la portada al puente de Bruno: lo que lee un niño antes de saber si el juego le gusta (22 dic 2026).
    const entry: readonly SceneId[] = [
      'prologue', 'cold-open-wake', 'cold-open-hit', 'cold-open-eaten', 'cold-open-erase', 'cold-open-flee', 'cold-open-praise', 'cold-open-praise-helped',
      'uni-hello', 'tecla-training', 'tecla-training-done', 'first-battle-tip', 'first-battle-shield', 'shield-remind', 'color-back', 'first-battle-miss', 'first-battle-chain',
      'first-battle-hit', 'first-battle-hit-strong', 'first-battle-rescue', 'first-rescue-done', 'bruno-bridge', 'bridge-tachon', 'bridge-twist', 'bruno-fixes',
    ];
    for (const { name, scenes, max } of [{ name: 'Brote', scenes: SCENES, max: 12 }, { name: 'Aventura', scenes: SCENES_OLDER, max: 14 }]) {
      for (const id of entry) {
        // El prólogo son tres viñetas como mucho (una por dibujo).
        expect(scenes[id].length, `${name} ${id}`).toBeLessThanOrEqual(id === 'prologue' ? 3 : 2);
        for (const line of scenes[id]) {
          for (const locale of ['es', 'ca'] as const) {
            expect(words(line.text[locale]), `${name} ${id} ${locale}: ${line.text[locale]}`).toBeLessThanOrEqual(max);
            // Palabras que un niño de 1.º no conoce y que ya estuvieron aquí.
            expect(line.text[locale], `${name} ${id}`).not.toMatch(/chisp[óo]metro|espurn[òo]metre|testigo|testimoni|interr[óo]g|combinaci[óo]|se sostiene|chispa justa|espurna justa/i);
          }
        }
      }
    }
  });

  it('toda Pradera Uno sigue igual de corta: 12 palabras por globo en Brote y 14 en Aventura, y dos globos (tres en el final)', () => {
    const pradera = REGION_STORIES.find((r) => r.id === 'pradera-uno');
    if (!pradera) throw new Error('falta Pradera Uno');
    // Las escenas de los pasos salen de los datos: un paso nuevo entra solo. Las demás no cuelgan de ningún paso.
    const ofSteps = pradera.steps.flatMap((s) => [s.intro, s.outro, s.why, ...(s.beats ?? []).map((b) => b.scene)]).filter((id): id is SceneId => id !== undefined);
    const others: readonly SceneId[] = [
      'pedrolo-riddles', 'aina-throne', 'aina-phase', 'quito-throne', 'quito-phase', 'borron-shrinks', 'defeat', 'after-ending', 'bruno-bike',
      'idle-uni', 'idle-tecla', 'idle-bruno', 'idle-lina', 'idle-pedrolo', 'idle-trufa', 'idle-borroncito',
    ];
    expect(ofSteps).toContain('finale');
    for (const { name, scenes, max } of [{ name: 'Brote', scenes: SCENES, max: 12 }, { name: 'Aventura', scenes: SCENES_OLDER, max: 14 }]) {
      for (const id of new Set([...ofSteps, ...others])) {
        expect(scenes[id].length, `${name} ${id}`).toBeLessThanOrEqual(id === 'prologue' || id === 'finale' ? 3 : 2);
        for (const line of scenes[id]) {
          for (const locale of ['es', 'ca'] as const) {
            expect(words(line.text[locale]), `${name} ${id} ${locale}: ${line.text[locale]}`).toBeLessThanOrEqual(max);
          }
        }
      }
    }
  });

  it('en castellano los Tachones no se llaman «Ratllots», que es su nombre en catalán', () => {
    for (const band of BANDS) {
      for (const [id, lines] of Object.entries(band.scenes) as [SceneId, readonly DialogLine[]][]) {
        for (const line of lines) expect(line.text.es, `${band.name} ${id}`).not.toMatch(/ratllot/i);
      }
    }
  });

  it('escenas cortas: ninguna pasa de 5 globos y las que empiezan una misión, de 4', () => {
    for (const band of BANDS) {
      for (const [id, lines] of Object.entries(band.scenes) as [SceneId, readonly DialogLine[]][]) {
        expect(lines.length, `${band.name} ${id}`).toBeLessThanOrEqual(5);
        if (WHY_SCENES.has(id)) expect(lines.length, `${band.name} ${id}`).toBeLessThanOrEqual(4);
      }
    }
  });

  it('el catalán no dice «a per» ni «a pel»', () => {
    for (const band of BANDS) {
      for (const [id, lines] of Object.entries(band.scenes) as [SceneId, readonly DialogLine[]][]) {
        for (const line of lines) expect(line.text.ca, `${band.name} ${id}`).not.toMatch(/\ba (per|pel|pels)\b/i);
      }
    }
  });

  it('los porteros dan el truco del escudo cada uno a su manera', () => {
    const doormen: SceneId[] = ['pedrolo-castle', 'lina-tower', 'cuco-castle', 'cima-fortress', 'remo-palace'];
    for (const band of BANDS) {
      const tips = doormen.map((id) => band.scenes[id].map((l) => l.text.es).find((t) => /escudo/i.test(t)));
      expect(tips.every((t) => t !== undefined), band.name).toBe(true);
      expect(new Set(tips).size, band.name).toBe(doormen.length);
    }
  });
});

describe('guardados de antes del 10 dic', () => {
  it('quien iba a contárselo a Olma sigue buscando a Cuco, sin perder nada', () => {
    const withId = parseStory({ region: 'bosque-decenas', step: 4, count: 0, crystals: [], stepId: 'olma-light' });
    expect(currentStep(withId)?.id).toBe('meet-cuco');
    // Guardados de antes del hito 11, por número: el quinto paso era «olma-light».
    const legacy = parseStory({ region: 'bosque-decenas', step: 5, count: 0, crystals: [] });
    expect(currentStep(legacy)?.id).toBe('meet-cuco');
  });

  it('un guardado de ahora se lee igual', () => {
    const state: StoryState = { region: 'montes-tablas', step: stepIndex('ice-crystals', 'montes-tablas'), count: 1, crystals: [2] };
    expect(parseStory(serializeStory(state))).toEqual(state);
  });
});
