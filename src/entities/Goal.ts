import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { addGlow } from '@/core/glow';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The exit. Its origin is at the bottom so it always stands on the floor of
 * the tile it was placed in.
 */
export class Goal extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.goal);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    // The trigger reaches the top of the map, so nobody can jump over the exit.
    this.body.setSize(this.width, this.y, false);
    this.body.setOffset(0, this.height - this.y);
    addGlow(this, 0xffd166, 130, 0.35);

    scene.tweens.add({
      targets: this,
      scaleX: 1.04,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
