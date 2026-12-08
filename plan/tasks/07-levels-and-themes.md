> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 7: Levels and themes

**Files:** Create `src/levels/world2/{2-1,2-2,2-3}.json`. Modify `1-1.json`, `1-2.json`, `worlds.ts`, `theme.ts`, `types.ts`, `textures.ts`, `background.ts`, `LevelManager.ts`, `content/index.ts`.

- [ ] **Step 1:** Copy `plan/levels/*.json` to `src/levels/world2/`. They already pass the starter validator. Add `{ id: 2, name: 'Corrupted Kernel', levels: [...] }` to `WORLDS`.
- [ ] **Step 2: Edit 1-1**, so judges meet the mechanic in seconds:
  - Add `{ "type": "npc.root", "x": 5, "y": 14, "name": "ROOT", "lines": ["You are awake. Good. The game is broken.", "See the red firewall? Press E.", "Type OPEN, or just press 3."] }`.
  - Add `{ "type": "gate", "x": 17, "y": 14 }`.
  - Set the hint to `Move: A / D. Jump: Space. Hack the game: E.`
- [ ] **Step 3: Edit 1-2:** replace `npc.keeper` with `npc.root` and the lines `Springs do the work for you.`, `Down drops you through thin platforms.`, `Outlines up high? Try BRIDGE.` Add `{ "type": "phantom", "x": 40, "y": 12, "w": 4 }` and coins at x 40–43, y 11.
- [ ] **Step 4: Themes.** Give every theme its own tile colours, and create tile textures per theme (`tile-top-<theme>`, `tile-body-<theme>`). `LevelManager` picks them from `def.theme ?? 'meadow'`. (C7)

| Theme | sky | hillFar | hillNear | cloud | accent | tileTop | tileLight | tileBody |
|---|---|---|---|---|---|---|---|---|
| circuit | 0x071a1f | 0x0d2f36 | 0x13444c | 0x1f6f78 | 0x3df5d0 | #1fb89a | #3df5d0 | #12343b |
| core | 0x1a0710 | 0x360d1e | 0x4c1329 | 0x781f3a | 0xff4d6d | #d43a58 | #ff7a92 | #3a1220 |
| cave | keep | keep | keep | keep | keep | #6b5bb0 | #8f7bd8 | #2b2d46 |
| dusk | keep | keep | keep | keep | keep | #c9744a | #e38f5c | #4d3358 |
| meadow | keep | keep | keep | keep | keep | #4fae56 | #6fd272 | #7a5230 |

  For `circuit` and `core`, the background draws circuit lines and slow falling characters instead of hills and clouds.
- [ ] **Register `fragment` now** in `content/index.ts` (F1 describes it). If you skip F1, delete the `fragment` objects from the world 2 files, or the registry will log warnings.
- [ ] **Step 5: e2e test:** after `U`, start every level in `WORLDS`, wait 1 s, and assert there are no console errors or warnings containing `[registry]`.
- [ ] **Step 6: Human playtest (required).** Finish all five levels from 1-1 with no cheats and no AI. The maps are validated for structure and calculated for jump range, but nobody has played them yet. Adjust positions where something feels unfair.
- [ ] **Step 7:** Commit `feat: Corrupted Kernel world and themes`.
