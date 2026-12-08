import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';

/** Dashed phantom platform that becomes solid under BRIDGE. */
export class Phantom extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private solid = false;
  private readonly tileW: number;
  private flickerUntil = 0;

  constructor(scene: GameScene, leftCentreX: number, y: number, w: number) {
    const tileW = Math.max(1, Math.floor(w));
    const width = tileW * GAME.TILE_SIZE;
    const centreX = leftCentreX + (tileW - 1) * (GAME.TILE_SIZE / 2);
    super(scene, centreX, y, width, 12, 0x7ef2d0, 0.3);
    this.tileW = tileW;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setStrokeStyle(2, 0x7ef2d0, 0.7);
    this.setDepth(DEPTH.platforms);

    this.body.setSize(width, 12);
    this.body.updateFromGameObject();
    this.body.checkCollision.down = false;
    this.body.checkCollision.left = false;
    this.body.checkCollision.right = false;
    this.body.enable = false;

    scene.groups.phantoms.add(this);
  }

  setSolid(on: boolean): void {
    this.solid = on;
    this.body.enable = on;
    this.setFillStyle(on ? 0x5ce1e6 : 0x7ef2d0, on ? 0.85 : 0.3);
    this.flickerUntil = on ? this.scene.time.now + 8000 : 0;
    this.body.updateFromGameObject();
  }

  tickFlicker(time: number): void {
    if (!this.solid) {
      this.setAlpha(0.3);
      return;
    }
    const remaining = this.flickerUntil - time;
    if (remaining > 0 && remaining < 2000) {
      this.setAlpha(0.35 + 0.5 * Math.abs(Math.sin(time / 80)));
    } else {
      this.setAlpha(0.85);
    }
  }

  get isSolid(): boolean {
    return this.solid;
  }

  get widthTiles(): number {
    return this.tileW;
  }
}
