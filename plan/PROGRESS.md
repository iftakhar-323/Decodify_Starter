# Progress

Work from top to bottom. Tick a box only after its checks pass and it is committed.
Task 11 must start 45 minutes before the deadline, even if earlier boxes are empty.

- [x] **Task 0** [Setup](tasks/00-setup.md)
- [x] **Task 1** [Fix starter bugs and Level Select](tasks/01-fix-starter-bugs-and-level-select.md)
- [x] **Task 2** [Run state and checkpoints](tasks/02-run-state-and-checkpoints.md)
- [x] **Task 3** [Hack core](tasks/03-hack-core.md)
- [x] **Task 4** [Hack world objects](tasks/04-hack-world-objects.md)
- [x] **Task 5** [Terminal, HUD and touch](tasks/05-terminal-hud-and-touch.md)
- [ ] **Task 6** [Original enemies](tasks/06-original-enemies.md)
- [ ] **Task 7** [Levels and themes](tasks/07-levels-and-themes.md)
- [ ] **F1** [Charm and secrets](tasks/F1-charm-and-secrets.md)
- [ ] **Task 8** [AI interpreter and adaptive hints](tasks/08-ai-interpreter-and-adaptive-hints.md)
- [ ] **Task 9** [Audio and settings](tasks/09-audio-and-settings.md)
- [ ] **Task 10** [Polish and identity](tasks/10-polish-and-identity.md)
- [ ] **F2** [Live patches and combos](tasks/F2-live-patches-and-combos.md) *(optional, only with spare time)*
- [ ] **F3** [ROOT's debrief](tasks/F3-root-s-debrief.md) *(optional, only with spare time)*
- [ ] **F4** [Glow and atmosphere](tasks/F4-glow-and-atmosphere.md) *(optional, only with spare time)*
- [ ] **Task 11** [Submission](tasks/11-submission.md)

## Notes

Record anything the next task needs to know: plan conflicts, changed names, known bugs.

- Task 1: InputManager no longer preventDefault on movement keys (Phaser ignores defaultPrevented events). Space still preventDefault. Spring maxVelocity Y raised to allow springVelocity. Drop-through uses processCallback + brief downward nudge.
