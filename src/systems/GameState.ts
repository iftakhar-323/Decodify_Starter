import { bus } from '@/core/EventBus';
import { settings } from '@/systems/Settings';
import type { Checkpoint, DeathRecord } from '@/types';

/**
 * Run state that must survive a scene restart: lives, coins, score,
 * checkpoints and fair restart accounting.
 */
class GameState {
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  currentLevelId = '';

  checkpoint: Checkpoint | null = null;
  deathLog: DeathRecord[] = [];
  deaths = 0;
  hacks = 0;
  timeMs = 0;

  private entryCoins = 0;
  private entryScore = 0;
  private consumed = new Set<number>();

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.startLevel(levelId);
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string): void {
    this.currentLevelId = levelId;
    this.entryCoins = this.coins;
    this.entryScore = this.score;
    this.levelCoins = 0;
    this.checkpoint = null;
    this.consumed.clear();
    this.deathLog = [];
    this.deaths = 0;
    this.hacks = 0;
    this.timeMs = 0;
  }

  /** Back to the entry snapshot; clears checkpoint and consumed. */
  restartLevel(): void {
    this.coins = this.entryCoins;
    this.score = this.entryScore;
    this.levelCoins = 0;
    this.checkpoint = null;
    this.consumed.clear();
    bus.emit('coins:changed', { coins: this.coins });
    bus.emit('score:changed', { score: this.score });
  }

  /** Back to the checkpoint, or restartLevel() if none. */
  respawn(): void {
    if (!this.checkpoint) {
      this.restartLevel();
      return;
    }
    this.coins = this.checkpoint.coins;
    this.score = this.checkpoint.score;
    this.levelCoins = this.checkpoint.levelCoins;
    this.consumed = new Set(this.checkpoint.consumed);
    bus.emit('coins:changed', { coins: this.coins });
    bus.emit('score:changed', { score: this.score });
  }

  setCheckpoint(x: number, y: number): void {
    this.checkpoint = {
      x,
      y,
      coins: this.coins,
      score: this.score,
      levelCoins: this.levelCoins,
      consumed: [...this.consumed],
    };
  }

  consume(index: number): void {
    this.consumed.add(index);
  }

  isConsumed(index: number): boolean {
    return this.consumed.has(index);
  }

  recordDeath(record: DeathRecord): void {
    this.deathLog.push(record);
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    if (settings.get('assist')) {
      bus.emit('lives:changed', { lives: this.lives });
      return true;
    }
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.currentLevelId = '';
    this.checkpoint = null;
    this.consumed.clear();
    this.deathLog = [];
    this.deaths = 0;
    this.hacks = 0;
    this.timeMs = 0;
    this.entryCoins = 0;
    this.entryScore = 0;
  }
}

export const gameState = new GameState();
