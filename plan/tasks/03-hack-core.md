> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 3: Hack core (no Phaser)

**Files:** Create `src/hack/types.ts`, `commands.ts`, `HackSystem.ts`, `tests/unit/commands.test.ts`, `tests/unit/hackSystem.test.ts`. Modify `src/types.ts`.

**Produces:**

```ts
// commands.ts
export function parseCommand(text: string): HackOp | null;
export const HACK_INFO: Record<HackOp, { key: string; label: string; help: string }>;

// HackSystem.ts
export const RAM_MAX = 3;
export const RAM_REGEN_MS = 4000;
export const HACK_DURATION: Record<TimedHackOp, number>;  // values in section 3
export class HackSystem {
  readonly ram: number;                                    // getter
  execute(op: HackOp, hasTarget: boolean): HackResult;     // hasTarget matters only for 'open'
  isActive(op: TimedHackOp): boolean;
  remaining(op: TimedHackOp): number;
  addRam(): void;                                          // capped at RAM_MAX
  update(deltaMs: number): TimedHackOp[];                  // ops that ended this tick
}
```

**Parser rule:** lowercase, split into words on non-letters, and count which ops have at least one keyword. Return the op only if exactly one matches. Return `null` if the text contains `not`, `dont`, `don` or `never`. `null` means "ask the AI, or show help".

**Typo rule:** if no keyword matches exactly, compare each word with only `freeze`, `bridge`, `float` and `disarm`. Accept one wrong, missing, extra or swapped neighbouring letter. Do not apply this to the other keywords; short words would match by accident.

| Op | Keywords |
|---|---|
| `freeze` | freeze, frozen, stun, enemy, enemies, bug, bugs, tracer, leak, leaks |
| `bridge` | bridge, platform, platforms, floor, phantom, path, build |
| `open` | open, gate, door, firewall, port, unlock |
| `float` | float, gravity, moon, fly, light |
| `disarm` | disarm, spike, spikes, trap, traps |

- [ ] **Step 1: Write failing tests.**
  - Parser: `'FREEZE'`→freeze; `'stun the bugs!'`→freeze; `'build a floor'`→bridge; `'unlock that door'`→open; `'moon gravity please'`→float; `'kill the spikes'`→disarm; `'open a path'`→null; `"don't freeze"`→null; `''`→null; `'hello'`→null; `'reopen'`→null; `'frezee'`→freeze; `'brigde'`→bridge; `'disram'`→disarm; `'flot'`→float; `'opne'`→null; `'right'`→null.
  - System: starts at 3 RAM; three hacks → 0; the fourth → `{ ok: false, reason: 'ram' }`.
  - `execute('open', false)` → `no-target`, RAM still 3.
  - After one hack, `update(4000)` restores RAM to 3; `update(60000)` never exceeds 3.
  - `execute('freeze', false)`, `update(5999)` → active; `update(1)` returns `['freeze']`.
  - Running `bridge` again after 5000 ms gives `remaining('bridge') === 8000` and RAM 2 (3 − 1, +1 regenerated at 4000 ms, − 1).
- [ ] **Step 2:** Run `npm test`, see failures, implement, run again until it passes.
- [ ] **Step 3:** Commit `feat: hack parser and RAM system`.
