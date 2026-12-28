import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Phaser crea cada escena una sola vez y la reutiliza: al volver a entrar, sus
 * campos guardan lo de la vez anterior, con los dibujos ya destruidos. «Crea tu
 * personaje» usaba el suyo antes de hacer el nuevo, y la segunda vez que se abría
 * sin recargar el juego se paraba con la pantalla en negro.
 *
 * Aquí solo se imita lo justo de Phaser: un dibujo destruido falla al cambiarle
 * la textura, como el de verdad.
 */
vi.mock('phaser', () => ({ default: { Scene: class {} } }));
vi.mock('../src/scenes/BattleScene', () => ({ GAME_WIDTH: 480, GAME_HEIGHT: 270 }));
vi.mock('../src/scenes/battleLayout', () => ({ fitGameView: () => undefined, stageView: () => undefined, dialogReserve: () => 0 }));
vi.mock('../src/art/textures', () => ({ HERO_KEY: 'hero', createHeroTexture: vi.fn(), characterTexture: vi.fn() }));
vi.mock('../src/audio/sound', () => ({ playMusic: () => undefined, sfx: () => undefined, setAudioPrefs: () => undefined }));
vi.mock('../src/storyFlow', () => ({ playScenes: () => new Promise(() => undefined), goToStory: () => undefined, applyStoryEvent: () => undefined }));
vi.mock('../src/ui/fx', () => ({ reducedMotion: () => true }));

const { CreateScene } = await import('../src/scenes/CreateScene');
const { createHeroTexture } = await import('../src/art/textures');

class FakeImage {
  private scene: object | undefined = {};
  setScale(): this {
    return this;
  }
  setTexture(): this {
    if (!this.scene) throw new TypeError("Cannot read properties of undefined (reading 'sys')");
    return this;
  }
  destroy(): void {
    this.scene = undefined;
  }
}

describe('«Crea tu personaje» se puede abrir más de una vez sin recargar', () => {
  const drawn: FakeImage[] = [];
  const open = (scene: InstanceType<typeof CreateScene>, data?: { fromSettings: boolean }): void => {
    // Al salir de una escena, Phaser destruye sus dibujos, pero el objeto de la escena es el mismo.
    for (const image of drawn.splice(0)) image.destroy();
    scene.create(data);
  };
  const newScene = (): InstanceType<typeof CreateScene> => {
    const scene = new CreateScene();
    const image = (): FakeImage => {
      const made = new FakeImage();
      drawn.push(made);
      return made;
    };
    Object.assign(scene, { add: { graphics: () => ({}), image }, render: () => undefined });
    return scene;
  };

  beforeEach(() => {
    drawn.length = 0;
    vi.mocked(createHeroTexture).mockClear();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    vi.stubGlobal('document', { getElementById: () => ({ replaceChildren: () => undefined }), documentElement: { dataset: {}, classList: { toggle: () => undefined } } });
  });

  it('al crearlo en la historia y cambiarlo después desde la Colección', () => {
    const scene = newScene();
    open(scene);
    expect(() => open(scene, { fromSettings: true })).not.toThrow();
  });

  it('al cambiarlo dos veces seguidas, y cada vez se pinta de nuevo', () => {
    const scene = newScene();
    open(scene, { fromSettings: true });
    expect(() => open(scene, { fromSettings: true })).not.toThrow();
    expect(createHeroTexture).toHaveBeenCalledTimes(2);
    expect(drawn).toHaveLength(1);
  });
});
