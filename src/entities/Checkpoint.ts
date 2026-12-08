import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/** Save antenna. First touch snapshots run state for respawn. */
export class Checkpoint extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private lit = false;

  constructor(scene: GameScene, x: number, y: number, alreadyLit = false) {
    super(scene, x, y, TEX.checkpoint);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.setDepth(DEPTH.items);
    // The trigger reaches the top of the map, so jumping over the antenna
    // still saves.
    this.body.setSize(16, y + this.height / 2, false);
    this.body.setOffset(8, -(y - this.height / 2));
    scene.groups.checkpoints.add(this);

    if (alreadyLit) this.lightUp();
  }

  activate(): void {
    if (this.lit) return;
    const index = this.getData('specIndex') as number | undefined;
    if (typeof index === 'number') gameState.consume(index);
    gameState.setCheckpoint(this.x, this.y - 16);
    this.lightUp();
    bus.emit('checkpoint', { x: this.x, y: this.y });
    bus.emit('sfx', { name: 'checkpoint' });
    bus.emit('toast', { text: 'Checkpoint saved' });
  }

  private lightUp(): void {
    this.lit = true;
    this.setTint(0x7ef2d0);
    this.setScale(1.05);
  }
}
