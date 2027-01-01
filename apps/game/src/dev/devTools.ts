import type Phaser from 'phaser';
import { addToCollection, chooseCompanion, GROWTH, growthChange, growthOf, GEAR, EVENTS, FURNITURE, getPiece, giftPieces, REGION_STORIES, regionIndex, regionStory, ROOMS, roomsIn, sparksIn, type SparkSpot } from '@kalku/content';
import type { Point, RegionMap } from '@kalku/world';
import { ATTIC_KEY, DEV_ATTIC_KEY, loadAttic, saveAttic } from '../atticStore';
import { DEV_EVENT_KEY } from '../events';
import type { PuzzleSceneData } from '../scenes/PuzzleScene';
import { DEV_BRINCO_KEY, DEV_DAYTIME_KEY, DEV_MERCHANT_KEY, DEV_TOWER_KEY, DEV_WEATHER_KEY } from '../sky';
import { climbFloor, dateKey, towerToday } from '@kalku/content';
import { loadCorro, saveCorro } from '../corroStore';
import { loadProgress, saveProgress, type PlayerProgress } from '../progress';
import { applyQuestEvent } from '../storyFlow';
import { banner } from '../ui/fx';
import { gotGrowth } from '../growthNews';
import { gotFurniture, gotGear, gotPiece, gotTool, showItemGet } from '../ui/itemToast';
import { ARRIVAL_KEY, WORLD_STATE_KEY, type WorldState } from '../worldState';
import { currentSpeed, SPEED_KEY, SPEEDS } from './speed';
import { completeMissions, completeQuest, finishRegion, jumpToRegion, masterAll, skipStep } from './devActions';
import { liveSession, startLive, stopLive } from '../online/start';
import { qrSvg } from '../ui/cards';

/**
 * Panel de desarrollo para Luis: pasar la historia, saltar de región, ganar
 * combates de un toque… Solo existe en local (`npm run dev`) y en las vistas
 * previas de Cloudflare; la web publicada (rama main) ni siquiera lo descarga
 * (`__DEV_TOOLS__` en vite.config.ts). Es una herramienta de adulto, sin
 * traducir: nunca la ve un niño.
 */

const CSS = `
.dev-toggle { position: fixed; left: 8px; bottom: 8px; z-index: 90; min-width: 48px; min-height: 48px; border-radius: 12px;
  border: 2px solid #f3ecd6; background: #7a2d8c; color: #fff; font: 700 14px/1 system-ui, sans-serif; cursor: pointer; opacity: .85; }
.dev-panel { position: fixed; left: 8px; bottom: 64px; z-index: 90; width: 230px; max-height: calc(100vh - 80px); overflow-y: auto;
  padding: 10px; border-radius: 12px; background: rgba(27, 20, 40, .94); color: #f3ecd6; font: 600 13px/1.3 system-ui, sans-serif;
  display: flex; flex-direction: column; gap: 6px; }
.dev-panel[hidden] { display: none; }
.dev-panel h3 { margin: 4px 0 0; font-size: 12px; text-transform: uppercase; opacity: .7; }
.dev-panel button { min-height: 40px; border-radius: 8px; border: 0; background: #f3ecd6; color: #1b2a1f; font: inherit; cursor: pointer; text-align: left; padding: 0 10px; }
.dev-panel button.dev-danger { background: #e8a0a0; }
.dev-panel .dev-qr { padding: 8px; background: #fff; border-radius: 8px; }
.dev-panel .dev-qr svg { display: block; width: 100%; height: auto; }
.dev-panel .dev-state { font-weight: 400; opacity: .85; }
`;

export function mountDevTools(game: Phaser.Game): void {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const panel = document.createElement('div');
  panel.className = 'dev-panel';
  panel.hidden = true;
  const toggle = document.createElement('button');
  toggle.className = 'dev-toggle';
  toggle.textContent = 'DEV';
  toggle.title = 'Herramientas de desarrollo';
  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) render();
  });
  document.body.append(panel, toggle);

  const active = (key: string): Phaser.Scene | undefined => game.scene.getScenes(true).find((s) => s.scene.key === key);

  /** Guarda y vuelve a montar el mapa (en otra pantalla, se verá al volver). */
  function apply(change: (p: PlayerProgress) => boolean | void, message: string, options: { arrival?: string } = {}): void {
    // El combate, los acertijos y los puzles guardan su propia copia al terminar y pisarían el cambio.
    if (active('battle') || active('riddle') || active('puzzle')) return void banner('Vuelve al mapa primero', 'info');
    const progress = loadProgress();
    if (change(progress) === false) return void banner('Nada que hacer', 'info');
    saveProgress(progress);
    // Si hay encargo, que el mapa lo cree enseguida (solo sale con la historia de la región terminada).
    applyQuestEvent(undefined, progress);
    game.registry.remove(WORLD_STATE_KEY);
    if (options.arrival) game.registry.set(ARRIVAL_KEY, options.arrival);
    const world = active('world');
    if (world) world.scene.restart();
    else game.scene.getScenes(true)[0]?.scene.start('world');
    banner(message, 'info');
    render();
  }

  function render(): void {
    const progress = loadProgress();
    const story = progress.story;
    panel.replaceChildren();
    const state = document.createElement('div');
    state.className = 'dev-state';
    state.textContent = `Historia: ${story.region} · paso ${story.step} · en ${progress.at} · ${progress.coins} Cifras`;
    panel.append(state);

    section('Velocidad');
    for (const speed of SPEEDS) {
      add(`${currentSpeed() === speed ? '» ' : ''}x${speed}`, () => {
        sessionStorage.setItem(SPEED_KEY, String(speed));
        const url = new URL(window.location.href);
        url.searchParams.delete('velocidad');
        window.location.href = url.toString();
      });
    }

    section('Mi clase en directo');
    const session = liveSession();
    if (!session) {
      add('Entrar con 29 compañeros simulados', () => {
        startLive(game);
        if (!active('world')) game.scene.getScenes(true)[0]?.scene.start('world');
        render();
      });
    } else {
      add('Salir de la clase', () => {
        stopLive(game);
        render();
      });
      const { flags } = session.live;
      const order = session.teacher;
      if (order) {
        const command = (label: string, t: 'open' | 'freeze' | 'phrases' | 'corro', on: boolean): void => {
          add(label, () => {
            order({ t, on });
            window.setTimeout(render, 900);
          });
        };
        command(flags.open ? 'Maestra: cerrar el mapa' : 'Maestra: abrir el mapa', 'open', !flags.open);
        command(flags.frozen ? 'Maestra: seguir jugando' : 'Maestra: ojos a la pizarra', 'freeze', !flags.frozen);
        command(flags.phrases ? 'Maestra: quitar las frases' : 'Maestra: dejar las frases', 'phrases', !flags.phrases);
        command(flags.corro ? 'Maestra: cerrar el Corro' : 'Maestra: abrir el Corro', 'corro', !flags.corro);
      }
      if (session.invite) {
        // Se apunta con la cámara de otro móvil y entra en la misma sala.
        const qr = document.createElement('div');
        qr.className = 'dev-qr';
        qr.append(qrSvg(session.invite));
        panel.append(qr);
      }
      if (session.simulated) {
        const { told, apart, present } = session.simulated.teacherView();
        const nick = (id: number): string => present.find((x) => x.id === id)?.nick ?? '?';
        const list = document.createElement('div');
        list.className = 'dev-state';
        list.textContent = `Avisos: ${told.map((x) => `${nick(x.from)} avisa de ${nick(x.about)}`).join('; ') || 'ninguno'}. No se ven: ${apart.map(([a, b]) => `${nick(a)} y ${nick(b)}`).join('; ') || 'nadie'}.`;
        panel.append(list);
      }
    }

    section('Combate');
    add('Ganar de un toque', () => {
      const battle = active('battle') as (Phaser.Scene & { devWin?: () => void }) | undefined;
      const riddle = active('riddle') as (Phaser.Scene & { devSolve?: () => void }) | undefined;
      const surprise = (active('surprise') ?? active('rest') ?? active('finale')) as (Phaser.Scene & { devSolve?: () => void }) | undefined;
      const puzzle = active('puzzle') as (Phaser.Scene & { devSolve?: () => void }) | undefined;
      if (battle?.devWin) battle.devWin();
      else if (riddle?.devSolve) riddle.devSolve();
      else if (surprise?.devSolve) surprise.devSolve();
      else if (puzzle?.devSolve) puzzle.devSolve();
      else banner('No hay combate ni acertijo', 'info');
    });

    section('El Corro (arena)');
    add('Ir al Corro', () => {
      const scene = game.scene.getScenes(true)[0];
      if (scene) scene.scene.start('corro', { from: 'world' });
    });
    add('Duelos de hoy a cero', () => {
      const saved = loadCorro();
      saveCorro({ ...saved, mine: { ...saved.mine, duels: {} } });
      banner('Duelos a cero: vuelve a entrar en el Corro', 'info');
    });
    add('Tener una Lupa', () => {
      const saved = loadCorro();
      saveCorro({ ...saved, mine: { ...saved.mine, training: 0, lens: true } });
      banner('Lupa dada: vuelve a entrar en el Corro', 'info');
    });

    section('Puzles');
    for (const [family, label] of [['bridge', 'Puente'], ['scale', 'Balanza'], ['river', 'Río'], ['cart', 'Vagoneta'], ['stones', 'Piedras de saltos']] as const) {
      add(`Puzle: ${label}`, () => startPuzzle({ family }));
      add(`Puzle: ${label} con giro`, () => startPuzzle({ family, twist: true }));
    }

    section('Salas');
    for (const room of roomsIn(progress.at)) {
      const mark = progress.roomsDone.includes(room.id) ? '» ' : '';
      add(`${mark}Sala: ${room.name.es}`, () => startPuzzle({ room: room.id }));
    }
    add('Todas las salas hechas', () => apply((p) => void (p.roomsDone = ROOMS.map((r) => r.id)), 'Salas hechas (2 corazones más)'));
    add('Salas sin descubrir', () => apply((p) => void ((p.roomsDone = []), (p.roomsSeen = [])), 'Salas sin descubrir'));

    section('Chispitas perdidas');
    add('Ir a la chispita más cercana', goToSpark);
    add('+10 chispitas', () =>
      apply((p) => {
        const all = REGION_STORIES.flatMap((r) => Array.from({ length: sparksIn(r.id) }, (_, i) => `${r.id}:${i}`));
        p.sparks = [...p.sparks, ...all.filter((id) => !p.sparks.includes(id)).slice(0, 10)];
      }, '+10 chispitas'),
    );
    add('Sin chispitas ni cosas de Tecla', () =>
      apply((p) => {
        p.sparks = [];
        p.owned = p.owned.filter((id) => getPiece(id)?.get?.kind !== 'sparks');
      }, 'Chispitas a cero'),
    );

    section('Historia');
    add('Pasar este paso', () => apply(skipStep, 'Paso saltado'));
    add('Terminar la región', () => apply(finishRegion, 'Región terminada'));
    for (const region of REGION_STORIES) {
      add(`Ir a ${region.name.es}`, () => {
        // La primera vez que se llega, el mapa cuenta la llegada.
        const first = regionIndex(region.id) > regionIndex(regionStory(loadProgress().story.region).id);
        apply((p) => void jumpToRegion(p, region.id), `Ahora en ${region.name.es}`, first ? { arrival: region.id } : {});
      });
    }

    section('Encargos y misiones');
    add('Completar el encargo', () => apply(completeQuest, 'Encargo completado'));
    add('Completar las misiones', () => apply((p) => completeMissions(p) > 0, 'Misiones completadas'));

    section('Objetos');
    add('Ver «¡Has conseguido…!» (5 objetos)', () => {
      const hat = giftPieces()[0];
      const furniture = FURNITURE.find((f) => f.width === 2);
      const bike = GEAR.find((g) => g.track === 'bike');
      const shoes = GEAR.find((g) => g.track === 'shoes');
      void showItemGet([
        ...(hat ? [gotPiece(hat)] : []),
        ...(furniture ? [gotFurniture(furniture)] : []),
        ...(shoes ? [gotGear(shoes)] : []),
        ...(bike ? [gotGear(bike)] : []),
        gotTool('boots'),
      ]);
    });
    add('Cofre sorpresa otra vez', () => apply((p) => void (p.surpriseDay = null), 'Hay cofre sorpresa'));
    add('Todos los regalos del cofre', () => apply((p) => void (p.owned = [...new Set([...p.owned, ...giftPieces().map((g) => g.id)])]), 'Regalos dados'));
    add('Todos los muebles', () => apply((p) => void (p.home = { ...p.home, owned: FURNITURE.filter((f) => f.get?.kind === 'shop').map((f) => f.id) }), 'Muebles dados'));

    add('Todas las bambas y la bici', () => apply((p) => void ((p.gear = GEAR.map((g) => g.id)), (p.riding = false)), 'Bambas y bici dadas'));
    add('Quitar bambas y bici', () => apply((p) => void ((p.gear = []), (p.riding = false)), 'Sin bambas ni bici'));

    section('Compañero que crece (#177)');
    const grow = (n: number | 'set', to = 0): ((p: PlayerProgress) => boolean) => (p) => {
      // Sin compañero, la primera de la colección (o se rescata Sumus Brote).
      if (!p.companion) {
        if (p.collection.length === 0) p.collection = addToCollection(p.collection, 'sumus-brote', new Date().toISOString().slice(0, 10));
        const first = p.collection[0];
        p.companion = first ? (chooseCompanion(p.collection, first.id) ?? null) : null;
      }
      const id = p.companion?.id;
      if (!id) return false;
      const before = growthOf(p.collection, id);
      const target = n === 'set' ? to : Math.min(GROWTH.max, before + n);
      p.collection = p.collection.map((e) => (e.id === id ? { ...e, grown: target } : e));
      const change = growthChange(before, target);
      if (change.grew) void showItemGet([gotGrowth(id, target, p.companion?.shiny === true, p.band === 'young')]);
      return true;
    };
    add('Compañero: +30 cuentas', () => apply(grow(30), '+30 cuentas'));
    add('Compañero: +150 cuentas', () => apply(grow(150), '+150 cuentas'));
    add('Compañero: forma 2 (nivel 5)', () => apply(grow('set', GROWTH.levels[4] ?? 150), 'Forma 2'));
    add('Compañero: forma 3 (nivel 10)', () => apply(grow('set', GROWTH.max), 'Forma 3'));
    add('Compañero: volver a 0', () => apply(grow('set', 0), 'Compañero a 0'));
    add('Ver «¡Ha crecido!»', () => {
      const p = loadProgress();
      const id = p.companion?.id ?? 'sumus-brote';
      void showItemGet([gotGrowth(id, GROWTH.levels[4] ?? 150, false, p.band === 'young'), gotGrowth(id, GROWTH.max, true, p.band === 'young')]);
    });

    section('Brillantes por mérito (#180)');
    const rescues = (n: number) => (p: PlayerProgress): boolean => {
      const today = new Date().toISOString().slice(0, 10);
      if (p.collection.length === 0) p.collection = addToCollection(p.collection, 'sumus-brote', today);
      const id = p.companion?.id ?? p.collection[0]?.id;
      if (!id) return false;
      p.collection = p.collection.map((e) => (e.id === id ? { ...e, rescues: n } : e));
      return true;
    };
    add('Compañera: 9 rescates (uno más y brilla)', () => apply(rescues(9), '9 rescates'));
    add('Compañera: 10 rescates (la próxima brilla)', () => apply(rescues(10), '10 rescates'));
    add('Compañera: quitar su brillante', () =>
      apply((p) => {
        const id = p.companion?.id ?? p.collection[0]?.id;
        if (!id) return false;
        p.collection = p.collection.map((e) => {
          if (e.id !== id) return e;
          const { shiny: _gone, ...rest } = e;
          return rest;
        });
        return true;
      }, 'Sin brillante'));

    section('Bartola, la viajera (#180)');
    const merchantOn = readKey(DEV_MERCHANT_KEY) !== null;
    add(merchantOn ? '» Bartola viene hoy (quitar)' : 'Bartola viene hoy', () => forceKey(DEV_MERCHANT_KEY, merchantOn ? null : '1', merchantOn ? 'Bartola como siempre' : 'Bartola viene hoy'));

    section('Brinco (#180)');
    const brincoOn = readKey(DEV_BRINCO_KEY) !== null;
    add(brincoOn ? '» Brinco en todas las regiones (quitar)' : 'Brinco en todas las regiones', () => forceKey(DEV_BRINCO_KEY, brincoOn ? null : '1', brincoOn ? 'Brinco como siempre' : 'Brinco aquí'));
    add('Brinco otra vez hoy', () => apply((p) => void (p.brincoDay = null), 'Brinco otra vez'));

    section('Torre del día (#181)');
    const towerOn = readKey(DEV_TOWER_KEY) !== null;
    add(towerOn ? '» Torre abierta sin el castillo (quitar)' : 'Torre abierta sin el castillo', () => forceKey(DEV_TOWER_KEY, towerOn ? null : '1', towerOn ? 'Torre como siempre' : 'Torre abierta'));
    add('Torre: subir un piso', () => apply((p) => void (p.tower = climbFloor(towerToday(p.tower, dateKey(new Date())))), 'Un piso más'));
    add('Torre: al piso 9', () => apply((p) => void (p.tower = { day: dateKey(new Date()), floor: 9, losses: 0 }), 'Delante del Vigía'));
    add('Torre: empezar abajo', () => apply((p) => void (p.tower = null), 'Torre desde abajo'));
    add('Ir a la torre', () => {
      if (active('battle')) return void banner('Acaba el combate primero', 'info');
      const world = active('world') as (Phaser.Scene & { state?: WorldState; tile?: Point }) | undefined;
      if (world?.state && world.tile) {
        world.state.tile = { ...world.tile };
        game.registry.set(WORLD_STATE_KEY, world.state);
      }
      (world ?? game.scene.getScenes(true)[0])?.scene.start('tower');
      panel.hidden = true;
    });

    section('El Desván de Tecla');
    const goAttic = (): void => {
      if (active('battle')) return void banner('Acaba el combate primero', 'info');
      const world = active('world') as (Phaser.Scene & { state?: WorldState; tile?: Point }) | undefined;
      if (world?.state && world.tile) {
        world.state.tile = { ...world.tile };
        game.registry.set(WORLD_STATE_KEY, world.state);
      }
      (world ?? game.scene.getScenes(true)[0])?.scene.start('attic');
      panel.hidden = true;
    };
    add('Ir al desván', goAttic);
    // Doce días, doce versiones: cada toque pasa al trasto del día siguiente.
    add('Desván: el trasto de mañana', () => {
      localStorage.setItem(DEV_ATTIC_KEY, String(Number(localStorage.getItem(DEV_ATTIC_KEY) ?? 0) + 1));
      goAttic();
    });
    add('Desván: otros tres intentos', () => {
      saveAttic({ ...loadAttic(), tries: 0 });
      goAttic();
    });
    add('Desván: empezar de cero', () => {
      localStorage.removeItem(ATTIC_KEY);
      localStorage.removeItem(DEV_ATTIC_KEY);
      goAttic();
    });

    section('Tiempo y hora');
    const weatherNow = readKey(DEV_WEATHER_KEY);
    for (const [id, label] of [['sun', 'Sol'], ['clouds', 'Nubes'], ['rain', 'Lluvia'], ['snow', 'Nieve'], ['leaves', 'Hojas'], ['petals', 'Pétalos']] as const) {
      add(`${weatherNow === id ? '» ' : ''}${label}`, () => forceKey(DEV_WEATHER_KEY, id, `Tiempo: ${label}`));
    }
    add(`${weatherNow === null ? '» ' : ''}Tiempo de verdad`, () => forceKey(DEV_WEATHER_KEY, null, 'Tiempo de verdad'));
    const timeNow = readKey(DEV_DAYTIME_KEY);
    for (const [id, label] of [['dawn', 'Amanecer'], ['day', 'Día'], ['dusk', 'Atardecer'], ['night', 'Noche']] as const) {
      add(`${timeNow === id ? '» ' : ''}${label}`, () => forceKey(DEV_DAYTIME_KEY, id, `Hora: ${label}`));
    }
    add(`${timeNow === null ? '» ' : ''}Hora de verdad`, () => forceKey(DEV_DAYTIME_KEY, null, 'Hora de verdad'));

    section('Eventos y brillantes');
    const forced = readForcedEvent();
    for (const event of EVENTS) {
      add(`${forced === event.id ? '» ' : ''}Evento: ${event.name.es}`, () => forceEvent(event.id, `Evento: ${event.name.es}`));
    }
    add(`${forced === 'ninguno' ? '» ' : ''}Sin evento`, () => forceEvent('ninguno', 'Sin evento'));
    add(`${forced === null ? '» ' : ''}Fechas reales`, () => forceEvent(null, 'Fechas reales'));
    add('Brillantes en el mapa', () => {
      const world = active('world') as (Phaser.Scene & { state?: WorldState; tile?: Point }) | undefined;
      if (!world?.state || !world.tile) return void banner('Ve al mapa primero', 'info');
      for (const w of world.state.wildlife.wanderers) w.data.shiny = true;
      world.state.tile = { ...world.tile };
      game.registry.set(WORLD_STATE_KEY, world.state);
      world.scene.restart();
      banner('Todas brillantes', 'info');
    });

    section('Progreso');
    add('Dominar todas las habilidades', () => apply(masterAll, 'Todo dominado'));
    add('+1000 Cifras', () => apply((p) => void (p.coins += 1000), '+1000 Cifras'));
    let armed = false;
    const reset = add('Borrar la partida', () => {
      if (!armed) {
        armed = true;
        reset.textContent = '¿Seguro? Toca otra vez';
        return;
      }
      // También la cuenta anónima (sb-…): si no, el servidor devolvería el progreso.
      for (const key of Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '')) if (key.startsWith('kalku') || key.startsWith('sb-')) localStorage.removeItem(key);
      window.location.reload();
    });
    reset.classList.add('dev-danger');
  }

  /** Abre un puzle desde el mapa (guardando dónde estaba, como al pisar el cofre). */
  function startPuzzle(data: PuzzleSceneData): void {
    if (active('battle') || active('riddle')) return void banner('Vuelve al mapa primero', 'info');
    const world = active('world') as (Phaser.Scene & { state?: WorldState; tile?: Point }) | undefined;
    if (world?.state && world.tile) {
      world.state.tile = { ...world.tile };
      game.registry.set(WORLD_STATE_KEY, world.state);
    }
    const from = world ?? game.scene.getScenes(true)[0];
    from?.scene.start('puzzle', data);
    panel.hidden = true;
  }

  /** Pone al personaje al lado de la chispita más cercana que queda (un paso y se abre). */
  function goToSpark(): void {
    const world = active('world') as (Phaser.Scene & { state?: WorldState; tile?: Point; region?: RegionMap; sparks?: { remaining(): SparkSpot[] } }) | undefined;
    if (!world?.state || !world.tile || !world.region || !world.sparks) return void banner('Ve al mapa primero', 'info');
    const { tile, region } = world;
    const dist = (p: Point): number => Math.abs(p.x - tile.x) + Math.abs(p.y - tile.y);
    const spot = [...world.sparks.remaining()].sort((a, b) => dist(a.tile) - dist(b.tile))[0];
    if (!spot) return void banner('No quedan chispitas aquí', 'info');
    const walk = (p: Point): boolean => ['grass', 'flowers', 'path', 'tallGrass'].includes(region.tiles[p.y * region.width + p.x] ?? '');
    const next = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([dx = 0, dy = 0]) => ({ x: spot.tile.x + dx, y: spot.tile.y + dy })).find(walk) ?? spot.tile;
    world.state.tile = next;
    game.registry.set(WORLD_STATE_KEY, world.state);
    world.scene.restart();
    panel.hidden = true;
    banner(`Chispita (${spot.template}) al lado: da un paso hacia ella`, 'info');
  }

  function readKey(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  /** Fuerza el tiempo o la hora del mapa (o vuelve a los de verdad) y rehace el mapa. */
  function forceKey(key: string, value: string | null, message: string): void {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      return void banner('No se puede guardar', 'info');
    }
    apply(() => undefined, message);
  }

  function readForcedEvent(): string | null {
    try {
      return localStorage.getItem(DEV_EVENT_KEY);
    } catch {
      return null;
    }
  }

  /** Fuerza un evento (o ninguno, o las fechas de verdad) y rehace las criaturas del mapa. */
  function forceEvent(id: string | null, message: string): void {
    try {
      if (id === null) localStorage.removeItem(DEV_EVENT_KEY);
      else localStorage.setItem(DEV_EVENT_KEY, id);
    } catch {
      return void banner('No se puede guardar', 'info');
    }
    game.registry.remove('eventGreeted');
    apply(() => undefined, message);
  }

  function section(title: string): void {
    const h = document.createElement('h3');
    h.textContent = title;
    panel.append(h);
  }

  function add(label: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', onClick);
    panel.append(b);
    return b;
  }
}
