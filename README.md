# Ember Skies Courier — 15 Routes, 8 Planes, 4 Modes: Rings, Cargo Drops & Storm Runs

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/ZyanMicky/flight-dec20-v2-src/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/ZyanMicky/flight-dec20-v2-src/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

A golden-hour flight game built for the [make.fun best flight game bounty](https://make.fun/c/best-flight-game-20261219-1200).
Chase view over the Ember Isles: thread sequential target rings, drop cargo
crates on glowing harbour pads, dodge signal towers, bird flocks and storm
cells, watch fuel and hull, then land on the lit runway.

- **15 routes** from Ember Port to The Ember Crown (sunset, dawn, dusk, night, storm)
- **8 planes** to unlock, from the Sparrow Mk.I to the Aurora Prime
- **4 modes**: Campaign, Time Trial, Cargo Rush, Storm Survival
- HUD with altitude, speed, heading compass, throttle, fuel, hull, combo and route minimap
- Synthesized engine, chimes and marimba — no audio files, no network requests

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Controls: WASD/arrows fly · R/F throttle · SHIFT boost · SPACE drop cargo ·
P pause · M mute · drag to steer on touch.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built with make.fun — join via my referral: https://make.fun/r/3p4skphc
