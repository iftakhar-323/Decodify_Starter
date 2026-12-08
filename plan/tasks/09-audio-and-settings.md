> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 9: Audio and settings

**Files:** Create `Settings.ts`, `Synth.ts`, `tests/unit/settings.test.ts`. Modify `main.ts`, `PauseScene.ts`, `GameState.ts`, `GameScene.ts`, `Player.ts`, `BootScene.ts`.

**Produces:** `settings.get(key)` and `settings.toggle(key)` for `'muted' | 'assist' | 'reducedMotion'`, stored at `decodify.settings.v1`, using the `StorageLike` pattern from `SaveManager`. `reducedMotion` defaults to the browser's `prefers-reduced-motion`.

- [ ] **Step 1: Settings tests:** defaults are false in Node; a toggle persists to a new instance; corrupt JSON gives defaults; null storage works.
- [ ] **Step 2: Synth.** Subscribe to `sfx` on the bus. Create the `AudioContext` on the first key or pointer press, never at boot. Every call is safe when audio is unavailable. Build all nine `SfxName` sounds from oscillators and short gain envelopes; raise coin pitch for coins taken within 600 ms of each other. Add a quiet 8-step bass and arpeggio loop, faster in `core`, at half volume when paused.
- [ ] **Step 3: Emit `sfx`** at: jump, coin, stomp, hurt and death, spring, hack success, hack failure, checkpoint, level complete.
- [ ] **Step 4: Controls.** `M` toggles mute in every scene. Pause gets three toggles: Sound, Assist (lives never decrease), Reduced motion (no shake, flash or hitstop). Rearrange the Pause buttons so nothing overlaps.
- [ ] **Step 5:** `npm run check && npm run test:e2e`, then commit `feat: synthesised audio and accessibility settings`.
