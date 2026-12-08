import { beforeEach, describe, expect, it } from 'vitest';
import { gameState } from '@/systems/GameState';

describe('gameState run accounting', () => {
  beforeEach(() => {
    gameState.reset();
    gameState.startRun('1-1');
  });

  it('restartLevel clears coins collected in the level', () => {
    gameState.addCoin();
    gameState.restartLevel();
    expect(gameState.coins).toBe(0);
    expect(gameState.score).toBe(0);
    expect(gameState.levelCoins).toBe(0);
  });

  it('restartLevel restores entry totals when entering mid-run', () => {
    gameState.coins = 5;
    gameState.score = 50;
    gameState.startLevel('1-2');
    gameState.addCoin();
    gameState.addCoin();
    gameState.restartLevel();
    expect(gameState.coins).toBe(5);
  });

  it('respawn restores checkpoint snapshot and consumed set', () => {
    gameState.consume(3);
    gameState.addCoin();
    gameState.setCheckpoint(100, 200);
    gameState.consume(4);
    gameState.addCoin();
    gameState.respawn();
    expect(gameState.coins).toBe(1);
    expect(gameState.isConsumed(3)).toBe(true);
    expect(gameState.isConsumed(4)).toBe(false);
  });

  it('respawn without a checkpoint behaves like restartLevel', () => {
    gameState.addCoin();
    gameState.respawn();
    expect(gameState.coins).toBe(0);
    expect(gameState.checkpoint).toBeNull();
  });

  it('startLevel clears checkpoint, consumed and death log', () => {
    gameState.consume(1);
    gameState.setCheckpoint(10, 20);
    gameState.recordDeath({ cause: 'pit', tileX: 3 });
    gameState.startLevel('1-2');
    expect(gameState.checkpoint).toBeNull();
    expect(gameState.isConsumed(1)).toBe(false);
    expect(gameState.deathLog).toEqual([]);
    expect(gameState.deaths).toBe(0);
  });

  it('15 coins restore one lost heart, and respawning cannot farm it', () => {
    gameState.loseLife();
    gameState.setCheckpoint(0, 0);
    for (let i = 0; i < 15; i++) gameState.addCoin();
    expect(gameState.lives).toBe(3);

    gameState.loseLife();
    gameState.respawn();
    for (let i = 0; i < 15; i++) gameState.addCoin();
    expect(gameState.lives).toBe(2);
  });

  it('keeps the heart for later when health is full', () => {
    for (let i = 0; i < 15; i++) gameState.addCoin();
    expect(gameState.lives).toBe(3);
    gameState.loseLife();
    gameState.addCoin();
    expect(gameState.lives).toBe(3);
  });
});
