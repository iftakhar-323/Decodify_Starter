# Schedule, coverage and research

## 5. Schedule and cut order

| Task | Minutes |
|---|---|
| 0 Setup | 10 |
| 1 Starter bugs and Level Select | 25 |
| 2 Run state and checkpoints | 25 |
| 3 Hack core | 20 |
| 4 Hack world objects | 30 |
| 5 Terminal and HUD | 25 |
| 6 Enemies | 20 |
| 7 Levels and themes | 25 |
| 8 AI | 25 |
| 9 Audio and settings | 20 |
| 10 Polish | 25 |
| 11 Submission | 45 |
| *Fun Pack F1–F4 (optional)* | *70* |

The core is about 4 h 55 m, and the Fun Pack does not fit on top of it for one person at that pace. Do F1 right after Task 7, because it is cheap and works offline. Do F2–F4 only if Task 8 is finished with at least 2 hours left, or a teammate is free. **Stop adding features 45 minutes before the deadline, whatever is unfinished.**

If you are late, cut in this order: F4, F3, F2, hosted URL (Task 11), music loop (keep sound effects), AI-written hints (keep authored ones), CRT overlay and title glitch, Tracer (2-3 still works without it). **Never cut** Tasks 1–5, the README or the video.

With teammates: after Task 4, one person can take 6 and 7, another 5 and 8, another 9 and 10. Agree on who edits `GameScene.ts`.

## 8. Requirement coverage

| Requirement | Where |
|---|---|
| R1 Name | Section 1, Task 11 |
| R2 Playable build | Tasks 1, 2, 7, 11 |
| R3 New levels | Task 7: three new, two reworked |
| R4 Custom mechanic | Tasks 3–6 |
| R5 Polish and feedback | Tasks 5, 9, 10 |
| R6 README | Task 11 |
| R7 Check and video | Every task, Task 11 |
| AI bonus | Task 8, F2, F3 |

## 11. Research behind the Fun Pack

| Finding | Used in | Source |
|---|---|---|
| An LLM can translate free text into a small, constrained language that a deterministic game engine runs | F2 | [Real-Time World Crafting](https://arxiv.org/html/2510.16952v1) |
| A 2026 survey calls a game AI-native when AI is part of the core loop, not decoration | Task 8, F2 | [AI Native Games](https://www.alphaxiv.org/abs/2607.00527v2) |
| Changing a few readable rules creates many solutions | F2 | [Designing Baba Is You](https://www.gamedeveloper.com/design/designing-i-baba-is-you-i-s-delightfully-innovative-rule-writing-system) |
| Players may give a jam game only 3 to 10 minutes, so introduce the mechanic fast | Task 7 (gate in 1-1) | [Defold jam advice](https://defold.com/2022/07/22/Big-list-of-game-jam-advice/) |
| A browser build is easier for judges who play many games | Task 11 hosted URL | [Kenney](https://kenney.nl/learn/improving-the-presentation-of-jam-games) |
| Scale the sprite, not the collision shape | Task 10, F2 | [Game feel checklist](https://forum.godotengine.org/t/game-feel-checklist-for-godot-4-hit-stop-trauma-shake-coyote-time-and-more/145340) |
| Phaser glow and vignette are built in, WebGL only | F4 | [Phaser FX docs](https://docs.phaser.io/phaser/concepts/fx) |

| Halved gravity at the jump peak helps players land | Task 10 | [Maddy Thorson on Celeste](https://maddythorson.medium.com/celeste-forgiveness-31e4a40399f1) |
| Typing games highlight matching options while the player types | Task 5 live preview | [Depth in typing games](https://www.gamedeveloper.com/game-platforms/finding-gameplay-depth-in-typing-games) |
| Support AI with explicit game logic; do not rely on the model alone | Tasks 3 and 8 | [Player2 NPC Jam](https://itch.io/jam/player2-ai-npc-3) |
| Free AI quotas can be small and can change | Task 8 cache | [Groq free tier guide](https://klymentiev.com/blog/groq-api-free-tier) |
| Judges want a working demo more than fancy editing | Task 11 video | [AI Tinkerers video guide](https://aitinkerers.org/docs/public/video_production_guide.md?markdown=1) |

These were read as search summaries, not studied in full. Corner correction, another Celeste technique, was left out because these maps have almost no ceilings to bump into.
