import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { settings } from '@/systems/Settings';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/** Vertical firewall beam. Cannot be jumped; `open()` dissolves it. */
export class Gate extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private opened = false;
  private readonly wall: Phaser.GameObjects.TileSprite;
  private readonly sign: Phaser.GameObjects.Text;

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

    this.wall = scene.add.tileSprite(x, cy, 32, height, TEX.firewall).setDepth(DEPTH.hazards);
    this.sign = scene.add
      .text(x, height - 78, 'FIREWALL', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#b3163a',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hazards + 1);
    if (!settings.get('reducedMotion')) {
      scene.tweens.add({ targets: this.wall, tilePositionY: -64, duration: 2400, repeat: -1 });
    }
  }

  open(): void {
    if (this.opened) return;
    this.opened = true;
    this.body.enable = false;
    const index = this.getData('specIndex') as number | undefined;
    if (typeof index === 'number') gameState.consume(index);

    this.sign.setText('OPEN').setBackgroundColor('#12805c');
    this.scene.tweens.killTweensOf(this.wall);
    this.scene.tweens.add({
      targets: [this.wall, this.sign],
      alpha: 0,
      scaleX: 0.1,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.wall.destroy();
        this.sign.destroy();
        this.destroy();
      },
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }
}
