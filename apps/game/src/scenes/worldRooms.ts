import type Phaser from 'phaser';
import { getRoom, type RoomDefinition } from '@kalku/content';
import type { Point, RegionMap } from '@kalku/world';
import { mapSpriteKey, TILE_SIZE } from '../art/textures';
import { loadProgress, saveProgress } from '../progress';
import { reducedMotion } from '../ui/fx';
import { burst } from './battleFx';

/** A cuántas casillas (en cruz) se descubre una sala. */
const DISCOVER_DISTANCE = 6;

interface RoomDoor {
  def: RoomDefinition;
  door: Point;
  sprite: Phaser.GameObjects.Image;
}

/**
 * Salas de una idea en el mapa (#118): un portal de piedra encima de cada
 * entrada. Brilla según su estado: gris sin descubrir, runa amarilla si ya la
 * ha visto y está pendiente, y azul si la ha terminado.
 */
export class WorldRooms {
  private readonly doors: RoomDoor[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    region: RegionMap,
  ) {
    const progress = loadProgress();
    for (const place of region.places) {
      if (place.room === undefined || !place.door) continue;
      const def = getRoom(place.room);
      if (!def) continue;
      // El portal ocupa la entrada y la casilla de detrás (16×32).
      const sprite = scene.add
        .image(place.door.x * TILE_SIZE, (place.door.y - 1) * TILE_SIZE, mapSpriteKey(textureOf(def.id, progress.roomsSeen, progress.roomsDone)))
        .setOrigin(0)
        .setDepth(1);
      this.doors.push({ def, door: place.door, sprite });
    }
    // Las pendientes sueltan chispas de vez en cuando para que se vean desde lejos.
    if (!reducedMotion()) {
      scene.time.addEvent({
        delay: 2600,
        loop: true,
        callback: () => {
          const p = loadProgress();
          for (const d of this.doors) {
            if (p.roomsSeen.includes(d.def.id) && !p.roomsDone.includes(d.def.id)) burst(scene, d.sprite.x + 8, d.sprite.y + 8, 'spark', 5);
          }
        },
      });
    }
  }

  /** La sala cuya entrada es esta casilla. */
  at(tile: Point): RoomDoor | undefined {
    return this.doors.find((d) => d.door.x === tile.x && d.door.y === tile.y);
  }

  /** Al andar cerca de una sala por primera vez, se apunta como vista. Devuelve la recién descubierta. */
  discover(tile: Point): RoomDefinition | undefined {
    const progress = loadProgress();
    const found = this.doors.find(
      (d) => !progress.roomsSeen.includes(d.def.id) && Math.abs(d.door.x - tile.x) + Math.abs(d.door.y - tile.y) <= DISCOVER_DISTANCE,
    );
    if (!found) return undefined;
    progress.roomsSeen = [...progress.roomsSeen, found.def.id];
    saveProgress(progress);
    found.sprite.setTexture(mapSpriteKey(textureOf(found.def.id, progress.roomsSeen, progress.roomsDone)));
    if (!reducedMotion()) {
      burst(this.scene, found.sprite.x + 8, found.sprite.y + 8, 'star', 14);
      this.scene.tweens.add({ targets: found.sprite, y: found.sprite.y - 3, duration: 160, yoyo: true, repeat: 2 });
    }
    return found.def;
  }
}

function textureOf(id: string, seen: readonly string[], done: readonly string[]): 'room-off' | 'room-on' | 'room-done' {
  if (done.includes(id)) return 'room-done';
  return seen.includes(id) ? 'room-on' : 'room-off';
}
