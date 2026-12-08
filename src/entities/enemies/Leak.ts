import Phaser from 'phaser';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/** Swelling bug. Stomp early to kill; late stomps only shrink it. */
export class Leak extends Enemy {
  private dir = -1;
  private grewMs = 0;
  /** Own growth, 1 to 2. Patches scale the drawing separately. */
  private growth = 1;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.leak, 0);
    this.body.setSize(24, 26);
    this.body.setOffset(4, 6);
    this.speed = 40;
    this.points = 150;
    this.label = 'Leak';
    scene.groups.enemies.add(this);
  }

  override setFrozen(on: boolean): void {
    super.setFrozen(on);
    if (on) {
      this.grewMs = 0;
      this.applyScale(1);
    }
  }

  protected tick(_time: number, delta: number): void {
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const level = (this.scene as GameScene).level;
    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isSolidAt(aheadX, footY)) this.dir *= -1;
    }

    this.setVelocityX(this.dir * this.speed * this.speedScale);
    this.setFlipX(this.dir > 0);

    this.grewMs = Math.min(6000, this.grewMs + delta);
    const scale = 1 + this.grewMs / 6000;
    this.applyScale(scale);

    if (scale >= 1.5) {
      const pulse = 0.5 + 0.5 * Math.sin(this.scene.time.now / 120);
      this.setTint(Phaser.Display.Color.GetColor(255, Math.floor(120 + 80 * pulse), 180));
    } else if (!this.isFrozen) {
      this.clearTint();
    }
  }

  override onStomp(): boolean {
    if (this.growth >= 1.5) {
      this.grewMs = 0;
      this.applyScale(1);
      this.clearTint();
      return false;
    }
    this.kill();
    return true;
  }

  private applyScale(growth: number): void {
    // The feet sit 16px below the centre, so lift by that much per unit grown.
    this.y -= 16 * (growth - this.growth);
    this.growth = growth;
    this.refit();
  }

  protected override refit(): void {
    super.refit(this.growth);
  }
}
