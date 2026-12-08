> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 5: Terminal, HUD and touch

**Files:** Create `TerminalScene.ts`. Modify `config/game.ts` (`SCENES.TERMINAL = 'Terminal'`), `main.ts`, `GameScene.ts`, `HudScene.ts`, `TouchControls.ts`.

```text
┌─ ROOT TERMINAL ─────────────────────────────── ESC close ─┐
│ > make the floor real_                                    │
│ [1 FREEZE] [2 BRIDGE] [3 OPEN] [4 FLOAT] [5 DISARM]       │
│ RAM ■■□     Type what you want, or press 1-5              │
└───────────────────────────────────────────────────────────┘
```

- [ ] **Step 1: Write failing e2e tests.**
  - Press `e`: Terminal is active, Game is paused, and the input's value is `''` (the opening `e` is not typed).
  - Type `rpm ` (with a space): Game has not restarted, Pause is not active, and the input holds `rpm `.
  - Type `build a floor`, press Enter: Terminal closes, Game resumes, `bridge` is active.
  - Type `build a fl`: the BRIDGE button is highlighted before Enter (`build` already matches).
  - Press `e` then `1`: `freeze` is active.
  - Hold `d`, press `e`, release `d`, press Esc: after 500 ms the player's `velocity.x` is 0.
  - Esc closes the terminal without opening Pause.
- [ ] **Step 2: Implement.**
  - `E` opens the terminal unless `dying` or `finished`. Pause Game, launch Terminal.
  - Use one real DOM `<input maxlength="80" autocomplete="off" aria-label="Hack command">`, positioned over the canvas and removed on scene `shutdown`.
  - On the input, call `stopPropagation()` for **keydown only**. Phaser and `InputManager` both listen on `window`, so this blocks game keys. **Let `keyup` through**, or held movement keys stick.
  - Call `preventDefault()` on the `E` keydown that opens it.
  - Keys `1`–`5` run a hack only when the input is empty. The buttons are clickable and tappable.
  - Enter emits `hack:submit`; keys and buttons emit `hack:op`. **Resume Game before emitting.** `HackController` listens to both.
  - **Live preview:** on every `input` event, run `parseCommand` and highlight the matching button, with its `HACK_INFO` help text below. With no match, show `ENTER: ask ROOT` if AI is configured (from Task 8), otherwise `Try one of these`. Players see what will happen before pressing Enter.
  - Reposition the input when Phaser's scale manager emits `resize`.
  - HUD: RAM pips beside the hearts and a shrinking bar with a label for each active hack, from `ram:changed` and the controller's `remaining()`.
  - Failure toasts: `ram` → `Not enough RAM. It refills every 4 seconds.`; `no-target` → `No gate in range.`; `unknown` → `ROOT did not understand. Try FREEZE, BRIDGE, OPEN, FLOAT or DISARM.`
  - Touch: add a `HACK` button above jump.
- [ ] **Step 3:** Run `npm run check && npm run test:e2e`. Commit `feat: hack terminal and RAM display`.

**First playable milestone: play it for five minutes before continuing.**
