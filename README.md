[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/piratedyan-02/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/piratedyan-02/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Comet Courier

Entry for the make.fun bounty **"Make the best arcade game"**
($100, https://make.fun/bounty/best-arcade-game-20261201-2000),
by @piratedyan-02.

Pilot a salvage skiff along the bottom of a neon asteroid field. Catch the
falling star-shards for points — gold shards are worth 10, cyan shards 25 —
and chain catches into a combo multiplier up to x5. Dodge the tumbling
asteroids: each hit costs a life, and you only have three. Every 18 seconds
a new wave begins, faster and rockier than the last. How long can you keep
the courier flying?

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. No network request,
no build step, keyboard and mouse only.

- **← → / A D** move the skiff, **mouse** steers it
- **Space / Enter / click** launch, and fly again after game over
- **P** pause

A missed shard breaks the combo; a rock hit costs a life and briefly
shields the hull while it flashes. The game-over screen shows the final
score, the best wave reached, shards caught and best combo.

## Screenshots

Real renders of the game's own code (`?shot=start|play|wave|end&seed=1`):

- `screenshots/1-start.jpg` — title screen over a busy asteroid field
- `screenshots/2-play.jpg` — wave 1 in flight, shards being caught
- `screenshots/3-wave.jpg` — wave 4, hectic, combo running
- `screenshots/4-end.jpg` — game over with the final score

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (copied from the kit,
unchanged).

## Files

- `game/index.html`, `game/src/*.js` — the game (fixed 1/60 s step,
  seeded RNG, pooled particles, Web Audio synth effects,
  no assets, no network)
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `shots.json` —
  kit starter files
