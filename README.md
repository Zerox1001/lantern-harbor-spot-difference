[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Zerox1001/lantern-harbor-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Zerox1001/lantern-harbor-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

# Lantern Harbor — Spot the Difference

An original spot-the-difference game for make.fun's *Make the best spot the difference game* bounty:
https://make.fun/bounty/best-spot-the-difference-game-20261215-0400

Two harbour pictures side by side — the original and the changed one. Click or tap a difference on
either picture (or move the ring with the arrow keys / WASD and press Space) to mark it. Three
hand-built sets — Day Harbor, Sunset Market and Lantern Night — raise the difficulty from 5 to 9
differences, with a countdown timer, three hints per set, misses, score and synthesised sound.
Everything is drawn in code on canvas: no network requests, no build step.

## Play

Serve `game/` with any static file server, for example the included dev server:

```
node serve.ts --port 8080
```

Then open http://localhost:8080 in a desktop browser.

## Run command

```
node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and
writes `/output/dossier.json`. Outside the grader's container, set `MAKEFUN_OUTPUT_DIR=out` first.

## Layout

- `main.ts` — hands the game in: copies the game and screenshots to the output directory and builds the dossier.
- `serve.ts` — tiny local static server for `game/` during development.
- `game/index.html` — page shell and HUD.
- `game/src/scene.js` — the harbour scene, laid out from a seed and drawn from a props object.
- `game/src/diffs.js` — the differences per set and the prop changes that create them.
- `game/src/main.js` — game state, mouse/touch/keyboard input, markers, hints, timer and screenshot shot modes.
- `game/src/audio.js` — synthesised Web-Audio sounds.
- `vendor/makefun-game.ts` — the make.fun kit library used to build the dossier.
- `screenshots/` — real renders of the game (cover, start, hint and cleared states); `shots.json` lists how each was taken.
