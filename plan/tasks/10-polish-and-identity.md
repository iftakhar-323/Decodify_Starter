> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 10: Polish and identity

**Files:** Modify `textures.ts`, `BootScene.ts`, `GameScene.ts`, `Player.ts`, `ResultScene.ts`, `LevelSelectScene.ts`, `SaveManager.ts`, `types.ts`. Create `src/utils/grade.ts`, `tests/unit/grade.test.ts`.

**Produces:** `gradeRun(r: { deaths: number; coins: number; totalCoins: number }): 'S' | 'A' | 'B' | 'C'`

| Grade | Rule, checked in order |
|---|---|
| S | 0 deaths and at least 90% of coins |
| A | at most 1 death and at least 60% of coins |
| B | at most 3 deaths |
| C | everything else |

- [ ] **Step 1:** Test each grade, each boundary, and `totalCoins: 0` (counts as 100%). Then implement.
- [ ] **Step 2: Result screen:** grade, time `m:ss.d`, deaths, hacks used, level coins out of total. Count `totalCoins` from the level's `coin` objects. After 2-3, show `SYSTEM RESTORED` and `ROOT: You were never the bug.`
- [ ] **Step 3: Save:** add optional `timeMs` to `BestEntry`, keeping the lowest. `version` stays 1, and existing save tests must pass unchanged. Show best time on the level cards.
- [ ] **Step 4: Art.** Redraw the hero as BIT: a cyan rounded square with a blinking cursor face and a short cable scarf. Keep the 8-frame 256×32 layout. Give ROOT a CRT-monitor head. Keep strong contrast between hero, hazards and background.
- [ ] **Step 5: Feel.** While jump is held and `|velocity.y| < 60` in the air, halve the hero's gravity with `body.setGravityY`, and reset it to 0 otherwise. Base it on the current world gravity so FLOAT still works. It gives a little more time to aim landings and adds only about half a tile of distance, so the maps still hold. Also add: landing squash, run dust, 60 ms hitstop on stomp, a cyan pulse from the player on hacks, a colour tint while a hack is active, faint CRT scanlines. Hitstop must use a real-time timer (`window.setTimeout`) and be cancelled on shutdown. All shake, flash and hitstop respect `reducedMotion`.
- [ ] **Step 6: Title:** keep `DECODIFY`, subtitle `hack the game from the inside`, short glitch effect. List `E hack` and `M mute` in the controls line. Replace `Workshop build 0.1`.
- [ ] **Step 7:** `npm run check && npm run test:e2e`, then commit `feat: visual identity, grades and game feel`.
