> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# F3: ROOT's debrief (10 min)

**Files:** Create `src/hack/debrief.ts`, `tests/unit/debrief.test.ts`. Modify `interpret.ts`, `ResultScene.ts`.

**Produces:** `authoredDebrief(r: RunResult): string`; `aiDebrief(r: RunResult, levelName: string): Promise<string | null>`

- [ ] Show one ROOT comment about the actual run on the Result screen. Show the authored line at once, and replace it only if an AI line of at most 90 characters arrives within 5000 ms and the scene is still active.
- [ ] Authored rules, in order: game over → `Crashing is just testing with feelings.`; 0 hacks → `No hacks? In this game? Suspicious.`; 0 deaths → `Zero crashes. I will need to see your logs.`; 5 or more deaths → `You found every bug. With your face.`; otherwise → `It compiled. We do not ask questions.` Test each rule and the order.
- [ ] Commit `feat: ROOT run debrief`.
