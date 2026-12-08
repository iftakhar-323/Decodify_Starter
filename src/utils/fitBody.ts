import type Phaser from 'phaser';

/** Unscaled body box inside a 32x32 sprite frame. */
export interface BodyBox {
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}

const HALF_FRAME = 16;
const FRAME = 32;

/**
 * Draw a sprite at (scaleX, scaleY) while its physics body stays at `bodyScale`.
 *
 * Arcade bodies grow with their sprite, which can push them through gates and
 * floors. This cancels the visual scale out of the body, and moves the origin
 * so the sprite still stands on its feet.
 */
export function fitBody(
  sprite: Phaser.Physics.Arcade.Sprite,
  box: BodyBox,
  scaleX: number,
  scaleY: number,
  bodyScale = 1,
): void {
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  const feet = box.offsetY + box.height;
  const originY = feet - (bodyScale * (feet - HALF_FRAME)) / scaleY;

  sprite.setScale(scaleX, scaleY);
  sprite.setOrigin(0.5, originY / FRAME);
  // setSize multiplies by the body's cached scale, so refresh that cache first.
  // Otherwise the hitbox is wrong for one frame and the sprite leaves the floor.
  body.updateBounds();
  body.setSize((box.width * bodyScale) / scaleX, (box.height * bodyScale) / scaleY, false);
  body.setOffset(
    HALF_FRAME + (bodyScale * (box.offsetX - HALF_FRAME)) / scaleX,
    originY + (bodyScale * (box.offsetY - HALF_FRAME)) / scaleY,
  );
}
