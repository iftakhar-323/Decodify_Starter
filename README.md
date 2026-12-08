# Decodify

*You are BIT, a stray process inside a broken game. You cannot fix it by jumping. Press E and hack it.*

![Typing a two-step program: the terminal shows the plan, the cost and the targets](docs/media/terminal.png)

![Giant BIT after running it](docs/media/giant-bit.png)

![Level select is the broken computer's network](docs/media/network.png)

![The Tracer chase in Root Access](docs/media/root-access.png)

## Judge quick start

```bash
npm install
npm run dev
```

1. Press **Enter** twice to reach Level 1-1.
2. Walk right, talk to ROOT, press **E**, type `open` (or press **3**).
3. Press **E** again and type a sentence: `make me giant`, or `slow the enemies and let me fly`.
4. On Level Select, **U** unlocks every level. Try 2-3 for the Tracer chase.

No `.env.local` needed. The full game plays offline.

## What we added

- **Five levels** across Meadow World and Corrupted Kernel (circuit / cave / core themes).
- **Hack terminal** (`E`): FREEZE, BRIDGE, OPEN, FLOAT, DISARM with RAM cost and regen. It shows the plan, the cost and gold frames around the targets before you press Enter. `Tab` completes, `Up` recalls.
- **Made for first-time players:** level 1-1 lists three commands, not ten. Each level adds its own, and a prompt appears at the first obstacle that needs one.
- **Reasons to replay:** 15 coins restore a lost heart, stomps in one jump build a combo, coins unlock colours for BIT, and the result screen says exactly what the next grade needs.
- **Live patches:** `make me giant`, `make me fast`, `slow the enemies`, or risk `make enemies giant` (3x points) and `make enemies fast` (2x points).
- **Two-step programs:** join two commands with `and` or `then`. If a program cannot finish, nothing runs and no RAM is spent.
- **World objects:** gates, phantom bridges, RAM chips, checkpoints, source fragments.
- **Original enemies:** Leak (swells) and Tracer (replays your path).
- **Fair run state:** checkpoints, no coin farming on `R`, death accounting for grades.
- **Settings for everyone:** music and effects volume, game speed (60 to 100%), endless hearts, no damage, fast RAM, text size, reduced motion and key rebinding. Every menu works with keyboard, gamepad, mouse and touch.
- **Optional AI:** free text becomes a checked program of one or two steps plus a ROOT line. ROOT also comments on each finished run. The offline brain always works.

## Starter bugs we fixed

- **B1** Level Select `U` duplicated cards → clear cards on create; layout fits two worlds.
- **B2** Springs cut by jump release → `jumpCutDone` on spring bounce; maxVelocity allows spring power.
- **B3/B4** Coin farming and `R` during death → restart snapshots + ignore `R` while dying.
- **B5** Down/S drop-through → timed drop + one-way process callback.
- **C1–C7** Extra confirm keys, toast timers, pause jump leak, `nextLevel` vs runtime levels, per-theme tiles.
- **Map edges:** the goal could be jumped over and the hero could fall off either end of a level. The goal trigger now reaches the top of the map, and both ends have walls.
- **Menus:** `Space` now works on Title and Level Select, quick key presses on a slow frame no longer count twice, and the canvas is centred on wide windows.
- **Wall seams:** solid tiles are merged vertically, so tall walls can be climbed while holding toward them.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or arrows |
| Jump | `Space`, `W`, `Z`, Up |
| Duck / drop-through | `S` / Down |
| Open hack terminal | `E` |
| Complete / last command | `Tab` / Up (in terminal) |
| Quick hacks | `1`–`5` (in terminal, empty input) |
| Mute | `M` |
| Pause | `Esc` / `P` |
| Restart level | `R` |
| Unlock all (Level Select) | `U` |
| Change BIT's colour (Level Select) | `C` |

Move, jump, drop and hack keys can be changed in Settings > Controls.

Touch: on-screen pad with drop and **HACK** buttons. Gamepad: A jump / confirm, X hack, B back, Start pause.

## AI (optional)

- **Model decides:** which steps you meant (5 hacks, 5 patches, at most 2 steps), plus a short ROOT line.
- **Guard:** replies must match a strict shape. Unknown steps, long lines or a third step are rejected, so the model cannot invent powers.
- **Game guarantees:** cost, range, duration, and that every hack works with the local brain when AI is off or fails.
- **Setup:** see `.env.example`. Prefer server-side `AI_API_KEY` with `VITE_AI_BASE_URL=/llm/v1`. Never put keys in `src/`. Both OpenAI-style (`/chat/completions`) and Anthropic-style (`/messages`, set `VITE_AI_FORMAT=anthropic`) gateways work.
- **Where it runs:** the key lives in the Vite dev server's proxy, so live AI works with `npm run dev`. A static build plays in offline mode unless you host your own proxy.
- **Offline, in three steps:** the exact parser reads commands instantly. If that fails, a small word scorer (`src/hack/guess.ts`) uses the sentence and what is near BIT, so `those monsters scare me` still freezes them. If that fails too, ROOT names a hack that fits the nearest obstacle. A slow or broken AI server falls back the same way.

## Credits

All art and audio are generated in code (canvas textures + WebAudio synth). No external asset packs.

Built with Phaser 3.90, TypeScript, Vite, Vitest, and Playwright. AI coding tools used: Cursor (Composer) and Claude Code.

## Scripts

```bash
npm run check      # identity, validate, typecheck, unit tests, build
npm run test:e2e   # Playwright Chromium
npm run dev
```
