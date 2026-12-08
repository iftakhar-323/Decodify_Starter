# Decodify

*You are BIT, a stray process inside a broken game. You cannot fix it by jumping. Press E and hack it.*

## Judge quick start

```bash
npm install
npm run dev
```

1. Press **Enter** twice to reach Level 1-1.
2. Walk right, talk to ROOT, press **E**, type `open` (or press **3**).
3. On Level Select, **U** unlocks every level.

No `.env.local` needed. The full game plays offline.

## What we added

- **Five levels** across Meadow World and Corrupted Kernel (circuit / cave / core themes).
- **Hack terminal** (`E`): FREEZE, BRIDGE, OPEN, FLOAT, DISARM with RAM cost and regen.
- **World objects:** gates, phantom bridges, RAM chips, checkpoints, source fragments.
- **Original enemies:** Leak (swells) and Tracer (replays your path).
- **Fair run state:** checkpoints, no coin farming on `R`, death accounting for grades.
- **Accessibility:** mute (`M`), Assist (lives), reduced motion; synthesised SFX/music.
- **Optional AI:** free-text → one of five ops + a ROOT line; offline parser always works.

## Starter bugs we fixed

- **B1** Level Select `U` duplicated cards → clear cards on create; layout fits two worlds.
- **B2** Springs cut by jump release → `jumpCutDone` on spring bounce; maxVelocity allows spring power.
- **B3/B4** Coin farming and `R` during death → restart snapshots + ignore `R` while dying.
- **B5** Down/S drop-through → timed drop + one-way process callback.
- **C1–C7** Extra confirm keys, toast timers, pause jump leak, `nextLevel` vs runtime levels, per-theme tiles.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or arrows |
| Jump | `Space`, `W`, `Z`, Up |
| Duck / drop-through | `S` / Down |
| Open hack terminal | `E` |
| Quick hacks | `1`–`5` (in terminal, empty input) |
| Mute | `M` |
| Pause | `Esc` / `P` |
| Restart level | `R` |
| Unlock all (Level Select) | `U` |

Touch: on-screen pad + **HACK** button.

## AI (optional)

- **Model decides:** which of the five hacks you meant, plus a short ROOT line.
- **Game guarantees:** cost, range, duration, and that every hack works with the local parser when AI is off or fails.
- **Setup:** see `.env.example`. Prefer server-side `AI_API_KEY` with `VITE_AI_BASE_URL=/llm/v1`. Never put keys in `src/`.
- **Offline:** title shows `AI: offline mode (all hacks work)`. Unknown free text shows a help toast; keyed hacks still run.

## Credits

All art and audio are generated in code (canvas textures + WebAudio synth). No external asset packs.

Built with Phaser 3.90, TypeScript, Vite, Vitest, and Playwright. AI coding tools used: Cursor (Composer).

## Scripts

```bash
npm run check      # identity, validate, typecheck, unit tests, build
npm run test:e2e   # Playwright Chromium
npm run dev
```
