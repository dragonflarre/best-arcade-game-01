# TETHERSTORM — a gravity-tether arcade

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dragonflarre/best-arcade-game-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dragonflarre/best-arcade-game-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An entry for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

## The game

**TETHERSTORM** is an original arcade game with one hook: you never steer your
ship directly. Hold the mouse button and your ship is pulled toward the cursor
by a gravity tether; release to fling yourself across the arena on momentum.
Grab the golden shards, dodge the rocks, and let the combo multiplier climb.

- **Hold mouse** — the tether pulls your ship toward the cursor
- **Release** — fling on momentum; WASD / arrows nudge
- **SPACE** — shock pulse that clears nearby rocks (3 charges, recharged by shards)
- **Near misses pay +15** and feed the combo timer — risk pays
- **10 waves** — drift rocks, homing chasers (wave 3+), orbiting mines (wave 5+)
- **Win** by surviving to wave 10 and stealing the Star Core; **lose** all 3 ships

Score is at the top, ships in the top-left corner, the wave number top-right,
and game over shows the final score. Synthesized WebAudio effects, no audio
files, no network requests — the whole game is static files under `game/`.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page
- `game/src/config.js` — all tuning in one place
- `game/src/audio.js` — synthesized sound effects
- `game/src/input.js` — mouse + keyboard state
- `game/src/physics.js` — the tether rule and inertia
- `game/src/entities.js` — shards, rocks, chasers, mines, the Core, spawner
- `game/src/render.js` — all drawing, HUD and screens
- `game/src/game.js` — the state machine: score, combo, waves, win/lose
- `game/src/main.js` — boot and the game loop
- `screenshots/` — four real renders of the game
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
