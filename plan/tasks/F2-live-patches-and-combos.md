> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# F2: Live patches and combos (30 min, biggest creativity and AI gain)

The player can change *properties* as well as run hacks: `make me giant`, `slow the enemies and let me fly`. The AI turns a sentence into a tiny, strictly limited program. The game checks and runs it.

**Files:** Create `src/hack/program.ts`, `tests/unit/program.test.ts`. Modify `HackSystem.ts`, `HackController.ts`, `interpret.ts`, `Player.ts`, `Enemy.ts`, `Walker.ts`, `Leak.ts`, `GameScene.ts`, `HudScene.ts`.

```ts
export const PATCHES = ['hero.big', 'hero.fast', 'enemies.slow', 'enemies.big', 'enemies.fast'] as const;
export type PatchId = (typeof PATCHES)[number];
export type HackStep = { kind: 'op'; op: HackOp } | { kind: 'patch'; patch: PatchId };
export function parseProgram(text: string): HackStep[] | null;   // 1 or 2 steps

// HackSystem additions
applyPatch(id: PatchId): HackResult;      // 1 RAM, 6000 ms, replaces the current patch
readonly patch: PatchId | null;           // getter
// HackReply becomes { steps: HackStep[]; line: string }, with 1 or 2 steps
```

| Patch | Effect for 6000 ms |
|---|---|
| `hero.big` | Hero drawn at 1.6×. Touching an enemy defeats it (not the Tracer). |
| `hero.fast` | Run speed × 1.35 |
| `enemies.slow` | Enemy speed × 0.4 |
| `enemies.big` | Enemies drawn at 1.5×, worth 3× points |
| `enemies.fast` | Enemy speed × 1.6, worth 2× points |

The last two are deliberate risk for reward.

- [ ] **Offline parser.** Split on the words `and` and `then`. More than 2 parts → null. Each part must parse, or the whole result is null. Within a part, check for a patch first: a target word plus exactly one property word that forms a listed patch. Otherwise use `parseCommand`.
  - Hero words: me, my, i, hero, bit. Enemy words: enemy, enemies, bug, bugs, them, leak, leaks.
  - big: big, giant, huge, grow. fast: fast, faster, speed, quick. slow: slow, slower.
  - Keep the negation rule from Task 3.
- [ ] **Tests:** `make me giant` → `hero.big`; `slow the enemies` → `enemies.slow`; `slow the enemies and float` → two steps; `freeze` → one op; `freeze and dance` → null; `slow me` → null; `freeze and float and open` → null. The reply guard rejects 0 steps, 3 steps and unknown patches.
- [ ] **Run rule.** Check that RAM covers every step and that any `open` has a target **before** running the first step. If not, run nothing and charge nothing.
- [ ] **Never change hitboxes.** When scaling a sprite, recompute its body size and offset so the world-space body stays the same size and position. A growing body can be pushed through gates or floors. For Leaks, multiply the patch's visual scale with their own growth, and compare only their own growth with the 1.5 stomp rule.
- [ ] Multiply speeds through `speedScale` fields on `Player` and `Enemy`. Never edit `TUNING`, because it is saved to the browser.
- [ ] Update the AI prompt with the step format, the patch list and the example `get these things off me and get me up there` → `freeze`, then `float`.
- [ ] Commit `feat: live patches and two-step programs`.
