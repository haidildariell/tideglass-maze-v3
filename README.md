# Tideglass Cartographer III — 4 reef mazes, 36 pearls, 18 tide gates, 6 currents

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/haidildariell/tideglass-maze-v3/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/haidildariell/tideglass-maze-v3/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Bounty: https://make.fun/bounty/best-maze-game-20261212-1200

A bright glass-reef maze game built for the make.fun "Make the best maze game"
bounty. You are a cartographer inking a chart that fills as you walk: the whole
maze stays visible, explored corridors turn amber, your route draws a violet
ink trail, and a paper-chart minimap fills beside the maze. Gather every pearl
hidden in the dead ends to open the golden EXIT conch. Four mazes grow from
21x15 to 33x21 with 6, 8, 10 and 12 pearls (36 total); 18 tide gates flip every
12 steps and reroute you mid-run; 6 patrolling currents shove you for 7 oxygen
and break your combo; chaining pearls inside 18 steps builds a combo bonus;
sonar (Space) rings the nearest pearl for 3 oxygen; a dead end costs 4 oxygen.
Every run is timed, step-counted and scored on a dense HUD with oxygen, pearl
and combo meters, gate countdown, sonar pings and a level ladder.

## Play

Open `game/index.html` in a desktop browser, or serve it:

    node serve.ts
    # then open http://localhost:8080

Controls: arrow keys / WASD / click a corridor to walk, Space for sonar,
R to restart the maze, Enter for the next maze.

## Hand in

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

Writes `out/dossier.json` plus copies of `game/` and `screenshots/`.

## Layout

- `game/index.html` — page shell, 1280x720 canvas
- `game/src/config.js` — 4-level table (36 pearls, 18 gates, 6 currents), costs, palette
- `game/src/maze.js` — seeded maze generation, braided loops, BFS, pearl/gate/current placement
- `game/src/render.js` — reef maze, ink trail, exit conch, filling chart minimap, dense HUD, banner, particles
- `game/src/audio.js` — WebAudio synth effects, no audio files
- `game/src/main.js` — rules, combo scoring, currents, levels, input, screenshot staging
- `main.ts` — dossier hand-in; `vendor/makefun-game.ts` — kit library
- `screenshots/` — 4 real renders of the game mid-run (1280x720)

MIT licensed; see LICENSE.
