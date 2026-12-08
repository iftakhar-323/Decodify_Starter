import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import { Trail } from '@/utils/trail';
import type { GameScene } from '@/scenes/GameScene';

const DELAY_MS = 1500;

/** Ghost that replays the player's path after a delay. Cannot be stomped. */
export class Tracer extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly trail = new Trail(DELAY_MS);
  private readonly triggerX: number;
  private chasing = false;
  private clock = 0;
  private frozen = false;
  private ghosts: Phaser.GameObjects.Image[] = [];

  constructor(scene: GameScene, x: number, y: number, triggerX: number) {
    super(scene, x, y, TEX.tracer, 0);
    this.triggerX = triggerX;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies);
    this.setAlpha(0.7);
    this.setTint(0xb794f6);
    this.body.setAllowGravity(false);
    this.body.setSize(16, 24);
    this.body.setOffset(8, 5);
    scene.groups.tracers.add(this);
  }

  setFrozen(on: boolean): void {
    this.frozen = on;
    this.setTint(on ? 0x7ec8ff : 0xb794f6);
  }

  get isFrozen(): boolean {
    return this.frozen;
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const scene = this.scene as GameScene;
    if (!scene.player || this.frozen) return;

    this.clock += delta;
    const player = scene.player;

    if (!this.chasing && player.x > this.triggerX * 32) {
      this.chasing = true;
    }

    if (this.chasing) {
      this.trail.push(this.clock, player.x, player.y);
      const sample = this.trail.sample(this.clock);
      if (sample) {
        this.setPosition(sample.x, sample.y);
        this.body.reset(sample.x, sample.y);
      }
      this.leaveGhost();
    }
  }

  onHitPlayer(): void {
    this.trail.clear();
    this.chasing = false;
    this.clock = 0;
  }

  private leaveGhost(): void {
    if (Math.random() > 0.2) return;
    const ghost = this.scene.add
      .image(this.x, this.y, TEX.tracer, 0)
      .setAlpha(0.35)
      .setTint(0xb794f6);
    this.ghosts.push(ghost);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 400,
      onComplete: () => {
        ghost.destroy();
        this.ghosts = this.ghosts.filter((g) => g !== ghost);
      },
    });
  }
}
