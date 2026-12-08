import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';

type Glowable = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

/**
 * Soft halo behind an object. It is one pre-drawn image, not a shader, so it
 * costs almost nothing and also works on the Canvas renderer.
 */
export function addGlow(object: Glowable, colour: number, size = 72, alpha = 0.5): void {
  const { scene } = object;
  const halo = scene.add
    .image(object.x, object.y, TEX.halo)
    .setDisplaySize(size, size)
    .setTint(colour)
    .setDepth(object.depth - 0.1);

  const follow = (): void => {
    const centre = object.getCenter();
    halo.setPosition(centre.x, centre.y).setAlpha(alpha * object.alpha);
  };
  follow();
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
  object.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow);
    halo.destroy();
  });
}

/** Darkened screen edges, drawn once. */
export function addVignette(scene: Phaser.Scene): void {
  scene.add
    .image(GAME.WIDTH / 2, GAME.HEIGHT / 2, TEX.vignette)
    .setDisplaySize(GAME.WIDTH, GAME.HEIGHT)
    .setScrollFactor(0)
    .setDepth(DEPTH.effects + 1);
}
