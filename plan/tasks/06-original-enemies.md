> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 6: Original enemies

**Files:** Create `Leak.ts`, `Tracer.ts`, `src/utils/trail.ts`, `tests/unit/trail.test.ts`. Modify `GameScene.ts`, `textures.ts`, `animations.ts`, `content/index.ts`.

**Produces:**

```ts
// trail.ts: no Phaser
export class Trail {
  constructor(delayMs: number);
  push(timeMs: number, x: number, y: number): void;
  sample(timeMs: number): { x: number; y: number } | null;  // position delayMs ago; null if too early
  clear(): void;
}
```

- [ ] **Step 1: Trail tests.** With a 1500 ms delay: push `(0, 0, 0)` and `(1000, 100, 0)`; `sample(1499)` → null; `sample(1500)` → `{x:0,y:0}`; `sample(2500)` → `{x:100,y:0}`; after `clear()` → null. Old points are dropped, so the array stays bounded. `sample` returns the latest point at or before `timeMs - delayMs`.
- [ ] **Step 2: Leak** (extends `Enemy`, joins `groups.enemies`). Patrols like Walker at speed 40. Scale grows linearly from 1 to 2 over 6000 ms, then stays. When the scale changes, move `y` up by half the added height so it never sinks into the floor. `onStomp()`: at scale ≥ 1.5, reset to 1 and return `false` (player bounces, no score); otherwise kill, 150 points. Freezing resets scale to 1. Pulse the colour from scale 1.5 so the rule is visible.
- [ ] **Step 3: Tracer** (sprite in its own `groups.tracers`, **not** `groups.enemies`, or wall colliders will block it). No gravity. Idle until `player.x > triggerX * 32`, then records the player and moves to `trail.sample(now)`. Use accumulated scene delta as its clock, so pausing is safe. While frozen, its clock and recording stop and it is harmless. On contact it hurts the player like an enemy, then clears its trail. It cannot be stomped. Give it a ghostly, glitchy copy of the hero's shape and a fading trail.
- [ ] **Step 4:** `npm run check`, then commit `feat: Leak and Tracer enemies`.
