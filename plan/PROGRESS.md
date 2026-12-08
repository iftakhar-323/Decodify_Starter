# Progress

Work from top to bottom. Tick a box only after its checks pass and it is committed.
Task 11 must start 45 minutes before the deadline, even if earlier boxes are empty.

- [x] **Task 0** [Setup](tasks/00-setup.md)
- [x] **Task 1** [Fix starter bugs and Level Select](tasks/01-fix-starter-bugs-and-level-select.md)
- [x] **Task 2** [Run state and checkpoints](tasks/02-run-state-and-checkpoints.md)
- [x] **Task 3** [Hack core](tasks/03-hack-core.md)
- [x] **Task 4** [Hack world objects](tasks/04-hack-world-objects.md)
- [x] **Task 5** [Terminal, HUD and touch](tasks/05-terminal-hud-and-touch.md)
- [x] **Task 6** [Original enemies](tasks/06-original-enemies.md)
- [x] **Task 7** [Levels and themes](tasks/07-levels-and-themes.md)
- [x] **F1** [Charm and secrets](tasks/F1-charm-and-secrets.md)
- [x] **Task 8** [AI interpreter and adaptive hints](tasks/08-ai-interpreter-and-adaptive-hints.md)
- [x] **Task 9** [Audio and settings](tasks/09-audio-and-settings.md)
- [x] **Task 10** [Polish and identity](tasks/10-polish-and-identity.md)
- [x] **F2** [Live patches and combos](tasks/F2-live-patches-and-combos.md)
- [x] **F3** [ROOT's debrief](tasks/F3-root-s-debrief.md)
- [x] **F4** [Glow and atmosphere](tasks/F4-glow-and-atmosphere.md)
- [x] **Task 11** [Submission](tasks/11-submission.md) — README + video script; deploy/record left to human

## Notes

Record anything the next task needs to know: plan conflicts, changed names, known bugs.

- Task 1: InputManager no longer preventDefault on movement keys (Phaser ignores defaultPrevented events). Space still preventDefault. Spring maxVelocity Y raised to allow springVelocity. Drop-through uses processCallback + brief downward nudge.
- Task 7/F1: World 2 levels + themes + fragments/secrets landed across Task 6–10 commits. Gate uses Rectangle (Container broke Arcade getTopLeft). Level select card count e2e expects 5.
- Needs human playtest: finish all five levels from 1-1; AI free-text with/without gateway; audio/mute; fragment hunt.
- F2: steps are plain strings (`'freeze'`, `'hero.big'`), not `{ kind }` objects. Patches scale the drawing only; `src/utils/fitBody.ts` keeps the hitbox fixed.
- F4: glow, vignette and skyline are pre-drawn textures instead of shader effects, because the shaders cost about a third of the frame rate on a software renderer.
- A bot finished all five levels with normal RAM. Live AI was tested through the dev proxy. Still needs a human: how it feels to play, and how the audio sounds.
- UI upgrade (branch `ui-upgrade`): shared `src/ui/theme.ts` and `src/ui/Menu.ts`, new terminal, HUD, title, network level select, result, settings and controls screens. `Button.ts` is gone.
- Game speed wraps `sys.step` of the Game scene, so `scene.time.now` runs on game time there, not wall time.
- The gamepad is translated into key events in `src/systems/Gamepad.ts`. Tested with a simulated pad only; needs a real one.
- The first walker in 1-1 moved from tile 12 to tile 60, so nobody is attacked while reading ROOT's first lines.
