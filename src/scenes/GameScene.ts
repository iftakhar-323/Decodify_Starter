import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { synth } from '@/audio/Synth';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { Checkpoint } from '@/entities/Checkpoint';
import type { RamChip } from '@/entities/RamChip';
import type { Tracer } from '@/entities/enemies/Tracer';
import { aiHint } from '@/ai/interpret';
import { pickHint } from '@/hack/hints';
import { HackController } from '@/hack/HackController';
import type { DeathCause, LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  gates: Phaser.Physics.Arcade.StaticGroup;
  phantoms: Phaser.Physics.Arcade.StaticGroup;
  chips: Phaser.Physics.Arcade.StaticGroup;
  tracers: Phaser.Physics.Arcade.Group;
  fragments: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
  respawn?: boolean;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  private static adaptiveHintsShown = new Set<string>();

  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private finished = false;
  private dying = false;
  private tuning?: TuningPanel;
  hack!: HackController;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    synth.setTheme(def.theme);
    this.finished = false;
    this.dying = false;
    this.platformPrev.clear();

    if (gameState.currentLevelId !== def.id) {
      gameState.startLevel(def.id);
    } else if (data.respawn) {
      gameState.respawn();
    } else {
      gameState.restartLevel();
    }
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      checkpoints: this.physics.add.staticGroup(),
      gates: this.physics.add.staticGroup(),
      phantoms: this.physics.add.staticGroup(),
      chips: this.physics.add.staticGroup(),
      tracers: this.physics.add.group({ allowGravity: false }),
      fragments: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();

    const checkpoint = gameState.checkpoint;
    const spawn = checkpoint
      ? { x: checkpoint.x, y: checkpoint.y }
      : this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    this.hack = new HackController(this);

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();

    if (data.respawn) {
      this.scheduleAdaptiveHint();
    }

    this.events.once('shutdown', () => {
      this.hack?.destroy();
      this.scene.stop(SCENES.TERMINAL);
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity, scaled by FLOAT.
    this.physics.world.gravity.y = TUNING.gravity * (this.hack?.gravityScale ?? 1);

    if (this.finished || this.dying) return;

    gameState.timeMs += delta;
    this.hack?.update(delta);
    this.hack?.tickPhantoms(time);
    this.player.update(time, delta);
    this.carryRiders();

    if (this.player.y > this.level.heightPx + 120) this.killPlayer('pit');
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(
      this.player,
      this.level.oneways,
      undefined,
      (_player, _platform) => !this.player.isDropping(this.time.now),
      this,
    );
    this.physics.add.collider(
      this.player,
      this.groups.phantoms,
      undefined,
      (_player, _platform) => !this.player.isDropping(this.time.now),
      this,
    );
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.gates);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.tracers, (_p, object) => {
      this.handleTracer(object as Tracer);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer('spike');
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      (object as Checkpoint).activate();
    });

    this.physics.add.overlap(this.player, this.groups.chips, (_p, object) => {
      this.hack.tryCollectChip(object as RamChip);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (this.finished || this.dying) return;
      this.scene.restart({ levelId: this.levelDef.id, respawn: false });
    });
    this.input.keyboard?.on('keydown-E', (event: KeyboardEvent) => {
      event.preventDefault();
      this.openTerminal();
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  openTerminal(): void {
    if (this.finished || this.dying) return;
    if (this.scene.isPaused() || this.scene.isActive(SCENES.TERMINAL)) return;
    this.scene.pause();
    this.scene.launch(SCENES.TERMINAL);
    this.scene.bringToTop(SCENES.TERMINAL);
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    const index = coin.getData('specIndex') as number | undefined;
    if (typeof index === 'number') gameState.consume(index);
    gameState.addCoin();
    bus.emit('sfx', { name: 'coin' });
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleTracer(tracer: Tracer): void {
    if (this.dying || this.finished || tracer.isFrozen) return;
    if (!this.player.hurt(tracer.x, this.time.now)) return;
    tracer.onHitPlayer();
    this.burst(this.player.x, this.player.y, 0xb794f6, 5);
    const tileX = Math.floor(this.player.x / GAME.TILE_SIZE);
    gameState.recordDeath({ cause: 'enemy', tileX });
    const alive = gameState.loseLife();
    if (!alive) {
      gameState.deaths += 1;
      this.beginFatalDeath('enemy', false);
    }
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive || this.dying || this.finished) return;

    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      const defeated = enemy.onStomp();
      player.bounce();
      if (!defeated) {
        this.burst(enemy.x, enemy.y, 0xc084fc, 4);
        return;
      }
      const index = enemy.getData('specIndex') as number | undefined;
      if (typeof index === 'number') gameState.consume(index);
      gameState.addScore(enemy.points);
      bus.emit('sfx', { name: 'stomp' });
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (enemy.isFrozen) return;

    if (!player.hurt(enemy.x, this.time.now)) return;
    this.burst(player.x, player.y, 0xff6b6b, 5);
    const tileX = Math.floor(player.x / GAME.TILE_SIZE);
    gameState.recordDeath({ cause: 'enemy', tileX });

    const alive = gameState.loseLife();
    if (!alive) {
      gameState.deaths += 1;
      this.beginFatalDeath('enemy', false);
    }
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    bus.emit('sfx', { name: 'spring' });
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(cause: DeathCause): void {
    if (this.dying || this.finished) return;
    const tileX = Math.floor(this.player.x / GAME.TILE_SIZE);
    gameState.recordDeath({ cause, tileX });
    gameState.deaths += 1;

    const alive = gameState.loseLife();
    this.beginFatalDeath(cause, alive);
  }

  /** Shared dying path so a fatal enemy hit cannot reach the goal (C3). */
  private beginFatalDeath(_cause: DeathCause, alive = false): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    bus.emit('sfx', { name: 'hurt' });
    this.player.kill();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id, respawn: true });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('sfx', { name: 'win' });
    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    if (this.scene.isActive(SCENES.TERMINAL)) return;
    synth.setPaused(true);
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private scheduleAdaptiveHint(): void {
    const levelId = this.levelDef.id;
    if (GameScene.adaptiveHintsShown.has(levelId)) return;

    const authored = pickHint(gameState.deathLog, this.levelDef.objects ?? []);
    if (!authored) return;

    GameScene.adaptiveHintsShown.add(levelId);
    this.time.delayedCall(900, () => {
      void aiHint(authored, this.levelDef.name).then((line) => {
        bus.emit('toast', { text: `ROOT: ${line ?? authored}` });
      });
    });
  }

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
