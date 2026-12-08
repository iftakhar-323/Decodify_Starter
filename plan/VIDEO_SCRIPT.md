# Decodify video script (2–5 min)

You record; this is the shot list and VO.

## 0:00–0:20 — Start in the game

- Boot into 1-1 (or jump to a gate with U → 2-1 if tighter).
- Walk to the firewall, press **E**, type `open`. Point out the plan and the gold frame around the target.
- After the gate, type `make me giant` and walk straight through an enemy.
- VO: “Decodify — hack the game from the inside.”

No logo bumper first.

## 0:20–2:00 — The fantasy

- **2-1:** walk to a phantom, BRIDGE, cross, OPEN a gate.
- **2-2:** show a Leak swelling; FREEZE or stomp early; DISARM/FLOAT a spike field.
- **2-3:** Tracer chase after the trigger; finish with the ending / SYSTEM RESTORED line.
- Mention checkpoints and RAM regen briefly if time.

## 2:00–3:20 — How it’s built

- Screen: `src/hack/HackSystem.ts` (RAM + timers, Phaser-free).
- Screen: one level JSON (`2-1` or `1-1` gate + ROOT).
- Screen: Vitest + Playwright (`npm run check` / a failing-then-passing regression).
- Story: Level Select **U** bug — cards never cleared, Right+Enter started the wrong level; we clear `cards` on create.

## 3:20–4:20 — AI, then offline

- With gateway: type free text (`those purple things scare me`) → FREEZE + ROOT line.
- Type `get these things off me and get me up there` → FREEZE and FLOAT from one sentence.
- Stop gateway / no `.env.local`: the same sentence still runs FREEZE through the offline brain; press **1** — still works.
- VO: “The model only writes a tiny program. The game checks it and owns the rules.”

- Show Settings for five seconds: game speed, no damage, fast RAM, controls.

## 4:20–4:45 — What makes it different

- Typing rewrites physics in the live level.
- Fully playable with AI offline; zero console errors expected.
- Original Leak + Tracer, not workshop copy-paste.

## End card (optional, 5s)

Repo link + “Play: Enter, Enter, E, open.”
