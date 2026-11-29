# Lullock

[![Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ahmadcrypto/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ahmadcrypto/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A bedtime puzzle that dims you to sleep. One slow session: turn a golden crescent around a sleeping moon until it settles into its nest. As it nears, the dusk sky deepens into night and the soft hum quiets. When the piece settles, a short breathing cue closes the session — breathe in, breathe out, three times — then the screen fades to good night.

No score, no timer, no fail state, no fast action. The whole point is a calm wind down.

An entry for the make.fun bounty "Lullock: the bedtime puzzle that dims you to sleep" ($2, winner-take-all), which closes 1 December 2026 at 22:00 WIB.

## How to play

Serve `game/` with any static server, then open `index.html` in a desktop browser:

```sh
node serve.ts
```

Then open http://localhost:8080 in a browser. (A `serve.ts` is not shipped here; any static server works, e.g. `python3 -m http.server` from inside `game/`.)

- **Drag** around the moon — or press **← →** — to turn the crescent slowly toward the dashed nest on the sleeping moon's cheek.
- Hold it in the nest for a moment and it settles by itself.
- Follow the breathing circle: in for 4 seconds, out for 6, three rounds.
- When the screen fades to good night, **click** or press **R** to play again.

## How it is built

Plain static files under `game/`, no build step, no network requests: the page, its styles and its ES modules are all local. The art is drawn on canvas and the sound is a soft Web Audio pad — nothing borrowed.

- `game/src/config.js` — every tuning number: angles, colours, timings.
- `game/src/world.js` — the session's state and its slow rules.
- `game/src/render.js` — everything the eye sees, drawn on canvas.
- `game/src/input.js` — drag and arrow keys, and the restart.
- `game/src/sound.js` — the pad that quiets as the night deepens.
- `game/src/breath.js` — the closing breathing rhythm.
- `game/src/main.js` — boots the session and runs the frame loop.

Screenshots are real renders of the game in a browser: `?shot=start` (the bright opening), `?shot=dimmed` (near the nest, night deepening) and `?shot=breathing` (the closing cue).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
