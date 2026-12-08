# Decodify: Design (fixed decisions)

**Goal:** Turn the 2-level starter into an original 5-level platformer where the player wins by typing hacks into the game itself.

**Architecture:** Game rules live in small Phaser-free modules (`src/hack/`, `GameState`, `Settings`) that Vitest can test. `GameScene` connects those rules to physics, and the HUD, audio and effects listen on the existing event bus. AI is an optional second interpreter behind a local parser, so the whole game works with no network.

**Tech stack:** Phaser 3.90, TypeScript strict, Vite 8, Vitest, Playwright, WebAudio. **Add no npm dependencies.**

**Inputs:** `docs/Decodify_Problem_Statement.pdf` in the repo, and the ready-made maps in `plan/levels/*.json`.

## 1. Global constraints

- Keep the name: `Decodify` in `index.html` `<title>`, the first README heading and `package.json` `name`; the literal `DECODIFY` in `src/scenes/BootScene.ts`.
- `U` on Level Select must unlock every level.
- `npm run check` must exit 0 at every commit.
- No API keys in `src/`. Never commit `.env.local` or `node_modules`.
- Zero console errors, with AI off and with no `.env.local`.
- The game must boot, play and finish with AI offline. Never `await` a model in the game loop.
- Keep existing scene keys, `window.__DECODIFY__`, the save key `decodify.save.v1` and save `version: 1`. Existing tests depend on them.
- Boot flow stays Title → Enter → Level Select → Enter → Level 1-1. Do not insert an intro scene; the smoke test and the judges' instructions rely on it.
- No `any` in `src/`. Do not weaken or delete an existing test.
- Original or generated art and audio only.

## 2. Hidden requirements and traps

### Bugs reproduced in Chromium on the untouched starter

| # | Bug | Evidence | Fixed in |
|---|---|---|---|
| B1 | **The judge shortcut `U` is broken.** `LevelSelectScene.cards` is never cleared, so old cards stay in the array after a restart. | After `U`, 4 cards exist for 2 levels. Right + Enter started **1-1**, not 1-2. | Task 1 |
| B2 | Springs barely work unless jump is held, because the jump-cut applies to them. | Rise of 75 px without jump, 236 px with it. | Task 1 |
| B3 | Infinite score: coins return on `R` but totals stay. | Same coin taken 3 times gave score 30. | Task 2 |
| B4 | `R` during the final death animation continues the game with 0 lives. | HUD showed `♡♡♡` with Game still active. | Task 2 |
| B5 | Down/S does nothing. The PDF lists it as "Duck / drop-through intent". | Player `y` unchanged after 600 ms. | Task 1 |
| B6 | An AI call with no gateway logs a console error (502). | Breaks "zero console errors" for a judge without keys. | Task 8 |

### Found by reading the code

| # | Issue | Fixed in |
|---|---|---|
| C1 | The PDF says `A`/`D` navigate Level Select and `Z`/`W`/Up confirm on Title and Level Select. Only arrows, Enter and Space are bound. | Task 1 |
| C2 | Level Select cannot fit a second world. Row 2 cards would end at y=570 on a 540 px screen. | Task 1 |
| C3 | A fatal enemy hit leaves a 120 ms window where the player can still reach the goal or die twice. | Task 2 |
| C4 | A HUD toast's old fade timer can hide a newer toast. | Task 1 |
| C5 | Space pressed while paused makes the hero jump on resume. | Task 1 |
| C6 | `nextLevel()` includes runtime levels, so the last level could lead to a generated one. | Task 1 |
| C7 | Every theme draws the same green grass tiles. | Task 7 |

### Traps in the official docs

- `CHALLENGES.md` suggests `if (!scene.sound.get(key)) return;`. In Phaser, `sound.get` finds sounds already *added*, not loaded files, so it stays silent. We use a WebAudio synth instead.
- `AI.md` Demo B defines `SYSTEM` but never passes it to `askJson`.
- `VITE_*` values are compiled into the public bundle. A key in `VITE_AI_API_KEY` leaks if you build and deploy with it.
- The PDF mentions `src/config/worlds.ts` and a built-in sound synth. Neither exists. The real file is `src/levels/worlds.ts`, and the starter is silent.

### Unwritten expectations

- The PDF's final checklist tells you to check **checkpoints**, which the starter lacks. → Task 2
- Judges start at Level 1. If 1-1 is untouched they see nothing new at first, so the hack mechanic must appear there. → Task 7
- Judges have no API key, so free typing must already feel good offline. → Tasks 3 and 8
- Track D names run stats, timers and assist toggles. → Tasks 9 and 10
- Copying `Bouncer`, `Gem` or the double jump earns only the minimum. We use none of them.

## 3. Game design

**Pitch:** *You are BIT, a stray process inside a broken game. You cannot fix it by jumping. Press E and hack it.*

**Characters:** BIT (hero), ROOT (dry, helpful old process), Leaks (bugs that swell), the Tracer (repeats your own path).

### The five hacks

Each costs 1 RAM. Maximum RAM is 3, and 1 RAM regenerates every 4000 ms, so a player can never be permanently stuck.

| Key | Op | Effect | Duration |
|---|---|---|---|
| 1 | `freeze` | Enemies and the Tracer stop, become harmless and can be stomped (not the Tracer). Leaks shrink. | 6000 ms |
| 2 | `bridge` | Phantom outlines become platforms | 8000 ms |
| 3 | `open` | Opens the nearest closed gate within 10 tiles, until level restart | permanent |
| 4 | `float` | Gravity × 0.45 | 5000 ms |
| 5 | `disarm` | Spikes retract and are harmless | 6000 ms |

- Running an active timed hack again resets it to full duration and costs 1 RAM.
- `open` with no gate in range fails and costs nothing. So does any hack without enough RAM.
- The world is paused while the terminal is open.
- Several solutions are welcome, such as floating over spikes instead of disarming them.

### Geometry facts (default physics)

| Move | Limit |
|---|---|
| Normal jump | 3.4 tiles high, about 5.6 tiles far |
| FLOAT jump | 7.7 tiles high, about 12 tiles far |
| Spring after the B2 fix | about 8 tiles high |

Keep the `TUNING` defaults. The maps depend on them.

### Levels

| Level | Teaches | Required hacks |
|---|---|---|
| 1-1 First Steps | Move, stomp, first gate near the start | `open` |
| 1-2 The Toolkit | Springs, platforms, optional phantom coins | none |
| 2-1 Open Port | Safe bridge, then broken bridge | `bridge`, `open` |
| 2-2 Memory Leak | Leaks, spike field, tall wall, secret ledge | `disarm` or `float`, `float`, `open` |
| 2-3 Root Access | Chase using everything, then the ending | `open`, `bridge`, `disarm` or `float`, `float` |

## 4. System design

```text
 keyboard / touch                 typed text or keys 1-5
        │                                  │
  InputManager                       TerminalScene
        │                                  │ bus 'hack:submit'
        ▼                                  ▼
     Player ◄──────── GameScene ◄── HackController ──► parseCommand (local, instant)
                          │                │  └──────► interpretWithAi (only if local = null)
                          │                ▼
                          │           HackSystem (RAM, timers; no Phaser)
                          ▼
              Gate / Phantom / Spikes / Enemy / gravity
                          │ bus events
        ┌─────────────────┼──────────────────┐
     HudScene           Synth             effects
```

**What the model decides:** which one of five allowed hacks the player meant, plus one short line from ROOT.
**What the game guarantees:** cost, range, effect, duration, and that everything works without the model.

### Data models

```ts
// src/hack/types.ts
export const HACK_OPS = ['freeze', 'bridge', 'open', 'float', 'disarm'] as const;
export type HackOp = (typeof HACK_OPS)[number];
export type TimedHackOp = Exclude<HackOp, 'open'>;
export type HackFailure = 'ram' | 'no-target';
export type HackResult = { ok: true } | { ok: false; reason: HackFailure };
export interface HackReply { op: HackOp; line: string }

// src/systems/GameState.ts
export type DeathCause = 'pit' | 'spike' | 'enemy';
export interface DeathRecord { cause: DeathCause; tileX: number }
export interface Checkpoint {
  x: number; y: number;              // world pixels
  coins: number; score: number; levelCoins: number;
  consumed: number[];                // indices into LevelDef.objects
}

// src/types.ts: add to GameEvents
'hack:submit':  { text: string };
'hack:op':      { op: HackOp };       // key 1-5 or a tapped button
'hack:run':     { op: HackOp };
'hack:failed':  { reason: HackFailure | 'unknown' };
'hack:ended':   { op: TimedHackOp };
'ram:changed':  { ram: number; max: number };
'sfx':          { name: SfxName };
'checkpoint':   { x: number; y: number };

// SfxName, in src/types.ts
'jump' | 'coin' | 'stomp' | 'hurt' | 'spring' | 'hack' | 'error' | 'checkpoint' | 'win'

// src/types.ts: changes
ThemeName = 'meadow' | 'cave' | 'dusk' | 'circuit' | 'core';
RunResult adds: deaths: number; hacks: number; timeMs: number; totalCoins: number;
Theme adds: tileTop: string; tileLight: string; tileBody: string;   // CSS colours
```

### New level object types

| Type | Fields | Notes |
|---|---|---|
| `gate` | `x`, `y` | Beam from the top of the map down to tile `y`. Cannot be jumped. |
| `phantom` | `x`, `y`, `w` | `x` is the leftmost tile, `w` is width in tiles |
| `checkpoint` | `x`, `y` | |
| `ram` | `x`, `y` | +1 RAM |
| `npc.root` | `name`, `lines` | Same factory behaviour as `npc.keeper`, with its own texture |
| `enemy.leak` | `x`, `y` | |
| `enemy.tracer` | `x`, `y`, `triggerX` | `triggerX` is in tiles |
| `fragment` | `x`, `y` | One hidden collectible per level, see F1 |

### File map

| File | Responsibility |
|---|---|
| **Create** `src/hack/types.ts` | Types above |
| **Create** `src/hack/commands.ts` | `parseCommand`, help text |
| **Create** `src/hack/HackSystem.ts` | RAM and timers |
| **Create** `src/hack/HackController.ts` | Text or key → op → world; owned by GameScene |
| **Create** `src/hack/hints.ts` | Adaptive hint choice |
| **Create** `src/ai/interpret.ts` | AI prompt, guard, AI hints |
| **Create** `src/entities/{Gate,Phantom,Checkpoint,RamChip}.ts` | World objects |
| **Create** `src/entities/enemies/{Leak,Tracer}.ts` | Original enemies |
| **Create** `src/scenes/TerminalScene.ts` | Terminal overlay |
| **Create** `src/systems/Settings.ts` | Mute, assist, reduced motion |
| **Create** `src/audio/Synth.ts` | Generated sound and music |
| **Create** `src/utils/grade.ts` | Result grade |
| **Create** `src/levels/world2/*.json` | Copied from `plan/levels/` |
| **Modify** | `GameScene`, `HudScene`, `LevelSelectScene`, `BootScene`, `PauseScene`, `ResultScene`, `Player`, `Enemy`, `Spikes`, `GameState`, `InputManager`, `LevelManager`, `SaveManager`, `TouchControls`, `client.ts`, `worlds.ts`, `theme.ts`, `textures.ts`, `background.ts`, `content/index.ts`, `types.ts`, `config/game.ts`, `main.ts`, `vite.config.ts`, `.env.example`, `README.md` |

## 6. Review focus

1. **Typing in the terminal triggers game keys**: typing `r`, `p`, `m` or a space must not restart, pause, mute or jump. → Task 5
2. **Releasing a movement key while the terminal is open**: BIT must not keep running afterwards. → Task 5
3. **AI reply arrives after a restart or level change**: it must be ignored. → Task 8
4. **Dying after a checkpoint**: collected coins and opened gates stay, and nothing can be farmed. → Task 2
5. **Returning to Level Select repeatedly**: the selected card must always match the level that starts. → Task 1

## 9. Out of scope

AI-generated levels, multiplayer, online leaderboards, remappable keys, a level editor, new physics engines, voice input, and any hack or patch not listed here. One well-finished idea beats several half-finished ones.
