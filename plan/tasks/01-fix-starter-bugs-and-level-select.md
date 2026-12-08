> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 1: Fix starter bugs and Level Select

**Files:** Modify `LevelSelectScene.ts`, `BootScene.ts`, `Player.ts`, `GameScene.ts`, `HudScene.ts`, `PauseScene.ts`, `InputManager.ts`, `worlds.ts`. Create `tests/e2e/regressions.spec.ts`, `tests/unit/worlds.test.ts`.

**Produces:** `Player.isDropping(time: number): boolean`

- [ ] **Step 1: Write failing e2e tests.** Reuse the boot helper style from `smoke.spec.ts`.
  - `U then Right+Enter starts 1-2`: the Game scene's `levelDef.id` is `'1-2'`, and `LevelSelect.cards.length` equals the number of authored levels.
  - `Level Select stays correct after three visits`: Enter → Esc to Title, repeated 3 times; `cards.length` is unchanged.
  - `D then Z starts the second level after U`: `levelDef.id` is `'1-2'`.
  - `spring launches without holding jump`: place the player 40 px above the 1-1 spring with `body.reset`; the rise is greater than 200 px.
  - `Down drops through a one-way platform`: place the player on the 1-1 platform (tile 28, row 12), hold ArrowDown for 600 ms; `y` increases by more than 40.
- [ ] **Step 2:** Run `npx playwright test regressions`. Expected: all fail except possibly the three-visits navigation itself.
- [ ] **Step 3: Implement.**
  - `LevelSelectScene.create()`: first lines set `this.cards = []` and `this.selected = 0`. (B1)
  - Level Select keys: `A`/`D` navigate; `Z`, `W`, Up confirm. Title: `Z`, `W`, Up confirm. (C1)
  - Level Select layout: card height 130, world label at `y = 140 + row * 180`, card centre at label + 84. Keep width 230 and gap 34, which fits 3 cards per world. Reposition card text to fit. (C2)
  - `Player.springBounce()`: set `jumpCutDone = true`. (B2)
  - Drop-through: when `input.down` is held on the ground, set `dropUntil = time + 180`. Give the player/one-way collider a process callback returning `!player.isDropping(this.time.now)`. Solid ground must be unaffected. (B5)
  - HUD toast: keep the pending `TimerEvent` and remove it when a new toast starts. (C4)
  - Call `input.clearTransient()` on resume, and clear `jumpQueued` in `onBlur`. (C5)
  - `nextLevel` searches only `WORLDS.flatMap((w) => w.levels)`. Unit test: after `registerLevel({...id:'ai-1'})`, `nextLevel(lastAuthoredId)` is `undefined`. (C6)
- [ ] **Step 4:** Run `npm run check && npm run test:e2e`. Expected: all pass.
- [ ] **Step 5:** Commit `fix: level select, springs, drop-through and input bugs`.
