# Aurora Vale — Ring Runner

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/risman18/makefun-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/risman18/makefun-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Entry for make.fun's **best-flight-game-20261219-1200** — "Make the best flight
game": [the bounty page](https://make.fun/c/best-flight-game-20261219-1200).

A complete original flight game for the desktop browser. Thread glowing rings
down a river valley at sunset, slalom the coast in the morning, or carry the
night mail home on half a tank — then land at Vale Field. Fuel burns with the
square of throttle, the wing stalls if you haul her slow and nose-high, ring
clips and overspeed cost hull, and every sortie ends with a landing grade.

![Sunset chase over the river valley](screenshots/1-sunset-chase.jpg)

## Play

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

| Control | Action |
|---|---|
| Mouse / WASD / arrows | Pitch and roll |
| Shift / Ctrl / mouse wheel | Throttle |
| G / F | Landing gear / flaps |
| C | Chase ⇄ cockpit camera |
| P | Pause · R restart · Esc menu · M sound |
| 1 · 2 · 3, Enter | Pick a sortie and fly |

## How it is built

Hand-rolled canvas, no libraries. The source is split by job:

- `game/src/world.js` — missions, palettes, river/coast, ring courses, projector
- `game/src/flight-model.js` — throttle, lift, stall, fuel, damage, landing grade
- `game/src/render-sky-terrain.js` — sky, ridges, patchwork fields, rings, runway
- `game/src/render-aircraft.js` — chase aircraft and cockpit with lit gauges
- `game/src/render-hud.js` — heading/speed/altitude tapes, mission card, screens
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, WebAudio engine/wind
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=1..4`)
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
  with `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged)

Screenshots in `screenshots/` are real renders of the game's own code.

## License

MIT — see [LICENSE](LICENSE).
