import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** +1 RAM pickup. Stays if RAM is already full; returns after respawn. */
export class RamChip extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private taken = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.ram);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(18, 18);
    this.body.setOffset(7, 7);
    scene.groups.chips.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 3,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  tryCollect(addRam: () => boolean): boolean {
    if (this.taken) return false;
    if (!addRam()) return false;
    this.taken = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.4,
      duration: 180,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
