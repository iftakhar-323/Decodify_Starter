import Phaser from 'phaser';
import { DEPTH } from '@/config/game';

/**
 * Base class for anything the player can stomp.
 *
 * Subclasses implement `tick(time, delta)` and get physics, death handling and
 * a squashed "defeated" animation for free.
 *
 * Adding a new enemy is three small steps — see docs/CHALLENGES.md, challenge 2.
 */
export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  alive = true;
  points = 100;
  /** Shown in crash messages. */
  label = 'Walker';
  /** How fast the enemy patrols, px/s. */
  speed = 60;
  private frozen = false;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, frame = 0) {
    super(scene, x, y, texture, frame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies);
    this.body.setCollideWorldBounds(false);
  }

  get isFrozen(): boolean {
    return this.frozen;
  }

  setFrozen(on: boolean): void {
    this.frozen = on;
    if (on) {
      this.body.setVelocityX(0);
      this.setTint(0x7ec8ff);
    } else if (this.alive) {
      this.clearTint();
    }
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.alive) return;
    if (this.frozen) {
      this.body.setVelocityX(0);
      return;
    }
    this.tick(time, delta);
  }

  protected abstract tick(time: number, delta: number): void;

  /** Stomped: flatten, fade, then remove. Returns true when defeated. */
  onStomp(): boolean {
    this.kill();
    return true;
  }

  /** Stomped: flatten, fade, then remove. */
  kill(): void {
    if (!this.alive) return;
    this.alive = false;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.15,
      alpha: 0,
      y: this.y + 10,
      duration: 160,
      onComplete: () => this.destroy(),
    });
  }
}
