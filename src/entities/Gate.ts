import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/** Vertical firewall beam. Cannot be jumped; `open()` dissolves it. */
export class Gate extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private opened = false;
  private beams: Phaser.GameObjects.Rectangle[] = [];

  constructor(scene: GameScene, x: number, y: number) {
    const height = y + GAME.TILE_SIZE / 2;
    const cy = height / 2;
    super(scene, x, cy, 20, height, 0xff4d6d, 0.01);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.body.setSize(20, height);
    this.body.updateFromGameObject();
    this.setDepth(DEPTH.hazards);
    scene.groups.gates.add(this);

    for (let i = 0; i < 3; i++) {
      const beam = scene.add
        .rectangle(x - 6 + i * 6, cy, 4, height, 0xff4d6d, 0.55 - i * 0.1)
        .setDepth(DEPTH.hazards);
      this.beams.push(beam);
    }
  }

  open(): void {
    if (this.opened) return;
    this.opened = true;
    this.body.enable = false;
    const index = this.getData('specIndex') as number | undefined;
    if (typeof index === 'number') gameState.consume(index);

    this.scene.tweens.add({
      targets: this.beams,
      alpha: 0,
      scaleX: 0.2,
      duration: 280,
      onComplete: () => {
        this.beams.forEach((b) => b.destroy());
        this.destroy();
      },
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }
}
