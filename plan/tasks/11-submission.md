> Read `plan/DESIGN.md` first. "Section N" means a section there. Section 5 is in `plan/SCHEDULE.md`.

# Task 11: Submission (start 45 minutes before the deadline)

- [ ] **README.** Keep the first heading with `Decodify`. Put these at the top:
  - A one-line pitch and one screenshot or GIF.
  - **Judge quick start:** `npm install`, `npm run dev`, Enter twice, walk right, press `E`, type `open`. `U` unlocks all levels.
  - What we added: levels, hacks, enemies, checkpoints, accessibility.
  - Starter bugs we fixed (the B and C tables, short form).
  - Controls, including `E`, `1`–`5`, `M` and Down.
  - AI: what the model decides, what the game guarantees, setup, and offline behaviour.
  - Credits: all art and audio generated in code. List the AI coding tools you used.
- [ ] **Clean run:** clone your GitHub repo into a new folder with no `.env.local`, then run `npm install && npm run check && npm run test:e2e`. Play 1-1 to the ending with the browser console open. Expected: no errors.
- [ ] **Secrets:** `git ls-files | grep -E 'env.local|node_modules'` prints nothing.
- [ ] **Video, 2 to 5 minutes:**

| Time | Show |
|---|---|
| 0:00–0:20 | Start inside the game: type a full sentence and show the world change. Then the one-line pitch. No logo or team intro first. |
| 0:20–2:00 | 2-1 bridge, a Leak, the Tracer chase, the ending |
| 2:00–3:20 | `HackSystem.ts`, one level JSON, the tests, and the `U` bug you found and fixed |
| 3:20–4:20 | Free text understood by AI, then stop the gateway and finish a section offline |
| 4:20–4:45 | What makes it different |

- [ ] **Optional hosted URL:** deploy `dist/` as a static site **without** AI variables. It runs in offline mode with nothing to leak. Hosting live AI needs a serverless proxy with rate limits, so skip it unless everything else is done.
- [ ] Check that the video link opens in a private window, then submit early.
