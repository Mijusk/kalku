import { MAP_SPRITES } from '@kalku/art';
import { generateRegion, isReachable, isWalkable, REGIONS } from '@kalku/world';
import { describe, expect, it } from 'vitest';
import {
  advanceStory,
  BOOTS_FROM,
  currentStep,
  hasBoots,
  objectiveText,
  shieldLeft,
  secretsIn,
  SECRETS,
  validateSecrets,
  isStoryDone,
  NEW_STORY,
  parseAt,
  parseStory,
  serializeStory,
  regionOpen,
  storyIn,
  travel,
  PRADERA_UNO_STORY,
  BOSQUE_DECENAS_STORY,
  MONTES_TABLAS_STORY,
  LAGO_REPARTO_STORY,
  QUEST_TEMPLATES,
  REGION_STORIES,
  regionStory,
  stepIndex,
  TOOL_IDS,
  TOOLS,
  validateStory,
  type Anchor,
  type RegionStory,
} from '../src/index.js';

describe('historia por regiones', () => {
  it('todas las regiones son válidas', () => {
    expect(validateStory()).toEqual([]);
  });

  it('cada región de la historia tiene su mapa y todo lo que pone en él existe', () => {
    for (const story of REGION_STORIES) {
      const spec = REGIONS.find((r) => r.id === story.id);
      expect(spec, story.id).toBeDefined();
      if (!spec) continue;
      const map = generateRegion(spec, spec.seed);
      const resolve = (a: Anchor) =>
        a.entrance
          ? map.entrance
          : a.place
            ? map.places.find((p) => p.id === a.place)
            : a.zone
              ? map.places.find((p) => p.zone === a.zone)
              : map.places.find((p) => p.zone === a.gate)?.gate;
      // Todo lo que hay que pisar (personajes, luces, carteles) está en una casilla por la que se anda.
      const walkable = (a: Anchor, what: string) => {
        const base = resolve(a);
        expect(base, `${story.id}: ${what}`).toBeDefined();
        if (!base) return;
        const x = base.x + a.dx;
        const y = base.y + a.dy;
        expect(isWalkable(map.tiles[y * map.width + x]), `${story.id}: ${what} en (${x}, ${y})`).toBe(true);
      };
      for (const [npc, anchor] of Object.entries(story.npcs)) {
        walkable(anchor, npc);
        expect(npc in MAP_SPRITES, `${npc} no tiene dibujo en el mapa`).toBe(true);
      }
      if (story.riddler) expect(story.riddler.npc in MAP_SPRITES).toBe(true);
      for (const light of story.lights) walkable(light, 'luz');
      for (const path of story.paths) walkable(path, `camino a ${path.to}`);
      // Los saltos de piedra y los secretos, además, se pueden alcanzar desde la entrada.
      const reachable = (a: Anchor, what: string) => {
        walkable(a, what);
        const base = resolve(a);
        if (base) expect(isReachable(map, map.entrance, { x: base.x + a.dx, y: base.y + a.dy }), `${story.id}: ${what}`).toBe(true);
      };
      for (const spot of story.stoneSpots ?? []) reachable(spot, 'salto de piedra');
      for (const secret of secretsIn(story.id)) reachable(secret.anchor, secret.id);
      // Las luces de Pradera Uno están dentro de la cueva, donde estaban en el hito 3.
      if (story.id === 'pradera-uno') {
        const cave = map.places.find((p) => p.zone === 'cueva');
        expect(story.lights.map((l) => ({ x: (resolve(l)?.x ?? 0) + l.dx, y: (resolve(l)?.y ?? 0) + l.dy }))).toEqual(
          [1, 3, 5].map((dx) => ({ x: (cave?.x ?? -1) + dx, y: (cave?.y ?? -1) + 1 })),
        );
      }
    }
  });

  it('un guardado del hito 3 (sin región) sigue en Pradera Uno sin perder nada', () => {
    // Antes del hito 11 la cueva (paso 8) iba antes del castillo: ahora se sigue por Pedrolo y el castillo.
    const old = { step: 8, count: 1, crystals: [2] };
    const state = parseStory(old);
    expect(state.region).toBe('pradera-uno');
    expect(currentStep(state)?.id).toBe('meet-pedrolo');
    // Un guardado con el id del paso (desde el hito 11) se queda tal cual, con sus cristales.
    const now = { step: stepIndex('crystals'), count: 1, crystals: [2] };
    const saved = parseStory({ ...now, stepId: 'crystals' });
    expect(saved).toEqual({ region: 'pradera-uno', ...now });
    // Y sigue avanzando igual.
    const next = advanceStory(saved, { type: 'battleWon', where: 'crystal', crystal: 0 });
    expect(next.state.region).toBe('pradera-uno');
    expect(next.state.crystals).toEqual([2, 0]);
  });

  it('una región desconocida en el guardado vuelve a la primera', () => {
    expect(parseStory({ region: 'no-existe', step: 2 }).region).toBe('pradera-uno');
    expect(regionStory('no-existe')).toBe(PRADERA_UNO_STORY);
    expect(NEW_STORY.region).toBe('pradera-uno');
  });

  it('una región nueva se valida solo con sus datos', () => {
    const test: RegionStory = {
      id: 'region-de-prueba',
      name: { es: 'Prueba', ca: 'Prova' },
      chapters: [{ chapter: 1, title: { es: 'Uno', ca: 'U' } }],
      steps: [
        { id: 'hablar', chapter: 1, kind: 'talk', npc: 'bruno', objective: { es: 'Habla', ca: 'Parla' } },
        { id: 'recoger', chapter: 1, kind: 'collect', count: 2, item: 'plank', helps: 'bruno', why: 'bruno-bridge', objective: { es: 'Recoge', ca: 'Recull' } },
      ],
      npcs: { bruno: { place: 'pueblo', dx: 0, dy: 0 } },
      lights: [],
      lightSprites: { off: 'crystal-off', on: 'crystal-on' },
      boss: { character: 'borron', sprite: 'borron', becomes: 'borroncito', appears: 'borron-appears', shrinks: 'borron-shrinks' },
      afterEnding: 'after-ending',
      paths: [],
    };
    expect(validateStory([test])).toEqual([]);
    expect(validateStory([{ ...test, npcs: {}, next: 'otra' }])).toEqual([
      'region-de-prueba: hablar: bruno no está en el mapa',
      'region-de-prueba: falta el camino a la región siguiente «otra»',
      'region-de-prueba: la región siguiente «otra» no existe',
    ]);
    expect(validateStory([{ ...test, steps: [...test.steps, { id: 'acertijos', chapter: 1, kind: 'riddles', count: 2, objective: { es: 'A', ca: 'A' } }] }])).toEqual([
      'region-de-prueba: acertijos: no hay guardián de acertijos en el mapa',
    ]);
  });
});

describe('viajar entre regiones', () => {
  const praderaDone = { region: 'pradera-uno', step: PRADERA_UNO_STORY.steps.length, count: 0, crystals: [] };

  it('el bosque se abre al terminar Pradera Uno, nunca antes (ni con Cifras)', () => {
    expect(regionOpen(NEW_STORY, 'bosque-decenas')).toBe(false);
    expect(regionOpen({ ...NEW_STORY, step: stepIndex('boss') }, 'bosque-decenas')).toBe(false);
    expect(regionOpen(praderaDone, 'bosque-decenas')).toBe(true);
    expect(travel(NEW_STORY, 'pradera-uno', 'bosque-decenas')).toBeUndefined();
  });

  it('ir al bosque por primera vez empieza su historia; volver a la pradera no la pierde', () => {
    const go = travel(praderaDone, 'pradera-uno', 'bosque-decenas');
    expect(go).toEqual({ story: { region: 'bosque-decenas', step: 0, count: 0, crystals: [] }, at: 'bosque-decenas', first: true });
    if (!go) return;
    const forest = { ...go.story, step: 2, count: 0 };
    const back = travel(forest, 'bosque-decenas', 'pradera-uno');
    expect(back).toEqual({ story: forest, at: 'pradera-uno', first: false });
    // En la pradera, la historia se ve terminada (con Borroncito y encargos).
    expect(isStoryDone(storyIn(forest, 'pradera-uno'))).toBe(true);
    expect(storyIn(forest, 'bosque-decenas')).toBe(forest);
    // Y volver al bosque sigue donde estaba.
    expect(travel(forest, 'pradera-uno', 'bosque-decenas')).toEqual({ story: forest, at: 'bosque-decenas', first: false });
  });

  it('el sitio guardado solo vale si esa región ya está empezada', () => {
    expect(parseAt('bosque-decenas', NEW_STORY)).toBe('pradera-uno');
    expect(parseAt('bosque-decenas', { region: 'bosque-decenas', step: 0, count: 0, crystals: [] })).toBe('bosque-decenas');
    expect(parseAt('pradera-uno', { region: 'bosque-decenas', step: 0, count: 0, crystals: [] })).toBe('pradera-uno');
    expect(parseAt('no-existe', praderaDone)).toBe('pradera-uno');
    expect(parseAt(undefined, praderaDone)).toBe('pradera-uno');
  });

  it('la historia del bosque se juega entera solo aprendiendo', () => {
    let state = { region: 'bosque-decenas', step: 0, count: 0, crystals: [] as number[] };
    const events = [
      { type: 'talked', npc: 'olma' },
      { type: 'picked' },
      { type: 'picked' },
      { type: 'picked' },
      { type: 'battleWon', where: 'crystal', crystal: 0 },
      { type: 'battleWon', where: 'crystal', crystal: 1 },
      { type: 'battleWon', where: 'crystal', crystal: 2 },
      { type: 'talked', npc: 'cuco' },
      { type: 'castleWon', castle: 'castillo-decenas' },
      { type: 'battleWon', where: 'boss' },
    ] as const;
    const opened: string[] = [];
    for (const event of events) {
      const out = advanceStory(state, event);
      expect(out.changed, JSON.stringify(event)).toBe(true);
      if (out.zoneOpened) opened.push(out.zoneOpened);
      state = { ...out.state, region: out.state.region ?? 'bosque-decenas' };
    }
    expect(isStoryDone(state)).toBe(true);
    expect(opened).toEqual(['claro-farolillos', 'arbol-hueco']);
  });

  it('los Montes de las Tablas se abren al terminar el Bosque, nunca antes', () => {
    const forestDone = { region: 'bosque-decenas', step: BOSQUE_DECENAS_STORY.steps.length, count: 0, crystals: [] };
    expect(regionOpen(praderaDone, 'montes-tablas')).toBe(false);
    expect(regionOpen({ ...forestDone, step: forestDone.step - 1 }, 'montes-tablas')).toBe(false);
    expect(regionOpen(forestDone, 'montes-tablas')).toBe(true);
    const go = travel(forestDone, 'bosque-decenas', 'montes-tablas');
    expect(go).toEqual({ story: { region: 'montes-tablas', step: 0, count: 0, crystals: [] }, at: 'montes-tablas', first: true });
    if (!go) return;
    // Desde los Montes, la pradera y el bosque se ven terminados.
    for (const before of ['pradera-uno', 'bosque-decenas']) expect(isStoryDone(storyIn(go.story, before))).toBe(true);
    // El cartel del bosque lleva a los Montes y el de los Montes vuelve al bosque.
    expect(BOSQUE_DECENAS_STORY.paths.map((p) => p.to)).toContain('montes-tablas');
    expect(MONTES_TABLAS_STORY.paths.map((p) => p.to)).toEqual(['bosque-decenas', 'lago-reparto']);
  });

  it('el Lago del Reparto se abre al terminar los Montes, nunca antes (#166)', () => {
    const mountainsDone = { region: 'montes-tablas', step: MONTES_TABLAS_STORY.steps.length, count: 0, crystals: [] };
    expect(regionOpen({ ...mountainsDone, step: mountainsDone.step - 1 }, 'lago-reparto')).toBe(false);
    expect(regionOpen(mountainsDone, 'lago-reparto')).toBe(true);
    const go = travel(mountainsDone, 'montes-tablas', 'lago-reparto');
    expect(go).toEqual({ story: { region: 'lago-reparto', step: 0, count: 0, crystals: [] }, at: 'lago-reparto', first: true });
    if (!go) return;
    for (const before of ['pradera-uno', 'bosque-decenas', 'montes-tablas']) expect(isStoryDone(storyIn(go.story, before))).toBe(true);
    expect(LAGO_REPARTO_STORY.paths.map((p) => p.to)).toEqual(['montes-tablas', 'valle-mercado']);
    expect(LAGO_REPARTO_STORY.tool).toBe('basket');
  });

  it('la historia de los Montes se juega entera solo aprendiendo', () => {
    let state = { region: 'montes-tablas', step: 0, count: 0, crystals: [] as number[] };
    const events = [
      { type: 'talked', npc: 'cima' },
      { type: 'battleWon', where: 'wild' },
      { type: 'battleWon', where: 'wild' },
      { type: 'battleWon', where: 'wild' },
      { type: 'castleWon', castle: 'fortaleza-tablas' },
      { type: 'stonesClimbed', spot: 1 },
      { type: 'stonesClimbed', spot: 0 },
      { type: 'battleWon', where: 'crystal', crystal: 0 },
      { type: 'battleWon', where: 'crystal', crystal: 1 },
      { type: 'battleWon', where: 'crystal', crystal: 2 },
      { type: 'talked', npc: 'eco' },
      { type: 'shieldBroken', part: 0 },
      { type: 'shieldBroken', part: 1 },
      { type: 'battleWon', where: 'boss' },
    ] as const;
    const opened: string[] = [];
    for (const event of events) {
      const out = advanceStory(state, event);
      expect(out.changed, JSON.stringify(event)).toBe(true);
      if (out.zoneOpened) opened.push(out.zoneOpened);
      state = { ...out.state, region: out.state.region ?? 'montes-tablas' };
    }
    expect(isStoryDone(state)).toBe(true);
    expect(opened).toEqual(['paso-cristales', 'cueva-eco']);
  });

  it('los saltos de piedra: cada uno cuenta una vez y el paso de los cristales se abre al subirlos todos', () => {
    const at = stepIndex('stone-steps', 'montes-tablas');
    const start = { region: 'montes-tablas', step: at, count: 0, crystals: [] as number[] };
    expect(currentStep(start)?.kind).toBe('stones');
    // Un combate o un salto que no existe no cuentan.
    expect(advanceStory(start, { type: 'battleWon', where: 'wild' }).changed).toBe(false);
    expect(advanceStory(start, { type: 'stonesClimbed', spot: 5 }).changed).toBe(false);
    const one = advanceStory(start, { type: 'stonesClimbed', spot: 1 });
    expect(one.changed).toBe(true);
    expect(one.item).toEqual({ id: 'ledge', have: 1, need: 2 });
    expect(one.zoneOpened).toBeUndefined();
    expect(objectiveText(one.state, 'es')?.counter).toBe('1/2');
    // El mismo salto otra vez no cuenta.
    expect(advanceStory(one.state, { type: 'stonesClimbed', spot: 1 }).changed).toBe(false);
    // Se guarda cuál se ha subido.
    expect(parseStory(JSON.parse(JSON.stringify(serializeStory(one.state))))).toEqual(one.state);
    const two = advanceStory(one.state, { type: 'stonesClimbed', spot: 0 });
    expect(two.zoneOpened).toBe('paso-cristales');
    expect(two.scenes).toEqual(['stones-climbed']);
    // Y el paso siguiente (los cristales) empieza sin ninguno encendido.
    expect(two.state.crystals).toEqual([]);
    expect(currentStep(two.state)?.kind).toBe('crystals');
  });

  it('el escudo del Gran Alud: dos subidas antes del combate, y lo hecho se guarda', () => {
    const boss = stepIndex('boss', 'montes-tablas');
    // Al llegar al jefe desde la cueva del Eco, el escudo está entero (aunque antes hubiera luces apuntadas).
    const eco = { region: 'montes-tablas', step: boss - 1, count: 0, crystals: [0, 1, 2] };
    const atBoss = advanceStory(eco, { type: 'talked', npc: 'eco' }).state;
    expect(currentStep(atBoss)?.kind).toBe('boss');
    expect(atBoss.crystals).toEqual([]);
    expect(shieldLeft(atBoss)).toBe(2);
    // El combate no cuenta hasta romper el escudo.
    expect(advanceStory(atBoss, { type: 'battleWon', where: 'boss' }).changed).toBe(false);
    const one = advanceStory(atBoss, { type: 'shieldBroken', part: 0 });
    expect(one.changed).toBe(true);
    expect(one.scenes).toEqual(['alud-shield-crack']);
    expect(one.state.step).toBe(boss);
    expect(shieldLeft(one.state)).toBe(1);
    expect(advanceStory(one.state, { type: 'shieldBroken', part: 0 }).changed).toBe(false);
    expect(advanceStory(one.state, { type: 'shieldBroken', part: 7 }).changed).toBe(false);
    // Si se sale a mitad, al volver sigue roto lo que se rompió.
    expect(parseStory(JSON.parse(JSON.stringify(serializeStory(one.state))))).toEqual(one.state);
    const two = advanceStory(one.state, { type: 'shieldBroken', part: 1 });
    expect(two.scenes).toEqual([]);
    expect(shieldLeft(two.state)).toBe(0);
    expect(parseStory(JSON.parse(JSON.stringify(serializeStory(two.state))))).toEqual(two.state);
    const won = advanceStory(two.state, { type: 'battleWon', where: 'boss' });
    expect(won.finished).toBe(true);
    // Los jefes de antes no tienen escudo: igual que siempre.
    const forestBoss = { region: 'bosque-decenas', step: stepIndex('boss', 'bosque-decenas'), count: 0, crystals: [] };
    expect(shieldLeft(forestBoss)).toBe(0);
    expect(advanceStory(forestBoss, { type: 'shieldBroken', part: 0 }).changed).toBe(false);
    expect(advanceStory(forestBoss, { type: 'battleWon', where: 'boss' }).changed).toBe(true);
  });

  it('las botas de saltos se ganan en la historia de los Montes y valen después en todas partes', () => {
    const boots = stepIndex(BOOTS_FROM.step, BOOTS_FROM.region);
    expect(boots).toBeGreaterThanOrEqual(0);
    expect(hasBoots(NEW_STORY)).toBe(false);
    expect(hasBoots({ region: 'bosque-decenas', step: BOSQUE_DECENAS_STORY.steps.length, count: 0, crystals: [] })).toBe(false);
    expect(hasBoots({ region: 'montes-tablas', step: boots, count: 0, crystals: [] })).toBe(false);
    expect(hasBoots({ region: 'montes-tablas', step: boots + 1, count: 0, crystals: [] })).toBe(true);
    expect(hasBoots({ region: 'montes-tablas', step: MONTES_TABLAS_STORY.steps.length, count: 0, crystals: [] })).toBe(true);
    // Ganar al Guardián de la Fortaleza de las Tablas es lo que da las botas (su sello): nada se compra.
    const before = { region: 'montes-tablas', step: boots, count: 0, crystals: [] as number[] };
    expect(hasBoots(advanceStory(before, { type: 'castleWon', castle: 'fortaleza-tablas' }).state)).toBe(true);
  });

  it('hay un secreto de las botas en cada región de antes de los Montes y uno de la cesta en el Bosque y en los Montes', () => {
    expect(validateSecrets(REGION_STORIES.map((r) => r.id))).toEqual([]);
    const withTool = (region: string, tool: string) => secretsIn(region).filter((s) => (s.tool ?? 'boots') === tool);
    for (const region of ['pradera-uno', 'bosque-decenas']) expect(withTool(region, 'boots').length, region).toBeGreaterThanOrEqual(1);
    expect(withTool('montes-tablas', 'boots')).toEqual([]);
    for (const region of ['bosque-decenas', 'montes-tablas']) expect(withTool(region, 'basket').length, region).toBe(1);
    expect(withTool('lago-reparto', 'basket')).toEqual([]);
    expect(new Set(SECRETS.map((s) => s.treasure.id)).size).toBe(SECRETS.length);
  });

  it('cada poder de un sello abre al menos un secreto: el tablón en Pradera Uno y Trufa en otra región (#203, #204)', () => {
    for (const tool of TOOL_IDS) expect(SECRETS.some((s) => (s.tool ?? 'boots') === tool), tool).toBe(true);
    expect(secretsIn('pradera-uno').some((s) => s.tool === 'plank')).toBe(true);
    expect(SECRETS.some((s) => s.tool === 'trufa' && s.region !== 'pradera-uno')).toBe(true);
    // Los de elegir piezas saben cómo se ven (tablones, zarzas, bloques o cuerda).
    for (const s of SECRETS) {
      const tool = TOOLS[s.tool ?? 'boots'];
      if (tool.puzzle === 'pick') expect(tool.look, s.id).toBeDefined();
    }
  });

  it('los personajes de cada región tienen encargos para después de la historia', () => {
    for (const story of REGION_STORIES) {
      const npcs = new Set(QUEST_TEMPLATES.filter((q) => q.npc in story.npcs).map((q) => q.npc));
      expect(npcs.size, story.id).toBeGreaterThanOrEqual(2);
    }
  });
});
