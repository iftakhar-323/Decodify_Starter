import Phaser from 'phaser';
import { bus } from '@/core/EventBus';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import { settings } from '@/systems/Settings';
import { TUNING } from '@/config/physics';
import { skinAt } from '@/content/skins';
import { save } from '@/systems/SaveManager';
import { input } from '@/systems/InputManager';
import { fitBody } from '@/utils/fitBody';
import { approach } from '@/utils/math';
import type { PlayerSpec } from '@/content/player';

export const PLAYER_ANIM = {
  idle: 'player-idle',
  run: 'player-run',
  jump: 'player-jump',
  fall: 'player-fall',
  hurt: 'player-hurt',
} as const;

/**
 * The reference character controller.
 *
 * The feel comes from four things working together:
 *   1. acceleration toward a target speed (not instant velocity)
 *   2. a variable-height jump (release early to cut the jump)
 *   3. coyote time (jump shortly after leaving a ledge)
 *   4. a jump buffer (press slightly before landing)
 *
 * All numbers live in src/config/physics.ts and are live-editable with `~`.
 *
 * Want your own hero? Subclass this in src/content/player.ts and override
 * `update()` — see docs/EXTENDING.md.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly spec: PlayerSpec;
  dead = false;

  private coyote = 0;
  private buffer = 0;
  private jumpCutDone = true;
  private invulnUntil = 0;
  private facing = 1;
  private dropUntil = 0;
  private wasOnGround = true;
  private dustAcc = 0;
  private hackTint = false;

  constructor(scene: Phaser.Scene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec.texture, spec.anims.idle[0] ?? 0);
    this.spec = spec;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.player);
    this.body.setSize(spec.body.width, spec.body.height);
    this.body.setOffset(spec.body.offsetX, spec.body.offsetY);
    this.body.setCollideWorldBounds(true);
    this.play(PLAYER_ANIM.idle);
  }

  /** Facing direction: 1 = right, -1 = left. */
  get direction(): number {
    return this.facing;
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnUntil;
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const dt = Math.min(delta, 40) / 1000;
    const onGround = this.body.blocked.down;
    const worldG = this.scene.physics.world.gravity.y;

    if (!onGround && input.jumpHeld && Math.abs(this.body.velocity.y) < 60) {
      this.body.setGravityY(-worldG * 0.5);
    } else {
      this.body.setGravityY(0);
    }

    if (onGround && !this.wasOnGround) {
      this.landSquash();
    }
    this.wasOnGround = onGround;
    this.applyVisual();

    // Terminal velocity is enforced here so the tuning panel can change it.
    // Y max must allow spring launches (springVelocity can exceed maxFall).
    this.body.setMaxVelocity(TUNING.maxRun * 2.2, Math.max(TUNING.maxFall, TUNING.springVelocity));

    // --- coyote time + jump buffer -------------------------------------
    this.coyote = onGround ? TUNING.coyoteMs : Math.max(0, this.coyote - delta);
    if (input.consumeJump()) this.buffer = TUNING.jumpBufferMs;
    else this.buffer = Math.max(0, this.buffer - delta);

    if ((onGround || this.isDropping(time)) && input.down) {
      this.dropUntil = time + 220;
      if (this.body.velocity.y < 60) this.body.setVelocityY(120);
    }

    // --- horizontal movement -------------------------------------------
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const target = dir * TUNING.maxRun * this.speedScale;
    const accel = onGround ? (dir !== 0 ? TUNING.runAccel : TUNING.runDecel) : TUNING.airAccel;
    this.body.setVelocityX(approach(this.body.velocity.x, target, accel * dt));

    if (dir !== 0) {
      this.facing = dir;
      this.setFlipX(dir < 0);
    }

    // --- jump ------------------------------------------------------------
    // A grounded jump wins. If there is no coyote time left, the subclass gets
    // a chance to spend the press on an air jump instead.
    if (this.buffer > 0) {
      if (this.coyote > 0) {
        this.body.setVelocityY(-TUNING.jumpVelocity);
        bus.emit('sfx', { name: 'jump' });
        this.buffer = 0;
        this.coyote = 0;
        this.jumpCutDone = false;
      } else if (this.tryAirJump()) {
        bus.emit('sfx', { name: 'jump' });
        this.buffer = 0;
        this.jumpCutDone = false;
      }
    }

    // Release early => shorter hop. Only cut once per jump.
    if (!input.jumpHeld && !this.jumpCutDone && this.body.velocity.y < 0) {
      this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCut);
      this.jumpCutDone = true;
    }

    // --- animation -------------------------------------------------------
    const vx = Math.abs(this.body.velocity.x);
    if (!onGround) {
      this.play(this.body.velocity.y < 0 ? PLAYER_ANIM.jump : PLAYER_ANIM.fall, true);
    } else if (vx > 18) {
      this.play(PLAYER_ANIM.run, true);
      this.spawnRunDust(delta);
    } else {
      this.play(PLAYER_ANIM.idle, true);
    }

    // --- invulnerability blink -------------------------------------------
    this.setAlpha(this.isInvulnerable(time) ? 0.45 + 0.25 * Math.sin(time / 55) : 1);
  }

  /** A stomp bounce. Refills the jump so chaining feels good. */
  bounce(strength = TUNING.stompBounce): void {
    this.body.setVelocityY(-strength);
    this.jumpCutDone = true;
  }

  /**
   * Extension hook for extra air jumps.
   *
   * The default does nothing. Override it in a `Player` subclass, apply your
   * own upward velocity, and return `true` when you have handled the press.
   * See docs/CHALLENGES.md, challenge 8.
   */
  protected tryAirJump(): boolean {
    return false;
  }

  springBounce(): void {
    this.body.setVelocityY(-TUNING.springVelocity);
    this.jumpCutDone = true;
  }

  isDropping(time: number): boolean {
    return time < this.dropUntil;
  }

  /**
   * Take a hit. Returns false when still invulnerable (nothing happened).
   */
  hurt(fromX: number, time: number): boolean {
    if (this.dead || this.isInvulnerable(time)) return false;

    this.invulnUntil = time + TUNING.invulnMs;
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(away * TUNING.knockbackX, -TUNING.knockbackY);
    this.play(PLAYER_ANIM.hurt, true);

    if (!settings.get('reducedMotion')) {
      this.setTint(0xff8a8a);
      this.scene.time.delayedCall(150, () => this.syncHackTint(this.hackTint));
    }
    return true;
  }

  /** Colour of the chosen skin. White leaves the sprite unchanged. */
  private readonly skinTint = skinAt(save.skin, save.totalCoins).tint;

  syncHackTint(active: boolean): void {
    this.hackTint = active;
    if (this.dead) return;
    if (active) this.setTint(0x88eeff);
    else this.setTint(this.skinTint);
  }

  /** Run speed multiplier from the hero.fast patch. */
  speedScale = 1;
  /** Drawn size only. The hitbox never changes; see fitBody. */
  private visual = { size: 1, x: 1, y: 1 };
  private squash?: Phaser.Tweens.Tween;

  setGiant(on: boolean): void {
    this.scene.tweens.add({
      targets: this.visual,
      size: on ? 1.6 : 1,
      duration: settings.get('reducedMotion') ? 0 : 220,
      ease: 'Back.easeOut',
    });
  }

  private applyVisual(): void {
    const { size, x, y } = this.visual;
    if (this.scaleX === size * x && this.scaleY === size * y) return;
    fitBody(this, this.spec.body, size * x, size * y);
  }

  private landSquash(): void {
    if (settings.get('reducedMotion')) return;
    // Restart from the true size, or a quick second landing keeps the squash.
    this.squash?.stop();
    this.visual.x = 1;
    this.visual.y = 1;
    this.squash = this.scene.tweens.add({
      targets: this.visual,
      y: 0.78,
      x: 1.14,
      duration: 70,
      yoyo: true,
    });
  }

  private spawnRunDust(delta: number): void {
    if (settings.get('reducedMotion')) return;
    this.dustAcc += delta;
    if (this.dustAcc < 90) return;
    this.dustAcc = 0;
    const emitter = this.scene.add.particles(this.x, this.y + 14, TEX.particle, {
      speed: { min: 10, max: 40 },
      angle: { min: 200, max: 340 },
      lifespan: 200,
      scale: { start: 0.5, end: 0 },
      alpha: { start: 0.4, end: 0 },
      tint: 0xc9d6e8,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects - 1);
    emitter.explode(2);
    this.scene.time.delayedCall(260, () => emitter.destroy());
  }

  /** Death animation. The scene decides when to restart. */
  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, -260);
    this.body.setAllowGravity(true);
    this.play(PLAYER_ANIM.hurt, true);
    this.setTint(0xff6b6b);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y - 48,
      duration: 550,
      delay: 120,
    });
  }
}
