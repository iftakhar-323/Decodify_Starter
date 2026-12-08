> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 2: Run state and checkpoints

**Files:** Modify `GameState.ts`, `GameScene.ts`, `LevelManager.ts`, `PauseScene.ts`, `textures.ts`, `content/index.ts`, `types.ts`. Create `src/entities/Checkpoint.ts`, `tests/unit/gameState.test.ts`.

**Produces on `gameState`:**

```ts
startRun(levelId: string): void      // lives 3, totals 0, then startLevel
startLevel(levelId: string): void    // snapshot entry totals; clear everything per-level
restartLevel(): void                 // back to the entry snapshot; clears checkpoint and consumed
respawn(): void                      // back to the checkpoint, or restartLevel() if none
setCheckpoint(x: number, y: number): void
consume(index: number): void
isConsumed(index: number): boolean
recordDeath(record: DeathRecord): void
checkpoint: Checkpoint | null
deathLog: DeathRecord[]; deaths: number; hacks: number; timeMs: number
```

`deaths`, `hacks`, `timeMs` and `deathLog` reset only in `startLevel`. They survive `R` and respawn, so restarting cannot clean up a grade.

- [ ] **Step 1: Write failing unit tests.**
  - Collect a coin, `restartLevel()` → `coins 0`, `score 0`, `levelCoins 0`.
  - Enter level 2 with 5 coins, collect 2, `restartLevel()` → `coins 5`.
  - `consume(3)`, `addCoin()`, `setCheckpoint(100, 200)`, `consume(4)`, `addCoin()`, `respawn()` → `coins 1`, `isConsumed(3)` true, `isConsumed(4)` false.
  - `respawn()` without a checkpoint behaves like `restartLevel()`.
  - `startLevel('1-2')` clears the checkpoint, consumed set and death log.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests fail.
- [ ] **Step 3: Implement the state, then wire it.**
  - `GameSceneData` becomes `{ levelId?: string; respawn?: boolean }`. In `create()`: if `gameState.currentLevelId !== def.id`, call `startLevel`; otherwise `data.respawn ? respawn() : restartLevel()`. Phaser keeps old scene data, so always pass `respawn` explicitly.
  - Spawn the player at `gameState.checkpoint` when it exists.
  - `LevelManager.spawnObjects`: skip indices where `isConsumed(i)` is true; call `object.setData('specIndex', i)` on every spawned object.
  - Coins and killed enemies call `consume(specIndex)`.
  - `killPlayer(cause: DeathCause)`: pass `'pit'`, `'spike'` or `'enemy'`. It records the death and restarts with `respawn: true`. Non-fatal enemy hits also call `recordDeath` but do not increment `deaths`.
  - A fatal enemy hit goes through the same `dying` path as `killPlayer`, without removing a second life. (C3)
  - Ignore `R` and pause while `dying` or `finished`. (B4)
  - Add `delta` to `gameState.timeMs` in `GameScene.update`.
  - `Checkpoint`: static body in a new `groups.checkpoints`; a small antenna that lights up. First touch calls `setCheckpoint`, emits `checkpoint` and `sfx`, and shows the toast `Checkpoint saved`. It also consumes its own index before taking the snapshot. A consumed checkpoint is the one exception to skipping: spawn it already lit.
- [ ] **Step 4: Add e2e tests.**
  - `R does not farm coins`: take the same coin 3 times with `R` between; the final HUD coin count is 0 after `R`.
  - `R during the final death does not revive`: after the third `killPlayer('pit')`, press `r`; Result becomes active.
- [ ] **Step 5:** Run `npm run check && npm run test:e2e`, then commit `feat: checkpoints and fair run accounting`.
