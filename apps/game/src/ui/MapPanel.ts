import type { Locale } from '@kalku/exercises';
import type { MapCell } from '@kalku/content';
import { GROUNDS, LANDSCAPE_ART, landscapeAt, tone } from '@kalku/art';
import type { Point, RegionMap, TileKind } from '@kalku/world';
import { tr, trf } from '../i18n';
import { sparkIcon } from './SparkPanel';
import { richText } from './icons';
import './map.css';
import { leave } from './transitions';

export type RoomMark = 'off' | 'on' | 'done';

/** Lo que enseña la pantalla de mapa de una región. */
export interface MapView {
  regionName: string;
  map: RegionMap;
  hero: Point;
  rooms: readonly { door: Point; state: RoomMark; name: string }[];
  /** Chispitas ya recogidas en esta región (las que faltan no se ven: hay que buscarlas). */
  sparksFound: readonly Point[];
  sparks: { found: number; total: number };
  /** Lugares con nombre (pueblo, gran hito…) y barrios (#232), sobre el dibujo. */
  labels: readonly { area: MapCell; text: string; kind: 'place' | 'landmark' | 'district' }[];
  heartPieces: number;
  /** Postas de Uni (#235): a las encendidas se viaja desde aquí, gratis. */
  posts?: readonly { at: Point; name: string; lit: boolean }[];
  /**
   * Secretos escondidos (#238): cuántos ha encontrado y dónde están los ya
   * encontrados. En Aventura, además, la cuadrícula con letras y números y la
   * frase de la veleta (el cuadro del siguiente que falta).
   */
  hidden?: {
    found: number;
    total: number;
    spots: readonly Point[];
    grid?: { columns: readonly { label: string; start: number; center: number }[]; rows: readonly { label: string; start: number; center: number }[] };
    clue?: string;
  };
  /** La pista del tesoro de hoy (#180): la frase y, de 5 a 8 años, un círculo donde están los montones. */
  treasure?: { text: string; circle?: { x: number; y: number; r: number } };
}

/** Color de cada casilla en el mapa pequeño (un píxel por casilla). */
const TILE_COLOR: Readonly<Record<TileKind, string>> = {
  grass: '#7cc35a',
  tallGrass: '#5ea84a',
  flowers: '#a6d86c',
  tree: '#2f6b3a',
  rock: '#8a8f99',
  water: '#4a9be0',
  path: '#dcbb7e',
  house: '#d9654f',
  shop: '#4f8fd9',
  boss: '#8a5ab8',
  gate: '#5b4a3a',
  chest: '#f2c14e',
  landmark: '#8c7b6b',
  cliff: '#9b6b3f',
  stairs: '#e1e4e8',
  ford: '#9fd3f2',
};

/** Tono del suelo de cada paisaje para la hierba, la hierba alta y las flores (#232). */
const GROUND_SHADE: Partial<Record<TileKind, number>> = { grass: 1, tallGrass: 2, flowers: 0 };

/** Color de una casilla: la hierba toma el color del suelo de su barrio (la verde, el de siempre). */
function tileColor(map: RegionMap, i: number): string {
  const kind = map.tiles[i] ?? 'grass';
  const shade = GROUND_SHADE[kind];
  const art = LANDSCAPE_ART[landscapeAt(map, i)];
  // Lo alto de una colina (#234) tiene su propio suelo.
  const ground = art.topGround !== undefined && (map.levels?.[i] ?? 0) > 0 ? art.topGround : art.ground;
  if (shade === undefined || ground === 'verde') return TILE_COLOR[kind];
  return `#${tone(GROUNDS[ground], shade).toString(16).padStart(6, '0')}`;
}

/**
 * Pantalla de mapa (#120): la región en pequeño, dónde está el niño, las
 * salas por colores, las chispitas que ya ha encontrado, las postas de Uni y
 * los grandes lugares con su nombre. Se cierra con «Cerrar» o Escape sin mover
 * al personaje; tocar una posta encendida cierra y devuelve su casilla (#235).
 */
export function openMapPanel(container: HTMLElement, view: MapView, locale: Locale): Promise<Point | undefined> {
  return new Promise((resolve) => {
    const root = el('div', 'settings map-panel');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', `${tr('mapTitle', locale)}: ${view.regionName}`);
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    const close = (to?: Point): void => {
      document.removeEventListener('keydown', onKey, true);
      leave(root);
      resolve(to);
    };
    // Escape cierra; las flechas no llegan al mapa de detrás (no se mueve nadie).
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' || e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      }
      if (e.key.startsWith('Arrow') || ['w', 'a', 's', 'd'].includes(e.key.toLowerCase())) e.stopPropagation();
    };
    document.addEventListener('keydown', onKey, true);

    const { map } = view;
    const board = el('div', 'map-board');
    board.style.aspectRatio = `${map.width} / ${map.height}`;
    board.style.setProperty('--map-aspect', String(map.width / map.height));
    const canvas = document.createElement('canvas');
    canvas.className = 'map-canvas';
    canvas.width = map.width;
    canvas.height = map.height;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
          ctx.fillStyle = tileColor(map, y * map.width + x);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    board.append(canvas);
    /** Un punto en el mapa, en el centro de su casilla. */
    const at = (node: HTMLElement, p: Point): HTMLElement => {
      node.style.left = `${((p.x + 0.5) / map.width) * 100}%`;
      node.style.top = `${((p.y + 0.5) / map.height) * 100}%`;
      return node;
    };
    const tags: HTMLElement[] = [];
    for (const label of view.labels) {
      const tag = el('span', `map-label map-label-${label.kind}`, label.text);
      tag.style.left = `${((label.area.x + label.area.width / 2) / map.width) * 100}%`;
      tag.style.top = `${((label.area.y + label.area.height / 2) / map.height) * 100}%`;
      board.append(tag);
      tags.push(tag);
    }
    for (const room of view.rooms) {
      const mark = at(el('span', `map-room map-room-${room.state}`), room.door);
      mark.title = room.name;
      board.append(mark);
    }
    for (const spark of view.sparksFound) board.append(at(sparkIcon('map-spark'), spark));
    // La cuadrícula de Aventura (#238): una raya por cuadro, con su letra arriba y su número a la izquierda.
    const grid = view.hidden?.grid;
    if (grid) {
      for (const c of grid.columns) {
        const line = el('i', 'map-grid-line map-grid-col');
        line.style.left = `${(c.start / map.width) * 100}%`;
        const tag = el('span', 'map-grid-label map-grid-label-col', c.label);
        tag.style.left = `${(c.center / map.width) * 100}%`;
        board.append(line, tag);
      }
      for (const r of grid.rows) {
        const line = el('i', 'map-grid-line map-grid-row');
        line.style.top = `${(r.start / map.height) * 100}%`;
        const tag = el('span', 'map-grid-label map-grid-label-row', r.label);
        tag.style.top = `${(r.center / map.height) * 100}%`;
        board.append(line, tag);
      }
    }
    for (const spot of view.hidden?.spots ?? []) board.append(at(el('span', 'map-hidden'), spot));
    const circle = view.treasure?.circle;
    if (circle) {
      const ring = el('span', 'map-treasure-ring');
      ring.style.left = `${((circle.x + 0.5) / map.width) * 100}%`;
      ring.style.top = `${((circle.y + 0.5) / map.height) * 100}%`;
      ring.style.width = `${((circle.r * 2) / map.width) * 100}%`;
      ring.style.height = `${((circle.r * 2) / map.height) * 100}%`;
      board.append(ring);
    }
    for (const post of view.posts ?? []) {
      const mark = at(el('span', `map-post map-post-${post.lit ? 'on' : 'off'}`), post.at);
      mark.title = post.name;
      board.append(mark);
    }
    const hero = at(el('span', 'map-hero'), view.hero);
    hero.setAttribute('role', 'img');
    hero.setAttribute('aria-label', tr('mapYou', locale));
    board.append(hero);

    const legend = el('ul', 'map-legend');
    const item = (marker: HTMLElement, text: string): void => {
      const li = el('li');
      li.append(marker, document.createTextNode(text));
      legend.append(li);
    };
    item(el('span', 'map-hero map-hero-key'), tr('mapYou', locale));
    item(el('span', 'map-room map-room-off'), tr('mapRoomOff', locale));
    item(el('span', 'map-room map-room-on'), tr('mapRoomOn', locale));
    item(el('span', 'map-room map-room-done'), tr('mapRoomDone', locale));
    item(sparkIcon('map-spark map-spark-key'), tr('mapSpark', locale));
    if ((view.hidden?.spots.length ?? 0) > 0) item(el('span', 'map-hidden map-hidden-key'), tr('mapHiddenKey', locale));
    if ((view.posts ?? []).length > 0) {
      item(el('span', 'map-post map-post-on map-post-key'), tr('mapPostOn', locale));
      item(el('span', 'map-post map-post-off map-post-key'), tr('mapPostOff', locale));
    }

    // Viajar con Uni a una posta encendida (#235): un botón grande por posta, con el nombre de su barrio.
    const lit = (view.posts ?? []).filter((p) => p.lit);
    const travel = el('div', 'map-travel');
    if (lit.length > 0) {
      travel.append(el('span', 'map-travel-title', tr('mapTravel', locale)));
      for (const post of lit) {
        const button = el('button', 'btn map-travel-button', post.name) as HTMLButtonElement;
        button.type = 'button';
        button.setAttribute('aria-label', trf('mapTravelAria', locale, { name: post.name }));
        button.prepend(el('span', 'map-post map-post-on'));
        button.addEventListener('click', () => close(post.at));
        travel.append(button);
      }
    }

    const done = view.rooms.filter((r) => r.state === 'done').length;
    const stats = el('p', 'map-stats');
    stats.textContent = [
      trf('mapSparks', locale, { n: view.sparks.found, total: view.sparks.total }),
      trf('mapRooms', locale, { n: done, total: view.rooms.length }),
      trf('mapHearts', locale, { n: view.heartPieces }),
      ...(view.hidden && view.hidden.total > 0 ? [trf('mapHidden', locale, { n: view.hidden.found, total: view.hidden.total })] : []),
    ].join(' · ');
    const clue = view.hidden?.clue ? el('p', 'map-clue', view.hidden.clue) : undefined;
    const treasure = view.treasure ? richText(el('p', 'map-clue map-treasure'), view.treasure.text, locale) : undefined;

    const closeButton = el('button', 'btn btn-primary', tr('mapClose', locale)) as HTMLButtonElement;
    closeButton.type = 'button';
    closeButton.addEventListener('click', () => close());
    root.append(el('p', 'panel-title', `${tr('mapTitle', locale)} · ${view.regionName}`), board, legend, stats, ...(treasure ? [treasure] : []), ...(clue ? [clue] : []), ...(lit.length > 0 ? [travel] : []), closeButton);
    container.append(root);
    keepLabelsInside(board, tags);
    closeButton.focus({ preventScroll: true });
  });
}

/**
 * Los nombres van centrados en su lugar, pero sin salirse del mapa: en un mapa
 * estrecho (los Montes) un nombre junto al borde se cortaría.
 */
function keepLabelsInside(board: HTMLElement, tags: readonly HTMLElement[]): void {
  const width = board.clientWidth;
  if (width === 0) return;
  for (const tag of tags) {
    const half = tag.offsetWidth / 2 + 2;
    const center = (parseFloat(tag.style.left) / 100) * width;
    const inside = half * 2 >= width ? width / 2 : Math.min(Math.max(center, half), width - half);
    tag.style.left = `${(inside / width) * 100}%`;
  }
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
