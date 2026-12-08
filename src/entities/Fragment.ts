import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { addGlow } from '@/core/glow';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** Hidden source fragment. No score; save on level complete (F1). */
export class Fragment extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  collected = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.fragment);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(16, 16);
    this.body.setOffset(8, 8);
    scene.groups.fragments.add(this);
    addGlow(this, 0x7ef2d0);

    scene.tweens.add({
      targets: this,
      y: y - 5,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.6,
      duration: 220,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
