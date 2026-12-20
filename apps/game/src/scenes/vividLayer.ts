import Phaser from 'phaser';

/**
 * Lo que va a todo color encima del mapa gris (pulir mirando a Prodigy,
 * 20 dic 2026, acta puntos 21 y H18–H19): la flecha dorada, la marca «!» y la
 * criatura del objetivo. El gris es un filtro de toda la cámara, así que estas
 * cosas se pintan con una segunda cámara igual, encima y sin filtro. Antes la
 * flecha dorada salía marrón y el objetivo se perdía en el gris.
 *
 * La cámara de arriba copia la posición y el tamaño de la principal justo
 * antes de pintar, para que no se quede un fotograma por detrás al andar.
 */
export class VividLayer {
  private readonly main: Phaser.Cameras.Scene2D.Camera;
  private readonly top: Phaser.Cameras.Scene2D.Camera;
  private vivid = new Set<Phaser.GameObjects.GameObject>();
  private seen = -1;
  private last: Phaser.GameObjects.GameObject | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly pick: () => readonly (Phaser.GameObjects.GameObject | undefined)[],
  ) {
    this.main = scene.cameras.main;
    const m = this.main;
    this.top = scene.cameras.add(m.x, m.y, m.width, m.height).setRoundPixels(m.roundPixels);
    this.top.transparent = true;
    m.on(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE, this.sync, this);
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      m.off(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE, this.sync, this);
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    });
    this.tick();
  }

  /** La cámara de arriba, igual que la principal. */
  private sync(): void {
    const m = this.main;
    const t = this.top;
    if (t.x !== m.x || t.y !== m.y || t.width !== m.width || t.height !== m.height) t.setViewport(m.x, m.y, m.width, m.height);
    if (t.zoom !== m.zoom) t.setZoom(m.zoom);
    t.setScroll(m.scrollX, m.scrollY);
  }

  /** Cada fotograma: quién va a todo color. Solo se recorre la escena entera si algo ha cambiado. */
  private tick(): void {
    this.sync();
    const now = new Set(this.pick().filter((o): o is Phaser.GameObjects.GameObject => o !== undefined && o.active));
    const list = this.scene.children.list;
    const last = list[list.length - 1];
    const same = now.size === this.vivid.size && [...now].every((o) => this.vivid.has(o));
    if (same && list.length === this.seen && last === this.last) return;
    this.seen = list.length;
    this.last = last;
    const mainId = this.main.id;
    const topId = this.top.id;
    for (const o of this.vivid) if (!now.has(o)) o.cameraFilter &= ~mainId;
    for (const o of list) {
      if (now.has(o)) o.cameraFilter = (o.cameraFilter | mainId) & ~topId;
      else o.cameraFilter |= topId;
    }
    this.vivid = now;
  }
}
