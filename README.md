# best-flight-game

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/amirboomba/best-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/amirboomba/best-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Ridge Runner: Courier Flight** — a complete offline 3D flight game. Fly a courier plane across a stylised island archipelago, thread six gold target rings, manage throttle and fuel, and return for a gentle landing on the home runway. Keyboard and mouse, chase and cockpit cameras, live instruments, mission messages, pause and restart. Everything is plain static files under `game/` with a vendored three.js build; no network request is made while playing.

## Play locally

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

Controls: **W/S** throttle, **mouse** or **A/D** roll, **↑/↓** pitch, **Q/E** yaw, **C** switch chase/cockpit, **Space** wheel brake, **P/Esc** pause. Click the canvas to capture the mouse.

`main.ts` (Node 22 standard library only) copies `game/` and the four screenshots into `/output` and writes the judge's `dossier.json` with the unchanged vendored make.fun library. The screenshots in `screenshots/` are real frames captured from the running game with `?shot=runway|ring|cockpit|approach`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=defsdvnr&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
