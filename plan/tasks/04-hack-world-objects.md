> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 4: Hack world objects

**Files:** Create `Gate.ts`, `Phantom.ts`, `RamChip.ts`, `HackController.ts`. Modify `GameScene.ts`, `Enemy.ts`, `Spikes.ts`, `textures.ts`, `content/index.ts`.

**Consumes:** `HackSystem`, `parseCommand`, `gameState.consume`.

**Produces:**

```ts
class HackController {
  constructor(scene: GameScene);
  readonly system: HackSystem;
  run(op: HackOp): HackResult;         // execute, apply to the world, emit events
  submit(text: string): void;          // parseCommand, then run; Task 8 adds AI
  update(deltaMs: number): void;
  get gravityScale(): number;          // 0.45 while float is active, else 1
  destroy(): void;                     // unsubscribe from the bus
}
Gate.open(): void;            Phantom.setSolid(on: boolean): void;
Spikes.setArmed(on: boolean): void;    Enemy.setFrozen(on: boolean): void;
Enemy.onStomp(): boolean;     // true = defeated. The default calls kill() and returns true.
```

- [ ] **Step 1: Groups.** Extend `WorldGroups` with static groups `gates`, `phantoms`, `chips`. Colliders: player and enemies against gates; player against phantoms with the Task 1 drop callback. Overlap: player with chips.
- [ ] **Step 2: Entities.**
  - Gate: visible beam of red light columns, body from map top to tile `y`. `open()` disables the body, plays a short dissolve and consumes its index so it stays open after a respawn.
  - Phantom: dashed outline at alpha 0.3 when off; filled cyan when on. Its body collides only from above (`checkCollision.down/left/right = false`), like existing one-way tiles. It flickers for the last 2000 ms. Refresh the static body after resizing.
  - Level loading converts `spec.x` to a tile-centre pixel, so the phantom's centre is `spec.x + (w - 1) * 16`.
  - RamChip: adds 1 RAM. If RAM is full, leave it in place. Do not consume its index, so it returns after a respawn.
  - Spikes: `setArmed(false)` disables the body and scales the sprite down.
  - Enemy: while frozen, `preUpdate` sets `velocity.x = 0`, applies a blue tint and skips `tick`. A frozen enemy does not hurt on side contact but can still be stomped.
- [ ] **Step 3: Controller and gravity.** Create a new controller in `GameScene.create()`, destroy it on shutdown and update it each frame. Every frame: `world.gravity.y = TUNING.gravity * hack.gravityScale`. Successful hacks increase `gameState.hacks`. Emit `hack:run`, `hack:failed`, `hack:ended` and `ram:changed` (including once at level start).
- [ ] **Step 4: Write `tests/e2e/hacks.spec.ts`.** Until Task 7 adds levels, create objects through the scene, or call `run()` on objects temporarily placed in 1-2. Assert:
  - `run('open')` next to a gate disables its body.
  - `run('open')` with no gate returns `no-target`, RAM 3.
  - `run('bridge')` lets the player stand on a phantom; after 8 s they fall.
  - `run('disarm')`: standing on spikes does not kill.
  - `run('float')`: `world.gravity.y` is 855.
- [ ] **Step 5:** Run `npm run check && npm run test:e2e`, then commit `feat: gates, phantom bridges, RAM chips and hack effects`.
