> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# F1: Charm and secrets (20 min, fully offline, best value)

**Files:** Create `src/hack/secrets.ts`, `src/entities/Fragment.ts`, `tests/unit/secrets.test.ts`. Modify `HackController.ts`, `GameScene.ts`, `SaveManager.ts`, `LevelSelectScene.ts`, `ResultScene.ts`, `content/index.ts`, `1-1.json`, `1-2.json`.

**Produces:** `secretReply(text: string): string | null`; `save.recordFragment(levelId: string): void`; `save.hasFragment(levelId: string): boolean`

- [ ] **Stomp refund:** defeating an enemy gives +1 RAM. Attacking becomes a way to afford more hacks.
- [ ] **Secret commands.** Check these before `parseCommand`, ignoring case and outer spaces. They cost nothing, and ROOT answers in a toast:

| Typed | ROOT says |
|---|---|
| `help` | `FREEZE, BRIDGE, OPEN, FLOAT, DISARM. Or just ask nicely.` |
| `whoami` | `BIT. One of two possible values.` |
| `sudo` or anything starting with `sudo ` | `You are not in the sudoers file. I checked. Twice.` |
| `rm -rf /` | `Please. I live here.` |
| `hello`, `hi` | `Hello, world. Sorry. Habit.` |
| `exit` | `The exit is to the right. It always is.` |
| `42` | `Correct. Now what was the question?` |

  Tests: every row, plus `secretReply('freeze')` → null and `secretReply('sudoku')` → null.
- [ ] **Crash messages.** On death, show for the length of the death animation: pit → `NullFloorException at tile <x>`; spike → `Segmentation fault: pointy`; enemy → `Process BIT killed by <Walker, Leak or Tracer>`.
- [ ] **Source fragments.** One glowing `fragment` per level, collected like a coin but worth no score. World 2 positions are already in the JSON files. Add `{ "type": "fragment", "x": 36, "y": 8 }` to 1-1 (needs FLOAT) and `{ "type": "fragment", "x": 41, "y": 9 }` to 1-2 (needs BRIDGE).
  - Collecting calls `consume(specIndex)`. Save it only when the level is **completed**, by checking `isConsumed` for its index.
  - Add optional `fragments?: string[]` to `SaveData`. `migrate()` drops unknown fields, so copy it there explicitly, and in `snapshot`. Version stays 1.
  - Show a filled or empty diamond on each level card and the Result screen.
  - Finishing 2-3 with all five changes the ending line to `ROOT: You read my source. Nobody reads the source.`
- [ ] Commit `feat: secrets, fragments and crash messages`.
