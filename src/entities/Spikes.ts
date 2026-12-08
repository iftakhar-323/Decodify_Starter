import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** Floor spikes. Overlapping them kills the player. */
export class Spikes extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private armed = true;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.spike);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.hazards);

    // Only the sharp lower half hurts; standing next to spikes is safe.
    this.body.setSize(28, 15);
    this.body.setOffset(2, 15);
    scene.groups.hazards.add(this);
  }

  setArmed(on: boolean): void {
    this.armed = on;
    this.body.enable = on;
    this.setScale(1, on ? 1 : 0.25);
    this.setAlpha(on ? 1 : 0.35);
  }

  get isArmed(): boolean {
    return this.armed;
  }
}
