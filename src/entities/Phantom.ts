import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';

/** Dashed phantom platform that becomes solid under BRIDGE. */
export class Phantom extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private solid = false;
  private readonly tileW: number;
  private outline!: Phaser.GameObjects.Rectangle;
  private flickerUntil = 0;

  constructor(scene: GameScene, leftTileX: number, y: number, w: number) {
    const tileW = Math.max(1, w);
    const width = tileW * GAME.TILE_SIZE;
    const centreX = leftTileX + (tileW - 1) * (GAME.TILE_SIZE / 2);
    super(scene, centreX, y, '__DEFAULT');
    this.tileW = tileW;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setVisible(false);
    this.setDepth(DEPTH.platforms);

    this.body.setSize(width, 12);
    this.body.updateFromGameObject();
    this.body.checkCollision.down = false;
    this.body.checkCollision.left = false;
    this.body.checkCollision.right = false;
    this.body.enable = false;

    this.outline = scene.add
      .rectangle(centreX, y, width, 12, 0x7ef2d0, 0.3)
      .setStrokeStyle(2, 0x7ef2d0, 0.7)
      .setDepth(DEPTH.platforms);
    scene.groups.phantoms.add(this);
  }

  setSolid(on: boolean): void {
    this.solid = on;
    this.body.enable = on;
    this.outline.setFillStyle(on ? 0x5ce1e6 : 0x7ef2d0, on ? 0.85 : 0.3);
    this.flickerUntil = on ? this.scene.time.now + 8000 : 0;
    this.body.updateFromGameObject();
  }

  override preUpdate(time: number, _delta: number): void {
    if (!this.solid) {
      this.outline.setAlpha(0.3);
      return;
    }
    const remaining = this.flickerUntil - time;
    if (remaining > 0 && remaining < 2000) {
      this.outline.setAlpha(0.35 + 0.5 * Math.abs(Math.sin(time / 80)));
    } else {
      this.outline.setAlpha(0.85);
    }
  }

  get isSolid(): boolean {
    return this.solid;
  }

  get widthTiles(): number {
    return this.tileW;
  }
}
