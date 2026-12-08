> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# F4: Glow and atmosphere (10 min)

- [ ] Use Phaser's built-in effects: `preFX.addGlow` on the hero, goal, gates, fragments and active phantoms, and a soft `cameras.main.postFX.addVignette` in `circuit` and `core`.
- [ ] These work **only in WebGL**. Guard with `this.renderer.type === Phaser.WEBGL`, and use optional chaining on `preFX`. The game must look fine without them.
- [ ] No glow on coins or tiles; there are too many. If the game drops below 55 FPS on your laptop, remove the vignette first.
- [ ] Level intro: a two-line typed card, `> load 2-1 "Open Port"` then `> ok`, for 900 ms. It must not block input.
- [ ] Commit `feat: glow and level intro`.
