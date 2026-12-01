# Lumen Drift

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/toirant/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000/leaderboard)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/toirant/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original 2D arcade game that runs offline in a desktop browser from
static files — no build step, no network requests, no libraries. All art is
drawn on canvas and all sound is synthesised with Web Audio.

## The game

You pilot the light-skiff **Aurora** through the Shatter Belt. Collect
star-shards to clear each wave, dodge the rocks, and graze them for combo —
a near miss pays, and the riskier you fly, the faster the multiplier climbs.

- **Waves that escalate**: rocks spawn faster and drift quicker, curtain
  formations sweep the field, and from wave 2 splitters break apart when
  shot; from wave 3 hunter rocks chase you.
- **Scoring that pays for risk**: shards are worth 50, near misses 25,
  shattered rocks 120 — all multiplied by a combo that grows as you chain
  pickups and grazes, up to x8. Clearing a wave pays a bonus.
- **Power-ups**: shield (ram rocks safely), magnet (shards fly to you) and
  overdrive (double shard points), dropped from shattered rocks.
- **Pulse cannon**: Space or click fires a bolt that costs energy; energy
  regenerates, so every shot is a choice.
- **3 lives, instant restarts**: a hit costs a life and briefly shields you;
  R starts a new run at once. Best score is kept between runs.
- **Keyboard + mouse**: WASD / arrows or mouse to fly, Space / click to
  fire, P pauses, M mutes, R restarts.
- **Synthesised sound**: shard chimes that rise with your combo, near-miss
  whooshes, rock shatters, and a little bass arpeggio loop — all generated
  in code, no audio files.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. For example:

```sh
cd game && python3 -m http.server 8080
```

## Layout

- `game/src/config.js` — tuning constants and palette
- `game/src/state.js` — run state: score, lives, wave, combo
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesised sound effects and music
- `game/src/entities.js` — rocks, shards, pulses, pickups, particles
- `game/src/waves.js` — the wave director and spawn patterns
- `game/src/render.js` — canvas drawing, HUD, title and game-over screens
- `game/src/shots.js` — deterministic staged frames for screenshots
- `game/src/main.js` — boot, game loop, collisions and game flow
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
